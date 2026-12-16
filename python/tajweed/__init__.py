"""Read precomputed tajweed annotations.

This package reads the dataset; it does not run the engine. The Quran is a fixed
corpus, so the matching has already been done — what a consumer needs is a way to
look the answers up and to check that they describe the text it actually has.

    from tajweed import Corpus, Annotations

    corpus = Corpus.load("rules.json")
    annotations = Annotations.load("uthmani-hafs.json", corpus)

    for span in annotations.spans("2:255"):
        print(span.start, span.end, span.hukum_id)

Nothing here contains Quranic text, and nothing here modifies any text you pass
in. Offsets are code-point indices, which in Python means they index a `str`
directly.
"""

from __future__ import annotations

import hashlib
import json
from dataclasses import dataclass, replace
from pathlib import Path
from typing import Iterator, Mapping, Sequence

__all__ = [
    "Span",
    "Scheme",
    "SchemeSpan",
    "apply_scheme",
    "Rule",
    "Corpus",
    "Annotations",
    "EditionMismatch",
    "edition_digest",
]

# Separators for the canonical form an edition digest is taken over. Control
# characters, because neither can occur in a reference or in Quranic text. These
# must match editionDigest in @quran.ws/tajweed exactly; a different byte on either
# side makes every edition look like a different edition.
_FIELD_SEPARATOR = "\u0000"
_RECORD_SEPARATOR = "\u0001"


class EditionMismatch(RuntimeError):
    """Raised when text is not the text some annotations were computed against."""


@dataclass(frozen=True)
class Span:
    """One occurrence of one rule.

    ``start`` and ``end`` are half-open code-point offsets into the ayah text as
    the edition has it, so ``ayah_text[span.start:span.end]`` is the whole match.
    ``focus_start`` and ``focus_end`` are the part of it the ruling is about (the
    rule's ``focus`` groups); colour those. They equal ``start`` and ``end`` for a
    rule without a focus.
    """

    start: int
    end: int
    rule_id: str
    hukum_id: str
    category_id: str
    topic_id: str
    focus_start: int = -1
    focus_end: int = -1

    def __post_init__(self) -> None:
        if self.focus_start < 0:
            object.__setattr__(self, "focus_start", self.start)
        if self.focus_end < 0:
            object.__setattr__(self, "focus_end", self.end)


@dataclass(frozen=True)
class Rule:
    id: str
    hukum: str
    case: str
    scope: str
    status: str
    label_ar: str
    needs_review: bool = False


class Corpus:
    """The rule corpus: topics, categories, ahkam and rules."""

    def __init__(self, data: Mapping[str, object]) -> None:
        self._data = data
        self.version: str = str(data["version"])
        self.riwayah: str = str(data["riwayah"])

        self.topics = {t["id"]: t for t in data["topics"]}  # type: ignore[index,union-attr]
        self.categories = {c["id"]: c for c in data["categories"]}  # type: ignore[index,union-attr]
        self.hukums = {h["id"]: h for h in data["hukums"]}  # type: ignore[index,union-attr]

        self.rules: dict[str, Rule] = {}
        self._lineage: dict[str, tuple[str, str, str]] = {}

        for entry in data["rules"]:  # type: ignore[union-attr]
            rule = Rule(
                id=entry["id"],
                hukum=entry["hukum"],
                case=entry["case"],
                scope=entry["scope"],
                status=entry["status"],
                label_ar=entry["label"]["ar"],
                needs_review=bool(entry.get("needsReview", False)),
            )
            self.rules[rule.id] = rule

            hukum = self.hukums.get(rule.hukum)
            if hukum is None:
                continue
            category = self.categories.get(hukum["category"])
            if category is None:
                continue
            self._lineage[rule.id] = (hukum["id"], category["id"], category["topic"])

    @classmethod
    def load(cls, path: str | Path) -> "Corpus":
        with Path(path).open(encoding="utf-8") as handle:
            return cls(json.load(handle))

    def lineage(self, rule_id: str) -> tuple[str, str, str]:
        """The hukum, category and topic ids a rule belongs to."""
        try:
            return self._lineage[rule_id]
        except KeyError:
            raise KeyError(
                f"{rule_id} is not in corpus v{self.version}. "
                "These annotations may have been computed against a different version."
            ) from None

    def label(self, identifier: str) -> str:
        """The Arabic label of a rule, hukum, category or topic."""
        for table in (self.rules, self.hukums, self.categories, self.topics):
            entry = table.get(identifier)
            if entry is None:
                continue
            return entry.label_ar if isinstance(entry, Rule) else entry["label"]["ar"]
        raise KeyError(identifier)

    def stable(self) -> Iterator[Rule]:
        """Rules that may be matched. Disabled rules are published but must not be."""
        return (rule for rule in self.rules.values() if rule.status == "stable")


class Annotations:
    """Precomputed spans for one text edition."""

    def __init__(self, data: Mapping[str, object], corpus: Corpus) -> None:
        self.corpus = corpus
        self.corpus_version: str = str(data["corpusVersion"])
        self.riwayah: str = str(data["riwayah"])
        edition = data["edition"]
        self.edition_id: str = str(edition["id"])  # type: ignore[index]
        self.edition_sha256: str = str(edition["sha256"])  # type: ignore[index]
        self.ayah_count: int = int(edition["ayahCount"])  # type: ignore[index]

        self._rule_ids: Sequence[str] = data["ruleIds"]  # type: ignore[assignment]
        self._spans: Mapping[str, Sequence[Sequence[int]]] = data["spans"]  # type: ignore[assignment]

        if self.riwayah != corpus.riwayah:
            raise ValueError(
                f"These annotations are {self.riwayah} but the corpus is {corpus.riwayah}. "
                "Rulings and orthography both differ between riwayat."
            )

    @classmethod
    def load(cls, path: str | Path, corpus: Corpus) -> "Annotations":
        with Path(path).open(encoding="utf-8") as handle:
            return cls(json.load(handle), corpus)

    def references(self) -> Iterator[str]:
        """Every annotated ayah, in mushaf order."""
        return iter(sorted(self._spans, key=_reference_order))

    def spans(self, reference: str) -> list[Span]:
        """Spans for one ayah, e.g. ``"2:255"``. Empty if nothing applies."""
        packed = self._spans.get(reference)
        if not packed:
            return []

        spans = []
        for start, end, rule_index, *focus in packed:
            focus_start, focus_end = focus if focus else (start, end)
            rule_id = self._rule_ids[rule_index]
            hukum_id, category_id, topic_id = self.corpus.lineage(rule_id)
            spans.append(
                Span(
                    start=start,
                    end=end,
                    rule_id=rule_id,
                    hukum_id=hukum_id,
                    category_id=category_id,
                    topic_id=topic_id,
                    focus_start=focus_start,
                    focus_end=focus_end,
                )
            )
        return spans

    def verify(self, ayahs: Mapping[str, str]) -> None:
        """Check that ``ayahs`` is the text these annotations describe.

        Offsets are meaningless against different text, and the failure mode is
        not an error but silently wrong output, so this is worth calling before
        the first lookup rather than trusting that the text is right.
        """
        actual = edition_digest(ayahs)
        if actual != self.edition_sha256:
            raise EditionMismatch(
                f"Text does not match edition {self.edition_id}.\n"
                f"  expected sha256 {self.edition_sha256}\n"
                f"  actual   sha256 {actual}\n"
                "Offsets from these annotations would land in the wrong place."
            )


def edition_digest(ayahs: Mapping[str, str]) -> str:
    """The digest of a text edition, as ``@quran.ws/tajweed`` computes it.

    Hashes the content rather than the file, so it does not depend on key order,
    indentation or escaping: each reference and its text, in mushaf order,
    separated by control characters that cannot occur in either.
    """
    canonical = _RECORD_SEPARATOR.join(
        f"{reference}{_FIELD_SEPARATOR}{ayahs[reference]}"
        for reference in sorted(ayahs, key=_reference_order)
    )
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def _reference_order(reference: str) -> tuple[int, int]:
    surah, ayah = reference.split(":")
    return int(surah), int(ayah)


# ---------------------------------------------------------------------------
# Mushaf colour schemes. A port of packages/core/src/scheme.ts; the two must
# agree span for span, and python/tests holds them to the same cases.
# ---------------------------------------------------------------------------


def _is_stacked_mark(char: str) -> bool:
    """A mark written on a letter, as ``isStackedMark`` in @quran.ws/tajweed decides."""
    code = ord(char)
    return (
        0x064B <= code <= 0x0658
        or code in (0x065C, 0x065E, 0x0670, 0x06E1, 0x06E2, 0x06E4, 0x06E5, 0x06E6, 0x06E7, 0x06E8, 0x06ED)
        or 0x08F0 <= code <= 0x08F2
    )


def _cluster_start(text: str, start: int) -> int:
    while start > 0 and start < len(text) and _is_stacked_mark(text[start]):
        start -= 1
    return start


def _cluster_end(text: str, end: int) -> int:
    while end < len(text) and _is_stacked_mark(text[end]):
        end += 1
    return end


@dataclass(frozen=True)
class SchemeSpan:
    """A span as a scheme draws it: its target, widened to whole letters, and its class."""

    start: int
    end: int
    span: Span
    class_id: str
    color: str
    priority: int


class Scheme:
    """The colour legend of one printed tajweed mushaf, from @quran.ws/tajweed-schemes."""

    def __init__(self, data: Mapping[str, object]) -> None:
        self.id: str = str(data["id"])
        self.classes: list[Mapping[str, object]] = list(data["classes"])  # type: ignore[arg-type]
        self.uncoloured: list[str] = list(data["uncoloured"])  # type: ignore[arg-type]
        self.missing: list[Mapping[str, object]] = list(data.get("missing", []))  # type: ignore[union-attr,arg-type]
        self._by_rule: dict[str, list[Mapping[str, object]]] = {}
        self._by_hukum: dict[str, list[Mapping[str, object]]] = {}
        for entry in self.classes:
            for rule in entry.get("rules", []):  # type: ignore[union-attr]
                self._by_rule.setdefault(rule, []).append(entry)
            for hukum in entry.get("hukums", []):  # type: ignore[union-attr]
                self._by_hukum.setdefault(hukum, []).append(entry)

    @classmethod
    def load(cls, path: str | Path) -> "Scheme":
        with Path(path).open(encoding="utf-8") as handle:
            return cls(json.load(handle))

    def classes_of(self, span: Span) -> list[Mapping[str, object]]:
        """The classes a span is drawn in: those naming its rule if any do, else its hukum's.

        Usually one; two where a mushaf draws two parts of one ruling in two colours.
        Empty if this mushaf does not colour it.
        """
        return self._by_rule.get(span.rule_id) or self._by_hukum.get(span.hukum_id) or []


def apply_scheme(ayah_text: str, spans: Sequence[Span], scheme: Scheme) -> list[SchemeSpan]:
    """The spans a scheme draws, as one non-overlapping layer in text order.

    The same algorithm as ``applyScheme`` in @quran.ws/tajweed: each span narrowed
    to its class's target and widened to whole letters, overlaps settled by class
    priority, then by earlier start, then by length. Own letters are settled
    before the letter a from-previous target adds; a loser keeps what it does
    not share, and overlapping spans of one class are joined.
    """
    # Each candidate is drawn in two parts: its own letters, and the letter a
    # from-previous target adds before them. Own letters are settled first, by
    # priority; added letters take only what is left (the bāʾ of لَنَسۡفَعَۢا بِٱلنَّاصِيَةِ
    # stays with the iqlāb).
    candidates: list[tuple[SchemeSpan, bool]] = []
    for span in spans:
        for entry in scheme.classes_of(span):
            target = _target_range(ayah_text, span, str(entry.get("target", "focus")))
            if target is None:
                continue
            raw_start, raw_end, own = target
            start = _cluster_start(ayah_text, raw_start)
            end = _cluster_end(ayah_text, max(raw_end, start + 1))
            drawn = ayah_text[start:end]
            letters = entry.get("letters")
            if letters and not any(char in letters for char in drawn):  # type: ignore[operator]
                continue  # drawn only where its letters hold one of these characters (ىٰ: the alef follows the focus)
            except_letters = entry.get("exceptLetters")
            if except_letters and any(char in except_letters for char in drawn):  # type: ignore[operator]
                continue
            if entry.get("exceptWordEnd") and _ends_word(ayah_text, end):
                continue  # عَلَىٰ: the letter ends its word
            # Marks alone: the target holds no letter, so the letter carrying them is left out.
            if entry.get("marks") and start < raw_start:
                start = raw_start
            own = min(max(_cluster_start(ayah_text, own if own is not None else start), start), end - 1)
            base = SchemeSpan(own, end, span, str(entry["id"]), str(entry["color"]), int(entry["priority"]))  # type: ignore[arg-type]
            candidates.append((base, False))
            if start < own:
                candidates.append((replace(base, start=start, end=own), True))

    candidates.sort(key=lambda c: (c[1], c[0].priority, c[0].start, -c[0].end))
    # Where a candidate meets a class that ranks above it, it gives up those letters
    # and keeps the rest (أَرۡبَعَةٗ مِّنكُمۡ: the mīm to the idghām, nūn and kāf to the
    # ikhfāʾ). Where it meets its own class the two are joined (إِن كُنتُمۡ).
    kept: list[SchemeSpan] = []
    for candidate, _added in candidates:
        pieces = [(candidate.start, candidate.end)]
        for other in kept:
            if other.class_id == candidate.class_id:
                continue
            cut: list[tuple[int, int]] = []
            for start, end in pieces:
                if end <= other.start or start >= other.end:
                    cut.append((start, end))
                else:
                    cut.extend(piece for piece in ((start, other.start), (other.end, end)) if piece[0] < piece[1])
            pieces = cut
        for start, end in pieces:
            if ayah_text[start:end].isspace():
                continue
            # Joined: its own class where they overlap, its own other part where they touch.
            joined = [
                o
                for o in kept
                if o.class_id == candidate.class_id
                and ((start < o.end and o.start < end) or (o.span is candidate.span and (start == o.end or end == o.start)))
            ]
            kept = [o for o in kept if all(o is not j for j in joined)]
            base = joined[0] if joined else candidate
            kept.append(replace(base, start=min([start] + [o.start for o in joined]), end=max([end] + [o.end for o in joined])))
    return sorted(kept, key=lambda c: c.start)


def _with_previous(text: str, start: int) -> int:
    """The letter at start, and the one heard before it unless a space or the start of the ayah comes first.

    When the letter before is the bare lām of ٱل, ٱل is silent and the letter heard
    before ends the previous word: فَ ٱلنَّ in أَطۡرَافَ ٱلنَّهَارِ."""
    own = _cluster_start(text, start)
    if own == 0 or text[own - 1].isspace():
        return own
    previous = _cluster_start(text, own - 1)
    # A hamzat al-waṣl is silent, and so is the bare lām of ٱل after it (فَ ٱلنَّ,
    # بُ ٱنتَ); not when the target is that lām itself, whose letter before is the ٱ.
    wasl = -1
    if previous == own - 1 and text[previous] == "\u0644" and previous >= 1 and text[previous - 1] == "\u0671":
        wasl = previous - 1
    elif text[previous] == "\u0671" and text[own] != "\u0644":
        wasl = previous
    if wasl == 0:
        return 0  # begun on, the hamzat al-wasl is heard: ٱلنَّارِ at 85:5
    if wasl > 0:
        # Within the word (بِٱلنَّاصِيَةِ) the letter before it is heard; across a space, the word before ends in it.
        before = wasl - 2 if text[wasl - 1].isspace() else wasl - 1
        if before >= 0:
            previous = _cluster_start(text, before)
    elif previous == own - 1 and text[previous] == "\u0644" and previous > 0 and not text[previous - 1].isspace():
        # The bare lām of ٱل after the lām of jarr, its alef dropped, is silent too: لِّ in لِّلنَّاسِ.
        previous = _cluster_start(text, previous - 1)
    # A madd letter only lengthens the vowel before it (طَّ in ٱلطَّآمَّةُ, هَ in وَنَهَى ٱلنَّفۡسَ).
    if _is_madd_letter(text, previous) and previous > 0 and not text[previous - 1].isspace():
        return _cluster_start(text, previous - 1)
    return previous


def _is_madd_letter(text: str, at: int) -> bool:
    """A bare alef, wāw or yāʾ (a maddah aside): a letter of madd, which carries no vowel of its own."""
    if text[at] not in "\u0627\u0648\u064a\u0649":
        return False
    i = at + 1
    while i < len(text) and _is_stacked_mark(text[i]):
        if text[i] != "\u0653":
            return False
        i += 1
    return True


def _ends_word(text: str, end: int) -> bool:
    """Whether only marks (a waqf sign among them) stand between `end` and the next space or the end of the āyah."""
    at = end
    while at < len(text) and ("\u064b" <= text[at] <= "\u065f" or text[at] == "\u0670" or "\u06d6" <= text[at] <= "\u06ed"):
        at += 1
    return at == len(text) or text[at].isspace()


def _target_range(text: str, span: Span, target: str) -> tuple[int, int, int | None] | None:
    """The letters a target draws, and where its own letters begin (after a letter a from-previous target adds)."""
    if target == "span":
        return span.start, span.end, None
    start, end = span.focus_start, span.focus_end
    if target == "focus":
        return start, end, None
    if target == "focus-marks":
        # From the first mark on the focus's letters, which may follow the focus (the dagger
        # alef of ىٰ); as the start is not on a letter, `marks` keeps the letter out.
        last = _cluster_end(text, end)
        first = start
        while first < last and not _is_stacked_mark(text[first]):
            first += 1
        return (first, last, None) if first < last else None
    if target == "focus-first":
        # From where the focus starts, which may be a mark (the tanween of an idgham), to the end of that letter.
        first = _cluster_start(text, start)
        return start, min(end, _cluster_end(text, first + 1)), None
    # A focus on a mark (a tanween) is already on its letter; a focus on a letter
    # takes the one before it, unless a space comes first.
    on_letter = _cluster_start(text, start) == start
    if target == "focus-from-previous":
        return (_with_previous(text, start) if on_letter else _cluster_start(text, start)), end, start
    if target == "span-from-previous":
        return (_with_previous(text, span.start) if on_letter else span.start), span.end, span.start
    if target == "focus-last":
        # A focus of marks alone takes its last mark: the small mīm of the iqlāb in رَسُولُۢ.
        last = end - 1
        while last > start and _is_stacked_mark(text[last]):
            last -= 1
        if _is_stacked_mark(text[last]):
            last = end - 1
        return last, end, None
    raise ValueError(f"unknown target {target!r}")
