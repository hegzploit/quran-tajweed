/**
 * Validates every scheme in packages/schemes against its JSON Schema, and then
 * against what a schema cannot express: that it agrees with the corpus.
 *
 *   pnpm schemes:validate
 *
 * The check that matters most is completeness. Every hukum in the corpus must
 * be in a class or listed as uncoloured — exactly once. A hukum in neither is a
 * mapping nobody made: it would render uncoloured, and nothing would say so. The
 * corpus grows; this is what makes each new hukum a decision for every scheme.
 */

import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import Ajv2020 from 'ajv/dist/2020.js'

import type { Scheme } from '../packages/core/src/scheme.js'
import type { Corpus } from '../packages/core/src/types.js'

const here = dirname(fileURLToPath(import.meta.url))
export const schemesDir = join(here, '..', 'packages', 'schemes')

/** Every scheme file in the package, by file name. */
export function loadSchemes(): Map<string, Scheme> {
  const out = new Map<string, Scheme>()
  for (const file of readdirSync(schemesDir).filter((name) => name.endsWith('.json') && name !== 'package.json')) {
    out.set(file, JSON.parse(readFileSync(join(schemesDir, file), 'utf8')) as Scheme)
  }
  return out
}

export function schemeProblems(file: string, scheme: Scheme, corpus: Corpus): string[] {
  const problems: string[] = []
  const say = (message: string) => problems.push(`${file}: ${message}`)

  if (`${scheme.id}.json` !== file) say(`id "${scheme.id}" does not match the file name`)

  const hukumIds = new Set(corpus.hukums.map((hukum) => hukum.id))
  const ruleIds = new Set(corpus.rules.map((rule) => rule.id))

  const seen = (values: readonly (string | number)[], what: string) => {
    const counted = new Set<string | number>()
    for (const value of values) {
      if (counted.has(value)) say(`${what} ${value} appears twice`)
      counted.add(value)
    }
  }
  seen(scheme.classes.map((entry) => entry.id), 'class id')
  seen(scheme.classes.map((entry) => entry.priority), 'priority')

  // Where each hukum went. Exactly one place each.
  const placed = new Map<string, string[]>()
  const place = (hukum: string, where: string) => placed.set(hukum, [...(placed.get(hukum) ?? []), where])

  for (const entry of scheme.classes) {
    for (const language of scheme.printed) {
      if (!entry.label[language]) say(`class ${entry.id} has no ${language} label, though the legend is printed in ${language}`)
    }
    if (!entry.hukums?.length && !entry.rules?.length) say(`class ${entry.id} colours nothing`)
    for (const hukum of entry.hukums ?? []) {
      if (!hukumIds.has(hukum)) say(`class ${entry.id} names hukum ${hukum}, which the corpus does not have`)
      place(hukum, `class ${entry.id}`)
    }
    for (const rule of entry.rules ?? []) {
      if (!ruleIds.has(rule)) say(`class ${entry.id} names rule ${rule}, which the corpus does not have`)
    }
    if (entry.audit) {
      const [path, anchor] = entry.audit.split('#')
      const full = join(schemesDir, path!)
      if (!existsSync(full)) {
        say(`class ${entry.id} cites ${path}, which does not exist`)
      } else if (anchor) {
        const audit = JSON.parse(readFileSync(full, 'utf8')) as { classes?: Record<string, unknown> }
        if (!audit.classes?.[anchor]) say(`class ${entry.id} cites ${entry.audit}, which has no entry for it`)
      }
    }
  }
  for (const hukum of scheme.uncoloured) {
    if (!hukumIds.has(hukum)) say(`uncoloured names hukum ${hukum}, which the corpus does not have`)
    place(hukum, 'uncoloured')
  }

  // A hukum may be drawn by two classes only when they colour different letters of
  // it — the first and the last of its focus (the noon of an idgham grey, the letter
  // it merges into green), or its marks and the rest (the small mīm of an iqlāb green,
  // its noon grey). Any other repeat is two answers to one question.
  const targetOf = new Map(scheme.classes.map((entry) => [`class ${entry.id}`, entry.target ?? 'focus']))
  for (const hukum of hukumIds) {
    const where = placed.get(hukum) ?? []
    if (where.length === 0) say(`hukum ${hukum} is neither in a class nor uncoloured — decide which`)
    if (where.length > 1) {
      const targets = where.map((place) => targetOf.get(place))
      const split =
        where.length === 2 &&
        ((targets.includes('focus-first') && targets.includes('focus-last')) || targets.includes('focus-marks'))
      if (!split) say(`hukum ${hukum} is placed ${where.length} times: ${where.join(', ')}`)
    }
  }

  if (!existsSync(join(schemesDir, scheme.source))) say(`source ${scheme.source} does not exist`)

  return problems
}

function main(): void {
  const corpus = JSON.parse(
    readFileSync(join(here, '..', 'packages', 'rules', 'rules.json'), 'utf8'),
  ) as Corpus
  const schema = JSON.parse(readFileSync(join(schemesDir, 'schema', 'scheme.schema.json'), 'utf8'))
  const validate = new Ajv2020({ allErrors: true, strict: false }).compile(schema)

  const problems: string[] = []
  const schemes = loadSchemes()
  for (const [file, scheme] of schemes) {
    if (!validate(scheme)) {
      for (const error of validate.errors ?? []) problems.push(`${file}: schema: ${error.instancePath || '/'} ${error.message}`)
      continue
    }
    problems.push(...schemeProblems(file, scheme, corpus))
  }

  if (problems.length > 0) {
    console.error(problems.join('\n'))
    console.error(`\n${problems.length} problem(s) in ${schemes.size} scheme(s).`)
    process.exit(1)
  }
  console.log(`${schemes.size} scheme(s) valid against corpus ${corpus.version}.`)
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main()
