# Provenance

Every prod declares who made it. This is the one rule of the AI-era scene: **you may use any
tool, but you may not hide the tool.**

Sysop Zero is AI-positive: `ai` and `hybrid` prods are as welcome as `human` ones, and are
shown with the same dignity in the gallery. Declaring AI use is not a confession. It's a
credit, and it helps others learn how you did it.

## Declared

In `prod.yaml`:

```yaml
provenance:
  type: hybrid            # human | ai | hybrid
  models:                 # required for ai and hybrid
    - Model A — code
    - Model B — music generation
  notes: >
    Who did what. Direction, prompts, hand edits, which parts are untouched output.
```

| type | means |
|---|---|
| `human` | made by people. Normal tools (trackers, editors, packers, compilers) do not count as AI. Autocomplete-level assistance should be mentioned in `notes`. |
| `ai` | generated end to end by AI with minimal human editing; the human directed and selected. |
| `hybrid` | people and AI both did substantial, creative work. Most prods in this scene. |

Declared data is **human-owned**: CI and Sysop Zero never edit it.

## Method

`type` says **who** made a prod. `method` says **how**. They are separate on purpose: a script
that turns a photo into ANSI is not AI, and a picture painted by hand from an AI sketch is
still painted by hand. The scene has always told *hand-drawn* and *converted* apart; so do we.

```yaml
provenance:
  type: human
  method: converted
  source: A photo of my desk, taken by me.
  notes: Converted with my own script, 80 columns, half-blocks, no hand edits.
```

| method | means |
|---|---|
| `hand` | placed cell by cell (or pixel by pixel) by a person, in an editor |
| `converted` | made by a converter from a source picture, with little or no hand editing |
| `generated` | the output of a generative model (e.g. a model asked to write the ANSI itself) |
| `mixed` | substantial hand work on top of converted or generated output |

`method` is **required for `textmode`** and optional elsewhere (recommended for `gfx`).
`source` is required for `converted` and `mixed`: credit what you converted, and only convert
what you may use. No method ranks above another; a converted piece that says so is welcome.
A compo may still ask for one method (e.g. a hand-drawn ANSI compo).

## Observed

`scripts/prodcheck.py` measures each prod on every PR and push:

| check | declared | observed |
|---|---|---|
| year | `year` | the `YYYY-` prefix of the folder |
| size | `category` budget | size of the entry file (intros) or folder (others) |
| entry | `entry` / `platform` | file exists; web prods are HTML |
| title | `title` | the entry's HTML `<title>` (web prods; letter case and spacing are ignored) |
| license | `license` | a `LICENSE` file when it is not the default, and that it names the license |
| provenance | `type: human` | AI tools mentioned in `nfo.txt` or the prod's `*.md` files; `models` listed |
| credits | `handles`, `group` | named in `nfo.txt` |
| SAUCE (textmode) | `title`, `handles`, `group` | the art file's SAUCE record, when it has one |
| method (textmode) | `method: hand` | share of shaped cells drawn as two-colour half-blocks (`▀ ▄`); 90 % or more is the fingerprint of a converter |

## Drift

Any mismatch between declared and observed is **drift**. It is posted as a PR comment and as
warnings in the run. Drift does not fail the build on its own — sometimes the declaration is
right and the heuristic is wrong — but it must be fixed or explained before merge.
**Errors** (invalid schema, missing entry, over the size budget) fail the build.

The detector itself is tested on every run against `tests/fixtures/prods/`, a deliberately
broken prod that must produce findings.

## Third-party assets

Assets that are not the creators' own (fonts, samples, engines) are listed in `nfo.txt` or the
prod's README with their license, and their license text travels with them
(e.g. `render/fonts/OFL-*.txt` in Crystalline Drop).

## AI music

AI-generated music is welcome, in any common format: MP3, OGG, FLAC, WAV or a tracker module.
Declare the tool in `models` (e.g. `Tool name — music generation`), and say in `notes` what
was generated and what you did yourself: prompts, arrangement, edits, mastering. Sharing your
prompts (e.g. in a `PROMPTS.md`) is optional, and always appreciated.

## AI output and rights

Check the terms of the tools you used. Some services only grant you rights to output made on a
paid plan, or keep rights themselves. Only release what you are allowed to release under the
license you declare, and say which tool and plan in `notes` when it matters.
