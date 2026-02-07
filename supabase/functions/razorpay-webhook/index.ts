import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-razorpay-signature",
};

const RAZORPAY_WEBHOOK_SECRET = Deno.env.get("RAZORPAY_WEBHOOK_SECRET");

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const signature = req.headers.get("x-razorpay-signature");
    const body = await req.text();

    // Verify webhook signature
    if (RAZORPAY_WEBHOOK_SECRET && signature) {
      const isValid = await verifyWebhookSignature(body, signature, RAZORPAY_WEBHOOK_SECRET);
      if (!isValid) {
        console.error("Invalid webhook signature");
        return new Response(
          JSON.stringify({ error: "Invalid signature" }),
          { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    const event = JSON.parse(body);
    console.log("Razorpay webhook event:", event.event);

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const eventType = event.event;
    const payload = event.payload;

    switch (eventType) {
      case "subscription.activated":
      case "subscription.charged": {
        const subscription = payload.subscription?.entity;
        if (!subscription) break;

        const userId = subscription.notes?.user_id;
        const planType = subscription.notes?.plan_type;

        if (!userId) {
          console.error("No user_id in subscription notes");
          break;
        }

        // Calculate period end based on current billing cycle
        const now = new Date();
        const periodEnd = new Date(now);
        periodEnd.setMonth(periodEnd.getMonth() + 1);

        await supabaseAdmin
          .from("subscriptions")
          .upsert({
            user_id: userId,
            plan_type: planType || "pro",
            status: "active",
            razorpay_subscription_id: subscription.id,
            razorpay_customer_id: subscription.customer_id,
            current_period_start: now.toISOString(),
            current_period_end: periodEnd.toISOString(),
            updated_at: now.toISOString(),
          }, {
            onConflict: "user_id",
          });

        console.log(`Subscription activated/charged for user ${userId}`);
        break;
      }

      case "subscription.cancelled":
      case "subscription.expired": {
        const subscription = payload.subscription?.entity;
        if (!subscription) break;

        const userId = subscription.notes?.user_id;
        if (!userId) break;

        await supabaseAdmin
          .from("subscriptions")
          .update({
            status: eventType === "subscription.cancelled" ? "cancelled" : "expired",
            updated_at: new Date().toISOString(),
          })
          .eq("razorpay_subscription_id", subscription.id);

        console.log(`Subscription ${eventType} for user ${userId}`);
        break;
      }

      case "subscription.paused": {
        const subscription = payload.subscription?.entity;
        if (!subscription) break;

        await supabaseAdmin
          .from("subscriptions")
          .update({
            status: "paused",
            updated_at: new Date().toISOString(),
          })
          .eq("razorpay_subscription_id", subscription.id);

        console.log(`Subscription paused`);
        break;
      }

      case "subscription.resumed": {
        const subscription = payload.subscription?.entity;
        if (!subscription) break;

        await supabaseAdmin
          .from("subscriptions")
          .update({
            status: "active",
            updated_at: new Date().toISOString(),
          })
          .eq("razorpay_subscription_id", subscription.id);

        console.log(`Subscription resumed`);
        break;
      }

      case "payment.failed": {
        const payment = payload.payment?.entity;
        console.error("Payment failed:", payment?.id);
        // You could send an email notification here
        break;
      }

      default:
        console.log(`Unhandled event type: ${eventType}`);
    }

    return new Response(
      JSON.stringify({ received: true }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Webhook error:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

async function verifyWebhookSignature(
  body: string,
  signature: string,
  secret: string
): Promise<boolean> {
  try {
    const encoder = new TextEncoder();
    const key = encoder.encode(secret);
    const message = encoder.encode(body);
    
    const cryptoKey = await crypto.subtle.importKey(
      "raw",
      key,
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );
    
    const expectedSignature = await crypto.subtle.sign("HMAC", cryptoKey, message);
    const hashArray = Array.from(new Uint8Array(expectedSignature));
    const generatedSignature = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    
    return generatedSignature === signature;
  } catch {
    return false;
  }
}
