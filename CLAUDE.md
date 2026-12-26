# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

ColorLab is a local web app for textile color and printing-paste recipes. It is delivered as a Windows folder to a user who is not a programmer: they double-click a starter and work in the browser, with nothing installed and no internet.

`docs/PRD.md` is the source of truth for behavior and wins over `docs/superpowers/specs/2026-12-26-colorlab-design.md`, which records the design decisions. `docs/prd-check.md` maps each requirement to its screen and test.

## Commands

Requires Node.js 26, and Microsoft Edge for the browser tests. There is no linter.

```powershell
npm run dev              # helper on 127.0.0.1:4795 and Vite on 127.0.0.1:5173, data in ./data
npm run typecheck
npm test                 # Vitest: shared/, server/ and web/src/
npm run test:e2e         # builds, then runs Playwright in Edge
npm run package          # release/ColorLab/ and release/ColorLab.zip
npm run check:package    # tests that ZIP; does not rebuild it
```

One test:

```powershell
npx vitest run shared/calculate.test.ts -t "part of the name"
npx playwright test recipes -g "workflow B"
```

Browser tests serve `dist/web`, so run `npm run build` first when calling Playwright directly, or they test the previous build. `npm run package` needs internet to fetch the Node.js license, and `node.exe` the first time.

## Architecture

Three parts, joined by the types in `shared/`:

- **`shared/`** has no I/O: Zod schemas for every record (`records.ts`), calculations, number reading, search matching and comparison. Both sides import it.
- **`server/`** is a Fastify helper that saves files. It listens only on 127.0.0.1 and rejects other `Host` and `Origin` values, so a website cannot reach it.
- **`web/`** is the React app. In the package, the helper serves it from `app/web`.

Imports use real `.ts`/`.tsx` extensions.

### Records and files

`collections` in `shared/records.ts` drives the API routes, the stores and the client types. `RecordStore` (`server/records.ts`) handles every collection:

- Most records are `data/<collection>/<id>.json`. Recipes are folders with `current.json` and `versions/0001.json`…; documents are folders with `record.json` and `files/`.
- Each record has a `revision`. An update must send the revision it was based on, or it gets a 409, so another tab's work is never overwritten.
- Writes go to a temporary file and are then renamed (`server/files.ts`). For recipes the version is written before `current.json`.
- Deleting moves the record to `data/deleted/`. Nothing is permanently deleted.
- A file that does not match its schema is reported in `damagedFiles` and left alone; the other records still load. The user's existing files must stay readable, so a new schema field needs a `.default(...)`, as `adjustment` has.

Documents replace the generic create route with raw-body uploads (`server/documents.ts`). Their `files` list is changed only by the helper; edits from the client keep the saved list.

### Protecting work

- `data/format.json` holds the version of the data folder (`DATA_FORMAT` in `server/data-folder.ts`); without it the version is 1. Older data is backed up before it is marked, and newer data is refused.
- Backups are checked copies of `data/` in `data-backups/`, beside it. They are never deleted automatically. `docs/data-format.md` describes them and the export file.
- `server/gate.ts` lets API requests run together, and a backup or restore only alone. New `/api/` routes go through it; a route that runs as exclusive work must be listed in `outside`, or it waits for itself.

### Recipes

- Weights are always stored in grams. `unit` only affects display.
- `entry` says whether quantities are weights or percentages. `fillKey` names the one ingredient that takes the remainder.
- While editing, `web/src/recipe/draft.ts` keeps quantities as typed text, including Arabic digits. `evaluate` separates errors, which stop saving, from warnings, which the user can accept.
- Links to materials, colors and fabrics keep a copy of the name (`{ id, name }`), so renaming or deleting the original does not change old recipes.
- `origin` is the exact version a recipe was copied from. `adjustment` marks a copy made for another fabric.

### Web patterns

- `useRecordForm` with `RecordHeader` provides saving, deleting, conflict messages and the unsaved-work question for every record screen.
- Filters live in the page address through `useFilters`. Use it or `useAddressValue` for anything typed into the address: reading `useSearchParams` directly loses letters on slow computers, because the address updates after the input.
- `searchFields.ts` defines what each record can be found by, for both the lists and the search across everything.
- Built-in categories and paste types are saved as codes and translated in `labels.ts`. Anything else the user types is saved as is.

## Rules from the PRD and the owner

- No AI and no internet requests at runtime. A browser test checks this.
- Save codes, names and numbers exactly as typed. Switching language never changes saved values.
- Never alter an original when making a variation.
- Show calculated values differently from entered ones, and never present an estimate or an on-screen color as a guaranteed match.
- Arabic (right to left) is the default. Add every interface text to both `en` and `ar` in `web/src/strings.ts`; the types enforce it. Explanations in `help.ts` are always Arabic with the English term.
- Wrap user text in `<bdi>`, and wrap names inside translated sentences in `\u2068…\u2069`, or mixed Arabic and English appears in the wrong order.
- Every screen must work at 390px wide.
- Do not invent business rules. The Pantone library is licensed and must not be added.

## Tests

Each browser test starts its own helper with an empty data folder (`e2e/setup.ts`). GitHub's computers are slow, so wait for something only the next screen has before using it. `CI=1` turns on the longer time limits used there.

`server/fixtures/data-v1` is a data folder made by version 0.1.0. Never edit it: tests and the package check work on copies.

Playwright screenshots draw Edge's PDF viewer in the wrong place or blank. That is a screenshot fault, not an app fault.

## Release

1. Create a draft release on GitHub with a new tag.
2. Run the **Release ZIP** workflow with that tag. It runs every check on Windows and attaches `ColorLab.zip`.
3. Publish the draft.

`npm run package` replaces only `app/`, the starter and the read-me file, never `data/`. The user updates the same way, by replacing `app/`. It also collects license notices for everything bundled, and stops if one is missing.

`site/` is the public page, in Arabic and in `en/`. A change to it on `main` is published to GitHub Pages. Its download button always points to the latest release.
