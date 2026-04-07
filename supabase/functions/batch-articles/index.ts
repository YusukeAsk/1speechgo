// deno-lint-ignore-file no-explicit-any
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

type NewsArticle = {
  title: string;
  url: string;
  category: string;
};

function isJapaneseMediaUrl(url: string): boolean {
  try {
    const hostname = new URL(url).hostname.toLowerCase();
    // 最低限「日本ドメイン」中心に絞る（.jp）
    // ※ *.co.jp も末尾は .jp なので含まれる
    return hostname.endsWith(".jp");
  } catch {
    return false;
  }
}

async function fetchNewsFromEndpoint(
  endpoint: string,
  newsApiKey: string,
): Promise<NewsArticle[]> {
  const response = await fetch(endpoint, {
    headers: { "X-Api-Key": newsApiKey },
  });

  if (!response.ok) {
    throw new Error(`News API failed: ${response.status} (${endpoint})`);
  }

  const payload = await response.json();
  const raw = (payload.articles ?? [])
    .map((item: any) => ({
      title: item.title ?? "無題",
      url: item.url ?? "",
      category: "ビジネス",
    }))
    .filter((a: NewsArticle) => a.url && isJapaneseMediaUrl(a.url));

  return raw.slice(0, 1);
}

async function fetchBusinessNews(): Promise<NewsArticle[]> {
  const newsApiKey = Deno.env.get("NEWS_API_KEY");
  if (!newsApiKey) {
    throw new Error("NEWS_API_KEY is missing");
  }

  const endpoints = [
    // NewsAPI の top-headlines は country + category が安定
    "https://newsapi.org/v2/top-headlines?country=jp&category=business&pageSize=10",
    // 0件時フォールバック（日本語）
    "https://newsapi.org/v2/everything?q=business%20OR%20economy&language=ja&sortBy=publishedAt&pageSize=10",
  ];

  for (const endpoint of endpoints) {
    const articles = await fetchNewsFromEndpoint(endpoint, newsApiKey);
    if (articles.length > 0) {
      return articles;
    }
  }

  return [];
}

async function generateByClaude(title: string) {
  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY is missing");
  }

  const prompt = `
あなたは日本のビジネス朝礼スピーチ支援AIです。
次のニュースタイトルから、JSONで以下を日本語生成してください。
- summary(200字程度)
- background(300字程度)
- supplement(200字程度)
- speech_f1(400字程度)
- speech_f2(400字程度)
- speech_f3(400字程度)
- deeper_question(100字程度)

ニュースタイトル: ${title}

重要:
- 返答はJSONオブジェクトのみ
- \`\`\`json のコードフェンスは付けない
- 説明文は入れない
  `;

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-5",
      max_tokens: 3000,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  if (!response.ok) {
    throw new Error(`Claude API failed: ${response.status}`);
  }

  const payload = await response.json();
  if (!payload || !Array.isArray(payload.content)) {
    throw new Error("Claude response content is missing");
  }
  const text = payload.content?.[0]?.text ?? "{}";
  const normalized = text.trim();

  // 1) ```json ... ``` 形式を優先して抽出
  const fenced = normalized.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fenced?.[1]) {
    return JSON.parse(fenced[1]);
  }

  // 2) 余分な説明文が混ざるケース向けに最初のJSONオブジェクトを抽出
  const start = normalized.indexOf("{");
  const end = normalized.lastIndexOf("}");
  if (start !== -1 && end !== -1 && end > start) {
    return JSON.parse(normalized.slice(start, end + 1));
  }

  // 3) 最終フォールバック
  return JSON.parse(normalized);
}

Deno.serve(async () => {
  try {
    const supabaseUrl =
      Deno.env.get("SUPABASE_URL") ?? Deno.env.get("NEXT_PUBLIC_SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !serviceRoleKey) {
      throw new Error("Supabase env vars are missing");
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const news = await fetchBusinessNews();
    if (news.length === 0) {
      return new Response(
        JSON.stringify({
          ok: true,
          inserted: 0,
          reason: "news_empty",
        }),
        {
          headers: { "content-type": "application/json" },
          status: 200,
        },
      );
    }

    let inserted = 0;
    const articleErrors: string[] = [];

    for (const [index, item] of news.entries()) {
      try {
        const generated = await generateByClaude(item.title);
        const isFree = index === 0;

        const insertResult = await supabase.from("articles").insert({
          title: item.title,
          source_url: item.url,
          category: item.category,
          published_at: new Date().toISOString().slice(0, 10),
          is_free: isFree,
          summary: generated.summary,
          background: generated.background,
          supplement: generated.supplement,
          speech_f1: generated.speech_f1,
          speech_f2: generated.speech_f2,
          speech_f3: generated.speech_f3,
          deeper_question: generated.deeper_question,
        });

        const insertError = insertResult?.error;
        if (insertError) {
          const msg = `insert_failed[${index}]: ${insertError.message}`;
          articleErrors.push(msg);
          console.error(msg);
        } else {
          inserted += 1;
        }
      } catch (articleError) {
        const msg = `article_failed[${index}]: ${String(articleError)}`;
        articleErrors.push(msg);
        console.error(msg);
      }
    }

    return new Response(JSON.stringify({ ok: true, inserted, fetched: news.length, articleErrors }), {
      headers: { "content-type": "application/json" },
      status: 200,
    });
  } catch (error) {
    console.error("batch-articles error:", error);
    return new Response(JSON.stringify({ ok: false, error: String(error) }), {
      headers: { "content-type": "application/json" },
      status: 500,
    });
  }
});

