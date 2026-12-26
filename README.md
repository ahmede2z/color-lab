# Color Lab

ColorLab is a bilingual (Arabic and English) color formulation and printing-paste workspace for textile printing. It runs locally on Windows and saves everything as files.

- [Product requirements](docs/PRD.md)
- [Design](docs/superpowers/specs/2026-12-26-colorlab-design.md)

Stages 1 and 2 of 5 are built: the starter, both languages, materials, suppliers, color formulations, printing-paste recipes, calculations and the recipe library. Color references, fabrics, version comparison and documents come in later stages.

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
| `npm test` | Calculations, file saving and the local helper |
| `npm run test:e2e` | The app in a browser |
| `npm run check:package` | The finished zip; run `npm run package` first |

## Make the folder to send

```powershell
npm run package
```

This creates `release/ColorLab/` and `release/ColorLab.zip`. The zip includes its own copy of Node.js, so the user installs nothing. It never includes a `data` folder.
