import { highlightPattern } from '@/lib/arabic-search'

/** Text with the searched words emphasised. */
export function HighlightText({ text, words }: { text: string; words: string[] }) {
  const pattern = highlightPattern(words)
  const parts = pattern ? text.split(pattern) : [text]
  return (
    <>
      {parts.map((part, i) =>
        // `split` with a capture group puts the matches at odd indexes.
        i % 2 === 1 ? (
          <mark key={i} className="rounded-[3px] bg-highlight text-highlight-foreground">
            {part}
          </mark>
        ) : (
          part
        ),
      )}
    </>
  )
}
