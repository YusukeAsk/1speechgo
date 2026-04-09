import { Header } from "@/components/header";
import { ArticleCard, type Article } from "@/components/article-card";
import { CtaBanner } from "@/components/cta-banner";
import { createClient } from "@/lib/supabase/server";
import { isProSubscription, type Subscription } from "@/types/subscription";

function formatJapaneseDateNow(): string {
  const parts = new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    weekday: "short",
  }).formatToParts(new Date());

  const lookup = (type: string) => parts.find((p) => p.type === type)?.value;
  const y = lookup("year");
  const m = lookup("month");
  const d = lookup("day");
  const w = lookup("weekday");
  return `${y}年${m}月${d}日（${w}）`;
}

const articles: Article[] = [
  {
    id: 1,
    number: 1,
    category: "経済",
    categoryColor: "#3B82F6",
    title: "日銀、追加利上げを検討──円高進行で輸出企業に影響も",
    summary:
      "日本銀行が今月の金融政策決定会合で追加利上げを検討していることが明らかになった。円高の進行により輸出企業の業績への影響が懸念されている。",
    sourceName: "日本経済新聞",
    sourceUrl: "https://nikkei.com",
    isPremium: false,
  },
  {
    id: 2,
    number: 2,
    category: "テック",
    categoryColor: "#10B981",
    title: "OpenAI、新モデル「GPT-5」を正式発表──業務効率化ツールへの統合が加速",
    summary:
      "OpenAIは最新AIモデル「GPT-5」を正式に発表した。前モデルより推論精度が大幅に向上しており、各社業務効率化ツールへの統合が急速に進んでいる。",
    sourceName: "TechCrunch Japan",
    sourceUrl: "https://jp.techcrunch.com",
    isPremium: true,
  },
  {
    id: 3,
    number: 3,
    category: "経営",
    categoryColor: "#F59E0B",
    title: "トヨタ、2030年に向けた新中期経営計画を発表──EV比率50%目標",
    summary:
      "トヨタ自動車は2030年を目標とした新たな中期経営計画を発表。電気自動車の販売比率を50%まで高める目標を掲げ、次世代モビリティへの転換を加速する方針だ。",
    sourceName: "Reuters Japan",
    sourceUrl: "https://jp.reuters.com",
    isPremium: true,
  },
];

type DbArticle = {
  id: string;
  title: string;
  category: string | null;
  summary: string | null;
  source_url: string | null;
  is_free: boolean;
};

function toViewArticle(dbArticle: DbArticle, index: number): Article {
  const category = dbArticle.category ?? "ビジネス";
  const colorMap: Record<string, string> = {
    経済: "#3B82F6",
    テック: "#10B981",
    経営: "#F59E0B",
    ビジネス: "#3B82F6",
  };

  return {
    id: dbArticle.id,
    number: index + 1,
    category,
    categoryColor: colorMap[category] ?? "#3B82F6",
    title: dbArticle.title,
    summary: dbArticle.summary ?? "",
    sourceName: "ニュースソース",
    sourceUrl: dbArticle.source_url ?? "#",
    isPremium: !dbArticle.is_free,
  };
}

export default async function HomePage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isLoggedIn = Boolean(user);
  let isPro = false;

  if (user) {
    const { data: subscription } = await supabase
      .from("subscriptions")
      .select("plan,status")
      .eq("user_id", user.id)
      .maybeSingle<Subscription>();
    isPro = isProSubscription(subscription ?? null);
  }

  const baseQuery = supabase
    .from("articles")
    .select("id,title,category,summary,source_url,is_free")
    .order("published_at", { ascending: false })
    .order("created_at", { ascending: false });

  const query = isPro
    ? baseQuery.limit(3)
    : baseQuery.eq("is_free", true).limit(5);
  const { data } = await query;
  const displayArticles =
    data && data.length > 0
      ? data.map((article, index) => toViewArticle(article as DbArticle, index))
      : articles;

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#F1F5F9" }}>
      <Header isLoggedIn={isLoggedIn} />
      <main className="mx-auto max-w-[430px] px-4 pb-10">
        <div className="pb-4 pt-5">
          <p
            className="mb-0.5 text-[10px] font-bold uppercase tracking-[0.2em]"
            style={{ color: "#94A3B8" }}
          >
            Today&apos;s Briefing
          </p>
          <p className="text-sm font-semibold" style={{ color: "#0F2540" }}>
            {formatJapaneseDateNow()} 今日のニュース
          </p>
        </div>
        <div className="flex flex-col gap-4">
          {displayArticles.map((article) => (
            <ArticleCard
              key={article.id}
              article={article}
              isLoggedIn={isPro}
            />
          ))}
        </div>
        {!isPro && (
          <div className="mt-6">
            <CtaBanner />
          </div>
        )}
      </main>
    </div>
  );
}
