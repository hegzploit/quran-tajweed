# tajweed-quran-16-line — the source

A 16-line colour-coded tajweed Qurʾān in the Indo-Pak script, in the riwāyah of
Ḥafṣ, coloured in four legend entries: Tafkheem, Ghunna, Qalqala and Ikhfa. It is
a different print, with a different legend, from the 13-line Lafz-e-Noor edition
behind `lafz-e-noor`.

| | |
|---|---|
| **Copy audited** | archive.org item `16_line_tajweed_quran`, file `16 line tajweed quran.pdf`, 555 pages. The scan names no publisher or year, and archive.org gives none |
| **Links** | [archive.org `16_line_tajweed_quran`](https://archive.org/details/16_line_tajweed_quran) ([the PDF](https://archive.org/download/16_line_tajweed_quran/16%20line%20tajweed%20quran.pdf)) · [`tajweed-quran-colored-lq`, the print that contradicts it](https://archive.org/details/tajweed-quran-colored-lq) |
| **File** | sha256 `6cfc59fb0ca745a66babaed4461b0eefd4072e9700521d51d76d5f95562f4a1e`. Its sha1 `b509f0ce…` matches the one archive.org lists |
| **Pages** | The printed page number is in each header and equals the PDF page number. The legend is on page 552 |
| **Resolution** | Each page is a JPEG 720 pixels wide, so a colour that stays in doubt at that size is not recorded |
| **Read** | 2026-12-16 |

## The legend, as printed

The legend is headed «رنگوں کے استعمال کی تفصیل» (Urdu). Each entry is labelled in
Arabic and in English. The labels in the scheme are the print's own. The colours
are the fills of the legend discs, taken from the legend page. The ink of the text
is a little darker and less saturated than the discs, because of the scan.

| Legend | Colour | Scheme class |
| --- | --- | --- |
| تَفۡخِيم Tafkheem | `#0B8A43` | `tafkheem-alef`, `tafkheem` |
| غُنَّة Ghunna | `#ED131C` | `ghunna`, `ghunna-idgham` |
| قَلۡقَلَة Qalqala | `#0378C3` | `qalqala` |
| إِخۡفَاء Ikhfa | `#A52C89` | `ikhfa` |

Two legend entries are split into two classes each, because the print colours
different letters for each part:
- Tafkheem: one class for the letter and the alef after it, and one for the letter alone.
- Ghunna: one class for the mushaddad letter, and one for the idghām.

Each pair has the same label and colour, so they show as one entry in the legend.

The print colours no madd, no silent letters, no rāʾ with tarqīq and no idghām
without ghunnah (مِن رَّبِّهِمۡ, إِن لَّبِثۡتُمۡ stay black, apart from the joined letters noted
below). Every other hukum is in `uncoloured`.

## How the print colours, and how the scheme follows

Read off the pages listed in `audit/tajweed-quran-16-line.json`, at 300 dpi and at 600 dpi
where a colour was in doubt.

- **Tafkheem**: the letter of istiʿlāʾ, and the rāʾ with tafkhīm, alone (قُلُوبِهِمۡ,
  غِشَٰوَةٞ, كَفَرُواْ, يَرۡحَمۡكُمۡ). Where an istiʿlāʾ letter with a fatḥah is followed by an
  alef, the alef is green with it (قَالُوٓاْ, يُخَٰدِعُونَ, مِثۡقَالَ). The corpus has that as
  Ibn al-Jazarī's first rank, `tafkheem-rank-1-jazari`, whose span is the letter and
  its alef. So that rank is the class `tafkheem-alef` (target `span`). The rest of
  the letters come from Ibn al-Ṭaḥḥān's ranks, Ibn al-Jazarī's fourth (the sākin
  letter, يَخۡدَعُونَ) and `raa-tafkheem`, all `focus`.
- **Qalqala**: the qalqalah letter alone, at the end of an āyah too (لَكَنُودٞ).
  - A sākin qāf or ṭāʾ is drawn green with a blue sukūn (أَقۡرَبُ, فَوَسَطۡنَ). Text
    cannot colour a mark apart from its letter, so the scheme puts Tafkheem before
    Qalqala, and the letter is green. A sākin bāʾ, jīm or dāl is blue.
  - The letter before the qalqalah stays its own colour (لَقَدۡ: qāf green, dāl blue).
- **Ghunna, on a mushaddad nūn or mīm**: the letter and the one heard before it (إِنَّ,
  ءَامَنَّا, جَهَنَّمَ). This is `focus-from-previous`. As in `lafz-e-noor`:
  - The letter before is the one heard, not the one written: وَمِنَ ٱلنَّاسِ is red
    from نَ, and بِٱلنَّاسِ from the bāʾ.
  - In لِّلنَّاسِ, where the alef of ٱل has dropped after the lām of jarr, both
    lāms are red. The bare lām is silent, so the letter heard is لِّ.
- **Ghunna, on an idghām with ghunnah**: the nūn, tanwīn or mīm, the letter
  before it, and the letter it merges into (مَن يَقُولُ, غِشَٰوَةٞ وَلَهُمۡ, وُجُوهُهُم
  مُّسۡوَدَّةٌ). This is `span-from-previous`. The mīm into a mīm is in the class, as
  in the print; so are nūn into nūn, under `mutamathilain-idgham-kamil` `.25`–`.28`.
- **Ikhfa**: the ikhfāʾ of the nūn and tanwīn, the ikhfāʾ of the mīm, and the
  iqlāb. Each takes the nūn, tanwīn or mīm, the letter before it and the letter
  after (أَنفُسَهُمۡ, يَوۡمَئِذٖ تُحَدِّثُ, هُم بِمُؤۡمِنِينَ, مَطۡوِيَّٰتُۢ بِيَمِينِهِۦ). This is
  `span-from-previous`.
- **Order where two rulings meet**:
  - Tafkheem comes first. In مِن قَبۡلِكَ the qāf is green inside the ikhfāʾ. In
    بَعۡضَ ٱلنَّبِيِّـۧنَ the ḍād is green and the red starts on ٱلنَّ.
  - Then Qalqala, Ghunna on the mushaddad letter, the idghām, and Ikhfa.
  - A class's own letters come before a letter that a from-previous target
    adds. In قِيَامٞ يَنظُرُونَ the yāʾ is red for the idghām, and the ikhfāʾ is pink
    from the nūn.

## Known divergences

| Print | Scheme | Where | Why |
| --- | --- | --- | --- |
| a rāʾ or istiʿlāʾ letter with tanwīn before a ghunnah, idghām or ikhfāʾ: the scheme gives the letter the tafkhīm colour and the tanwīn the colour of the ruling after it | — | 1,271 words | this print colours the heavy letter green as the scheme now does; where it leaves such a letter black, it is not consistent (row below) |
| a rāʾ with tanwīn black (زَبُورٗا 17:55, مَحۡذُورٗا 17:57) | green | the print is not consistent: مَسۡطُورٗا 17:58 and كَبِيرٗا 17:60 are green | `raa-tafkheem.6`–`.8` rule a rāʾ with fatḥatān, and one with ḍammatān inside the āyah or after a fatḥah, ḍammah, alef or wāw at its end, heavy |
| the rāʾ in ٱلۡقُرۡءَانِ green | the qāf only | 17:60 | `raa-tafkheem.2` does not reach a sākin rāʾ after a tafkhīm letter |
| lafẓ al-jalālah at the start of an āyah black (ٱللَّهُ خَٰلِقُ 39:62) | its lāms green | the print is not consistent: it colours the same place at 2:15, 2:255 and 2:257 | the heavy lām is green on both lāms everywhere else read: 20 places on pages 4, 39, 80 and 420, and black after a kasrah at 8 |
| the green of a rāʾ run on over the alef after it (كَٱلۡفَرَاشِ 101:4) | the rāʾ only | — | the corpus rāʾ rule ends at the rāʾ |
| a colour run over a letter joined to the coloured one: بِمَن فِي 17:55, رَبَّهُم بِهِمۡ 100:11, بِهِم مَّرَضٞ 2:10, مِّن رَّبِّهِمۡ 2:5 | the ruling's own letters | the print is not consistent: بَيۡنَهُم بِٱلۡحَقِّ 39:69 and هُم بِمُؤۡمِنِينَ 2:8 are not run on | a colour for the joined letter, not for a ruling |
| ظُنُّ in وَتَظُنُّونَ green | ظُ green, نُّ red | 17:52 | every other mushaddad nūn on these pages is red |
| a mīm with ghunnah that the ikhfāʾ after it also takes: pink with a red shadda (مِّن دُونِهِۦ 17:56) | red | — | text cannot colour a shadda apart from its letter |
| a ruling across an āyah end coloured (ضَبۡحٗا ۝ فَٱلۡمُورِيَٰتِ 100:1–4) | not coloured | — | the print reads on across āyāt; the corpus works one āyah at a time |
| at the print's waqf muṭlaq (ط) the tanwīn black (شَدِيدٗا كَانَ 17:58) | the ikhfāʾ | — | the print colours the stop; the corpus reads on |

## A print that contradicts this one

archive.org item `tajweed-quran-colored-lq` (`Tajweed Quran-colored-LQ.pdf`, sha256
`3d8a233ea39d2c0d9e821aed38340bb98c943e648cd4c372cdcb485777ae01bf`, 569 pages) is
also a 16-line Indo-Pak print. Its legend (page 565) has four different entries:
Qalb pink, Ikhfa orange, Qalqala blue and Ikhfa Meem Saakin green. Its pages also
use red and green beyond that legend. It is not used here: the same colour names
a different ruling in each print, so one scheme cannot stand for both.

## Not yet checked

The sample is 5 pages from 7 sūrahs (see the audit). Not yet compared:
- the disjoined letters;
- the saktāt;
- the idghām of nūn in يسٓ وَٱلۡقُرۡءَانِ and نٓ وَٱلۡقَلَمِ;
- the lām of the lafẓ al-jalālah beyond the pages read;
- the long stretches between the pages read.
