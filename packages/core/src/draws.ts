/**
 * A scheme's colouring of a whole edition, by word, in a small binary file.
 *
 * A renderer that draws the mushaf word by word, as quran-engine does, should
 * not need the corpus, the engine or the text to colour a page: only which
 * letters of which word take which class. This file holds that and nothing
 * else. It carries no Quranic text, only numbers, and names the edition the
 * numbers count in by its digest.
 *
 * Layout, little-endian:
 *
 *     0   "QTD1"                      magic
 *     4   u8   format version (1)
 *     5   u8   number of classes, at most 127
 *     6   u16  number of surahs (114)
 *     8   u32  number of records
 *     12  u32  byte length of the header JSON
 *     16  the header JSON, UTF-8: the scheme, the edition, the classes, padded
 *         with spaces to a multiple of 4
 *     ..  u32 × classes: the colour of each class, 0xRRGGBBAA, so a reader
 *         colours a page without parsing the JSON
 *     ..  u16 × surahs: the number of ayahs of each surah, padded to 4 bytes
 *     ..  u32 × (ayahs + 1): where the draws of each ayah start, in records;
 *         the last entry is the number of records
 *     ..  4 bytes a record: word, first, last, class
 *
 * `word` counts from 1 the words of the ayah, leaving out ۞ and ۩, which stand
 * alone in the text and are not words of the page. `first` and `last` count
 * from 0 the code points of that word, both included. The low 7 bits of `class`
 * index `classes` in the header; the high bit says the draw covers marks only
 * (the dagger alef of ذَٰلِكَ), so the letter that carries them keeps its colour.
 */

import { editionDigest, orderedReferences, type Edition } from './edition.js'
import { applyScheme, type Scheme, type SchemeSpan } from './scheme.js'
import type { Label, Span } from './types.js'
import { ALLOWED_MARKS } from './unicode.js'

export const DRAWS_MAGIC = 'QTD1'
export const DRAWS_VERSION = 1
/** The high bit of a record's class byte: the draw covers marks only. */
export const DRAW_MARKS_ONLY = 0x80

/** Characters that stand alone between words in the text, and are not words of the page. */
const NOT_A_WORD = new Set(['۞', '۩'])
/** A mark: what a draw covering marks only starts on. ۥ and ۦ are letters to Unicode and marks to the page. */
const MARK = /[\p{M}ۥۦ]/u

export interface DrawsClass {
  readonly id: string
  readonly label: Label
  readonly color: string
  readonly priority: number
}

export interface DrawsHeader {
  readonly format: 'quran-tajweed-draws'
  readonly scheme: string
  readonly name: Label
  /** The mushaf's short name, for a button or a list. */
  readonly shortName: Label
  readonly riwayah: string
  readonly corpusVersion: string
  /** The languages the print's legend is written in; see `Scheme.printed`. */
  readonly printed: readonly string[]
  readonly edition: { readonly id: string; readonly sha256: string }
  /** The classes, in the order a record's class byte indexes them. */
  readonly classes: readonly DrawsClass[]
  /** The printed legend: classes sharing a colour and a label are one entry. Indexes into `classes`. */
  readonly legend: readonly { readonly label: Label; readonly color: string; readonly classes: readonly number[] }[]
  /** Legend classes with no rule behind them yet. */
  readonly missing: readonly { readonly class: string; readonly label?: Label; readonly reason: string }[]
}

/** One draw: letters `first` to `last` of word `word` of an ayah, in class `classIndex`. */
export interface Draw {
  readonly word: number
  readonly first: number
  readonly last: number
  readonly classIndex: number
  readonly marksOnly: boolean
}

export interface DrawsAyah {
  readonly surah: number
  readonly ayah: number
  readonly text: string
  /** What `applyScheme` gives for this ayah. */
  readonly spans: readonly SchemeSpan[]
}

/**
 * Cuts one ayah's scheme spans at word boundaries. A span that crosses a space
 * becomes one draw for each word it touches. A waqf or sajdah sign inside a span
 * is left out, as `toHtml` leaves it uncoloured: it tells the reciter where to
 * stop and is no part of the letter the ruling is about.
 */
export function drawsOfAyah(text: string, spans: readonly SchemeSpan[], classIndex: ReadonlyMap<string, number>): Draw[] {
  const words: { start: number; end: number; chars: string[] }[] = []
  let at = 0
  for (const token of text.split(' ')) {
    const chars = [...token]
    if (!NOT_A_WORD.has(token)) words.push({ start: at, end: at + chars.length, chars })
    at += chars.length + 1
  }
  const draws: Draw[] = []
  for (const span of spans) {
    const index = classIndex.get(span.classId)
    if (index === undefined) throw new Error(`class ${span.classId} is not in the scheme`)
    words.forEach((word, i) => {
      const from = Math.max(span.start, word.start) - word.start
      const to = Math.min(span.end, word.end) - 1 - word.start
      let first = -1
      for (let at = from; at <= to + 1; at++) {
        const drawn = at <= to && !ALLOWED_MARKS.includes(word.chars[at]!)
        if (drawn && first < 0) first = at
        if (!drawn && first >= 0) {
          draws.push({ word: i + 1, first, last: at - 1, classIndex: index, marksOnly: MARK.test(word.chars[first]!) })
          first = -1
        }
      }
    })
  }
  return draws.sort((a, b) => a.word - b.word || a.first - b.first)
}

export function drawsHeader(scheme: Scheme, edition: { id: string; sha256: string }, corpusVersion: string): DrawsHeader {
  const classes = scheme.classes.map(({ id, label, color, priority }) => ({ id, label, color, priority }))
  const legend: { label: Label; color: string; classes: number[] }[] = []
  for (const index of classes.map((_, i) => i).sort((a, b) => classes[a]!.priority - classes[b]!.priority)) {
    const entry = classes[index]!
    const same = legend.find((seen) => seen.color === entry.color && seen.label.ar === entry.label.ar)
    if (same) same.classes.push(index)
    else legend.push({ label: entry.label, color: entry.color, classes: [index] })
  }
  return {
    format: 'quran-tajweed-draws',
    scheme: scheme.id,
    name: scheme.name,
    shortName: scheme.shortName,
    riwayah: scheme.riwayah,
    corpusVersion,
    printed: scheme.printed,
    edition,
    classes,
    legend,
    missing: scheme.missing ?? [],
  }
}

/**
 * Writes the draws of a whole edition. `ayahs` must hold every ayah of the
 * edition in mushaf order: a reader finds an ayah by counting.
 */
export function encodeDraws(header: DrawsHeader, ayahs: readonly DrawsAyah[]): Uint8Array {
  if (header.classes.length > 127) throw new Error('a draws file holds at most 127 classes')
  const classIndex = new Map(header.classes.map((entry, i) => [entry.id, i]))

  const perSurah: number[] = []
  for (const { surah, ayah } of ayahs) {
    if (surah === perSurah.length + 1 && ayah === 1) perSurah.push(1)
    else if (surah === perSurah.length && ayah === perSurah[surah - 1]! + 1) perSurah[surah - 1]! += 1
    else throw new Error(`ayahs out of order at ${surah}:${ayah}`)
  }

  const starts: number[] = []
  const records: number[] = []
  for (const { text, spans } of ayahs) {
    starts.push(records.length / 4)
    for (const draw of drawsOfAyah(text, spans, classIndex)) {
      for (const value of [draw.word, draw.first, draw.last]) {
        if (value > 255) throw new Error('a word or a letter offset beyond 255')
      }
      records.push(draw.word, draw.first, draw.last, draw.classIndex | (draw.marksOnly ? DRAW_MARKS_ONLY : 0))
    }
  }
  starts.push(records.length / 4)

  let json = new TextEncoder().encode(JSON.stringify(header))
  const padded = Math.ceil(json.length / 4) * 4
  if (padded !== json.length) json = new TextEncoder().encode(JSON.stringify(header) + ' '.repeat(padded - json.length))

  const surahBytes = Math.ceil((perSurah.length * 2) / 4) * 4
  const size = 16 + json.length + header.classes.length * 4 + surahBytes + starts.length * 4 + records.length
  const bytes = new Uint8Array(size)
  const view = new DataView(bytes.buffer)
  bytes.set(new TextEncoder().encode(DRAWS_MAGIC), 0)
  view.setUint8(4, DRAWS_VERSION)
  view.setUint8(5, header.classes.length)
  view.setUint16(6, perSurah.length, true)
  view.setUint32(8, records.length / 4, true)
  view.setUint32(12, json.length, true)
  bytes.set(json, 16)
  let at = 16 + json.length
  header.classes.forEach((entry, i) => view.setUint32(at + i * 4, rgba(entry.color), true))
  at += header.classes.length * 4
  perSurah.forEach((count, i) => view.setUint16(at + i * 2, count, true))
  at += surahBytes
  starts.forEach((start, i) => view.setUint32(at + i * 4, start, true))
  at += starts.length * 4
  bytes.set(records, at)
  return bytes
}

/**
 * The draws of a scheme over a whole edition, ready to write. `analyze` gives an
 * ayah's spans: a `Tajweed` engine's `analyze`, or a cache of it when one edition
 * is drawn with several schemes.
 */
export async function drawEdition(
  edition: Edition,
  scheme: Scheme,
  analyze: (text: string, reference: string) => readonly Span[],
  corpusVersion: string,
): Promise<Uint8Array> {
  const ayahs: DrawsAyah[] = orderedReferences(edition).map((reference) => {
    const [surah, ayah] = reference.split(':').map(Number) as [number, number]
    const text = edition.ayahs[reference]!
    return { surah, ayah, text, spans: applyScheme(text, analyze(text, reference), scheme) }
  })
  const header = drawsHeader(scheme, { id: edition.id, sha256: await editionDigest(edition) }, corpusVersion)
  return encodeDraws(header, ayahs)
}

/** `#rrggbb` or `#rrggbbaa` as 0xRRGGBBAA. */
function rgba(color: string): number {
  const hex = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(color)
  if (!hex) throw new Error(`colour ${color} is not #rrggbb`)
  return parseInt(hex[1]! + (hex[2] ?? 'ff'), 16) >>> 0
}

/** A draws file, read. */
export interface Draws {
  readonly header: DrawsHeader
  /** The draws of one ayah, in word order; empty for an ayah the file does not hold. */
  ayah(surah: number, ayah: number): Draw[]
}

export function decodeDraws(bytes: Uint8Array): Draws {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  if (new TextDecoder().decode(bytes.subarray(0, 4)) !== DRAWS_MAGIC) throw new Error('not a draws file')
  if (view.getUint8(4) !== DRAWS_VERSION) throw new Error(`draws format ${view.getUint8(4)}; this reader knows ${DRAWS_VERSION}`)
  const classes = view.getUint8(5)
  const surahs = view.getUint16(6, true)
  const jsonLength = view.getUint32(12, true)
  const header = JSON.parse(new TextDecoder().decode(bytes.subarray(16, 16 + jsonLength))) as DrawsHeader
  let at = 16 + jsonLength + classes * 4
  const firstAyah: number[] = []
  let total = 0
  for (let i = 0; i < surahs; i++) {
    firstAyah.push(total)
    total += view.getUint16(at + i * 2, true)
  }
  const counts = firstAyah.map((first, i) => (firstAyah[i + 1] ?? total) - first)
  at += Math.ceil((surahs * 2) / 4) * 4
  const startsAt = at
  const recordsAt = startsAt + (total + 1) * 4
  return {
    header,
    ayah(surah, ayah) {
      if (surah < 1 || surah > surahs || ayah < 1 || ayah > counts[surah - 1]!) return []
      const index = firstAyah[surah - 1]! + ayah - 1
      const from = view.getUint32(startsAt + index * 4, true)
      const to = view.getUint32(startsAt + (index + 1) * 4, true)
      const draws: Draw[] = []
      for (let r = from; r < to; r++) {
        const o = recordsAt + r * 4
        const klass = bytes[o + 3]!
        draws.push({ word: bytes[o]!, first: bytes[o + 1]!, last: bytes[o + 2]!, classIndex: klass & 0x7f, marksOnly: (klass & DRAW_MARKS_ONLY) !== 0 })
      }
      return draws
    },
  }
}
