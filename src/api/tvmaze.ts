const SHOWS_URL = 'https://api.tvmaze.com/shows'
const SEARCH_URL = 'https://api.tvmaze.com/search/shows'

const SEARCH_PAGE_SIZE = 25

// TVmaze rejects long URLs with HTTP 414: 1000 encoded characters pass, 1200 do not.
// One character takes up to 9 when encoded, so 100 always fit.
export const MAX_QUERY_LENGTH = 100

// The API serves shows in blocks of up to 250. Each block is split into this many catalog pages.
const PAGES_PER_BLOCK = 10

// Fills whole rows in every grid layout: 2, 3, 4 or 6 columns.
const CARD_GROUP = 12
const FULL_PAGE_SIZE = 2 * CARD_GROUP

// A block with fewer shows is either the last one, still being filled, or has many deleted shows.
const SHORT_BLOCK_SIZE = 200

export interface Show {
  id: number
  name: string
  genres: string[]
  premiered: string | null
  rating: { average: number | null }
  image: { medium: string; original: string } | null
}

interface Channel {
  country: { name: string; timezone: string } | null
}

export interface ShowDetails extends Show {
  type: string | null
  language: string | null
  status: string | null
  ended: string | null
  officialSite: string | null
  /** A missing time is an empty string. */
  schedule: { time: string; days: string[] }
  network: Channel | null
  /** The streaming service, for shows that are not on a TV network. */
  webChannel: Channel | null
  /** HTML. */
  summary: string | null
}

export type CatalogPage = { kind: 'shows'; shows: Show[]; hasNext: boolean } | { kind: 'end' }

export class HttpError extends Error {
  readonly status: number

  constructor(status: number) {
    super(`TVmaze responded with HTTP ${status}`)
    this.name = 'HttpError'
    this.status = status
  }
}

async function fetchJson<T>(url: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal })
  if (!response.ok) throw new HttpError(response.status)
  return response.json()
}

const blockCache = new Map<number, Show[] | null>()

/** Returns null when the block is past the end of the list. */
async function fetchBlock(block: number, signal: AbortSignal): Promise<Show[] | null> {
  const cached = blockCache.get(block)
  if (cached !== undefined) return cached

  let shows: Show[] | null
  try {
    shows = await fetchJson<Show[]>(`${SHOWS_URL}?page=${block}`, signal)
  } catch (error) {
    // TVmaze marks the end of the list with a 404.
    if (!(error instanceof HttpError && error.status === 404)) throw error
    shows = null
  }
  blockCache.set(block, shows)
  return shows
}

/** Loads one catalog page. `page` starts at 1. */
export async function fetchCatalogPage(page: number, signal: AbortSignal): Promise<CatalogPage> {
  const index = page - 1
  const block = Math.floor(index / PAGES_PER_BLOCK)
  const part = index % PAGES_PER_BLOCK

  const shows = await fetchBlock(block, signal)
  if (!shows) return { kind: 'end' }

  // Fill the pages of a short last block one by one, so the catalog does not end in near-empty pages.
  if (shows.length < SHORT_BLOCK_SIZE && (await fetchBlock(block + 1, signal)) === null) {
    const start = part * FULL_PAGE_SIZE
    if (start >= shows.length) return { kind: 'end' }
    return { kind: 'shows', shows: shows.slice(start, start + FULL_PAGE_SIZE), hasNext: true }
  }

  // Blocks have gaps left by deleted shows, so their length varies. Split them by whole groups,
  // so only the last page of a block can end with an incomplete row. A block with too few groups
  // to fill every page is split by single shows instead, to avoid empty pages.
  const groups = Math.ceil(shows.length / CARD_GROUP)
  const [units, unitSize] = groups >= PAGES_PER_BLOCK ? [groups, CARD_GROUP] : [shows.length, 1]
  const start = Math.floor((part * units) / PAGES_PER_BLOCK) * unitSize
  const end = Math.floor(((part + 1) * units) / PAGES_PER_BLOCK) * unitSize
  return { kind: 'shows', shows: shows.slice(start, end), hasNext: true }
}

export function fetchShowDetails(id: number, signal: AbortSignal): Promise<ShowDetails> {
  return fetchJson<ShowDetails>(`${SHOWS_URL}/${id}`, signal)
}

/**
 * Loads one page of shows whose name matches `query`. `page` starts at 1.
 * TVmaze returns only its best matches (10 at the time of writing) and has no paging for search.
 */
export async function fetchSearchPage(query: string, page: number, signal: AbortSignal): Promise<CatalogPage> {
  // URLSearchParams, unlike encodeURIComponent, does not throw on malformed Unicode.
  const params = new URLSearchParams({ q: query })
  const matches = await fetchJson<{ show: Show }[]>(`${SEARCH_URL}?${params}`, signal)

  const start = (page - 1) * SEARCH_PAGE_SIZE
  const end = start + SEARCH_PAGE_SIZE
  // A search without matches is an empty page, not the end of a list.
  if (matches.length > 0 && start >= matches.length) return { kind: 'end' }
  return {
    kind: 'shows',
    shows: matches.slice(start, end).map((match) => match.show),
    hasNext: end < matches.length,
  }
}
