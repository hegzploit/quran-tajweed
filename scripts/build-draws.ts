/**
 * Writes the draws of every scheme over the hafs-quran-text edition, the KFGQPC
 * text whose words quran-engine draws:
 *
 *   pnpm draws [out-dir]          default packages/schemes/draws/
 *
 * One file a scheme, `<id>.qtd`; see packages/core/src/draws.ts for the layout.
 * They are built, not committed: each release of @quran.ws/tajweed-schemes
 * carries the draws of its own corpus and schemes. `tajweed draws` writes one
 * for a scheme of your own.
 */

import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join, resolve } from 'node:path'

import corpus from '../packages/rules/rules.json' with { type: 'json' }
import { Tajweed } from '../packages/core/src/engine.js'
import type { Edition } from '../packages/core/src/edition.js'
import type { Scheme } from '../packages/core/src/scheme.js'
import { drawEdition } from '../packages/core/src/draws.js'
import type { Corpus, Span } from '../packages/core/src/types.js'

const here = dirname(fileURLToPath(import.meta.url))
const schemesDir = join(here, '..', 'packages', 'schemes')
const out = resolve(process.argv[2] ?? join(schemesDir, 'draws'))
const edition = JSON.parse(readFileSync(join(here, '..', 'editions', 'hafs-quran-text.json'), 'utf8')) as Edition
const typed = corpus as unknown as Corpus

const engine = new Tajweed(typed)
const cache = new Map<string, Span[]>()
const analyze = (text: string, reference: string) => {
  if (!cache.has(reference)) cache.set(reference, engine.analyze(text))
  return cache.get(reference)!
}

mkdirSync(out, { recursive: true })
for (const file of readdirSync(schemesDir).filter((name) => name.endsWith('.json') && name !== 'package.json').sort()) {
  const scheme = JSON.parse(readFileSync(join(schemesDir, file), 'utf8')) as Scheme
  const bytes = await drawEdition(edition, scheme, analyze, typed.version)
  writeFileSync(join(out, `${scheme.id}.qtd`), bytes)
  console.log(`${scheme.id}.qtd  ${(bytes.length / 1024).toFixed(0)} KiB`)
}
