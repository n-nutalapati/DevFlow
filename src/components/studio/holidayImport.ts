import type { ScheduleEvent } from "./types";

export type HolidayImportResult = {
  events: Omit<ScheduleEvent, "id">[];
  issues: string[];
};

const HOLIDAY_TYPE_DETAILS: Record<string, string> = {
  H1: "Holiday across all sites",
  H2: "Holiday for a specific site",
  F: "Flexi Holiday"
};

function normalizeHeader(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
}

function formatDate(year: number, month: number, day: number): string | null {
  const parsed = new Date(0);
  parsed.setUTCHours(0, 0, 0, 0);
  parsed.setUTCFullYear(year, month - 1, day);
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return null;
  }
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(
    2,
    "0"
  )}`;
}

function parseDate(value: unknown, date1904: boolean): string | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return formatDate(
      value.getUTCFullYear(),
      value.getUTCMonth() + 1,
      value.getUTCDate()
    );
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    const serialDay = Math.floor(value);
    const epoch = date1904
      ? Date.UTC(1904, 0, 1)
      : Date.UTC(1899, 11, 31);
    const adjustedDay =
      !date1904 && serialDay >= 60 ? serialDay - 1 : serialDay;
    const parsed = new Date(epoch + adjustedDay * 24 * 60 * 60 * 1000);
    return formatDate(
      parsed.getUTCFullYear(),
      parsed.getUTCMonth() + 1,
      parsed.getUTCDate()
    );
  }

  if (typeof value !== "string") return null;
  const text = value.trim();
  const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text);
  if (isoMatch) {
    return formatDate(
      Number(isoMatch[1]),
      Number(isoMatch[2]),
      Number(isoMatch[3])
    );
  }

  const dayFirstMatch = /^(\d{1,2})[/. -](\d{1,2})[/. -](\d{4})$/.exec(text);
  if (dayFirstMatch) {
    return formatDate(
      Number(dayFirstMatch[3]),
      Number(dayFirstMatch[2]),
      Number(dayFirstMatch[1])
    );
  }

  const monthNameMatch = /^(\d{1,2})[-\s]([a-z]+)[-\s,]+(\d{4})$/i.exec(
    text
  );
  if (monthNameMatch) {
    const monthName = monthNameMatch[2].toLowerCase().slice(0, 3);
    const month = [
      "jan",
      "feb",
      "mar",
      "apr",
      "may",
      "jun",
      "jul",
      "aug",
      "sep",
      "oct",
      "nov",
      "dec"
    ].indexOf(monthName);
    if (month >= 0) {
      return formatDate(
        Number(monthNameMatch[3]),
        month + 1,
        Number(monthNameMatch[1])
      );
    }
  }
  return null;
}

export async function parseHolidayWorkbook(
  buffer: ArrayBuffer
): Promise<HolidayImportResult> {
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

  const requiredHeaders = [
    "date",
    "weekday",
    "holidaylist",
    "holidaytype"
  ];
  const missingHeaders = requiredHeaders.filter(
    (header) => !headers.has(header)
  );
  if (missingHeaders.length > 0) {
    throw new Error(
      `The first worksheet is missing these columns: ${missingHeaders.join(
        ", "
      )}.`
    );
  }

  const dateColumn = headers.get("date")!;
  const weekdayColumn = headers.get("weekday")!;
  const holidayColumn = headers.get("holidaylist")!;
  const typeColumn = headers.get("holidaytype")!;
  const events: Omit<ScheduleEvent, "id">[] = [];
  const issues: string[] = [];

  for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber += 1) {
    const row = worksheet.getRow(rowNumber);
    const cells = [dateColumn, weekdayColumn, holidayColumn, typeColumn].map(
      (column) => row.getCell(column)
    );
    if (cells.every((cell) => !cell.text.trim())) continue;

    const date = parseDate(cells[0].value, workbook.properties.date1904);
    const weekday = cells[1].text.trim();
    const title = cells[2].text.trim();
    const holidayType = cells[3].text.trim().toUpperCase();
    const typeDetails = HOLIDAY_TYPE_DETAILS[holidayType];
    const problems: string[] = [];

    if (!date) problems.push("Date is missing or invalid");
    if (!title) problems.push("Holiday list is empty");
    if (!typeDetails) {
      problems.push("Holiday type must be H1, H2, or F");
    }

    if (problems.length > 0 || !date || !title || !typeDetails) {
      issues.push(`Row ${rowNumber}: ${problems.join("; ")}.`);
      continue;
    }

    const notes = [
      `Holiday type: ${holidayType} (${typeDetails})`,
      weekday ? `Weekday: ${weekday}` : ""
    ]
      .filter(Boolean)
      .join("\n");
    events.push({
      title,
      date,
      endDate: date,
      time: "",
      type: "Holiday",
      reminderEnabled: false,
      reminderMinutesBefore: 0,
      notes,
      completed: false,
      linkedProjectId: null
    });
  }

  return { events, issues };
}
