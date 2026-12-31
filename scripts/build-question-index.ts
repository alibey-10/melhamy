/**
 * Rebuilds the `index.json` of each written-up series, `src/content/questions` and
 * `src/content/sira`, from the numbered files next to it (`001.json`, `002.json`, …):
 * everything but the long text, in order.
 *
 *   vp run questions-index
 */
import { readFile, readdir, writeFile } from 'node:fs/promises'

const SERIES: Record<string, { fields: readonly string[]; optional?: readonly string[] }> = {
  questions: {
    fields: ['number', 'episode', 'videoId', 'start', 'axis', 'question', 'summary'],
  },
  sira: {
    fields: ['number', 'videoId', 'start', 'published', 'question', 'summary'],
    optional: ['published'],
  },
}

for (const [series, { fields, optional = [] }] of Object.entries(SERIES)) {
  const optionalSet = new Set(optional)
  const dir = new URL(`../src/content/${series}/`, import.meta.url)
  const names = (await readdir(dir)).filter((n) => /^\d{3}\.json$/.test(n)).sort()
  const entries = await Promise.all(
    names.map(async (name) => {
      const q = JSON.parse(await readFile(new URL(name, dir), 'utf8')) as Record<string, unknown>
      if (`${String(q.number).padStart(3, '0')}.json` !== name) {
        throw new Error(
          `${series}/${name} holds number ${String(q.number)}; rename the file to match`,
        )
      }
      const pairs: [string, unknown][] = []
      for (const f of fields) {
        const value = q[f]
        if (optionalSet.has(f)) {
          if (value !== undefined && value !== '') pairs.push([f, value])
        } else {
          if (value === undefined) throw new Error(`${series}/${name} is missing "${f}"`)
          pairs.push([f, value])
        }
      }
      return Object.fromEntries(pairs)
    }),
  )
  await writeFile(new URL('index.json', dir), `${JSON.stringify(entries, null, 2)}\n`)
  console.log(`Indexed ${entries.length} in ${series}`)
}
