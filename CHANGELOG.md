# Changelog

## 1.0.0 — first stable release

All six packages move to 1.0.0 together:

| Package | Before | Now |
|---|---|---|
| `@quran.ws/tajweed` (core) | 0.4.1 | 1.0.0 |
| `@quran.ws/tajweed-rules` | 0.3.1 | 1.0.0 |
| `@quran.ws/tajweed-annotations` | 0.3.1 | 1.0.0 |
| `@quran.ws/tajweed-schemes` | 0.3.1 | 1.0.0 |
| `@quran.ws/tajweed-react` | 0.2.3 | 1.0.0 |
| `@quran.ws/tajweed-cli` | 0.2.2 | 1.0.0 |

The rule corpus stays at corpus version 0.5.0: 201 rules (174 stable,
16 disabled, 11 disputed), 185 of which produce spans, and 178,616 spans
across 6,235 of the 6,236 āyāt of Ḥafṣ ʿan ʿĀṣim.

### What 1.0 commits to

From 1.0.0 the packages follow semantic versioning. A change to any of these
needs a new major version:

- the exported API of `@quran.ws/tajweed` and `@quran.ws/tajweed-react`, and
  the commands and flags of `@quran.ws/tajweed-cli`;
- the shape of `rules.json` as `packages/rules/schema/rules.schema.json`
  describes it, and the meaning of its `status` values;
- the shape of the annotation files (`corpusVersion`, `riwayah`, `edition`,
  `ruleIds`, `spans`) and the layout of one span;
- the ids of published rules, hukums and schemes, and the import paths of the
  schemes (for example `@quran.ws/tajweed-schemes/dar-al-maarifa`).

Not covered by that promise, and expected to change in minor releases:

- the content of the corpus: new rules, corrected rules, a rule moving between
  `stable`, `disputed` and `disabled`, and so the number and position of the
  spans. Each such change raises the corpus version and is listed in the
  release notes;
- the colours of a scheme, when an audit against its printed muṣḥaf finds them
  wrong.

### Breaking changes since the last published packages

None. Since the npm releases of 2026-12-17 (core 0.4.0, rules, annotations and
schemes 0.3.0, react 0.2.2, cli 0.2.1) only the package descriptions and
keywords changed. The scheme id renames (`indo-pak` → `lafz-e-noor`,
`indo-pak-16-line` → `tajweed-quran-16-line`) shipped in those releases.

### Documentation

- The README counts now match the data: 201 rules authored, 185 producing
  spans, 178,616 spans. It said 197, 179 and 175,901.
