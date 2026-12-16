/**
 * applyScheme against real spans. 1:7 carries the two collisions a printed
 * mushaf has to settle: a madd on the dagger alef written on the rāʾ of صِرَٰطَ
 * (a mark, so drawn on the same letter as the rāʾ's tafkhīm), and madd lāzim and
 * madd ṭabīʿī on the same آ of ٱلضَّآلِّينَ.
 *
 * The schemes here are made up for the test. The real ones live in
 * @quran.ws/tajweed-schemes and are held to the corpus by their own tests.
 */

import { describe, expect, it } from 'vitest'

import corpus from '../../rules/rules.json' with { type: 'json' }
import { Tajweed } from '../src/engine.js'
import { toHtml } from '../src/render.js'
import { applyScheme, schemeCss, schemeLegend, type Scheme, type SchemeClass } from '../src/scheme.js'
import type { Corpus } from '../src/types.js'
import { RICH_AYAH, ayah } from './fixtures.js'

const typed = corpus as unknown as Corpus
const text = ayah(RICH_AYAH)
const chars = [...text]
const spans = new Tajweed(typed).analyze(text)
const slice = (span: { start: number; end: number }) => chars.slice(span.start, span.end).join('')

function scheme(classes: SchemeClass[], uncoloured: string[] = []): Scheme {
  return { id: 'test', name: { ar: 'اختبار' }, riwayah: 'hafs-an-asim', corpusVersion: '0', source: '', classes, uncoloured }
}

const MADD: SchemeClass = {
  id: 'madd',
  label: { ar: 'مد' },
  color: '#c00',
  priority: 1,
  hukums: ['madd-tabee-kalimi', 'madd-lazim-kalimi-muthaqqal'],
}
const RAA: SchemeClass = { id: 'raa', label: { ar: 'تفخيم' }, color: '#00c', priority: 2, hukums: ['raa-tafkheem'] }

describe('applyScheme', () => {
  it('draws only the classes the scheme has, and nothing it leaves out', () => {
    const drawn = applyScheme(text, spans, scheme([RAA]))
    expect(drawn.map((span) => span.hukumId)).toEqual(['raa-tafkheem'])
  })

  it('settles a collision on one letter by priority, in either order', () => {
    // رَ (the tafkhīm's focus) and ٰ (the madd's focus) do not overlap as
    // offsets, but ٰ is written on the rāʾ: they are one drawn letter.
    const maddFirst = applyScheme(text, spans, scheme([MADD, RAA]))
    const atRaa = maddFirst.filter((span) => span.start === 2)
    expect(atRaa.map((span) => span.classId)).toEqual(['madd'])
    expect(slice(atRaa[0]!)).toBe('رَٰ')

    const raaFirst = applyScheme(text, spans, scheme([{ ...MADD, priority: 2 }, { ...RAA, priority: 1 }]))
    expect(raaFirst.filter((span) => span.start === 2).map((span) => span.classId)).toEqual(['raa'])
  })

  it('returns one layer, in text order, with no two spans sharing a letter', () => {
    const drawn = applyScheme(text, spans, scheme([MADD, RAA]))
    for (let index = 1; index < drawn.length; index += 1) {
      expect(drawn[index]!.start).toBeGreaterThanOrEqual(drawn[index - 1]!.end)
    }
  })

  it('lets a rule override the class of its hukum', () => {
    const lazim: SchemeClass = {
      id: 'lazim',
      label: { ar: 'لازم' },
      color: '#900',
      priority: 0,
      rules: ['madd-lazim-kalimi-muthaqqal.1'],
    }
    const drawn = applyScheme(text, spans, scheme([lazim, MADD]))
    // The alef of ٱلضَّآلِّينَ, stored here as alef + maddah (U+0627 U+0653), not U+0622.
    const alefMadda = drawn.find((span) => span.start === 82)
    expect(slice(alefMadda!)).toBe('\u{0627}\u{0653}')
    expect(alefMadda?.classId).toBe('lazim')
    // Without the rule entry the same alef falls back to its hukum's class.
    expect(applyScheme(text, spans, scheme([MADD])).find((span) => span.start === 82)?.classId).toBe('madd')
  })

  it('narrows to the first or last letter of the focus when the target says so', () => {
    const izhar: SchemeClass = { id: 'izhar', label: { ar: 'إظهار' }, color: '#0a0', priority: 1, hukums: ['izhar-halqi-noon'] }
    // أَنۡعَمۡتَ: the focus is نۡع, the noon and the throat letter, drawn with the ʿayn's fatḥa.
    expect(applyScheme(text, spans, scheme([izhar])).map(slice)).toEqual(['نۡعَ'])
    expect(applyScheme(text, spans, scheme([{ ...izhar, target: 'focus-first' }])).map(slice)).toEqual(['نۡ'])
    expect(applyScheme(text, spans, scheme([{ ...izhar, target: 'focus-last' }])).map(slice)).toEqual(['عَ'])
  })

  it('draws only where the target holds one of the class letters, when it lists some', () => {
    // 1:7 has the madd of صِرَٰطَ written as a dagger alef and the madd of ٱلَّذِينَ
    // written as a full yāʾ. Both are madd-tabee-kalimi; a mushaf colouring only
    // the small madd letters draws the first and not the second.
    const all = applyScheme(text, spans, scheme([MADD])).filter((span) => span.hukumId === 'madd-tabee-kalimi')
    const small = applyScheme(text, spans, scheme([{ ...MADD, letters: ['\u{0670}', '\u{06E5}', '\u{06E6}'] }])).filter(
      (span) => span.hukumId === 'madd-tabee-kalimi',
    )
    expect(small.length).toBeGreaterThan(0)
    expect(small.length).toBeLessThan(all.length)
    for (const span of small) expect(slice(span)).toMatch(/[\u{0670}\u{06E5}\u{06E6}]/u)
    expect(all.some((span) => !/[\u{0670}\u{06E5}\u{06E6}]/u.test(slice(span)))).toBe(true)
  })

  it('takes the letter before the focus, but not past a space or off a mark', () => {
    // 114:1 ٱلنَّاسِ: the lām shamsiyyah, drawn with the ٱ before it.
    const text1141 = ayah('114:1')
    const silent: SchemeClass = { id: 'silent', label: { ar: 'لا يلفظ' }, color: '#888', priority: 1, hukums: ['laam-shamsiyyah'], target: 'focus-from-previous' }
    const al = applyScheme(text1141, new Tajweed(typed).analyze(text1141), scheme([silent]))[0]!
    expect([...text1141].slice(al.start, al.end).join('')).toBe('\u{0671}\u{0644}')
    // 2:4 بِمَآ أُنزِلَ: the madd alef, with the mīm before it.
    const text24 = ayah('2:4')
    const chars24 = [...text24]
    const wajib: SchemeClass = { id: 'wajib', label: { ar: 'واجب' }, color: '#e00', priority: 1, hukums: ['madd-munfasil'], target: 'focus-from-previous' }
    const drawn = applyScheme(text24, new Tajweed(typed).analyze(text24), scheme([wajib]))
    const words = drawn.map((span) => chars24.slice(span.start, span.end).join(''))
    expect(words[0]).toMatch(/^مَا/u)
    for (const word of words) expect(word).not.toMatch(/\s/u)
    // 2:21 يَٰٓأَيُّهَا: the madd is a dagger alef on the yāʾ, so the yāʾ is all it takes.
    const text221 = ayah('2:21')
    const vocative = applyScheme(text221, new Tajweed(typed).analyze(text221), scheme([wajib]))[0]!
    expect([...text221].slice(vocative.start, vocative.end).join('')).toBe('يَٰٓ')
  })

  it('takes a noon sākinah with the letter before it, and a tanween from its own letter', () => {
    // 2:6 ءَأَنذَرۡتَهُمۡ: the ikhfāʾ drawn as أَنذَ. 2:18 عُمۡيٞ فَهُمۡ: from the yāʾ, not the mīm.
    const ikhfa: SchemeClass = { id: 'ikhfa', label: { ar: 'إخفاء' }, color: '#09c', priority: 1, hukums: ['ikhfa-haqiqi-noon', 'ikhfa-haqiqi-tanween'], target: 'span-from-previous' }
    const drawnIn = (reference: string) => {
      const text = ayah(reference)
      return applyScheme(text, new Tajweed(typed).analyze(text), scheme([ikhfa])).map((span) => [...text].slice(span.start, span.end).join(''))
    }
    expect(drawnIn('2:6')[0]).toBe('\u{0623}\u{064E}\u{0646}\u{0630}\u{064E}')
    expect(drawnIn('2:18')[0]!.startsWith('\u{064A}')).toBe(true)
  })

  it('takes the letter heard before a silent ٱل, from the word before', () => {
    // 20:130 أَطۡرَافَ ٱلنَّهَارِ: the Indo-Pak print colours فَ ٱلنَّ as one ghunnah.
    const ghunna: SchemeClass = { id: 'ghunna', label: { ar: 'غنة' }, color: '#f78322', priority: 1, hukums: ['noon-mushaddadah'], target: 'focus-from-previous' }
    const text = ayah('20:130')
    const drawn = applyScheme(text, new Tajweed(typed).analyze(text), scheme([ghunna])).map((span) => [...text].slice(span.start, span.end).join(''))
    expect(drawn).toContain('\u{0641}\u{064E} \u{0671}\u{0644}\u{0646}\u{0651}\u{064E}')
  })

  it('colours marks apart from their letter where a class asks for it', () => {
    // Dār al-Maʿrifa: ذَٰلِكَ has only the dagger alef ochre; وَرَسُولِهِۦٓ only the small yāʾ and its madda red.
    const madd2: SchemeClass = { id: 'madd-2', label: { ar: 'مد' }, color: '#a7824d', priority: 2, hukums: ['madd-tabee-kalimi'], letters: ['\u{0670}'], marks: true }
    const silah: SchemeClass = { id: 'silah', label: { ar: 'مد' }, color: '#ed6259', priority: 1, hukums: ['madd-silah-kubra'], marks: true }
    const draw = (ref: string, classes: SchemeClass[]) => {
      const text = ayah(ref)
      return applyScheme(text, new Tajweed(typed).analyze(text), scheme(classes)).map((span) => [...text].slice(span.start, span.end).join(''))
    }
    expect(draw('2:2', [madd2])[0]).toBe('\u{0670}')
    expect(draw('9:1', [silah])).toContain('\u{06E6}\u{0653}')
    // Without it the letter comes with its marks.
    expect(draw('2:2', [{ ...madd2, marks: undefined }])[0]).toBe('\u{0630}\u{064E}\u{0670}')
  })

  it('steps over a lone hamzat al-wasl to the word before', () => {
    // 82:2 ٱلۡكَوَاكِبُ ٱنتَثَرَتۡ: the Indo-Pak ikhfāʾ runs from the bāʾ to the tāʾ.
    const ikhfa: SchemeClass = { id: 'ikhfa', label: { ar: 'إخفاء' }, color: '#09c', priority: 1, hukums: ['ikhfa-haqiqi-noon'], target: 'span-from-previous' }
    const text = ayah('82:2')
    const drawn = applyScheme(text, new Tajweed(typed).analyze(text), scheme([ikhfa])).map((span) => [...text].slice(span.start, span.end).join(''))
    expect(drawn[0]?.startsWith('\u{0628}\u{064F} \u{0671}\u{0646}')).toBe(true)
  })

  it('steps over a madd letter to the letter whose vowel it lengthens', () => {
    // 79:34 ٱلطَّآمَّةُ: the orange of the Indo-Pak print begins on the ṭāʾ, not the alef.
    const ghunna: SchemeClass = { id: 'ghunna', label: { ar: 'غنة' }, color: '#f78322', priority: 1, hukums: ['meem-mushaddadah'], target: 'focus-from-previous' }
    const text = ayah('79:34')
    const drawn = applyScheme(text, new Tajweed(typed).analyze(text), scheme([ghunna])).map((span) => [...text].slice(span.start, span.end).join(''))
    expect(drawn[0]?.startsWith('\u{0637}')).toBe(true)
  })

  it('joins two spans of one class that overlap', () => {
    // 3:118 إِن كُنتُمۡ: the two ikhfāʾ share the kāf, and are drawn as one stretch.
    const ikhfa: SchemeClass = { id: 'ikhfa', label: { ar: 'إخفاء' }, color: '#09c', priority: 1, hukums: ['ikhfa-haqiqi-noon'], target: 'span-from-previous' }
    const text = ayah('3:118')
    const drawn = applyScheme(text, new Tajweed(typed).analyze(text), scheme([ikhfa])).map((span) => [...text].slice(span.start, span.end).join(''))
    expect(drawn.some((piece) => piece.includes(' ') && piece.endsWith('\u{0646}\u{062A}\u{064F}'))).toBe(true)
  })

  it('leaves out a span whose letters hold one of exceptLetters', () => {
    // 2:5 عَلَىٰ: the dagger alef of ىٰ, not drawn when ى is excepted.
    const text = ayah('2:5')
    const tabee = (exceptLetters?: string[]): SchemeClass => ({ id: 'tabee', label: { ar: 'طبيعي' }, color: '#a80', priority: 1, hukums: ['madd-tabee-kalimi'], letters: ['\u{0670}'], ...(exceptLetters ? { exceptLetters } : {}) })
    const count = (entry: SchemeClass) => applyScheme(text, new Tajweed(typed).analyze(text), scheme([entry])).length
    expect(count(tabee(['\u{0649}']))).toBe(count(tabee()) - 1)
  })

  it('lists the legend once per printed colour and label', () => {
    const grey = { label: { ar: 'لا يلفظ' }, color: '#888' }
    const legend = schemeLegend(
      scheme([
        { id: 'noon', ...grey, priority: 2, hukums: ['idgham-bila-ghunnah-noon'], target: 'focus-first' },
        { id: 'qalqalah', label: { ar: 'قلقلة' }, color: '#00f', priority: 1, hukums: ['qalqalah-sughra'] },
        { id: 'al', ...grey, priority: 3, hukums: ['laam-shamsiyyah'] },
      ]),
    )
    expect(legend.map((entry) => entry.classIds)).toEqual([['qalqalah'], ['noon', 'al']])
  })

  it('draws one hukum in two classes when they take different letters of it', () => {
    // 2:5 مِّن رَّبِّهِمۡ: the noon of an idgham without ghunnah grey, the rāʾ it merges into in another colour.
    // The mushaf writes that noon bare: a noon that merges fully takes no sukūn.
    const text25 = ayah('2:5')
    const chars25 = [...text25]
    const hukums = ['idgham-bila-ghunnah-noon']
    const noon: SchemeClass = { id: 'noon', label: { ar: 'ن' }, color: '#888', priority: 1, hukums, target: 'focus-first' }
    const into: SchemeClass = { id: 'into', label: { ar: 'ر' }, color: '#0a0', priority: 2, hukums, target: 'focus-last' }
    const drawn = applyScheme(text25, new Tajweed(typed).analyze(text25), scheme([noon, into]))
    expect(drawn.map((span) => [span.classId, chars25.slice(span.start, span.end).join('')])).toEqual([
      ['noon', '\u{0646}'],
      ['into', '\u{0631}\u{0651}\u{064E}'], // رَّ as the edition stores it: shadda, then fatḥa
    ])
  })

  it('reaches toHtml, which names the class and uses its colour', () => {
    const html = toHtml(text, spans, typed, { scheme: scheme([MADD, RAA]) })
    expect(html).toContain('class="tajweed tajweed-madd" data-class="madd"')
    expect(html).toContain('style="color:#c00"')
    expect(html).not.toContain('data-class="raa"')
  })

  it('leaves toHtml unchanged when no scheme is given', () => {
    expect(toHtml(text, spans, typed)).not.toContain('data-class')
  })

  it('writes one CSS rule per class', () => {
    expect(schemeCss(scheme([MADD, RAA]))).toBe('.tajweed-madd{color:#c00}\n.tajweed-raa{color:#00c}')
  })
})
