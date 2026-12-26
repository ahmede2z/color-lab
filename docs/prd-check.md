# ColorLab check against the PRD

Checked 2026-12-26 against [PRD section 13](PRD.md). Each test named here is in `e2e/`, and calculation and storage tests are beside the code in `shared/`, `server/` and `web/src/recipe/`.

| # | The user can | Where | Tested by |
|---|---|---|---|
| 0 | See the four-second welcome with "Eng Abdelrahman Sayed", then the dashboard | On launch | `foundation`: the welcome lasts four seconds |
| 1 | Switch between Arabic and English | Top bar, Settings | `foundation`, `recipes`: switching keeps unsaved values |
| 2 | Navigate without an overcrowded interface | Grouped menu, one screen per task | `foundation`: every menu item opens its own page. Judging "overcrowded" needs the user |
| 3 | Create and save a color formulation | Color Formulation | `colors-fabrics`: workflow A |
| 4 | Use a Pantone code or another reference as a target | Color References | `colors-fabrics`: workflow A |
| 5 | Prepare and calculate a transparent water-based paste recipe | Printing Paste | `recipes`: workflow B |
| 6 | Record materials and quantities | Recipe screen | `recipes`: workflow B |
| 7 | Associate a formulation with a fabric | Recipe screen, Fabrics | `colors-fabrics`: workflow C |
| 8 | Record and reuse fabric adjustments | Adjust for another fabric, Fabrics | `colors-fabrics`: workflow C |
| 9 | Save, search, edit, duplicate and review recipes | Recipe Library | `recipes`: workflow E, filters |
| 10 | Maintain materials and colorants | Materials | `materials` |
| 11 | Upload, organize, find and open documents | Documents | `documents`: workflow D |
| 12 | Reach documents from materials and formulations | Documents part of each record | `documents`: workflow D, attach and remove |
| 13 | Review previous work and reuse it | History, versions, Compare | `history` |
| 14 | Keep originals when making variations | Duplicate, Adjust | `recipes`: workflow E, `history` |

`arabic` runs workflows A to E in one pass using only the Arabic interface.

## Other PRD requirements

| PRD | Requirement | How it is met |
|---|---|---|
| 3.3 | Short Arabic explanations on hover, selection or request | A question mark beside section titles and technical terms, in either language |
| 4.3 | Language never changes saved values | Names, codes and numbers are stored separately from interface text |
| 5.1 | Entered and calculated values look different | Entry boxes against a tinted, labeled background |
| 5.2, 5.4, 9 | Nothing is presented as a guaranteed match | On-screen colors are labeled approximate; adjustments are records, not predictions |
| 5.3 | A practical format for preparing a batch | Preparation sheet, on screen or printed |
| 8 | Search across all saved information | Search box in the top bar |
| 10.5 | Identify missing or inconsistent information before saving | Errors stop saving; warnings ask first |

## Version 3

The [roadmap](superpowers/specs/2026-12-26-prd-v3-roadmap.md) holds the full requirement matrix. Stage 6 is built; the later stages are not. Test files named `*.test.ts` are beside the code, the others are in `e2e/`.

| PRD | Requirement | Where | Tested by |
|---|---|---|---|
| 15.9, 18.14 | No meaningful dose is shown or saved as zero | Recipe screen, versions, Preparation sheet | `web/src/format.test.ts`: small shares are visible. `web/src/recipe/draft.test.ts`: a small dose survives scaling and switching. `recipes`: a very small dose is shown and saved |
| 15.16, 18.15 | Backup, restore and integrity check | Settings | `server/backup.test.ts`: a backup restores every file exactly; a restore can be undone; a backup without its data folder is refused. `backup`: a backup brings back changed and deleted work; a changed backup is refused. `server/data-folder.test.ts`: an interrupted restore is put right. Both wait while another program has a file open: `server/backup.test.ts` |
| 15.16 | Versioned data, with a backup before an upgrade | On first start | `server/data-folder.test.ts`: work from version 0.1.0 is backed up once, then marked; newer data is refused and left alone. `server/start.test.ts`: the window explains why the work could not be made ready. `server/data-v1.test.ts`: work saved by version 0.1.0 opens completely. `npm run check:package` does the update with the finished ZIP |
| 15.16 | Documented export of current records and recipe versions | Settings, [data format](data-format.md) | `server/backup-routes.test.ts`: the export holds every record and version; the export names files it could not read and includes the rest. `backup`: records can be exported |

The export leaves out deleted items, uploaded files and settings. A backup holds everything.

## Limits to know about

- Pantone's library is not included, because it is licensed. The user adds the codes they work with.
- Document search covers the details entered, not the text inside files.
- There is no permanent delete. Deleted items stay in `data/deleted`.
- ColorLab 0.1.0 does not check the data version, so an older `app` must not be used with newer data.
- Backups stay on the same computer until the user copies `data-backups` to another drive.

## Still needs a person

- The Arabic textile terms and explanations were written by the developer and need review by the user.
- The app has not been tried on a second computer, so the Windows security warning is unconfirmed.
- Printing was checked in the browser's print layout, not on paper.
- Backup and restore have not been tried in a folder that OneDrive really syncs.
- A power cut during a restore was only simulated in tests, by arranging the folders it would leave.
- The Arabic wording of the new backup, restore and export texts, and of the read-me file, needs review by the user.
