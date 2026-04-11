"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";

type Props = {
  currentPlan: "pro_monthly" | "pro_yearly";
  cancelAtPeriodEnd: boolean;
  hasStripeSubscription: boolean;
};

async function postJson(url: string, body: object) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    credentials: "same-origin",
  });
  const data = (await res.json()) as { error?: string };
  if (!res.ok) {
    throw new Error(data.error ?? "処理に失敗しました");
  }
}

export function SubscriptionManageActions({
  currentPlan,
  cancelAtPeriodEnd,
  hasStripeSubscription,
}: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | false>(false);

  async function run(key: string, fn: () => Promise<void>) {
    setBusy(key);
    try {
      await fn();
      router.refresh();
    } catch (e) {
      window.alert(e instanceof Error ? e.message : "エラーが発生しました");
    } finally {
      setBusy(false);
    }
  }

  if (!hasStripeSubscription) {
    return (
      <p className="text-xs text-amber-800">
        Stripe のサブスクリプション情報の反映を待っています。しばらくしてからページを更新してください。
      </p>
    );
  }

  const otherBilling = currentPlan === "pro_monthly" ? "yearly" : "monthly";
  const otherLabel =
    currentPlan === "pro_monthly" ? "年額プランに変更" : "月額プランに変更";

  return (
    <div className="space-y-4 border-t border-slate-100 pt-4">
      <div>
        <p className="mb-2 font-medium text-foreground">プランの変更</p>
        <p className="mb-2 text-xs text-muted-foreground">
          日割り按分（proration）が発生する場合があります。詳細は Stripe の請求内容をご確認ください。
        </p>
        <Button
          type="button"
          variant="outline"
          className="rounded-full font-semibold"
          disabled={busy !== false}
          onClick={() =>
            run("change", () =>
              postJson("/api/billing/change-plan", {
                billing: otherBilling,
              }),
            )
          }
        >
          {busy === "change" ? "処理中…" : otherLabel}
        </Button>
      </div>

      <div>
        <p className="mb-2 font-medium text-foreground">解約</p>
        {cancelAtPeriodEnd ? (
          <div className="space-y-2">
            <p className="text-xs text-amber-900">
              現在の請求期間終了時に解約される予定です。
            </p>
            <Button
              type="button"
              variant="outline"
              className="rounded-full font-semibold"
              disabled={busy !== false}
              onClick={() =>
                run("undo", () =>
                  postJson("/api/billing/cancel", { action: "undo_schedule" }),
                )
              }
            >
              {busy === "undo" ? "処理中…" : "解約予定を取り消す"}
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <Button
              type="button"
              variant="outline"
              className="rounded-full border-slate-300 font-semibold"
              disabled={busy !== false}
              onClick={() => {
                if (
                  !window.confirm(
                    "請求期間の終了まではプロプランをご利用いただけます。終了時に解約してよいですか？",
                  )
                ) {
                  return;
                }
                run("end", () =>
                  postJson("/api/billing/cancel", { action: "schedule_end" }),
                );
              }}
            >
              {busy === "end" ? "処理中…" : "期間終了時に解約"}
            </Button>
            <Button
              type="button"
              variant="destructive"
              className="rounded-full font-semibold"
              disabled={busy !== false}
              onClick={() => {
                if (
                  !window.confirm(
                    "すぐに解約し、プロプランを終了します。よろしいですか？（返金ポリシーは Stripe / 利用規約に従います）",
                  )
                ) {
                  return;
                }
                run("now", () =>
                  postJson("/api/billing/cancel", { action: "immediate" }),
                );
              }}
            >
              {busy === "now" ? "処理中…" : "今すぐ解約"}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
