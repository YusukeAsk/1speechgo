export type Subscription = {
  plan: "free" | "pro_monthly" | "pro_yearly";
  status: "active" | "inactive" | "canceled" | "past_due";
};

export function isProSubscription(subscription: Subscription | null): boolean {
  return (
    subscription !== null &&
    subscription.plan !== "free" &&
    subscription.status === "active"
  );
}

