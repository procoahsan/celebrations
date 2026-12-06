"use client";
import { useEffect, useState, type ButtonHTMLAttributes } from "react";
import { useFormStatus } from "react-dom";

/**
 * Submit button for admin forms: while the form is being saved it shows a spinner and "Working…"
 * on the button that was pressed, and disables every submit button in the form so nothing is sent twice.
 */
export default function Submit({ children, className = "", onClick, ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  const { pending } = useFormStatus();
  const [clicked, setClicked] = useState(false);
  const busy = pending && clicked;
  useEffect(() => { if (!pending) setClicked(false); }, [pending]);
  return (
    <button
      {...rest}
      type="submit"
      disabled={pending || rest.disabled}
      aria-busy={busy || undefined}
      onClick={(e) => { setClicked(true); onClick?.(e); }}
      className={`${className} ${busy ? "cursor-wait" : ""} inline-flex items-center justify-center gap-2`}
    >
      {busy && <span aria-hidden className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />}
      {busy ? <span>Working…</span> : children}
    </button>
  );
}
