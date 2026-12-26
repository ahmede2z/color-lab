# ColorLab PRD v3 roadmap

Status: stage 6 is built and released as 0.2.0. Stage 7 is planned.

Source: the client's PRD version 3.0. It is in `docs/PRD.md`. Section numbers below refer to it.

Items marked **(call)** are engineering recommendations, not client requirements.

## 1. What changed

Sections 1 to 14 are almost the same as the PRD that v0.1.0 was built from. Three passages changed: the document header, paste types (5.3) and scope (11.1). Sections 15 to 20 are new, about 820 lines.

This is not a round of corrections. The first PRD described a place to calculate and keep recipes. The new one describes a formulation system that records measured results and, later, proposes formulas. Most of v0.1.0 stays and is extended; nothing needs a rewrite.

| Already met by v0.1.0 | Extended | New |
|---|---|---|
| Four-second welcome and its exact wording | Paste types: 1 built-in becomes 16 | Whole-app backup, restore and export |
| Arabic and English, Arabic help | Materials: separate Pigment and Dye classes, technical values | Sources and rights for every technical value |
| Recipe versions, duplicates, comparison | Color references: C, TCX and TPG, Lab values | Paste Base Formulation module |
| Documents, uploads and links | Fabrics: measured color, lot, finish | Colorants added on top of the base |
| Offline use, readable files, conflict protection | Practical results become traceable print trials | Two formulation modes |
| | | Photoshop swatches, image sampling |
| | | Delta E, measurements, later prediction |

### A fault found while checking

v0.1.0 breaks the new precision rule (15.9, 18.14), and one case changes data:

- 0.004 g is shown as `0.00 g`, and 0.0004 % as `0.000 %`.
- Scaling 1000 g with a 0.01 g dose to a 1 g batch turns the dose into `0`. Switching a 10 g batch from percentages to weights does the same to a 0.0001 % dose. Saving then stores the zero.

Stage 6 fixed this.

## 2. Stages

The order follows PRD 19.1 to 19.6. Each stage gives the client something to use, and gets its own detailed plan when the stage before it is finished, because its plan depends on names and lessons from that stage.

| Stage | Result for the client | PRD | Needs |
|---|---|---|---|
| **6. Protection and precision** | Small doses are always right. Backup, restore and export inside the app | 15.9, 15.16, 18.14, 18.15, 19.1 | Nothing. [Detailed plan](../plans/2026-12-26-stage-6-protection-and-precision.md) |
| **7. Core records** | 16 paste systems, pigments and dyes, sourced technical values, fuller fabrics and references | 15.2 to 15.4, 15.6, 15.11 to 15.13, 19.2 | Stage 6, because it changes saved records. [Detailed plan](../plans/2026-12-26-stage-7-core-records.md) |
| **8. Practical formulation** | Paste Base module, both batch methods, both formulation modes | 15.5, 15.7 to 15.9, 19.3 | Stage 7 |
| **9. References and Photoshop** | Pantone system chooser, ACO/ASE/CSV exchange, image sampling | 15.2, 15.14, 19.4 | Stage 7 |
| **10. Trials and measurement** | Print trials, measured Lab, Delta E, target and formula previews side by side | 15.10, 15.15, 19.5 | Stages 7 and 8, and the color-difference decision |
| **11. Prediction pilot** | Proposed formulas for one or two tested combinations | 15.5, 15.15, 18.10, 18.12, 19.6 | Stage 10, real trials, an approved pilot, and realistically a spectrophotometer |

Stages 8 and 9 do not depend on each other and can swap.

### Stage 11 cannot be promised yet

The PRD itself forbids prediction without evidence (18.10) and says the pilot is not approved (18.12). Reflectance models such as Kubelka–Munk need spectral measurements, and the client has no instrument. Until then ColorLab can offer the closest earlier trials as evidence, but not calculate a new formula. The client should hear this before work starts, because "the app proposes a formula" is what they are likely to expect.

## 3. Decisions

### Keep files, not a database (call)

PRD 18.15 asks for a justified choice.

| Option | For | Against |
|---|---|---|
| **JSON files, as now (chosen)** | Existing data stays as it is; readable without ColorLab; backup is a copy; damage affects one record | Every list reads all its files |
| SQLite | Faster queries, transactions across records | Needs a one-way conversion of the client's data, a native module or Node's own SQLite module whose stability must be checked first, and hides data from the user |

One user with a few thousand records does not need a database. Reconsider if a list takes longer than one second to open with real data, or for multi-user work.

### Never infer missing facts

- `transparent-water-based` recipes keep that type. It is not one of the 16 names, and nothing says whether each recipe is a light or dark system. The user chooses.
- `pantone` references keep that value until the user selects C, TCX or TPG, even when the code ends in "C".
- Existing colorant materials are not sorted into pigments and dyes.
- Every existing recipe is labeled manual and uncalibrated.

### One shape for every sourced value (stage 7)

```ts
status: 'official' | 'measured' | 'user-entered' | 'imported' | 'estimated' | 'calculated' | 'validated'
Source = { status, source, owner, reference, documentId, url, edition, retrieved, rights, note }
TechnicalValue = Source & { key, property, value, unit, pasteSystem, fabric, process, confirmed }
ColorValue = Source & { key, space: 'lab' | 'rgb' | 'cmyk' | 'hex' | 'spectral', values, illuminant, observer, geometry, profile }
```

- `value` is the text as typed, so a range such as `7–8` is kept. It is read as a number only where it is used.
- A record holds a list of values, so two sources that disagree are both kept and shown together with a "sources disagree" note. Nothing is averaged. A calculation uses only the value the user selected; that choice is added with the first calculation that needs one.
- Values copied from a TDS start with `confirmed: false` and cannot feed a calculation until the user confirms them.
- No automatic extraction from PDFs. The PRD requires review *where extraction is available*, not extraction itself.

### Records by stage

| Collection | Change | Stage |
|---|---|---|
| `pasteSystems` (new) | One settings record per system: constraints, opacity, coverage, process, curing, technical values. Compatible materials are stored on the material. The 16 are built in; records exist only once edited. Users can add their own | 7 |
| `materials` | Pigment and Dye as separate categories with their own details, chemistry, Colour Index, manufacturer, shade, compatible systems, available, approved, technical values, color values | 7 |
| `fabrics` | Substrate color group, finish, lot, construction, preparation, underbase, color values | 7 |
| `references` | Systems `pantone-c`, `pantone-tcx`, `pantone-tpg` beside the existing three; color values | 7 |
| `documents` | Kind (TDS, SDS, other); links to paste systems and trials | 7 |
| `recipes` | Kind `base`; `batchMethod`; `mode`; exact version of the linked base; `effectiveFrom`; variant name | 8 |
| `trials` (new) | Exact recipe version, target, fabric, process, curing, measurements, observations, correction | 10 |

New fields use `.default(...)`, so older files open without conversion. Suppliers do not change.

### Batch methods (stage 8)

`batchMethod: 'total' | 'on-top'`, default `total`, which is how v0.1.0 works.

- **Total:** the batch is the final mixture and percentages are of the final mixture.
- **On top:** the batch is the base paste. Lines with the role `base` make up the base; everything else is added. Percentages are of the base paste, so 50 g on 1,000 g reads 5 % of base, and the final mixture of 1,050 g is shown beside it with the share of final.
- The active method and what 100 % means are always written above the table. Changing the method asks which to keep, the weights or the percentages, and never converts silently.

### Paste bases (stage 8)

Paste Base Formulation is a new recipe kind, `base`, with its own menu item. It reuses versions, duplicates, documents and calculation. Existing `paste` recipes stay as they are, because some of them include colorants. A color formulation links to an exact version of a base, so changing the base later does not change old work. New bases open blank.

### Formulation modes (stages 8, 10 and 11)

| | Stage 8 | Stage 10 | Stage 11 |
|---|---|---|---|
| **Available Materials** | Only materials marked available and approved can be chosen | Closest earlier trials that used only those | Calculated proposal for tested combinations |
| **Smart Recommendation** | Any material; those not in stock are marked as proposed additions and need a reason | Closest earlier trials using any material, with what is missing | Compared with the first mode where evidence supports it |

"Closest" means measured results nearest the target by Delta E, for the same paste system and fabric. ColorLab says so when there are none. This is the plan's reading of "mode" before prediction exists, and the client should confirm it.

### Color science (stages 9 and 10)

- ACO and ASE are small documented formats; read and write them in `shared/` without a new dependency. **(call)**
- CMYK is stored as given. It is not converted to Lab without a known profile.
- Image sampling happens in the browser and is always saved as `estimated`, with the file name.
- Delta E is shown only between two Lab values with the same illuminant and observer, always with its method name. Recommended: CIEDE2000, checked against the published Sharma, Wu and Dalal test pairs. **(call, needs approval)**
- Hex or RGB colors never produce a Delta E.
- The formula preview shows a measured or entered result color with its label. No blended RGB preview.

### Unchanged

Still local, offline, one user, no AI, and no Pantone data included. An online Pantone connection is considered only after a license is confirmed.

## 4. Requirement matrix

Required by 18.18. "Test" names what must pass before the row counts as done.

| PRD | Requirement | Today | Where | Stage | Test |
|---|---|---|---|---|---|
| 18.16 | Four-second welcome, exact wording | Done | `Welcome.tsx` | – | `foundation`: welcome lasts four seconds |
| 3, 4 | Two languages, contextual Arabic help | Done; every new term needs both | `strings.ts`, `help.ts` | all | `arabic`, extended per stage |
| 15.9, 18.14 | No meaningful dose shown or saved as zero | **Fault** | `format.ts`, `draft.ts` | 6 | Dose of 0.004 g shown; 0.01 g survives scaling |
| 15.9 | Percentages total 100 %, no silent change | Done | `calculate.ts` | – | `calculate`, `recipes` |
| 15.16, 18.15 | Backup, restore, integrity check | Manual copy only | `server/backup.ts`, Settings | 6 | Restore returns every file byte for byte |
| 15.16 | Versioned data, backup before upgrade | Settings only | `server/data-folder.ts` | 6 | A v0.1.0 folder opens with an automatic backup |
| 15.16 | Documented export | None | `/api/export`, `docs/data-format.md` | 6 | Export contains every record and recipe version |
| 15.16 | Old recipes labeled uncalibrated | None | Recipe screen | 7 | v0.1.0 recipe shows the label |
| 15.6, 18.3 | 16 systems with exact Arabic names, separately configurable, plus the user's own | 1 type | `pasteSystems` | 7 | All 16 names compared with the PRD text; light and dark edited separately |
| 15.4, 18.4 | Pigments and dyes as separate classes | One "colorant" | `materials` | 7 | Each class shows and saves its own fields |
| 15.12 | Material properties | Free text | `materials` | 7 | Values saved with unit and source; none required |
| 15.3, 18.9 | Source, status and rights; conflicts visible | None | `Source`, `TechnicalValue` | 7 | Two conflicting values both shown, none averaged |
| 15.11, 18.11 | Substrate color, lot, finish, underbase | Partly | `fabrics` | 7 | Measured and estimated colors labeled differently |
| 15.13 | TDS/SDS, confirmed values | Uploads done | `documents`, `TechnicalValue` | 7 | A value shows whether it was checked; from the first calculation that uses values, an unchecked one cannot be used |
| 15.7, 18.7 | Separate, blank paste base module | None | Recipe kind `base` | 8 | Workflow H; new base has no ingredients or ratios |
| 15.8, 18.6 | Both batch methods, clear denominator | Total only | `calculate.ts` | 8 | 1,000 + 50 = 1,050; 1,000 total stays 1,000 |
| 15.5, 18.5 | Both formulation modes | None | Recipe screen, `materials` | 8, 10, 11 | Unavailable material blocked in one mode, marked in the other |
| 15.2, 18.8 | C, TCX, TPG; ask when no system is typed; no invented match | One "Pantone" | `references` | 7, 9 | `021` lists saved matches and asks; unknown code adds nothing |
| 15.2 | Official Pantone data | None | Separate source layer | Open | Only with a license |
| 15.14, 18.13 | Lab, RGB, CMYK, HEX, ACO, ASE, images | HEX | `shared/swatches`, References | 9 | Workflow G; exported file imports unchanged; image colors marked estimated |
| 15.10, 18.14 | Target stays fixed beside a labeled preview; Delta E with method | Target only | `shared/color`, Recipe screen | 10 | Published CIEDE2000 pairs; no Delta E when conditions differ |
| 15.15, 18.12 | Traceable print trials | Free-text results | `trials` | 10 | Workflow I; trial opens the exact recipe version |
| 15.15 | Ready for spectrophotometer files | None | CSV import for `ColorValue` | 10 | Generic CSV with column matching; the instrument's own format later |
| 15.11 | Fabric compensation history by fabric and system | Adjustments done | Fabric screen, `trials` | 10 | Trials listed under their fabric |
| 15.5, 18.10 | Predicted formulas, honest limits | None | `shared/predict` | 11 | Accuracy reported on trials not used for fitting; other combinations say record-keeping only |
| 15.17, 18.17 | One user now, room to grow | Done | Unique ids and revisions | – | No change |
| 18.18 | Matrix, phases, tests | – | This file, `docs/prd-check.md` | all | Updated at the end of each stage |

## 5. Unclear or conflicting points in the PRD

| Point | Handling |
|---|---|
| Section numbers 18 and 19 each appear twice, and 3.4 comes before 3.3 | Text kept as the client wrote it. Subsections such as 18.12 are unambiguous |
| "Supersedes Master PRD v2", which is not in this repository | Compared with the repository's PRD instead. Ask whether v2 holds anything else |
| Offline is an open question in the first section 18 but answered in 18.15 | 18.15 wins: offline core, optional online functions |
| 15.10 wants a live formula preview; 18.10 forbids simple RGB mixing | Until prediction works, the preview shows a measured or entered result, or says none is available |
| The client's current "transparent water-based" type is not among the 16 | Kept as an extra type |

## 6. Needed from the client

None of this blocks stages 6 to 9.

1. English names for the 16 paste systems. The stage 7 plan proposes them; the Arabic is fixed. Does فواتح / غوامق mean light and dark fabrics, or light and dark shades?
2. Agreement with the two formulation modes as described in section 3.
3. Before stage 10: the color-difference method, illuminant and observer.
4. Before stage 11: available materials and TDS files, the pilot systems, fabrics and shades, the accuracy target, and the spectrophotometer.
5. Whether to pursue a Pantone license. ColorLab works without one.
