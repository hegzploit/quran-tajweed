export { Tajweed, resolveOverlaps, sliceSpan, toFocus, type TajweedOptions } from './engine.js'
export { normalize, type Normalized } from './normalize.js'
export { compileRule, compileGroup, parseCase, parseGroup, type Scope, type CompilableRule } from './compile.js'
export { toSourceRange, type Mapped } from './mapped.js'
export { toHtml, toAnsi, TOPIC_COLORS, type RenderOptions } from './render.js'
export {
  applyScheme,
  classifier,
  schemeLegend,
  schemeCss,
  type Scheme,
  type SchemeClass,
  type SchemeGap,
  type SchemeLegendEntry,
  type SchemeSpan,
  type SchemeTarget,
} from './scheme.js'
export { bridgeJoins, clusterEnd, ZWJ } from './shaping.js'
export {
  editionDigest,
  orderedReferences,
  assertEdition,
  EditionMismatchError,
  type Edition,
} from './edition.js'
export { unpack, packSpan, type Annotations, type PackedSpan } from './annotations.js'
export type { Corpus, Rule, Hukum, Category, Topic, Span, Label, RuleStatus } from './types.js'
