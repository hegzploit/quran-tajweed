/**
 * Audits the qurancom scheme against Quran.com's own tajweed text, every ayah.
 *
 *   pnpm schemes:audit:qurancom <cache-dir>            the audit → reports/scheme-qurancom.json
 *   pnpm schemes:audit:qurancom <cache-dir> --evidence  their class × our hukum → stdout
 *   pnpm schemes:audit:qurancom <cache-dir> --evidence --by-rule   the same, per rule
 *
 * Quran.com publishes its colouring as markup in `text_uthmani_tajweed`
 * (api.quran.com/api/v4/quran/verses/uthmani_tajweed): `<tajweed class=ikhafa>ن</tajweed>`.
 * The classes and their suggested colours are documented by Quran Foundation in
 * github.com/quran/qf-api-docs, docs/tutorials/fonts/font-rendering.md.
 * That makes this the one scheme that can be checked against its source in
 * full rather than by sample. The chapters are fetched into <cache-dir> once
 * and read from there afterwards; they are not committed.
 *
 * Their text is not our edition — different code points for the same letters
 * (ٲ for alef with wavy hamza, U+0652 for the Quranic sukoon) — so offsets
 * mean nothing across the two. The texts are lined up by their letters
 * instead: each side reduced to its base letters, folded so variant spellings
 * of one letter compare equal, and aligned by longest common subsequence. A
 * class is then a property of a letter on both sides, and the two are compared
 * letter by letter.
 *
 * A tag that wraps only marks (their `<tajweed class=madda_normal>َٲ</tajweed>`
 * starts on the fatha of the previous letter) colours the letter those marks are
 * written on, which is the same rule applyScheme follows.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import annotations from '../packages/annotations/uthmani-hafs.json' with { type: 'json' }
import corpus from '../packages/rules/rules.json' with { type: 'json' }
import { unpack, type Annotations } from '../packages/core/src/annotations.js'
import { applyScheme, type Scheme } from '../packages/core/src/scheme.js'
import type { Corpus, Span } from '../packages/core/src/types.js'
import { isStackedMark, toCodePoints } from '../packages/core/src/unicode.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const typed = corpus as unknown as Corpus
const edition = JSON.parse(readFileSync(join(root, 'editions', 'uthmani-hafs.json'), 'utf8')) as {
  ayahs: Record<string, string>
}

// --- reading their text ------------------------------------------------------

interface Letter {
  /** Folded, for alignment. */
  readonly key: string
  /** Their class, or ours, on this letter. */
  readonly classes: Set<string>
}

/** Variant spellings of one letter, folded so the two texts compare equal. */
const FOLD: Record<string, string> = {
  'ٱ': 'ا', 'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٲ': 'ا', 'ٳ': 'ا', 'ى': 'ي', 'ئ': 'ي', 'ؤ': 'و', 'ۥ': 'و', 'ۦ': 'ي',
}

function isBase(char: string): boolean {
  const code = char.codePointAt(0)!
  // Their text spells the dagger alef as ٲ (U+0672) 1,561 times, 1,558 of them
  // inside a madd tag (صِرَٲطَ in 1:6). Ours writes it as a mark on the letter before,
  // so ٲ is a mark here too, or every such madd would be counted on a letter we lack.
  if (char === 'ـ' || char === 'ٲ' || isStackedMark(char)) return false
  return (code >= 0x0621 && code <= 0x064a) || code === 0x0671 || code === 0x0673
}

/**
 * Their markup to letters, each carrying the class it is drawn in.
 *
 * Tags nest (Quran Foundation's docs say so, and 33 āyāt do), so this keeps a
 * stack rather than matching tag pairs with a pattern. A letter inside nested
 * tags is drawn in the innermost one's colour — `<madda_obligatory>ُوٓ<slnt>اْ`
 * draws the alef as silent — so that is its class, and the outer one is not
 * counted against it.
 */
export function parseTheirs(markup: string): Letter[] {
  const letters: Letter[] = []
  const open: Array<{ cls: string; gotBase: boolean }> = []
  const stripped = markup.replace(/<span class=end>.*?<\/span>/gs, '')
  const token = /<tajweed class=(\w[\w-]*)>|<\/tajweed>|([^<]+)/gsu
  let match: RegExpExecArray | null
  while ((match = token.exec(stripped)) !== null) {
    if (match[1]) {
      open.push({ cls: match[1], gotBase: false })
    } else if (match[0] === '</tajweed>') {
      const closed = open.pop()
      // A tag of marks only colours the letter they are written on.
      if (closed && !closed.gotBase && letters.length > 0) letters[letters.length - 1]!.classes.add(closed.cls)
    } else {
      for (const char of toCodePoints(match[2]!)) {
        if (!isBase(char)) continue
        // The innermost tag is the colour a browser draws, so it is the letter's class.
        const innermost = open[open.length - 1]
        letters.push({ key: FOLD[char] ?? char, classes: new Set(innermost ? [innermost.cls] : []) })
        for (const tag of open) tag.gotBase = true
      }
    }
  }
  if (open.length > 0) throw new Error(`unclosed <tajweed> in: ${markup}`)
  return letters
}

/** Our text to letters, each carrying the label of every range covering it. */
export function parseOurs(text: string, ranges: readonly { start: number; end: number; label: string }[]): Letter[] {
  const chars = toCodePoints(text)
  const labelsAt: Set<string>[] = chars.map(() => new Set())
  for (const range of ranges) for (let i = range.start; i < range.end; i += 1) labelsAt[i]?.add(range.label)

  const letters: Letter[] = []
  chars.forEach((char, index) => {
    if (isBase(char)) {
      letters.push({ key: FOLD[char] ?? char, classes: new Set(labelsAt[index]) })
    } else if (isStackedMark(char) && letters.length > 0) {
      // A mark carries its letter's colour; a range on the mark is a range on the letter.
      for (const label of labelsAt[index]!) letters[letters.length - 1]!.classes.add(label)
    }
    // Small waw and small yeh are madd letters written as marks: letters in their text.
    if (char === 'ۥ' || char === 'ۦ') letters.push({ key: FOLD[char]!, classes: new Set(labelsAt[index]) })
  })
  return letters
}

/** Pairs of indices, theirs and ours, for letters the longest common subsequence lines up. */
export function align(a: readonly Letter[], b: readonly Letter[]): Array<[number, number]> {
  const n = a.length
  const m = b.length
  const table = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1))
  for (let i = n - 1; i >= 0; i -= 1) {
    for (let j = m - 1; j >= 0; j -= 1) {
      table[i]![j] = a[i]!.key === b[j]!.key ? table[i + 1]![j + 1]! + 1 : Math.max(table[i + 1]![j]!, table[i]![j + 1]!)
    }
  }
  const pairs: Array<[number, number]> = []
  let i = 0
  let j = 0
  while (i < n && j < m) {
    if (a[i]!.key === b[j]!.key) {
      pairs.push([i, j])
      i += 1
      j += 1
    } else if (table[i + 1]![j]! >= table[i]![j + 1]!) {
      i += 1
    } else {
      j += 1
    }
  }
  return pairs
}

// --- fetching ---------------------------------------------------------------

export async function chapters(cache: string): Promise<Map<string, string>> {
  mkdirSync(cache, { recursive: true })
  const out = new Map<string, string>()
  for (let chapter = 1; chapter <= 114; chapter += 1) {
    const file = join(cache, `ch${chapter}.json`)
    if (!existsSync(file)) {
      const response = await fetch(
        `https://api.quran.com/api/v4/quran/verses/uthmani_tajweed?chapter_number=${chapter}`,
      )
      if (!response.ok) throw new Error(`chapter ${chapter}: HTTP ${response.status}`)
      writeFileSync(file, await response.text())
    }
    const data = JSON.parse(readFileSync(file, 'utf8')) as {
      verses: Array<{ verse_key: string; text_uthmani_tajweed: string }>
    }
    for (const verse of data.verses) out.set(verse.verse_key, verse.text_uthmani_tajweed)
  }
  return out
}

// --- the two reports ----------------------------------------------------------

type Tally = Map<string, Map<string, number>>

function bump(tally: Tally, row: string, column: string): void {
  const inner = tally.get(row) ?? new Map<string, number>()
  inner.set(column, (inner.get(column) ?? 0) + 1)
  tally.set(row, inner)
}

async function main(): Promise<void> {
  const [cache, flag, detail] = process.argv.slice(2)
  // --evidence --by-rule: the same matrix per rule, for an hukum a scheme splits.
  const byRule = detail === '--by-rule'
  if (!cache) throw new Error('usage: audit-scheme-qurancom.ts <cache-dir> [--evidence]')
  const theirs = await chapters(cache)
  const scheme = JSON.parse(
    flag === '--evidence' ? '{"id":"qurancom","classes":[],"uncoloured":[]}' : readFileSync(join(root, 'packages', 'schemes', 'qurancom.json'), 'utf8'),
  ) as Scheme

  // Their class names, as the scheme records them in each class's label, to the scheme's ids.
  const toSchemeId = new Map(
    scheme.classes.map((entry) => [(entry.label as { qurancom?: string }).qurancom ?? entry.id, entry.id]),
  )

  let unaligned = 0
  let letterCount = 0
  const tally: Tally = new Map()
  const where = new Map<string, Set<string>>()

  for (const [reference, text] of Object.entries(edition.ayahs)) {
    const markup = theirs.get(reference)
    if (markup === undefined) throw new Error(`Quran.com has no ${reference}`)
    const spans: Span[] = unpack(annotations as unknown as Annotations, typed, reference)

    const ranges =
      flag === '--evidence'
        ? spans.map((span) => ({ start: span.focusStart, end: span.focusEnd, label: byRule ? span.ruleId : span.hukumId }))
        : applyScheme(text, spans, scheme).map((span) => ({ start: span.start, end: span.end, label: span.classId }))

    const a = parseTheirs(markup)
    const b = parseOurs(text, ranges)
    const pairs = align(a, b)
    unaligned += a.length + b.length - 2 * pairs.length
    letterCount += pairs.length

    for (const [i, j] of pairs) {
      const their = [...a[i]!.classes].map((cls) => (flag === '--evidence' ? cls : (toSchemeId.get(cls) ?? cls)))
      const our = [...b[j]!.classes]
      if (their.length === 0 && our.length === 0) continue
      // Their font draws a dagger alef as a glyph of its own, so one of our letters
      // can stand for two of their colours (نَّ and the madd after it). We draw one
      // colour per letter: if it is one of theirs, the letter agrees, and the other
      // colour is on a glyph our text writes as a mark, not a disagreement.
      const shared = flag === '--evidence' ? [] : their.filter((t) => our.includes(t))
      if (shared.length > 0) {
        for (const t of shared) bump(tally, t, t)
        continue
      }
      for (const t of their.length ? their : ['—']) {
        for (const o of our.length ? our : ['—']) {
          bump(tally, t, o)
          if (flag !== '--evidence' && t !== o) {
            const key = `${t} → ${o}`
            where.set(key, (where.get(key) ?? new Set()).add(reference))
          }
        }
      }
    }
  }

  if (flag === '--evidence') {
    for (const [their, row] of [...tally].sort()) {
      const total = [...row.values()].reduce((sum, value) => sum + value, 0)
      const top = [...row].sort((x, y) => y[1] - x[1]).slice(0, 8)
      console.log(`${their} (${total}): ${top.map(([hukum, count]) => `${hukum} ${count}`).join(', ')}`)
    }
    // The same counts read the other way: where each of our ahkam lands in theirs.
    const reverse: Tally = new Map()
    for (const [their, row] of tally) for (const [our, count] of row) for (let k = 0; k < count; k += 1) bump(reverse, our, their)
    console.log('\nour hukum → their class')
    for (const [our, row] of [...reverse].sort()) {
      const total = [...row.values()].reduce((sum, value) => sum + value, 0)
      const top = [...row].sort((x, y) => y[1] - x[1]).slice(0, 5)
      console.log(`${our} (${total}): ${top.map(([cls, count]) => `${cls} ${count}`).join(', ')}`)
    }
    console.log(`\naligned letters ${letterCount}, unaligned ${unaligned}`)
    return
  }

  // Both directions, per class: of the letters they colour X, how many we colour X
  // (recall); of the letters we colour X, how many they colour X (precision).
  const theirTotal = new Map<string, number>()
  const ourTotal = new Map<string, number>()
  for (const [their, row] of tally) {
    for (const [our, count] of row) {
      theirTotal.set(their, (theirTotal.get(their) ?? 0) + count)
      ourTotal.set(our, (ourTotal.get(our) ?? 0) + count)
    }
  }
  const percent = (part: number, whole: number) => (whole === 0 ? 'n/a' : `${((100 * part) / whole).toFixed(2)}%`)
  const classes = Object.fromEntries(
    [...new Set([...theirTotal.keys(), ...ourTotal.keys()])]
      .filter((id) => id !== '—')
      .sort()
      .map((id) => {
        const agree = tally.get(id)?.get(id) ?? 0
        const theirsCount = theirTotal.get(id) ?? 0
        const oursCount = ourTotal.get(id) ?? 0
        return [
          id,
          {
            theirLetters: theirsCount,
            ourLetters: oursCount,
            agree,
            recall: percent(agree, theirsCount),
            precision: percent(agree, oursCount),
          },
        ]
      }),
  )
  const disagreements = Object.fromEntries(
    [...where]
      .map(([key, refs]) => {
        const [their, our] = key.split(' → ') as [string, string]
        return [key, { letters: tally.get(their)!.get(our)!, ayahs: [...refs] }] as const
      })
      .sort((x, y) => y[1].letters - x[1].letters),
  )
  const header = {
    source: 'api.quran.com/api/v4/quran/verses/uthmani_tajweed, all 6,236 āyāt',
    method: 'scripts/audit-scheme-qurancom.ts: letters aligned by longest common subsequence, compared letter by letter',
    scheme: scheme.id,
    corpusVersion: typed.version,
    alignment: { alignedLetters: letterCount, unalignedLetters: unaligned },
  }
  // The summary, per class, is what the scheme's `audit` fields point at. The
  // full list of disagreements, by āyah, goes to reports/ for review as a diff.
  writeFileSync(
    join(root, 'packages', 'schemes', 'audit', 'qurancom.json'),
    `${JSON.stringify({ ...header, report: 'reports/scheme-qurancom.json', classes }, null, 1)}\n`,
  )
  writeFileSync(join(root, 'reports', 'scheme-qurancom.json'), `${JSON.stringify({ ...header, disagreements }, null, 1)}\n`)
  console.log(JSON.stringify({ alignment: header.alignment, classes }, null, 1))
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main()
