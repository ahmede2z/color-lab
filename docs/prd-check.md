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

## Limits to know about

- Pantone's library is not included, because it is licensed. The user adds the codes they work with.
- Document search covers the details entered, not the text inside files.
- There is no permanent delete. Deleted items stay in `data/deleted`.

## Still needs a person

- The Arabic textile terms and explanations were written by the developer and need review by the user.
- The app has not been tried on a second computer, so the Windows security warning is unconfirmed.
- Printing was checked in the browser's print layout, not on paper.
