# Divergences from the legacy engine

The TypeScript engine is a port. The conformance suite holds it to producing
the same normalised text and the same rule-to-ayah matches as the PHP engine it
came from. Where it deliberately does something different, that difference is
recorded here.

Nothing on this list changes *which* ayahs a rule matches. Everything on it
changes either how far a span extends, or the corpus itself, and each item was
checked over the whole mushaf before being accepted.

---

## There are two legacy rule tables, and they disagree

Before reading anything below as a divergence, check which legacy rule table it
was measured against. There are two and they are not the same.

- **The authored spreadsheet**, `resources/tajweed_rules.xlsx` in qaws-net/tajweed.
  What a rule was *meant* to say.
- **The legacy database**, which is what the PHP engine actually *ran* with.

They agree on 164 of 172 rules. On eight they do not, because those eight were
hand-edited in the database and the workbook was never updated to match:

| Rule | Spreadsheet | Database (and this corpus) | Edited |
|---|---|---|---|
| `seven-alefs.1` | `لكنا` | `لَّٰكِنَّا۠` | 2026-02-24 |
| `seven-alefs.2` | `قواريرا` | `قَوَارِيرَا۠` | 2026-02-24 |
| `seven-alefs.3` | `الظنونا` | `ٱلظُّنُونَا۠` | 2026-02-24 |
| `seven-alefs.4` | `الرسولا` | `ٱلرَّسُولَا۠` | 2026-02-24 |
| `seven-alefs.5` | `السبيلا` | `ٱلسَّبِيلَا۠` | 2026-02-24 |
| `seven-alefs.6` | `أنا + [...]` | `أَنَا۠` | 2026-02-24 |
| `seven-alefs-khulf.1` | `سلاسلا` | `سَلَاسِلَاْ` | 2026-02-24 |
| `raa-either-permissible.2` | `[ــــِـــ] + [خْ صْ ...] + رْ` | `فِرْقٍ` | 2026-02-25 |

**This corpus carries the database value for all eight.** They are *inherited*,
not authored here — which matters, because measured against the spreadsheet they
look like eight corrections this port invented, and measured against the database
they are eight rules we transcribed faithfully. The second reading is the correct
one. The spreadsheet's unvocalised forms could never have matched vocalised
Uthmānī text at all; someone noticed that in February 2026 and fixed it in the
only place the running application read from.

VERIFIED: `node scripts/differential-legacy.mjs` reports **147 of 154** comparable
rules in exact ayah-level agreement against `--rules deployed`, and 139 against
`--rules spreadsheet`. The eight above are the entire difference between those two
numbers. Quote the first when the question is whether the port is faithful.

`raa-either-permissible.2` is worth one more line: `فِرْقٍ` is exactly the
exception written in the spreadsheet's own notes column on a *different* row
(`raa-tafkheem.5`: "باستثناء كلمة فرق - الشعراء 63"). The notation cannot subtract
a case from a group, so whoever made that edit expressed the exception as its own
rule instead. `raa-tafkheem.5` remains `disabled` for the reason its
`statusReason` gives.

---

## The legacy engine reported rulings it then failed to highlight

This is the largest behavioural difference between the two engines, and it is not
a disagreement about tajweed. The legacy engine contradicted *itself*.

It decided two different things in two different places. `CacheAyahRules` asked
"does this rule match this ayah" by running the compiled pattern over the
normalised text. `HighlightAyahs` then had to find that match again in the
*original* text in order to know where to colour, and it did so by building a
second, looser pattern from the matched fragment. That second pattern ends with a
negative lookahead when the fragment's last character is a bare wāw or yāʾ —
added to stop false madd highlights, and correct for madd. Applied to every rule,
it also rejects matches that were never in doubt.

VERIFIED on 10:107, rule `idgham-bi-ghunnah-noon.1` (`نْ + [ي ن م و]`), by running
the recovered matcher (`conformance/legacy/`):

```
matches on NORMALIZED text        : 3  →  "نْ ي"  "نْ ي"  "نْ ي"
re-find in ORIGINAL text          : 0 hits
same, without the final wāw/yāʾ lookahead : 3 hits
```

So the legacy application **listed 10:107 under إدغام بغنة in the researcher, and
then rendered the ayah with nothing highlighted**. Nothing errored. The rule was
`stable`, the ayah was in the result set, and the colour simply never appeared.

Affected rules: `idgham-bi-ghunnah-noon.1`, `idgham-naqis-noon.1`,
`izhar-mutlaq.1`, `mutamathilain-izhar.29`, `izhar-shafawi-meem.1`, and
`idgham-bi-ghunnah-tanween.1`–`.3` and `idgham-naqis-tanween.1`–`.3`.
`madd-badal.1` fails the same way for a different reason: normalisation produces
`أَا`, which cannot be found in text that reads `أٓ`.

**This accounts for roughly 21,000 of the spans this engine produces that the
legacy engine did not.** That bulk is the legacy engine's missing highlights
being restored, not this engine over-matching — the two engines agree at ayah
level on every one of those rules. Anyone comparing span counts between the two
should read that number as a repair.

### The class this belongs to

This is one of four times this repository has been fooled the same way —
**something reporting success while doing nothing, with no error and no way to
tell the result from a real one.** The other three are the eight rules further
down this page that matched nothing because normalisation had removed the mark
they look for, the workbook two sections above that the application had stopped
reading from, and a working tree two agents measured while each was editing it.

All four are written up together, with what fixed each, in
[docs/silent-success.md](./silent-success.md). The short version: "no error" and
"no output" are indistinguishable unless something asserts the output is
non-empty, and the port removed *this* instance structurally — deriving extents
from an offset map means there is no second search to disagree with the first.

---

## Span extents come from an offset map, not from a second search

**Legacy:** match against the normalised text, then build a second, looser
pattern from the matched fragment and search the *original* text for it, to
find out where to highlight.

**Port:** while normalising, the engine records for each character it produces
which position in the original text it came from. A match's extent is read
straight off that map.

**Why:** searching again is ambiguous. The same normalised fragment often
appears more than once in an ayah — normalisation removes exactly the marks
that told the occurrences apart — so the second search finds all of them and
cannot tell which one actually matched. The legacy code worked around this with
a duplicate-suppression list keyed on the matched text, which also suppressed
genuine repeats. It also had to walk forward from each match to pick up
trailing diacritics, because a span that ends between a letter and its haraka
splits a rendered glyph in half.

The offset map removes all three problems: the extent is exact, repeated
occurrences stay separate, and marks that normalisation dropped inside the
match sit between mapped positions, so they are inside the span already.

---

## Trailing waqf marks attach the same way to every alternative

**Legacy:** a single-group rule compiled to `group(?:waqf)*` with the group
unbracketed. Because alternation binds loosest, `ا|ب(?:waqf)*` means "an alef,
or (a baa followed by waqf marks)" — so whether a trailing waqf mark ended up
inside the match depended on which alternative matched.

**Port:** the group is bracketed, so the waqf suffix applies to every
alternative equally.

**Why:** the legacy behaviour was an operator-precedence slip, not a decision,
and it made one rule's spans inconsistent with each other. Multi-group rules
were already bracketed in the legacy engine; this makes the two paths agree.

---

## `across-words` scope puts the word break before the last group

**Legacy:** the separator between every pair of groups compiled to
`(?:\s+|waqf|marks)+`: at least one separator, and a diacritic counted as one.
So the groups were not obliged to be in different words, and المد المنفصل,
whose vowelled letter and madd letter touch inside one word, matched only where
some mark happened to sit between them: 292 times in the whole muṣḥaf.

**Now:** in an `across-words` rule the groups before the last are one word, with
only marks between them, and a space must come before the last group. That is
the shape of all 22 rules with this scope: idgham of a noon or tanween into the
next word, and المد المنفصل. The idgham rules match exactly as before. المد
المنفصل goes from 292 to 2,308, and every place quran-ws/quran-text writes the
maddah of a madd letter before a word that opens with a hamza (1,787) is now
matched; nothing any rule matched before is lost. Its four rules also gained
إ in their hamza group (see their `corrections`), and an across-words match
whose madd letter is marked as not read when the reading continues (أَنَا۠،
نَبۡلُوَاْ) is dropped.

---

## A normalisation bug was fixed in both engines

`أ` followed by a maddah is آ — a hamza followed by a long *a*, which is مد
بدل. Only `ا` followed by a maddah was being resolved. On the hamza-carrying
form, the maddah was stripped along with the other annotation marks, and the
bare hamza then received an implied sukoon — turning a madd letter into a sakin
consonant. This affected 272 ayahs, and the fix recovered 212 ayahs of مد بدل
that had been invisible.

The fix was applied **in the PHP engine as well**, so the two engines still
produce identical normalised text and the conformance check stays exact, with
no exception list. It is recorded here because it changed published behaviour,
not because the engines disagree.

## Four rules were corrected

Four rules described one madd letter in their text but searched for another.
See `packages/rules/rules.json` — each carries a `corrections` entry with the
previous value, the evidence, and `needsReview: true`.

| Rule | Described | Searched for | Effect of the correction |
|---|---|---|---|
| `madd-muttasil.2` | sakin waw | alef | 0 matches → 54 |
| `madd-muttasil.3` | sakin yaa | alef | 10 matches, all wrong → 28 correct |
| `madd-munfasil.2` | sakin waw | alef | 0 → 0 (corrected for consistency) |
| `madd-munfasil.4` | sakin yaa | alef | 3 matches, all wrong → 79 correct |

Each belongs to a three-rule alef/waw/yaa series where the first group's
harakat were copied and updated from the sibling rule, but the madd letter
itself was not. The corrected groups come either from the row's own editorial
`start_from` column or from مد البدل, which is the same series written
correctly.

`scripts/audit-corpus.ts` checks for this class of mistake mechanically, by
comparing each rule's Arabic description against the letters its pattern
actually contains.

### The workbook corroborates two of the four, in its own hand

That sentence above — "come either from the row's own editorial `start_from`
column" — was written from reading the rules, and nobody had checked it against
the workbook. Checked now, it holds for two of the four, and the evidence is
better than the claim was:

| Rule | Workbook `CASE` | Workbook `بداية الحكم` | Our correction |
|---|---|---|---|
| `madd-munfasil.2` | `[ا ى]` | **`[و وْ]`** | `[و وْ]` ✅ |
| `madd-munfasil.4` | `[ا ى الألف الخنجرية]` | **`[ي يْ]`** | `[ي يْ]` ✅ |
| `madd-muttasil.2` | `[ا ى الألف الخنجرية]` | `[ا ى الألف الخنجرية]` | `[و وْ]` — no support |
| `madd-muttasil.3` | `[ا ى الألف الخنجرية]` | `[ا ى الألف الخنجرية]` | `[يْ ي]` — no support |

On the two منفصل rows **the author's own editorial column disagrees with the
author's own pattern column, and the editorial column is the one this port
independently arrived at.** That is corroboration from the authored source rather
than from our reading of the rule's Arabic description — the strongest evidence
available for a correction to a rule nobody can now ask about.

It is also the more interesting result for being *partial*. On the two متصل rows
the same wrong alef group sits in both columns, so the error was copied into the
editorial column too. `start_from` is therefore **not** a general independent
check on `case`; it happens to be right twice. Anyone tempted to use it as a
cross-check on the rest of the corpus should read those two rows first.

VERIFIED by comparing `conformance/legacy/rules-as-deployed.json` against
`packages/rules/rules.json`. All four keep `needsReview: true`: corroboration
from a spreadsheet is not scholarly review.

## Eight rules matched nothing because normalisation removed what they look for

`OPTIONAL_MARKS` removes the marks that never appear in a CASE pattern — which
is right for almost every rule, and wrong for the few whose pattern *is* one of
those marks. Eight such rules compiled cleanly, ran against text the mark had
already been stripped from, and matched nothing at all:

| Rule | Looks for | Was | Now |
|---|---|---|---|
| `madd-silah-sughra.1` | ۥ U+06E5 small waw | 0 ayahs | 969 |
| `madd-silah-sughra.2` | ۦ U+06E6 small yeh | 0 ayahs | 791 |
| `seven-alefs.1`–`.5` | ۠ U+06E0 rectangular zero | 0 ayahs each | 1 each |
| `seven-alefs.6` | ۠ U+06E0 rectangular zero | 0 ayahs | 60 |

مد الصلة الصغرى is not a marginal ruling — it is one of the most frequent madd
in the mushaf, and `docs/coverage.md` listed it as covered throughout. Nothing
errored, no test failed, and the corpus reported the rule as `stable`: the only
visible symptom was a colour that never appeared.

The mechanism to express this already existed. Each of the eight now declares
`matchAgainst: "original"`, the same escape hatch `madd-lazim-harfi.1` uses, and
each returns exactly the set of ayahs the PHP engine returned — 969, 791, and
1/1/1/1/1/60 — so this restores parity rather than changing behaviour.

`scripts/validate-rules.ts` now rejects any rule whose pattern contains a mark
normalisation strips unless it declares `matchAgainst: "original"`, so a rule
cannot silently match nothing this way again.

## قلقلة was being marked on letters that are never released

Three defects with one shape: a letter that is not sakin was being treated as
sakin, because `insertImpliedSukoon` supplies a sukoon to any bare consonant.
That pass exists for the إدغام rules, which are written `بْ + ب` and need the
merged letter to look sakin in order to find it. قلقلة needs the opposite — it
does not occur on a letter that merges into the next.

| | Was | Now |
|---|---|---|
| `qalqalah-sughra.1` | 2,970 | 2,923 |
| `qalqalah-mutatarrifa.1` | 512 | 494 |
| `madd-lazim-kalimi-muthaqqal.3` | 1 | 0 |

**Merged letters.** `ٱضۡرِب بِّعَصَاكَ`, `قَد تَّبَيَّنَ`, `ٱرۡكَب مَّعَنَا`,
`أَرَدتُّمۡ`, `عَٰهَدتُّمۡ` — the mushaf leaves the letter bare precisely because
it is assimilated. A new anchor, `غير مدغم`, rejects them: a doubled following
letter for إدغام كامل, and طاء before تاء for إدغام ناقص, which carries no
shadda and so needs naming separately (`بَسَطتَ`, `أَحَطتُ`, `فَرَّطتُمۡ`).

**Disjoined letters.** `قٓ` and `عٓسٓقٓ` were reported as قلقلة متطرفة, and the
ṭāʾ of `طه`, `طسٓ` and `طسٓمٓ` as قلقلة صغرى. These are letter names — *qāf*,
*ṭā-hā* — with no sakin qāf or ṭāʾ anywhere in them. Two passes now decline to
imply a sukoon: on a consonant carrying a maddah, and on one followed by another
consonant with no vowel, which no Arabic word can contain.

**A yaa that is not a madd letter.** `madd-lazim-kalimi-muthaqqal.3` matched only
`بِأَييِّكُمُ` (68:6), where the yaa follows a fatha and carries no maddah. Its
label says الياء المدية; the pattern now requires the kasra that makes one, and
the count is zero, which is the correct answer for this madd in Hafs.

### What else moved, and why

The two normalisation passes change 32 ayahs, all of them disjoined-letter
openings. Four other rules move with them:

- `tafkheem-rank-4-jazari.1` loses 9. It wants a **sakin** حرف استعلاء, and the
  ṣād of `الٓمٓصٓ` is read *ṣād*, with a fatha. Those nine were wrong.
- `idgham-bi-ghunnah-noon.1` and `idgham-naqis-noon.1` each lose 68:1,
  `نٓۚ وَٱلۡقَلَمِ`. The written nūn opens the name *nūn* and is not sakin, and
  Hafs reads that junction with إظهار rather than إدغام. Also wrong.
- `izhar-shafawi-meem.1` loses 7:1 and 13:1. This one is a real loss: إظهار
  شفوي does occur there, but on the final mīm of the spelled name *mīm*, which
  is not a character in the text. The notation cannot see spelled-out names —
  the same limit that keeps المد اللازم الحرفي from splitting into مثقل and
  مخفف. Right ruling, wrong letter; it is no longer claimed.

## Tanween on a doubled letter was invisible to every tanween rule

The mushaf writes a doubled letter that carries fathatan as letter + shadda +
fathatan + alef (the first word of 17:20, for example). Normalisation
puts the shadda after the vowel it shares a letter with, so the engine sees
letter + fathatan + shadda + alef. Every rule that spells the tanween as
fathatan + alef, or fathatan + alef maqsura, required those two to touch, so the
shadda between them hid the tanween from all of them.

The group compiler now lets such an alternative step over that shadda, the
same allowance it already makes for the vowel that moves in front of one. No
pattern changed and nothing was removed; 596 spans were added across 13 rules:

| | Was | Now |
|---|---|---|
| `madd-iwad.1` | 2,895 | 3,141 |
| `idgham-bi-ghunnah-tanween.1` | 1,138 | 1,217 |
| `idgham-naqis-tanween.1` | 775 | 839 |
| `ikhfa-haqiqi-tanween.1` | 633 | 674 |
| `idgham-kamil-tanween.1` | 646 | 684 |
| `izhar-halqi-tanween.1` | 489 | 523 |
| `ikhfa-ghunnah-tarqeeq.2` | 515 | 540 |
| `idgham-bila-ghunnah-tanween.1` | 283 | 306 |
| `tafkheem-rank-1-jazari.3` | 178 | 200 |
| `ikhfa-ghunnah-tafkheem.2` | 113 | 122 |
| `ikhfa-ghunnah-tarqeeq.4` | 422 | 429 |
| `iqlab-tanween.1` | 82 | 88 |
| `mutamathilain-idgham-kamil.26` | 29 | 31 |

Each addition is the ruling the rule already gives the same tanween on an
undoubled letter: the Jazariyyah gives tanween one ruling with the sakin noon
(«وحكم تنوين ونون يلفى ... إظهار ادغام وقلب اخفا»), and a shadda on the letter
that carries it does not change what follows it.

## A rāʾ sākinah after a ḍammah was not read as heavy

`raa-tafkheem.2` writes its letters as `ـــــــَ`, `ـــــــُـــــــ`, `ـــَّـــ` and
`ـــــُّـــــ`: a letter and its vowel, the tatweel on both sides only carrying the
mark. The group compiler read a run of tatweel anywhere as a wildcard letter, so
`ـــُـــ` became a letter, a ḍammah, *and another letter*. A rāʾ straight after a
ḍammah (تُرۡجَعُونَ، فَٱنصُرۡنَا، ٱلۡقُرۡءَانِ) was missed, and a rāʾ two letters
after one was claimed: أُمِرۡتُ came out heavy though its rāʾ follows a kasrah.
`raa-tarqeeq.2` had the same fault on the kasrah side: لِفِرۡعَوۡنَ matched, but
بِقُرۡءَانٍ was claimed light.

The compiler now drops a run of tatweel that follows a mark, as it already did
before a closing bracket. No pattern changed. Both editions move the same way:

| | Was | Now | Added | Removed |
|---|---|---|---|---|
| `raa-tafkheem.2` | 1,196 | 1,527 | 351 | 20 |
| `raa-tarqeeq.2` | 25 | 133 | 118 | 10 |

The removed spans are the misreadings above, or the same rāʾ found from a
different start. One heavy rāʾ is lost: لَّٱرۡتَابَ (29:48) was claimed only because
the stray wildcard stepped over its hamzat al-waṣl. A rāʾ after hamzat al-waṣl
is `raa-tafkheem.4`, which was then disabled; it now claims this place and
2:286 (see below).

Found by reading the Dār al-Maʿrifa muṣḥaf against its colour scheme: the print
colours every one of these rāʾs.

## A rāʾ sākinah after hamzat al-waṣl is heavy

`raa-tafkheem.4` named hamzat al-waṣl in words, as `همزة وصل`, and the notation
has no such token, so the rule was disabled and matched nothing. The normalised
text keeps `ٱ` apart from a plain alef, so the letter can be written as itself:
`ٱ + رْ`. The rule now matches 51 rāʾs in 50 āyāt, on both editions, and no other
span moves.

The kasrah before such a rāʾ is never its own: in a start it is on the hamzah
of the start, and in joining it is on the end of the word before. Both make the
rāʾ heavy (Ghāyat al-Murīd 1/167, al-Mīzān 1/104). The Dār al-Maʿrifa prints
colour every one of these rāʾs.

## «يا» and «ها» joined in the rasm are munfasil, and a hamzah's seat is not a madd

`madd-muttasil.1` listed يَ and هَ in its first group, so it ruled muttasil the
madd of the vocative yā and the hā of tanbīh where the rasm joins them to the
next word: 234 spans, each also claimed munfasil by `madd-munfasil.5`. The rule
was `disputed` for this. Al-Marṣafī counts these as الانفصال الحكمي — a madd
letter dropped in the rasm and kept in the reading — and names both particles
(Hidāyat al-Qārī 1/283). The two letters now leave `.1`. Inside a word, after a
letter with a kasrah or a sukūn, or after فَ, they are the word's own letters
and go to `madd-muttasil.5` (73); the verbal noun of 69:19, whose alef is
written in full, goes to `madd-muttasil.6` (1).

A new anchor, `متحرك`, requires the hamzah to carry a vowel or a tanwīn. At 2:72
the alef before a sākin hamzah is the seat the rasm gives it (al-Nashr 1/447),
and no madd is read. `madd-muttasil.3` no longer takes a yāʾ with kasrah as the
letter before the madd: at 35:43 in the hafs-quran-text edition that yāʾ is
followed by the yāʾ that seats a hamzah.

Four rules add places no rule reached: `madd-muttasil.7`, the hamzah written
under a yāʾ after an alef (6 places); `madd-munfasil.6`, the alef written as a
wāw with a silent alef after it (2:278, 3:130); `madd-munfasil.7` and `.8`, a
small yāʾ or wāw at the end of a word before a hamzah (2:26; 4:135, 18:16).

| | uthmani-hafs | hafs-quran-text |
|---|---|---|
| `madd-muttasil.1` | 2,094 → 1,785 | 2,094 → 1,785 |
| `madd-muttasil.3` | 28 → 28 | 29 → 28 |
| `madd-muttasil.5`, `.6`, `.7` | 73, 1, 6 | 73, 1, 6 |
| `madd-munfasil.6`, `.7`, `.8` | 2, 1, 2 | 2, 1, 2 |

No other span moves. Every place a muttasil rule left is a `madd-munfasil.5`
place, 2:72, or 35:43.

## No qalqalah on the qāf that ends the opening of 42:2

`qalqalah-kubra.1` took any qalqalah letter at the end of an āyah, and so took
the qāf that ends the opening of 42:2. That qāf is a letter name, read *qāf*,
and the reader stops on the sākin fāʾ of the name, which is not a qalqalah
letter (Ghāyat al-Murīd 1/110). The rule was `disputed` for this one span.

The qāf now has its own rule, `qalqalah-kubra.2`, which takes a qāf that carries
a vowel or a tanwīn — every other qāf at the end of an āyah (40). `.1` keeps
ط ب ج د as before, with a sukūn or bare, because 94:7, 94:8, 96:19 and 112:3
end in one. 422 spans become 421, on both editions; no other span moves, and
in the draws of the five schemes only 42:2 changes.

