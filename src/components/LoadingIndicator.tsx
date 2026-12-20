export function LoadingIndicator() {
  return (
    <div role="status" className="flex flex-col items-center gap-3 py-24 text-slate-700">
      <div className="size-10 animate-spin rounded-full border-4 border-slate-300 border-t-slate-900" />
      <p>Loading shows…</p>
    </div>
  )
}
