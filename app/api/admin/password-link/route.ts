import { NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/service";
import { clientKey, rateLimit } from "@/lib/server/rate-limit";

export const runtime = "nodejs";

/**
 * Emails a "set your password" link for an admin account. Sent from the server so the link works in
 * any browser or device (no PKCE verifier tied to the requesting browser). Always answers the same way,
 * so it can't be used to discover which emails have accounts.
 */
export async function POST(request: Request) {
  if (!rateLimit(clientKey(request, "password-link"), 3, 15 * 60_000)) {
    return NextResponse.json({ error: "Too many requests. Please wait 15 minutes and try again." }, { status: 429 });
  }
  const parsed = z.object({ email: z.string().trim().toLowerCase().email() }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please enter a valid email." }, { status: 400 });

  const db = createServiceClient();
  if (!db) return NextResponse.json({ error: "Sign-in isn't configured yet." }, { status: 503 });

  const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
  const { error } = await db.auth.resetPasswordForEmail(parsed.data.email, { redirectTo: `${origin}/admin/set-password` });
  if (error) console.error("[password-link]", error.message);
  return NextResponse.json({ ok: true, message: "If that email has admin access, a new link is on its way. Open it once, soon after it arrives." });
}
