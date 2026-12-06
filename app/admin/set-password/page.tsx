"use client";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { btn, input } from "@/components/admin/ui";

/**
 * Landing page for Supabase invite and password-reset links. It signs the visitor in from the link
 * (hash tokens or ?code=), then lets them choose their own password.
 */
export default function SetPasswordPage() {
  const router = useRouter();
  const supabase = createSupabaseBrowserClient();
  const [state, setState] = useState<"checking" | "ready" | "invalid" | "saving" | "done">("checking");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [resend, setResend] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) { setState("invalid"); return; }
    (async () => {
      const hash = new URLSearchParams(window.location.hash.slice(1));
      const code = new URLSearchParams(window.location.search).get("code");
      if (hash.get("error_description")) {
        setError(hash.get("error_code") === "otp_expired"
          ? "This link has already been used or has expired. Email links work only once, and some inboxes open them automatically to scan them. Request a new one below."
          : hash.get("error_description"));
        window.history.replaceState(null, "", "/admin/set-password");
        setState("invalid");
        return;
      }
      if (hash.get("access_token") && hash.get("refresh_token")) {
        const { error } = await supabase.auth.setSession({ access_token: hash.get("access_token")!, refresh_token: hash.get("refresh_token")! });
        if (error) { setError(error.message); setState("invalid"); return; }
      } else if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) { setError(error.message); setState("invalid"); return; }
      }
      window.history.replaceState(null, "", "/admin/set-password");
      const { data } = await supabase.auth.getUser();
      if (!data.user) { setState("invalid"); return; }
      setEmail(data.user.email ?? "");
      setState("ready");
    })();
  }, [supabase]);

  const requestLink = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") || "");
    const res = await fetch("/api/admin/password-link", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) }).catch(() => null);
    const json = await res?.json().catch(() => ({}));
    setResend(res?.ok ? json.message : json?.error ?? "Something went wrong. Please try again.");
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!supabase) return;
    const f = new FormData(e.currentTarget);
    const password = String(f.get("password"));
    if (password.length < 8) return setError("Please use at least 8 characters.");
    if (password !== String(f.get("confirm"))) return setError("The two passwords don't match.");
    setError(null);
    setState("saving");
    const { error } = await supabase.auth.updateUser({ password });
    if (error) { setError(error.message); setState("ready"); return; }
    setState("done");
    window.setTimeout(() => { router.replace("/admin"); router.refresh(); }, 1200);
  };

  return (
    <div className="grid min-h-screen place-items-center p-6">
      <div className="w-full max-w-sm rounded-2xl border border-neutral-200 bg-white p-8 shadow-sm">
        <p className="text-lg font-semibold">The Celebrations admin</p>
        {state === "checking" && <p className="mt-4 text-sm text-neutral-600">Checking your link…</p>}
        {state === "invalid" && (
          <div className="mt-4 grid gap-3 text-sm text-neutral-700">
            <p>{error ?? "This link is invalid or has expired."}</p>
            <form onSubmit={requestLink} className="grid gap-3">
              <label className="grid gap-1.5"><span className="font-medium">Your email</span><input name="email" type="email" required autoComplete="email" className={input} /></label>
              <button className={btn}>Email me a new link</button>
            </form>
            {resend && <p role="status" className="text-emerald-700">{resend}</p>}
          </div>
        )}
        {(state === "ready" || state === "saving") && (
          <form onSubmit={submit} className="mt-6 grid gap-4">
            <p className="text-sm text-neutral-600">Choose a password for <strong>{email}</strong>.</p>
            <label className="grid gap-1.5 text-sm"><span className="font-medium">New password</span><input name="password" type="password" minLength={8} required autoComplete="new-password" className={input} /></label>
            <label className="grid gap-1.5 text-sm"><span className="font-medium">Repeat password</span><input name="confirm" type="password" minLength={8} required autoComplete="new-password" className={input} /></label>
            {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
            <button className={btn} disabled={state === "saving"}>{state === "saving" ? "Saving…" : "Save password"}</button>
          </form>
        )}
        {state === "done" && <p className="mt-4 text-sm text-emerald-700">Password saved. Opening the admin portal…</p>}
      </div>
    </div>
  );
}
