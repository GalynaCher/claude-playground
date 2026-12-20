interface PaginationProps {
  page: number
  hasNext: boolean
  onChange: (page: number) => void
}

const buttonClass =
  'w-24 rounded-md bg-slate-900 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-300 dark:disabled:bg-slate-800 dark:disabled:text-slate-400'

export function Pagination({ page, hasNext, onChange }: PaginationProps) {
  return (
    <nav aria-label="Catalog pages" className="mt-8 flex items-center justify-center gap-4">
      <button type="button" className={buttonClass} disabled={page === 1} onClick={() => onChange(page - 1)}>
        Previous
      </button>
      <span className="text-sm text-slate-700 dark:text-slate-300">Page {page}</span>
      <button type="button" className={buttonClass} disabled={!hasNext} onClick={() => onChange(page + 1)}>
        Next
      </button>
    </nav>
  )
}
