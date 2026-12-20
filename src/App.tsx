import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { fetchCatalogPage, fetchSearchPage, MAX_QUERY_LENGTH, type CatalogPage, type Show } from './api/tvmaze'
import { ErrorMessage } from './components/ErrorMessage'
import { LoadingIndicator } from './components/LoadingIndicator'
import { Pagination } from './components/Pagination'
import { SearchForm } from './components/SearchForm'
import { ShowCard } from './components/ShowCard'
import { ShowDialog } from './components/ShowDialog'
import { ThemeToggle } from './components/ThemeToggle'
import { MIN_LOADING_MS } from './loading'

type Result = { kind: 'error'; error: unknown } | CatalogPage

/** An empty `query` means the plain catalog. */
interface View {
  query: string
  page: number
}

function readViewFromUrl(): View {
  const params = new URLSearchParams(window.location.search)
  const value = params.get('page') ?? ''
  const page = Number(value)
  return {
    query: (params.get('q') ?? '').trim().slice(0, MAX_QUERY_LENGTH),
    page: /^[1-9]\d*$/.test(value) && Number.isSafeInteger(page) ? page : 1,
  }
}

/** The history entry of an open show. The show is kept, so Forward and reload can open it again. */
interface ShowEntry {
  show: Show
}

function readShowFromHistory(): Show | null {
  const state: unknown = window.history.state
  const show = (state as Partial<ShowEntry> | null)?.show
  return typeof show?.id === 'number' && typeof show.name === 'string' ? show : null
}

function viewToUrl({ query, page }: View): string {
  return query === '' ? `?page=${page}` : `?${new URLSearchParams({ q: query, page: String(page) })}`
}

export function App() {
  const [{ query, page }, setView] = useState(readViewFromUrl)
  const [searchText, setSearchText] = useState(query)
  const [attempt, setAttempt] = useState(0)
  const [loaded, setLoaded] = useState<(View & { attempt: number; result: Result }) | null>(null)
  const [selected, setSelected] = useState(readShowFromHistory)
  const isClosingShow = useRef(false)

  // Ignore a result that belongs to another search or page, or to an earlier attempt.
  const result =
    loaded?.query === query && loaded.page === page && loaded.attempt === attempt ? loaded.result : null
  const noMatches = query !== '' && result?.kind === 'shows' && result.shows.length === 0
  // While a page loads, "Next" stays enabled to keep keyboard focus. The first page of a search
  // is the exception: it is usually the only one.
  const hasNext = result?.kind === 'shows' ? result.hasNext : result?.kind !== 'end' && (query === '' || page > 1)

  useEffect(() => {
    const onPopState = () => {
      isClosingShow.current = false
      setSelected(readShowFromHistory())
      const view = readViewFromUrl()
      // An open show has its own history entry with the same URL. Leaving it must not reset
      // text typed in the search field.
      if (view.query === query && view.page === page) return
      setView(view)
      setSearchText(view.query)
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [query, page])

  useEffect(() => {
    if (!selected) return
    // Runs after the dialog is removed: until then the page behind it cannot take focus.
    // The card is missing if Back went to another page, or if the dialog was opened by reload or Forward
    // before the catalog loaded.
    return () =>
      document
        .querySelector<HTMLElement>(`[data-show-id="${selected.id}"]`)
        ?.focus({ preventScroll: true })
  }, [selected])

  useEffect(() => {
    const controller = new AbortController()
    const minimumLoading =
      query === '' ? null : new Promise((resolve) => setTimeout(resolve, MIN_LOADING_MS))
    const finish = async (result: Result) => {
      await minimumLoading
      if (!controller.signal.aborted) setLoaded({ query, page, attempt, result })
    }
    const request =
      query === '' ? fetchCatalogPage(page, controller.signal) : fetchSearchPage(query, page, controller.signal)
    request.then(finish, (error: unknown) => finish({ kind: 'error', error }))
    return () => controller.abort()
  }, [query, page, attempt])

  function goTo(next: View) {
    if (next.query !== query || next.page !== page) {
      window.history.pushState(null, '', viewToUrl(next))
      setView(next)
    }
    setSearchText(next.query)
    window.scrollTo(0, 0)
  }

  function openShow(show: Show) {
    // The extra history entry lets the browser's Back button close the dialog, and Forward reopen it.
    const entry: ShowEntry = { show }
    window.history.pushState(entry, '', window.location.href)
    isClosingShow.current = false
    setSelected(show)
  }

  function closeShow() {
    // Going back is asynchronous, so a second request, for example a double click, could leave the catalog.
    if (isClosingShow.current) return
    isClosingShow.current = true
    // The popstate listener removes the dialog.
    window.history.back()
  }

  function search(nextQuery: string) {
    goTo({ query: nextQuery, page: 1 })
    // Repeating the same search, for example after an error, sends the request again.
    setAttempt((value) => value + 1)
  }

  function onTitleClick(event: MouseEvent) {
    // Let the browser handle clicks that open a new tab or window.
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    goTo({ query: '', page: 1 })
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <div className="mx-auto max-w-6xl px-4 py-8">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100">
            <a href="?page=1" onClick={onTitleClick} className="hover:text-slate-600 dark:hover:text-slate-300">
              TV Show Catalog
            </a>
          </h1>
          <ThemeToggle />
        </header>
        <main>
          <SearchForm
            text={searchText}
            onTextChange={setSearchText}
            onSearch={search}
            onClear={() => goTo({ query: '', page: 1 })}
          />
          {noMatches ? (
            <p role="status" className="py-24 text-center break-words text-slate-700 dark:text-slate-300">
              No shows found for “{query}”
            </p>
          ) : result ? (
            <CatalogContent
              result={result}
              onRetry={() => setAttempt((value) => value + 1)}
              onBackToFirstPage={() => goTo({ query, page: 1 })}
              onOpenShow={openShow}
            />
          ) : (
            <LoadingIndicator />
          )}
          {/* Stays mounted across page changes, so the buttons keep keyboard focus. */}
          {!noMatches && <Pagination page={page} hasNext={hasNext} onChange={(next) => goTo({ query, page: next })} />}
        </main>
        <footer className="mt-10 border-t border-slate-200 pt-4 text-center text-sm text-slate-600 dark:border-slate-800 dark:text-slate-400">
          Data from{' '}
          <a href="https://www.tvmaze.com" className="underline hover:text-slate-900 dark:hover:text-slate-100">
            TVmaze
          </a>
        </footer>
      </div>
      {selected && <ShowDialog key={selected.id} show={selected} onClose={closeShow} />}
    </div>
  )
}

interface CatalogContentProps {
  result: Result
  onRetry: () => void
  onBackToFirstPage: () => void
  onOpenShow: (show: Show) => void
}

function CatalogContent({ result, onRetry, onBackToFirstPage, onOpenShow }: CatalogContentProps) {
  if (result.kind === 'error') return <ErrorMessage error={result.error} onRetry={onRetry} />

  if (result.kind === 'end') {
    return (
      <div className="flex flex-col items-center gap-4 py-24 text-slate-700 dark:text-slate-300">
        <p>No more shows</p>
        <button type="button" onClick={onBackToFirstPage} className="underline hover:text-slate-900 dark:hover:text-slate-100">
          Back to first page
        </button>
      </div>
    )
  }

  if (result.shows.length === 0) {
    return <p className="py-24 text-center text-slate-700 dark:text-slate-300">No shows on this page</p>
  }

  return (
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {result.shows.map((show) => (
        <ShowCard key={show.id} show={show} onOpen={onOpenShow} />
      ))}
    </ul>
  )
}
