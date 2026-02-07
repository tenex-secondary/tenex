import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const PAYPAL_CLIENT_ID = Deno.env.get("PAYPAL_CLIENT_ID");
const PAYPAL_SECRET = Deno.env.get("PAYPAL_SECRET");
const PAYPAL_WEBHOOK_ID = Deno.env.get("PAYPAL_WEBHOOK_ID");
const PAYPAL_BASE_URL = Deno.env.get("PAYPAL_MODE") === "live"
  ? "https://api-m.paypal.com"
  : "https://api-m.sandbox.paypal.com";

const PLAN_TO_TYPE: Record<string, string> = {
  [Deno.env.get("PAYPAL_PRO_PLAN_ID") || ""]: "pro",
  [Deno.env.get("PAYPAL_TEAM_PLAN_ID") || ""]: "team",
};

async function getPayPalAccessToken(): Promise<string> {
  const auth = btoa(`${PAYPAL_CLIENT_ID}:${PAYPAL_SECRET}`);

  const response = await fetch(`${PAYPAL_BASE_URL}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });

  const data = await response.json();
  return data.access_token;
}

async function verifyWebhook(
  accessToken: string,
  webhookId: string,
  headers: Headers,
  body: string
): Promise<boolean> {
  const response = await fetch(
    `${PAYPAL_BASE_URL}/v1/notifications/verify-webhook-signature`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        auth_algo: headers.get("paypal-auth-algo"),
        cert_url: headers.get("paypal-cert-url"),
        transmission_id: headers.get("paypal-transmission-id"),
        transmission_sig: headers.get("paypal-transmission-sig"),
        transmission_time: headers.get("paypal-transmission-time"),
        webhook_id: webhookId,
        webhook_event: JSON.parse(body),
      }),
    }
  );

  const data = await response.json();
  return data.verification_status === "SUCCESS";
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.text();
    const event = JSON.parse(body);

    console.log("Received webhook event:", event.event_type);

    // Verify webhook signature in production
    if (PAYPAL_WEBHOOK_ID && Deno.env.get("PAYPAL_MODE") === "live") {
      const accessToken = await getPayPalAccessToken();
      const isValid = await verifyWebhook(accessToken, PAYPAL_WEBHOOK_ID, req.headers, body);

      if (!isValid) {
        console.error("Invalid webhook signature");
        return new Response(
          JSON.stringify({ error: "Invalid signature" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const resource = event.resource;
    const userId = resource.custom_id;

    if (!userId) {
      console.log("No user ID in webhook, skipping");
      return new Response(JSON.stringify({ received: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    switch (event.event_type) {
      case "BILLING.SUBSCRIPTION.ACTIVATED":
      case "BILLING.SUBSCRIPTION.CREATED": {
        const planType = PLAN_TO_TYPE[resource.plan_id] || "pro";
        const periodEnd = resource.billing_info?.next_billing_time;

        await supabase
          .from("subscriptions")
          .upsert({
            user_id: userId,
            plan_type: planType,
            status: "active",
            paypal_subscription_id: resource.id,
            current_period_start: new Date().toISOString(),
            current_period_end: periodEnd,
            updated_at: new Date().toISOString(),
          }, {
            onConflict: "user_id",
          });

        console.log(`Subscription activated for user ${userId}`);
        break;
      }

      case "BILLING.SUBSCRIPTION.CANCELLED":
      case "BILLING.SUBSCRIPTION.EXPIRED": {
        await supabase
          .from("subscriptions")
          .update({
            status: "cancelled",
            updated_at: new Date().toISOString(),
          })
          .eq("user_id", userId);

        console.log(`Subscription cancelled for user ${userId}`);
        break;
      }

      case "BILLING.SUBSCRIPTION.SUSPENDED": {
        await supabase
          .from("subscriptions")
          .update({
            status: "past_due",
            updated_at: new Date().toISOString(),
          })
          .eq("user_id", userId);

        console.log(`Subscription suspended for user ${userId}`);
        break;
      }

      case "PAYMENT.SALE.COMPLETED": {
        // Successful payment - ensure subscription is active
        if (resource.billing_agreement_id) {
          await supabase
            .from("subscriptions")
            .update({
              status: "active",
              updated_at: new Date().toISOString(),
            })
            .eq("paypal_subscription_id", resource.billing_agreement_id);
        }
        break;
      }

      default:
        console.log(`Unhandled event type: ${event.event_type}`);
    }

    return new Response(JSON.stringify({ received: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Webhook error:", error);
    return new Response(
      JSON.stringify({ error: "Webhook processing failed" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
