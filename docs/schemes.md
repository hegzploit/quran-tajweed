# Colouring like a printed mushaf

`toHtml` and `<TajweedText>` colour by topic by default: one colour per topic,
because a reader can tell that many apart. A printed tajweed mushaf colours
differently, and a reader who learned from one expects its colours. A
**scheme** is one mushaf's legend as data, in
[`@quran.ws/tajweed-schemes`](../packages/schemes):

- **its classes**, which cut across topics. One green can cover ikhfāʾ, iqlāb,
  idghām with ghunnah and the doubled nūn and mīm together.
- **which letters each class colours.** That is the focus by default. A mushaf
  may colour the whole match (`span`), only the first or last letter of the
  focus (`focus-first`, `focus-last`), only the marks in the focus
  (`focus-marks`: the dagger alef of ٱلصَّلَوٰةَ, drawn as a madd while its wāw
  is grey), or the focus and the letter before it
  (`focus-from-previous`: the ٱ of ٱل with its lām). `span-from-previous` takes
  the whole match and the letter before it: the Indo-Pak print colours the
  ikhfāʾ of أَنذَ from the hamzah to the ذ. Neither crosses a space, with one
  exception: the letter before is the one heard before, so when the word starts
  with a silent ٱ or ٱل the stretch begins on the last letter of the word before
  (وَمِنَ ٱلنَّاسِ: نَ ٱلنَّ; ٱلۡكَوَاكِبُ ٱنتَثَرَتۡ: بُ ٱنتَ), the bare lām of ٱل is passed over where its alef has
  dropped after the lām of jarr (لِّلنَّاسِ: لِّلنَّ), and a madd letter hands over to the letter whose
  vowel it lengthens (ٱلطَّآمَّةُ: طَّآمَّ).
- **where each class applies**, when one rule matches more than the print
  colours. `letters` draws a span only where its letters hold one of the
  characters given; `exceptLetters` never where they do. Dār al-Maʿrifa colours
  المد الطبيعي only where it is written small, so its class has `letters: ["ٰ",
  "ۥ", "ۦ"]`; Quran.com also leaves the dagger alef of ىٰ alone, so its class
  adds `exceptLetters: ["ى"]`. `exceptWordEnd: true` skips a draw that ends its
  word, waqf signs after it included: Dār al-Maʿrifa colours the ىٰ of
  فَسَوَّىٰهُنَّ but not that of عَلَىٰ or وَٱلتَّقۡوَىٰۖ.
- **whether it colours a mark apart from its letter**. With `marks: true`, a
  target that starts on a mark draws that mark and the marks after it, and the
  letter keeps the page's ink: Dār al-Maʿrifa colours the dagger alef of ذَٰلِكَ
  and the tanween of كَاتِبٗا, not their letters. Browsers shape a letter and its
  marks as one cluster, so HTML may still show such a mark in its letter's
  colour (Chrome does); a renderer that colours glyphs, such as quran-engine with
  a letter layer, draws the mark alone.
- **its order**, for when two rulings fall on one letter. The class that ranks
  lower gives up only the letters it shares and keeps the rest: in أَرۡبَعَةٗ
  مِّنكُمۡ the Indo-Pak print gives the mīm to the idghām and keeps the nūn and
  kāf for the ikhfāʾ. Two spans of one class that overlap are drawn as one. The
  letter a from-previous target adds comes after every class's own letters: in
  لَنَسۡفَعَۢا بِٱلنَّاصِيَةِ the bāʾ stays with the iqlāb and the ghunnah begins at
  ٱلنَّ, though the ghunnah ranks higher.

One hukum may sit in two classes when they take different letters of it: Dār
al-Maʿrifa draws the noon of an idghām with ghunnah grey and the letter it
merges into green, so that hukum is in a `focus-first` class and a `focus-last`
one. Several classes may also share one printed legend entry. `schemeLegend()`
returns the legend as the print shows it, one entry per colour and label.

```ts
import { toHtml, applyScheme, schemeCss } from '@quran.ws/tajweed'
import qurancom from '@quran.ws/tajweed-schemes/qurancom'

toHtml(text, spans, corpus, { scheme: qurancom })   // class="tajweed tajweed-ikhafa" data-class="ikhafa"
applyScheme(text, spans, qurancom)                   // the spans as drawn: one layer, classed, in text order
schemeCss(qurancom)                                  // .tajweed-ikhafa{color:#9400a8} …
```

```tsx
<TajweedText text={text} corpus={corpus} spans={spans} scheme={qurancom} />
<TajweedLegend corpus={corpus} scheme={qurancom} />
```

A scheme decides nothing about rulings. A hukum it leaves uncoloured still
applies. That mushaf simply does not colour it.

## What text cannot do

Some mushafs colour a mark apart from its letter: Dār al-Maʿrifa prints the
tanwīn of an ikhfāʾ green on a black letter, and a dagger alef ochre on a black
one. Text cannot: a mark is shaped with its letter, and `toHtml` widens every
span to whole letters. A scheme colours the letter that carries the mark, and
its audit records those places as `agree-letter`.

A renderer that draws each letter as its own shape can do what text cannot.
The draws of a scheme (`packages/schemes/draws/<id>.qtd`, written by
`drawEdition`) mark such a run `marksOnly`, and quran-engine colours the mark
and leaves its letter in ink.

## The colours are paper colours

A scheme's colours are the ones its source prints or documents, for a light
page. Some of them are hard to see on a dark background. The data keeps them
as the source has them. An app with a dark theme overrides the classes that
`schemeCss` writes; it does not edit the scheme.

## Every class is measured

A scheme says what a mushaf does, so each one is held to a copy of that
mushaf:

- `sources/<id>.md` records the copy it was taken from: its URL, its checksum,
  the legend page, and how each colour was sampled.
- `audit/<id>.json` records the check of every class against that copy. `pnpm
  test` fails when a class has no audit record.
- **Quran.com** publishes its colouring as markup, so `qurancom` is checked in
  full. `pnpm schemes:audit:qurancom <cache-dir>` lines up its text with ours
  letter by letter, over every āyah, and records the agreement of each class in
  both directions. It writes every disagreement, by āyah, to
  `reports/scheme-qurancom.json`.
- **A printed mushaf** is checked from scans. The legend is checked in full;
  the āyāt are checked by a fixed sample per class, recorded place by place.
  The audit file says what it covered.

When the two disagree because of a **ruling**, not a colour, the finding goes on
the rule as `disputed`, as for `madd-silah-sughra`. It is not hidden by
adjusting the scheme.

## Adding a mushaf

1. Find a copy and record it in `packages/schemes/sources/<id>.md`. If there is
   no copy, there is no scheme. Do not write one from memory.
2. Write `packages/schemes/<id>.json`. Quote the legend's labels exactly, and
   sample the colours from the copy. List the legend's languages in `printed`:
   every class label must carry those keys, and only those are the print's
   text. A label in any other language is ours, and says nothing about the print.
   Give it a `shortName` in Arabic and English for buttons and lists: the
   publisher or the print's own name, not its script or its number of lines.
3. Place **every** hukum in the corpus: in a class, or in `uncoloured`. `pnpm
   schemes:validate` refuses a hukum placed in neither, or placed twice except
   in a `focus-first` and a `focus-last` class, so a hukum
   added to the corpus later becomes a decision for every scheme, not an
   uncoloured gap nobody noticed.
4. List any legend class that has no rule behind it in `missing`. The legend
   then shows it as not covered, not as absent.
5. Audit every class, write `audit/<id>.json`, and add the scheme to
   `playground/src/schemes.ts`.

## Mushafs considered and not added

- **An Egyptian multi-colour tajweed muṣḥaf.** No copy was found. The Egyptian
  editions found, among them Dār al-Salām's «الواضح في التجويد» (Cairo, 2013),
  print in one colour. Without a copy there is no scheme.
- **Bayān al-Tajwīd** (Dār al-Riyāda) marks its rulings with signs printed
  above and below the letters, not with colours. It needs a rendering mode for
  markers, which the renderers do not have yet.
