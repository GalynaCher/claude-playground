import { useEffect, useState, type MouseEvent } from 'react'
import { fetchCatalogPage, type CatalogPage } from './api/tvmaze'
import { ErrorMessage } from './components/ErrorMessage'
import { LoadingIndicator } from './components/LoadingIndicator'
import { Pagination } from './components/Pagination'
import { ShowCard } from './components/ShowCard'

type Result = { kind: 'error'; error: unknown } | CatalogPage

function readPageFromUrl(): number {
  const value = new URLSearchParams(window.location.search).get('page') ?? ''
  const page = Number(value)
  return /^[1-9]\d*$/.test(value) && Number.isSafeInteger(page) ? page : 1
}

export function App() {
  const [page, setPage] = useState(readPageFromUrl)
  const [attempt, setAttempt] = useState(0)
  const [loaded, setLoaded] = useState<{ page: number; attempt: number; result: Result } | null>(null)

  // Ignore a result that belongs to another page or to an attempt before "Try again".
  const result = loaded?.page === page && loaded.attempt === attempt ? loaded.result : null

  useEffect(() => {
    const onPopState = () => setPage(readPageFromUrl())
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const finish = (result: Result) => {
      if (!controller.signal.aborted) setLoaded({ page, attempt, result })
    }
    fetchCatalogPage(page, controller.signal).then(finish, (error: unknown) => finish({ kind: 'error', error }))
    return () => controller.abort()
  }, [page, attempt])

  function goToPage(next: number) {
    if (next !== page) {
      window.history.pushState(null, '', `?page=${next}`)
      setPage(next)
    }
    window.scrollTo(0, 0)
  }

  function onTitleClick(event: MouseEvent) {
    // Let the browser handle clicks that open a new tab or window.
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    goToPage(1)
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-6xl px-4 py-8">
        <header className="mb-6">
          <h1 className="text-3xl font-bold text-slate-900">
            <a href="?page=1" onClick={onTitleClick} className="hover:text-slate-600">
              TV Show Catalog
            </a>
          </h1>
        </header>
        <main>
          {result ? (
            <CatalogContent
              result={result}
              onRetry={() => setAttempt((value) => value + 1)}
              onBackToFirstPage={() => goToPage(1)}
            />
          ) : (
            <LoadingIndicator />
          )}
          {/* Stays mounted across page changes, so the buttons keep keyboard focus. */}
          <Pagination page={page} hasNext={result?.kind !== 'end'} onChange={goToPage} />
        </main>
        <footer className="mt-10 border-t border-slate-200 pt-4 text-center text-sm text-slate-600">
          Data from{' '}
          <a href="https://www.tvmaze.com" className="underline hover:text-slate-900">
            TVmaze
          </a>
        </footer>
      </div>
    </div>
  )
}

interface CatalogContentProps {
  result: Result
  onRetry: () => void
  onBackToFirstPage: () => void
}

function CatalogContent({ result, onRetry, onBackToFirstPage }: CatalogContentProps) {
  if (result.kind === 'error') return <ErrorMessage error={result.error} onRetry={onRetry} />

  if (result.kind === 'end') {
    return (
      <div className="flex flex-col items-center gap-4 py-24 text-slate-700">
        <p>No more shows</p>
        <button type="button" onClick={onBackToFirstPage} className="underline hover:text-slate-900">
          Back to first page
        </button>
      </div>
    )
  }

  if (result.shows.length === 0) {
    return <p className="py-24 text-center text-slate-700">No shows on this page</p>
  }

  return (
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {result.shows.map((show) => (
        <ShowCard key={show.id} show={show} />
      ))}
    </ul>
  )
}
