import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Lock, ChevronRight } from "lucide-react";
import Link from "next/link";

export interface Article {
  id: number | string;
  number: number;
  category: string;
  categoryColor: string;
  title: string;
  summary: string;
  sourceName: string;
  sourceUrl: string;
  isPremium: boolean;
}

interface ArticleCardProps {
  article: Article;
  isLoggedIn?: boolean;
}

export function ArticleCard({ article, isLoggedIn = false }: ArticleCardProps) {
  const locked = article.isPremium && !isLoggedIn;

  return (
    <div
      className="relative overflow-hidden rounded-2xl"
      style={{
        backgroundColor: "#fff",
        border: "1px solid #E2E8F0",
        boxShadow: "0 2px 12px rgba(15,37,64,0.07)",
      }}
    >
      <div
        className="absolute bottom-0 left-0 top-0 w-1 rounded-l-2xl"
        style={{ backgroundColor: article.categoryColor }}
      />

      <div className="pb-4 pl-5 pr-4 pt-4">
        <div className="mb-3 flex items-center gap-2">
          <span
            className="tabular-nums text-2xl font-black leading-none"
            style={{ color: "#CBD5E1", fontVariantNumeric: "tabular-nums" }}
          >
            {String(article.number).padStart(2, "0")}
          </span>
          <Badge
            className="rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white"
            style={{ backgroundColor: article.categoryColor }}
          >
            {article.category}
          </Badge>
        </div>

        <h2
          className="mb-2 text-[15px] font-bold leading-snug text-pretty"
          style={{ color: locked ? "#94A3B8" : "#0F2540" }}
        >
          {article.title}
        </h2>

        {!locked && (
          <p className="mb-3 line-clamp-2 text-sm leading-relaxed" style={{ color: "#64748B" }}>
            {article.summary}
          </p>
        )}

        {!locked && (
          <div className="flex justify-end">
            <Link
              href={`/article/${article.id}`}
              className="flex items-center gap-1 text-xs font-semibold"
              style={{ color: "#3B82F6" }}
            >
              スピーチを読む
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}
      </div>

      {locked && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-2xl"
          style={{ backgroundColor: "rgba(255,255,255,0.90)", backdropFilter: "blur(4px)" }}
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
