import fs from 'node:fs'
import path from 'node:path'

import type { Plugin } from 'vite-plus'

import {
  groupTranscriptCues,
  parseTranscript,
  sliceTranscript,
  type TranscriptCue,
} from '../src/lib/podcast-transcript'
import { serializeTranscriptIndex, type TranscriptDocument } from '../src/lib/transcript-search'

export type TranscriptSourceItem = {
  id: number
  transcriptPath: string
  start: number
  end?: number
}

export type TranscriptIndexTarget = {
  fileName: string
  getItems: (rootDir: string) => TranscriptSourceItem[]
}

export function buildTranscriptDocuments(
  items: readonly TranscriptSourceItem[],
): TranscriptDocument[] {
  const cueCache = new Map<string, TranscriptCue[]>()

  const docs = items.map((item) => {
    let cues = cueCache.get(item.transcriptPath)
    if (!cues) {
      const raw = fs.readFileSync(item.transcriptPath, 'utf8')
      cues = parseTranscript(raw)
      cueCache.set(item.transcriptPath, cues)
    }
    const sliced = sliceTranscript(cues, item.start, item.end)
    return {
      id: item.id,
      cues: groupTranscriptCues(sliced),
    }
  })

  return docs.sort((a, b) => a.id - b.id)
}

export function buildSerializedTranscriptIndexJson(items: readonly TranscriptSourceItem[]): string {
  return JSON.stringify(serializeTranscriptIndex(buildTranscriptDocuments(items)))
}

type QuestionIndexEntry = {
  number: number
  episode: number
  start: number
}

export function getQuestionsTranscriptItems(rootDir: string): TranscriptSourceItem[] {
  const indexPath = path.join(rootDir, 'src/content/questions/index.json')
  const questions = JSON.parse(fs.readFileSync(indexPath, 'utf8')) as QuestionIndexEntry[]
  const episodesDir = path.join(rootDir, 'src/content/podcast-episodes')

  return questions.map((target) => {
    let end: number | undefined
    for (const candidate of questions) {
      if (
        candidate.episode === target.episode &&
        candidate.start > target.start &&
        (end === undefined || candidate.start < end)
      ) {
        end = candidate.start
      }
    }

    return {
      id: target.number,
      transcriptPath: path.join(
        episodesDir,
        String(target.episode).padStart(2, '0'),
        'transcript.txt',
      ),
      start: target.start,
      end,
    }
  })
}

type SiraIndexEntry = {
  number: number
  start: number
}

export function getSiraTranscriptItems(rootDir: string): TranscriptSourceItem[] {
  const indexPath = path.join(rootDir, 'src/content/sira/index.json')
  const lessons = JSON.parse(fs.readFileSync(indexPath, 'utf8')) as SiraIndexEntry[]
  const episodesDir = path.join(rootDir, 'src/content/sira-episodes')

  return lessons.map((lesson) => ({
    id: lesson.number,
    transcriptPath: path.join(
      episodesDir,
      String(lesson.number).padStart(3, '0'),
      'transcript.txt',
    ),
    start: lesson.start,
  }))
}

export function transcriptSearchIndexPlugin(targets: readonly TranscriptIndexTarget[]): Plugin {
  let rootDir = process.cwd()
  const targetByPath = new Map(targets.map((target) => [`/${target.fileName}`, target]))

  return {
    name: 'transcript-search-index',
    configResolved(config) {
      rootDir = config.root
    },
    configureServer(server) {
      const cache = new Map<string, string>()
      const contentDir = path.join(rootDir, 'src/content')

      server.watcher.on('change', (filePath) => {
        if (filePath.startsWith(contentDir)) {
          cache.clear()
        }
      })

      server.middlewares.use((req, res, next) => {
        const pathname = req.url?.split('?')[0]
        const target = pathname ? targetByPath.get(pathname) : undefined
        if (!target) {
          next()
          return
        }

        let json = cache.get(target.fileName)
        if (!json) {
          json = buildSerializedTranscriptIndexJson(target.getItems(rootDir))
          cache.set(target.fileName, json)
        }

        res.statusCode = 200
        res.setHeader('Content-Type', 'application/json; charset=utf-8')
        res.setHeader('Cache-Control', 'no-cache')
        res.end(json)
      })
    },
    generateBundle() {
      // Emit only into the client static assets so the index stays out of the Worker bundle.
      if (this.environment && this.environment.name !== 'client') return
      for (const target of targets) {
        this.emitFile({
          type: 'asset',
          fileName: target.fileName,
          source: buildSerializedTranscriptIndexJson(target.getItems(rootDir)),
        })
      }
    },
  }
}
