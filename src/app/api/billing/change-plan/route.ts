import { NextResponse } from "next/server";

import { getSupabaseUserInRouteHandler } from "@/lib/supabase/route-auth";
import {
  getPriceIdForBilling,
  type BillingInterval,
} from "@/lib/stripe/plans";
import { getStripe } from "@/lib/stripe/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const { supabase, user } = await getSupabaseUserInRouteHandler();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await request.json()) as { billing?: string };
    const billing = body.billing;
    if (billing !== "monthly" && billing !== "yearly") {
      return NextResponse.json(
        { error: "billing must be 'monthly' or 'yearly'" },
        { status: 400 },
      );
    }

    const { data: row } = await supabase
      .from("subscriptions")
      .select("stripe_subscription_id, plan")
      .eq("user_id", user.id)
      .maybeSingle();

    const subId = row?.stripe_subscription_id;
    if (!subId || typeof subId !== "string") {
      return NextResponse.json(
        { error: "アクティブなStripeサブスクリプションがありません" },
        { status: 400 },
      );
    }

    const targetPlan =
      billing === "monthly" ? "pro_monthly" : "pro_yearly";
    if (row.plan === targetPlan) {
      return NextResponse.json(
        { error: "すでにそのプランです" },
        { status: 400 },
      );
    }

    const newPriceId = getPriceIdForBilling(billing as BillingInterval);
    const stripe = getStripe();
    const subscription = await stripe.subscriptions.retrieve(subId);
    const item = subscription.items.data[0];
    if (!item?.id) {
      return NextResponse.json(
        { error: "サブスクリプション項目が見つかりません" },
        { status: 400 },
      );
    }

    await stripe.subscriptions.update(subId, {
      items: [{ id: item.id, price: newPriceId }],
      proration_behavior: "create_prorations",
    });

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("billing/change-plan error:", e);
    const message = e instanceof Error ? e.message : "Change plan failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
