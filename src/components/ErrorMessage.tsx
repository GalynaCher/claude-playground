import { HttpError } from '../api/tvmaze'

function describe(error: unknown): string {
  if (error instanceof HttpError) {
    return error.status === 429
      ? 'Too many requests to TVmaze. Wait a few seconds and try again.'
      : `TVmaze returned an error (HTTP ${error.status}).`
  }
  return 'Could not load data from TVmaze. Check your connection and try again.'
}

export function ErrorMessage({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="mx-auto my-16 flex max-w-md flex-col items-center gap-4 rounded-lg bg-red-50 p-6 text-center text-red-900 ring-1 ring-red-200 dark:bg-red-950 dark:text-red-100 dark:ring-red-800"
    >
      <p className="font-semibold">Something went wrong</p>
      <p>{describe(error)}</p>
      <button
        type="button"
        onClick={onRetry}
        className="rounded-md bg-red-800 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 dark:bg-red-200 dark:text-red-950 dark:hover:bg-red-300"
      >
        Try again
      </button>
    </div>
  )
}
