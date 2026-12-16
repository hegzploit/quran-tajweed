/**
 * A React component for rendering Quranic text with its tajweed rulings marked.
 *
 * This is a thin layer over the engine, and deliberately so — most of what makes
 * a mushaf reader good is typography, spacing and page layout, none of which
 * belongs in a shared package. What is worth sharing is the handful of decisions
 * that are easy to get wrong: never altering the text, never colouring a waqf
 * mark, and never letting colour be the only thing that carries meaning.
 */

import { useMemo, type CSSProperties, type ReactElement, type ReactNode } from 'react'

import {
  Tajweed,
  TOPIC_COLORS,
  applyScheme,
  bridgeJoins,
  clusterEnd,
  resolveOverlaps,
  schemeLegend,
  toFocus,
  type Corpus,
  type Scheme,
  type SchemeSpan,
  type Span,
  type TajweedOptions,
} from '@quran.ws/tajweed'

const WAQF_MARKS = new Set(['\u{06DA}', '\u{06D7}', '\u{06D6}', '\u{06D9}', '\u{06D8}', '\u{06DE}', '\u{06E9}'])

export interface TajweedTextProps {
  /** The ayah text, exactly as your source has it. It is never modified. */
  readonly text: string
  /** The rule corpus. Pass `@quran.ws/tajweed-rules`. */
  readonly corpus: Corpus
  /**
   * Precomputed spans. Supply these from `@quran.ws/tajweed-annotations` in production —
   * the Quran is a fixed corpus, so there is no reason to analyse it in a
   * browser. Omit to analyse `text` on the fly, which is what a playground or an
   * arbitrary passage needs.
   */
  readonly spans?: readonly Span[]
  /** Passed to the engine when `spans` is omitted. */
  readonly options?: TajweedOptions
  /** Colour per topic id. Defaults to the topic palette in @quran.ws/tajweed. */
  readonly colors?: Readonly<Record<string, string>>
  /** Show all overlapping rulings rather than the topmost. Off by default. */
  readonly overlapping?: boolean
  /**
   * Colour as a printed tajweed mushaf does — its legend classes and its order
   * of precedence — instead of by topic. Pass a scheme from
   * `@quran.ws/tajweed-schemes`. Replaces `colors` and `overlapping`.
   */
  readonly scheme?: Scheme
  /** Called when a marked stretch is clicked. */
  readonly onSpanClick?: (span: Span) => void
  readonly className?: string
  readonly style?: CSSProperties
}

/**
 * Renders `text` with each annotated stretch wrapped in a coloured span.
 *
 * The text is emitted character for character; nothing is normalised, escaped
 * away or reordered. React escapes it on output, so the string that reaches the
 * DOM is the string that was passed in.
 *
 * Two things are added to the DRAWING and to nothing else. Each boundary is
 * pushed past the marks of the letter it lands on, and each is bridged with a
 * zero-width joiner where the letters either side would have joined — a browser
 * shapes every element on its own, so without that the word comes apart at each
 * change of colour. Neither reaches the offsets, and neither is part of the
 * text: see `clusterEnd` and `bridgeJoins` in @quran.ws/tajweed.
 */
export function TajweedText({
  text,
  corpus,
  spans,
  options,
  colors = TOPIC_COLORS,
  overlapping = false,
  scheme,
  onSpanClick,
  className,
  style,
}: TajweedTextProps): ReactElement {
  const engine = useMemo(
    () => (spans ? null : new Tajweed(corpus, options ?? {})),
    [corpus, options, spans],
  )

  const resolved = useMemo((): readonly Span[] => {
    const all = spans ?? engine?.analyze(text) ?? []
    // A scheme narrows each span to what its mushaf colours and settles overlaps by its own order.
    if (scheme) return applyScheme(text, all, scheme)
    // Only the focus is coloured: the letters a ruling is about, not its condition.
    const found = toFocus(all)
    return overlapping ? [...found].sort((a, b) => a.start - b.start) : resolveOverlaps(found)
  }, [spans, engine, text, overlapping, scheme])

  const describe = useMemo(() => describer(corpus), [corpus])

  const pieces = useMemo(() => layout(text, resolved, scheme !== undefined), [text, resolved, scheme])
  const bridged = useMemo(() => bridgeJoins(pieces.map((piece) => piece.text)), [pieces])

  const children: ReactNode[] = []

  for (const [index, piece] of pieces.entries()) {
    const drawn = bridged[index]!
    const span = piece.span
    if (!span) {
      children.push(drawn)
      continue
    }

    const label = describe(span)
    const classed = scheme ? (span as SchemeSpan) : undefined

    children.push(
      <span
        key={`${span.ruleId}-${span.start}-${index}`}
        className={classed ? `tajweed-span tajweed-${classed.classId}` : 'tajweed-span'}
        data-rule={span.ruleId}
        data-hukum={span.hukumId}
        data-topic={span.topicId}
        data-class={classed?.classId}
        style={{ color: classed ? classed.color : (colors[span.topicId] ?? 'currentColor') }}
        title={label}
        // Colour alone conveys nothing to a reader who cannot see it, which for
        // something meant to teach recitation defeats the purpose.
        aria-label={label}
        role={onSpanClick ? 'button' : undefined}
        tabIndex={onSpanClick ? 0 : undefined}
        onClick={onSpanClick ? () => onSpanClick(span) : undefined}
        onKeyDown={
          onSpanClick
            ? (event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  onSpanClick(span)
                }
              }
            : undefined
        }
      >
        {piece.waqf ? <span style={{ color: 'initial' }}>{drawn}</span> : drawn}
      </span>,
    )
  }

  return (
    <span className={className} style={{ direction: 'rtl', unicodeBidi: 'isolate', ...style }} lang="ar">
      {children}
    </span>
  )
}

interface Piece {
  /** The text this element will contain, before any joiner is added. */
  readonly text: string
  /** The span it belongs to, or none for the text between spans. */
  readonly span?: Span
  /**
   * A waqf or sajda mark, drawn in the surrounding text's colour. It tells the
   * reciter where to pause; it is not part of the letter the ruling concerns,
   * and colouring it says otherwise.
   */
  readonly waqf?: boolean
}

/**
 * The ordered pieces the component will emit, one element each.
 *
 * They are worked out before anything is rendered, because a joiner is decided
 * by the letters on BOTH sides of its cut — and because every boundary here is a
 * cut, including the ones made around a waqf mark inside a span.
 */
/** `exact`: the spans are a scheme's, already whole letters or marks drawn on their own. */
function layout(text: string, spans: readonly Span[], exact = false): Piece[] {
  const characters = Array.from(text)
  const pieces: Piece[] = []
  let cursor = 0

  for (const span of spans) {
    const start = exact ? span.start : clusterEnd(text, span.start)
    const end = exact ? span.end : clusterEnd(text, span.end)
    if (start < cursor) {
      continue
    }
    if (start > cursor) {
      pieces.push({ text: characters.slice(cursor, start).join('') })
    }

    let run = ''
    for (const character of characters.slice(start, end)) {
      if (!WAQF_MARKS.has(character)) {
        run += character
        continue
      }
      if (run !== '') {
        pieces.push({ text: run, span })
        run = ''
      }
      pieces.push({ text: character, span, waqf: true })
    }
    if (run !== '') {
      pieces.push({ text: run, span })
    }

    cursor = end
  }

  if (cursor < characters.length) {
    pieces.push({ text: characters.slice(cursor).join('') })
  }

  return pieces
}

function describer(corpus: Corpus): (span: Span) => string {
  const ruleById = new Map(corpus.rules.map((rule) => [rule.id, rule]))
  const hukumById = new Map(corpus.hukums.map((hukum) => [hukum.id, hukum]))

  return (span) => {
    const hukum = hukumById.get(span.hukumId)?.label.ar
    const rule = ruleById.get(span.ruleId)?.label.ar
    return hukum && rule ? `${hukum} — ${rule}` : (hukum ?? rule ?? span.ruleId)
  }
}

export interface TajweedLegendProps {
  readonly corpus: Corpus
  /** Restrict to the topics actually present in what is being shown. */
  readonly topics?: readonly string[]
  readonly colors?: Readonly<Record<string, string>>
  /**
   * Show this mushaf's legend instead of the topics: its classes, labelled as
   * the print labels them, and the classes the corpus cannot produce yet,
   * marked as not covered.
   */
  readonly scheme?: Scheme
  /** The words that mark a legend class with no rule behind it yet. */
  readonly notCoveredLabel?: string
  readonly className?: string
}

/**
 * A legend of what the colours mean.
 *
 * Worth rendering rather than skipping: the corpus covers a fixed set of topics
 * and is silent outside them, and an unlabelled wash of colour implies a completeness
 * the data does not have. See docs/coverage.md.
 */
export function TajweedLegend({
  corpus,
  topics,
  colors = TOPIC_COLORS,
  scheme,
  notCoveredLabel = 'غير مشمول',
  className,
}: TajweedLegendProps): ReactElement {
  const entries: { id: string; label: string; color?: string }[] = scheme
    ? [
        // One entry per printed colour, however many classes draw in it.
        ...schemeLegend(scheme).map((entry) => ({ id: entry.classIds[0]!, label: entry.label.ar, color: entry.color })),
        // A class the print has and the corpus cannot produce is shown, and said
        // to be missing: leaving it out would claim the colouring is complete.
        ...(scheme.missing ?? []).map((gap) => ({ id: gap.class, label: `${gap.label?.ar ?? gap.class} (${notCoveredLabel})` })),
      ]
    : corpus.topics
        .filter((topic) => !topics || topics.includes(topic.id))
        .map((topic) => ({ id: topic.id, label: topic.label.ar, color: colors[topic.id] ?? 'currentColor' }))

  return (
    <ul className={className} style={{ listStyle: 'none', display: 'flex', flexWrap: 'wrap', gap: '0.75rem', padding: 0 }}>
      {entries.map((entry) => (
        <li key={entry.id} style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
          <span
            aria-hidden="true"
            style={{
              width: '0.75rem',
              height: '0.75rem',
              borderRadius: '2px',
              background: entry.color ?? 'transparent',
              border: entry.color ? undefined : '1px dashed currentColor',
              display: 'inline-block',
            }}
          />
          <span lang="ar">{entry.label}</span>
        </li>
      ))}
    </ul>
  )
}

export { TOPIC_COLORS, applyScheme, bridgeJoins, clusterEnd, schemeCss } from '@quran.ws/tajweed'
export type { Span, Corpus, Scheme, SchemeSpan } from '@quran.ws/tajweed'
