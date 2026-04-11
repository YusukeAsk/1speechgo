import { NextResponse } from "next/server";

import { getSupabaseUserInRouteHandler } from "@/lib/supabase/route-auth";
import { getStripe } from "@/lib/stripe/server";

export const runtime = "nodejs";

type CancelBody = {
  action?: string;
};

/**
 * action:
 * - schedule_end … 請求期間終了時に解約（cancel_at_period_end）
 * - immediate … 直ちに解約
 * - undo_schedule … 予定していた期間終了解約を取り消し
 */
export async function POST(request: Request) {
  try {
    const { supabase, user } = await getSupabaseUserInRouteHandler();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await request.json()) as CancelBody;
    const action = body.action;

    if (
      action !== "schedule_end" &&
      action !== "immediate" &&
      action !== "undo_schedule"
    ) {
      return NextResponse.json(
        {
          error:
            "action must be 'schedule_end', 'immediate', or 'undo_schedule'",
        },
        { status: 400 },
      );
    }

    const { data: row } = await supabase
      .from("subscriptions")
      .select("stripe_subscription_id")
      .eq("user_id", user.id)
      .maybeSingle();

    const subId = row?.stripe_subscription_id;
    if (!subId || typeof subId !== "string") {
      return NextResponse.json(
        { error: "アクティブなStripeサブスクリプションがありません" },
        { status: 400 },
      );
    }

    const stripe = getStripe();

    if (action === "undo_schedule") {
      await stripe.subscriptions.update(subId, {
        cancel_at_period_end: false,
      });
      return NextResponse.json({ ok: true });
    }

    if (action === "schedule_end") {
      await stripe.subscriptions.update(subId, {
        cancel_at_period_end: true,
      });
      return NextResponse.json({ ok: true });
    }

    await stripe.subscriptions.cancel(subId);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("billing/cancel error:", e);
    const message = e instanceof Error ? e.message : "Cancel failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
