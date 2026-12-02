# PGN Spec Comparison — Original (1994) vs. "Updated" (fsmosca v1.1)

Prepared 2026-11-27, triggered by parser warnings seen when running
`bin/pgn-to-json.js` on real-world games (`games.json`, 8 games from
"Tournoi Swiss Open Les Elus", Lubumbashi, DR Congo — a Chess-Results export).

Sources:

- Original spec (text form): <https://github.com/mliebelt/pgn-spec-commented/blob/main/pgn-specification.txt>
  (verbatim copy of the 1994-03-12 standard, coordinator Steven J. Edwards; 2923 lines)
- Updated spec: <https://github.com/fsmosca/PGN-Standard/blob/master/PGN-Standard.txt>
  (self-styled "Version 1.1", revised 2026-04-18; coordinator listed as "?",
  second author source: talkchess.com forum; 3001 lines)
- Working copies and full whitespace-insensitive diff: `/tmp/pgn-spec-compare/`
  (`original.txt`, `updated.txt`, `diff-unified.txt` — only ~277 changed lines,
  so the two texts are largely identical and easy to compare)

## 1. Parser messages found in games.json

64 messages total, **4 unique kinds**, all of the form "Tag not known":

| Message                                   | Count |
| ----------------------------------------- | ----: |
| `Tag: "EventCountry" not known: "COD"`    |    16 |
| `Tag: "EventRound" not known: "1"`        |    16 |
| `Tag: "EventRounds" not known: "5"`       |    16 |
| `Tag: "EventType" not known: "swiss"`     |    16 |

Observations:

- All four are **de-facto tags from Chess-Results.com exports** (widely used by
  national federations and passed through by Lichess). They parse fine — the
  values are stored in `tags` — the parser only emits a warning.
- Each message appears twice per game (4 tags × 8 games × 2 = 64): once in
  `game.tags.messages` and again (identically) in `game.messages`. Consumers of
  the JSON see every tag warning twice. Whether that duplication is by design
  is worth deciding (see ticket E).
- No other warnings occurred: `Board`, `EventDate`, `WhiteNA/BlackNA`, all
  seven roster tags, and the `*Elo`/`*FideId` tags were accepted silently.
- Note: `EventCountry = "COD"` is a valid modern country code in the updated
  spec's refreshed §15 list ("COD: Democratic Republic of the Congo"); it is
  absent from the 1994 list. The tag itself, however, is in neither spec.

## 2. Key question answered: does the updated spec define more tags?

**No.** The set of tag-defining subsections ("Tag: …") is **byte-for-byte the
same 19 tags** in both documents:

> Annotator, Board, ECO, EventDate, EventSponsor, FEN, Mode, NIC, Opening,
> PlyCount, Section, SetUp, Stage, SubVariation, Termination, Time,
> TimeControl, UTCTime, Variation

`EventCountry`, `EventRound`, `EventRounds`, `EventType` occur **0 times** in
both specs. So the warnings in §1 cannot be fixed by "switching to the newer
spec" — the tags simply are not standardized anywhere; they are a
Chess-Results/Lichess-ecosystem extension.

For reference, pgn-parser currently accepts (without warning) 45 tag names:
the 19 spec tags above plus `White/Black` + `Title/Elo/USCF/FideId/NA/Team/Type/Clock/RatingDiff`
suffixes, `UTCDate`, `Clock`, `WhiteClock`, `BlackClock` — i.e. the parser is
already well beyond the strict spec roster for player-related tags.

## 3. Differences between the two spec texts

The updated spec is a light revision of the 1994 text: same structure and word-
ing almost everywhere. Real differences, ranked by parser relevance:

### A. §9.7.1/§9.7.2 — `SetUp` deprecated, `FEN` becomes standalone (semantic change)

- Old: `SetUp` is required for set-up games; `SetUp "1"` mandates a `FEN` tag.
- New: §9.7.1 becomes "Tag: Cancelled — Previously a Tag: SetUp"; §9.7.2 says
  "A FEN tag pair is required if the game's standard starting position is not
  used."
- This is the only genuine **grammar/semantics** change. Practical effect: a
  set-up game may appear as `[FEN "..."]` with **no `SetUp` tag at all** —
  validators/parsers must key on `FEN` presence, not `SetUp`.

### B. §15 — country/region code list fully modernized

- Replaced with FIDE/IOC-style current codes; old codes shown in parentheses
  (e.g. `BLR: Belarus, (BLA)`, `GRE: Greece, (GRC)`, `SUI: Switzerland, (SWZ)`,
  `TUR: Turkey, (TRK)`).
- Added ~90 codes (incl. `COD`, `KOS`, `SRB`, `SSD`, `MNE`, `MKD`, `TPE`, …).
- Removed special/non-country codes: `NET: The Internet`, `UNK: Unknown`,
  `AIR: Aboard aircraft`, `SPC: Aboard spacecraft`, `ATA: Antarctica`, and the
  home-nations codes `ENG`, `SCO`, `WLS`.
- Only relevant if something *validates* tag values (Site/country codes);
  pgn-parser does not validate values, so no direct impact. The removals
  (`NET`, `UNK`, `ENG`, …) are a backwards-compat concern for any future
  validator: old exports legitimately use them.

### C. §16.1.3.4/§16.2.3.4 — FEN en-passant field rule changed (both FEN sections)

- Old: en-passant target square given after **any** double pawn advance.
- New: given only "if … the active color has a legal en passant capture move"
  (matches Stockfish 12+ / modern practice). Examples changed accordingly
  (after `1. e4`: `… b KQkq - 0 1` instead of `… b KQkq e3 0 1`).
- Only relevant for FEN value validation/normalization.

### D. §10 NAG table — rook-placement glyphs renumbered **94–97 → 84–87**

- ⚠️ **This looks like a bug in the updated spec, not an improvement.** The new
  84–87 entries collide with the untouched 84/85 ("very strong pawn
  structure") and 86–89 ("knight placement") entries, so the updated table now
  defines 84/85/86/87 **twice** and no longer defines 94–97 at all.
- Recommendation: keep the 1994 numbering (94–97); consider reporting this
  upstream to the fsmosca/PGN-Standard repo.

### E. §7 — token section split into subsections 7.1–7.9 (editorial only)

String, Integer, Period, Asterisk, Square bracket, Parenthesis, Angle bracket,
NAG, Symbol get numbered headings; no wording changes. (Cosmetic flaw: the
"7.6 Parenthesis" heading is missing its colon.)

### F. Header/preface metadata

New version line ("Version 1.1", "Revised: 2026-04-18"), talkchess.com added as
author source, coordinator "?". Provenance of the revision is otherwise unclear.

## 4. Consequences for pgn-parser — candidate tickets

To be triaged from this document:

- **A — Accept Chess-Results extension tags.** Add `EventCountry`,
  `EventRound`, `EventRounds`, `EventType` to the known-tag list (warning gone
  for a very common real-world export family). Evidence: all 8 games in
  `games.json`. Optionally also provide a way to silence/filter unknown-tag
  warnings (e.g. an `ignoreUnknownTags` option) so other extensions don't
  require grammar changes.
- **B — Align with updated §9.7 (SetUp/FEN).** Accept `FEN` without `SetUp` as
  the set-up indicator; keep tolerating legacy `SetUp` tags. Low cost, forward
  compatible. (Check current handling of the `SetUp`/`FEN` pair in the grammar
  and types first.)
- **C — Explicitly do *not* adopt the updated NAG renumbering** (bug, see §3D);
  optionally file an issue upstream at fsmosca/PGN-Standard (also mention the
  "7.6 Parenthesis" typo).
- **D — FEN value validation, if ever implemented, should follow the modern
  en-passant rule** (§3C). Informational for now; parser does not validate FEN.
- **E — Message duplication.** Each tag warning appears in both
  `game.messages` and `game.tags.messages`. Decide whether `game.messages`
  should aggregate all messages or exclude tag-level ones; document the choice.

Not a ticket here, but implied: the "extended / de-facto tags" reality
(§1/§2) could be documented in `pgn-spec-commented` as an appendix, since no
official spec covers Chess-Results tags.
