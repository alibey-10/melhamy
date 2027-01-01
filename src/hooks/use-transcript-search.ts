import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import {
  getCachedTranscriptIndex,
  loadTranscriptSearchIndex,
  searchTranscripts,
  type TranscriptSearchIndex,
  type TranscriptSearchResult,
} from '@/lib/transcript-search'

export type TranscriptSearchStatus = 'idle' | 'loading' | 'ready' | 'error'

export function useTranscriptSearch({
  indexUrl,
  query,
  initialIndex,
}: {
  indexUrl: string
  query: string
  initialIndex?: TranscriptSearchIndex
}): {
  status: TranscriptSearchStatus
  result: TranscriptSearchResult | null
  prefetch: () => void
  retry: () => void
} {
  const [loaded, setLoaded] = useState<{ url: string; index: TranscriptSearchIndex } | null>(() => {
    const seed = initialIndex ?? getCachedTranscriptIndex(indexUrl)
    return seed ? { url: indexUrl, index: seed } : null
  })
  const [errorUrl, setErrorUrl] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  useEffect(() => {
    const seed = initialIndex ?? getCachedTranscriptIndex(indexUrl)
    if (seed) {
      setLoaded({ url: indexUrl, index: seed })
      setErrorUrl((prev) => (prev === indexUrl ? null : prev))
    }
  }, [indexUrl, initialIndex])

  const activeIndex =
    initialIndex ?? (loaded?.url === indexUrl ? loaded.index : getCachedTranscriptIndex(indexUrl))
  const trimmedQuery = query.trim()

  useEffect(() => {
    if (!trimmedQuery || activeIndex) return
    let cancelled = false
    setErrorUrl((prev) => (prev === indexUrl ? null : prev))

    loadTranscriptSearchIndex(indexUrl)
      .then((index) => {
        if (!cancelled) {
          setLoaded({ url: indexUrl, index })
          setErrorUrl((prev) => (prev === indexUrl ? null : prev))
        }
      })
      .catch(() => {
        if (!cancelled) {
          setErrorUrl(indexUrl)
        }
      })

    return () => {
      cancelled = true
    }
  }, [indexUrl, trimmedQuery, activeIndex, reloadKey])

  const prefetch = useCallback(() => {
    if (activeIndex) return
    loadTranscriptSearchIndex(indexUrl)
      .then((index) => {
        if (mountedRef.current) {
          setLoaded({ url: indexUrl, index })
          setErrorUrl((prev) => (prev === indexUrl ? null : prev))
        }
      })
      .catch(() => {
        // Ignore background prefetch failures; typing a query retries automatically.
      })
  }, [indexUrl, activeIndex])

  const retry = useCallback(() => {
    setErrorUrl(null)
    setReloadKey((k) => k + 1)
  }, [])

  const result = useMemo(
    () => (trimmedQuery && activeIndex ? searchTranscripts(activeIndex, trimmedQuery) : null),
    [activeIndex, trimmedQuery],
  )

  let status: TranscriptSearchStatus = 'idle'
  if (activeIndex) {
    status = 'ready'
  } else if (trimmedQuery && errorUrl === indexUrl) {
    status = 'error'
  } else if (trimmedQuery) {
    status = 'loading'
  }

  return { status, result, prefetch, retry }
}
