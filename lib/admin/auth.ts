import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Server-side admin gate: a signed-in Supabase user who is listed in public.admin_users.
 * Cached per request, so the layout and the page share one check. The sign-in token is verified
 * locally (getClaims, asymmetric JWT) instead of a network round trip; only the admin lookup hits the database.
 */
export const requireAdmin = cache(async () => {
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/admin/login?setup=1");
  const { data: claimsData } = await supabase.auth.getClaims();
  const claims = claimsData?.claims;
  if (!claims?.sub) redirect("/admin/login");
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/admin/login?denied=1");
  return { supabase, user: { id: claims.sub, email: (claims.email as string | undefined) ?? null } };
});
