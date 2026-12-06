import type { Metadata } from "next";
import { Suspense } from "react";
import NavProgress from "@/components/admin/NavProgress";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin · The Celebrations" }, robots: { index: false, follow: false } };

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return (
    <div className="admin-shell min-h-screen bg-neutral-50 font-sans text-neutral-900 [color-scheme:light]">
      {/* Normal system cursor in the admin: pointer on anything clickable, text cursor in fields. */}
      <style>{`body.grain::after{display:none}
        .admin-shell button:not(:disabled), .admin-shell a[href], .admin-shell select, .admin-shell summary,
        .admin-shell [role="button"], .admin-shell input[type="checkbox"], .admin-shell input[type="file"], .admin-shell label:has(> input[type="checkbox"]) { cursor: pointer; }
        .admin-shell button:disabled { cursor: not-allowed; }
        .admin-shell button[aria-busy="true"] { cursor: wait; }`}</style>
      <Suspense fallback={null}><NavProgress /></Suspense>
      {children}
    </div>
  );
}
