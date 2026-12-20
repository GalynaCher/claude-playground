const SHOWS_URL = 'https://api.tvmaze.com/shows'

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

export type CatalogPage = { kind: 'shows'; shows: Show[] } | { kind: 'end' }

export class HttpError extends Error {
  readonly status: number

  constructor(status: number) {
    super(`TVmaze responded with HTTP ${status}`)
    this.name = 'HttpError'
    this.status = status
  }
}

const blockCache = new Map<number, Show[] | null>()

/** Returns null when the block is past the end of the list. */
async function fetchBlock(block: number, signal: AbortSignal): Promise<Show[] | null> {
  const cached = blockCache.get(block)
  if (cached !== undefined) return cached

  const response = await fetch(`${SHOWS_URL}?page=${block}`, { signal })
  // TVmaze marks the end of the list with a 404.
  if (response.status === 404) {
    blockCache.set(block, null)
    return null
  }
  if (!response.ok) throw new HttpError(response.status)

  const shows: Show[] = await response.json()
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
    return { kind: 'shows', shows: shows.slice(start, start + FULL_PAGE_SIZE) }
  }

  // Blocks have gaps left by deleted shows, so their length varies. Split them by whole groups,
  // so only the last page of a block can end with an incomplete row. A block with too few groups
  // to fill every page is split by single shows instead, to avoid empty pages.
  const groups = Math.ceil(shows.length / CARD_GROUP)
  const [units, unitSize] = groups >= PAGES_PER_BLOCK ? [groups, CARD_GROUP] : [shows.length, 1]
  const start = Math.floor((part * units) / PAGES_PER_BLOCK) * unitSize
  const end = Math.floor(((part + 1) * units) / PAGES_PER_BLOCK) * unitSize
  return { kind: 'shows', shows: shows.slice(start, end) }
}
