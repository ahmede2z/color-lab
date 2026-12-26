# ColorLab Stage 1: Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A folder that opens ColorLab with a double-click on Windows, plays the welcome, shows Home, and remembers the chosen language in a file.

**Architecture:** One npm package. `server/` is a Fastify helper that reads and writes `data/` and serves the built screens. `web/` is a Vite React app. `shared/` holds the zod record definitions used by both. A packaging script bundles the helper into one file next to its own `node.exe`.

**Tech Stack:** TypeScript, React, React Router, Vite, Fastify, zod, Vitest, Playwright (using installed Edge), esbuild.

**Spec:** `docs/superpowers/specs/2026-12-26-colorlab-design.md`

## Global Constraints

- Windows; nothing to install; no internet connection while running.
- The welcome lasts exactly four seconds, including the transition to Home, with no click.
- Exact copy in both languages: "Welcome to ColorLab" and "Eng Abdelrahman Sayed".
- First launch is Arabic (right-to-left). The choice is remembered.
- The helper listens on `127.0.0.1` only and rejects requests from other websites.
- A damaged file is reported by name and left untouched.
- `data/` is never committed. The PRD is the only source of business rules.

## Review Focus

1. The folder path contains spaces and Arabic letters: it still starts (Task 5).
2. The starter is double-clicked twice: the running copy opens; no second copy starts (Task 3).
3. `settings.json` is damaged: the app opens, names the file, and does not overwrite it (Tasks 1 and 4).
4. The starter is run from inside the zip: it explains that the folder must be extracted (Task 5).
5. The usual port is taken by another program: ColorLab uses the next one (Task 3).

## Build order after this plan

Stages 2 to 5 follow section 10 of the spec. Each gets its own plan when it starts.

---

### Task 1: Project setup and safe settings file

**Files:** Create `package.json`, `tsconfig.json`, `vite.config.ts`, `.gitignore`, `.gitattributes`, `shared/settings.ts`, `server/files.ts`, `server/settings.ts`. Test `server/files.test.ts`, `server/settings.test.ts`.

**Interfaces:**
- Produces: `settingsSchema`, `type Settings = { formatVersion: 1; revision: number; language: 'ar' | 'en' }`, `defaultSettings` (revision 0, `ar`)
- Produces: `writeJsonAtomic(path: string, value: unknown): Promise<void>`, `readJson<T>(path, schema): Promise<T | null>`, `class DamagedFileError { fileName: string }`
- Produces: `class SettingsStore(dataDir)` with `read(): Promise<{ settings: Settings; damagedFile: string | null }>` and `update(change: { revision: number; language: 'ar' | 'en' }): Promise<Settings>`; `class ConflictError`

- [ ] Write failing tests: a written file reads back and no temporary file remains; a missing file returns `null`; broken JSON and wrong-shape JSON both throw `DamagedFileError` with the file name; first read returns the defaults; update increments `revision`; a stale revision throws `ConflictError`; two simultaneous updates with one revision give exactly one success; update on a damaged file throws and its bytes are unchanged.
- [ ] Run `npx vitest run server`. Expected: FAIL, modules missing.
- [ ] Implement. Write to a uniquely named temporary file in the same folder, flush, then rename. Queue updates inside `SettingsStore`.
- [ ] Run again. Expected: PASS. Commit.

### Task 2: Local helper

**Files:** Create `server/app.ts`. Test `server/app.test.ts`.

**Interfaces:**
- Consumes: `SettingsStore`
- Produces: `buildApp(options: { dataDir: string; webDir?: string; allowedOrigins?: string[] }): FastifyInstance` and `instanceId(dataDir: string): string`
- Routes: `GET /api/health` gives `{ app: 'ColorLab', instance }`; `GET /api/settings` gives `{ settings, damagedFile, dataDir }`; `PUT /api/settings` gives `Settings`

- [ ] Write failing tests using `app.inject`: settings round trip; invalid language gives 400; stale revision gives 409 `conflict`; damaged file gives 409 `damaged` with `fileName`; `Host: evil.example` gives 403; `Origin: https://evil.example` gives 403; an unknown `/api` path gives 404 JSON; `/recipes` returns `index.html`.
- [ ] Run and confirm FAIL. Implement. Run and confirm PASS. Commit.

### Task 3: Starting and finding the running copy

**Files:** Create `server/start.ts`, `server/main.ts`. Test `server/start.test.ts`.

**Interfaces:**
- Consumes: `buildApp`, `instanceId`
- Produces: `start(options: { dataDir; webDir?; ports: number[]; allowedOrigins? }): Promise<{ url: string; alreadyRunning: boolean; close(): Promise<void> }>`
- `main.ts` uses ports 4785 to 4794, opens `<url>/?launch=1`, and skips opening the browser when `COLORLAB_NO_BROWSER=1`

- [ ] Write failing tests: a busy first port selects the second; a second start with the same `dataDir` returns the first URL and `alreadyRunning: true`; a different `dataDir` starts its own copy; all ports busy rejects with a clear message.
- [ ] Run and confirm FAIL. Implement by checking `/api/health` on every port before listening. Run and confirm PASS. Commit.

### Task 4: Screens, languages and welcome

**Files:** Create `web/index.html`, `web/src/main.tsx`, `App.tsx`, `i18n.tsx`, `strings.ts`, `api.ts`, `sections.ts`, `Welcome.tsx`, `Logo.tsx`, `Layout.tsx`, `pages/Home.tsx`, `pages/Settings.tsx`, `pages/Upcoming.tsx`, `styles.css`. Test `e2e/foundation.spec.ts`, `playwright.config.ts`.

**Interfaces:**
- Consumes: the routes from Task 2
- Produces: `useI18n(): { language, setLanguage(l): Promise<void>, t(key: StringKey): string }`; `sections` with path, icon, text keys, group and stage number

- [ ] Write failing browser tests: first launch is `dir="rtl"`; switching to English gives `dir="ltr"` and survives a reload; the welcome shows both exact lines and is removed 4000 ms after it starts (allow 150 ms of measuring error); a reload does not replay it; every menu item opens a page with a matching heading; a damaged settings file shows its name; a failed save keeps the chosen language on screen and shows a message; no request leaves the local address; there is no sideways scrolling at 1280 and 390 pixels wide.
- [ ] Run and confirm FAIL. Implement. Sections from later stages say plainly that they are not built yet.
- [ ] Run and confirm PASS. Check Arabic and English screenshots by eye. Commit.

### Task 5: Windows folder

**Files:** Create `launcher/Start ColorLab.cmd`, `launcher/READ ME FIRST.txt`, `scripts/package.mjs`, `scripts/check-package.mjs`. Modify `README.md`.

**Interfaces:**
- Consumes: `server/main.ts`, which finds `web` beside itself and `data` beside `app`
- Produces: `npm run package` creates `release/ColorLab/` and `release/ColorLab.zip`; `npm run check:package` tests it

- [ ] Write the check: copy the folder to a path containing spaces and Arabic letters, run the starter with Node.js removed from `PATH`, wait for `/api/health`, load the page, save a language, confirm `data/settings.json` exists, then stop it. Also confirm the starter without `app` prints the "extract" message.
- [ ] Run and confirm FAIL. Implement. Pin one Node.js LTS version and verify it against the published SHA-256. Never include `data` contents.
- [ ] Run and confirm PASS. Document the commands in `README.md`. Commit.
