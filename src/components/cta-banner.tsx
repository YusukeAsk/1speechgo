import { Button } from "@/components/ui/button";
import { Sparkles } from "lucide-react";

export function CtaBanner() {
  return (
    <div className="flex flex-col gap-3 rounded-2xl p-5" style={{ backgroundColor: "var(--navy)" }}>
      <div className="flex items-start gap-2">
        <Sparkles className="mt-0.5 h-5 w-5 flex-shrink-0" style={{ color: "var(--gold)" }} />
        <p className="text-sm font-semibold leading-snug text-white">3記事すべて読む + パーソナライズスピーチ</p>
      </div>

      <div className="flex items-baseline gap-1">
        <span className="text-3xl font-bold text-white">¥300</span>
        <span className="text-sm text-white/70">〜 / 月</span>
      </div>

      <Button
        className="w-full border-none py-5 text-base font-bold text-[var(--navy)]"
        style={{ backgroundColor: "var(--gold)" }}
      >
        プランを見る
      </Button>

      <p className="text-center text-xs text-white/60">友達を紹介すると1年無料</p>
    </div>
  );
}
