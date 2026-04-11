export type BillingInterval = "monthly" | "yearly";

export function getPriceIdForBilling(interval: BillingInterval): string {
  const id =
    interval === "monthly"
      ? process.env.STRIPE_PRICE_ID_PRO_MONTHLY
      : process.env.STRIPE_PRICE_ID_PRO_YEARLY;
  const trimmed = id?.trim() ?? "";
  if (!trimmed) {
    throw new Error(
      interval === "monthly"
        ? "STRIPE_PRICE_ID_PRO_MONTHLY is not set"
        : "STRIPE_PRICE_ID_PRO_YEARLY is not set",
    );
  }
  if (trimmed.startsWith("prod_")) {
    throw new Error(
      "環境変数に商品ID（prod_…）が入っています。Stripeダッシュボードの「価格」の price_… を STRIPE_PRICE_ID_PRO_MONTHLY / YEARLY に設定してください。",
    );
  }
  if (!trimmed.startsWith("price_")) {
    throw new Error(
      "価格IDは price_ で始まる必要があります。Stripeダッシュボードの商品詳細から「価格」のIDを確認してください。",
    );
  }
  return trimmed;
}

export function planFromStripePriceId(
  priceId: string | undefined | null,
): "pro_monthly" | "pro_yearly" | null {
  if (!priceId) return null;
  const monthly = process.env.STRIPE_PRICE_ID_PRO_MONTHLY?.trim();
  const yearly = process.env.STRIPE_PRICE_ID_PRO_YEARLY?.trim();
  if (monthly && priceId === monthly) return "pro_monthly";
  if (yearly && priceId === yearly) return "pro_yearly";
  return null;
}
