# ColorLab Stage 7: Core Records Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give ColorLab the records later stages need: the 16 paste systems, pigments and dyes as separate classes, and technical and color values that keep their source, on materials, fabrics, color references and paste systems.

**Architecture:** One new collection, `pasteSystems`, uses the existing `RecordStore`. Two shared shapes, `TechnicalValue` and `LabValue`, are lists inside records and share one editor. All new fields have defaults, so older files open without conversion; the data version rises to 3 so that ColorLab 0.2.0 refuses the new files instead of dropping fields it does not know.

**Tech Stack:** As before: Node.js 26, Fastify, Zod, React, Vitest, Playwright. No new dependencies.

**Spec:** `docs/PRD.md` sections 15.2 to 15.4, 15.6, 15.11 to 15.13, 18.2 to 18.4, 18.8, 18.9, 18.11 and 19.2, and [the roadmap](../specs/2026-12-26-prd-v3-roadmap.md).

## Global Constraints

- "The following Arabic labels are the approved category names and must be preserved exactly." Compare them with `docs/PRD.md` in a test.
- "Light and dark variants must not be assumed to behave identically." "ColorLab must not fabricate default formulations or ratios for any category."
- Pigments and dyes "must be separate, explicit material classes, not a single generic colorant type with a label".
- "Do not silently average or merge incompatible values." "Do not require fields that the user does not know."
- "It must not invent a missing code or silently map between C, TCX, and TPG."
- "Do not infer missing Pantone systems, Lab values, substrate data, or validation status."
- Every file written by 0.1.0 and 0.2.0 opens, and is not rewritten until the user saves it. `server/fixtures/data-v1` is never edited.
- Codes, names and numbers are saved exactly as typed. Only a record's name, code or title is required.
- Every interface text is in `en` and `ar`; help is Arabic with the English term; user text in `<bdi>`; every screen works at 390px. The menu keeps its 10 items.
- No internet requests by ColorLab, no AI, no Pantone data.

## Decisions for this stage

- **Pigment and Dye are categories** beside base, paste and auxiliary. The old category `colorant` stays valid, is labeled "Colorant (pigment or dye not chosen)" and is never changed by ColorLab.
- **Built-in paste systems are constants.** A record is saved only when the user first adds information to one. Its id is fixed per system, so two tabs cannot create two.
- **`transparent-water-based` stays** as a paste type beside the 16 and is still what a new paste recipe starts with, because it is the user's daily work. It is not converted.
- **Suitability is stored on the material** (`suitability` list), and the paste system's page shows it from there. It is not kept in two places.
- **Status is honest.** The user can choose official, measured, entered by me, imported or estimated. `calculated` and `validated` exist in the data, but only ColorLab may set them, and nothing does yet.
- **"Checked against its source"** (`confirmed`) starts off for every value. No PDF extraction is added.
- **Only Lab colors in this stage.** RGB, CMYK and swatch files come in stage 9, spectral data and Delta E in stage 10.
- **No calculation uses these values yet,** so choosing between conflicting values waits for the first calculation that needs one. This stage shows the conflict.
- Prediction status is fixed text on each system: record-keeping only. There is nothing to configure until stage 11.

## Review Focus

1. Values typed as ranges or in Arabic digits, such as `7–8` or `٧٫٢`: saved as typed, and `٧٫٢` does not conflict with `7.2` (Task 2).
2. A material changed from pigment to dye and back: details of both are kept (Task 3).
3. A source address such as `javascript:…` or plain text: shown as text, never a link (Task 4).
4. The same built-in system set up in two tabs: one record, and the second tab is told (Task 5).
5. The same number saved as Pantone C and TCX: both kept, no "already have" warning, never treated as equal (Task 6).

## Files

| File | Responsibility |
|---|---|
| `shared/sources.ts` | Source, technical value and Lab value schemas; conflict check |
| `shared/paste-systems.ts` | The 16 systems: codes, exact Arabic names, fixed ids; finding a recipe's system |
| `shared/records.ts` | New fields and the `pasteSystems` collection |
| `web/src/ui/Values.tsx` | Editor for technical values |
| `web/src/ui/LabValues.tsx` | Editor for Lab values |
| `web/src/ui/SourceFields.tsx` | Status and source fields, used by both editors and color references |
| `web/src/pages/PasteSystems.tsx` | List and page of paste systems |
| `web/src/ui/PasteSystemField.tsx` | Choosing a system in a recipe |

---

### Task 1: Data version 3

**Files:**
- Modify: `server/data-folder.ts`, `server/backup.ts`, `scripts/check-package.mjs`, `docs/data-format.md`
- Test: `server/data-folder.test.ts`, `server/backup.test.ts`, `server/start.test.ts`

**Interfaces:**
- Produces: `DATA_FORMAT = 3`. `BackupStore.holdsCurrentData()` is true only when that backup's own files are also complete.

- [ ] **Step 1: Write the failing tests** in `server/data-folder.test.ts`. A version 2 folder is the sample plus `format.json` holding `{ "version": 2 }`.
  - `work from version 0.2.0 is backed up once, then marked`: one `before-update` backup with `formatVersion: 2`, `readFormat` gives 3, every other file unchanged.
  - `a backup with a missing or changed file does not count as a copy of the work`: make a `manual` backup, damage one file in it, run `prepareData`; a new, complete `before-update` backup exists.
- [ ] **Step 2: Run** `npx vitest run server/data-folder.test.ts`. Expected: FAIL; the version stays 2 and no second backup is made.
- [ ] **Step 3: Implement.** Raise `DATA_FORMAT`. In `holdsCurrentData`, compare lists first, then read the files of a matching backup, so the normal case stays fast. Use the same check that `restore` uses.
- [ ] **Step 4: Replace the fixed 2** in existing tests and in `check-package.mjs` with 3 where they mean "current version". Change `newer data is refused` to use version 4.
- [ ] **Step 5: Run** `npm run typecheck; npm test`. Expected: PASS.
- [ ] **Step 6: Commit** "Raise the data version for the new records".

### Task 2: Record shapes

**Files:**
- Create: `shared/sources.ts`, `shared/sources.test.ts`, `shared/paste-systems.ts`, `shared/paste-systems.test.ts`
- Modify: `shared/records.ts`, `shared/links.ts`, `server/data-v1.test.ts`, and the callers of `createRecord` in `web/src/pages/Recipe.tsx`

**Interfaces:**
- Produces, in `shared/sources.ts`:

```ts
export const valueStatuses = ['official', 'measured', 'user-entered', 'imported', 'estimated', 'calculated', 'validated'] as const
export const chosenStatuses = ['official', 'measured', 'user-entered', 'imported', 'estimated'] as const   // what the user may choose
export type Source = {
  status: ValueStatus      // default 'user-entered'
  source: string; owner: string; reference: string; document: { id: string | null; name: string }
  url: string; edition: string; retrieved: string; rights: string; note: string
}
export type TechnicalValue = Source & {
  key: string; property: string; value: string; unit: string
  pasteType: string; fabric: { id: string | null; name: string }; process: string; confirmed: boolean
}
export type LabValue = Source & {
  key: string; space: 'lab'; l: string; a: string; b: string
  illuminant: string; observer: string; geometry: string; instrument: string; confirmed: boolean
}
export const properties = ['tinting-strength', 'density', 'solids', 'ph', 'viscosity', 'dosage', 'opacity', 'coverage', 'curing-temperature', 'curing-time'] as const
export const emptySource: () => Source
export const newTechnicalValue: () => TechnicalValue
export const newLabValue: () => LabValue
export function conflictingKeys(values: TechnicalValue[]): Set<string>
```

- Produces, in `shared/paste-systems.ts`:

```ts
export type BuiltInSystem = { code: string; id: string; ar: string }
export const builtInSystems: readonly BuiltInSystem[]     // 16, in the PRD's order
export function findSystem<T extends { id: string; code: string; name: string }>(
  recipe: { pasteType: string; pasteSystemId: string | null }, systems: T[]): T | undefined
```

- Codes, in order: `water-light`, `water-dark`, `plastic-light`, `plastic-dark`, `plastisol-light`, `plastisol-dark`, `water-foam-light`, `water-foam-dark`, `plastisol-foam-light`, `plastisol-foam-dark`, `rubber-light`, `rubber-dark`, `discharge-light`, `discharge-dark`, `foil`, `glitter`. Arabic names are copied from PRD 18.3. Each `id` is a random UUID made once and never changed.

- New fields in `shared/records.ts`, all with `.default(...)`:

| Schema | Fields |
|---|---|
| `materialSchema` | `manufacturer`, `shade`, `chemistry`, `colourIndex`: text. `available`, `approved`: boolean, false. `pigment: { dispersion, application, stability }`. `dye: { dyeClass, solubility, fibers, fixation, stability }`. `suitability: { pasteType, pasteSystemId, fit: 'suitable' \| 'unsuitable', note }[]`. `values: TechnicalValue[]`. `colors: LabValue[]` |
| `fabricSchema` | `colorGroup: '' \| 'white' \| 'off-white' \| 'grey' \| 'black' \| 'dyed' \| 'other'`. `construction`, `finish`, `lot`, `preparation`, `underbase`: text. `values`, `colors` |
| `referenceSchema` | `origin: Source`. `colors: LabValue[]` |
| `documentSchema` | `kind: '' \| 'tds' \| 'sds'` |
| `recipeSchema` | `pasteSystemId`: UUID or null |
| `pasteSystemSchema` (new collection `pasteSystems`) | `code`, `name` (required), `composition`, `appearance`, `process`, `curing`, `limits`, `notes`: text. `values` |

- `materialCategories` becomes `['pigment', 'dye', 'colorant', 'base', 'paste', 'auxiliary']`. `colorSystems` becomes `['pantone-c', 'pantone-tcx', 'pantone-tpg', 'pantone', 'standard', 'own']`. `linkableCollections` gains `pasteSystems`.
- `emptyMaterial()`, `emptyFabric()`, `emptyReference()`, `emptyPasteSystem()` return a complete new record with an empty name or code.

- [ ] **Step 1: Write the failing tests.**

```ts
// shared/paste-systems.test.ts
test('the 16 Arabic names are exactly those in the PRD', async () => {
  const prd = await readFile('docs/PRD.md', 'utf8')
  const section = prd.slice(prd.indexOf('## 18.3'), prd.indexOf('## 18.4'))
  const names = [...section.matchAll(/^\d+\. (.+)$/gm)].map((match) => match[1]!.trim())
  expect(names).toHaveLength(16)
  expect(builtInSystems.map((system) => system.ar)).toEqual(names)
})
test('codes and ids are unique, and ids are valid', () => {
  expect(new Set(builtInSystems.map((s) => s.code)).size).toBe(16)
  expect(new Set(builtInSystems.map((s) => z.uuid().parse(s.id))).size).toBe(16)
})
test('a system is found by id, then by code or name', () => {
  const own = { id: ownId, code: '', name: 'سيليكون' }
  const water = { id: waterId, code: 'water-light', name: 'عجينة مائية فواتح' }
  expect(findSystem({ pasteType: 'Old name', pasteSystemId: ownId }, [own, water])).toBe(own)
  expect(findSystem({ pasteType: 'water-light', pasteSystemId: null }, [own, water])).toBe(water)
  expect(findSystem({ pasteType: ' سيليكون', pasteSystemId: null }, [own, water])).toBe(own)
  expect(findSystem({ pasteType: '', pasteSystemId: null }, [own, water])).toBeUndefined()
})

// shared/sources.test.ts; value(change) is newTechnicalValue() with a key and the change
test('sources conflict only when they describe the same thing differently', () => {
  const ph = (key: string, text: string, change = {}) => value({ key, property: 'ph', value: text, ...change })
  expect(conflictingKeys([ph('a', '7.2'), ph('b', '٧٫٢')])).toEqual(new Set())
  expect(conflictingKeys([ph('a', '7.2'), ph('b', '8')])).toEqual(new Set(['a', 'b']))
  expect(conflictingKeys([ph('a', '7–8'), ph('b', '7–8 ')])).toEqual(new Set())
  expect(conflictingKeys([ph('a', '7.2'), ph('b', '8', { pasteType: 'rubber-dark' })])).toEqual(new Set())
  expect(conflictingKeys([ph('a', '1.2', { unit: 'g/cm³' }), ph('b', '1.2', { unit: 'kg/L' })])).toEqual(new Set(['a', 'b']))
})
```

- [ ] **Step 2: Run** `npx vitest run shared`. Expected: FAIL, modules not found.
- [ ] **Step 3: Implement.** Two values describe the same thing when `property`, `pasteType`, `fabric.name` and `process` match by `searchKey`. They agree when their units match by `searchKey` and either both values read as the same number (`readNumber`) or their texts match by `searchKey`.
- [ ] **Step 4: Extend `server/data-v1.test.ts`:** every sample record, after reading, has the new defaults; the material `أحمر 021` still has category `colorant`; the reference still has system `pantone`; reading changes no file on disk.
- [ ] **Step 5: Add a server test** in `server/records.test.ts`: a material with two conflicting values and a Lab value is saved and read back unchanged, including `٧٫٢`.
- [ ] **Step 6: Keep the app compiling.** Quick-add in `Recipe.tsx` uses the `empty…` functions. Every `Record<CollectionName, …>` and label table gets its new entry; Task 5 and Task 6 add their screens.
- [ ] **Step 7: Run** `npm run typecheck; npm test; npm run test:e2e`. Expected: PASS.
- [ ] **Step 8: Commit** "Add record shapes for paste systems, pigments, dyes and sources".

### Task 3: Pigments and dyes

**Files:**
- Modify: `web/src/pages/Material.tsx`, `web/src/pages/Materials.tsx`, `web/src/labels.ts`, `web/src/searchFields.ts`, `web/src/strings.ts`, `web/src/help.ts`
- Test: `e2e/materials.spec.ts`, `e2e/colors-fabrics.spec.ts` only if a label changed

**Interfaces:**
- Consumes: `materialSchema`, `emptyMaterial`, `materialCategories`.
- Produces: `roleFor('pigment')`, `roleFor('dye')` and `roleFor('colorant')` all give `'colorant'`.

- [ ] **Step 1: Write the failing browser tests** in `e2e/materials.spec.ts`:
  - `pigments and dyes have their own details`: a new material with category Pigment shows Dispersion and not Fixation; changed to Dye it shows Dye class, Solubility, Suitable fibers and Fixation and not Dispersion; saved values are under `pigment` and `dye`; changing the category back shows the first text again.
  - `an older colorant asks for its class and is not changed`: a material with category `colorant` shows "Colorant (pigment or dye not chosen)" and the hint; saving another field leaves `category` as `colorant`.
  - `materials can be found by class, Colour Index and stock`: the category filter lists Pigment and Dye; searching the Colour Index finds the material; the "Available and approved" filter hides the rest.
- [ ] **Step 2: Run** `npm run build; npx playwright test materials`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement.** The form has the present fields first, then "Available" and "Approved" check boxes, then a section named after the class with its fields. Manufacturer, shade, chemistry and Colour Index appear for pigments, dyes and old colorants. The category box suggests every category except `colorant`.
- [ ] **Step 4: Run** `npm run typecheck; npm run test:e2e`. Expected: PASS.
- [ ] **Step 5: Commit** "Keep pigments and dyes as separate classes".

### Task 4: Values with sources

**Files:**
- Create: `web/src/ui/Values.tsx`, `web/src/ui/LabValues.tsx`, `web/src/ui/SourceFields.tsx`, `e2e/values.spec.ts`
- Modify: `web/src/pages/Material.tsx`, `web/src/labels.ts`, `web/src/strings.ts`, `web/src/help.ts`, `web/src/styles.css`

**Interfaces:**
- Consumes: Task 2 types; `ChoiceField`, `readNumber`.
- Produces:

```ts
export function Values(props: { values: TechnicalValue[]; onChange(values: TechnicalValue[]): void; documents: Stored<DocumentData>[]; fabrics: Stored<FabricData>[]; pasteChoices: { value: string; label: string }[] }): ReactNode
export function LabValues(props: { values: LabValue[]; onChange(values: LabValue[]): void; documents: Stored<DocumentData>[] }): ReactNode
export function SourceFields(props: { value: Source; onChange(part: Partial<Source>): void; documents: Stored<DocumentData>[] }): ReactNode
export const valueErrors: (values: TechnicalValue[], colors: LabValue[]) => StringKey[]   // for RecordHeader's errors
export const webAddress: (text: string) => string | null   // the address when it is http or https, otherwise null
```

- [ ] **Step 1: Write the failing browser tests** in `e2e/values.spec.ts`, on a material:
  - `a value keeps its source and is saved as typed`: add pH `٧٫٢` with status Official, source `Delta TDS`, a linked document and rights text; the saved record holds the same text; the document name is a link.
  - `two sources that disagree are both shown`: add pH `8` from another source; both rows show `sourcesDisagree`; nothing is averaged; removing one clears the note.
  - `a value starts unchecked`: "Not checked yet" shows until "Checked against its source" is ticked.
  - `only web addresses become links`: `https://example.com/tds` is a link with `rel="noreferrer"` that opens a new tab; `javascript:alert(1)` and `see binder 3` are plain text.
  - `an unclear Lab number stops saving`: L `5o` gives the error and nothing is saved; `52.3`, `-12`, `٤٫٥` saves as typed.
  - `values fit a narrow window`: no sideways scrolling at 390px, in Arabic.
- [ ] **Step 2: Run** `npm run build; npx playwright test values`. Expected: FAIL.
- [ ] **Step 3: Implement.** Each value is a card: property, value, unit, status and "checked" in view; source, owner, reference, document, address, edition, date retrieved, rights, applies to (paste system, fabric, process) and note inside a `<details>` titled "Source and conditions". A closed card shows the status and source in one line. The property box suggests the ten properties and accepts anything. A value without a property or without a value stops saving; an entirely empty card is dropped on save.
- [ ] **Step 4: Run** `npm run typecheck; npm run test:e2e`. Expected: PASS.
- [ ] **Step 5: Commit** "Keep the source and status of technical values".

### Task 5: Paste systems

**Files:**
- Create: `web/src/pages/PasteSystems.tsx`, `web/src/ui/PasteSystemField.tsx`, `e2e/paste-systems.spec.ts`
- Modify: `server/records.ts`, `server/record-routes.ts`, `server/records.test.ts`, `web/src/App.tsx`, `web/src/pages/Recipe.tsx`, `web/src/pages/Recipes.tsx`, `web/src/pages/Material.tsx`, `web/src/pages/Search.tsx`, `web/src/ui/useRecordForm.tsx`, `web/src/labels.ts`, `web/src/searchFields.ts`, `web/src/strings.ts`, `web/src/help.ts`, `e2e/recipes.spec.ts`

**Interfaces:**
- Consumes: `builtInSystems`, `findSystem`, `Values`, `DocumentPanel`.
- Produces: routes `/paste/systems`, `/paste/systems/new` and `/paste/systems/:id`, where `:id` is a built-in code or a record id. `pasteLabel(t, value)` keeps its signature and covers the 16 codes through new text keys; a unit test checks that their Arabic texts equal `builtInSystems[].ar`. `RecordHeader` gets `canDelete?: boolean`, default true.

- [ ] **Step 1: Write the failing server tests** in `server/records.test.ts`:
  - `creating a record that already exists is refused`: `create(data, id)` twice with one id gives `ConflictError` and the first record is unchanged.
  - `a built-in paste system gets its fixed id`: `POST /api/pasteSystems` with code `foil` answers with the id from `builtInSystems`; a second one answers 409; an unknown code answers 400; an empty code gets a new id.
- [ ] **Step 2: Run** `npx vitest run server/records.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement the server part.** `RecordStore.create` refuses an id whose file exists. The route for `pasteSystems` passes the fixed id.
- [ ] **Step 4: Write the failing browser tests** in `e2e/paste-systems.spec.ts`:
  - `all 16 systems are listed and light and dark are separate`: 16 rows with the exact Arabic names in Arabic; saving curing text for `water-light` leaves `water-dark` empty.
  - `the user can add a system and use it in a recipe`: add `سيليكون`, choose it in a new paste recipe, save; the recipe has `pasteType` `سيليكون` and its `pasteSystemId`; renaming the system leaves the recipe's text unchanged and the recipe still appears on the system's page.
  - `two tabs cannot set up the same system twice`: open `foil` in two tabs, save both; one record exists and the second tab shows the "another tab" message with its text still there.
  - `a system shows its materials and documents`: a material marked suitable appears under Suitable, one marked unsuitable under Unsuitable, each with its note; a connected document is listed.
  - `every system says record-keeping only`: the `predictionNone` text is on the page.
  - `another type can still be typed in a recipe`: "Another type…" opens a text box; `Silicone test` is saved as typed.
  - `systems fit a narrow window`, in Arabic.
- [ ] **Step 5: Run** `npm run build; npx playwright test paste-systems`. Expected: FAIL.
- [ ] **Step 6: Implement the screens.** `/paste` gets tabs like `MaterialTabs`: Recipes and Paste systems. `PasteSystemField` is a `<select>` with the 16 systems, `transparent-water-based`, the user's own systems, the recipe's present text if it is none of these, and "Another type…". A built-in record saves the Arabic name in `name`; screens show the name for the current language. Built-in systems have no Delete button. The material form gets "Suitable paste systems": system, suitable or unsuitable, and a note.
- [ ] **Step 7: Update `e2e/recipes.spec.ts`** where it reads the paste type as a text box: check the selected option's text instead. The saved values it expects do not change.
- [ ] **Step 8: Run** `npm run typecheck; npm test; npm run test:e2e`. Expected: PASS, with the menu still at 10 items.
- [ ] **Step 9: Commit** "Add the 16 paste systems and the user's own".

### Task 6: Fabrics and color references

**Files:**
- Modify: `web/src/pages/Fabrics.tsx`, `web/src/pages/References.tsx`, `web/src/labels.ts`, `web/src/searchFields.ts`, `web/src/strings.ts`, `web/src/help.ts`
- Test: `e2e/colors-fabrics.spec.ts`

**Interfaces:**
- Consumes: `LabValues`, `Values`, `SourceFields`.
- Produces: `suggestedSystem(code: string): 'pantone-c' | 'pantone-tcx' | 'pantone-tpg' | null` in `shared/links.ts`, with unit tests: `PANTONE 021 C`, `19-4052 tcx`, `19-4052 TPG` and `021` → null, `Magic` → null.

- [ ] **Step 1: Write the failing tests:** `suggestedSystem` in `shared/links.test.ts`, and in `e2e/colors-fabrics.spec.ts`:
  - `a Pantone code asks for its system and never chooses it`: typing `PANTONE 021 C` keeps "Pantone (system not chosen)", shows the question and a "Use Pantone C" button; saving without pressing keeps `pantone`; pressing it saves `pantone-c`; the code text is unchanged.
  - `the same number in two systems is not a repeat`: `19-4052` saved as TCX, then entered as TPG: no warning. Entered again as TCX: warning.
  - `an older Pantone reference is not changed`: a `pantone` record still opens as "Pantone (system not chosen)" after another field is saved.
  - `a reference keeps its source and rights`, and `measured and estimated fabric colors are labeled differently`: two Lab values on one fabric, one Measured and one Estimated, each with its label.
  - `a fabric keeps its color group, lot and finish`, and is found by its lot in search.
- [ ] **Step 2: Run** `npx vitest run shared/links.test.ts; npm run build; npx playwright test colors-fabrics`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement.** The button appears only while the system is `pantone` and the code ends in a known suffix. The repeat check compares code and system, and also warns when either one is the unchosen `pantone`. Both screens keep the note that on-screen colors are approximate.
- [ ] **Step 4: Run** `npm run typecheck; npm run test:e2e`. Expected: PASS.
- [ ] **Step 5: Commit** "Record Pantone systems, color sources and fabric details".

### Task 7: Documents and the uncalibrated label

**Files:**
- Modify: `web/src/pages/Document.tsx`, `web/src/pages/Documents.tsx`, `web/src/ui/DocumentPanel.tsx`, `web/src/pages/Recipe.tsx`, `web/src/pages/Version.tsx`, `web/src/searchFields.ts`, `web/src/strings.ts`, `web/src/help.ts`, `server/documents.ts`
- Test: `e2e/documents.spec.ts`, `e2e/recipes.spec.ts`

- [ ] **Step 1: Write the failing browser tests:**
  - `a document is marked as TDS or SDS`: choose SDS, save; the list shows and filters by it; the panel on a connected material shows it.
  - `a document connects to a paste system` from the document's own page.
  - `a recipe says it is not calibrated`: a recipe from 0.1.0 and a new one both show `manualRecipe`, also on an old version's page.
- [ ] **Step 2: Run** `npm run build; npx playwright test documents recipes`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement.** The kind is a plain `<select>`: not chosen, TDS, SDS. The recipe label is fixed text; no field is stored, because every recipe is entered by hand until stage 11.
- [ ] **Step 4: Run** `npm run typecheck; npm test; npm run test:e2e`. Expected: PASS.
- [ ] **Step 5: Commit** "Mark data sheets by kind and recipes as uncalibrated".

### Task 8: Finish

**Files:**
- Create: `server/fixtures/data-v3/**`, `server/data-v3.test.ts`
- Modify: `e2e/arabic.spec.ts`, `scripts/check-package.mjs`, `docs/data-format.md`, `docs/prd-check.md`, `docs/superpowers/specs/2026-12-26-prd-v3-roadmap.md`, `README.md`, `CLAUDE.md`, `launcher/READ ME FIRST.txt` only if something in it became wrong

- [ ] **Step 1: Extend the Arabic workflow test** with: a pigment with one sourced value, a paste system with curing text, and a reference with its Pantone system.
- [ ] **Step 2: Make the version 3 sample** through the API, as `data-v1` was made: one record of each collection using every new field, a built-in and an own paste system, conflicting values, and an old `colorant` and `pantone` record. Test that it opens completely. It is not edited after this stage is released.
- [ ] **Step 3: Extend `check-package.mjs`:** the update from the 0.1.0 sample ends at version 3 with every record loading, and a pigment with a value is saved and read back.
- [ ] **Step 4: Update the documents.** `data-format.md` describes sources, values, paste systems, fixed ids and version 3. `prd-check.md` names the real tests. `CLAUDE.md` gains `shared/sources.ts`, the paste-system rules and the version 3 sample.
- [ ] **Step 5: Look at** every changed screen in both languages, wide and at 390px.
- [ ] **Step 6: Run** `npm run typecheck`, `npm test`, `npm run test:e2e`, `npm run package` and `npm run check:package`. Expected: all PASS.
- [ ] **Step 7: Commit** "Check updating to version 3 and describe the new records".

Publishing is a separate step for the owner. Do not publish before Task 8: data version 3 must not change once users have it.

## Texts

Exact for these. Others follow the same style. All Arabic needs the owner's review.

| Key | English | Arabic |
|---|---|---|
| `categoryPigment` | Pigment | بيجمنت |
| `categoryDye` | Dye | صبغة |
| `categoryColorant` | Colorant (pigment or dye not chosen) | ملوّن (لم يُحدد: بيجمنت أم صبغة) |
| `chooseClass` | Choose Pigment or Dye when you know it. ColorLab does not guess. | اختر بيجمنت أو صبغة عندما تعرف النوع. لن يخمّن ColorLab ذلك. |
| `available` | Available now | متوفرة الآن |
| `approved` | Approved for use | معتمدة للاستخدام |
| `pasteSystems` | Paste systems | أنظمة العجائن |
| `anotherType` | Another type… | نوع آخر… |
| `predictionNone` | Record-keeping only. ColorLab does not predict colors for this system. | للتسجيل فقط. لا يتوقع ColorLab الألوان لهذا النظام. |
| `manualRecipe` | Entered by hand, not calibrated | مُدخلة يدويًا وغير معايرة |
| `technicalValues` | Technical values | القيم الفنية |
| `labValues` | Lab color values | قيم اللون Lab |
| `sourceDetails` | Source and conditions | المصدر والشروط |
| `sourcesDisagree` | These sources differ or use different units. Check which one applies to your work. | هذه المصادر مختلفة أو تستخدم وحدات مختلفة. تأكد أيها ينطبق على عملك. |
| `confirmed` | Checked against its source | تمت مراجعتها مع المصدر |
| `notConfirmed` | Not checked yet | لم تُراجع بعد |
| `statusOfficial` | Official | رسمية |
| `statusMeasured` | Measured | مقاسة |
| `statusEntered` | Entered by me | أدخلتها بنفسي |
| `statusImported` | Imported | مستوردة |
| `statusEstimated` | Estimated | تقديرية |
| `statusCalculated` | Calculated | محسوبة |
| `statusValidated` | Validated by trials | مثبتة بالتجارب |
| `usageRights` | Usage rights | حقوق الاستخدام |
| `systemPantone` | Pantone (system not chosen) | Pantone (لم يُحدد النظام) |
| `systemPantoneC` | Pantone C (Solid Coated) | Pantone C (Solid Coated) |
| `systemPantoneTcx` | Pantone TCX (Cotton) | Pantone TCX (Cotton) |
| `systemPantoneTpg` | Pantone TPG (Paper) | Pantone TPG (Paper) |
| `whichPantone` | Which Pantone system is this code from? The systems are not interchangeable. | من أي نظام Pantone هذا الكود؟ الأنظمة ليست بديلة عن بعضها. |
| `useSystem` | Use {name} | استخدم {name} |

English names of the 16 systems, proposed: Water-based paste (light), Water-based paste (dark), Plastic paste (light / dark), Plastisol paste (light / dark), Water-based foam paste (light / dark), Plastisol foam paste (light / dark), Rubber paste (light / dark), Discharge paste (light / dark), Foil paste, Glitter paste. "Light" and "dark" stay this short because the PRD does not say whether they mean the fabric or the shade.
