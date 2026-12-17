/**
 * Colouring the way a printed tajweed mushaf colours.
 *
 * `TOPIC_COLORS` gives one colour per topic, which is the legible default for a
 * tool that teaches. A printed tajweed mushaf does something else: it has its
 * own legend, its classes cut across topics (one green for ikhfa, iqlab, idgham
 * with ghunnah and the doubled noon and meem alike), and where two rulings meet
 * on one letter it decides by its own order which one is drawn.
 *
 * A `Scheme` is that legend as data — `@quran.ws/tajweed-schemes` carries one per
 * mushaf, each audited against a copy of the print. This file applies one to the
 * spans the engine (or the precomputed annotations) produced. It decides nothing
 * about rulings: a hukum the scheme leaves uncoloured still applies.
 */

import { toFocus } from './engine.js'
import { clusterEndIn } from './shaping.js'
import type { Label, Span } from './types.js'
import { isStackedMark, toCodePoints } from './unicode.js'

/**
 * Which part of a span a mushaf colours.
 *
 * - `focus`: the letters the ruling is about (the default, and what `toHtml` colours).
 * - `span`: the whole match, condition included.
 * - `focus-first` / `focus-last`: only the first or last letter of the focus —
 *   for a mushaf that colours the noon of an idgham but not the letter it merges into,
 *   or the reverse. A focus of marks alone has no letter: `focus-last` takes its
 *   last mark (the small mīm of رَسُولُۢ).
 * - `focus-from-previous`: the focus and the letter before it — for a mushaf that
 *   greys the ٱ of ٱل with its lām shamsiyyah. Not past a space, and a focus on a
 *   mark (the dagger alef of مَٰ) keeps to its own letter. The letter before is
 *   the one heard before: when it is a silent ٱ or ٱل, the stretch goes back
 *   to the last letter of the word before (فَ ٱلنَّ in أَطۡرَافَ ٱلنَّهَارِ); when
 *   it is a madd letter, it goes back to the letter whose vowel that lengthens
 *   (طَّآمَّ in ٱلطَّآمَّةُ).
 * - `focus-marks`: only the marks on the focus's letters, from the first of them,
 *   and none of the letters they sit on — for a mushaf that greys the wāw of
 *   ٱلصَّلَوٰةَ but draws the dagger alef above it as a madd. A focus with no mark
 *   is not drawn.
 * - `span-from-previous`: the whole match and the letter before it, on the same
 *   terms — for a mushaf that colours the syllable of a noon sākinah, the letter
 *   it closes and the letter after (أَنذَ), but a tanween from its own letter.
 *
 * A hukum may sit in two classes with different targets: one mushaf draws the
 * noon of an idgham with ghunnah grey (not pronounced) and the letter it merges
 * into green (a place of ghunnah).
 */
export type SchemeTarget =
  | 'focus'
  | 'span'
  | 'focus-first'
  | 'focus-last'
  | 'focus-marks'
  | 'focus-from-previous'
  | 'span-from-previous'

export interface SchemeClass {
  readonly id: string
  /** The legend entry, quoted exactly as the mushaf prints it. */
  readonly label: Label
  /** Sampled from the print, not chosen. */
  readonly color: string
  /** Lower wins where two classes meet on one letter. Unique within a scheme. */
  readonly priority: number
  /** Ahkam drawn in this class. */
  readonly hukums?: readonly string[]
  /** Single rules drawn in this class, for a hukum the mushaf splits. Wins over `hukums`. */
  readonly rules?: readonly string[]
  readonly target?: SchemeTarget
  /**
   * Draw a span only where its letters hold one of these characters. For a
   * mushaf that colours part of what one rule matches: the 2-count madd only
   * where the madd letter is written small (dagger alef, small waw, small yaa),
   * which one pattern cannot separate from the madd letter written in full.
   * Looked for in whole letters, marks included: the dagger alef of ىٰ follows
   * the focus, on the same letter.
   */
  readonly letters?: readonly string[]
  /** Do not draw a span where its letters hold one of these characters: Quran.com colours the dagger alef, but not on ى. */
  readonly exceptLetters?: readonly string[]
  /**
   * Do not draw a span whose letter ends its word. For a mushaf that greys the ى
   * of فَسَوَّىٰهُنَّ and draws its dagger alef as a madd, but leaves عَلَىٰ black.
   */
  readonly exceptWordEnd?: boolean
  /**
   * Colour marks apart from their letter. Where the target holds only marks, as
   * the corpus puts a 2-count madd on the dagger alef of ذَٰلِكَ or a ṣilah on the
   * small yāʾ of وَرَسُولِهِۦٓ, only those marks, and the marks after them on the
   * same letter, are drawn in this class; the letter keeps its own colour.
   * Without it, a target that starts on a mark takes the whole letter.
   */
  readonly marks?: boolean
  /** Where the audit of this class against the print is recorded. */
  readonly audit?: string
}

export interface SchemeGap {
  /** The legend class the corpus cannot produce yet. */
  readonly class: string
  readonly label?: Label
  readonly reason: string
}

export interface Scheme {
  readonly id: string
  readonly name: Label
  /**
   * What an app calls the mushaf on a button or in a list, in Arabic and English:
   * the publisher or the print's own name, short. `name` is the full title.
   */
  readonly shortName: Label
  readonly riwayah: string
  /** The corpus version the mapping was audited against. */
  readonly corpusVersion: string
  readonly source: string
  /**
   * The languages the print's legend is written in (`ar`, `en`, `ur`). Under
   * these keys a class label is the print's own text; any other key is ours.
   * Empty when the source has no printed legend.
   */
  readonly printed: readonly string[]
  readonly classes: readonly SchemeClass[]
  /**
   * Ahkam this mushaf does not colour. Listed one by one, so that every hukum in
   * the corpus is accounted for: a hukum in neither a class nor this list is a
   * mapping nobody made, and `pnpm schemes:validate` refuses it.
   */
  readonly uncoloured: readonly string[]
  /** Legend classes with no rule behind them yet. A legend says so; it does not hide them. */
  readonly missing?: readonly SchemeGap[]
}

/** A span as a scheme draws it: narrowed to its target, with the class that colours it. */
export interface SchemeSpan extends Span {
  readonly classId: string
  readonly color: string
  readonly priority: number
}

/** One entry of a mushaf's printed legend. */
export interface SchemeLegendEntry {
  readonly label: SchemeClass['label']
  readonly color: string
  /** The classes drawn in this colour under this label, in order of precedence. */
  readonly classIds: readonly string[]
}

/**
 * The legend as the print shows it: one entry per colour and label, in order of
 * precedence. A scheme splits one printed entry into several classes when they
 * take different letters or rank differently — grey is both the noon of an
 * idgham and the lām of ٱل — and the reader should still see grey once.
 */
export function schemeLegend(scheme: Scheme): SchemeLegendEntry[] {
  const entries: { label: SchemeClass['label']; color: string; classIds: string[] }[] = []
  for (const entry of [...scheme.classes].sort((a, b) => a.priority - b.priority)) {
    const same = entries.find((seen) => seen.color === entry.color && seen.label.ar === entry.label.ar)
    if (same) same.classIds.push(entry.id)
    else entries.push({ label: entry.label, color: entry.color, classIds: [entry.id] })
  }
  return entries
}

/**
 * Looks up the classes a span is drawn in: those naming its rule if any do,
 * otherwise those naming its hukum. Usually one; two where a mushaf draws two
 * parts of one ruling in two colours.
 */
export function classifier(scheme: Scheme): (span: Pick<Span, 'ruleId' | 'hukumId'>) => readonly SchemeClass[] {
  const byRule = new Map<string, SchemeClass[]>()
  const byHukum = new Map<string, SchemeClass[]>()
  const add = (map: Map<string, SchemeClass[]>, key: string, entry: SchemeClass) => map.set(key, [...(map.get(key) ?? []), entry])
  for (const entry of scheme.classes) {
    for (const rule of entry.rules ?? []) add(byRule, rule, entry)
    for (const hukum of entry.hukums ?? []) add(byHukum, hukum, entry)
  }
  return (span) => byRule.get(span.ruleId) ?? byHukum.get(span.hukumId) ?? []
}

/**
 * The spans a scheme draws, as one non-overlapping layer in text order.
 *
 * Each span is narrowed to its class's target and widened to whole letters — a
 * range starting on a mark moves back to the letter carrying it, and one ending
 * on a letter takes its marks — because that is what a renderer will actually
 * draw, and two rulings on one letter collide there even when their offsets do
 * not. Overlaps are then settled by class priority, earlier start breaking ties,
 * so the outcome is the mushaf's order and not the order spans happened to be
 * found in. A class that loses gives up only the letters it shares with the
 * winner and keeps the rest; two spans of one class that overlap are joined.
 * The letter a from-previous target adds is settled after every class's own
 * letters, so it never takes a letter another ruling is drawn on.
 *
 * Spans whose hukum is uncoloured, or not in the scheme, are dropped from the
 * drawing. They are not wrong; this mushaf does not colour them.
 */
export function applyScheme(ayahText: string, spans: readonly Span[], scheme: Scheme): SchemeSpan[] {
  const chars = toCodePoints(ayahText)
  const classOf = classifier(scheme)
  // Each candidate is drawn in two parts: its own letters, and the letter a
  // from-previous target adds before them. All own letters are settled first, by
  // priority; the added letters then take only what is left. So the bāʾ of
  // لَنَسۡفَعَۢا بِٱلنَّاصِيَةِ stays with the iqlāb, while the ghunnah of صُمُّۢ بُكۡمٌ
  // keeps its own mīm against it.
  const candidates: { piece: SchemeSpan; added: boolean; origin: Span }[] = []

  for (const span of spans) {
    for (const entry of classOf(span)) {
      const range = targetRange(chars, span, entry.target ?? 'focus')
      if (!range) continue
      let start = clusterStartIn(chars, range.start)
      const end = clusterEndIn(chars, Math.max(range.end, start + 1))
      const drawn = chars.slice(start, end)
      if (entry.letters && !drawn.some((char) => entry.letters!.includes(char))) continue
      if (entry.exceptLetters && drawn.some((char) => entry.exceptLetters!.includes(char))) continue
      if (entry.exceptWordEnd && endsWord(chars, end)) continue
      // Marks alone: the target starts inside a letter, on its marks (ۦ counts as one), so the letter is left out.
      if (entry.marks && start < range.start) start = range.start
      const own = Math.min(Math.max(clusterStartIn(chars, range.own ?? start), start), end - 1)
      const base = { ...span, classId: entry.id, color: entry.color, priority: entry.priority }
      candidates.push({ piece: { ...base, start: own, end }, added: false, origin: span })
      if (start < own) candidates.push({ piece: { ...base, start, end: own }, added: true, origin: span })
    }
  }

  candidates.sort(
    (a, b) =>
      Number(a.added) - Number(b.added) ||
      a.piece.priority - b.piece.priority ||
      a.piece.start - b.piece.start ||
      b.piece.end - a.piece.end,
  )

  // Where a candidate meets a class that ranks above it, it gives up those letters
  // and keeps the rest: in أَرۡبَعَةٗ مِّنكُمۡ the mīm goes to the idghām and the
  // nūn and kāf stay with the ikhfāʾ. Where it meets its own class, the two are
  // joined into one stretch: in إِن كُنتُمۡ two ikhfāʾ share the kāf.
  let kept: SchemeSpan[] = []
  const originOf = new Map<SchemeSpan, Span>()
  for (const { piece: candidate, origin } of candidates) {
    let pieces: [number, number][] = [[candidate.start, candidate.end]]
    for (const other of kept) {
      if (other.classId === candidate.classId) continue
      pieces = pieces.flatMap(([start, end]): [number, number][] =>
        end <= other.start || start >= other.end
          ? [[start, end]]
          : ([[start, other.start], [other.end, end]] as [number, number][]).filter(([s, e]) => s < e),
      )
    }
    for (const [start, end] of pieces) {
      if (chars.slice(start, end).every((char) => /\s/u.test(char))) continue
      // Joined: its own class where they overlap, and its own other part where they touch.
      const joined = kept.filter(
        (other) =>
          other.classId === candidate.classId &&
          (start < other.end && other.start < end || (originOf.get(other) === origin && (start === other.end || end === other.start))),
      )
      const merged = {
        ...(joined[0] ?? candidate),
        start: Math.min(start, ...joined.map((other) => other.start)),
        end: Math.max(end, ...joined.map((other) => other.end)),
      }
      originOf.set(merged, joined[0] ? originOf.get(joined[0])! : origin)
      kept = [...kept.filter((other) => !joined.includes(other)), merged]
    }
  }
  return kept.sort((a, b) => a.start - b.start)
}

/**
 * A stylesheet for the scheme: one rule per class, `.tajweed-<class id>`.
 *
 * For an app that would rather colour with classes than inline styles — to
 * switch to a dark-mode palette, for instance, by overriding these.
 */
export function schemeCss(scheme: Scheme, selectorPrefix = '.tajweed-'): string {
  return scheme.classes.map((entry) => `${selectorPrefix}${entry.id}{color:${entry.color}}`).join('\n')
}

/** The letters a target draws; `own` is where its own letters begin, after any letter a from-previous target adds. */
function targetRange(chars: readonly string[], span: Span, target: SchemeTarget): { start: number; end: number; own?: number } | undefined {
  if (target === 'span') return { start: span.start, end: span.end }
  const [focus] = toFocus([span])
  const { start, end } = focus!
  if (target === 'focus') return { start, end }
  if (target === 'focus-marks') {
    // From the first mark on the focus's letters, which may follow the focus (the dagger
    // alef of ىٰ); as the start is not on a letter, `marks` keeps the letter out.
    const last = clusterEndIn(chars, end)
    let first = start
    while (first < last && !isStackedMark(chars[first])) first += 1
    return first < last ? { start: first, end: last } : undefined
  }
  // A focus on a mark (a tanween) is already on its letter: that letter is all it
  // takes. A focus on a letter takes the one before it, unless a space comes first.
  const onLetter = clusterStartIn(chars, start) === start
  if (target === 'focus-from-previous') {
    return { start: onLetter ? withPrevious(chars, start) : clusterStartIn(chars, start), end, own: start }
  }
  if (target === 'span-from-previous') {
    return { start: onLetter ? withPrevious(chars, span.start) : span.start, end: span.end, own: span.start }
  }
  if (target === 'focus-first') {
    // From where the focus starts, which may be a mark (the tanween of an idghām), to the end of that letter.
    const first = clusterStartIn(chars, start)
    return { start, end: Math.min(end, clusterEndIn(chars, first + 1)) }
  }
  // focus-last: the last base letter inside the focus, with its marks. A focus of marks
  // alone takes its last mark: the small mīm of the iqlāb in رَسُولُۢ, not the ḍammah.
  let last = end - 1
  while (last > start && isStackedMark(chars[last])) last -= 1
  if (isStackedMark(chars[last])) last = end - 1
  return { start: last, end }
}

/** The letter at `start`, and the one before it unless a space or the start of the āyah comes first. */
function withPrevious(chars: readonly string[], start: number): number {
  const own = clusterStartIn(chars, start)
  if (own === 0 || /\s/u.test(chars[own - 1]!)) return own
  let previous = clusterStartIn(chars, own - 1)
  // The letter before is the one heard before. A hamzat al-waṣl is silent, and so
  // is the bare lām of ٱل after it, so the letter heard ends the word before:
  // فَ ٱلنَّ in أَطۡرَافَ ٱلنَّهَارِ, بُ ٱنتَ in ٱلۡكَوَاكِبُ ٱنتَثَرَتۡ. Not when the
  // target is that lām itself: there the ٱ is the letter before.
  let wasl = -1
  if (previous === own - 1 && chars[previous] === '\u{0644}' && chars[previous - 1] === '\u{0671}') wasl = previous - 1
  else if (chars[previous] === '\u{0671}' && chars[own] !== '\u{0644}') wasl = previous
  if (wasl === 0) return 0 // begun on, the hamzat al-waṣl is heard: ٱلنَّارِ at 85:5
  if (wasl > 0) {
    // Within the word (بِٱلنَّاصِيَةِ) the letter before it is heard; across a space, the word before ends in it.
    const before = /\s/u.test(chars[wasl - 1]!) ? wasl - 2 : wasl - 1
    if (before >= 0) previous = clusterStartIn(chars, before)
  } else if (previous === own - 1 && chars[previous] === '\u{0644}' && previous > 0 && !/\s/u.test(chars[previous - 1]!)) {
    // The bare lām of ٱل after the lām of jarr, its alef dropped, is silent too: لِّ in لِّلنَّاسِ.
    previous = clusterStartIn(chars, previous - 1)
  }
  // A madd letter only lengthens the vowel before it, so the letter heard is that
  // one: طَّ in ٱلطَّآمَّةُ, هَ in وَنَهَى ٱلنَّفۡسَ.
  if (isMaddLetter(chars, previous) && previous > 0 && !/\s/u.test(chars[previous - 1]!)) {
    return clusterStartIn(chars, previous - 1)
  }
  return previous
}

/** Whether only marks (a waqf sign among them) stand between `end` and the next space or the end of the āyah. */
function endsWord(chars: readonly string[], end: number): boolean {
  let at = end
  while (at < chars.length && /[\u{064B}-\u{065F}\u{0670}\u{06D6}-\u{06ED}]/u.test(chars[at]!)) at += 1
  return at === chars.length || /\s/u.test(chars[at]!)
}

/** A bare alef, wāw or yāʾ (a maddah aside): a letter of madd, which carries no vowel of its own. */
function isMaddLetter(chars: readonly string[], at: number): boolean {
  if (!'\u{0627}\u{0648}\u{064A}\u{0649}'.includes(chars[at]!)) return false
  for (let i = at + 1; i < chars.length && isStackedMark(chars[i]); i += 1) {
    if (chars[i] !== '\u{0653}') return false
  }
  return true
}

/** Moves an offset that lands on a mark back to the letter the mark is written on. */
function clusterStartIn(chars: readonly string[], start: number): number {
  let out = start
  while (out > 0 && isStackedMark(chars[out])) out -= 1
  return out
}
