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
import type { Corpus } from '../../core/src/types.js'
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
