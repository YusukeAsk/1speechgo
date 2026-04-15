"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

type Props = {
  articleId: string;
  hasProfile: boolean;
};

const headingColor = "#0F2540";
const mutedColor = "#64748B";
const cardClass =
  "rounded-2xl border border-[#E2E8F0] bg-white shadow-[0_2px_12px_rgba(15,37,64,0.07)]";

export function PersonalizedSpeechSection({ articleId, hasProfile }: Props) {
  const router = useRouter();
  const [speech, setSpeech] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGenerate() {
    if (!hasProfile) {
      router.push("/profile");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/personalize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ articleId }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error ?? "生成に失敗しました");
      }

      setSpeech(data.speech);
    } catch (e) {
      setError(e instanceof Error ? e.message : "エラーが発生しました");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* 生成ボタン（スピーチ生成前のみ表示） */}
      {!speech && (
        <div className="flex flex-col items-center gap-3 py-2">
          <Button
            onClick={handleGenerate}
            disabled={loading}
            className="rounded-full px-8 py-5 text-base font-bold text-white shadow-md transition-opacity disabled:opacity-60"
            style={{ backgroundColor: "#0F2540", border: "none" }}
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                生成中...
              </span>
            ) : (
              "✨ パーソナライズスピーチを生成"
            )}
          </Button>
          <p className="text-xs" style={{ color: mutedColor }}>
            {hasProfile
              ? "あなたのプロフィールをもとに専用スピーチを生成します"
              : "プロフィールを登録すると専用スピーチが生成できます →"}
          </p>
        </div>
      )}

      {/* エラー */}
      {error && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {/* 生成済みスピーチ */}
      {speech && (
        <Card className={cardClass}>
          <CardHeader className="border-b border-slate-100 pb-4">
            <CardTitle
              className="flex items-center gap-2 text-lg font-bold"
              style={{ color: headingColor }}
            >
              <span>✨</span>
              <span>パターン④：パーソナライズスピーチ</span>
            </CardTitle>
            <p className="mt-1 text-xs" style={{ color: mutedColor }}>
              あなたのプロフィールをもとに生成した専用スピーチです
            </p>
          </CardHeader>
          <CardContent className="pt-6">
            <p
              className="whitespace-pre-wrap text-[15px] leading-relaxed"
              style={{ color: mutedColor }}
            >
              {speech}
            </p>
            <div className="mt-6 flex justify-end">
              <Button
                onClick={() => setSpeech(null)}
                variant="outline"
                className="rounded-full text-xs"
                style={{ color: mutedColor }}
              >
                再生成する
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
