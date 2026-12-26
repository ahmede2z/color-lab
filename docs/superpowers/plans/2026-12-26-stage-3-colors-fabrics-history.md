# ColorLab Stage 3: Colors, Fabrics and History Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Connect recipes to saved colors and fabrics, record fabric adjustments, and let the user view, reuse and compare earlier versions.

**Architecture:** Two more record types use the existing `RecordStore`. Comparison is a pure function in `shared/`. Versions already on disk are read through one new address.

**Tech Stack:** As stage 2.

**Spec:** `docs/superpowers/specs/2026-12-26-colorlab-design.md`, sections 4, 6 and 8. PRD 5.2, 5.4, 5.8 and workflows A and C.

## Global Constraints

- Codes are stored exactly as typed. An on-screen color is always labeled approximate.
- An adjustment is a record of what happened, never a prediction.
- Originals never change when a copy or adjustment is made.
- Stage 2 recipe files open without conversion.

## Decisions for this stage

- A recipe whose typed target or fabric matches a saved one is shown as connected. The link is stored the next time that recipe is saved; the typed text stays the same.
- An adjusted recipe stores the fabric it came from, what changed and why. The observed result goes in its practical results, so it is not kept in two places.
- Comparison matches ingredients by material, then by name. Two different saved materials with the same name are never matched.
- A version file newer than the current recipe comes from an interrupted save and is not listed.

## Review Focus

1. A recipe file from stage 2 opens, saves and lists normally (Task 1).
2. The original of a copy is deleted: the copy still opens and names it (Task 3).
3. The same ingredient appears twice in a recipe: comparison keeps both rows (Task 1).
4. A color code typed with different case or spacing: found, with a warning about the repeat (Task 2).
5. A damaged version file: named, while other versions still open (Task 1).

---

### Task 1: Records, versions and comparison

**Files:** Create `shared/compare.ts`, `shared/links.ts` and tests. Modify `shared/records.ts`, `server/records.ts`, `server/record-routes.ts`.

**Interfaces:**
- `ReferenceData`, `FabricData`, `RecipeData.adjustment: { fromFabric; change; reason } | null`, `recordTitle(record)`
- `compareRecipes(a, b): { rows: CompareRow[]; totals; fields }`, `findLinked(link, records)`
- `GET /api/recipes/:id/versions`

- [ ] Write failing tests, implement, pass, commit.

### Task 2: Color references, fabrics and adjustments

**Files:** Create `web/src/pages/References.tsx`, `Fabrics.tsx`, `web/src/ui/LinkField.tsx`, `ColorField.tsx`, `useSupplierField.ts`. Modify `Recipe.tsx`, `Material.tsx`, `draft.ts`. Test `e2e/colors-fabrics.spec.ts`.

- [ ] Browser tests for workflows A and C, repeated codes, and stage 2 recipes with typed text.

### Task 3: Versions, comparison and history

**Files:** Create `web/src/pages/Version.tsx`, `Compare.tsx`, `History.tsx`. Test `e2e/history.spec.ts`.

- [ ] Browser tests: view an old version, start a new recipe from it, compare, history filters, deleted original.

### Task 4: Finish

- [ ] Run every check, look at screenshots in both languages, update `README.md`, rebuild and check the package.
