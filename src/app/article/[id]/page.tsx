import { notFound } from "next/navigation";
import Link from "next/link";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PersonalizedSpeechSection } from "@/components/personalized-speech-section";
import { createClient } from "@/lib/supabase/server";
import { isProSubscription, type Subscription } from "@/types/subscription";

type ArticleDetail = {
  id: string;
  title: string;
  published_at: string | null;
  created_at: string | null;
  summary: string | null;
  background: string | null;
  supplement: string | null;
  source_url: string | null;
  speech_f1: string | null;
  speech_f2: string | null;
  speech_f3: string | null;
  is_free: boolean;
};

function formatArticleDateHeader(
  publishedAt: string | null | undefined,
  createdAt: string | null | undefined,
): string {
  const raw = publishedAt ?? (createdAt ? createdAt.slice(0, 10) : null);
  if (!raw) return "日付未設定";
  const d = new Date(`${raw}T12:00:00`);
  if (Number.isNaN(d.getTime())) return "日付未設定";
  return new Intl.DateTimeFormat("ja-JP", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(d);
}

const speechMeta = [
  {
    key: "speech_f1" as const,
    tab: "①",
    fullTitle: "パターン①：王道3ステップ型",
    segmentCount: 3,
  },
  {
    key: "speech_f2" as const,
    tab: "②",
    fullTitle: "パターン②：共感・問い型",
    segmentCount: 3,
  },
  {
    key: "speech_f3" as const,
    tab: "③",
    fullTitle: "パターン③：ミクロ→マクロ型",
    segmentCount: 3,
  },
];

function splitSpeechParagraphs(
  content: string | null,
  targetCount: number,
): string[] {
  const text = (content ?? "").trim();
  if (!text) {
    return Array.from({ length: targetCount }, () => "");
  }

  if (text.includes("【") && text.includes("】")) {
    return [text];
  }

  const blocks = text
    .split(/\n\s*\n+/)
    .map((b) => b.trim())
    .filter(Boolean);

  const segments: string[] =
    blocks.length >= targetCount
      ? blocks.slice(0, targetCount)
      : (() => {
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

  return Array.from({ length: targetCount }, (_, idx) => segments[idx] ?? "");
}

const pageBg = "#F1F5F9";
const headingColor = "#0F2540";
const mutedColor = "#64748B";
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
  let hasProfile = false;
  if (user) {
    const [{ data: subscription }, { data: profile }] = await Promise.all([
      supabase
        .from("subscriptions")
        .select("plan,status")
        .eq("user_id", user.id)
        .maybeSingle<Subscription>(),
      supabase
        .from("user_profiles")
        .select("industry,job_type,age,speech_style")
        .eq("user_id", user.id)
        .maybeSingle(),
    ]);
    isPro = isProSubscription(subscription ?? null);
    hasProfile = Boolean(
      profile &&
        (profile.industry || profile.job_type || profile.age || profile.speech_style),
    );
  }

  const { data: article } = await supabase
    .from("articles")
    .select(
      "id,title,published_at,created_at,summary,background,supplement,source_url,speech_f1,speech_f2,speech_f3,is_free",
    )
    .eq("id", params.id)
    .maybeSingle<ArticleDetail>();

  if (!article) {
    notFound();
  }

  // 未ログインは無料記事のみ（RLS でも有料は返らないが二重にガード）
  if (!user && !article.is_free) {
    notFound();
  }

  const dateHeading = formatArticleDateHeader(
    article.published_at,
    article.created_at,
  );

  const speeches = speechMeta.map((m) => ({
    ...m,
    content: article[m.key],
  }));

  const cardClass =
    "rounded-2xl border border-[#E2E8F0] bg-white shadow-[0_2px_12px_rgba(15,37,64,0.07)]";

  return (
    <div className="min-h-screen pb-10" style={{ backgroundColor: pageBg }}>
      <main className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8 text-base">
        <div className="flex items-center justify-between">
          <Button
            asChild
            variant="outline"
            className="rounded-full border-[#E2E8F0] bg-white font-semibold shadow-sm hover:bg-slate-50"
            style={{ color: headingColor }}
          >
            <Link href="/">トップ画面に戻る</Link>
          </Button>
        </div>

        <Card className={cardClass}>
          <CardHeader className="space-y-3 border-b border-slate-100 pb-4">
            <p
              className="text-sm leading-relaxed"
              style={{ color: mutedColor }}
            >
              {user
                ? "スピーチ無料プランでは、掲載されているすべての記事をお読みいただけます。"
                : "スピーチ無料プランでは、ログインいただくと掲載されているすべての記事をお読みいただけます。"}
            </p>
            <CardTitle
              className="text-xl font-bold leading-snug md:text-2xl"
              style={{ color: headingColor }}
            >
              {dateHeading}
            </CardTitle>
            <p
              className="text-base font-semibold leading-snug text-pretty md:text-lg"
              style={{ color: headingColor }}
            >
              {article.title}
            </p>
          </CardHeader>
          <CardContent
            className="space-y-6 pt-6 leading-relaxed"
            style={{ color: mutedColor }}
          >
            {article.source_url ? (
              <section className="text-sm">
                <h2
                  className="mb-2 text-sm font-bold"
                  style={{ color: headingColor }}
                >
                  ソースURL
                </h2>
                <Link
                  href={article.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="break-all font-medium text-[#2563EB] underline-offset-4 hover:underline"
                >
                  {article.source_url}
                </Link>
              </section>
            ) : null}
            <section>
              <h2
                className="mb-2 text-sm font-bold"
                style={{ color: headingColor }}
              >
                要約
              </h2>
              <p className="whitespace-pre-wrap text-[15px] leading-relaxed">
                {article.summary}
              </p>
            </section>
            <section>
              <h2
                className="mb-2 text-sm font-bold"
                style={{ color: headingColor }}
              >
                背景・用語解説
              </h2>
              <p className="whitespace-pre-wrap text-[15px] leading-relaxed">
                {article.background}
              </p>
            </section>
            <section>
              <h2
                className="mb-2 text-sm font-bold"
                style={{ color: headingColor }}
              >
                補足情報
              </h2>
              <p className="whitespace-pre-wrap text-[15px] leading-relaxed">
                {article.supplement}
              </p>
            </section>
          </CardContent>
        </Card>

        {isPro ? (
          <Card className={cardClass}>
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle
                className="text-lg font-bold"
                style={{ color: headingColor }}
              >
                スピーチ
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <Tabs defaultValue="speech_f1">
                <TabsList
                  className="grid h-11 w-full grid-cols-3 gap-1 rounded-xl p-1"
                  style={{ backgroundColor: "#E2E8F0" }}
                >
                  {speeches.map((speech) => (
                    <TabsTrigger
                      key={speech.key}
                      value={speech.key}
                      title={speech.fullTitle}
                      className="rounded-lg text-base font-bold data-[state=active]:bg-white data-[state=active]:text-[#0F2540] data-[state=active]:shadow-sm"
                      style={{ color: headingColor }}
                    >
                      {speech.tab}
                    </TabsTrigger>
                  ))}
                </TabsList>
                {speeches.map((speech) => (
                  <TabsContent key={speech.key} value={speech.key} className="pt-6">
                    <h3
                      className="mb-4 text-base font-bold leading-snug"
                      style={{ color: headingColor }}
                    >
                      {speech.fullTitle}
                    </h3>
                    <div className="space-y-4">
                      {splitSpeechParagraphs(
                        speech.content,
                        speech.segmentCount,
                      )
                        .filter((para) => para.trim())
                        .map((para, i) => (
                          <p
                            key={i}
                            className="whitespace-pre-wrap text-[15px] leading-relaxed"
                            style={{ color: mutedColor }}
                          >
                            {para}
                          </p>
                        ))}
                    </div>
                  </TabsContent>
                ))}
              </Tabs>
            </CardContent>
          </Card>
        ) : (
          <Card className={cardClass}>
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle
                className="text-lg font-bold"
                style={{ color: headingColor }}
              >
                スピーチ
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-8 pt-6">
              {speeches.map((speech) => (
                <section key={speech.key}>
                  <h3
                    className="mb-4 text-base font-bold leading-snug"
                    style={{ color: headingColor }}
                  >
                    {speech.fullTitle}
                  </h3>
                  <div className="space-y-4">
                    {splitSpeechParagraphs(
                      speech.content,
                      speech.segmentCount,
                    )
                      .filter((para) => para.trim())
                      .map((para, i) => (
                        <p
                          key={i}
                          className="whitespace-pre-wrap text-[15px] leading-relaxed"
                          style={{ color: mutedColor }}
                        >
                          {para}
                        </p>
                      ))}
                  </div>
                </section>
              ))}
            </CardContent>
          </Card>
        )}

        {isPro && (
          <PersonalizedSpeechSection
            articleId={article.id}
            hasProfile={hasProfile}
          />
        )}

        <div className="flex justify-center pt-2">
          <Button
            asChild
            className="rounded-full px-8 font-bold text-white shadow-md"
            style={{ backgroundColor: "#3B82F6", border: "none" }}
          >
            <Link href="/">トップページに戻る</Link>
          </Button>
        </div>
      </main>
    </div>
  );
}
