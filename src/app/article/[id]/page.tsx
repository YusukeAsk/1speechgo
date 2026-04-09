import { notFound } from "next/navigation";
import Link from "next/link";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { createClient } from "@/lib/supabase/server";
import { isProSubscription, type Subscription } from "@/types/subscription";

type ArticleDetail = {
  id: string;
  title: string;
  summary: string | null;
  background: string | null;
  supplement: string | null;
  source_url: string | null;
  speech_f1: string | null;
  speech_f2: string | null;
  speech_f3: string | null;
  deeper_question: string | null;
  is_free: boolean;
};

const speechLabels = {
  speech_f1: "①王道3ステップ型",
  speech_f2: "②共感・問い型",
  speech_f3: "③ミクロ→マクロ型",
} as const;

function splitSpeech(
  content: string | null,
  sectionTitles: readonly string[],
): { title: string; text: string }[] {
  const text = (content ?? "").trim();
  if (!text) {
    return sectionTitles.map((title) => ({ title, text: "" }));
  }

  // すでに【】見出しが入っている場合は、そのまま表示する（1セクション扱い）
  if (text.includes("【") && text.includes("】")) {
    return [{ title: "【本文】", text }];
  }

  // 改行区切りがある場合は、空行区切りを優先
  const blocks = text
    .split(/\n\s*\n+/)
    .map((b) => b.trim())
    .filter(Boolean);

  const targetCount = sectionTitles.length;
  const segments: string[] =
    blocks.length >= targetCount
      ? blocks.slice(0, targetCount)
      : (() => {
          // 句点で大まかに分割して、均等にまとめる
          const sentences = text
            .split("。")
            .map((s) => s.trim())
            .filter(Boolean)
            .map((s) => `${s}。`);

          if (sentences.length <= 1) return [text];

          const per = Math.ceil(sentences.length / targetCount);
          const out: string[] = [];
          for (let i = 0; i < targetCount; i++) {
            const chunk = sentences.slice(i * per, (i + 1) * per).join("");
            if (chunk) out.push(chunk);
          }
          return out.length ? out : [text];
        })();

  return sectionTitles.map((title, idx) => ({
    title,
    text: segments[idx] ?? "",
  }));
}

export default async function ArticleDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let isPro = false;
  if (user) {
    const { data: subscription } = await supabase
      .from("subscriptions")
      .select("plan,status")
      .eq("user_id", user.id)
      .maybeSingle<Subscription>();
    isPro = isProSubscription(subscription ?? null);
  }

  const { data: article } = await supabase
    .from("articles")
    .select(
      "id,title,summary,background,supplement,source_url,speech_f1,speech_f2,speech_f3,deeper_question,is_free",
    )
    .eq("id", params.id)
    .maybeSingle<ArticleDetail>();

  if (!article) {
    notFound();
  }

  if (!isPro && !article.is_free) {
    notFound();
  }

  const speeches = [
    { key: "speech_f1", label: speechLabels.speech_f1, content: article.speech_f1 },
    { key: "speech_f2", label: speechLabels.speech_f2, content: article.speech_f2 },
    { key: "speech_f3", label: speechLabels.speech_f3, content: article.speech_f3 },
  ] as const;

  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8 text-base">
      <div className="flex items-center justify-between">
        <Button asChild variant="outline">
          <Link href="/">トップ画面に戻る</Link>
        </Button>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>{article.title}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5 leading-relaxed text-muted-foreground">
          {article.source_url ? (
            <section className="text-sm">
              <h2 className="mb-1 font-semibold text-foreground">ソースURL</h2>
              <Link
                href={article.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="break-all text-primary underline-offset-4 hover:underline"
              >
                {article.source_url}
              </Link>
            </section>
          ) : null}
          <section>
            <h2 className="mb-1 font-semibold text-foreground">要約</h2>
            <p className="whitespace-pre-wrap">{article.summary}</p>
          </section>
          <section>
            <h2 className="mb-1 font-semibold text-foreground">背景・用語解説</h2>
            <p className="whitespace-pre-wrap">{article.background}</p>
          </section>
          <section>
            <h2 className="mb-1 font-semibold text-foreground">補足情報</h2>
            <p className="whitespace-pre-wrap">{article.supplement}</p>
          </section>
        </CardContent>
      </Card>

      {isPro ? (
        <Card>
          <CardHeader>
            <CardTitle>スピーチ（有料プラン）</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="speech_f1">
              <TabsList className="grid w-full grid-cols-3">
                {speeches.map((speech) => (
                  <TabsTrigger key={speech.key} value={speech.key}>
                    {speech.label}
                  </TabsTrigger>
                ))}
              </TabsList>
              {speeches.map((speech) => (
                <TabsContent key={speech.key} value={speech.key} className="pt-4">
                  <div className="space-y-4">
                    {splitSpeech(
                      speech.content,
                      speech.key === "speech_f1"
                        ? (["【ニュース紹介】", "【自分ごと化】", "【仕事への転用】"] as const)
                        : speech.key === "speech_f2"
                          ? (["【共感】", "【問い】", "【仮説】"] as const)
                          : (["【ミクロ】", "【マクロ】", "【着地】"] as const),
                    ).map((seg) => (
                      <section key={seg.title}>
                        <h3 className="mb-1 font-semibold text-foreground">
                          {seg.title}
                        </h3>
                        <p className="whitespace-pre-wrap leading-relaxed">
                          {seg.text}
                        </p>
                      </section>
                    ))}
                  </div>
                </TabsContent>
              ))}
            </Tabs>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>スピーチ（無料プラン）</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {speeches.map((speech) => (
              <section key={speech.key}>
                <h3 className="mb-2 font-semibold">{speech.label}</h3>
                <div className="space-y-4">
                  {splitSpeech(
                    speech.content,
                    speech.key === "speech_f1"
                      ? (["【ニュース紹介】", "【自分ごと化】", "【仕事への転用】"] as const)
                      : speech.key === "speech_f2"
                        ? (["【共感】", "【問い】", "【仮説】"] as const)
                        : (["【ミクロ】", "【マクロ】", "【着地】"] as const),
                  ).map((seg) => (
                    <section key={seg.title}>
                      <h4 className="mb-1 font-semibold text-foreground">
                        {seg.title}
                      </h4>
                      <p className="whitespace-pre-wrap leading-relaxed">
                        {seg.text}
                      </p>
                    </section>
                  ))}
                </div>
              </section>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>一歩踏み込む問い</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="whitespace-pre-wrap leading-relaxed">
            {article.deeper_question}
          </p>
        </CardContent>
      </Card>
    </main>
  );
}

