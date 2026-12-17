# qurancom — the source

Quran.com publishes its colouring as markup, not as a printed page, so this
scheme is checked against all of it, not against a sample.

| | |
|---|---|
| **Text** | `text_uthmani_tajweed`, verse level: `https://api.quran.com/api/v4/quran/verses/uthmani_tajweed?chapter_number=N`, N = 1…114, all 6,236 āyāt |
| **Classes and colours** | Quran Foundation, [`quran/qf-api-docs`](https://github.com/quran/qf-api-docs), `docs/tutorials/fonts/font-rendering.md`, section *Tajweed Markup Classes*, at commit `9ff411f869e64440eb58c8541f13a2136bcd0b3d` (2026-12-15) |
| **Fetched** | 2026-12-16 |

## The classes, as documented

| Class | Rule | Suggested colour |
| --- | --- | --- |
| `ham_wasl` | Hamzat al-wasl | `#AAAAAA` |
| `slnt` | Silent letter | `#AAAAAA` |
| `laam_shamsiyah` | Lam shamsiyyah | `#AAAAAA` |
| `madda_normal` | Normal madd | `#537FFF` |
| `madda_permissible` | Permissible madd | `#4050FF` |
| `madda_necessary` | Necessary madd | `#000EBC` |
| `madda_obligatory` | Obligatory madd (verse level) | `#2144C1` |
| `qalaqah` | Qalqalah | `#DD0008` |
| `ikhafa_shafawi` | Ikhfa shafawi | `#D500B7` |
| `ikhafa` | Ikhfa | `#9400A8` |
| `iqlab` | Iqlab | `#26BFFD` |
| `idgham_shafawi` | Idgham shafawi | `#58B800` |
| `idgham_ghunnah` | Idgham with ghunnah | `#169200` |
| `idgham_wo_ghunnah` | Idgham without ghunnah | `#169200` |
| `idgham_mutajanisayn` | Idgham mutajanisayn | `#A1A1A1` |
| `idgham_mutaqaribayn` | Idgham mutaqaribayn | `#A1A1A1` |
| `ghunnah` | Ghunnah | `#FF7E1E` |

Two pairs share a colour upstream (`#169200`, `#A1A1A1`). The scheme keeps them
shared rather than inventing a difference. The Arabic labels in the scheme are
ours: Quran.com's labels are English, and are kept alongside as `en`, with the
class name as `qurancom`. `slnt` is «حرف لا يُنطق», a letter written and not
said; not «الحرف الساكت», which reads as السكت or as a letter with sukūn.

The docs also give a separate eight-entry *Color Key* for the QCF V4 tajweed
fonts, whose colours are built into the glyphs. That is a different palette for
a different rendering path, and this scheme does not use it.

## How the mapping was made

Not from the class names. `pnpm schemes:audit:qurancom <cache> --evidence`
counts, for every aligned letter, their class against each of our ahkam
(`--by-rule` per rule), and each class was mapped to the ahkam its letters
actually carry. The overlap order was read off the same counts: where their
idgham and our doubled noon or meem fall on one letter, theirs is the idgham.

What the counts showed that the names do not:

- **`madda_obligatory` is المتصل and المنفصل together.** Quran.com colours the
  separated madd as obligatory.
- **`ikhafa`, `ikhafa_shafawi` and `iqlab` colour the noon or meem and the
  letter after it.** Our focus is the noon or meem alone, so these classes use
  `target: "span"`. With the focus they agreed on half the letters, exactly.
- **`idgham_mutajanisayn` colours only the first letter**: `focus-first`.
- **`idgham_mutajanisayn` lands on six rules filed under
  `mutamathilain-idgham-kamil`** — `.32` to `.37`: دْت، ذْظ، تْط، تْد، بْم، ثْذ. Those
  pairs are المتجانسين, not المتماثلين. The scheme maps them by rule. Whether the
  corpus should move them to `mutajanisain-*` is a scholarly decision and is not
  made here; since #45 the corpus marks the six rules `disputed`.

## Known divergences

Each is a difference in what the two colour, not a mapping error, and each is
measured in `audit/qurancom.json` and listed by āyah in
`reports/scheme-qurancom.json`.

- **Hamzat al-wasl** agrees on every letter, 13,252 of 13,252. Neither marks
  one at the start of an āyah, where the reciter begins and pronounces it.
- **Lam shamsiyyah**: 11 letters Quran.com marks and we do not. Five are
  ٱللَّهُمَّ, which is lafẓ al-jalālah; the corpus leaves the lām of lafẓ
  al-jalālah to `mutamathilain-idgham-kamil.23` and does not decide whether it
  is also a lām shamsiyyah, and Quran.com itself does not mark ٱللَّه. Others
  are verbs such as ٱلۡتَقَى (3:166, 8:41), whose lām is a root letter and is
  pronounced. Nothing we mark is unmarked there.
- **Silent letters**: we mark all 4,159 they do, and 13 more. Seven are the wāw
  of ٱلرِّبَوٰا, which Quran.com draws as a madd here and silent in the
  identical spelling ٱلصَّلَوٰة; we treat the two alike. Six are alefs the
  mushaf itself marks with the silence sign after a small wāw or a wāw-hamza
  with tanwīn — تَلۡوُۥٓاْ (4:135), فَأۡوُۥٓاْ (18:16), لِتَسۡتَوُۥاْ (43:13),
  ٱمۡرُؤٌاْ (4:176), نَبَؤٌاْ (38:67), بَلَٰٓؤٞاْ (44:33) — which Quran.com leaves
  untagged. The mark in the text is the authority.
- **`idgham_mutaqaribayn`**: all 13 letters agree, 13 of 13 — the lām of قُل رَّبِّ and
  بَل رَّفَعَهُ (12) and the qāf of نَخۡلُقكُّم (77:20). Neither marks بَلۡۜ رَانَ (83:14),
  where the sakt keeps the lām.
- **Nested tags.** Where Quran.com nests one class inside another
  (`<madda_obligatory>ُوٓ<slnt>اْ</slnt></madda_obligatory>`), a letter is
  compared in the innermost class, the colour a browser actually draws.
- **`madda_normal`** colours المد الطبيعي only where the madd is written small:
  a dagger alef, a small wāw or yāʾ. It never colours a full madd letter, and
  never the dagger alef of ىٰ (1,558 of 1,558 left untagged). The class carries
  `madd-tabee-kalimi` and `madd-silah-sughra` with `letters` (ٰ ۥ ۦ) and
  `exceptLetters` (ى): recall 95.23%, precision 97.37%, where it was 24.16% when
  the class held the ṣilah alone.
- **مد الصلة الكبرى** is `madda_obligatory` on all 321 of its places, and maps
  there; the corpus has it since #46.
- **Lām shamsiyyah after lām al-jarr** (لِلنَّاسِ، فَلِلذَّكَرِ, 127 places,
  `laam-shamsiyyah.4`) is not tagged by Quran.com, so the class lists rules `.1`
  to `.3` and leaves `.4` out.
- **`ikhafa`**: 81 letters, in 78 āyāt, that Quran.com tags and we do not. In
  76 of those āyāt it is its own markup: in شَىْءٍ before an ikhfāʾ letter the tag
  opens on the yāʾ, one letter before the tanwīn. (There were 249 while a class that lost one letter to a
  higher class lost its whole span; it now keeps the letters it does not share.)

## How the letters are compared

- Quran.com spells the dagger alef as ٲ (U+0672), a letter, 1,561 times, 1,558
  of them inside a madd tag. Our text writes it as a mark on the letter before.
  The audit counts ٲ as a mark, or every such madd would land on a letter we
  do not have.
- Where Quran.com puts two classes on one letter and ours is one of them, the
  letter is counted once, as agreeing: its font draws the dagger alef as a
  glyph of its own, and the two classes are on two glyphs.

## Colours

Quran.com's colours have two published sources, which disagree on four
classes. The scheme follows qf-api-docs (above). The Quranic Universal Library
stylesheet (`TarteelAI/quranic-universal-library`,
`app/assets/stylesheets/inertia.css`, lines 263–300 at commit `676dd2b`) gives
other values for `madda_permissible`, `madda_necessary`, `madda_obligatory` and
`qalaqah`. An app that matches quran.com's own pages can override those four
in CSS: `schemeCss()` writes one rule per class.
