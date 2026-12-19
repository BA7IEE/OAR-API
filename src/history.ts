export const historyLimit = 100;
const actions = [
  "create",
  "update",
  "confirm",
  "transfer",
  "status",
  "archive",
  "restore",
  "position",
  "secondary",
  "field.update",
  "import",
  "import.update",
  "merge.source",
  "merge.target",
  "merge.compensated",
  "self-fill.create",
  "privacy.cleanup",
  "member.erasure"
] as const;

export type HistoryAction = (typeof actions)[number] | "other";
export type HistorySummary = Readonly<{
  revision: number;
  createdAt: string;
  action: HistoryAction;
}>;

function invalid(): never {
  throw new Error("INVALID_HISTORY");
}

function positive(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

function utc(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString() === value
  );
}

/** Input is an already authorized JSON response. Only return safe display fields. */
export function summarizeHistory(
  memberId: string,
  currentRevision: number,
  payload: unknown
): HistorySummary[] {
  if (
    typeof memberId !== "string" ||
    !/^[a-zA-Z0-9_-]{8,80}$/.test(memberId) ||
    !positive(currentRevision) ||
    !Array.isArray(payload) ||
    payload.length > historyLimit
  ) {
    invalid();
  }
  const summaries: HistorySummary[] = [];
  let previous: number | undefined;
  for (const item of payload as unknown[]) {
    if (!item || typeof item !== "object" || Array.isArray(item)) invalid();
    const row = item as Record<string, unknown>;
    if (
      !["memberId", "revision", "action", "createdAt"].every(key =>
        Object.hasOwn(row, key)
      )
    )
      invalid();
    const { revision, createdAt, action } = row;
    if (
      row.memberId !== memberId ||
      !positive(revision) ||
      revision > currentRevision ||
      (previous !== undefined && revision >= previous) ||
      !utc(createdAt) ||
      typeof action !== "string" ||
      !action.trim()
    )
      invalid();
    previous = revision;
    summaries.push({
      revision,
      action: actions.find(value => value === action) ?? "other",
      createdAt
    });
  }
  return summaries;
}
