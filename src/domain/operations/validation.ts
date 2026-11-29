import type { OperationalEntityName } from "./models.generated";
import { operationalSchemas, type FieldRule } from "./schemas.generated";

export interface OperationalValidationIssue {
  path: string;
  code: string;
  message: string;
  severity: "error" | "warning";
}

export interface OperationalValidationResult<T = Record<string, unknown>> {
  valid: boolean;
  value: T;
  issues: OperationalValidationIssue[];
}

const hasText = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;
const isIdentifier = (value: unknown): value is string =>
  hasText(value) && /^[a-zA-Z0-9][a-zA-Z0-9._:-]{1,127}$/.test(value);
const isDate = (value: unknown): value is string =>
  hasText(value) && Number.isFinite(Date.parse(value));
const isEmail = (value: unknown) =>
  hasText(value) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const isUrl = (value: unknown) => {
  if (!hasText(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
};
const isTime = (value: unknown) =>
  hasText(value) && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
const isStringList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => hasText(item));
const isNumberList = (value: unknown): value is number[] =>
  Array.isArray(value) &&
  value.every((item) => typeof item === "number" && Number.isFinite(item));
const isIdList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every(isIdentifier);

function issue(
  path: string,
  code: string,
  message: string,
  severity: "error" | "warning" = "error",
): OperationalValidationIssue {
  return { path, code, message, severity };
}

function validateField(
  rule: FieldRule,
  value: unknown,
  path: string,
): OperationalValidationIssue[] {
  if (value === undefined || value === null || value === "") {
    return rule.required
      ? [issue(path, "required", `${rule.label} is required.`)]
      : [];
  }
  const issues: OperationalValidationIssue[] = [];
  switch (rule.kind) {
    case "string":
      if (!hasText(value))
        issues.push(issue(path, "text", `${rule.label} must contain text.`));
      else if (value.length > 10_000)
        issues.push(issue(path, "length", `${rule.label} is too long.`));
      break;
    case "email":
      if (!isEmail(value))
        issues.push(
          issue(path, "email", `${rule.label} must be a valid email address.`),
        );
      break;
    case "url":
      if (!isUrl(value))
        issues.push(
          issue(path, "url", `${rule.label} must be an HTTP or HTTPS URL.`),
        );
      else if (String(value).startsWith("http:"))
        issues.push(
          issue(
            path,
            "url-insecure",
            `${rule.label} should use HTTPS.`,
            "warning",
          ),
        );
      break;
    case "id":
      if (!isIdentifier(value))
        issues.push(
          issue(path, "identifier", `${rule.label} is not a valid identifier.`),
        );
      break;
    case "ids":
      if (!isIdList(value))
        issues.push(
          issue(
            path,
            "identifiers",
            `${rule.label} must contain valid identifiers.`,
          ),
        );
      else if (new Set(value).size !== value.length)
        issues.push(
          issue(path, "duplicate", `${rule.label} contains duplicates.`),
        );
      break;
    case "strings":
      if (!isStringList(value))
        issues.push(
          issue(
            path,
            "text-list",
            `${rule.label} must be a list of non-empty text values.`,
          ),
        );
      else if (
        new Set(value.map((item) => item.toLowerCase())).size !== value.length
      )
        issues.push(
          issue(
            path,
            "duplicate",
            `${rule.label} contains duplicates.`,
            "warning",
          ),
        );
      break;
    case "number":
    case "money":
      if (typeof value !== "number" || !Number.isFinite(value))
        issues.push(
          issue(path, "number", `${rule.label} must be a finite number.`),
        );
      else {
        if (rule.minimum !== undefined && value < rule.minimum)
          issues.push(
            issue(
              path,
              "minimum",
              `${rule.label} must be at least ${rule.minimum}.`,
            ),
          );
        if (rule.maximum !== undefined && value > rule.maximum)
          issues.push(
            issue(
              path,
              "maximum",
              `${rule.label} must be at most ${rule.maximum}.`,
            ),
          );
        if (rule.kind === "money" && !Number.isInteger(value))
          issues.push(
            issue(
              path,
              "minor-unit",
              `${rule.label} must use whole minor currency units.`,
            ),
          );
      }
      break;
    case "numbers":
      if (!isNumberList(value))
        issues.push(
          issue(
            path,
            "number-list",
            `${rule.label} must be a finite number list.`,
          ),
        );
      break;
    case "boolean":
      if (typeof value !== "boolean")
        issues.push(
          issue(path, "boolean", `${rule.label} must be true or false.`),
        );
      break;
    case "date":
      if (!isDate(value))
        issues.push(
          issue(path, "date", `${rule.label} must be a valid date and time.`),
        );
      break;
    case "dates":
      if (!Array.isArray(value) || !value.every(isDate))
        issues.push(
          issue(path, "date-list", `${rule.label} must contain valid dates.`),
        );
      break;
    case "time":
      if (!isTime(value))
        issues.push(
          issue(path, "time", `${rule.label} must use 24-hour HH:mm format.`),
        );
      break;
    case "enum":
      if (!hasText(value) || !rule.values?.includes(value))
        issues.push(
          issue(
            path,
            "choice",
            `${rule.label} must be one of: ${rule.values?.join(", ")}.`,
          ),
        );
      break;
  }
  return issues;
}

function dateOrder(
  record: Record<string, unknown>,
  start: string,
  end: string,
  issues: OperationalValidationIssue[],
) {
  const startValue = record[start];
  const endValue = record[end];
  if (
    isDate(startValue) &&
    isDate(endValue) &&
    Date.parse(endValue) <= Date.parse(startValue)
  ) {
    issues.push(issue(end, "date-order", `${end} must be after ${start}.`));
  }
}

function nonNegative(
  record: Record<string, unknown>,
  keys: string[],
  issues: OperationalValidationIssue[],
) {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "number" && value < 0)
      issues.push(issue(key, "non-negative", `${key} cannot be negative.`));
  }
}

function percentage(
  record: Record<string, unknown>,
  keys: string[],
  issues: OperationalValidationIssue[],
) {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "number" && (value < 0 || value > 100))
      issues.push(
        issue(key, "percentage", `${key} must be between 0 and 100.`),
      );
  }
}

function entityRules(
  name: OperationalEntityName,
  record: Record<string, unknown>,
): OperationalValidationIssue[] {
  const issues: OperationalValidationIssue[] = [];
  dateOrder(record, "startsAt", "endsAt", issues);
  dateOrder(record, "periodStart", "periodEnd", issues);
  dateOrder(record, "opensAt", "closesAt", issues);
  dateOrder(record, "issuedAt", "expiresAt", issues);
  dateOrder(record, "startedAt", "completedAt", issues);
  nonNegative(
    record,
    [
      "amountCents",
      "taxCents",
      "grossCents",
      "deductionCents",
      "netCents",
      "quotedRateCents",
      "defaultRateCents",
      "replacementCostCents",
      "quantity",
      "availableQuantity",
      "capacity",
      "minimumEnrollment",
      "durationMinutes",
      "estimatedMinutes",
      "maxScore",
      "score",
      "maxPoints",
      "weight",
      "progress",
      "credits",
      "purchased",
      "available",
      "reserved",
      "consumed",
      "frozen",
      "refunded",
      "version",
      "priority",
      "rowCount",
      "validCount",
      "errorCount",
      "warningCount",
      "sizeBytes",
    ],
    issues,
  );
  percentage(record, ["chargePercent", "attendanceTarget", "progress"], issues);
  if (
    name === "resource" &&
    typeof record.availableQuantity === "number" &&
    typeof record.quantity === "number" &&
    record.availableQuantity > record.quantity
  )
    issues.push(
      issue(
        "availableQuantity",
        "inventory",
        "Available quantity cannot exceed total quantity.",
      ),
    );
  if (name === "creditAccount") {
    const purchased = Number(record.purchased ?? 0);
    const allocated =
      Number(record.available ?? 0) +
      Number(record.reserved ?? 0) +
      Number(record.consumed ?? 0) +
      Number(record.frozen ?? 0) +
      Number(record.refunded ?? 0);
    if (Math.abs(purchased - allocated) > 0.0001)
      issues.push(
        issue(
          "purchased",
          "credit-conservation",
          "Purchased credits must equal all credit buckets.",
        ),
      );
  }
  if (name === "payrollRun") {
    const gross = Number(record.grossCents ?? 0);
    const deductions = Number(record.deductionCents ?? 0);
    const net = Number(record.netCents ?? 0);
    if (gross - deductions !== net)
      issues.push(
        issue(
          "netCents",
          "payroll-balance",
          "Net pay must equal gross pay minus deductions.",
        ),
      );
  }
  if (
    name === "assessmentAttempt" &&
    typeof record.score === "number" &&
    typeof record.maxScore === "number" &&
    record.score > record.maxScore
  )
    issues.push(
      issue("score", "score-range", "Score cannot exceed maximum score."),
    );
  if (
    name === "cohort" &&
    typeof record.minimumEnrollment === "number" &&
    typeof record.capacity === "number" &&
    record.minimumEnrollment > record.capacity
  )
    issues.push(
      issue(
        "minimumEnrollment",
        "cohort-capacity",
        "Minimum enrollment cannot exceed capacity.",
      ),
    );
  if (
    name === "learningGoal" &&
    typeof record.baseline === "number" &&
    typeof record.target === "number" &&
    record.target === record.baseline
  )
    issues.push(
      issue(
        "target",
        "goal-target",
        "Target must differ from baseline.",
        "warning",
      ),
    );
  if (name === "creditTransfer" && record.fromAccountId === record.toAccountId)
    issues.push(
      issue(
        "toAccountId",
        "self-transfer",
        "Credits must transfer to a different account.",
      ),
    );
  if (
    name === "message" &&
    Array.isArray(record.recipientIds) &&
    record.recipientIds.includes(record.senderId)
  )
    issues.push(
      issue(
        "recipientIds",
        "self-message",
        "Sender cannot also be a recipient.",
        "warning",
      ),
    );
  if (name === "onlineSession" && record.recordingAllowed === true)
    issues.push(
      issue(
        "recordingAllowed",
        "privacy-review",
        "Recorded sessions require explicit consent and retention review.",
        "warning",
      ),
    );
  if (
    name === "safeguardingConcern" &&
    record.immediateRisk === true &&
    record.status === "closed"
  )
    issues.push(
      issue(
        "status",
        "risk-status",
        "An immediate-risk concern cannot be closed without referral or monitoring.",
      ),
    );
  return issues;
}

export function validateOperationalRecord<T extends object>(
  name: OperationalEntityName,
  input: T,
): OperationalValidationResult<T> {
  const schema = operationalSchemas[name];
  const record = input as Record<string, unknown>;
  const issues = schema.fields.flatMap((rule) =>
    validateField(rule, record[rule.key], rule.key),
  );
  issues.push(...entityRules(name, record));
  const known = new Set(schema.fields.map((field) => field.key));
  for (const key of Object.keys(record))
    if (!known.has(key))
      issues.push(
        issue(
          key,
          "unknown-field",
          `${key} is not part of the ${schema.label} schema.`,
          "warning",
        ),
      );
  return {
    valid: !issues.some((item) => item.severity === "error"),
    value: input,
    issues,
  };
}

export function normalizeOperationalRecord(
  name: OperationalEntityName,
  input: Record<string, unknown>,
): Record<string, unknown> {
  const schema = operationalSchemas[name];
  const normalized: Record<string, unknown> = {};
  for (const rule of schema.fields) {
    let value = input[rule.key];
    if (typeof value === "string") value = value.trim();
    if (
      (rule.kind === "strings" || rule.kind === "ids") &&
      Array.isArray(value)
    )
      value = value.map((item) => String(item).trim()).filter(Boolean);
    if (
      (rule.kind === "number" || rule.kind === "money") &&
      typeof value === "string" &&
      value.trim()
    )
      value = Number(value);
    if (rule.kind === "boolean" && typeof value === "string")
      value = value === "true" ? true : value === "false" ? false : value;
    if (value !== undefined && value !== "") normalized[rule.key] = value;
  }
  return normalized;
}

export function redactOperationalRecord(
  name: OperationalEntityName,
  input: Record<string, unknown>,
): Record<string, unknown> {
  const sensitive = new Set(
    operationalSchemas[name].fields
      .filter((field) => field.sensitive)
      .map((field) => field.key),
  );
  return Object.fromEntries(
    Object.entries(input).map(([key, value]) => [
      key,
      sensitive.has(key) ? "[REDACTED]" : value,
    ]),
  );
}

export interface ImportRowResult {
  row: number;
  value: Record<string, unknown>;
  issues: OperationalValidationIssue[];
}
export interface ImportValidationSummary {
  valid: boolean;
  rows: ImportRowResult[];
  validCount: number;
  errorCount: number;
  warningCount: number;
}
export function validateImportRows(
  name: OperationalEntityName,
  rows: unknown[],
): ImportValidationSummary {
  const results = rows.map((raw, index) => {
    if (!raw || typeof raw !== "object" || Array.isArray(raw))
      return {
        row: index + 1,
        value: {},
        issues: [issue("$", "record", "Row must be an object.")],
      };
    const value = normalizeOperationalRecord(
      name,
      raw as Record<string, unknown>,
    );
    return {
      row: index + 1,
      value,
      issues: validateOperationalRecord(name, value).issues,
    };
  });
  return {
    valid: results.every(
      (row) => !row.issues.some((item) => item.severity === "error"),
    ),
    rows: results,
    validCount: results.filter(
      (row) => !row.issues.some((item) => item.severity === "error"),
    ).length,
    errorCount: results.reduce(
      (sum, row) =>
        sum + row.issues.filter((item) => item.severity === "error").length,
      0,
    ),
    warningCount: results.reduce(
      (sum, row) =>
        sum + row.issues.filter((item) => item.severity === "warning").length,
      0,
    ),
  };
}
