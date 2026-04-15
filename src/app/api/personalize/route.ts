import { NextRequest, NextResponse } from "next/server";
import { readFileSync } from "fs";
import { join } from "path";
import { createClient } from "@/lib/supabase/server";
import { isProSubscription, type Subscription } from "@/types/subscription";

/** システム環境変数が空の場合、.env.local から直接読み取る */
function getAnthropicApiKey(): string {
  const fromEnv = process.env.ANTHROPIC_API_KEY;
  if (fromEnv) return fromEnv;
  try {
    const content = readFileSync(join(process.cwd(), ".env.local"), "utf8");
    const match = content.match(/^ANTHROPIC_API_KEY=(.+)$/m);
    return match?.[1]?.trim() ?? "";
  } catch {
    return "";
  }
}

export async function POST(req: NextRequest) {
  try {
  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  console.log("[personalize] user:", user?.id ?? null, "authError:", authError?.message ?? null);

  if (!user) {
    return NextResponse.json({ error: "ログインが必要です" }, { status: 401 });
  }

  // プロプランチェック
  const { data: subRow, error: subError } = await supabase
    .from("subscriptions")
    .select("plan,status")
    .eq("user_id", user.id)
    .maybeSingle<Subscription>();

  console.log("[personalize] subscription:", subRow, "subError:", subError?.message ?? null);

  if (!isProSubscription(subRow ?? null)) {
    return NextResponse.json(
      { error: "プロプランへの登録が必要です" },
      { status: 403 },
    );
  }

  const body = await req.json();
  const { articleId } = body;
  console.log("[personalize] articleId:", articleId);
  if (!articleId) {
    return NextResponse.json({ error: "articleId が必要です" }, { status: 400 });
  }

  // 記事取得
  const { data: article, error: articleError } = await supabase
    .from("articles")
    .select("title,summary,background")
    .eq("id", articleId)
    .maybeSingle();

  console.log("[personalize] article:", article?.title ?? null, "articleError:", articleError?.message ?? null);

  if (!article) {
    return NextResponse.json({ error: "記事が見つかりません" }, { status: 404 });
  }

  // プロフィール取得
  const { data: profile, error: profileError } = await supabase
    .from("user_profiles")
    .select("industry,job_type,age,speech_style")
    .eq("user_id", user.id)
    .maybeSingle();

  console.log("[personalize] profile:", profile, "profileError:", profileError?.message ?? null);

  const hasProfile =
    profile &&
    (profile.industry || profile.job_type || profile.age || profile.speech_style);

  if (!hasProfile) {
    return NextResponse.json(
      { error: "プロフィールが未登録です" },
      { status: 400 },
    );
  }

  // プロフィール文字列を組み立て
  const profileParts: string[] = [];
  if (profile.industry) profileParts.push(`業種: ${profile.industry}`);
  if (profile.job_type) profileParts.push(`職種: ${profile.job_type}`);
  if (profile.age) profileParts.push(`年齢: ${profile.age}歳`);
  if (profile.speech_style) profileParts.push(`話し方の好み: ${profile.speech_style}`);
  const profileDesc = profileParts.join("、");

  const prompt = `あなたは朝礼スピーチの専門ライターです。以下のニュース記事と話者のプロフィールをもとに、その人が実際に話す1〜2分（300〜400字）のパーソナライズされた朝礼スピーチを1本作成してください。

【ニュース記事】
タイトル: ${article.title}
要約: ${article.summary ?? ""}
背景: ${article.background ?? ""}

【話者のプロフィール】
${profileDesc}

【作成ルール】
- 話者のプロフィールに合わせた具体例・比喩・立場感を自然に盛り込むこと
- 「自分ごと化」パートは話者の業種・職種・年齢に実際に沿った内容にすること
- 話し方の好みに合ったトーン・語調にすること
- 起承転結のある読みやすい構成にすること
- 「おはようございます」などの挨拶から始めること
- 冒頭に見出し・タイトル・説明文などは不要。スピーチ本文のみを出力すること
- AIっぽい抽象的な教訓・説教・過剰な三段論法は使わないこと`;

  const apiKey = getAnthropicApiKey();
  console.log("[personalize] ANTHROPIC_API_KEY length:", apiKey.length);
  if (!apiKey) {
    return NextResponse.json(
      { error: "API設定エラー" },
      { status: 500 },
    );
  }

  console.log("[personalize] Calling Anthropic API...");
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-5",
      max_tokens: 1024,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    console.error("Anthropic API error:", err);
    return NextResponse.json(
      { error: "スピーチの生成に失敗しました" },
      { status: 500 },
    );
  }

  const result = await response.json();
  const speech =
    result?.content?.[0]?.type === "text" ? result.content[0].text : null;

  if (!speech) {
    return NextResponse.json(
      { error: "スピーチの生成に失敗しました" },
      { status: 500 },
    );
  }

  return NextResponse.json({ speech });

  } catch (e) {
    console.error("[personalize] Unexpected error:", e);
    return NextResponse.json({ error: "予期せぬエラーが発生しました" }, { status: 500 });
  }
}
