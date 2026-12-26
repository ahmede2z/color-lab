# ColorLab design

Status: approved 2026-12-26
Source of truth: [PRD](../../PRD.md). If this document and the PRD disagree, the PRD wins.

Items marked **(call)** were chosen by the developer, not stated in the PRD or by the owner.

## 1. Intent

ColorLab gives one textile printing professional a single place to calculate, save, compare and reuse color formulations and printing-paste recipes, with the fabrics, materials and data sheets behind them. It replaces manual calculation and scattered notes.

The person using it is not a programmer. They receive a folder, double-click one file, and work.

### Goals

- Meet every item in PRD section 13.
- Run on Windows with nothing to install and no internet connection.
- Keep all work in readable files inside the ColorLab folder.
- Never lose or silently change a saved recipe.

### Non-goals for the first version

- User accounts, cloud sync, or several people editing at once.
- Mac, Linux or phone versions.
- Predicting recipes or color matches.
- A built-in Pantone library. It is licensed content.

### What would make this a failure

- The user has to open a terminal or install something.
- An estimate looks like a guaranteed match.
- A crowded screen that shows every tool at once.
- Updating the app deletes the user's work.

## 2. Approaches considered

| Approach | Good | Bad |
|---|---|---|
| **A. React app plus a small local helper, shipped in a folder (chosen)** | Runs as a local web app, saves real files, needs no installation | The folder includes the Node.js program, so it is larger; a small window stays open while it runs |
| B. React app only, using the browser's folder access | No helper program | Works only in some browsers, asks for folder permission, and is easy to break for a non-programmer |
| C. Desktop app (Electron) | Feels like a normal Windows program | Larger, and not the local web application requested |

The owner chose A, on Windows.

## 3. Running and delivering it

The delivered folder:

```text
ColorLab/
  Start ColorLab.cmd     double-click this
  READ ME FIRST.txt      short Arabic and English instructions
  app/                   the program, including its own copy of Node.js
  data/                  all of the user's work
```

- The starter launches the helper, waits until it is ready, then opens the default browser.
- A small window says ColorLab is running. Closing it stops ColorLab.
- Starting it twice opens the running copy instead of a second one. **(call)**
- If the usual port is busy, it uses another one. **(call)**
- The helper accepts connections only from the same computer, and rejects requests sent by other websites. **(call)**
- To update, replace `app` and keep `data`. If the file format changes, ColorLab backs up `data` before converting it. **(call)**
- A packaging command builds this folder and a zip from the source. It downloads a fixed Node.js LTS version from nodejs.org and verifies its checksum. **(call)**
- The delivered folder holds the ready-to-run app. The source code stays in the GitHub repository and can be sent as well. **(call)**

Windows may show a security warning the first time, because the starter is not signed by a registered publisher. `READ ME FIRST.txt` explains this.

## 4. Screens

| Section | Purpose |
|---|---|
| Home | Start a color formulation or paste recipe, recent work, shortcuts, search |
| Color Formulation | Build and adjust a formulation for a target color |
| Color References | Find or add Pantone and other references; see recipes linked to each |
| Printing Paste | Build a paste recipe, starting with transparent water-based paste |
| Fabrics | Fabric details, linked recipes and past adjustments |
| Recipe Library | Search, filter, open, edit, duplicate and compare all recipes |
| Materials | Colorants, bases, pastes, auxiliaries and suppliers |
| Documents | Upload, organize and open data sheets and references |
| History | Recent work, earlier versions and variations |
| Settings | Language, deleted items, data folder location |

A side menu groups these as **Work** (formulation, references, paste, fabrics), **Library** (recipes, materials, documents) and **History**. Settings sits apart at the bottom. One search box covers all record types.

### Recipe screen

```text
Orange 021 on cotton                     Version 3   [Compare] [Save]
Target: [swatch] PANTONE 021 C    Fabric: White cotton
Enter as: (o) Weight  ( ) Percent        Batch: 1000 g

Ingredient           Role        Weight (g)    Share (calculated)
Transparent base     Base           940.00       94.000 %
Orange pigment       Colorant        60.00        6.000 %
--------------------------------------------------------------
Total (calculated)                 1000.00      100.000 %   matches

> Preparation notes   > Results   > Documents   > Versions
```

Typed values appear in input boxes. Calculated values appear as plain text on a tinted background with a "calculated" label, so the difference does not depend on color alone.

A **preparation sheet** shows the recipe in large, clear text for use while mixing, and can be printed. **(call)**

### Welcome

- Plays once each time ColorLab is launched, not when moving between screens.
- Lasts exactly four seconds, including the transition to Home. No click is needed.
- Sequence: logo on a deep background, ColorLab name, then a brighter screen with "Welcome to ColorLab" and "Eng Abdelrahman Sayed".
- Cyan, magenta, yellow and dark neutrals, with a faint textile texture. No sound.
- The greeting stays exactly the same in both languages.
- If Windows is set to reduce motion, only soft fades are used. **(call)**

## 5. Calculation rules

Weights are stored in grams and can be shown in grams or kilograms. **(call)**

**Entering weights**
- Total = sum of the ingredient weights.
- Share = ingredient weight / total x 100.
- The desired batch is optional. If it differs from the total, a warning shows the difference.
- A **Scale to batch** button multiplies every weight by desired batch / total. Typed weights never change without pressing it.

**Entering percentages**
- A batch quantity is required.
- Weight = batch x percentage / 100. Changing the batch updates the calculated weights immediately.
- Shares must add up to 100%; otherwise a warning shows the difference.
- One ingredient, normally the base, can be set to **fill the rest**. Its share is 100% minus the others. If the others exceed 100%, an error is shown. **(call)**

**Both**
- Switching modes converts the values and keeps the same recipe.
- Calculations use full precision. Weights display to 2 decimals and shares to 3. **(call)**
- Totals count as matching within 0.01 g or 0.01%. **(call)**
- An empty or zero total shows no shares, never an error value.
- Arabic and Western digits can both be typed. Numbers display in Western digits. **(call)**
- No ingredient limits are built in. The PRD gives none, so ColorLab must not invent them.

**Saving**
- A name is required. Negative or non-numeric quantities block saving.
- Mismatched totals and missing quantities show a warning, and the user may still save. **(call)**
- Leaving with unsaved changes asks first.

## 6. Information kept

- **Recipe:** kind (color formulation or printing paste), name, reference number, target reference, paste/base type, ingredients, entry mode, batch, fabric, linked paste recipe, intended application, preparation notes, dated results, documents, dates and version.
- **Ingredient:** linked material or a typed name, role, quantity and note. It keeps a copy of the material name, supplier and code, so later edits to the material do not rewrite old recipes.
- **Color reference:** exact code, system (Pantone, other standard or own), name, optional on-screen color and notes. The on-screen color is always labeled approximate.
- **Fabric:** name, composition, unprinted color, characteristics, supplier, reference and notes on effect.
- **Material:** name, category, supplier, product code, characteristics, printing notes and documents.
- **Supplier:** name, contact details and notes.
- **Document:** title, category, supplier, document date or version, description, tags, notes, upload date, file versions and linked records.

Apart from the recipe rules above, only a record's name, title or code is required. Everything else can be blank.

Categories and paste types are open lists: pick a suggestion or type a new one, which is then suggested next time. **(call)**

Codes are saved exactly as typed. Search ignores letter case, extra spaces and common Arabic spelling differences. Adding a code that already exists shows a warning and a link to it. **(call)**

### Versions, copies and fabric adjustments

- Every save of a recipe adds a version. Older versions can be viewed, compared, or used to start a new recipe.
- **Duplicate** creates a separate record linked to the exact version it came from. The original does not change.
- **Adjust for another fabric** creates a linked copy and records the new fabric, what changed, why, and the observed result.
- Compare works on any two recipes or versions. It matches ingredients and shows differences in weight and share.
- A fabric's page lists earlier adjustments, so they can be reused.
- Adjustments and results always read as records of what happened, never as predictions.

### Documents

- Several files can be uploaded together. The limit is 100 MB per file. **(call)**
- PDFs, images and plain text open inside ColorLab. Other files, such as Word and Excel, are downloaded to open in their own program.
- Replacing a file keeps the earlier one and all links.
- Document search covers the details entered, not the text inside files. **(call)**
- Recipes show their own documents and those of the materials they use.

### Deleting

Deleted records move to **Deleted items** in Settings and can be restored. Recipes that used them keep showing the saved names. The first version has no permanent delete. **(call)**

## 7. Files on disk

```text
data/
  settings.json
  recipes/<id>/current.json
  recipes/<id>/versions/0001.json
  references/<id>.json
  fabrics/<id>.json
  materials/<id>.json
  suppliers/<id>.json
  documents/<id>/record.json
  documents/<id>/files/0001-<original name>
  deleted/
```

- Each record is a readable JSON file, and uploaded documents keep their original format.
- A save writes a temporary file, then swaps it in, so a power cut cannot leave half a file.
- If the same record was changed in another tab, saving warns instead of overwriting.
- A damaged file is reported by name and left untouched. The rest of the app keeps working.
- If saving fails, the message says so and the typed work stays on screen.
- Backup means copying `data` while ColorLab is closed.
- `data` is excluded from Git.

## 8. Language

- Arabic uses a full right-to-left layout and English uses left-to-right. Codes, numbers and units keep their correct direction.
- The first launch is in Arabic; one click switches it, and the choice is remembered. **(call)**
- Switching language never changes saved values.
- In Arabic, established terms also show the English term where useful.
- Hovering, focusing or tapping a term shows a short Arabic explanation, in either interface language.
- The Arabic textile terms need a review by the user, because the PRD does not supply translations.

## 9. How it is built

- React and TypeScript with Vite for the screens.
- A small Node.js and TypeScript helper with Fastify for files. It also serves the built app.
- The calculation rules live in one separate module with no screen or file code.
- One shared set of record definitions is checked by both the screens and the helper.
- Fonts and images are included, so nothing loads from the internet.

### Testing

- Automated tests written first for calculations, versions, file saving and damaged files.
- Browser tests for PRD workflows A to E, in both languages.
- A timing check for the four-second welcome.
- A final check of the packaged folder with Node.js unavailable on the PATH, in a path containing spaces and Arabic letters.

## 10. Build order

Each stage ends with something that can be opened and tried.

1. **Foundation:** starter, saving, both languages, navigation, welcome, Home, and a first packaged folder.
2. **Recipes:** materials, suppliers, color formulations, printing paste, calculations and the recipe library.
3. **Color and fabric:** color references, fabrics, adjustments, versions, comparison and history.
4. **Documents:** uploads, viewing and links from recipes and materials.
5. **Finish:** search across everything, help text, preparation sheet, full testing and the final folder.

## 11. Left to the builder

Exact spacing, icons, component structure, wording of ordinary messages and internal naming, within the rules above.
