// deno-lint-ignore-file no-explicit-any
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { XMLParser } from "https://esm.sh/fast-xml-parser@4.5.0";

/** Yahoo!ニュース トピックス（経済）RSS */
const YAHOO_BUSINESS_RSS_URL =
  "https://news.yahoo.co.jp/rss/topics/business.xml";

/** 1 回のバッチで新規投入する件数 */
const RSS_FETCH_LIMIT = 3;
/** RSS 内を走査する最大件数（重複スキップ時に次の候補を取るため多めに） */
const RSS_SCAN_MAX = 50;

type NewsArticle = {
  title: string;
  url: string;
  category: string;
  /** RSS の pubDate を YYYY-MM-DD にしたもの（なければ undefined） */
  publishedDay?: string;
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

function rssItemsToArray(channel: any): any[] {
  const raw = channel?.item;
  if (raw == null) return [];
  return Array.isArray(raw) ? raw : [raw];
}

function pubDateToDay(pubDate: unknown): string | undefined {
  if (typeof pubDate !== "string" || !pubDate.trim()) return undefined;
  const t = Date.parse(pubDate);
  if (Number.isNaN(t)) return undefined;
  return new Date(t).toISOString().slice(0, 10);
}

/** クエリ文字列等を除き、同一記事とみなすキー（Yahoo の ?source=rss などを無視） */
function normalizeSourceUrl(url: string): string {
  try {
    const u = new URL(url);
    u.hash = "";
    u.search = "";
    return u.href;
  } catch {
    return url.trim();
  }
}

type ExistingSourceUrls = Set<string>;

async function loadExistingSourceUrls(
  supabase: ReturnType<typeof createClient>,
): Promise<ExistingSourceUrls> {
  const urls = new Set<string>();
  const pageSize = 1000;

  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from("articles")
      .select("source_url")
      .range(from, from + pageSize - 1);

    if (error) {
      throw new Error(`Failed to load existing articles: ${error.message}`);
    }
    if (!data?.length) break;

    for (const row of data) {
      if (row.source_url) urls.add(normalizeSourceUrl(String(row.source_url)));
    }

    if (data.length < pageSize) break;
  }

  return urls;
}

function isAlreadyStored(item: NewsArticle, urls: ExistingSourceUrls): boolean {
  return urls.has(normalizeSourceUrl(item.url));
}

/** RSS から有効な候補を順序維持で列挙（同一 URL は先頭のみ） */
function parseRssCandidates(xml: string): NewsArticle[] {
  const parser = new XMLParser({ ignoreAttributes: true });
  const doc = parser.parse(xml);
  const channel = doc?.rss?.channel;
  const items = rssItemsToArray(channel);

  const seenUrl = new Set<string>();
  const mapped: NewsArticle[] = [];

  for (const item of items) {
    if (mapped.length >= RSS_SCAN_MAX) break;

    const title = typeof item?.title === "string" ? item.title.trim() : "";
    const url = typeof item?.link === "string" ? item.link.trim() : "";
    if (!title || !url || !isJapaneseMediaUrl(url)) continue;

    const urlKey = normalizeSourceUrl(url);
    if (seenUrl.has(urlKey)) continue;
    seenUrl.add(urlKey);

    mapped.push({
      title,
      url,
      category: "ビジネス",
      publishedDay: pubDateToDay(item?.pubDate),
    });
  }

  return mapped;
}

async function fetchRssXml(rssUrl: string): Promise<string> {
  const response = await fetch(rssUrl, {
    headers: {
      "User-Agent": "SpeechGoBatch/1.0 (RSS; +https://news.yahoo.co.jp/)",
    },
  });

  if (!response.ok) {
    throw new Error(`Yahoo News RSS failed: ${response.status} (${rssUrl})`);
  }

  return await response.text();
}

/**
 * DB に未登録の記事を RSS 順で最大 RSS_FETCH_LIMIT 件選ぶ。
 * source_url をクエリなしで正規化したキーが既存と一致するものはスキップする。
 */
async function fetchNewBusinessNews(
  supabase: ReturnType<typeof createClient>,
): Promise<{ picked: NewsArticle[]; candidateCount: number }> {
  const rssUrl = Deno.env.get("YAHOO_NEWS_RSS_URL") ?? YAHOO_BUSINESS_RSS_URL;
  const xml = await fetchRssXml(rssUrl);
  const candidates = parseRssCandidates(xml);

  const existingUrls = await loadExistingSourceUrls(supabase);
  const picked: NewsArticle[] = [];

  for (const item of candidates) {
    if (isAlreadyStored(item, existingUrls)) continue;

    picked.push(item);
    existingUrls.add(normalizeSourceUrl(item.url));

    if (picked.length >= RSS_FETCH_LIMIT) break;
  }

  return { picked, candidateCount: candidates.length };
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
    const { picked: news, candidateCount } = await fetchNewBusinessNews(supabase);
    if (news.length === 0) {
      const reason = candidateCount === 0 ? "news_empty" : "all_duplicates";
      return new Response(
        JSON.stringify({
          ok: true,
          inserted: 0,
          reason,
          candidatesInRss: candidateCount,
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
          published_at:
            item.publishedDay ?? new Date().toISOString().slice(0, 10),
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

    return new Response(
      JSON.stringify({
        ok: true,
        inserted,
        fetched: news.length,
        candidatesInRss: candidateCount,
        articleErrors,
      }),
      {
        headers: { "content-type": "application/json" },
        status: 200,
      },
    );
  } catch (error) {
    console.error("batch-articles error:", error);
    return new Response(JSON.stringify({ ok: false, error: String(error) }), {
      headers: { "content-type": "application/json" },
      status: 500,
    });
  }
});

