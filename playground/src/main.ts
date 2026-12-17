/**
 * The playground's behaviour.
 *
 * Everything runs in the browser: the corpus, the engine and the text are all
 * bundled in, so nothing is sent anywhere and the page works offline. That is
 * partly a privacy property and partly the point — it is a lens on the corpus,
 * not a service.
 *
 * The ayah shown is real, selected from the edition, and rendered read-only.
 * Two rules meet here and only one arrangement satisfies both: Quranic text must
 * not be presented as editable, and text that is not from the mushaf must never
 * be shown where a reader would take it for Quran. So the mushaf is a pair of
 * dropdowns over verified text, and anything a user wants to try themselves goes
 * in a separate box that says what it is.
 */

import corpus from '@quran.ws/tajweed-rules' with { type: 'json' }
import edition from '../../editions/uthmani-hafs.json' with { type: 'json' }
import surahNames from './surahs.json' with { type: 'json' }
import { SCHEMES } from './schemes.js'
import {
  Tajweed,
  TOPIC_COLORS,
  applyScheme,
  bridgeJoins,
  clusterEnd,
  orderedReferences,
  resolveOverlaps,
  schemeLegend,
  sliceSpan,
  type Corpus,
  type Edition,
  type Scheme,
  type SchemeSpan,
  type Span,
} from '@quran.ws/tajweed'

const typed = corpus as unknown as Corpus
const mushaf = edition as unknown as Edition
const names = surahNames as Array<{ number: number; name: string }>

const surahSelect = document.querySelector<HTMLSelectElement>('#surah')!
const ayahSelect = document.querySelector<HTMLSelectElement>('#ayah')!
const customInput = document.querySelector<HTMLTextAreaElement>('#custom')!
const output = document.querySelector<HTMLDivElement>('#output')!
const reference = document.querySelector<HTMLSpanElement>('#reference')!
const summary = document.querySelector<HTMLDivElement>('#summary')!
const topicFilter = document.querySelector<HTMLDivElement>('#topics')!
const overlapToggle = document.querySelector<HTMLInputElement>('#overlapping')!
const details = document.querySelector<HTMLDivElement>('#details')!
const rulesPanel = document.querySelector<HTMLDivElement>('#rules')!
const isolatedLabel = document.querySelector<HTMLSpanElement>('#isolated')!
const schemeSelect = document.querySelector<HTMLSelectElement>('#scheme')!
const legend = document.querySelector<HTMLUListElement>('#legend')!

/** The mushaf scheme being drawn, or undefined to colour by topic. */
function currentScheme(): Scheme | undefined {
  return SCHEMES.find((scheme) => scheme.id === schemeSelect.value)
}

/** The colour a drawn span is painted: its scheme class's, or its topic's. */
function colourOf(span: Span): string {
  return (span as Partial<SchemeSpan>).color ?? TOPIC_COLORS[span.topicId] ?? 'currentColor'
}

function buildSchemes(): void {
  for (const scheme of SCHEMES) {
    const option = document.createElement('option')
    option.value = scheme.id
    option.textContent = scheme.shortName.en ?? scheme.shortName.ar
    option.title = scheme.name.en ?? scheme.name.ar
    schemeSelect.append(option)
  }
}

/**
 * The legend of the selected mushaf: its classes in order of precedence, and the
 * classes its print has that the corpus cannot produce yet, said to be missing
 * rather than left out — an unlabelled gap reads as a complete colouring.
 */
function renderLegend(scheme: Scheme | undefined): void {
  legend.replaceChildren()
  legend.hidden = !scheme
  if (!scheme) return
  const item = (label: string, colour: string | null): HTMLLIElement => {
    const li = document.createElement('li')
    const swatch = document.createElement('span')
    swatch.className = 'swatch'
    swatch.setAttribute('aria-hidden', 'true')
    if (colour) swatch.style.background = colour
    const text = document.createElement('span')
    text.lang = 'ar'
    text.textContent = label
    li.append(swatch, text)
    return li
  }
  for (const entry of schemeLegend(scheme)) legend.append(item(entry.label.ar, entry.color))
  for (const gap of scheme.missing ?? []) {
    const li = item(`${gap.label?.ar ?? gap.class} — not covered yet`, null)
    li.className = 'gap'
    li.title = gap.reason
    legend.append(li)
  }
}

/**
 * A single rule to show on its own, or null for all of them.
 *
 * Topics answer "which kinds of ruling are here"; this answers "where exactly
 * does THIS rule apply", which is the question the corpus is actually organised
 * around and the one the topic chips are too coarse to reach.
 */
let isolatedRule: string | null = null

/** Ayah numbers per surah, counted from the edition rather than hardcoded. */
const ayahNumbers = new Map<number, number[]>()
for (const ref of orderedReferences(mushaf)) {
  const [surah, ayah] = ref.split(':').map(Number)
  ayahNumbers.set(surah!, [...(ayahNumbers.get(surah!) ?? []), ayah!])
}

const enabledTopics = new Set(typed.topics.map((topic) => topic.id))
const ruleById = new Map(typed.rules.map((rule) => [rule.id, rule]))
const hukumById = new Map(typed.hukums.map((hukum) => [hukum.id, hukum]))
const topicById = new Map(typed.topics.map((topic) => [topic.id, topic]))

function buildSurahs(): void {
  for (const { number, name } of names) {
    const option = document.createElement('option')
    option.value = String(number)
    option.textContent = `${number}. ${name}`
    option.lang = 'ar'
    surahSelect.append(option)
  }
}

function buildAyahs(): void {
  const surah = Number(surahSelect.value)
  const previous = Number(ayahSelect.value)
  ayahSelect.replaceChildren()

  for (const number of ayahNumbers.get(surah) ?? []) {
    const option = document.createElement('option')
    option.value = String(number)
    option.textContent = String(number)
    ayahSelect.append(option)
  }

  const available = ayahNumbers.get(surah) ?? []
  ayahSelect.value = String(available.includes(previous) ? previous : (available[0] ?? 1))
}

function buildTopicFilter(): void {
  for (const topic of typed.topics) {
    const label = document.createElement('label')
    label.className = 'chip'
    label.style.setProperty('--chip', TOPIC_COLORS[topic.id] ?? '#666')

    const checkbox = document.createElement('input')
    checkbox.type = 'checkbox'
    checkbox.checked = true
    checkbox.addEventListener('change', () => {
      if (checkbox.checked) {
        enabledTopics.add(topic.id)
      } else {
        enabledTopics.delete(topic.id)
      }
      isolatedRule = null
      render()
    })

    const swatch = document.createElement('span')
    swatch.className = 'swatch'

    const text = document.createElement('span')
    text.textContent = topic.label.ar
    text.lang = 'ar'

    label.append(checkbox, swatch, text)
    topicFilter.append(label)
  }
}

function describe(span: Span): string {
  const hukum = hukumById.get(span.hukumId)?.label.ar ?? span.hukumId
  const rule = ruleById.get(span.ruleId)?.label.ar ?? span.ruleId
  return `${hukum} — ${rule}`
}

/** What is being analysed: the selected ayah, or the reader's own text. */
function subject(): { text: string; label: string } {
  const custom = customInput.value.trim()
  if (custom !== '') {
    return { text: custom, label: 'your text' }
  }
  const ref = `${surahSelect.value}:${ayahSelect.value}`
  return { text: mushaf.ayahs[ref] ?? '', label: ref }
}

function render(): void {
  const { text, label } = subject()
  const engine = new Tajweed(typed, { only: [...enabledTopics] })
  const found = enabledTopics.size === 0 || text === '' ? [] : engine.analyze(text)

  // The rule list always reflects everything that applies; isolating one changes
  // what is drawn, not what is reported to be there.
  const drawn = isolatedRule ? found.filter((span) => span.ruleId === isolatedRule) : found
  // A mushaf scheme settles overlaps by its own order, so the toggle does not apply to it.
  const scheme = currentScheme()
  overlapToggle.disabled = scheme !== undefined
  renderLegend(scheme)
  const shown: readonly Span[] = scheme
    ? applyScheme(text, drawn, scheme)
    : overlapToggle.checked
      ? [...drawn].sort((a, b) => a.start - b.start)
      : resolveOverlaps(drawn)

  reference.textContent = label
  output.replaceChildren()

  // Each coloured stretch is its own element, and a browser shapes each element
  // on its own — so every boundary here is a cut the shaper has to be told
  // about, and the pieces are worked out before any of them is drawn. See
  // docs/rendering.md.
  const characters = Array.from(text)
  const pieces: { text: string; span?: Span }[] = []
  let cursor = 0

  for (const span of shown) {
    const start = clusterEnd(text, span.start)
    const end = clusterEnd(text, span.end)
    if (start < cursor) {
      continue
    }
    if (start > cursor) {
      pieces.push({ text: characters.slice(cursor, start).join('') })
    }
    pieces.push({ text: characters.slice(start, end).join(''), span })
    cursor = end
  }

  if (cursor < characters.length) {
    pieces.push({ text: characters.slice(cursor).join('') })
  }

  const bridged = bridgeJoins(pieces.map((piece) => piece.text))

  for (const [index, piece] of pieces.entries()) {
    const span = piece.span
    if (!span) {
      output.append(bridged[index]!)
      continue
    }

    const mark = document.createElement('span')
    mark.className = 'mark'
    mark.style.color = colourOf(span)
    mark.textContent = bridged[index]!
    mark.title = describe(span)
    mark.setAttribute('aria-label', describe(span))
    mark.tabIndex = 0
    mark.addEventListener('click', () => showDetails(span, text))
    mark.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        showDetails(span, text)
      }
    })
    output.append(mark)
  }

  const ahkam = new Set(found.map((span) => span.hukumId))
  summary.textContent =
    found.length === 0
      ? 'No rule matched. That means no modelled rule matched — the corpus is silent outside the topics it covers.'
      : `${found.length} occurrences, ${ahkam.size} ahkam, ${new Set(found.map((s) => s.ruleId)).size} rules.`

  renderRules(found, text)
  details.replaceChildren()
}

/**
 * Every rule that applies to what is being shown, in the order it first appears,
 * with how many times. Selecting one draws only that rule.
 */
function renderRules(spans: readonly Span[], text: string): void {
  rulesPanel.replaceChildren()
  isolatedLabel.textContent = isolatedRule ? 'showing one rule — click it again for all' : ''

  const counts = new Map<string, { count: number; first: Span }>()
  for (const span of spans) {
    const seen = counts.get(span.ruleId)
    if (seen) {
      seen.count += 1
    } else {
      counts.set(span.ruleId, { count: 1, first: span })
    }
  }

  for (const [ruleId, { count, first }] of counts) {
    const rule = ruleById.get(ruleId)
    const hukum = hukumById.get(first.hukumId)

    const row = document.createElement('button')
    row.type = 'button'
    row.className = 'rule-row'
    row.setAttribute('aria-pressed', String(isolatedRule === ruleId))

    const dot = document.createElement('span')
    dot.className = 'dot'
    dot.style.background = TOPIC_COLORS[first.topicId] ?? 'currentColor'

    const who = document.createElement('span')
    who.className = 'who'

    const name = document.createElement('span')
    name.className = 'hukum'
    name.lang = 'ar'
    name.textContent = hukum?.label.ar ?? first.hukumId
    if (rule?.needsReview) {
      const flag = document.createElement('span')
      flag.className = 'flag'
      flag.textContent = 'awaiting review'
      flag.title = 'Verified against the text, but not signed off by a qualified reviewer.'
      name.append(flag)
    }

    const desc = document.createElement('span')
    desc.className = 'desc'
    desc.lang = 'ar'
    desc.textContent = rule?.label.ar ?? ruleId

    who.append(name, desc)

    const howMany = document.createElement('span')
    howMany.className = 'count'
    howMany.textContent = count === 1 ? '1×' : `${count}×`

    row.append(dot, who, howMany)
    row.addEventListener('click', () => {
      isolatedRule = isolatedRule === ruleId ? null : ruleId
      render()
      if (isolatedRule) {
        showDetails(first, text)
      }
    })

    rulesPanel.append(row)
  }
}

function showDetails(span: Span, text: string): void {
  const rule = ruleById.get(span.ruleId)
  const hukum = hukumById.get(span.hukumId)
  const topic = topicById.get(span.topicId)

  details.replaceChildren()

  const heading = document.createElement('h2')
  heading.lang = 'ar'
  heading.textContent = hukum?.label.ar ?? span.hukumId
  heading.style.color = TOPIC_COLORS[span.topicId] ?? 'inherit'

  // Shown on its own, away from the rest of the ayah, so the end is pushed past
  // the marks of the letter it lands on — otherwise a shadda belonging to the
  // last letter of the span is left behind and drawn on a dotted circle.
  const matched = document.createElement('p')
  matched.className = 'matched'
  matched.lang = 'ar'
  matched.textContent = sliceSpan(text, { start: span.start, end: clusterEnd(text, span.end) })

  const rows = document.createElement('dl')
  const add = (term: string, value: string, isArabic = false): void => {
    const dt = document.createElement('dt')
    dt.textContent = term
    const dd = document.createElement('dd')
    dd.textContent = value
    if (isArabic) {
      dd.lang = 'ar'
    }
    rows.append(dt, dd)
  }

  add('rule', span.ruleId)
  add('topic', topic?.label.ar ?? span.topicId, true)
  if (rule) {
    add('description', rule.label.ar, true)
    add('case', rule.case, true)
    add('scope', rule.scope)
    if (rule.needsReview) {
      add('status', 'awaiting reviewer sign-off')
    }
    if (rule.notes) {
      add('notes', rule.notes.ar, true)
    }
  }
  if (hukum?.school) {
    add('school', hukum.school.scholar, true)
  }
  add('offsets', `${span.start}–${span.end} (code points)`)

  details.append(heading, matched, rows)
}

function reset(): void {
  isolatedRule = null
  render()
}

surahSelect.addEventListener('change', () => {
  buildAyahs()
  reset()
})
ayahSelect.addEventListener('change', reset)
customInput.addEventListener('input', reset)
overlapToggle.addEventListener('change', render)
schemeSelect.addEventListener('change', render)

buildSurahs()
// Al-Fatiha 1:7 to open on: long enough to carry several rulings at once, and it
// ends with the standard example of المد اللازم الكلمي المثقل.
surahSelect.value = '1'
buildAyahs()
ayahSelect.value = '7'
buildTopicFilter()
buildSchemes()
render()
