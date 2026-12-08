// @ts-ignore - Supabase Edge Functions resolve npm specifiers through Deno.
import webpush from "npm:web-push@3.6.7";
// @ts-ignore - Supabase Edge Functions resolve npm specifiers through Deno.
import { createClient } from "npm:@supabase/supabase-js@2";

declare const Deno: {
  serve: (handler: (request: Request) => Promise<Response> | Response) => void;
  env: { get: (name: string) => string | undefined };
};

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type, x-medstudy-push-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};

function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: corsHeaders });
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const pushSecret = Deno.env.get("MEDSTUDY_PUSH_SECRET") || "";
  if (!pushSecret || request.headers.get("x-medstudy-push-secret") !== pushSecret) {
    return json({ error: "Unauthorized." }, 401);
  }

  const publicKey = Deno.env.get("WEB_PUSH_VAPID_PUBLIC_KEY");
  const privateKey = Deno.env.get("WEB_PUSH_VAPID_PRIVATE_KEY");
  const subject = Deno.env.get("WEB_PUSH_VAPID_SUBJECT") || "mailto:admin@metros.study";
  if (!publicKey || !privateKey) {
    return json({ error: "VAPID keys are not configured." }, 500);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    return json({ error: "Supabase service configuration is missing." }, 500);
  }

  webpush.setVapidDetails(subject, publicKey, privateKey);

  try {
    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false }
    });
    const { data: queue, error: queueError } = await admin
      .from("push_notification_queue")
      .select("id,subscription_id,notification_id,title,body,url")
      .is("sent_at", null)
      .limit(200);
    if (queueError) throw queueError;

    let sent = 0;
    let failed = 0;
    for (const item of queue || []) {
      const { data: subscription, error: subscriptionError } = await admin
        .from("push_subscriptions")
        .select("endpoint,p256dh,auth")
        .eq("id", item.subscription_id)
        .maybeSingle();
      if (subscriptionError) throw subscriptionError;
      if (!subscription) {
        await admin.from("push_notification_queue").update({
          sent_at: new Date().toISOString(),
          error: "Subscription no longer exists"
        }).eq("id", item.id);
        continue;
      }
      try {
        await webpush.sendNotification({
          endpoint: subscription.endpoint,
          keys: { p256dh: subscription.p256dh, auth: subscription.auth }
        }, JSON.stringify({
          title: item.title,
          body: item.body,
          url: item.url || "./",
          tag: `metros-notification-${item.notification_id || item.id}`
        }));
        sent++;
        await admin.from("push_notification_queue").update({
          sent_at: new Date().toISOString(),
          error: null
        }).eq("id", item.id);
      } catch (error) {
        failed++;
        const statusCode = typeof error === "object" && error !== null && "statusCode" in error
          ? String((error as { statusCode: unknown }).statusCode)
          : "";
        if (statusCode === "404" || statusCode === "410") {
          await admin.from("push_subscriptions").delete().eq("id", item.subscription_id);
        }
        await admin.from("push_notification_queue").update({
          sent_at: new Date().toISOString(),
          error: error instanceof Error ? error.message : String(error)
        }).eq("id", item.id);
      }
    }
    return json({ sent, failed, processed: (queue || []).length });
  } catch (error) {
    return json({
      error: error instanceof Error ? error.message : "Web Push processing failed."
    }, 500);
  }
});
