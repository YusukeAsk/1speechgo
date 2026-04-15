import { Header } from "@/components/header";
import { ArticleCard, type Article } from "@/components/article-card";
import { CtaBanner } from "@/components/cta-banner";
import { Pagination } from "@/components/pagination";
import { createClient } from "@/lib/supabase/server";
import { isProSubscription, type Subscription } from "@/types/subscription";

const PAGE_SIZE = 20;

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

function formatArticleDate(publishedAt: string | null | undefined): string {
  if (!publishedAt) return "";
  const d = new Date(`${publishedAt}T12:00:00`);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("ja-JP", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(d);
}

const articles: Article[] = [
  {
    id: 1,
    title: "日銀、追加利上げを検討──円高進行で輸出企業に影響も",
    dateLabel: "2026年4月10日",
    isPremium: false,
  },
  {
    id: 2,
    title:
      "OpenAI、新モデル「GPT-5」を正式発表──業務効率化ツールへの統合が加速",
    dateLabel: "2026年4月10日",
    isPremium: true,
  },
  {
    id: 3,
    title:
      "トヨタ、2030年に向けた新中期経営計画を発表──EV比率50%目標",
    dateLabel: "2026年4月9日",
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
  published_at: string | null;
};

function toViewArticle(dbArticle: DbArticle): Article {
  return {
    id: dbArticle.id,
    title: dbArticle.title,
    dateLabel: formatArticleDate(dbArticle.published_at) || "日付未設定",
    isPremium: !dbArticle.is_free,
  };
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: { page?: string };
}) {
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

  const currentPage = Math.max(1, parseInt(searchParams.page ?? "1", 10));
  const offset = (currentPage - 1) * PAGE_SIZE;

  let displayArticles: Article[] = articles;
  let totalPages = 1;

  if (isLoggedIn) {
    const { count } = await supabase
      .from("articles")
      .select("*", { count: "exact", head: true });
    totalPages = Math.ceil((count ?? 0) / PAGE_SIZE);

    const { data } = await supabase
      .from("articles")
      .select("id,title,category,summary,source_url,is_free,published_at")
      .order("published_at", { ascending: false })
      .order("created_at", { ascending: false })
      .range(offset, offset + PAGE_SIZE - 1);

    if (data && data.length > 0) {
      displayArticles = data.map((article) => toViewArticle(article as DbArticle));
    }
  } else {
    const { data } = await supabase
      .from("articles")
      .select("id,title,category,summary,source_url,is_free,published_at")
      .order("published_at", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(3);

    if (data && data.length > 0) {
      displayArticles = data.map((article) => toViewArticle(article as DbArticle));
    }
  }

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
              canAccessPremium={isLoggedIn}
            />
          ))}
        </div>
        {isLoggedIn && (
          <Pagination currentPage={currentPage} totalPages={totalPages} />
        )}
        {!isPro && (
          <div className="mt-6">
            <CtaBanner />
          </div>
        )}
      </main>
    </div>
  );
}
