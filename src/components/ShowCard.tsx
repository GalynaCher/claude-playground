import type { Show } from '../api/tvmaze'

export function ShowCard({ show }: { show: Show }) {
  const year = show.premiered?.slice(0, 4) ?? 'Year unknown'
  const genres = show.genres.length > 0 ? show.genres.join(', ') : 'No genres'

  return (
    <li className="flex flex-col overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700">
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
        <h2 className="font-semibold break-words text-slate-900 dark:text-slate-100">{show.name}</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">{year}</p>
        <p className="text-sm text-slate-600 dark:text-slate-400">{genres}</p>
        <p className="mt-auto pt-1 text-sm font-medium text-slate-900 dark:text-slate-100">
          {show.rating.average === null ? 'No rating' : `Rating: ${show.rating.average.toFixed(1)}`}
        </p>
      </div>
    </li>
  )
}
