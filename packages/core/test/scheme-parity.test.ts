/**
 * Holds the Python port of applyScheme to this one.
 *
 * python/tests/scheme_parity.json is what applyScheme draws for a set of āyāt
 * from the published annotations, under a scheme built to exercise every
 * target and every kind of collision. This test fails when the file no longer
 * matches what the TypeScript draws; python/tests/test_tajweed.py fails when
 * the Python draws anything else. Between them the two cannot drift apart.
 *
 * After a deliberate change to applyScheme: UPDATE_PARITY=1 pnpm test, and
 * review the diff of the JSON.
 */

import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { expect, it } from 'vitest'

import annotations from '../../annotations/uthmani-hafs.json' with { type: 'json' }
import corpus from '../../rules/rules.json' with { type: 'json' }
import { unpack, type Annotations } from '../src/annotations.js'
import { applyScheme, type Scheme } from '../src/scheme.js'
import type { Corpus } from '../src/types.js'
import { ayah } from './fixtures.js'

const file = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'python', 'tests', 'scheme_parity.json')

// Al-Fatiha whole; ayah-final qalqalah; idgham, iqlab and ikhfa; disjoined
// letters; the seven alefs; madd lazim and ʿarid; the small marks of iqlab,
// of a silent wāw and of a medial ىٰ.
const REFERENCES = ['1:1', '1:2', '1:3', '1:4', '1:5', '1:6', '1:7', '2:1', '2:2', '2:3', '2:4', '2:5', '2:8', '2:19', '2:21', '7:1', '18:38', '33:10', '76:15', '112:1', '112:2', '112:3', '112:4', '113:1', '114:1', '114:6', '3:118', '20:130', '79:34', '79:40', '82:2', '85:5', '96:15', '2:18', '17:60', '9:1', '2:27', '2:29', '2:87', '2:88', '5:2', '9:5']

// Every target, and priorities that cut across topics.
const SCHEME: Scheme = {
  id: 'parity',
  name: { ar: 'اختبار' },
  riwayah: 'hafs-an-asim',
  corpusVersion: '0.0.0',
  source: '',
  uncoloured: [],
  classes: [
    { id: 'lazim', label: { ar: 'لازم' }, color: '#000001', priority: 0, hukums: ['madd-lazim-kalimi-muthaqqal', 'madd-lazim-kalimi-mukhaffaf', 'madd-lazim-harfi'] },
    { id: 'wajib', label: { ar: 'واجب' }, color: '#000002', priority: 1, hukums: ['madd-muttasil', 'madd-munfasil', 'madd-arid-lissukoon'], target: 'focus-last' },
    { id: 'ghunnah', label: { ar: 'غنة' }, color: '#000003', priority: 2, hukums: ['ikhfa-haqiqi-noon', 'ikhfa-haqiqi-tanween', 'idgham-bi-ghunnah-noon', 'idgham-bi-ghunnah-tanween', 'noon-mushaddadah', 'meem-mushaddadah'], target: 'span-from-previous' },
    // The ٱ of ٱل with its lām shamsiyyah.
    { id: 'al', label: { ar: 'ال' }, color: '#00000a', priority: 9, hukums: ['laam-shamsiyyah'], target: 'focus-from-previous' },
    // One hukum, two classes: the noon of an idgham without ghunnah, and the letter it merges into.
    { id: 'idgham-noon', label: { ar: 'إدغام' }, color: '#000008', priority: 7, hukums: ['idgham-bila-ghunnah-noon', 'idgham-bila-ghunnah-tanween'], target: 'focus-first' },
    { id: 'idgham-into', label: { ar: 'مدغم فيه' }, color: '#000009', priority: 8, hukums: ['idgham-bila-ghunnah-noon', 'idgham-bila-ghunnah-tanween'], target: 'focus-last' },
    { id: 'qalqalah', label: { ar: 'قلقلة' }, color: '#000004', priority: 3, hukums: ['qalqalah-sughra', 'qalqalah-kubra', 'qalqalah-mutatarrifa'] },
    // `exceptLetters`: not the madd of ىٰ.
    // `marks`: the dagger alef alone, without its letter.
    { id: 'tabee', label: { ar: 'طبيعي' }, color: '#000005', priority: 4, hukums: ['madd-tabee-kalimi', 'seven-alefs'], rules: ['madd-tabee-kalimi.1'], exceptLetters: ['\u{0649}'], marks: true },
    { id: 'raa', label: { ar: 'راء' }, color: '#000006', priority: 5, hukums: ['raa-tafkheem'], target: 'span' },
    // `letters`: the small waw of the silah is drawn, the small yaa is not.
    { id: 'silah', label: { ar: 'صلة' }, color: '#000007', priority: 6, hukums: ['madd-silah-sughra'], letters: ['\u{06E5}'] },
    // `focus-marks`: only the small alef on the silent wāw of ٱلصَّلَوٰة.
    { id: 'waw-mark', label: { ar: 'ألف صغيرة' }, color: '#00000b', priority: 10, rules: ['silent-letter.2'], target: 'focus-marks', marks: true },
    // `exceptWordEnd`: a medial ىٰ, and never a final one, even before a waqf sign.
    { id: 'ya-mark', label: { ar: 'ياء' }, color: '#00000c', priority: 11, rules: ['madd-tabee-kalimi.1'], letters: ['\u{0649}'], exceptWordEnd: true, target: 'focus-marks', marks: true },
    // The small mīm of iqlab, apart from its nūn; and on a tanwīn, the last mark only.
    { id: 'iqlab-mark', label: { ar: 'إقلاب' }, color: '#00000d', priority: 12, hukums: ['iqlab-noon'], target: 'focus-marks', marks: true },
    { id: 'iqlab-tanween-mark', label: { ar: 'إقلاب تنوين' }, color: '#00000e', priority: 13, hukums: ['iqlab-tanween'], target: 'focus-last', marks: true },
  ],
}

const typed = corpus as unknown as Corpus

it('python/tests/scheme_parity.json is what applyScheme draws', () => {
  const drawn = Object.fromEntries(
    REFERENCES.map((reference) => [
      reference,
      applyScheme(ayah(reference), unpack(annotations as unknown as Annotations, typed, reference), SCHEME).map(
        (span) => [span.start, span.end, span.classId, span.ruleId],
      ),
    ]),
  )
  const expected = { scheme: SCHEME, drawn }
  if (process.env.UPDATE_PARITY) writeFileSync(file, `${JSON.stringify(expected, null, 1)}\n`)
  expect(JSON.parse(readFileSync(file, 'utf8'))).toEqual(expected)
})
