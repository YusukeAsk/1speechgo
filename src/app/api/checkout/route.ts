import { NextResponse } from "next/server";

import { getPriceIdForBilling, type BillingInterval } from "@/lib/stripe/plans";
import { getStripe } from "@/lib/stripe/server";
import { getSupabaseUserInRouteHandler } from "@/lib/supabase/route-auth";

function getAppOrigin(request: Request): string {
  const fromHeader = request.headers.get("origin");
  if (fromHeader) return fromHeader;
  if (process.env.NEXT_PUBLIC_APP_URL) return process.env.NEXT_PUBLIC_APP_URL;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { billing?: string };
    const billing = body.billing;
    if (billing !== "monthly" && billing !== "yearly") {
      return NextResponse.json(
        { error: "billing must be 'monthly' or 'yearly'" },
        { status: 400 },
      );
    }

    const { supabase, user } = await getSupabaseUserInRouteHandler();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: existing } = await supabase
      .from("subscriptions")
      .select("stripe_customer_id")
      .eq("user_id", user.id)
      .maybeSingle();

    const priceId = getPriceIdForBilling(billing as BillingInterval);
    const origin = getAppOrigin(request);
    const stripe = getStripe();

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${origin}/profile?checkout=success`,
      cancel_url: `${origin}/profile?checkout=canceled`,
      client_reference_id: user.id,
      metadata: {
        supabase_user_id: user.id,
      },
      subscription_data: {
        metadata: {
          supabase_user_id: user.id,
        },
      },
      ...(existing?.stripe_customer_id
        ? { customer: existing.stripe_customer_id }
        : user.email
          ? { customer_email: user.email }
          : {}),
    });

    if (!session.url) {
      return NextResponse.json(
        { error: "Checkout session URL missing" },
        { status: 500 },
      );
    }

    return NextResponse.json({ url: session.url });
  } catch (e) {
    console.error("checkout error:", e);
    const message = e instanceof Error ? e.message : "Checkout failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
