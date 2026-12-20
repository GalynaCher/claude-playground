import type { Show } from '../api/tvmaze'

interface ShowCardProps {
  show: Show
  onOpen: (show: Show) => void
}

export function ShowCard({ show, onOpen }: ShowCardProps) {
  const year = show.premiered?.slice(0, 4) ?? 'Year unknown'
  const genres = show.genres.length > 0 ? show.genres.join(', ') : 'No genres'

  return (
    <li className="relative flex flex-col overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-slate-200 hover:ring-2 hover:ring-slate-500 has-focus-visible:ring-3 has-focus-visible:ring-blue-600 dark:bg-slate-900 dark:ring-slate-700 dark:hover:ring-slate-400 dark:has-focus-visible:ring-blue-400">
      <div className="aspect-[210/295] bg-slate-200 dark:bg-slate-800">
        {show.image ? (
          <img
            src={show.image.medium}
            alt={`Poster of ${show.name}`}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-slate-600 dark:text-slate-300">No image</div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <h2 className="font-semibold break-words text-slate-900 dark:text-slate-100">
          {/* The ::after layer stretches the button over the whole card. The card shows the focus ring;
              outline-hidden still draws an outline in high contrast mode, which removes the ring. */}
          <button
            type="button"
            aria-haspopup="dialog"
            // App.tsx finds the card by this to return focus to it.
            data-show-id={show.id}
            onClick={() => onOpen(show)}
            className="w-full cursor-pointer text-left focus-visible:outline-hidden after:absolute after:inset-0"
          >
            {show.name}
          </button>
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">{year}</p>
        <p className="text-sm text-slate-600 dark:text-slate-400">{genres}</p>
        <p className="mt-auto pt-1 text-sm font-medium text-slate-900 dark:text-slate-100">
          {show.rating.average === null ? 'No rating' : `Rating: ${show.rating.average.toFixed(1)}`}
        </p>
      </div>
    </li>
  )
}
