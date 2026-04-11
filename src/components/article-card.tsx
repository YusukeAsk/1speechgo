import { Button } from "@/components/ui/button";
import { Lock } from "lucide-react";
import Link from "next/link";

export interface Article {
  id: number | string;
  title: string;
  /** 表示用の日付（例: 2026年4月11日） */
  dateLabel: string;
  isPremium: boolean;
}

interface ArticleCardProps {
  article: Article;
  /** 有料記事を解除表示できるか（有料プラン想定） */
  canAccessPremium?: boolean;
}

export function ArticleCard({
  article,
  canAccessPremium = false,
}: ArticleCardProps) {
  const locked = article.isPremium && !canAccessPremium;

  const inner = (
    <div className="pb-4 pl-5 pr-4 pt-4">
      <p
        className="mb-2 text-xs font-semibold tabular-nums"
        style={{ color: "#64748B" }}
      >
        {article.dateLabel}
      </p>
      <h2
        className="text-[15px] font-bold leading-snug text-pretty"
        style={{ color: locked ? "#94A3B8" : "#0F2540" }}
      >
        {article.title}
      </h2>
    </div>
  );

  return (
    <div
      className="relative overflow-hidden rounded-2xl transition-shadow hover:shadow-md"
      style={{
        backgroundColor: "#fff",
        border: "1px solid #E2E8F0",
        boxShadow: "0 2px 12px rgba(15,37,64,0.07)",
      }}
    >
      <div
        className="absolute bottom-0 left-0 top-0 w-1 rounded-l-2xl"
        style={{ backgroundColor: "#3B82F6" }}
      />

      {!locked ? (
        <Link href={`/article/${article.id}`} className="block outline-none ring-offset-2 focus-visible:ring-2 focus-visible:ring-[#3B82F6]">
          {inner}
        </Link>
      ) : (
        inner
      )}

      {locked && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-2xl"
          style={{
            backgroundColor: "rgba(255,255,255,0.90)",
            backdropFilter: "blur(4px)",
          }}
        >
          <div
            className="flex h-10 w-10 items-center justify-center rounded-full"
            style={{ backgroundColor: "#0F2540" }}
          >
            <Lock className="h-4.5 w-4.5 text-white" />
          </div>
          <p className="text-[13px] font-bold" style={{ color: "#0F2540" }}>
            有料プランで全文を読む
          </p>
          <Button
            size="sm"
            className="h-8 rounded-full px-5 text-xs font-bold text-white"
            style={{ backgroundColor: "#F59E0B", border: "none" }}
          >
            プランを見る
          </Button>
        </div>
      )}
    </div>
  );
}
