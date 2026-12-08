// @ts-ignore - Supabase Edge Functions resolve npm specifiers through Deno.
import webpush from "npm:web-push@3.6.7";
// @ts-ignore Deno resolves relative TypeScript imports.
import {
  createServiceClient,
  corsHeaders,
  jsonResponse,
  requireAdmin
} from "../_shared/http.ts";

declare const Deno: {
  serve: (handler: (request: Request) => Promise<Response> | Response) => void;
  env: { get: (name: string) => string | undefined };
};

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return jsonResponse({ error: "Method not allowed." }, 405);

  try {
    const admin = createServiceClient();
    const authorization = await requireAdmin(request, admin);
    if (authorization.error) return authorization.error;

    const publicKey = Deno.env.get("WEB_PUSH_VAPID_PUBLIC_KEY");
    const privateKey = Deno.env.get("WEB_PUSH_VAPID_PRIVATE_KEY");
    const subject = Deno.env.get("WEB_PUSH_VAPID_SUBJECT") || "mailto:admin@metros.study";
    if (!publicKey || !privateKey) {
      return jsonResponse({ error: "VAPID keys are not configured." }, 500);
    }

    webpush.setVapidDetails(subject, publicKey, privateKey);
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
        .select("user_id,endpoint,p256dh,auth,announcement_enabled")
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
      const { data: profile, error: profileError } = await admin
        .from("profiles")
        .select("preferences")
        .eq("id", subscription.user_id)
        .maybeSingle();
      if (profileError) throw profileError;
      if (!subscription.announcement_enabled || profile?.preferences?.announcementAlerts === false) {
        await admin.from("push_notification_queue").update({
          sent_at: new Date().toISOString(),
          error: "Announcement notifications are disabled for this device or account"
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
          page: "notifications",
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
    return jsonResponse({ sent, failed, processed: (queue || []).length });
  } catch (error) {
    return jsonResponse({
      error: error instanceof Error ? error.message : "Web Push processing failed."
    }, 500);
  }
});
