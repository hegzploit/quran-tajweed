/**
 * A draws file holds what `applyScheme` colours, word by word, and nothing else.
 *
 * Each ayah of the KFGQPC edition is drawn with each scheme, written, read back,
 * and put together again letter by letter: every code point must carry the
 * class `applyScheme` gave it, and no other.
 */

import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import corpus from '../../rules/rules.json' with { type: 'json' }
import { Tajweed } from '../src/engine.js'
import { orderedReferences, type Edition } from '../src/edition.js'
import { applyScheme, type Scheme, type SchemeSpan } from '../src/scheme.js'
import { decodeDraws, drawsHeader, drawsOfAyah, encodeDraws, type DrawsAyah } from '../src/draws.js'
import type { Corpus } from '../src/types.js'
import { ALLOWED_MARKS } from '../src/unicode.js'

const root = join(import.meta.dirname, '..', '..', '..')
const edition = JSON.parse(readFileSync(join(root, 'editions', 'hafs-quran-text.json'), 'utf8')) as Edition
const engine = new Tajweed(corpus as unknown as Corpus)
const references = orderedReferences(edition)
const schemesDir = join(root, 'packages', 'schemes')
const schemes = readdirSync(schemesDir)
  .filter((name) => name.endsWith('.json') && name !== 'package.json')
  .map((name) => JSON.parse(readFileSync(join(schemesDir, name), 'utf8')) as Scheme)

/** The class of each code point, by the scheme spans: -1 where nothing is drawn. */
function bySpans(text: string, spans: readonly SchemeSpan[], classIndex: Map<string, number>): number[] {
  const classes = new Array<number>([...text].length).fill(-1)
  for (const span of spans) for (let i = span.start; i < span.end; i++) classes[i] = classIndex.get(span.classId)!
  // A waqf or sajdah sign keeps the ink's colour, as toHtml leaves it.
  ;[...text].forEach((char, i) => {
    if (ALLOWED_MARKS.includes(char)) classes[i] = -1
  })
  // A space is never drawn, and ۞ and ۩ standing alone are not words of the page.
  // ۩ written on a word, as in 53:62, is part of that word.
  let at = 0
  for (const token of text.split(' ')) {
    const length = [...token].length
    if (token === '۞' || token === '۩') classes[at] = -1
    if (at + length < classes.length) classes[at + length] = -1
    at += length + 1
  }
  return classes
}

describe('draws', () => {
  it('leave a waqf sign out of a draw', () => {
    const classIndex = new Map([['x', 0]])
    // "abۚc": the waqf sign at 2 splits the draw
    expect(drawsOfAyah('ab\u06DAc', [{ start: 0, end: 4, classId: 'x' } as SchemeSpan], classIndex)).toEqual([
      { word: 1, first: 0, last: 1, classIndex: 0, marksOnly: false },
      { word: 1, first: 3, last: 3, classIndex: 0, marksOnly: false },
    ])
  })

  it('cut a span that crosses a space into one draw a word, and skip ۞', () => {
    const classIndex = new Map([['x', 0]])
    const span = { start: 2, end: 9, classId: 'x' } as SchemeSpan
    // "ab ۞ cd ef": ۞ is not a word, so cd is word 2.
    expect(drawsOfAyah('ab ۞ cd ef', [span], classIndex)).toEqual([
      { word: 2, first: 0, last: 1, classIndex: 0, marksOnly: false },
      { word: 3, first: 0, last: 0, classIndex: 0, marksOnly: false },
    ])
  })

  for (const scheme of schemes) {
    it(`hold what applyScheme draws: ${scheme.id}`, () => {
      const ayahs: DrawsAyah[] = references.map((reference) => {
        const [surah, ayah] = reference.split(':').map(Number) as [number, number]
        const text = edition.ayahs[reference]!
        return { surah, ayah, text, spans: applyScheme(text, engine.analyze(text), scheme) }
      })
      const header = drawsHeader(scheme, { id: edition.id, sha256: 'test' }, '0')
      const draws = decodeDraws(encodeDraws(header, ayahs))
      expect(draws.header.classes.map((entry) => entry.id)).toEqual(scheme.classes.map((entry) => entry.id))
      const classIndex = new Map(scheme.classes.map((entry, i) => [entry.id, i]))

      for (const { surah, ayah, text, spans } of ayahs) {
        const words: number[] = []
        let at = 0
        for (const token of text.split(' ')) {
          if (token !== '۞' && token !== '۩') words.push(at)
          at += [...token].length + 1
        }
        const drawn = new Array<number>([...text].length).fill(-1)
        for (const draw of draws.ayah(surah, ayah)) {
          for (let i = draw.first; i <= draw.last; i++) drawn[words[draw.word - 1]! + i] = draw.classIndex
        }
        expect(drawn, `${surah}:${ayah}`).toEqual(bySpans(text, spans, classIndex))
      }
      expect(draws.ayah(115, 1)).toEqual([])
      expect(draws.ayah(1, 8)).toEqual([])
    })
  }
})
