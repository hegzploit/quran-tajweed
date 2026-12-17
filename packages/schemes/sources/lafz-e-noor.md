# lafz-e-noor — the source

The colour-coded tajweed Qurʾān of Lafz-e-Noor: the 13-line Indo-Pak script, in
the riwāyah of Ḥafṣ, coloured in seven legend entries.

| | |
|---|---|
| **Copy audited** | archive.org item `tajweed-para`, one PDF per para. Paras 1, 4, 16 and 30 were read |
| **Links** | [archive.org `tajweed-para`](https://archive.org/details/tajweed-para): one PDF per para, `https://archive.org/download/tajweed-para/N.pdf` for N = 1…30 ([para 1](https://archive.org/download/tajweed-para/1.pdf), with the legend) · [the Madrasah.co.uk edition](https://archive.org/details/holy-quran-in-high-quality-colour-coded-tajweed-rules-13-lines) |
| **Files** | `1.pdf` sha256 `dd6ad0e70f13eff21208427a20932582b737d9dd077477f6116929395bd9e2d1`; `4.pdf` sha256 `a0168578b5e68e181fd5d27ba9876790163b3770a5952f953ea5b7bb085aed48`; `16.pdf` sha256 `5da06b277fafefee24191f3b2dee7d0b0ecc27fab8e53b1b756e47b168fba50b`; `30.pdf` sha256 `b088fec850367b92e89156db7bb10a1252bd68cf7c248d745d037eae24d766ae`. Each matches the sha1 archive.org lists for it |
| **Corroboration** | The Madrasah.co.uk 13-line edition (archive.org `holy-quran-in-high-quality-colour-coded-tajweed-rules-13-lines`, sha256 `efd0fe14…`) has the same seven classes in somewhat different ink (its Ikhfa Meem Saakin is a rose `#D46069`, not magenta). Not audited |
| **Pages** | The printed page number is in each header. Para 1 starts at page 1, para 4 at 87, para 16 at 423, para 30 at 821. The legend is on page 2 of `1.pdf` |
| **Read** | 2026-12-16 |

## The legend, as printed

The legend is printed twice: in English on page 2 of `1.pdf`, headed «COLOUR
CODED TAJWEED RULES», and in Urdu on page 3, headed «قواعد تجوید رنگین». Both
give the same seven entries in the same order and colours. The English and Urdu
labels in the scheme are the print's own (`printed: ["en", "ur"]`). The Arabic
labels are ours, because the schema needs one. The colours are the fills of the
legend dots, taken from the English page.

| English legend | Urdu legend | Colour | Scheme class |
| --- | --- | --- | --- |
| IKHFA | اخفاء | `#0099CC` | `ikhfa` |
| GHUNNA | غنہ | `#F78322` | `ghunna` |
| IKHFA MEEM SAAKIN | اخفاء میم ساکن | `#FF0099` | `ikhfa-meem-saakin` |
| IDGHAAM | ادغام | `#007E39` | `idghaam` |
| QALQALA | قلقلہ | `#EF171F` | `qalqala` |
| QALB | اقلاب | `#333399` | `qalb` |
| IDGHAAM MEEM SAAKIN | ادغام میم ساکن | `#99CC33` | `idghaam-meem-saakin` |

The print colours no madd, no rāʾ, no silent letters and no idghām without
ghunnah (وَلَٰكِن لَّا, عَن رَّبِّهِمۡ stay black). Every other hukum is in
`uncoloured`.

## How the print colours, and how the scheme follows

Read off the pages listed in `audit/lafz-e-noor.json`, at 300 dpi and at 600 dpi
where a colour was in doubt.

- **Qalqala**: the qalqalah letter alone (أَبۡصَٰرِهِمۡ). This includes the letter at the
  end of an āyah (بِعَادٍ، ٱلۡعِمَادِ), so `qalqalah-kubra` and
  `qalqalah-mutatarrifa` are in the class.
- **Ikhfa, Idghaam, Qalb**: the noon or tanween, the letter after it, and the
  letter before the noon. So أَنذَ is blue from the hamzah to the dhāl, and مَن يَّ
  is green from the mīm. A tanween starts from its own letter (عُمۡيٞ فَ). This is
  `span-from-previous`. Idghaam also covers nūn into nūn (مِن نِّسَآئِكُمۡ), which
  the corpus files under `mutamathilain-idgham-kamil` rules `.25`–`.28`.
- **Ghunna**: نّ or مّ and the letter before it (إِنَّ، صُمُّۢ، لَمَّا). This is
  `focus-from-previous`.
- **The meem saakin classes**: only the mīm and the letter after it. In
  أَطۡعَمَهُم مِّن the hāʾ stays black. This is `span`.
- **The letter before is the one heard**, not the one written:
  - A hamzat al-waṣl, and the lām of ٱل after it, is passed over. So in
    وَمِنَ ٱلنَّاسِ the orange starts on نَ, and in ٱلۡكَوَاكِبُ ٱنتَثَرَتۡ the blue starts on بُ.
    The bare lām is passed over too where the alef of ٱل has dropped after
    the lām of jarr: لِلنَّاسِ (2:124) is orange from the first lām.
  - A madd letter is passed over too. So ٱلطَّآمَّةُ is orange from the ṭāʾ, and
    وَنَهَى ٱلنَّفۡسَ from the hāʾ.
  - A madd letter at the end of a word that is dropped before ٱ (the ى of
    عَلَى ٱلنَّاسِ, the ي of فِي ٱلنَّارِ, the alef of إِذَا ٱنشَقَّتۡ) is coloured with
    the run that passes over it. All 178 such places in the muṣḥaf were found
    in the scans of all 30 paras: 177 are coloured, and one is black (83:2, see
    below). The scheme colours all 178.
  - At the start of an āyah the hamzat al-waṣl is heard, so ٱلنَّارِ (85:5) is
    orange from the ٱ.
- **Order where two rulings meet**:
  - A class's own letters come before the letter a from-previous target adds.
    In لَنَسۡفَعَۢا بِٱلنَّاصِيَةِ the bāʾ is indigo (qalb) and the orange starts at ٱلنَّ.
    In قَلِيلٗا ثُمَّ the thāʾ is blue.
  - Among own letters: Ghunna ranks above Qalb (صُمُّۢ بُكۡمٌ: مّ orange, ب
    indigo). Idghaam ranks above Ikhfa (أَرۡبَعَةٗ مِّنكُمۡ: the mīm green, the nūn and
    kāf blue).

## Known divergences

| Print | Scheme | Where | Why |
| --- | --- | --- | --- |
| a ruling across an āyah end coloured (حَيّٗا ۝ ذَٰلِكَ blue, تَضۡلِيلٖ ۝ وَأَرۡسَلَ green) | not coloured | at most āyah ends that are followed by an ikhfāʾ, idghām or iqlāb letter | the print reads on across āyāt; the corpus works one āyah at a time |
| at a pause mark, the letter red and the next letter green (وَبَرۡقٞ ۚ يَ 2:19, قُعُودٞ ۚ وَهُمۡ 85:6) | the idghām only | where a qalqalah tanween meets an idghām letter at a pause mark | the print shows the reading with a stop and the reading on; the corpus reads on |
| a mīm shared by idghām and ikhfāʾ blue, with only its shadda green (بِعَذَابٖ مِّن قَبۡلِهِۦ 20:134, حِجَارَةٖ مِّن سِجِّيلٖ 105:4) | the mīm green | the print is not consistent: 4:15 draws the mīm green | text cannot colour a shadda apart from its letter; the scheme follows 4:15 |
| an ikhfāʾ of the mīm left black (81:22, 88:22, 96:14, 105:4) | pink | 4 of the 10 checked | the print colours the same ruling at 2:8, 2:126, 20:133, 20:134, 83:17 and 84:24 |
| the ي of فِي blue, with the ikhfāʾ of نَظۡرَةٗ فِ (37:88) | orange with ٱلنُّ | the one place where a dropped madd letter follows the letter an ikhfāʾ ends on | the scheme gives the dropped letter to the run that passes over it |
| the ى of عَلَى ٱلنَّاسِ black (83:2) | orange with ٱلنَّ | 1 of the 178 places where a madd letter is dropped before ٱ | the print colours the other 177, among them عَلَى ٱلنَّاسِ at 2:143, 10:60, 27:73 and 40:61 |

## Not yet checked

The sample is 21 pages from 4 of the 30 paras, and one ruling (the dropped
madd letter) checked at all its places in all 30 paras (see the audit). Not
yet compared:
- the disjoined letters;
- the saktāt;
- the idghām of nūn in يسٓ وَٱلۡقُرۡءَانِ and نٓ وَٱلۡقَلَمِ;
- iqlāb inside a word other than لَيُنۢبَذَنَّ;
- the other rulings in the paras between 4 and 16, and between 16 and 30.
