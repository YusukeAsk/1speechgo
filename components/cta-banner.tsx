import { Button } from "@/components/ui/button"
import { Sparkles } from "lucide-react"

export function CtaBanner() {
  return (
    <div
      className="rounded-2xl p-5 flex flex-col gap-3"
      style={{ backgroundColor: "var(--navy)" }}
    >
      {/* Header row */}
      <div className="flex items-start gap-2">
        <Sparkles className="w-5 h-5 mt-0.5 flex-shrink-0" style={{ color: "var(--gold)" }} />
        <p className="text-white font-semibold text-sm leading-snug">
          3記事すべて読む + パーソナライズスピーチ
        </p>
      </div>

      {/* Price */}
      <div className="flex items-baseline gap-1">
        <span className="text-3xl font-bold text-white">¥300</span>
        <span className="text-sm text-white/70">〜 / 月</span>
      </div>

      {/* CTA button */}
      <Button
        className="w-full font-bold text-base py-5 text-[var(--navy)]"
        style={{ backgroundColor: "var(--gold)", border: "none" }}
      >
        プランを見る
      </Button>

      {/* Referral note */}
      <p className="text-center text-xs text-white/60">
        友達を紹介すると1年無料
      </p>
    </div>
  )
}
