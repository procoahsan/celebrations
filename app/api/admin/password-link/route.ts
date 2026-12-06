import { NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/service";
import { clientKey, rateLimit } from "@/lib/server/rate-limit";
import { emailLayout, sendEmail } from "@/lib/server/email";
import { integrations } from "@/lib/env";

export const runtime = "nodejs";

const GENERIC = "If that email has admin access, a new link is on its way. Open it once, soon after it arrives.";

/**
 * Emails a "set your password" link for an admin account.
 * The link is generated server-side and sent through Resend, so it is not subject to Supabase's
 * built-in email limit (about 2 per hour) and works on any device or browser. Only admin accounts get a
 * link, and the response is the same either way so it can't reveal which emails have accounts.
 */
export async function POST(request: Request) {
  if (!rateLimit(clientKey(request, "password-link"), 5, 15 * 60_000)) {
    return NextResponse.json({ error: "Too many requests. Please wait 15 minutes and try again." }, { status: 429 });
  }
  const parsed = z.object({ email: z.string().trim().toLowerCase().email() }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please enter a valid email." }, { status: 400 });
  const email = parsed.data.email;

  const db = createServiceClient();
  if (!db) return NextResponse.json({ error: "Sign-in isn't configured yet." }, { status: 503 });
  const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;

  // Only admins can receive a link.
  const { data: list } = await db.auth.admin.listUsers({ perPage: 1000 });
  const user = list?.users.find((u) => (u.email ?? "").toLowerCase() === email);
  const { data: admin } = user ? await db.from("admin_users").select("user_id").eq("user_id", user.id).maybeSingle() : { data: null };
  if (!user || !admin) return NextResponse.json({ ok: true, message: GENERIC });

  if (integrations.resend) {
    const { data, error } = await db.auth.admin.generateLink({ type: "recovery", email, options: { redirectTo: `${origin}/admin/set-password` } });
    if (error || !data?.properties?.action_link) {
      console.error("[password-link] generateLink:", error?.message);
      return NextResponse.json({ error: "Couldn't create a link right now. Please try again in a minute." }, { status: 502 });
    }
    const sent = await sendEmail({
      to: email,
      subject: "Set your password · The Celebrations admin",
      html: emailLayout("Set your password", `<p>Click the button below to choose a password for the admin portal. The link works once.</p><p style="margin:28px 0"><a href="${data.properties.action_link}" style="background:#0f0b0c;color:#f2ebe1;padding:12px 22px;text-decoration:none;font-family:Arial,sans-serif">Set my password</a></p><p style="color:#888;font-size:13px">If you didn't ask for this, you can ignore this email.</p>`),
    });
    if (!sent.sent) return NextResponse.json({ error: "The email couldn't be sent. Please try again in a minute." }, { status: 502 });
    return NextResponse.json({ ok: true, message: GENERIC });
  }

  // Fallback without Resend: Supabase's own (rate-limited) email.
  const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo: `${origin}/admin/set-password` });
  if (error) {
    console.error("[password-link]", error.message);
    const limited = /rate limit/i.test(error.message);
    return NextResponse.json({ error: limited ? "Too many emails were sent recently. Please wait an hour and try again." : "The email couldn't be sent. Please try again." }, { status: limited ? 429 : 502 });
  }
  return NextResponse.json({ ok: true, message: GENERIC });
}
