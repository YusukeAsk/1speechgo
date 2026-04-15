import Link from "next/link";
import { redirect } from "next/navigation";

import { SubscribeButtons } from "@/components/subscribe-buttons";
import { SubscriptionManageActions } from "@/components/subscription-manage-actions";
import { ProfileForm } from "@/components/profile-form";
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

const headingColor = "#0F2540";
const mutedColor = "#64748B";
const cardClass =
  "rounded-2xl border border-[#E2E8F0] bg-white shadow-[0_2px_12px_rgba(15,37,64,0.07)]";

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const checkoutRaw = searchParams.checkout;
  const checkout =
    typeof checkoutRaw === "string" ? checkoutRaw : undefined;

  const [{ data: subRow }, { data: profileRow }] = await Promise.all([
    supabase
      .from("subscriptions")
      .select(
        "plan,status,current_period_end,stripe_subscription_id,cancel_at_period_end",
      )
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("user_profiles")
      .select("industry,job_type,age,speech_style,referral_code")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  const subscription: Subscription | null = subRow
    ? {
        plan: (subRow.plan as Subscription["plan"]) ?? "free",
        status: (subRow.status as Subscription["status"]) ?? "inactive",
      }
    : null;

  const isPro = isProSubscription(subscription);

  return (
    <div className="min-h-screen pb-10" style={{ backgroundColor: "#F1F5F9" }}>
      <main className="mx-auto w-full max-w-xl space-y-5 px-4 py-8">

        {/* チェックアウト結果メッセージ */}
        {checkout === "success" && (
          <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            お支払いの処理を受け付けました。反映まで数秒かかる場合があります。
          </p>
        )}
        {checkout === "canceled" && (
          <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            チェックアウトがキャンセルされました。
          </p>
        )}

        {/* ━━━ スピーチプロフィール ━━━ */}
        <Card className={cardClass}>
          <CardHeader className="border-b border-slate-100 pb-4">
            <CardTitle className="text-lg font-bold" style={{ color: headingColor }}>
              スピーチプロフィール
            </CardTitle>
            <p className="mt-1 text-sm" style={{ color: mutedColor }}>
              {isPro
                ? "登録情報をもとに、あなた専用のパーソナライズスピーチを生成します。"
                : "プロプランに登録すると、プロフィールをもとにしたパーソナライズスピーチが利用できます。"}
            </p>
          </CardHeader>
          <CardContent className="pt-6">
            {isPro ? (
              <ProfileForm
                initialProfile={
                  profileRow
                    ? {
                        industry: profileRow.industry ?? null,
                        job_type: profileRow.job_type ?? null,
                        age: profileRow.age ?? null,
                        speech_style: profileRow.speech_style ?? null,
                      }
                    : null
                }
              />
            ) : (
              <div className="space-y-3">
                <p className="text-sm" style={{ color: mutedColor }}>
                  プロフィール設定はプロプランのみご利用いただけます。
                </p>
                <SubscribeButtons />
              </div>
            )}
          </CardContent>
        </Card>

        {/* ━━━ アカウント・プラン ━━━ */}
        <Card className={cardClass}>
          <CardHeader className="border-b border-slate-100 pb-4">
            <CardTitle className="text-lg font-bold" style={{ color: headingColor }}>
              アカウント・プラン
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 pt-6 text-sm">
            {/* メールアドレス */}
            <div>
              <p className="font-semibold" style={{ color: headingColor }}>
                メールアドレス
              </p>
              <p className="mt-0.5 break-all" style={{ color: mutedColor }}>
                {user.email}
              </p>
            </div>

            {/* プラン情報 */}
            {subRow && (
              <div className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
                <p className="font-semibold" style={{ color: headingColor }}>
                  現在のプラン
                </p>
                <p className="mt-1" style={{ color: mutedColor }}>
                  {planLabel[subscription!.plan]} ／{" "}
                  {statusLabel[subscription!.status]}
                </p>
                {subRow.current_period_end && isPro && (
                  <p className="mt-1 text-xs" style={{ color: mutedColor }}>
                    次回更新:{" "}
                    {new Date(subRow.current_period_end).toLocaleDateString(
                      "ja-JP",
                    )}
                  </p>
                )}
              </div>
            )}

            {/* プロ登録ボタン（未加入時） */}
            {!isPro && (
              <div className="space-y-2 pt-1">
                <p className="font-semibold" style={{ color: headingColor }}>
                  プロプランに登録
                </p>
                <SubscribeButtons />
              </div>
            )}

            {/* プラン変更・解約 */}
            {isPro &&
              subscription &&
              (subscription.plan === "pro_monthly" ||
                subscription.plan === "pro_yearly") && (
                <SubscriptionManageActions
                  currentPlan={subscription.plan}
                  cancelAtPeriodEnd={Boolean(subRow?.cancel_at_period_end)}
                  hasStripeSubscription={Boolean(
                    subRow?.stripe_subscription_id,
                  )}
                />
              )}

            {/* ボタン */}
            <div className="flex flex-wrap gap-2 pt-2">
              <Button asChild variant="outline" className="rounded-full">
                <Link href="/">トップへ戻る</Link>
              </Button>
              <Button
                asChild
                className="rounded-full text-white"
                style={{ backgroundColor: "#0F2540", border: "none" }}
              >
                <Link href="/logout">ログアウト</Link>
              </Button>
            </div>
          </CardContent>
        </Card>

      </main>
    </div>
  );
}
