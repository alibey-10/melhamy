/**
 * Rebuilds the `index.json` of each written-up series, `src/content/questions` and
 * `src/content/sira`, from the numbered files next to it (`001.json`, `002.json`, …):
 * everything but the long text, in order.
 *
 *   vp run questions-index
 */
import { readFile, readdir, writeFile } from 'node:fs/promises'

const SERIES = {
  questions: ['number', 'episode', 'videoId', 'start', 'axis', 'question', 'summary'],
  sira: ['number', 'videoId', 'start', 'question', 'summary'],
}

for (const [series, fields] of Object.entries(SERIES)) {
  const dir = new URL(`../src/content/${series}/`, import.meta.url)
  const names = (await readdir(dir)).filter((n) => /^\d{3}\.json$/.test(n)).sort()
  const entries = await Promise.all(
    names.map(async (name) => {
      const q = JSON.parse(await readFile(new URL(name, dir), 'utf8'))
      if (`${String(q.number).padStart(3, '0')}.json` !== name) {
        throw new Error(`${series}/${name} holds number ${q.number}; rename the file to match`)
      }
      for (const f of fields) {
        if (q[f] === undefined) throw new Error(`${series}/${name} is missing "${f}"`)
      }
      return Object.fromEntries(fields.map((f) => [f, q[f]]))
    }),
  )
  await writeFile(new URL('index.json', dir), `${JSON.stringify(entries, null, 2)}\n`)
  console.log(`Indexed ${entries.length} in ${series}`)
}
