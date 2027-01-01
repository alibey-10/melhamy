export type TranscriptCue = {
  seconds: number
  text: string
}

const CUE_LINE_PATTERN = /^\[(\d+):(\d{2})(?::(\d{2}))?\]\s*(.*)$/

const loadedCache = new Map<string, TranscriptCue[]>()
const pendingCache = new Map<string, Promise<TranscriptCue[]>>()

/** Formats seconds as `M:SS` under an hour or `H:MM:SS` at an hour and above using Western digits. */
export function formatTime(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const secs = String(total % 60).padStart(2, '0')
  return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${secs}` : `${minutes}:${secs}`
}

/** Parses `[M:SS]`, `[MMM:SS]`, and `[H:MM:SS]` transcript lines, skipping blank lines. */
export function parseTranscript(raw: string): TranscriptCue[] {
  const cues: TranscriptCue[] = []
  for (const line of raw.split(/\r?\n/)) {
    const match = CUE_LINE_PATTERN.exec(line.trim())
    if (!match) continue
    const text = match[4].trim()
    if (!text) continue
    const seconds = match[3]
      ? Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3])
      : Number(match[1]) * 60 + Number(match[2])
    cues.push({ seconds, text })
  }
  return cues
}

/** Returns cues in `[start, end)`, falling back to all cues only if non-empty input yields an empty slice. */
export function sliceTranscript(
  cues: readonly TranscriptCue[],
  start: number,
  end?: number,
): TranscriptCue[] {
  const sliced = cues.filter(
    (cue) => cue.seconds >= start && (end === undefined || cue.seconds < end),
  )
  return sliced.length === 0 && cues.length > 0 ? [...cues] : sliced
}

/** Groups consecutive cues into blocks starting a new group every `windowSeconds`. */
export function groupTranscriptCues(
  cues: readonly TranscriptCue[],
  windowSeconds = 25,
): TranscriptCue[] {
  const groups: TranscriptCue[] = []
  let current: { seconds: number; texts: string[] } | null = null

  for (const cue of cues) {
    if (!current || cue.seconds - current.seconds >= windowSeconds) {
      current = { seconds: cue.seconds, texts: [cue.text] }
      groups.push({ seconds: current.seconds, text: cue.text })
    } else {
      current.texts.push(cue.text)
      groups[groups.length - 1].text = current.texts.join(' ')
    }
  }

  return groups
}

/** Finds the index of the cue active at `activeSec`, or `0` when sitting at `questionStart` before the first cue. */
export function findActiveCueIndex(
  cues: readonly TranscriptCue[],
  activeSec: number,
  questionStart?: number,
): number {
  if (cues.length === 0) return -1
  let activeIndex = -1
  for (let i = 0; i < cues.length; i++) {
    if (cues[i].seconds <= activeSec) activeIndex = i
    else break
  }
  if (activeIndex === -1 && questionStart !== undefined && activeSec === questionStart) {
    return 0
  }
  return activeIndex
}

/** Static asset URL for a podcast episode's raw transcript file. */
export function transcriptUrl(episode: number): string {
  return `/transcripts/${String(episode).padStart(2, '0')}.txt`
}

/** Static asset URL for a السيرة النبوية lesson's raw transcript file. */
export function siraTranscriptUrl(lesson: number): string {
  return `/transcripts/sira/${String(lesson).padStart(3, '0')}.txt`
}

/** Returns already-loaded cues for `url`, if cached in memory. */
export function getCachedTranscript(url: string): TranscriptCue[] | undefined {
  return loadedCache.get(url)
}

/** Returns already-loaded cues for a podcast `episode`, if cached in memory. */
export function getCachedEpisodeTranscript(episode: number): TranscriptCue[] | undefined {
  return getCachedTranscript(transcriptUrl(episode))
}

/** Fetches and caches a transcript by URL, clearing failed requests so retries work. */
export function loadTranscript(url: string): Promise<TranscriptCue[]> {
  const cached = loadedCache.get(url)
  if (cached) return Promise.resolve(cached)

  const pending = pendingCache.get(url)
  if (pending) return pending

  const promise = fetch(url)
    .then(async (res) => {
      if (!res.ok) throw new Error(`Failed to load transcript (${res.status})`)
      const cues = parseTranscript(await res.text())
      loadedCache.set(url, cues)
      return cues
    })
    .finally(() => {
      pendingCache.delete(url)
    })

  pendingCache.set(url, promise)
  return promise
}

/** Fetches and caches a podcast episode's parsed transcript, clearing failed requests so retries work. */
export function loadEpisodeTranscript(episode: number): Promise<TranscriptCue[]> {
  return loadTranscript(transcriptUrl(episode))
}
