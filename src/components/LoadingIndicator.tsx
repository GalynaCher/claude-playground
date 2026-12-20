export function LoadingIndicator({ text = 'Loading shows…' }: { text?: string }) {
  return (
    <div role="status" className="flex flex-col items-center gap-3 py-24 text-slate-700 dark:text-slate-300">
      <div className="size-10 animate-spin rounded-full border-4 border-slate-300 border-t-slate-900 dark:border-slate-700 dark:border-t-slate-100" />
      <p>{text}</p>
    </div>
  )
}
