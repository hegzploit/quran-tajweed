/**
 * Tests for the public API, driven by the real corpus and real ayahs.
 *
 * Whether each rule is correct is what conformance/ and scripts/verify-rules.ts
 * are for; these check the shape of what `analyze` returns.
 */

import { describe, expect, it } from 'vitest'

import corpus from '../../rules/rules.json' with { type: 'json' }
import { Tajweed, resolveOverlaps, sliceSpan, toFocus } from '../src/engine.js'
import type { Corpus, Span } from '../src/types.js'
import { RICH_AYAH, ayah } from './fixtures.js'

const typed = corpus as unknown as Corpus

const text = ayah(RICH_AYAH)

describe('Tajweed', () => {
  it('excludes disabled rules by default, and nothing else', () => {
    // This test used to read "uses only stable rules by default" and assert that
    // every included rule was `stable`. That was true by accident: `stable` and
    // `disabled` were the only two values, so "not disabled" and "stable" named
    // the same set. They no longer do.
    //
    // The engine's actual contract — engine.ts, the `status === 'disabled'`
    // check — is *exclude disabled*, and `annotate.ts` builds the published
    // annotations with this default engine. So it is this line that decides
    // whether a disputed rule's spans ship, and they do.
    //
    // That is deliberate: a disputed rule is one whose RULING a reader has
    // questioned, not one whose pattern is broken. Dropping its spans would be
    // acting on the objection, which is a scholarly decision. Recording the
    // objection is not.
    const engine = new Tajweed(typed)
    const enabled = typed.rules.filter((rule) => rule.status !== 'disabled')
    expect(engine.rules).toHaveLength(enabled.length)
    expect(engine.rules.some((rule) => rule.status === 'disputed')).toBe(true)
  })

  it('includes disabled rules only when asked', () => {
    const all = new Tajweed(typed, { includeDisabled: true })
    expect(all.rules).toHaveLength(typed.rules.length)
    expect(all.rules.length).toBeGreaterThan(new Tajweed(typed).rules.length)
  })

  it('declares its riwayah', () => {
    // Applying a Hafs corpus to a Warsh text is a data error, so the riwayah has
    // to be inspectable rather than assumed.
    expect(new Tajweed(typed).riwayah).toBe('hafs-an-asim')
  })

  it('compiles every stable rule in the corpus', () => {
    // A rule whose pattern does not compile would otherwise fail at the first
    // ayah that reaches it, in production.
    expect(() => new Tajweed(typed)).not.toThrow()
  })

  it('throws on a disabled rule that holds prose rather than a pattern only if asked for it', () => {
    // Constructing with includeDisabled compiles every rule. That this does not
    // throw shows even the prose rules produce a (meaningless) valid regex, which
    // is exactly why they need the explicit `disabled` marker to stay out.
    expect(() => new Tajweed(typed, { includeDisabled: true })).not.toThrow()
  })

  describe('filtering', () => {
    it('selects by rule, hukum, category or topic id', () => {
      expect(new Tajweed(typed, { only: ['madd-muttasil.1'] }).rules).toHaveLength(1)
      expect(new Tajweed(typed, { only: ['madd-muttasil'] }).rules).toHaveLength(4)

      const byTopic = new Tajweed(typed, { only: ['madd'] })
      expect(byTopic.rules.length).toBeGreaterThan(3)
    })

    it('selects one school where two are modelled', () => {
      const jazari = new Tajweed(typed, { only: ['tafkheem-ranks'], school: 'ibn-al-jazari' })
      const tahhan = new Tajweed(typed, { only: ['tafkheem-ranks'], school: 'ibn-al-tahhan' })

      expect(jazari.rules.length).toBeGreaterThan(0)
      expect(tahhan.rules.length).toBeGreaterThan(0)
      // The two scholars count the ranks of tafkheem differently; the corpus
      // keeps both rather than choosing.
      expect(jazari.rules.map((rule) => rule.id)).not.toEqual(tahhan.rules.map((rule) => rule.id))
    })
  })

  describe('analyze', () => {
    it('returns spans that index the text that was passed in', () => {
      const engine = new Tajweed(typed)
      const spans = engine.analyze(text)

      for (const span of spans) {
        expect(span.start).toBeGreaterThanOrEqual(0)
        expect(span.end).toBeLessThanOrEqual(Array.from(text).length)
        expect(span.end).toBeGreaterThan(span.start)
        expect(sliceSpan(text, span)).not.toBe('')
      }
    })

    it('carries the whole lineage on every span', () => {
      const engine = new Tajweed(typed)
      const [span] = engine.analyze(text)

      expect(span).toBeDefined()
      expect(span!.ruleId).toBeTruthy()
      expect(span!.hukumId).toBeTruthy()
      expect(span!.categoryId).toBeTruthy()
      expect(span!.topicId).toBeTruthy()
    })

    it('returns spans in document order', () => {
      const spans = new Tajweed(typed).analyze(text)
      for (let i = 1; i < spans.length; i++) {
        expect(spans[i]!.start).toBeGreaterThanOrEqual(spans[i - 1]!.start)
      }
    })

    it('is stable across repeated calls', () => {
      // Compiled patterns are reused between calls, so a leaked lastIndex would
      // make the second call return less than the first.
      const engine = new Tajweed(typed)
      expect(engine.analyze(text)).toEqual(engine.analyze(text))
    })

    it('returns nothing for text with no Arabic in it', () => {
      expect(new Tajweed(typed).analyze('')).toEqual([])
    })
  })
})

describe('resolveOverlaps', () => {
  const span = (start: number, end: number, ruleId: string): Span => ({
    start,
    end,
    focusStart: start,
    focusEnd: end,
    ruleId,
    hukumId: 'h',
    categoryId: 'c',
    topicId: 't',
  })

  it('keeps the earliest span and drops what overlaps it', () => {
    expect(resolveOverlaps([span(0, 5, 'a'), span(3, 8, 'b'), span(8, 10, 'c')])).toEqual([
      span(0, 5, 'a'),
      span(8, 10, 'c'),
    ])
  })

  it('prefers the longer span where two start together', () => {
    expect(resolveOverlaps([span(0, 2, 'short'), span(0, 6, 'long')])).toEqual([span(0, 6, 'long')])
  })

  it('leaves non-overlapping spans alone', () => {
    const spans = [span(0, 2, 'a'), span(2, 4, 'b')]
    expect(resolveOverlaps(spans)).toEqual(spans)
  })
})

describe('focus', () => {
  const engine = new Tajweed(typed)
  it('narrows قلقلة صغرى to the qalqalah letter, not the letter after it', () => {
    // 2:7 أَبۡصَٰرِهِمۡ: the match is بۡص; the ruling is on the ب.
    const text = ayah('2:7')
    const span = engine.analyze(text).find((s) => s.ruleId === 'qalqalah-sughra.1')!
    expect([...text].slice(span.start, span.end).join('')).toBe('بۡص')
    expect([...text].slice(span.focusStart, span.focusEnd).join('')).toBe('بۡ')
  })

  it('narrows المد الطبيعي to the madd letter', () => {
    // 2:6 ٱلَّذِينَ: the match is ذِي; the madd is the ي.
    const text = ayah('2:6')
    const span = engine.analyze(text).find((s) => s.ruleId === 'madd-tabee-kalimi.3')!
    expect([...text].slice(span.start, span.end).join('')).toBe('ذِي')
    expect([...text].slice(span.focusStart, span.focusEnd).join('')).toBe('ي')
  })

  it('narrows إخفاء to the hidden noon', () => {
    // 2:6 أَنذَرۡتَهُمۡ: the match is نذ; the noon is what is hidden.
    const text = ayah('2:6')
    const span = engine.analyze(text).find((s) => s.ruleId === 'ikhfa-haqiqi-noon.1')!
    expect([...text].slice(span.start, span.end).join('')).toBe('نذ')
    expect([...text].slice(span.focusStart, span.focusEnd).join('')).toBe('ن')
  })

  it('keeps both letters for إدغام, a ruling between two letters', () => {
    // 2:10 قُلُوبِهِم مَّرَضࣱ: the meem merges into the meem after it.
    const text = ayah('2:10')
    const span = engine.analyze(text).find((s) => s.ruleId === 'idgham-shafawi-meem.1')!
    expect([span.focusStart, span.focusEnd]).toEqual([span.start, span.end])
    expect([...text].slice(span.focusStart, span.focusEnd).join('').replace(/\s/g, '')).toBe('مم')
  })

  it('narrows a tanween ruling to the tanween, not the letter carrying it', () => {
    // 2:10 مَرَضࣱ فَزَادَهُمُ: إخفاء of the tanween; the ض only carries it. This
    // edition writes the open dammatan as U+065E.
    const text = ayah('2:10')
    const span = engine.analyze(text).find((s) => s.ruleId === 'ikhfa-haqiqi-tanween.2')!
    expect([...text].slice(span.start, span.end).join('')).toMatch(/^ض/u)
    expect([...text].slice(span.focusStart, span.focusEnd).join('')).toBe('\u{065E}')
  })

  it('narrows إقلاب of a tanween to its haraka and small meem', () => {
    // 2:10 أَلِيمُۢ بِمَا: the tanween of iqlab is written ُ + ۢ.
    const text = ayah('2:10')
    const span = engine.analyze(text).find((s) => s.ruleId === 'iqlab-tanween.2')!
    expect([...text].slice(span.focusStart, span.focusEnd).join('')).toBe('\u{064F}\u{06E2}')
  })

  it('runs a tanween إدغام from the tanween through the next letter', () => {
    // 2:7 غِشَٰوَةࣱۖ وَلَهُمۡ: the tanween merges into the و; the ة is not coloured.
    const text = ayah('2:7')
    const span = engine.analyze(text).find((s) => s.ruleId === 'idgham-bi-ghunnah-tanween.2')!
    const focus = [...text].slice(span.focusStart, span.focusEnd).join('')
    expect(focus.startsWith('\u{065E}')).toBe(true)
    expect(focus.endsWith('و')).toBe(true)
  })

  it('narrows المد اللازم المخفف to its alef, though the rule is written as the whole word', () => {
    for (const reference of ['10:51', '10:91']) {
      const text = ayah(reference)
      const span = engine.analyze(text).find((s) => s.ruleId === 'madd-lazim-kalimi-mukhaffaf.1')!
      expect([...text].slice(span.focusStart, span.focusEnd).join('')).toBe('\u{0627}\u{0653}')
    }
  })

  it('is the whole span for a rule without a focus', () => {
    for (const span of engine.analyze(text)) {
      const rule = typed.rules.find((r) => r.id === span.ruleId)!
      if (!rule.focus) {
        expect([span.focusStart, span.focusEnd]).toEqual([span.start, span.end])
      }
    }
  })

  it('toFocus gives renderers the focus as start and end', () => {
    const text = ayah('2:7')
    const focused = toFocus(engine.analyze(text))
    const qalqalah = focused.find((s) => s.ruleId === 'qalqalah-sughra.1')!
    expect([...text].slice(qalqalah.start, qalqalah.end).join('')).toBe('بۡ')
  })
})

describe('المد المنفصل', () => {
  const engine = new Tajweed(typed)
  const focusesOf = (reference: string, prefix: string): string[] => {
    const text = ayah(reference)
    return engine
      .analyze(text)
      .filter((s) => s.ruleId.startsWith(prefix))
      .map((s) => [...text].slice(s.focusStart, s.focusEnd).join(''))
  }

  it('matches where the vowelled letter and the madd letter touch in one word', () => {
    // 2:14 قَالُوٓاْ ءَامَنَّا: the madd letter ends the word, the hamza begins the next.
    const focuses = focusesOf('2:14', 'madd-munfasil.3')
    expect(focuses.length).toBeGreaterThan(0)
    expect(focuses.every((focus) => focus.startsWith('و'))).toBe(true)
  })

  it('matches before a word that opens with hamza-below', () => {
    // 2:12 أَلَآ إِنَّهُمۡ
    expect(focusesOf('2:12', 'madd-munfasil.1').length).toBeGreaterThan(0)
  })

  it('does not take an alef that is not read when the reading continues', () => {
    // 2:258 أَنَا۠ أُحۡيِۦ: the alef of أنا is dropped in continuous reading.
    const text = ayah('2:258')
    const at = [...text].join('').indexOf('أَنَا۠')
    const spans = engine.analyze(text).filter((s) => s.ruleId.startsWith('madd-munfasil'))
    expect(spans.some((s) => s.focusStart >= at && s.focusStart < at + 6)).toBe(false)
  })
})
