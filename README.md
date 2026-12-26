# Color Lab

ColorLab is a bilingual (Arabic and English) color formulation and printing-paste workspace for textile printing. It runs locally on Windows and saves everything as files.

- [Product requirements](docs/PRD.md)
- [Design](docs/superpowers/specs/2026-12-26-colorlab-design.md)
- [Version 3 roadmap](docs/superpowers/specs/2026-12-26-prd-v3-roadmap.md)
- [Data folder and export file](docs/data-format.md)

The five stages of version 0.1.0 are built, and so is stage 6 of the version 3 requirements: small doses, backup, restore and export. Later stages are planned in the roadmap. [The PRD check](docs/prd-check.md) lists how each built requirement is met and what still needs a person to confirm.

## Develop

Requires Node.js 26 and Microsoft Edge.

```powershell
npm install
npm run dev
```

Open <http://127.0.0.1:5173/?launch=1>. Development data is saved in `data/`, which Git ignores.

## Test

| Command | Checks |
|---|---|
| `npm run typecheck` | Types |
| `npm test` | Calculations, record and file saving, and the local helper |
| `npm run test:e2e` | The app in a browser |
| `npm run check:package` | The finished zip; run `npm run package` first |

## Make the folder to send

```powershell
npm run package
```

This creates `release/ColorLab/` and `release/ColorLab.zip`. The zip includes its own copy of Node.js, so the user installs nothing. It never includes a `data` folder. License notices for all bundled software are collected into `app/THIRD-PARTY-LICENSES.txt`; the build stops if one is missing.

## Website

`site/` holds the public page in Arabic (`index.html`) and English (`en/index.html`). A change to it on `main` is published to GitHub Pages. Its download button always gives the `ColorLab.zip` of the latest release.

## Publish a release

1. Create a draft release on GitHub with a new tag, such as `v0.2.0`.
2. In Actions, run **Release ZIP** and enter that tag. It runs every test on Windows and attaches `ColorLab.zip` to the draft.
3. Publish the draft.
