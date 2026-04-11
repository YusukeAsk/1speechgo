import { NextResponse } from "next/server";
import type Stripe from "stripe";

import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe } from "@/lib/stripe/server";
import {
  clearStripeSubscription,
  findUserIdByStripeSubscriptionId,
  type StripeSubscriptionPayload,
  upsertSubscriptionFromStripe,
} from "@/lib/stripe/sync-subscription";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const stripe = getStripe();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    console.error("STRIPE_WEBHOOK_SECRET is not set");
    return NextResponse.json(
      { error: "Webhook not configured" },
      { status: 500 },
    );
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  const rawBody = await request.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    console.error("Stripe webhook signature verification failed:", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const admin = createAdminClient();

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.mode !== "subscription") break;

        const userId =
          session.metadata?.supabase_user_id ?? session.client_reference_id;
        if (!userId) {
          console.error("checkout.session.completed: missing user id");
          break;
        }

        const subscriptionId = session.subscription;
        const customerId = session.customer;
        if (typeof subscriptionId !== "string" || typeof customerId !== "string") {
          console.error("checkout.session.completed: missing subscription or customer");
          break;
        }

        const retrieved = await stripe.subscriptions.retrieve(subscriptionId);
        const subscription =
          retrieved as unknown as StripeSubscriptionPayload;
        await upsertSubscriptionFromStripe(admin, {
          userId,
          stripeCustomerId: customerId,
          stripeSubscriptionId: subscriptionId,
          stripeSubscription: subscription,
        });
        break;
      }

      case "customer.subscription.updated": {
        const subscription =
          event.data.object as unknown as StripeSubscriptionPayload;
        const userId =
          subscription.metadata?.supabase_user_id ??
          (await findUserIdByStripeSubscriptionId(admin, subscription.id));

        if (!userId) {
          console.error("customer.subscription.updated: could not resolve user", subscription.id);
          break;
        }

        const customerId = subscription.customer as string;
        await upsertSubscriptionFromStripe(admin, {
          userId,
          stripeCustomerId: customerId,
          stripeSubscriptionId: subscription.id,
          stripeSubscription: subscription,
        });
        break;
      }

      case "customer.subscription.deleted": {
        const subscription =
          event.data.object as unknown as StripeSubscriptionPayload;
        const userId =
          subscription.metadata?.supabase_user_id ??
          (await findUserIdByStripeSubscriptionId(admin, subscription.id));

        if (!userId) {
          console.error("customer.subscription.deleted: could not resolve user", subscription.id);
          break;
        }

        await clearStripeSubscription(admin, userId);
        break;
      }

      default:
        break;
    }
  } catch (e) {
    console.error("Webhook handler error:", e);
    return NextResponse.json({ error: "Handler failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
