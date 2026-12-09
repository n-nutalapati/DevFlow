export type AnnualGoalImportRow = {
  serialNumber: string;
  title: string;
  indicators: string[];
};

export type AnnualGoalImportResult = {
  goals: AnnualGoalImportRow[];
  issues: string[];
};

function normalizeHeader(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
}

function parseIndicators(value: string): string[] {
  return value
    .replace(/\r/g, "")
    .split(/\n|(?=•\s*)/)
    .map((line) =>
      line
        .trim()
        .replace(/^(?:[•▪◦‣*+-]|\d+[.)])\s*/, "")
        .trim()
    )
    .filter(Boolean);
}

export async function parseAnnualGoalWorkbook(
  buffer: ArrayBuffer
): Promise<AnnualGoalImportResult> {
  const ExcelJS = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);

  const worksheet = workbook.worksheets[0];
  if (!worksheet) {
    throw new Error("The workbook does not contain a worksheet.");
  }

  const headers = new Map<string, number>();
  const headerRow = worksheet.getRow(1);
  for (let column = 1; column <= headerRow.cellCount; column += 1) {
    const label = normalizeHeader(headerRow.getCell(column).text);
    if (label) headers.set(label, column);
  }

  const serialColumn = [...headers].find(([header]) =>
    ["sn", "sno", "serialnumber", "serialno"].includes(header)
  )?.[1];
  const goalColumn = [...headers].find(
    ([header]) => header.includes("goal") && header.includes("name")
  )?.[1];
  const indicatorColumn = [...headers].find(
    ([header]) => header.includes("indicat") && header.includes("achiev")
  )?.[1];
  if (!serialColumn || !goalColumn || !indicatorColumn) {
    throw new Error(
      "The first worksheet must include S#N, a goal-name column, and an achievement-indicators column."
    );
  }

  const goals: AnnualGoalImportRow[] = [];
  const issues: string[] = [];
  const seenSerialNumbers = new Set<string>();

  for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber += 1) {
    const row = worksheet.getRow(rowNumber);
    const serialNumber = row.getCell(serialColumn).text.trim();
    const title = row.getCell(goalColumn).text.trim();
    const indicatorsText = row.getCell(indicatorColumn).text;
    if (!serialNumber && !title && !indicatorsText.trim()) continue;

    const problems: string[] = [];
    if (!serialNumber) problems.push("S#N is empty");
    if (!title) problems.push("goal name is empty");
    if (problems.length > 0) {
      issues.push(`Row ${rowNumber}: ${problems.join("; ")}.`);
      continue;
    }

    const normalizedSerialNumber = serialNumber.toLocaleLowerCase();
    if (seenSerialNumbers.has(normalizedSerialNumber)) {
      issues.push(`Row ${rowNumber}: duplicate S#N "${serialNumber}" skipped.`);
      continue;
    }
    seenSerialNumbers.add(normalizedSerialNumber);
    goals.push({
      serialNumber,
      title,
      indicators: parseIndicators(indicatorsText)
    });
  }

  if (goals.length === 0) {
    throw new Error("No valid goal rows were found in the first worksheet.");
  }

  return { goals, issues };
}
