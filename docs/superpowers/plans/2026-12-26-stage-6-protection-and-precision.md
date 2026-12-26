# ColorLab Stage 6: Protection and Precision Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make small doses always correct, and protect the client's existing work with backup, restore, export and a versioned data folder before later stages change saved records.

**Architecture:** Backups are verified copies of the whole data folder, kept beside it. `format.json` records the data version; an older folder is backed up before ColorLab uses it. A gate stops all other requests while a backup or restore runs. Precision fixes stay in `format.ts`, `draft.ts` and `calculate.ts`.

**Tech Stack:** As before: Node.js 26, Fastify, Zod, React, Vitest, Playwright. No new dependencies.

**Spec:** Client PRD v3.0, sections 15.9, 15.16, 18.14, 18.15 and 19.1, and [the roadmap](../specs/2026-12-26-prd-v3-roadmap.md).

## Global Constraints

- "Never display a meaningful non-zero dose as 0.00 g solely due to display rounding."
- "Never silently change or normalize other ingredients."
- "Back up before any migration or upgrade." "Preserve uploaded documents and their links." "Avoid silent destructive changes."
- Runs on Windows with nothing to install and no internet.
- Every interface text is in both `en` and `ar`. Screens work at 390px.
- Every file written by v0.1.0 opens unchanged. No record schema changes in this stage.
- Commit messages follow the repository's style, such as "Send test keys strictly in order".

## Decisions for this stage

- Backups are ordinary folders in `data-backups/`, beside `data/`, so they can be read and copied without ColorLab and survive replacing `app/`.
- Data without `format.json` is version 1. This stage writes version 2. The records themselves are the same, so there is no conversion step. A converter is added only when a later stage needs one.
- Backups are never deleted automatically. The screen shows each one's size.
- v0.1.0 cannot recognize newer data. The read-me file tells the user not to return to an older `app`.
- A restore replaces everything, including deleted items. The state before it is backed up first, so it can be undone.

## Review Focus

1. Power is lost halfway through a restore: the next start finds a complete data folder (Task 3).
2. A backup was edited or partly deleted by hand: restore refuses it and current work is untouched (Task 3).
3. A record is already damaged when a backup is made: the backup still succeeds and keeps that file as it is (Task 3).
4. A document is still being read when a restore starts: the restore waits, then succeeds (Task 4).
5. Another tab is open during a restore: it says the work was replaced before the user saves over it (Task 5).

## Files

| File | Responsibility |
|---|---|
| `server/fixtures/data-v1/` | A data folder made by v0.1.0, never edited |
| `shared/numbers.ts` | `decimalsFor`: how many decimals keep a small number meaningful |
| `server/backup.ts` | Make, list, verify and restore backups |
| `server/data-folder.ts` | Data version, upgrade on start, recovery after an interrupted restore |
| `server/gate.ts` | Normal requests together, backup and restore alone |
| `server/backup-routes.ts` | API for backup, restore and export |
| `web/src/pages/Backups.tsx` | Backup part of Settings |
| `docs/data-format.md` | Describes the data folder and the export file |

---

### Task 1: New PRD and a v0.1.0 data sample

**Files:**
- Modify: `docs/PRD.md` (replace with the client's file `ColorLab_Product_Requirements_Document (1).md`, unchanged)
- Create: `server/fixtures/data-v1/**`, `server/data-v1.test.ts`

**Interfaces:**
- Produces: `server/fixtures/data-v1`, used by Tasks 3 and 6 and by every later stage that changes a schema.

- [ ] **Step 1: Replace the PRD.** Check with `git diff --stat docs/PRD.md` that about 829 lines are added and 5 removed.
- [ ] **Step 2: Make the sample** with a temporary script that calls `buildApp` through `inject`, before any other code changes. `shared/`, `server/` and `web/` are identical to tag `v0.1.0` at this point. It must contain:
  - settings in English
  - a supplier
  - materials `أحمر 021` (colorant) and `Transparent base` (base)
  - a Pantone reference `021 C` with a color
  - a fabric
  - a paste recipe `Orange transparent`, saved twice, 940 g and 60 g, with a result
  - an adjusted copy of it for another fabric
  - a document `نشرة فنية.txt` with two file versions, linked to a material
  - a deleted material `Old blue`

  Delete the script afterwards.
- [ ] **Step 3: Write the test** in `server/data-v1.test.ts`. It copies the sample to a temporary folder first.

```ts
test('work saved by version 0.1.0 opens completely', async () => {
  const counts = { recipes: 2, materials: 2, suppliers: 1, references: 1, fabrics: 1, documents: 1 }
  for (const [name, count] of Object.entries(counts)) {
    const list = (await get(`/api/${name}`)).json()
    expect(list.damagedFiles).toEqual([])
    expect(list.records).toHaveLength(count)
  }
  expect((await get(`/api/recipes/${original.id}/versions`)).json().records.map((r) => r.revision)).toEqual([2, 1])
  expect(original).toMatchObject({ pasteType: 'transparent-water-based', ingredients: [{ quantity: 940 }, { quantity: 60 }] })
  expect((await get('/api/deleted')).json().records).toMatchObject([{ name: 'Old blue' }])
  expect((await get(`/api/documents/${document.id}/files/2`)).statusCode).toBe(200)
})
```

- [ ] **Step 4: Run** `npx vitest run server/data-v1.test.ts`. Expected: PASS. This test guards existing behavior, so it passes at once.
- [ ] **Step 5: Commit** "Add the version 3 requirements and a sample of version 0.1.0 data".

### Task 2: Small doses are never lost

**Files:**
- Modify: `shared/numbers.ts`, `shared/calculate.ts`, `web/src/format.ts`, `web/src/recipe/draft.ts`
- Test: `shared/numbers.test.ts`, `shared/calculate.test.ts`, `web/src/recipe/draft.test.ts`, create `web/src/format.test.ts`, `e2e/recipes.spec.ts`

**Interfaces:**
- Produces: `decimalsFor(value: number, least: number, digits: number): number`. The number of decimals needed to show `digits` significant digits, never fewer than `least` and never more than 12.

- [ ] **Step 1: Write the failing tests.**

```ts
// web/src/format.test.ts
test.each([
  [0.004, 'g', '0.004 g'], [0.125, 'g', '0.125 g'], [0.05, 'g', '0.05 g'], [0.00001234, 'g', '0.0000123 g'],
  [940, 'g', '940.00 g'], [1.234, 'g', '1.23 g'], [0, 'g', '0.00 g'],
  [0.004, 'kg', '0.000004 kg'], [75, 'kg', '0.075 kg'], [1000, 'kg', '1.000 kg'],
] as const)('%d grams in %s reads %s', (grams, unit, text) => expect(formatWeight(grams, unit)).toBe(text))

test('small shares are visible', () => {
  expect(formatShare(0.0004)).toBe('0.0004 %')
  expect(formatShare(6)).toBe('6.000 %')
})
test('calculation noise still reads as no change', () => {
  expect(formatChange(1e-13, (value) => formatWeight(value, 'g'))).toBe('0.00 g')
  expect(formatChange(-0.004, (value) => formatWeight(value, 'g'))).toBe('−0.004 g')
})

// web/src/recipe/draft.test.ts
test('a small dose survives scaling and switching', () => {
  expect(quantities(scaleToBatch(draft(['1000', '0.01'], { batch: '1' })))).toEqual(['0.99999', '0.0000099999'])
  expect(quantities(switchEntry(draft(['99.9999', '0.0001'], { entry: 'percent', batch: '10' }), 'weight'))).toEqual(['9.99999', '0.00001'])
  expect(quantities(scaleToBatch(draft(['47', '3'], { batch: '1000' })))).toEqual(['940', '60'])
})

// shared/calculate.test.ts
test('a missing small dose is noticed in a small batch', () => {
  const small = (quantity: number) => calculate({ entry: 'weight', batch: 1, fillKey: null, lines: [{ key: 'a', quantity }] }).status
  expect(small(0.995)).toBe('mismatch')
  expect(small(0.99995)).toBe('match')
})
```

- [ ] **Step 2: Run** `npx vitest run shared web`. Expected: the new tests FAIL, for example `0.00 g` instead of `0.004 g`, and `['1', '0']` after scaling.
- [ ] **Step 3: Implement.**
  - `formatWeight` and `formatShare`: 3 significant digits, at least 2 decimals for g, 3 for kg and 3 for %. Trailing zeros beyond the least number of decimals are removed. kg keeps up to 5 decimals as it does now, or more if the 3 digits need it. Values under 1e-9 count as zero.
  - `draft.ts`: `weightText` and the share text in `switchEntry` keep at least 6 significant digits. The present 4 and 8 decimals become the least. Opening a saved recipe still uses its exact value.
  - `calculate.ts`: in weight entry the tolerance is the smaller of 0.01 g and 0.01 % of the batch. In percentage entry it stays 0.01.
- [ ] **Step 4: Run** `npx vitest run`. Expected: all PASS, including the older rounding tests, unchanged.
- [ ] **Step 5: Add a browser test** in `e2e/recipes.spec.ts`, `a very small dose is shown and saved`. Open a percentage recipe with batch 10 g, base filling the rest and a colorant at 0.04 %. Expect `0.004 g` in the row, in the saved version and on the preparation sheet. Switch to weight, save, and expect the stored quantity to be `0.004`.
- [ ] **Step 6: Run** `npm run build; npx playwright test recipes history finish`. Expected: PASS.
- [ ] **Step 7: Commit** "Keep and show very small doses".

### Task 3: Backups and the data version

**Files:**
- Create: `server/backup.ts`, `server/data-folder.ts` and their tests
- Modify: `server/start.ts`, `server/start.test.ts`, `.gitignore` (add `/data-backups/`)

**Interfaces:**
- Consumes: `renameWithRetry`, `writeJsonAtomic`, `readJson` from `server/files.ts`; the Task 1 sample.
- Produces:

```ts
// server/backup.ts
export type BackupReason = 'manual' | 'before-update' | 'before-restore'
export type Backup = { name: string; createdAt: string; reason: BackupReason; formatVersion: number; files: number; bytes: number }
export class DamagedBackupError extends Error {}
export const backupFolder: (dataDir: string) => string          // `${dataDir}-backups`
export class BackupStore {
  constructor(dataDir: string)
  create(reason: BackupReason): Promise<Backup>
  list(): Promise<{ backups: Backup[]; damaged: string[] }>       // newest first
  restore(name: string): Promise<void>
}
// server/data-folder.ts
export const DATA_FORMAT = 2
export class NewerDataError extends Error {}
export function readFormat(dataDir: string): Promise<number>      // 1 without format.json
export function prepareData(dataDir: string): Promise<void>
```

**On disk:** `data-backups/2026-12-26 19-05-12 manual/` holds `backup.json` and `data/`. `backup.json` holds the `Backup` fields except `name`, `files` and `bytes`, plus `contents: { path, size, sha256 }[]`; the name is the folder's own. A repeated name gets ` 2`. Leftover `*.tmp` files are not copied.

- [ ] **Step 1: Write the failing tests** in `server/backup.test.ts`, using copies of the sample. `snapshot(dir)` returns each file's path and hash.

```ts
test('a backup restores every file exactly', async () => {
  const before = await snapshot(dataDir)
  const { name } = await backups.create('manual')
  await rm(path.join(dataDir, 'documents'), { recursive: true })
  await writeFile(path.join(dataDir, 'extra.json'), '{}')
  await backups.restore(name)
  expect(await snapshot(dataDir)).toEqual({ ...before, 'format.json': expect.any(String) })
  expect((await backups.list()).backups.map((b) => b.reason)).toContain('before-restore')
})
test('a damaged record is backed up as it is', async () => {
  await writeFile(path.join(dataDir, 'materials', `${id}.json`), '{"name": "cut o')
  const { name } = await backups.create('manual')
  expect(await readFile(path.join(backupFolder(dataDir), name, 'data', 'materials', `${id}.json`), 'utf8')).toBe('{"name": "cut o')
})
test.each(['changed', 'missing'])('a backup with a %s file is refused and nothing changes', async (fault) => {
  const { name } = await backups.create('manual')
  const file = path.join(backupFolder(dataDir), name, 'data', 'settings.json')
  await (fault === 'changed' ? writeFile(file, '{}') : rm(file))
  const before = await snapshot(dataDir)
  await expect(backups.restore(name)).rejects.toThrow(DamagedBackupError)
  expect(await snapshot(dataDir)).toEqual(before)
})
test('a name outside the backup folder is refused', async () => {
  await expect(backups.restore('../data')).rejects.toThrow(NotFoundError)
})
```

- [ ] **Step 2: Write the failing tests** in `server/data-folder.test.ts`:
  - `work from version 0.1.0 is backed up once, then marked`: after two `prepareData` calls there is one `before-update` backup, `readFormat` gives 2, and every original file is unchanged.
  - `a new folder is marked without a backup`.
  - `newer data is refused and left alone`: with `{ "version": 3 }`, it throws `NewerDataError` whose message contains `newer version of ColorLab`.
  - `an interrupted restore is put right`: with no `data` and a complete `data.replaced`, the original returns. With both present, `data` is kept and `data.replaced` and `data.restoring` are removed.
  - `an unreadable format.json stops the start and is not overwritten`.
- [ ] **Step 3: Run** `npx vitest run server/backup.test.ts server/data-folder.test.ts`. Expected: FAIL, modules not found.
- [ ] **Step 4: Implement `BackupStore`.** `create` copies into a folder ending in `.tmp`, hashes source and copy, writes `backup.json`, then renames. `list` puts a folder without a readable `backup.json` in `damaged` and ignores `.tmp` folders. `restore` works in this order, because it decides what survives a power cut:
  1. Find `name` in `list()`, otherwise throw `NotFoundError`. Check every file against `contents`. Refuse a newer format with `NewerDataError`.
  2. `create('before-restore')`.
  3. Copy to `data.restoring` and check the copy.
  4. Rename `data` to `data.replaced`, then `data.restoring` to `data`. If the second rename fails, rename `data.replaced` back and throw.
  5. Remove `data.replaced`, then call `prepareData`.
- [ ] **Step 5: Implement `prepareData`:** recover an interrupted restore, create and mark a missing or empty folder, refuse newer data, and for older data make a `before-update` backup before writing `format.json`. If the backup fails, throw and write nothing.
- [ ] **Step 6: Call it from `start()`** after the check for a running copy and before listening. Add to `start.test.ts`: `a second start does not touch the data of the running copy`.
- [ ] **Step 7: Run** `npm run typecheck; npm test`. Expected: PASS.
- [ ] **Step 8: Commit** "Back up the data folder and record its version".

### Task 4: Backup, restore and export requests

**Files:**
- Create: `server/gate.ts`, `server/gate.test.ts`, `server/backup-routes.ts`, `server/backup-routes.test.ts`, `docs/data-format.md`
- Modify: `server/app.ts`, `server/record-routes.ts` (`addRecordRoutes` returns its stores)

**Interfaces:**
- Consumes: `BackupStore`, `backupFolder`, `DamagedBackupError`, `NewerDataError`, `DATA_FORMAT`.
- Produces:

```ts
export class Gate {
  enter(): Promise<() => void>                       // waits while exclusive work is waiting or running
  exclusive<T>(work: () => Promise<T>): Promise<T>   // waits for everyone inside to leave
}
```

| Request | Answer |
|---|---|
| `GET /api/backups` | `{ backups: Backup[], damaged: string[], folder: string }` |
| `POST /api/backups` | 201 `Backup` |
| `POST /api/backups/:name/restore` | `{ ok: true }`; 404 `not-found`; 409 `backup-damaged` or `backup-newer` |
| `GET /api/export` | Download `ColorLab export 2026-12-26.json` |

Export: `{ app: 'ColorLab', formatVersion, exportedAt, collections: { recipes: (Stored<RecipeData> & { versions })[], … }, damagedFiles }`. Deleted items and uploaded files are only in backups; `docs/data-format.md` says so.

- [ ] **Step 1: Write the failing tests.**
  - `gate`: exclusive work waits for those inside; anyone arriving meanwhile waits for it; work that throws reopens the gate; calling the leave function twice counts once.
  - `backup-routes`: make, change a record, restore, and read the first value back; a damaged backup gives 409 `backup-damaged`; `..%2Fdata` gives 404; another website's `Origin` gives 403.
  - `a restore waits for a document that is still being read`: on a real port, upload a 20 MB file, start reading it, stop after the first part, and request a restore. The restore is still pending after 200 ms. Finish reading, and it succeeds.
  - `the export holds every record and version`: with the sample, all counts match Task 1, `Orange transparent` has 2 versions, and Arabic names are intact.
- [ ] **Step 2: Run** `npx vitest run server/gate.test.ts server/backup-routes.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** Every `/api/` request except health and the two backup `POST`s enters the gate in `onRequest`, after the Host and Origin check. It leaves on `onResponse` or when `reply.raw` closes, whichever comes first, so a cancelled download cannot hold the gate. The two `POST`s run inside `exclusive`.
- [ ] **Step 4: Write `docs/data-format.md`:** the folder tree, `format.json`, revisions, grams, recipe versions, deleted items, backup folders and the export file, checked against `shared/records.ts`.
- [ ] **Step 5: Run** `npm run typecheck; npm test`. Expected: PASS.
- [ ] **Step 6: Commit** "Add backup, restore and export to the helper".

### Task 5: Backup in Settings

**Files:**
- Create: `web/src/pages/Backups.tsx`, `e2e/backup.spec.ts`
- Modify: `web/src/pages/Settings.tsx`, `web/src/api.ts`, `web/src/i18n.tsx`, `web/src/strings.ts`, `web/src/help.ts`, `web/src/styles.css`

**Interfaces:**
- Consumes: the Task 4 requests; `Dialog`, `useLoad`, `LoadStatus`, `formatDate`.
- Produces: `<Backups />`, shown in Settings between saved work and deleted items.

Text, exactly:

| Key | English | Arabic |
|---|---|---|
| `backups` | Backups | النسخ الاحتياطية |
| `backupNow` | Make a backup now | إنشاء نسخة احتياطية الآن |
| `backupHint` | Backups are kept on this computer, in the folder below. Copy it to another drive now and then, in case this computer fails. | تُحفظ النسخ على هذا الجهاز في المجلد التالي. انسخه إلى قرص آخر من وقت لآخر تحسبًا لتعطل الجهاز. |
| `noBackups` | No backups yet. | لا توجد نسخ احتياطية بعد. |
| `backupMade` | Backup made and checked. | تم إنشاء النسخة والتحقق منها. |
| `backupFailed` | The backup was not made. Check that there is free space, then try again. | لم يتم إنشاء النسخة. تأكد من وجود مساحة كافية ثم حاول مرة أخرى. |
| `backupManual` | Made by you | أنشأتها أنت |
| `backupBeforeUpdate` | Before an update | قبل التحديث |
| `backupBeforeRestore` | Before a restore | قبل الاستعادة |
| `restoreQuestion` | Replace all current work with this backup? | هل تريد استبدال كل الأعمال الحالية بهذه النسخة؟ |
| `restoreDetail` | ColorLab first backs up your current work, so you can return to it. | سيحفظ ColorLab نسخة من أعمالك الحالية أولًا حتى تتمكن من الرجوع إليها. |
| `restoreDone` | The backup was restored. | تمت استعادة النسخة. |
| `backupDamaged` | This backup is incomplete or was changed, so it was not used. Your current work is unchanged. | هذه النسخة ناقصة أو تم تغييرها، لذلك لم تُستخدم. أعمالك الحالية كما هي. |
| `backupNewer` | This backup needs a newer version of ColorLab. | هذه النسخة تحتاج إلى إصدار أحدث من ColorLab. |
| `workReplaced` | Saved work was replaced by a backup in another tab. Reload this page before you continue. | تم استبدال الأعمال المحفوظة بنسخة احتياطية من صفحة أخرى. أعد تحميل هذه الصفحة قبل المتابعة. |
| `exportWork` | Export records | تصدير السجلات |
| `exportHint` | One file with all records and recipe versions, for use in other programs. It does not replace a backup. | ملف واحد يضم كل السجلات وإصدارات الوصفات لاستخدامه في برامج أخرى. ولا يغني عن النسخة الاحتياطية. |

Also change `dataFolderHint` to "All your work is saved here." and "كل أعمالك محفوظة هنا.". Add a `backup` help entry: English term `Backup`, Arabic `نسخة احتياطية`, text `نسخة كاملة من كل أعمالك ومستنداتك في لحظة معينة، يمكنك الرجوع إليها إذا حدث خطأ.`

- [ ] **Step 1: Write the failing browser tests** in `e2e/backup.spec.ts`:
  - `a backup brings back changed and deleted work`: add a material, press "Make a backup now", see "Backup made and checked.", delete the material, restore, confirm in the dialog. Expect "The backup was restored.", the material in the list, and a "Before a restore" backup.
  - `a changed backup is refused`: edit a file in it on disk, restore, expect the `backupDamaged` text and the current record still saved.
  - `another open tab is told that work was replaced`: with a recipe open in a second page of the same browser context, restore in the first. Expect the `workReplaced` text in the second and its typed text still there.
  - `records can be exported`: the downloaded file parses and contains the material.
  - `backups work in Arabic and fit a narrow window`: at 390px, no sideways scrolling.
- [ ] **Step 2: Run** `npm run build; npx playwright test backup`. Expected: FAIL.
- [ ] **Step 3: Implement.** Buttons are disabled while work runs, with `role="status"` for the outcome. After a restore, announce `restored` on `BroadcastChannel('colorlab')`, then load `/settings?restored=1`, so language and every record are read again. Other tabs show `workReplaced` through the existing `notice` in `i18n.tsx`; a later language save must not clear it.
- [ ] **Step 4: Run** `npm run typecheck; npm run test:e2e`. Expected: PASS.
- [ ] **Step 5: Look at** Settings in both languages, wide and at 390px.
- [ ] **Step 6: Commit** "Make and restore backups from Settings".

### Task 6: Finish

**Files:**
- Modify: `scripts/check-package.mjs`, `launcher/READ ME FIRST.txt`, `docs/prd-check.md`, `README.md`, `CLAUDE.md`

- [ ] **Step 1: Test the client's real update path.** In `check-package.mjs`, copy the Task 1 sample to `data` before the first launch. Assert that both recipes load, that `data-backups` holds one `before-update` backup and that `Old blue` is still in deleted items. Move the existing language check to use the revision in the sample.
- [ ] **Step 2: Update `READ ME FIRST.txt`** in both languages: backup is in Settings; copy `data-backups` to another drive; `data` appears after the first start; never replace `app` with an older version. Keep its UTF-8 mark at the start and its line endings.
- [ ] **Step 3: Update the documents.** `prd-check.md` gets a version 3 part with the stage 6 rows of the roadmap matrix and the tests that prove them. `README.md` links the roadmap and data format. `CLAUDE.md` gains `data-backups/`, `format.json`, the gate, and the rule that the `data-v1` sample is never edited.
- [ ] **Step 4: Run everything:** `npm run typecheck; npm test; npm run test:e2e; npm run package; npm run check:package`. Expected: all PASS, ending with `Package check passed.`
- [ ] **Step 5: Commit** "Check updating from version 0.1.0 and describe backups".

Publishing a release is a separate step for the owner.
