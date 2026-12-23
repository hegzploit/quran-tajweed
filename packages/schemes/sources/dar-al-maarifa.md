# dar-al-maarifa — the source

The colour-coded tajweed muṣḥaf of Dār al-Maʿrifa, Damascus: the Madinah
604-page layout, in the riwāyah of Ḥafṣ, coloured in eight legend entries.

| | |
|---|---|
| **Copy audited** | Quranpedia, book 2134 — Damascus, 4th printing, 1420هـ. File `mtjwdc.pdf`, sha256 `c23b7831a31cc9eda424b05b9322b5863f99f87e9b98cfc520cdc5526fac9f0f`, 685 PDF pages |
| **Links** | [Quranpedia, book 2134](https://quranpedia.net/book/2134) · [the same scan on archive.org](https://archive.org/download/Quran_mtjwdc/mtjwdc.pdf) · [and on e-quran.com](https://e-quran.com/masahef/pdf/tajweed-mulawan.pdf) · [book 27116, the 2003 printing](https://quranpedia.net/book/27116) · [`Quran26`, where the colours were taken](https://archive.org/details/Quran26) |
| **Same scan, elsewhere** | archive.org (sha256 `5521fe9d…`) and e-quran.com (sha256 `af68e20c…`): the same pages, the same colours |
| **Later printing** | Quranpedia, book 27116 — 2003. The same legend in brighter ink; colours below |
| **Colours taken from** | archive.org `Quran26` (مصحف التجويد والتحفيظ، ملون), a later edition of the same muṣḥaf with كلمات القرآن in the margin, scanned on white paper with full ink. Single pages read from `Quran26_jp2.zip`: n147 (jp2 sha256 `ffb27741…`) and n141 (`5a434d8c…`). The same print is `m_0_713`; `Quran25` (with تفسير الجلالين) has the same legend, smaller |
| **Pages** | Printed page = PDF page − 9. The legend is on PDF page 5, and repeated at the foot of every page |
| **Read** | 2026-12-16 |

**Another edition.** `Quran26` is not only a cleaner copy: its legend reads «تفخيم» where this one
reads «تفخيم الراء», and it colours every heavy letter (خ ص ض غ ط ق ظ) as well as the rāʾ. It has
its own scheme, [`dar-al-maarifa-tahfeez`](dar-al-maarifa-tahfeez.md). This scheme keeps the rāʾ alone,
as book 2134 prints it: the ق of قُلۡنَا (2:58, page 9) is black there.

## The legend, as printed

The header of the legend page reads «بثلاثة ألوان رئيسية (أحمر بتدرّجاته، أخضر،
أزرق) (بينما اللون الرمادي لا يُلْفَظ) تطبق ٢٨ حكماً». The labels in the scheme
are the legend's own, as printed; the English labels are ours.

| Legend | Shown (the scheme) | Quran26 | Book 27116 | Book 2134 | Scheme classes |
| --- | --- | --- | --- | --- | --- |
| مدّ ٦ حركات لزوماً | `#9A1040` | `#C73754` | `#C84E4E` | `#985652` | `madd-lazim` |
| مدّواجب ٤ أو ٥ حركات | `#FF1F3A` | `#FE3242` | `#FC5258` | `#ED6259` | `madd-wajib` |
| مدّ ٢ أو ٤ أو ٦ جوازاً | `#FF7A1A` | `#FB6C4D` | `#FD8426` | `#E2824C` | `madd-jaiz` |
| مدّ حركتان | `#E8B830` | `#FCA045` | `#DF992C` | `#A7824D` | `madd-2`, `madd-2-waw`, `madd-2-ya` |
| إخفاء، ومواقع الغُنَّة (حركتان) | `#5E996E` | `#5E996E` | `#008A52` | `#5D8867` | `ghunnah`, `ghunnah-idgham`, `ghunnah-tanween`, `ghunnah-iqlab`, `ghunnah-iqlab-tanween` |
| ادغام ، ومالا يُلفَظ | `#A5A3A4` | `#A5A3A4` | `#B5B7B6` | `#807B68` | `silent-al`, `silent`, `silent-ya`, `iqlab`, `idgham`, `idgham-tanween`, `idgham-mutajanisain`, `idgham-mutaqaribain` |
| تفخيم الراء | `#264F86` | `#49759C` | `#006FA3` | `#4E5F67` | `raa-tafkheem` |
| قلقلة | `#12A8F0` | `#069BE4` | `#0098E7` | `#558DB6` | `qalqalah` |

Colours are the median of the centre of each legend dot. Book 2134, the copy
audited, has aged towards brown and lost its contrast: its paper reads
(250, 244, 215) and its blackest ink only (80, 75, 60), so every colour sampled
from it is washed out. The scheme takes the colours of `Quran26`, whose paper is
white (255, 255, 255): pages n147 and n141 give the same dots within a few
levels, and on n147 the coloured letters of the madd classes match their dots
(the ink of the six-count madd reads `#CB3145` against the dot's `#C73754`).
The dots are shaded like spheres, so the centre is the darkest, fullest part.

The scheme shows the sampled colours spread apart, not as sampled. The legend
grades one red through four madd classes, and the two blues sit close; as
sampled, the six-count and the obligatory madd differ by ΔE₀₀ 13.7, the
obligatory and the permissible by 10.5, and the rāʾ and the qalqalah by 15.1,
too close to tell apart on a screen at reading size. Each shown colour keeps
the print's hue and its place in the order, darkest to lightest: the six-count
madd is the deep crimson the print uses, the obligatory madd its full red, the
permissible madd the orange of book 27116, the two-count madd its ochre; the
heavy rāʾ the dark blue and the qalqalah the light. No two classes of the
scheme are now closer than ΔE₀₀ 22. Green and grey are as sampled.

Several classes share one legend entry. They are split because they colour
different letters of a ruling, or must rank differently; `schemeLegend()` joins
them again, so the legend shows eight entries, as the print does.

## How the print colours, and how the scheme follows

Read off the pages listed in `audit/dar-al-maarifa.json`, at 150 dpi and at
400–600 dpi where a colour was in doubt.

- **Red, the obligatory madd** (المتصل، المنفصل، الصلة الكبرى): the madd letter
  alone — in بِمَآ the alef is red and the mīm black.
- **Orange**: المد العارض للسكون, on the madd letter at the end of the āyah.
- **Ochre, the two-count madd**: only where the madd is written small — the
  dagger alef (ذَٰلِكَ، غُلَٰمٍ), the small wāw and yāʾ of the ṣilah (لَهُۥ، بِهِۦ).
  A full madd letter (قَالَ، فِي) is not coloured, and neither is the dagger alef
  written on a ى that ends its word (عَلَىٰ، نَادَىٰ، يَحۡيَىٰ، أَدۡنَىٰ): those stay
  black. The scheme uses `letters` and `exceptLetters: ["ى"]` for this. Inside a
  word the ى is grey and its dagger alef ochre (فَسَوَّىٰهُنَّ، مَوۡلَىٰنَا): classes
  `silent-ya` and `madd-2-ya`, with `exceptWordEnd`.
- **Green, ghunnah**: the noon of ikhfāʾ, the small mīm of iqlāb (not the nūn
  before it, which is grey; on a tanwīn only the small mīm, the vowel staying
  black: رَسُولُۢ، غُلۡفُۢۚ), the mīm of
  ikhfāʾ shafawī, نّ and مّ, and the letter an idghām with ghunnah merges into
  (the yāʾ of مَن يَقُولُ, the second mīm of idghām shafawī).
- **Grey, not pronounced**: the noon of an idghām (مَن يَقُولُ، مِّن رَّبِّهِمۡ) and of
  iqlāb (مِنۢ بَعۡدِ); the lām of ٱل before a shamsī letter (ٱلصَّمَدُ، وَٱلنَّاسِ, and
  the lām of لِلذَّكَرِ, which lost its ٱ in the writing), while the ٱ that begins
  the word stays black; a hamzat al-waṣl joined to a letter before it in the word
  (بِٱلۡغَيۡبِ، وَٱلَّذِينَ، فَٱقۡتُلُواْ); the letters marked ۟ (قَالُواْ، أُوْلَٰٓئِكَ); the wāw of
  ٱلصَّلَوٰةَ، ٱلزَّكَوٰةَ، ٱلۡحَيَوٰةَ, whose dagger alef is ochre (`madd-2-waw`); the yāʾ
  of a ىٰ inside a word; the dāl merged into a tāʾ (عَٰهَدتُّم، وَجَدتُّمُوهُمۡ, class
  `idgham-mutajanisain`); the lām of قُل رَّبِّ and the qāf of نَخۡلُقكُّم (pages 284
  and 581, class `idgham-mutaqaribain`).
- **Not grey, though one might expect it**: a hamzat al-waṣl that begins its
  word (ذَٰلِكَ ٱلۡكِتَٰبُ); lafẓ al-jalālah; ٱلَّذِينَ; the first letter of an idghām
  mutamāthilayn (بَل لَّعَنَهُمُ، ٱضۡرِب بِّعَصَاكَ). The scheme leaves them
  uncoloured. Splitting `suqut-hamzat-al-wasl` into `.1` (inside the word) and
  `.2` (at its start) was done for this print.
- **Blue-grey**: a rāʾ with tafkhīm. **Light blue**: a qalqalah letter.

### Marks coloured apart from their letter

The print colours a **mark** apart from its letter: the ochre dagger alef of
ذَٰلِكَ on a black dhāl, the green tanween of كَاتِبٗا on a black bāʾ, the grey
tanween of هُدٗى مِّن. Classes with `marks: true` do the same: where the
ruling's focus starts on a mark, the span starts there and the letter keeps the
page's ink.

- `madd-2`, `madd-wajib`, `madd-lazim` and `madd-jaiz` colour the small alef,
  wāw or yāʾ and its maddah (أُوْلَٰٓئِكَ: the ٰٓ alone is red);
- `ghunnah-tanween` colours the tanween of ikhfāʾ or iqlāb green;
- `idgham-tanween` colours the tanween of idghām grey. The print draws that
  tanween as two strokes, one grey and one black; the text has one character
  for both, so the whole tanween is grey.

`toHtml` keeps such a span as it is, but a browser may still draw the mark in
its letter's colour: Chrome does, with the UthmanicHafs font, because it shapes
the letter and its marks as one cluster. A renderer that colours glyphs, such as
quran-engine with its letter layer, draws the mark alone (checked on page 2).

## Known divergences

Each is a gap in the corpus, not in the mapping, and is counted over the whole
text.

| Print | Scheme | Places | Why |
| --- | --- | --- | --- |
| rāʾ with tanween blue (كَثِيرٗا، غَفُورٞ) | not coloured | 984 with fatḥatān or ḍammatān (227 more with kasratān, which this print would not colour) | `raa-tafkheem.1` lists رَ رُ رَّ رُّ and no tanween; no rāʾ ruling reaches a rāʾ with tanween at all |
| rāʾ sākinah after hamzat al-waṣl blue (وَٱرۡحَمۡنَآ) | not coloured | — | `raa-tafkheem.4` is disabled |
| rāʾ at the end of an āyah after a yāʾ sākinah black (ٱلۡمَصِيرُ) | blue | — | the print reads the stop (tarqīq for waqf); the corpus reads the rāʾ with its vowel |
| the small yāʾ of يَسۡتَحۡيِۦٓ red | not coloured | 3 (2:26, 4:135, 18:16) | no madd ruling on a small wāw or yāʾ with maddah that is not a ṣilah |
| a madd at the end of an āyah red when the next āyah begins with a hamzah (زَكَرِيَّآ ۝ إِذۡ) | not coloured | — | the corpus does not read across āyāt |

A rāʾ sākinah after a ḍammah (تُرۡجَعُونَ، قُرۡءَانًا) was a divergence until the CASE
compiler was fixed to read `ــُــ` as one letter (`docs/divergences.md`).

## Not yet checked

The sample is nine pages in nine sūrahs (see the audit). Not yet compared:
the seven alefs, the saktāt, the madd of ءَآلۡـَٰٔنَ, the rāʾ of فِرۡقٖ and مِصۡرَ, and
madd al-līn at a stop, which the print may colour orange and the scheme does not.
