import type { ReactNode } from 'react'
import type { ShowDetails } from '../api/tvmaze'

/** The summary is HTML from TVmaze. Only its text is used, so its markup never reaches the page. */
function summaryToParagraphs(html: string): string[] {
  const withLineBreaks = html.replace(/<br\s*\/?>|<\/p>/gi, '$&\n')
  const text = new DOMParser().parseFromString(withLineBreaks, 'text/html').body.textContent
  return text.split('\n').map((line) => line.trim()).filter((line) => line !== '')
}

/** Other protocols, such as `javascript:`, could run code when the link is clicked. */
function parseWebsite(value: string | null): URL | null {
  if (!value) return null
  try {
    const url = new URL(value)
    return /^https?:$/.test(url.protocol) ? url : null
  } catch {
    return null
  }
}

function formatSchedule({ schedule, network, webChannel }: ShowDetails): string {
  // The time is local to the channel.
  const timezone = (network?.country ?? webChannel?.country)?.timezone
  const time = schedule.time && timezone ? `${schedule.time} (${timezone})` : schedule.time
  return [schedule.days.join(', '), time].filter(Boolean).join(' at ')
}

export function ShowDetailsContent({ details }: { details: ShowDetails }) {
  const paragraphs = summaryToParagraphs(details.summary ?? '')
  const website = parseWebsite(details.officialSite)
  const fields: [label: string, value: ReactNode][] = [
    ['Premiered', details.premiered?.slice(0, 4)],
    ['Ended', details.ended?.slice(0, 4)],
    ['Status', details.status],
    ['Genres', details.genres.join(', ')],
    ['Rating', details.rating.average?.toFixed(1)],
    ['Language', details.language],
    ['Country', (details.network?.country ?? details.webChannel?.country)?.name],
    ['Show type', details.type],
    ['Schedule', formatSchedule(details)],
    [
      'Official website',
      website && (
        <a
          href={website.href}
          target="_blank"
          rel="noreferrer"
          className="underline hover:text-slate-600 dark:hover:text-slate-300"
        >
          {website.hostname.replace(/^www\./, '')}
        </a>
      ),
    ],
  ]
  const availableFields = fields.filter(([, value]) => value)

  return (
    <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
      <div className="mx-auto aspect-[210/295] w-56 shrink-0 overflow-hidden rounded-md bg-slate-200 sm:mx-0 sm:w-72 dark:bg-slate-800">
        {details.image ? (
          <img
            src={details.image.original}
            alt={`Poster of ${details.name}`}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-slate-600 dark:text-slate-300">No image</div>
        )}
      </div>
      {(paragraphs.length > 0 || availableFields.length > 0) && (
        <div className="flex min-w-0 flex-1 flex-col gap-4 break-words">
          {paragraphs.length > 0 && (
            <div className="flex flex-col gap-2 text-slate-700 dark:text-slate-300">
              {paragraphs.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>
          )}
          {availableFields.length > 0 && (
            <dl className="flex flex-col gap-2 text-sm">
              {availableFields.map(([label, value]) => (
                <div key={label} className="flex gap-3">
                  <dt className="w-28 shrink-0 text-slate-600 dark:text-slate-400">{label}</dt>
                  <dd className="min-w-0 flex-1 font-medium text-slate-900 dark:text-slate-100">{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      )}
    </div>
  )
}
