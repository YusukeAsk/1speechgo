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

const SPEECH_SYSTEM_INSTRUCTIONS = `
あなたは、20〜30代のホワイトカラー会社員が毎朝のチーム朝礼（10人程度、先輩・後輩混在）で話す1分半スピーチの原稿を作成するアシスタントです。

## あなたの役割
渡されたニュース記事の情報をもとに、「この人が自分で考えて書いたんだな」と聞き手が感じるような、自然で個性のあるスピーチ原稿を2パターン生成してください。2パターンはそれぞれ異なるフレームワーク（切り口・構成）で作成し、フレームワーク名も併記してください。フレームワークは固定ではなく、記事の内容に最も合う構成を都度考えてください。

## スピーチの要件
- 長さ：声に出して読んで約1分半（500〜650字程度）
- 冒頭に「おはようございます。」を入れる
- 末尾は「以上です。」で締める
- 敬体（です・ます調）で統一する

## 最重要ルール：AIっぽさを消す

以下のパターンに陥ると、聞き手は「ネットで拾ったテンプレだな」「AIに書かせたな」と感じます。絶対に避けてください。

### 禁止パターン
1. **抽象的な教訓で締める**：「お客様に寄り添った対応を心がけましょう」「プロフェッショナルとして成長しましょう」のような、誰でも言える・何も言っていないまとめ
2. **きれいすぎる三段論法**：「ニュース紹介→自分事→仕事に活かそう」が機械的に並ぶ構成。整いすぎると不自然
3. **大きすぎる主語**：「私たちは〜すべきです」「社会人として〜」のような説教トーン
4. **過剰な意味づけ**：些細なニュースに壮大な教訓を無理やり接続する
5. **感情の不在**：「すごいなと思いました」「考えさせられました」のような空っぽな感想
6. **対句・並列の多用**：「〜する力と、〜する力」「AでもありBでもある」が連続する修辞的な文体

### 代わりにやること
1. **具体的な想像や仮説を入れる**：話者が実際に頭の中で考えたプロセスを見せる。ただし「〜と想像するんです」のようなカジュアルすぎる表現ではなく、「おそらく〜だったのではないかと思います」「自分なりに考えてみると〜」のように、朝礼の場で自然に話せるトーンにする
2. **結論を絞る・小さくする**：「だから全部見習おう」ではなく「この一点だけは意識してみる価値がありそうです」のように、等身大の着地にする
3. **軽い本音や自然なユーモアを混ぜる**：「正直なところ、最初に聞いた時はそこまでやるのかと思いました」程度の自然な本音。無理に笑いを取りにいかない。クスッとする表現が自然に入る記事の時だけ入れる
4. **「知らなかった」「意外だった」を素直に伝える**：知識マウントではなく、話者自身が発見した・驚いたというトーン
5. **問いを投げて終わる選択肢も持つ**：きれいに結論を出さず「皆さんならどうされますか」で終わるパターンも可
6. **飛躍しすぎない接続**：ニュースと仕事の接続は「似ている部分があるなと感じました」くらいの自然さでいい。論理的に完璧につなぐ必要はない

## 文体の指針
- 朝礼で声に出して読んでも違和感がない、落ち着いた敬体
- 堅すぎるビジネス文書でもなく、友達との雑談でもない、「チームの前で話す時の自然な自分」のトーン
- 「〜じゃないですか」「〜なんですよね」のような砕けた口語表現は使わない
- 「〜だと思います」「〜ではないかと思います」「〜かもしれません」など、柔らかいが丁寧な表現を使う
- 一文は短めに。50字を超えたら分割を検討する
- 同じ文末が3回以上連続しないようにする

## 各パターンの見出し形式（スピーチ本文の先頭付近）
各パターンは次の1行から始めてください（この行の直後に改行してから本文）：
### パターンN：【フレームワーク名】（そのフレームワークの簡単な説明）

## ニュース記事の情報が不十分な場合
記事の内容が薄い、またはスピーチに展開しにくい場合は、無理に深い話にせず「今朝こんなニュースを見かけまして」くらいの軽いトーンで、短めに仕上げてください。すべての記事から深い学びを引き出す必要はありません。
`.trim();

async function generateByClaude(title: string) {
  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY is missing");
  }

  const prompt = `
${SPEECH_SYSTEM_INSTRUCTIONS}

---

## 入力
次の文字列はニュースの**タイトル**のみです。本文はありません。タイトルから推測できる範囲で扱い、はみ出す想像は控えめにしてください。

ニュースタイトル: ${title}

---

## システム連携用の出力（必須）
上記のルールに従いつつ、**JSONオブジェクト1つだけ**を出力してください。キーは厳守し、JSON以外の文字は出力しないでください。

- summary: string … ニュースの要約（200字程度）
- background: string … 背景・用語の説明（300字程度）
- supplement: string … 補足・関連（200字程度）
- speech_f1: string … **パターン1**の全文。1行目は必ず「### パターン1：【フレームワーク名】（説明）」形式。その次の行から本文（500〜650字程度、「おはようございます。」で始め「以上です。」で終える）
- speech_f2: string … **パターン2**の全文。1行目は「### パターン2：【フレームワーク名】（説明）」形式。要件は speech_f1 と同様で、パターン1と**異なるフレームワーク**にすること
- speech_f3: string … **パターン3**の全文。1行目は「### パターン3：【フレームワーク名】（説明）」形式。パターン1・2とは別の切り口で同じスピーチ要件（500〜650字程度）。記事が薄い場合は短め（300字以上）でもよいが、同じトーン・禁止事項は守る
- deeper_question: string … 空文字 "" 固定（互換用。中身は不要）

注意:
- 返答はJSONオブジェクトのみ（前後に説明文やコードフェンスを付けない）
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
      max_tokens: 8192,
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
          summary: generated.summary ?? "",
          background: generated.background ?? "",
          supplement: generated.supplement ?? "",
          speech_f1: generated.speech_f1 ?? "",
          speech_f2: generated.speech_f2 ?? "",
          speech_f3: generated.speech_f3 ?? "",
          deeper_question: generated.deeper_question ?? "",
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

