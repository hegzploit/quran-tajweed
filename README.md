<div align="center">

<img src=".github/banner.svg" alt="Quran Tajweed — Annotations, Stable" width="820">

**Tajweed rules applied to their exact places in the Quran, reviewed by specialists and ready for use in applications.**

</div>

Use it for Tajweed colouring, explaining rules while reading, and building recitation and Tajweed-learning tools.

> قواعد التجويد مطبّقة على مواضعها في القرآن، ومراجعة من مختصين لتكون جاهزة للاستخدام في التطبيقات.
>
> استخدمها لتلوين الأحكام، وشرحها أثناء القراءة، وبناء أدوات تعليم التلاوة والتجويد.

| | |
|---|---|
| **Package** | `@quran.ws/tajweed-annotations` · `1.0.0` |
| **Rules** | 201 authored · 185 produce spans |
| **Spans** | 178,616 precomputed |
| **Licence** | CC BY 4.0 (the corpus, annotations and editions) · MIT (the engine and tools) |

```sh
npm i @quran.ws/tajweed @quran.ws/tajweed-rules @quran.ws/tajweed-annotations

# The Python package is not published; take the dataset from a release,
# whose assets are the whole corpus:
gh release download v1.0.0 -R quran-ws/quran-tajweed
```

## Colouring like a printed mushaf

A scheme colours the spans the way one printed tajweed mushaf does: its legend,
its colours, the letters it colours and which ruling wins where two meet.

```ts
import { toHtml } from '@quran.ws/tajweed'
import darAlMaarifa from '@quran.ws/tajweed-schemes/dar-al-maarifa'

toHtml(text, spans, corpus, { scheme: darAlMaarifa })
```

| Scheme | Mushaf | Copy read |
| --- | --- | --- |
| `dar-al-maarifa` | Dār al-Maʿrifa, Damascus, colour-coded (تفخيم الراء) | [Quranpedia, book 2134](https://quranpedia.net/book/2134) |
| `dar-al-maarifa-tahfeez` | Dār al-Maʿrifa, مصحف التجويد والتحفيظ (تفخيم, every heavy letter) | [archive.org `Quran26`](https://archive.org/details/Quran26) |
| `lafz-e-noor` | Lafz-e-Noor, 13 lines, Indo-Pak script | [archive.org `tajweed-para`](https://archive.org/details/tajweed-para) |
| `tajweed-quran-16-line` | 16 lines, Indo-Pak script, four colours | [archive.org `16_line_tajweed_quran`](https://archive.org/details/16_line_tajweed_quran) |
| `qurancom` | Quran.com's tajweed markup | [Quran.com API](https://api.quran.com/api/v4/quran/verses/uthmani_tajweed?chapter_number=1) |

Each one is audited against its copy, and every place where it and the print
differ is listed with the reason: [`packages/schemes`](packages/schemes). How
schemes work and how to add a mushaf: [`docs/schemes.md`](docs/schemes.md).

## What is in here

| | |
|---|---|
| `packages/` | `rules` (the corpus), `annotations` (the precomputed spans), `schemes` (the colour legends of tajweed mushafs), `core`, `react`, `cli` |
| `editions/` | the exact texts the spans are measured against |
| `python/` | the reference implementation of the matcher |
| `playground/` | the local harness; the published one is on the site |
| `conformance/` | the gates that must stay green, including `edition:check` |
| `reports/` | edition comparisons |
| `docs/` | the rule notation, and how to work on this repository |

Issues and pull requests are welcome here. Everything that is not about *changing* this repository is on the site.
