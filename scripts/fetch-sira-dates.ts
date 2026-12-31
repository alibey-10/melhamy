/**
 * Fetches YouTube publish dates for every episode in `src/content/sira/NNN.json`
 * and stores each as `published` right after `start`.
 *
 *   YOUTUBE_API_KEY=... vp run update-sira-dates # use the official YouTube Data API v3 (recommended)
 *   vp run update-sira-dates                     # reads YOUTUBE_API_KEY from .env.local/.env if set, else public watch pages
 *   vp run update-sira-dates -- --force          # re-fetch all episodes
 *
 * Run `vp run questions-index` afterwards to refresh `src/content/sira/index.json`.
 */
import { readFile, readdir, writeFile } from 'node:fs/promises'

const DIR = new URL('../src/content/sira/', import.meta.url)
const HEADERS = { 'Accept-Language': 'en', 'User-Agent': 'Mozilla/5.0' }
const API_BATCH_SIZE = 50
const CONCURRENCY = 8
const MAX_ATTEMPTS = 3

type SiraFile = {
  number: number
  videoId: string
  start: number
  published?: string
  [key: string]: unknown
}

type SiraEntry = {
  name: string
  fileUrl: URL
  data: SiraFile
}

type YouTubeVideosResponse = {
  items?: {
    id?: string
    snippet?: {
      publishedAt?: string
    }
  }[]
}

class YouTubeBlockedError extends Error {
  constructor(status: number, url: string) {
    super(
      `YouTube blocked watch-page fetching (HTTP ${status}, url: ${url}). ` +
        'Set YOUTUBE_API_KEY to use the official YouTube Data API v3 instead.',
    )
    this.name = 'YouTubeBlockedError'
  }
}

async function fetchDatesFromApi(
  videoIds: readonly string[],
  apiKey: string,
): Promise<Map<string, string>> {
  const dates = new Map<string, string>()
  for (let i = 0; i < videoIds.length; i += API_BATCH_SIZE) {
    const batch = videoIds.slice(i, i + API_BATCH_SIZE)
    const params = new URLSearchParams({
      part: 'snippet',
      id: batch.join(','),
      key: apiKey,
    })
    const res = await fetch(`https://www.googleapis.com/youtube/v3/videos?${params.toString()}`)
    if (!res.ok) {
      const body = await res.text()
      throw new Error(`YouTube Data API request failed (HTTP ${res.status}): ${body.slice(0, 300)}`)
    }
    const payload = (await res.json()) as YouTubeVideosResponse
    for (const item of payload.items ?? []) {
      const publishedAt = item.snippet?.publishedAt
      if (item.id && publishedAt) {
        dates.set(item.id, publishedAt)
      }
    }
  }
  return dates
}

async function fetchPublishedDateFromWatchPage(videoId: string): Promise<string | null> {
  const url = `https://www.youtube.com/watch?v=${videoId}`
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    let res: Response
    try {
      res = await fetch(url, { headers: HEADERS })
    } catch {
      continue
    }
    if (res.status === 429 || res.url.includes('google.com/sorry')) {
      throw new YouTubeBlockedError(res.status, res.url)
    }
    if (!res.ok) continue
    const html = await res.text()
    const published =
      /"publishDate":"([^"]+)"/.exec(html)?.[1] ?? /"uploadDate":"([^"]+)"/.exec(html)?.[1]
    if (published) return published
  }
  return null
}

async function fetchDatesFromWatchPages(videoIds: readonly string[]): Promise<Map<string, string>> {
  const dates = new Map<string, string>()
  let next = 0
  let blockedError: YouTubeBlockedError | null = null

  await Promise.all(
    Array.from({ length: Math.min(CONCURRENCY, videoIds.length) }, async () => {
      while (!blockedError && next < videoIds.length) {
        const videoId = videoIds[next++]
        try {
          const published = await fetchPublishedDateFromWatchPage(videoId)
          if (published) dates.set(videoId, published)
        } catch (error) {
          if (error instanceof YouTubeBlockedError) {
            blockedError = error
            return
          }
          throw error
        }
      }
    }),
  )

  if (blockedError) throw blockedError
  return dates
}

for (const envFile of ['.env.local', '.env']) {
  try {
    process.loadEnvFile(new URL(`../${envFile}`, import.meta.url))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
  }
}

const force = process.argv.includes('--force')
const apiKey = process.env.YOUTUBE_API_KEY?.trim() ?? ''
const names = (await readdir(DIR)).filter((n) => /^\d{3}\.json$/.test(n)).sort()

const entries: SiraEntry[] = await Promise.all(
  names.map(async (name) => {
    const fileUrl = new URL(name, DIR)
    const data = JSON.parse(await readFile(fileUrl, 'utf8')) as SiraFile
    return { name, fileUrl, data }
  }),
)

const toFetch = entries.filter(
  ({ data }) => force || typeof data.published !== 'string' || data.published.trim() === '',
)
const skipped = entries.length - toFetch.length
const uniqueIds = [...new Set(toFetch.map(({ data }) => data.videoId))]

const dates =
  uniqueIds.length === 0
    ? new Map<string, string>()
    : apiKey
      ? await fetchDatesFromApi(uniqueIds, apiKey)
      : await fetchDatesFromWatchPages(uniqueIds)

let updated = 0
const missing: string[] = []

for (const { name, fileUrl, data } of toFetch) {
  const published = dates.get(data.videoId)
  if (!published) {
    missing.push(`${name} (${data.videoId})`)
    continue
  }

  const { number, videoId, start, published: _previous, ...rest } = data
  const nextData = { number, videoId, start, published, ...rest }
  await writeFile(fileUrl, `${JSON.stringify(nextData, null, 2)}\n`)
  updated++
}

console.log(`Updated: ${updated}, Skipped: ${skipped}, Missing: ${missing.length}`)
if (missing.length > 0) {
  console.error(`Missing publish dates for: ${missing.join(', ')}`)
  process.exitCode = 1
}
