# Design rules

## Hard rules

These have no exceptions. Fix any break of them before merging.

### Never use a dot as a divider

Do not separate two pieces of text or UI with a dot: not `·`, `•`, `∙`, `⋅` or `&middot;`, and not a small circle drawn with CSS or SVG. This covers everything a reader can see or hear, including metadata rows, labels, page titles, `aria-label`s and strings in `src/content/ar.json`.

Separate them with space, put them on their own lines, or write them as one phrase. Do not swap the dot for another ornamental character.

Bullets that mark the items of a real list are not dividers and are fine.
