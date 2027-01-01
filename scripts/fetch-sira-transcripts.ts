/**
 * Downloads Arabic YouTube auto-captions for the «السيرة النبوية» episodes listed in
 * `src/content/sira/index.json` and writes them as `src/content/sira-episodes/NNN/transcript.txt`.
 *
 * Uses `yt-dlp` against the public watch pages (no YouTube Data API). Requests are
 * sequential, with sleeps between videos and a longer pause after every 10 downloads
 * so YouTube is less likely to rate-limit or block the client.
 *
 *   vp run update-sira-transcripts
 *   vp run update-sira-transcripts -- --force
 *   vp run update-sira-transcripts -- --from 12 --to 40
 */
import { spawn } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const INDEX = new URL('../src/content/sira/index.json', import.meta.url)
const OUT_DIR = new URL('../src/content/sira-episodes/', import.meta.url)
const DELAY_MIN_MS = 12_000
const DELAY_MAX_MS = 22_000
const BATCH_PAUSE_MIN_MS = 55_000
const BATCH_PAUSE_MAX_MS = 90_000
const RETRY_DELAYS_MS = [30_000, 90_000, 180_000, 360_000]
const MAX_ATTEMPTS = RETRY_DELAYS_MS.length + 1

type SiraIndexEntry = {
  number: number
  videoId: string
}

type Json3Event = {
  tStartMs?: number
  segs?: { utf8?: string }[]
}

type Json3File = {
  events?: Json3Event[]
}

function argValue(flag: string): string | undefined {
  const i = process.argv.indexOf(flag)
  if (i === -1) return undefined
  return process.argv[i + 1]
}

function pad(n: number) {
  return String(n).padStart(3, '0')
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function randomBetween(min: number, max: number) {
  return min + Math.floor(Math.random() * (max - min + 1))
}

function formatTime(seconds: number) {
  const total = Math.max(0, Math.floor(seconds))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const secs = String(total % 60).padStart(2, '0')
  return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${secs}` : `${minutes}:${secs}`
}

function json3ToTranscript(raw: string) {
  const data = JSON.parse(raw) as Json3File
  const lines: string[] = []
  for (const event of data.events ?? []) {
    if (!event.segs) continue
    const text = event.segs
      .map((seg) => seg.utf8 ?? '')
      .join('')
      .replaceAll('\n', ' ')
      .trim()
    if (!text) continue
    lines.push(`[${formatTime((event.tStartMs ?? 0) / 1000)}] ${text}`)
  }
  if (lines.length === 0) throw new Error('Caption file contained no cues')
  return `${lines.join('\n')}\n`
}

function runYtDlp(args: string[]) {
  return new Promise<{ code: number; stdout: string; stderr: string }>((resolve, reject) => {
    const child = spawn('yt-dlp', args, { stdio: ['ignore', 'pipe', 'pipe'] })
    let stdout = ''
    let stderr = ''
    child.stdout.on('data', (chunk) => {
      stdout += String(chunk)
    })
    child.stderr.on('data', (chunk) => {
      stderr += String(chunk)
    })
    child.on('error', reject)
    child.on('close', (code) => resolve({ code: code ?? 1, stdout, stderr }))
  })
}

function looksBlocked(output: string) {
  return /HTTP Error 429|Sign in to confirm you.?re not a bot|unusual traffic from your computer|google\.com\/sorry|Too Many Requests/i.test(
    output,
  )
}

async function downloadCaptions(videoId: string, workDir: string) {
  const langs = ['ar-orig', 'ar']
  let lastOutput = ''
  for (const lang of langs) {
    const result = await runYtDlp([
      '--skip-download',
      '--write-auto-sub',
      '--sub-langs',
      lang,
      '--sub-format',
      'json3',
      '--sleep-requests',
      '1.5',
      '--sleep-subtitles',
      '2',
      '--retries',
      '3',
      '--no-playlist',
      '--no-progress',
      '-o',
      join(workDir, '%(id)s'),
      `https://www.youtube.com/watch?v=${videoId}`,
    ])
    lastOutput = `${result.stdout}\n${result.stderr}`
    const file = join(workDir, `${videoId}.${lang}.json3`)
    try {
      const raw = await readFile(file, 'utf8')
      return { lang, raw }
    } catch {
      // Try the next language tag.
    }
    if (looksBlocked(lastOutput)) {
      throw new Error(`YouTube blocked the request for ${videoId}: ${lastOutput.slice(-500)}`)
    }
  }
  throw new Error(
    `No Arabic auto-captions for ${videoId}. Last yt-dlp output:\n${lastOutput.slice(-800)}`,
  )
}

async function fetchEpisode(entry: SiraIndexEntry, workDir: string) {
  let lastError: unknown
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const { raw } = await downloadCaptions(entry.videoId, workDir)
      return json3ToTranscript(raw)
    } catch (error) {
      lastError = error
      const message = error instanceof Error ? error.message : String(error)
      const blocked = looksBlocked(message)
      if (attempt === MAX_ATTEMPTS) break
      const wait = blocked ? RETRY_DELAYS_MS[attempt - 1] * 2 : RETRY_DELAYS_MS[attempt - 1]
      console.log(
        `Retry ${attempt}/${MAX_ATTEMPTS - 1} for episode ${pad(entry.number)} after ${Math.round(wait / 1000)}s: ${message.split('\n')[0]}`,
      )
      await sleep(wait)
    }
  }
  throw lastError
}

const force = process.argv.includes('--force')
const from = Number(argValue('--from') ?? 1)
const to = Number(argValue('--to') ?? Number.POSITIVE_INFINITY)

const index = JSON.parse(await readFile(INDEX, 'utf8')) as SiraIndexEntry[]
const episodes = index
  .filter((entry) => entry.number >= from && entry.number <= to)
  .sort((a, b) => a.number - b.number)

if (episodes.length === 0) throw new Error('No Sira episodes matched the requested range')

await mkdir(OUT_DIR, { recursive: true })
const workDir = await mkdtemp(join(tmpdir(), 'sira-transcripts-'))

let downloaded = 0
let skipped = 0
const missing: string[] = []

try {
  for (const [i, entry] of episodes.entries()) {
    const dir = new URL(`${pad(entry.number)}/`, OUT_DIR)
    const file = new URL('transcript.txt', dir)
    if (!force) {
      try {
        const existing = await readFile(file, 'utf8')
        if (existing.trim()) {
          skipped++
          console.log(`Skip ${pad(entry.number)} (already saved)`)
          continue
        }
      } catch {
        // Missing file: download it.
      }
    }

    if (downloaded > 0) {
      const wait = randomBetween(DELAY_MIN_MS, DELAY_MAX_MS)
      console.log(`Waiting ${Math.round(wait / 1000)}s before episode ${pad(entry.number)}`)
      await sleep(wait)
    }

    console.log(`Fetching ${pad(entry.number)} ${entry.videoId} (${i + 1}/${episodes.length})`)
    try {
      const transcript = await fetchEpisode(entry, workDir)
      await mkdir(dir, { recursive: true })
      await writeFile(file, transcript)
      downloaded++
      console.log(`Saved ${pad(entry.number)} (${transcript.trim().split('\n').length} cues)`)
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      missing.push(`${pad(entry.number)} ${entry.videoId}`)
      console.error(`Failed ${pad(entry.number)}: ${message.split('\n')[0]}`)
      if (looksBlocked(message)) {
        console.error('Stopping because YouTube appears to be blocking requests.')
        break
      }
    }

    if (entry.number % 10 === 0) {
      console.log(
        `BATCH_COMPLETE through=${pad(entry.number)} downloaded=${downloaded} skipped=${skipped} failed=${missing.length}`,
      )
      if (i < episodes.length - 1 && downloaded > 0) {
        const pause = randomBetween(BATCH_PAUSE_MIN_MS, BATCH_PAUSE_MAX_MS)
        console.log(`Batch pause ${Math.round(pause / 1000)}s`)
        await sleep(pause)
      }
    }
  }
} finally {
  await rm(workDir, { recursive: true, force: true })
}

console.log(`Done. Downloaded: ${downloaded}, Skipped: ${skipped}, Failed: ${missing.length}`)
if (missing.length > 0) {
  console.error(`Missing: ${missing.join(', ')}`)
  process.exitCode = 1
}
