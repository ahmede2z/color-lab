# ColorLab Stage 5: Finish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** One search box for everything, short Arabic explanations, a preparation sheet, and a recorded check against the PRD.

**Spec:** `docs/superpowers/specs/2026-12-26-colorlab-design.md`, sections 4 and 8. PRD 3.3, 4.2, 5.3, 8 and 13.

## Decisions for this stage

- The search box in the top bar opens its results when Enter is pressed, so typing in it never interrupts unsaved work. On the results screen it updates while typing.
- Search in each list and search across everything use the same fields.
- Explanations are always in Arabic and include the English term, in either interface language (PRD 3.3).
- The preparation sheet shows one saved version. Its tick boxes help while mixing and are not saved.

## Review Focus

1. Searching while a recipe has unsaved changes: asks first (Task 1).
2. An explanation near the edge of the window stays fully visible (Task 2).
3. A recipe without weights, or whose total does not match: the sheet says so (Task 3).
4. Printing hides the menus and keeps the table as a table (Task 3).
5. One damaged file does not stop search from showing the rest (Task 1).

### Task 1: Search

- [ ] Create `web/src/searchFields.ts`, `web/src/pages/Search.tsx`; use the shared fields in every list. Browser tests in `e2e/finish.spec.ts`.

### Task 2: Help

- [ ] Create `web/src/help.ts`, `web/src/ui/Help.tsx`; add to section titles and technical fields. Browser tests.

### Task 3: Preparation sheet

- [ ] Create `web/src/pages/PreparationSheet.tsx` and print styles. Browser tests.

### Task 4: PRD check

- [ ] Run workflows A to E in Arabic in `e2e/arabic.spec.ts`. Record each PRD section 13 item and its evidence in `docs/prd-check.md`. Rebuild and check the package.
