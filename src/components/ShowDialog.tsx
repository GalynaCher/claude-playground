import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { fetchShowDetails, type Show, type ShowDetails } from '../api/tvmaze'
import { MIN_LOADING_MS } from '../loading'
import { ErrorMessage } from './ErrorMessage'
import { LoadingIndicator } from './LoadingIndicator'
import { ShowDetailsContent } from './ShowDetailsContent'

type Result = { kind: 'error'; error: unknown } | { kind: 'details'; details: ShowDetails }

const SCROLLBAR_HIDE_DELAY_MS = 1000

interface ShowDialogProps {
  show: Show
  /** May be called more than once before the dialog is removed. */
  onClose: () => void
}

export function ShowDialog({ show, onClose }: ShowDialogProps) {
  const titleId = useId()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const pressStartedOutside = useRef(false)
  const [scrolling, setScrolling] = useState(false)
  const scrollTimer = useRef<number | undefined>(undefined)
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<Result | null>(null)

  useLayoutEffect(() => {
    const dialog = dialogRef.current!
    dialog.showModal()
    // The browser focuses the close button, which can show a focus ring nobody asked for.
    dialog.focus()
    return () => dialog.close()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const minimumLoading = new Promise((resolve) => setTimeout(resolve, MIN_LOADING_MS))
    const finish = async (next: Result) => {
      await minimumLoading
      if (!controller.signal.aborted) setResult(next)
    }
    fetchShowDetails(show.id, controller.signal).then(
      (details) => finish({ kind: 'details', details }),
      (error: unknown) => finish({ kind: 'error', error }),
    )
    return () => controller.abort()
  }, [show.id, attempt])

  useEffect(() => () => clearTimeout(scrollTimer.current), [])

  function onScroll() {
    setScrolling(true)
    clearTimeout(scrollTimer.current)
    scrollTimer.current = window.setTimeout(() => setScrolling(false), SCROLLBAR_HIDE_DELAY_MS)
  }

  function retry() {
    // The "Try again" button is about to disappear: keep keyboard focus in the dialog.
    dialogRef.current?.focus()
    setResult(null)
    setAttempt((value) => value + 1)
  }

  return (
    <dialog
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      tabIndex={-1}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      // Browsers can skip the cancel event and close the dialog at once. The event arrives late,
      // so in development it can also come from the first of the two Strict Mode mounts.
      onClose={(event) => {
        if (!event.currentTarget.open) onClose()
      }}
      // The content covers the whole dialog, so only the backdrop has the dialog itself as a target.
      // Selecting text and releasing the mouse outside also ends in such a click: check the start too.
      onPointerDown={(event) => {
        pressStartedOutside.current = event.target === event.currentTarget
      }}
      // The second click of a double click on a card lands on the backdrop of the dialog it opened.
      onClick={(event) => {
        if (event.target === event.currentTarget && pressStartedOutside.current && event.detail < 2) onClose()
      }}
      onScrollCapture={onScroll}
      // Transparent scrollbars keep their space, so the text does not move when they appear.
      className={`${scrolling ? '' : '[scrollbar-color:transparent_transparent]'} m-auto max-h-none w-[calc(100%-2rem)] max-w-3xl overflow-hidden rounded-lg bg-white text-slate-900 shadow-xl outline-none backdrop:bg-black/60 dark:bg-slate-900 dark:text-slate-100`}
    >
      <div className="flex max-h-[calc(100dvh-2rem)] flex-col">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 p-4 dark:border-slate-700">
          <h2 id={titleId} className="max-h-[30dvh] min-w-0 overflow-y-auto text-xl font-bold break-words">
            {show.name}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="shrink-0 rounded-md bg-white p-2 text-slate-900 shadow-md hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="size-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        {/* Focusable, so the keyboard can scroll it in every browser. The dialog clips an outer outline. */}
        <div
          role="region"
          aria-label="Show details"
          tabIndex={0}
          className="min-h-0 overflow-y-auto overscroll-contain rounded-b-lg p-4 -outline-offset-2"
        >
          {result === null ? (
            <LoadingIndicator text="Loading show details…" />
          ) : result.kind === 'error' ? (
            <ErrorMessage error={result.error} onRetry={retry} />
          ) : (
            <ShowDetailsContent details={result.details} />
          )}
        </div>
      </div>
    </dialog>
  )
}
