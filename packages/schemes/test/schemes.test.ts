/**
 * Every scheme agrees with the corpus, and every class has been audited.
 *
 * The same checks as `pnpm schemes:validate`, run with the tests so that a
 * corpus change which leaves a scheme behind fails where it is made: a new
 * hukum must be placed in a class or listed as uncoloured in every scheme, and
 * a class nobody checked against its mushaf does not ship.
 */

import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import corpus from '../../rules/rules.json' with { type: 'json' }
import { Tajweed } from '../../core/src/engine.js'
import { applyScheme } from '../../core/src/scheme.js'
import type { Corpus } from '../../core/src/types.js'
import { edition } from '../../core/test/fixtures.js'
import { loadSchemes, schemeProblems, schemesDir } from '../../../scripts/validate-schemes.js'

const typed = corpus as unknown as Corpus
const schemes = loadSchemes()

it('there is at least one scheme', () => {
  expect(schemes.size).toBeGreaterThan(0)
})

for (const [file, scheme] of schemes) {
  describe(file, () => {
    it('agrees with the corpus', () => {
      expect(schemeProblems(file, scheme, typed)).toEqual([])
    })

    it('has an audit record for every class', () => {
      for (const entry of scheme.classes) {
        expect(entry.audit, `class ${entry.id} has not been audited`).toBeDefined()
        const [path, anchor] = entry.audit!.split('#')
        const audit = JSON.parse(readFileSync(join(schemesDir, path!), 'utf8')) as { classes: Record<string, unknown> }
        expect(audit.classes[anchor!], `${entry.audit}`).toBeDefined()
      }
    })
  })
}

describe('Dār al-Maʿrifa', () => {
  const engine = new Tajweed(typed)

  // The print colours a small alef or a small wāw alone. The letter it is written over stays in ink,
  // or in the colour of its own ruling. A madd letter written in full is coloured whole.
  it.each(['dar-al-maarifa.json', 'dar-al-maarifa-tahfeez.json'])('%s colours the madd letter, not the letter under it', (file) => {
    for (const [reference, classId, letters] of [
      ['37:1', 'madd-lazim', '\u{0670}\u{0653}'],
      ['13:43', 'madd-jaiz', '\u{0670}'],
      ['26:224', 'madd-jaiz', '\u{06E5}'],
      ['1:7', 'madd-lazim', '\u{0627}\u{0653}'],
    ] as const) {
      const text = edition.ayahs[reference]!
      const drawn = applyScheme(text, engine.analyze(text), schemes.get(file)!).filter((span) => span.classId === classId)
      expect(drawn.map((span) => [...text].slice(span.start, span.end).join('')), reference).toEqual([letters])
    }
  })
})
