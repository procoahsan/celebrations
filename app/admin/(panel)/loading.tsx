/** Shown instantly while an admin page loads its data (the sidebar stays in place). */
export default function AdminLoading() {
  return (
    <div role="status" aria-live="polite" className="animate-pulse">
      <span className="sr-only">Loading…</span>
      <div className="mb-8 flex items-center gap-3">
        <span aria-hidden className="h-5 w-5 animate-spin rounded-full border-2 border-neutral-400 border-t-transparent" />
        <span className="text-sm text-neutral-500">Loading…</span>
      </div>
      <div className="mb-6 h-7 w-56 rounded-md bg-neutral-200" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="rounded-xl border border-neutral-200 bg-white p-5">
            <div className="h-4 w-2/3 rounded bg-neutral-200" />
            <div className="mt-3 h-3 w-full rounded bg-neutral-100" />
            <div className="mt-2 h-3 w-5/6 rounded bg-neutral-100" />
          </div>
        ))}
      </div>
    </div>
  );
}
