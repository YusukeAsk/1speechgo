import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Lock, ChevronRight, ExternalLink } from "lucide-react"

export interface Article {
  id: number
  number: number
  category: string
  categoryColor: string
  title: string
  summary: string
  sourceName: string
  sourceUrl: string
  isPremium: boolean
}

interface ArticleCardProps {
  article: Article
  isLoggedIn?: boolean
}

export function ArticleCard({ article, isLoggedIn = false }: ArticleCardProps) {
  const locked = article.isPremium && !isLoggedIn

  return (
    <div
      className="relative rounded-2xl overflow-hidden"
      style={{
        backgroundColor: "#fff",
        border: "1px solid #E2E8F0",
        boxShadow: "0 2px 12px rgba(15,37,64,0.07)",
      }}
    >
      {/* Left accent bar */}
      <div
        className="absolute left-0 top-0 bottom-0 w-1 rounded-l-2xl"
        style={{ backgroundColor: article.categoryColor }}
      />

      <div className="pl-5 pr-4 pt-4 pb-4">
        {/* Number + Category row */}
        <div className="flex items-center gap-2 mb-3">
          <span
            className="text-2xl font-black leading-none tabular-nums"
            style={{ color: "#CBD5E1", fontVariantNumeric: "tabular-nums" }}
          >
            {String(article.number).padStart(2, "0")}
          </span>
          <Badge
            className="text-[10px] font-bold px-2 py-0.5 rounded-md text-white tracking-wide uppercase"
            style={{ backgroundColor: article.categoryColor }}
          >
            {article.category}
          </Badge>
        </div>

        {/* Title */}
        <h2
          className="font-bold text-[15px] leading-snug mb-2 text-pretty"
          style={{ color: locked ? "#94A3B8" : "#0F2540" }}
        >
          {article.title}
        </h2>

        {/* Summary */}
        {!locked && (
          <p
            className="text-sm leading-relaxed mb-3 line-clamp-2"
            style={{ color: "#64748B" }}
          >
            {article.summary}
          </p>
        )}

        {/* Source */}
        <div className="flex items-center gap-1 mb-3">
          <ExternalLink className="w-3 h-3 shrink-0" style={{ color: "#94A3B8" }} />
          <a
            href={article.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] truncate hover:underline"
            style={{ color: "#94A3B8" }}
          >
            {article.sourceName} — {article.sourceUrl.replace(/^https?:\/\//, "")}
          </a>
        </div>

        {/* Read CTA */}
        {!locked && (
          <div className="flex justify-end">
            <button
              className="flex items-center gap-1 text-xs font-semibold"
              style={{ color: "#3B82F6" }}
            >
              スピーチを読む
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Premium overlay */}
      {locked && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-2xl"
          style={{ backgroundColor: "rgba(255,255,255,0.90)", backdropFilter: "blur(4px)" }}
        >
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center"
            style={{ backgroundColor: "#0F2540" }}
          >
            <Lock className="w-4.5 h-4.5 text-white" />
          </div>
          <p className="text-[13px] font-bold" style={{ color: "#0F2540" }}>
            有料プランで全文を読む
          </p>
          <Button
            size="sm"
            className="text-xs font-bold px-5 h-8 rounded-full text-white"
            style={{ backgroundColor: "#F59E0B", border: "none" }}
          >
            プランを見る
          </Button>
        </div>
      )}
    </div>
  )
}
