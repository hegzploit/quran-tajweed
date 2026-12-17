# @quran.ws/tajweed-schemes

The colour legends of tajweed mushafs, as data. Each scheme says which ahkam of
[`@quran.ws/tajweed-rules`](../rules) that mushaf colours, in which colour, on
which letters, and which class wins where two meet on one letter. Each one is
audited against a copy of its source.

```bash
npm install @quran.ws/tajweed-schemes
```

```ts
import { toHtml } from '@quran.ws/tajweed'
import qurancom from '@quran.ws/tajweed-schemes/qurancom'

toHtml(text, spans, corpus, { scheme: qurancom })
```

| Scheme | Source | Audited |
| --- | --- | --- |
| `dar-al-maarifa` | The colour-coded tajweed muṣḥaf of Dār al-Maʿrifa, Damascus — its eight-entry legend, colours sampled from the print | 9 pages in 9 sūrahs, every class, word by word against the scan: [`audit/dar-al-maarifa.json`](audit/dar-al-maarifa.json) |
| `dar-al-maarifa-tahfeez` | Its later edition, مصحف التجويد والتحفيظ: the same legend, but «تفخيم» colours every heavy letter, not only the rāʾ | the tafkhīm class letter by letter on pages 9, 305 and 604; the rest shared with `dar-al-maarifa`: [`audit/dar-al-maarifa-tahfeez.json`](audit/dar-al-maarifa-tahfeez.json) |
| `lafz-e-noor` | The 13-line colour-coded tajweed Qurʾān of Lafz-e-Noor, Indo-Pak script — its seven-entry legend, colours taken from the legend page | 21 pages in 4 paras, every class in at least six sūrahs, word by word against the scan, and the dropped madd letter at all 178 places in all 30 paras: [`audit/lafz-e-noor.json`](audit/lafz-e-noor.json) |
| `tajweed-quran-16-line` | A 16-line colour-coded tajweed Qurʾān in the Indo-Pak script (archive.org `16_line_tajweed_quran`, no publisher named): its four-entry legend, colours taken from the legend page | 5 pages in 7 sūrahs, every class, word by word against the scan: [`audit/tajweed-quran-16-line.json`](audit/tajweed-quran-16-line.json) |
| `qurancom` | Quran.com's `text_uthmani_tajweed` markup and Quran Foundation's documented colours | every āyah, letter by letter: [`audit/qurancom.json`](audit/qurancom.json) |

Each scheme's `sources/<id>.md` records the copy it was taken from and every
place where it and the corpus differ, with the reason.

## The copies

Each scheme was read against a public copy of its mushaf. The scans are not in
this repository: they belong to their publishers. These are the links, and each
source note gives the sha256 of the file that was read, so a later download can
be checked against it.

| Scheme | Copy | Notes |
| --- | --- | --- |
| `dar-al-maarifa` | [Quranpedia, book 2134](https://quranpedia.net/book/2134) (PDF, 685 pages); the same scan on [archive.org](https://archive.org/download/Quran_mtjwdc/mtjwdc.pdf) and [e-quran.com](https://e-quran.com/masahef/pdf/tajweed-mulawan.pdf) | [`sources/dar-al-maarifa.md`](sources/dar-al-maarifa.md) |
| `dar-al-maarifa-tahfeez` | [archive.org `Quran26`](https://archive.org/details/Quran26) (page images in [`Quran26_jp2.zip`](https://archive.org/download/Quran26/Quran26_jp2.zip)) | [`sources/dar-al-maarifa-tahfeez.md`](sources/dar-al-maarifa-tahfeez.md) |
| `lafz-e-noor` | [archive.org `tajweed-para`](https://archive.org/details/tajweed-para), one PDF per para: `https://archive.org/download/tajweed-para/N.pdf`, N = 1…30 | [`sources/lafz-e-noor.md`](sources/lafz-e-noor.md) |
| `tajweed-quran-16-line` | [archive.org `16_line_tajweed_quran`](https://archive.org/details/16_line_tajweed_quran) ([PDF](https://archive.org/download/16_line_tajweed_quran/16%20line%20tajweed%20quran.pdf), 555 pages) | [`sources/tajweed-quran-16-line.md`](sources/tajweed-quran-16-line.md) |
| `qurancom` | [Quran.com API](https://api.quran.com/api/v4/quran/verses/uthmani_tajweed?chapter_number=1), `text_uthmani_tajweed`; colours from [`quran/qf-api-docs`](https://github.com/quran/qf-api-docs) | [`sources/qurancom.md`](sources/qurancom.md) |

## Labels

A class label is the legend's own text in the languages listed in the scheme's
`printed` field: Arabic for the Dār al-Maʿrifa prints, English and Urdu for
Lafz-e-Noor, Arabic and English for the 16-line print. Quran.com has no printed
legend, so `printed` is empty and every label is ours. A label in a language not
listed is ours too, and says nothing about the print.

`name` is the print's full title. `shortName` is what an app shows on a button
or in a list, in Arabic and English: the publisher or the print's own name,
never a script or a layout many prints share.

| Scheme | `shortName.ar` | `shortName.en` |
| --- | --- | --- |
| `dar-al-maarifa` | دار المعرفة | Dar al-Maʿrifa |
| `dar-al-maarifa-tahfeez` | دار المعرفة: التجويد والتحفيظ | Dar al-Maʿrifa: Tajweed and Memorisation |
| `lafz-e-noor` | لفظ نور، ١٣ سطرًا | Lafz-e-Noor, 13 lines |
| `tajweed-quran-16-line` | مصحف التجويد، ١٦ سطرًا | 16 Line Tajweed Quran |
| `qurancom` | Quran.com | Quran.com |

The ids `indo-pak` and `indo-pak-16-line` of 0.2 are `lafz-e-noor` and
`tajweed-quran-16-line` from 0.3: «Indo-Pak» names a script, not a print.

## Draws: the colours by word

Each release also carries `draws/<id>.qtd`, one file a scheme: for every word
of the Qurʾān, which of its letters the scheme colours, and with which class.
It holds no Qurʾānic text. The words and letters are those of the KFGQPC text
(`editions/hafs-quran-text.json`), the text that
[quran-engine](https://github.com/quran-ws/quran-engine) draws, so the engine
colours a page from the file with no analysis of its own. A file is 140 to
340 KiB; an app ships only the schemes it offers.

```ts
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { decodeDraws } from '@quran.ws/tajweed'

const file = createRequire(import.meta.url).resolve('@quran.ws/tajweed-schemes/draws/dar-al-maarifa')
const draws = decodeDraws(readFileSync(file))
draws.ayah(2, 5)   // [{ word, first, last, classIndex, marksOnly }, …]
```

Unlike text, a draw can colour a mark apart from its letter (`marksOnly`),
as the Dār al-Maʿrifa print colours a dagger alef on a black letter. Waqf
and sajdah signs are never coloured. The layout is in
[`packages/core/src/draws.ts`](../core/src/draws.ts); `tajweed draws` writes
one for a scheme of your own.

How schemes work, why their colours are paper colours, and how to add a
mushaf: [`docs/schemes.md`](../../docs/schemes.md).
