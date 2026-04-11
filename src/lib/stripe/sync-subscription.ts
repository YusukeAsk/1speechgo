import type { SupabaseClient } from "@supabase/supabase-js";

import { planFromStripePriceId } from "@/lib/stripe/plans";

/**
 * Webhook / API から渡す Stripe Subscription オブジェクトの最小形。
 * （stripe パッケージの型名がアプリの Subscription と衝突するため明示する）
 */
export type StripeSubscriptionPayload = {
  id: string;
  status: string;
  customer: string;
  metadata?: Record<string, string> | null;
  items: { data: Array<{ price?: { id?: string } | null }> };
  current_period_start: number;
  current_period_end: number;
  cancel_at_period_end: boolean | null;
};

export function mapStripeStatusToDb(
  status: string,
): "active" | "inactive" | "canceled" | "past_due" {
  switch (status) {
    case "active":
    case "trialing":
      return "active";
    case "past_due":
      return "past_due";
    case "canceled":
    case "unpaid":
    case "incomplete_expired":
      return "canceled";
    default:
      return "inactive";
  }
}

function primaryPriceId(stripeSub: StripeSubscriptionPayload): string | undefined {
  return stripeSub.items.data[0]?.price?.id;
}

export async function upsertSubscriptionFromStripe(
  admin: SupabaseClient,
  params: {
    userId: string;
    stripeCustomerId: string;
    stripeSubscriptionId: string;
    stripeSubscription: StripeSubscriptionPayload;
  },
): Promise<void> {
  const { userId, stripeCustomerId, stripeSubscriptionId, stripeSubscription } =
    params;
  const priceId = primaryPriceId(stripeSubscription);
  const plan = planFromStripePriceId(priceId) ?? "pro_monthly";
  const status = mapStripeStatusToDb(stripeSubscription.status);

  const row = {
    user_id: userId,
    stripe_customer_id: stripeCustomerId,
    stripe_subscription_id: stripeSubscriptionId,
    plan,
    status,
    current_period_start: stripeSubscription.current_period_start
      ? new Date(stripeSubscription.current_period_start * 1000).toISOString()
      : null,
    current_period_end: stripeSubscription.current_period_end
      ? new Date(stripeSubscription.current_period_end * 1000).toISOString()
      : null,
    cancel_at_period_end: stripeSubscription.cancel_at_period_end ?? false,
    updated_at: new Date().toISOString(),
  };

  const { error } = await admin.from("subscriptions").upsert(row, {
    onConflict: "user_id",
  });

  if (error) {
    throw new Error(`subscriptions upsert failed: ${error.message}`);
  }
}

/** サブスク削除・解約後に Stripe 側が消えた場合 */
export async function clearStripeSubscription(
  admin: SupabaseClient,
  userId: string,
): Promise<void> {
  const { error } = await admin
    .from("subscriptions")
    .update({
      stripe_subscription_id: null,
      plan: "free",
      status: "inactive",
      current_period_start: null,
      current_period_end: null,
      cancel_at_period_end: false,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", userId);

  if (error) {
    throw new Error(`subscriptions clear failed: ${error.message}`);
  }
}

export async function findUserIdByStripeSubscriptionId(
  admin: SupabaseClient,
  stripeSubscriptionId: string,
): Promise<string | null> {
  const { data } = await admin
    .from("subscriptions")
    .select("user_id")
    .eq("stripe_subscription_id", stripeSubscriptionId)
    .maybeSingle();

  return data?.user_id ?? null;
}
