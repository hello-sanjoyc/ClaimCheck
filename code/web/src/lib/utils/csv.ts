export type CsvRow = (string | number)[];

function cell(value: string | number): string {
  let text = String(value);
  // Spreadsheets run text that starts with these as a formula.
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export const toCsv = (rows: CsvRow[]) => rows.map((row) => row.map(cell).join(",")).join("\r\n");

export function downloadCsv(filename: string, rows: CsvRow[]): void {
  // The byte order mark makes Excel read the file as UTF-8.
  const blob = new Blob(["\uFEFF", toCsv(rows)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
