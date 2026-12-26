# Color Lab

ColorLab is a bilingual (Arabic and English) color formulation and printing-paste workspace for textile printing. It runs locally on Windows and saves everything as files.

- [Product requirements](docs/PRD.md)
- [Design](docs/superpowers/specs/2026-12-26-colorlab-design.md)

Stage 1 of 5 is built: the starter, the welcome, navigation, both languages and saved settings. Recipes come in stage 2.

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
| `npm test` | File saving and the local helper |
| `npm run test:e2e` | The app in a browser |
| `npm run check:package` | The finished zip; run `npm run package` first |

## Make the folder to send

```powershell
npm run package
```

This creates `release/ColorLab/` and `release/ColorLab.zip`. The zip includes its own copy of Node.js, so the user installs nothing. It never includes a `data` folder.
