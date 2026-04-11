import Link from "next/link";

import { SubscribeButtons } from "@/components/subscribe-buttons";
import { SubscriptionManageActions } from "@/components/subscription-manage-actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { isProSubscription, type Subscription } from "@/types/subscription";

const planLabel: Record<Subscription["plan"], string> = {
  free: "無料",
  pro_monthly: "プロ（月額）",
  pro_yearly: "プロ（年額）",
};

const statusLabel: Record<Subscription["status"], string> = {
  active: "有効",
  inactive: "未契約",
  canceled: "解約済み",
  past_due: "お支払い保留中",
};

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const checkoutRaw = searchParams.checkout;
  const checkout =
    typeof checkoutRaw === "string" ? checkoutRaw : undefined;

  const { data: subRow } = user
    ? await supabase
        .from("subscriptions")
        .select(
          "plan,status,current_period_end,stripe_subscription_id,cancel_at_period_end",
        )
        .eq("user_id", user.id)
        .maybeSingle()
    : { data: null };

  const subscription: Subscription | null = subRow
    ? {
        plan: (subRow.plan as Subscription["plan"]) ?? "free",
        status: (subRow.status as Subscription["status"]) ?? "inactive",
      }
    : null;

  const isPro = isProSubscription(subscription);

  return (
    <main className="mx-auto w-full max-w-2xl space-y-6 px-4 py-8">
      {checkout === "success" ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          お支払いの処理を受け付けました。反映まで数秒かかる場合があります。
        </p>
      ) : null}
      {checkout === "canceled" ? (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          チェックアウトがキャンセルされました。
        </p>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>プロフィール</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-muted-foreground">
          <div>
            <p className="font-medium text-foreground">ログイン中のメールアドレス</p>
            <p className="break-all">{user?.email ?? "取得できませんでした"}</p>
          </div>

          {user && subRow ? (
            <div className="rounded-lg border border-slate-100 bg-slate-50/80 px-3 py-3">
              <p className="font-medium text-foreground">プラン</p>
              <p className="mt-1">
                {planLabel[subscription!.plan] ?? subscription!.plan} /{" "}
                {statusLabel[subscription!.status] ?? subscription!.status}
              </p>
              {subRow.current_period_end && isPro ? (
                <p className="mt-1 text-xs">
                  次回更新目安:{" "}
                  {new Date(subRow.current_period_end).toLocaleDateString("ja-JP")}
                </p>
              ) : null}
            </div>
          ) : null}

          {!isPro && user ? (
            <div className="space-y-2 pt-2">
              <p className="font-medium text-foreground">プロプランに登録</p>
              <SubscribeButtons />
            </div>
          ) : null}

          {isPro &&
          user &&
          subscription &&
          (subscription.plan === "pro_monthly" ||
            subscription.plan === "pro_yearly") ? (
            <SubscriptionManageActions
              currentPlan={subscription.plan}
              cancelAtPeriodEnd={Boolean(subRow?.cancel_at_period_end)}
              hasStripeSubscription={Boolean(subRow?.stripe_subscription_id)}
            />
          ) : null}

          <div className="flex flex-wrap gap-2 pt-2">
            <Button asChild variant="outline">
              <Link href="/">トップへ戻る</Link>
            </Button>
            <Button asChild>
              <Link href="/logout">ログアウト</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
