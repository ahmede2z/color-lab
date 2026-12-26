# ColorLab Stage 2: Recipes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Create, calculate, save, find, edit, duplicate and delete color formulations and printing-paste recipes, using a personal list of materials and suppliers.

**Architecture:** `shared/` holds record definitions, number reading, search and calculations with no screen or file code. One generic `RecordStore` saves every record type. The editor keeps typed text in a draft, and pure functions turn drafts into records.

**Tech Stack:** As stage 1.

**Spec:** `docs/superpowers/specs/2026-12-26-colorlab-design.md`, sections 4 to 8.

## Global Constraints

- Weights are stored in grams. Weights display to 2 decimals and shares to 3.
- Totals match within 0.01 g or 0.01%.
- Typed weights never change unless **Scale to batch** is pressed.
- Names and codes are stored exactly as typed.
- No invented materials, recipes or ingredient limits.
- Every screen works in Arabic and English.

## Decisions for this stage

- Target color and fabric are typed text until stage 3 adds their libraries. They are stored as `{ id: null, name }`, so stage 3 can link them without converting files.
- A comma in a number is refused with an explanation, because `1,500` could mean 1500 or 1.5.
- Changing from weights to percentages needs the total to match the batch, so the change cannot alter the recipe.
- A duplicate leaves the reference number and results blank, because those belong to the original.
- Every recipe save writes a version file now. Screens for viewing versions come in stage 3.
- A supplier name typed on a material is added to the supplier list when the material is saved.
- Material categories and paste types are open lists: choose a suggestion or type your own.

## Review Focus

1. Arabic digits, a comma, or letters in a quantity: read correctly or refused, never misread (Task 1).
2. Save pressed twice quickly: one record (Task 4).
3. The same recipe open in two tabs: the second save does not overwrite the first (Tasks 2 and 4).
4. A material renamed or deleted after use: saved recipes keep the original name (Tasks 2 and 4).
5. Leaving with unsaved work by menu, back button or closing the tab: asks first (Task 4).

---

### Task 1: Calculations, numbers and search

**Files:** Create `shared/numbers.ts`, `shared/calculate.ts`, `shared/search.ts` and a test beside each.

**Interfaces:**
- `readNumber(text: string): number | null` (`null` is blank, `NaN` is unreadable), `plainNumber(value: number, decimals?: number): string`
- `calculate({ entry, batch, fillKey, lines: { key, quantity }[] }): { lines: { key, weight, share }[]; totalWeight; totalShare; difference; status: 'empty' | 'open' | 'match' | 'mismatch' | 'overfilled' }`
- `searchKey(text: string): string`, `matches(query: string, fields: string[]): boolean`

- [ ] Write failing tests, implement, pass, commit.

### Task 2: Record storage

**Files:** Create `shared/records.ts`, `server/records.ts`, `server/records.test.ts`. Modify `server/app.ts`, `server/files.ts`.

**Interfaces:**
- `RecipeData`, `MaterialData`, `SupplierData`, `Stored<T> = T & { id; revision; createdAt; updatedAt }`, `collections`
- `RecordStore` with `list`, `get`, `create`, `update(id, revision, data)`, `remove(id)`, `listDeleted`, `restore(id)`
- `GET|POST /api/:collection`, `GET|PUT|DELETE /api/:collection/:id`, `GET /api/deleted`, `POST /api/deleted/:collection/:id/restore`

- [ ] Write failing tests, implement, pass, commit.

### Task 3: Materials, suppliers and deleted items

**Files:** Create `web/src/useLoad.ts`, `web/src/ui/*`, `web/src/pages/Materials.tsx`, `Material.tsx`, `Suppliers.tsx`, `Supplier.tsx`. Modify `Settings.tsx`, `App.tsx`, `strings.ts`. Test `e2e/materials.spec.ts`.

- [ ] Browser tests: add, find, edit, delete and restore a material; a new supplier typed on a material appears in suppliers; a repeated name shows a warning with a link; a failed save keeps typed text.

### Task 4: Recipe editor and library

**Files:** Create `web/src/recipe/draft.ts`, `draft.test.ts`, `web/src/pages/Recipe.tsx`, `Recipes.tsx`. Modify `Home.tsx`, `sections.ts`. Test `e2e/recipes.spec.ts`.

**Interfaces:**
- `toDraft`, `fromDraft`, `evaluate(draft)`, `switchEntry(draft, entry)`, `changeUnit(draft, unit)`, `scaleToBatch(draft)`

- [ ] Browser tests: PRD workflows B and E; each Review Focus line; library search and filters; both languages; 390 pixel width.

### Task 5: Finish

- [ ] Run every check, look at screenshots in both languages, update `README.md`, and rebuild and check the package.
