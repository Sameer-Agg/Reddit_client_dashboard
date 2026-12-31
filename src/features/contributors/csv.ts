import {
  createContributorSchema,
  type contributorStatusValues,
} from "@/features/contributors/schemas";

export interface ParsedContributorRow {
  name: string;
  contact: string | null;
  reddit_username: string;
  status: (typeof contributorStatusValues)[number];
  notes: string | null;
}

export interface CsvParseResult {
  validRows: ParsedContributorRow[];
  errors: { row: number; message: string }[];
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

/** Parse CSV text into validated contributor rows with row-level error reporting. */
export function parseContributorsCsv(csvText: string): CsvParseResult {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) {
    return {
      validRows: [],
      errors: [
        {
          row: 1,
          message: "CSV must include a header row and at least one data row.",
        },
      ],
    };
  }

  const headers = splitCsvLine(lines[0]).map((h) =>
    h.toLowerCase().replace(/\s+/g, "_")
  );
  const idx = {
    name: headers.indexOf("name"),
    contact: headers.indexOf("contact"),
    redditUsername:
      headers.indexOf("reddit_username") !== -1
        ? headers.indexOf("reddit_username")
        : headers.indexOf("redditusername"),
    status: headers.indexOf("status"),
    notes: headers.indexOf("notes"),
  };

  if (idx.name === -1 || idx.redditUsername === -1) {
    return {
      validRows: [],
      errors: [
        {
          row: 1,
          message:
            'CSV header must include "name" and "reddit_username" columns.',
        },
      ],
    };
  }

  const validRows: ParsedContributorRow[] = [];
  const errors: { row: number; message: string }[] = [];

  for (let i = 1; i < lines.length; i += 1) {
    const cols = splitCsvLine(lines[i]);
    const rawStatus =
      idx.status !== -1 && cols[idx.status]
        ? cols[idx.status].toLowerCase()
        : "active";

    const parsed = createContributorSchema.safeParse({
      name: cols[idx.name] ?? "",
      contact: idx.contact !== -1 ? (cols[idx.contact] ?? "") : "",
      redditUsername: cols[idx.redditUsername] ?? "",
      status: rawStatus,
      notes: idx.notes !== -1 ? (cols[idx.notes] ?? "") : "",
    });

    if (!parsed.success) {
      errors.push({
        row: i + 1,
        message:
          parsed.error.issues[0]?.message ?? "Invalid contributor row data",
      });
      continue;
    }

    validRows.push({
      name: parsed.data.name,
      contact: parsed.data.contact || null,
      reddit_username: parsed.data.redditUsername,
      status: parsed.data.status,
      notes: parsed.data.notes || null,
    });
  }

  return { validRows, errors };
}
