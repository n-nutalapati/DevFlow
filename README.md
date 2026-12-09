# DevFlow

DevFlow is a browser-based personal workspace for annual goals, tasks, learning
plans, ideas, projects, schedules, notes, and bookmarks. Tasks can be grouped
by due week and broken into subtasks. Learning plans include a status, progress
tracker, and notes. Annual goals can be imported from Excel and tracked
manually against their achievement indicators.

## Requirements

- Node.js 16 or newer
- npm
- Chrome or Edge for permission-based JSON file storage

## Run locally

From the project directory:

```powershell
npm install
npx ojet serve
```

The Oracle JET CLI starts a local development server. Open the URL it prints in
the terminal.

To build the app:

```powershell
npx ojet build
```

## Data storage

On first launch in a supported browser, choose an existing JSON file or create
a new `devflow-data.json` file, then allow read/write access. DevFlow stores
tasks, goals, and workspace data in that file. It remembers the file handle in browser
storage; if the browser asks for permission again, allow access to the same file.

- If the selected file is empty, existing DevFlow data in browser localStorage
  is copied into it. The original browser data is left in place as a backup.
- If the selected file already contains DevFlow data, that file is loaded.
- Use **Choose existing JSON file** or **Create new JSON file** in the app to
  switch data files.
- The JSON file is plain text and is not encrypted. Keep it somewhere private
  and make separate backups if the data matters to you.
- Avoid editing the file outside the app while DevFlow is open; app changes
  rewrite the JSON data file.

The browser's File System Access API requires a supported browser and a secure
context (for local development, use the URL provided by `npx ojet serve`).
Browsers without this API continue to use localStorage instead; data in that
mode is not saved to the JSON file.

## Importing holidays

In **Schedule**, choose **Import Holidays** and select an `.xlsx` workbook. The
importer reads the first worksheet, using its first row as headers. Required
columns are `Date`, `Weekday`, `Holiday list`, and `Holiday type`. Holiday
types `H1`, `H2`, and `F` are saved as Holiday events, with the type and weekday
preserved in the event notes. Since this workspace is for one site, H2 holidays
are imported without a site name. Duplicate date/name/type rows are skipped;
invalid rows are reported after import.

## Importing annual goals

In **Goals**, choose the goal year and import an `.xlsx` workbook. The first
worksheet must include an `S#N` column, a goal-name column, and an
achievement-indicators column. The indicators are displayed as reference
bullets; update each goal's progress manually. Re-importing the same year
updates goal titles and indicators while preserving progress.
