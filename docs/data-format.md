# The ColorLab data folder and export file

Everything the user saves is in ordinary files, so it can be read without ColorLab. All `.json` files are UTF-8 text. `shared/records.ts` defines every field, and is what ColorLab checks the files against.

Do not edit these files while ColorLab is running.

## Folders

```text
ColorLab/
├── app/                                the program; an update replaces it
├── data/                               all current work
│   ├── format.json                     version of this folder
│   ├── settings.json                   language
│   ├── recipes/<id>/
│   │   ├── current.json                the recipe as it is now
│   │   └── versions/0001.json …        every saved version
│   ├── materials/<id>.json
│   ├── suppliers/<id>.json
│   ├── references/<id>.json            color references
│   ├── fabrics/<id>.json
│   ├── documents/<id>/
│   │   ├── record.json                 title, category, links and list of files
│   │   └── files/0001-<name> …         every uploaded file, unchanged
│   └── deleted/                        deleted items, in the same folders as above
└── data-backups/
    └── 2026-12-26 19-05-12 manual/     one backup
        ├── backup.json                 what the backup holds
        └── data/                       a complete copy of data/
```

A folder appears when something is first saved in it. A file ending in `.tmp` with a long random name is left from a save that was interrupted, and is not used.

## format.json

`{ "version": 2 }`. Data without this file is version 1, made by ColorLab 0.1.0. The records are the same in both versions.

When ColorLab starts with older data, it makes a backup and then writes this file. It makes no backup if one already holds exactly the same data. If this file is damaged, ColorLab does not start and does not change it; a backup may hold a good copy. It does not open data from a newer version. ColorLab 0.1.0 does not check the version, so do not use it with newer data.

`formatVersion` inside `settings.json` belongs to that file only. It is not the version of the data.

## Records

Every record has its own fields and these:

| Field | Meaning |
|---|---|
| `id` | Never changes. It is also the name of the file or folder. |
| `revision` | 1 when created, and one more after each save. A save based on an older revision is refused. |
| `createdAt`, `updatedAt` | Date and time in UTC. |

- **Text and codes** are saved exactly as typed.
- **`supplierId`** in materials, fabrics and documents holds only the supplier's `id`, or `null`. The name is in `suppliers`. If the supplier was deleted, its record is in `deleted/suppliers`.
- **Other links** to records hold the `id` and the name at that time. Renaming or deleting the other record does not change that name. The `id` is `null` when the name does not belong to a saved record.
- **Colors** in `references` are approximate on-screen colors, not measurements.

### Recipes

- `entry` says what each ingredient's `quantity` is: `weight` in grams, or `percent`.
- `batch` is the total weight in grams. It can be empty (`null`), and so can a quantity.
- `unit` is `g` or `kg`. It only says how weights are shown; they are always saved in grams.
- `fillKey` is the `key` of the ingredient that takes the remainder, or `null`.
- `origin` is the exact recipe version this one was copied from. `adjustment` is filled in when the copy was made for another fabric. Some older files do not have it.
- Each file in `versions/` is the complete recipe at the revision in its name. The newest is the same as `current.json`. A number above the revision in `current.json` comes from an interrupted save and is not a version.

### Documents

`files` lists every file the document has had, oldest first. On disk, the name starts with the file's `number`, and characters that Windows does not allow are replaced by `_`. Very long names are shortened. The original name is in `record.json`.

### Deleted items

Deleting moves the record to `deleted/`, with its versions or files. ColorLab never erases it.

## Backups

A backup is a complete copy of `data/`, including deleted items and uploaded files. Only files left by interrupted saves are not copied. ColorLab never deletes a backup, but the user may delete old ones.

The name holds the local date and time and the reason:

- `manual`: the user asked for it.
- `before-update`: made before older data was used by a newer ColorLab.
- `before-restore`: the work that a restore replaced.

`backup.json` holds `createdAt`, `reason`, `formatVersion` (the version of the data in it) and `contents`: the path, size and SHA-256 of every file. ColorLab restores a backup only if its files match this list exactly, so do not change anything inside a backup. The backup folder itself can be renamed.

A restore replaces everything in `data/`. While it runs, `data.restoring` and `data.replaced` can appear beside `data/`. If they are still there after a power cut, leave them and start ColorLab, which puts the folders in order.

## Export file

`ColorLab export 2026-12-26.json` holds the current records in one file, for reading or for use in another program. ColorLab cannot import it.

| Field | Meaning |
|---|---|
| `app` | `ColorLab` |
| `formatVersion` | Version of the records in this file, as in `format.json` |
| `exportedAt` | Date and time in UTC |
| `collections` | `recipes`, `materials`, `suppliers`, `references`, `fabrics` and `documents`, each a list of complete records |
| `damagedFiles` | Files that could not be read and are therefore missing from this export |

Each recipe also has `versions`: all its saved versions, newest first.

**Deleted items, uploaded files and settings are not in the export.** Documents are there with their details and file names, but not the files themselves. Use a backup to keep everything.
