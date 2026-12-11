/**
 * Rebuilds readable text from the positions of the words on a PDF page.
 *
 * PDF files do not store lines or columns, only words at coordinates, in whatever order the
 * program that made them drew them. Reading them in that order glues neighbouring words together
 * ("DesignerJan 2021") and can put the name at the very end. This module sorts words by where they
 * are on the page, puts real spaces between them according to the gaps, and keeps genuine
 * sidebars apart from the main column while leaving label/date columns on their own row.
 */

/** The parts of a pdf.js text item this module needs. */
export type PdfTextItem = { str: string; transform: number[]; width: number; height?: number }

type Run = { text: string; x0: number; x1: number }
type Line = { y: number; size: number; runs: Run[] }

/** A gap wider than this many font sizes starts a new run (a chip, a date, a column). */
const RUN_GAP = 0.9
/** A gap wider than this many font sizes is a space between words. */
const WORD_GAP = 0.12

const BULLET_GLYPH = /^[•●▪◦■►➢➤✓·-]$/

const text = (runs: Run[]) => runs.map(run => run.text).join('   ')

/**
 * Words separated by a comma, semicolon or colon always have a space after it, and a full stop followed
 * by a capital ("B.A. Interaction") does too, even when the PDF positions the two pieces tightly.
 */
const needsSpaceAfterPunctuation = (before: string, next: string) =>
  (/[,;:]$/.test(before) && /^[\p{L}\p{N}]/u.test(next)) || (/[A-Za-z]\.$/.test(before) && /^\p{Lu}/u.test(next) && before.length > 2)

/**
 * For each word, the usual gap between the single letters around it (0 when it is not part of a
 * letter-spaced stretch). Measured per stretch so unrelated text sharing the line cannot skew it.
 */
function letterGaps(words: Array<{ str: string; x0: number; x1: number; size: number }>): number[] {
  const result = words.map(() => 0)
  let start = 0
  while (start < words.length) {
    let end = start
    const adjacent = (a: (typeof words)[number], b: (typeof words)[number]) => a.str.length <= 2 && b.str.length <= 2 && b.x0 - a.x1 <= b.size * RUN_GAP
    while (end + 1 < words.length && adjacent(words[end], words[end + 1])) end++
    const gaps: number[] = []
    for (let i = start + 1; i <= end; i++) gaps.push(words[i].x0 - words[i - 1].x1)
    if (gaps.length >= 3) {
      const typical = [...gaps].sort((a, b) => a - b)[Math.floor(gaps.length / 2)]
      for (let i = start; i <= end; i++) result[i] = typical
    }
    start = end + 1
  }
  return result
}

/** Groups words into lines by height, and each line into runs separated by wide gaps. */
function buildLines(items: PdfTextItem[]): Line[] {
  const words = items
    .filter(item => item.str.trim().length > 0)
    .map(item => ({
      str: item.str.replace(/\s+/g, ' ').trim(),
      // A space inside the item itself is a real space, whatever the measured gap says.
      spaceBefore: /^\s/.test(item.str),
      spaceAfter: /\s$/.test(item.str),
      x0: item.transform[4],
      x1: item.transform[4] + item.width,
      y: item.transform[5],
      size: Math.max(1, Math.abs(item.transform[3]) || item.height || 10)
    }))
    .sort((a, b) => b.y - a.y || a.x0 - b.x0)

  // A bullet glyph often sits a little higher or lower than its text, and would otherwise land on the
  // line above or below. It takes the height of the word just to its right.
  for (const mark of words) {
    if (!BULLET_GLYPH.test(mark.str)) continue
    const near = words.filter(word => word !== mark && !BULLET_GLYPH.test(word.str) && word.x0 >= mark.x1 - 1 && word.x0 - mark.x1 < mark.size * 2.5 && Math.abs(word.y - mark.y) < mark.size * 1.2)
    const neighbour = near.sort((m, n) => Math.abs(m.y - mark.y) - Math.abs(n.y - mark.y))[0]
    if (neighbour) mark.y = neighbour.y
  }
  words.sort((a, b) => b.y - a.y || a.x0 - b.x0)

  const groups: Array<typeof words> = []
  for (const word of words) {
    const group = groups[groups.length - 1]
    if (group && Math.abs(group[0].y - word.y) <= Math.max(2, Math.min(group[0].size, word.size) * 0.55)) group.push(word)
    else groups.push([word])
  }

  return groups.map(group => {
    const ordered = [...group].sort((a, b) => a.x0 - b.x0)
    const runs: Run[] = []
    const letterGap = letterGaps(ordered)

    ordered.forEach((word, index) => {
      const run = runs[runs.length - 1]
      const gap = run ? word.x0 - run.x1 : Infinity
      if (!run || gap > word.size * RUN_GAP) {
        runs.push({ text: word.str, x0: word.x0, x1: word.x1 })
        return
      }

      // Between two single letters, only a gap clearly wider than the letter spacing is a space,
      // so "P R O F I L E" set with wide tracking reads as "PROFILE".
      const lettersOnly = ordered[index - 1].str.length <= 2 && word.str.length <= 2
      const spaceAbove = lettersOnly ? Math.max(word.size * WORD_GAP, letterGap[index] * 1.8) : word.size * WORD_GAP
      const spaced = gap > spaceAbove || word.spaceBefore || ordered[index - 1].spaceAfter || needsSpaceAfterPunctuation(run.text, word.str)
      run.text += spaced ? ` ${word.str}` : word.str
      run.x1 = word.x1
    })
    return { y: group[0].y, size: Math.max(...group.map(word => word.size)), runs }
  })
}

type Gutter = { x: number }

/**
 * Finds a vertical gutter that really splits the page into a sidebar and a main column.
 * Returns null for single-column pages, and for "row" layouts (a column of dates or labels beside
 * content on the same lines), which must be read row by row to keep each label with its content.
 */
function findGutter(lines: Line[], pageWidth: number): Gutter | null {
  const runs = lines.flatMap(line => line.runs)
  if (runs.length < 12) return null

  const steps = 100
  const crossings: number[] = []
  for (let i = 0; i <= steps; i++) {
    const x = (pageWidth * i) / steps
    crossings.push(runs.filter(run => run.x0 < x - pageWidth * 0.004 && run.x1 > x + pageWidth * 0.004).length)
  }

  // The widest stretch (within the middle of the page) that almost nothing crosses.
  const limit = Math.max(1, Math.floor(runs.length * 0.04))
  let best: { from: number; to: number } | null = null
  let start = -1
  for (let i = 20; i <= 80; i++) {
    if (crossings[i] <= limit) {
      if (start === -1) start = i
      if (!best || i - start > best.to - best.from) best = { from: start, to: i }
    } else {
      start = -1
    }
  }
  if (!best || best.to - best.from < 2) return null

  const x = (pageWidth * (best.from + best.to)) / 2 / steps
  const leftLines = lines.filter(line => line.runs.some(run => run.x1 <= x))
  const rightLines = lines.filter(line => line.runs.some(run => run.x0 >= x))
  if (leftLines.length < 6 || rightLines.length < 6) return null

  // A label or date column shares its lines with the content beside it. A sidebar mostly does not.
  const shared = lines.filter(line => line.runs.some(run => run.x1 <= x) && line.runs.some(run => run.x0 >= x)).length
  // ...and a label column is short and sparse, while a sidebar holds a comparable amount of text.
  const balance = Math.min(leftLines.length, rightLines.length) / Math.max(leftLines.length, rightLines.length)
  if (shared / Math.min(leftLines.length, rightLines.length) >= 0.6 && balance < 0.45) return null

  return { x }
}

/**
 * Text for one page: lines top to bottom with wide gaps shown as spaces. On a true two-column page
 * the header comes first, then the whole left column, then the whole right column.
 */
export function layoutPageText(items: PdfTextItem[], pageWidth: number): string {
  const lines = buildLines(items)
  const gutter = findGutter(lines, pageWidth)
  if (!gutter) return lines.map(line => text(line.runs)).join('\n')

  const side = (run: Run) => (run.x1 <= gutter.x + pageWidth * 0.004 ? 'left' : run.x0 >= gutter.x - pageWidth * 0.004 ? 'right' : 'full')
  const left: string[] = []
  const right: string[] = []
  const header: string[] = []
  const footer: string[] = []

  const columnTop = Math.max(
    ...lines.filter(line => line.runs.every(run => side(run) === 'left')).map(line => line.y),
    ...lines.filter(line => line.runs.every(run => side(run) === 'right')).map(line => line.y)
  )

  for (const line of lines) {
    const leftRuns = line.runs.filter(run => side(run) === 'left')
    const rightRuns = line.runs.filter(run => side(run) === 'right')
    const fullRuns = line.runs.filter(run => side(run) === 'full')

    if (fullRuns.length > 0 && leftRuns.length === 0 && rightRuns.length === 0) {
      ;(line.y > columnTop ? header : footer).push(text(line.runs))
      continue
    }
    if (leftRuns.length) left.push(text(leftRuns))
    if (rightRuns.length) right.push(text(rightRuns))
    if (fullRuns.length) (left.length >= right.length ? left : right).push(text(fullRuns))
  }

  return [...header, ...left, ...right, ...footer].join('\n')
}
