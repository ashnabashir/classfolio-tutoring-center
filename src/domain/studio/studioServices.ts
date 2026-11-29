import type { StudioRole, StudioWorkflow } from "./workflowPolicies";
import {
  canEditWorkflow,
  canViewWorkflow,
  evaluateTransition,
  workflowDueAt,
  workflowPolicy,
} from "./workflowPolicies";
export interface StudioActor {
  id: string;
  role: StudioRole;
  scopeIds: string[];
  active: boolean;
}
export interface EnquiryRecord {
  id: string;
  guardianName: string;
  studentName: string;
  email: string;
  subjects: string[];
  yearLevel: string;
  status:
    | "new"
    | "contacted"
    | "qualified"
    | "trial-booked"
    | "waitlisted"
    | "converted"
    | "closed";
  assignedTo?: string;
  createdAt: string;
  nextActionAt?: string;
  notes: string[];
}
export interface AdmissionRecord {
  id: string;
  enquiryId: string;
  studentId?: string;
  status:
    "draft" | "submitted" | "reviewing" | "accepted" | "declined" | "withdrawn";
  consentsComplete: boolean;
  documentsComplete: boolean;
  learningSummary: string;
  medicalSummary?: string;
  reviewerId?: string;
  decisionNote?: string;
  updatedAt: string;
}
export interface GoalRecord {
  id: string;
  studentId: string;
  title: string;
  baseline?: number;
  target?: number;
  progress: number;
  dueAt: string;
  status: "not-started" | "in-progress" | "achieved" | "paused";
  evidence: string[];
}
export interface PlanRecord {
  id: string;
  studentId: string;
  ownerTutorId: string;
  status: "draft" | "active" | "superseded" | "completed";
  strengths: string[];
  needs: string[];
  strategies: string[];
  goalIds: string[];
  reviewAt: string;
  guardianApprovedAt?: string;
  version: number;
}
export interface CredentialRecord {
  id: string;
  tutorId: string;
  type: string;
  status: "pending" | "valid" | "expiring" | "expired" | "rejected";
  issuedAt: string;
  expiresAt?: string;
  verifiedBy?: string;
  documentId?: string;
}
export interface RoomRule {
  id: string;
  name: string;
  capacity: number;
  features: string[];
  accessible: boolean;
  openFrom: string;
  openUntil: string;
  turnaroundMinutes: number;
  active: boolean;
}
export interface BookingWindow {
  id: string;
  roomId: string;
  tutorId: string;
  studentIds: string[];
  startsAt: string;
  endsAt: string;
  requiredFeatures: string[];
  status: "reserved" | "cancelled";
}
export interface RecurringRequest {
  id: string;
  startsAt: string;
  durationMinutes: number;
  frequency: "weekly" | "fortnightly" | "monthly";
  interval: number;
  weekdays: number[];
  endsAt?: string;
  occurrenceLimit?: number;
  skipDates: string[];
  timezone: string;
}
export interface CreditLedgerEntry {
  id: string;
  accountId: string;
  type:
    | "purchase"
    | "reserve"
    | "release"
    | "consume"
    | "expire"
    | "freeze"
    | "unfreeze"
    | "transfer-in"
    | "transfer-out"
    | "refund"
    | "adjust";
  amount: number;
  balanceAfter: number;
  occurredAt: string;
  reference: string;
  relatedId?: string;
}
export interface PayEntry {
  id: string;
  tutorId: string;
  kind: "teaching" | "planning" | "admin" | "meeting" | "bonus" | "deduction";
  minutes: number;
  rateCents: number;
  flatCents?: number;
  status: "draft" | "submitted" | "approved" | "paid";
  date: string;
  lessonId?: string;
}
export interface InvoiceDraft {
  id: string;
  guardianId: string;
  studentId: string;
  currency: string;
  lines: {
    description: string;
    quantity: number;
    unitCents: number;
    discountCents: number;
    taxRate: number;
  }[];
  paymentsCents: number;
  refundsCents: number;
  dueAt: string;
  status: "draft" | "sent" | "partial" | "paid" | "overdue" | "void";
}
export interface SafeguardingCase {
  id: string;
  studentId: string;
  reportedBy: string;
  reportedAt: string;
  summary: string;
  immediateRisk: boolean;
  actions: string[];
  leadId: string;
  status: "open" | "monitoring" | "referred" | "closed";
  accessLog: { actorId: string; at: string; purpose: string }[];
}
export interface StudioMessage {
  id: string;
  threadId: string;
  senderId: string;
  recipientIds: string[];
  body: string;
  channel: "portal" | "email" | "sms" | "internal";
  status: "draft" | "queued" | "sent" | "delivered" | "failed" | "read";
  sentAt?: string;
  templateVariables: Record<string, string>;
}
export interface BackupEnvelope {
  product: "classfolio";
  schemaVersion: number;
  createdAt: string;
  checksum: string;
  counts: Record<string, number>;
  payload: unknown;
}
export interface ServiceIssue {
  code: string;
  message: string;
  severity: "error" | "warning";
}
export interface ServiceResult<T> {
  ok: boolean;
  value?: T;
  issues: ServiceIssue[];
}
const error = (code: string, message: string): ServiceIssue => ({
  code,
  message,
  severity: "error",
});
const warning = (code: string, message: string): ServiceIssue => ({
  code,
  message,
  severity: "warning",
});
const result = <T>(
  value: T,
  issues: ServiceIssue[] = [],
): ServiceResult<T> => ({
  ok: !issues.some((item) => item.severity === "error"),
  value,
  issues,
});
const minutes = (value: string) => {
  const [hour, minute] = value.split(":").map(Number);
  return hour * 60 + minute;
};
const overlaps = (aStart: string, aEnd: string, bStart: string, bEnd: string) =>
  Date.parse(aStart) < Date.parse(bEnd) &&
  Date.parse(aEnd) > Date.parse(bStart);
export function authorize(
  actor: StudioActor,
  workflow: StudioWorkflow,
  operation: "view" | "edit",
  scopeId?: string,
): ServiceIssue[] {
  const issues: ServiceIssue[] = [];
  if (!actor.active)
    issues.push(error("actor-inactive", "The actor is inactive."));
  const allowed =
    operation === "view"
      ? canViewWorkflow(workflow, actor.role)
      : canEditWorkflow(workflow, actor.role);
  if (!allowed)
    issues.push(
      error("role-denied", `${actor.role} cannot ${operation} ${workflow}.`),
    );
  if (scopeId && actor.scopeIds.length && !actor.scopeIds.includes(scopeId))
    issues.push(
      error("scope-denied", "The record is outside the actor scope."),
    );
  return issues;
}
export function progressEnquiry(
  enquiry: EnquiryRecord,
  to: EnquiryRecord["status"],
  actor: StudioActor,
  reason?: string,
) {
  const issues = authorize(actor, "enquiry", "edit");
  const decision = evaluateTransition(
    "enquiry",
    enquiry.status,
    to,
    actor.role,
    reason,
  );
  if (!decision.allowed)
    issues.push(
      ...decision.reasons.map((message) => error("transition", message)),
    );
  if (to === "contacted" && !enquiry.email)
    issues.push(error("contact", "A contact route is required."));
  if (to === "qualified" && !enquiry.subjects.length)
    issues.push(error("subjects", "Requested subjects are required."));
  return result(
    {
      ...enquiry,
      status: to,
      notes: reason ? [...enquiry.notes, reason] : enquiry.notes,
    },
    issues,
  );
}
export function admissionReadiness(admission: AdmissionRecord) {
  const issues: ServiceIssue[] = [];
  if (!admission.consentsComplete)
    issues.push(error("consents", "Required consents are incomplete."));
  if (!admission.documentsComplete)
    issues.push(error("documents", "Required documents are incomplete."));
  if (admission.learningSummary.trim().length < 20)
    issues.push(
      error(
        "learning-summary",
        "Learning summary needs enough context for review.",
      ),
    );
  if (admission.medicalSummary && admission.medicalSummary.length > 2000)
    issues.push(
      warning(
        "medical-minimization",
        "Review whether all medical detail is necessary.",
      ),
    );
  return result(admission, issues);
}
export function decideAdmission(
  admission: AdmissionRecord,
  decision: "accepted" | "declined",
  actor: StudioActor,
  note: string,
) {
  const issues = authorize(actor, "admission", "edit");
  issues.push(...admissionReadiness(admission).issues);
  const transition = evaluateTransition(
    "admission",
    admission.status,
    decision,
    actor.role,
    note,
    actor.role,
  );
  if (!transition.allowed)
    issues.push(
      ...transition.reasons.map((message) => error("transition", message)),
    );
  if (note.trim().length < 10)
    issues.push(
      error("decision-note", "A meaningful decision note is required."),
    );
  return result(
    {
      ...admission,
      status: decision,
      decisionNote: note,
      reviewerId: actor.id,
      updatedAt: new Date().toISOString(),
    },
    issues,
  );
}
export function evaluateGoal(goal: GoalRecord) {
  const issues: ServiceIssue[] = [];
  if (!goal.title.trim())
    issues.push(error("title", "Goal title is required."));
  if (goal.progress < 0 || goal.progress > 100)
    issues.push(error("progress", "Progress must be between 0 and 100."));
  if (
    goal.baseline !== undefined &&
    goal.target !== undefined &&
    goal.baseline === goal.target
  )
    issues.push(warning("target", "Target should differ from baseline."));
  if (Date.parse(goal.dueAt) < Date.now() && goal.status !== "achieved")
    issues.push(warning("overdue", "Goal review is overdue."));
  if (goal.status === "achieved" && !goal.evidence.length)
    issues.push(error("evidence", "Achieved goals require evidence."));
  return result(goal, issues);
}
export function validatePlan(plan: PlanRecord, goals: GoalRecord[]) {
  const issues: ServiceIssue[] = [];
  if (!plan.strengths.length)
    issues.push(error("strengths", "Record at least one strength."));
  if (!plan.needs.length)
    issues.push(error("needs", "Record at least one learning need."));
  if (!plan.strategies.length)
    issues.push(error("strategies", "Record at least one strategy."));
  const linked = goals.filter((goal) => plan.goalIds.includes(goal.id));
  if (linked.length !== plan.goalIds.length)
    issues.push(error("goals", "One or more linked goals are missing."));
  if (linked.some((goal) => goal.studentId !== plan.studentId))
    issues.push(
      error("goal-owner", "All goals must belong to the plan student."),
    );
  if (plan.status === "active" && Date.parse(plan.reviewAt) <= Date.now())
    issues.push(warning("review", "Active plan review date has passed."));
  return result(plan, issues);
}
export function credentialHealth(
  credentials: CredentialRecord[],
  requiredTypes: string[],
  asOf = new Date(),
) {
  const current = credentials.filter(
    (item) =>
      item.status === "valid" &&
      (!item.expiresAt || Date.parse(item.expiresAt) > asOf.getTime()),
  );
  const missing = requiredTypes.filter(
    (type) => !current.some((item) => item.type === type),
  );
  const expiring = current.filter(
    (item) =>
      item.expiresAt &&
      Date.parse(item.expiresAt) - asOf.getTime() <= 60 * 86400000,
  );
  return {
    eligible: missing.length === 0,
    missing,
    expiring,
    issues: [
      ...missing.map((type) =>
        error("credential-missing", `${type} is not current.`),
      ),
      ...expiring.map((item) =>
        warning("credential-expiring", `${item.type} expires soon.`),
      ),
    ],
  };
}
export function roomConflicts(
  candidate: BookingWindow,
  room: RoomRule,
  existing: BookingWindow[],
) {
  const issues: ServiceIssue[] = [];
  if (!room.active) issues.push(error("room-inactive", "Room is inactive."));
  if (candidate.studentIds.length > room.capacity)
    issues.push(
      error("capacity", `${room.name} capacity is ${room.capacity}.`),
    );
  for (const feature of candidate.requiredFeatures)
    if (!room.features.includes(feature))
      issues.push(error("feature", `${room.name} lacks ${feature}.`));
  const start = new Date(candidate.startsAt),
    end = new Date(candidate.endsAt);
  if (end <= start)
    issues.push(error("time-order", "Booking end must follow start."));
  const dayStart = minutes(room.openFrom),
    dayEnd = minutes(room.openUntil),
    startMinute = start.getHours() * 60 + start.getMinutes(),
    endMinute = end.getHours() * 60 + end.getMinutes();
  if (startMinute < dayStart || endMinute > dayEnd)
    issues.push(
      error("operating-hours", "Booking is outside room operating hours."),
    );
  for (const booking of existing.filter(
    (item) =>
      item.roomId === candidate.roomId &&
      item.status === "reserved" &&
      item.id !== candidate.id,
  )) {
    const bufferedStart = new Date(
      Date.parse(booking.startsAt) - room.turnaroundMinutes * 60000,
    ).toISOString();
    const bufferedEnd = new Date(
      Date.parse(booking.endsAt) + room.turnaroundMinutes * 60000,
    ).toISOString();
    if (
      overlaps(candidate.startsAt, candidate.endsAt, bufferedStart, bufferedEnd)
    )
      issues.push(
        error("room-overlap", `Room conflicts with booking ${booking.id}.`),
      );
  }
  return result(candidate, issues);
}
export function expandRecurrence(
  request: RecurringRequest,
  maxOccurrences = 104,
) {
  const issues: ServiceIssue[] = [];
  if (request.durationMinutes < 15 || request.durationMinutes > 480)
    issues.push(
      error("duration", "Duration must be between 15 and 480 minutes."),
    );
  if (!request.endsAt && !request.occurrenceLimit)
    issues.push(
      error("bounded", "Recurrence must have an end or occurrence limit."),
    );
  if (request.interval < 1)
    issues.push(error("interval", "Interval must be positive."));
  if (issues.some((item) => item.severity === "error"))
    return result<string[]>([], issues);
  const occurrences: string[] = [];
  const cursor = new Date(request.startsAt);
  const limit = Math.min(
    request.occurrenceLimit ?? maxOccurrences,
    maxOccurrences,
  );
  const end = request.endsAt ? Date.parse(request.endsAt) : Infinity;
  let guard = 0;
  while (
    occurrences.length < limit &&
    cursor.getTime() <= end &&
    guard < 3660
  ) {
    const dateKey = cursor.toISOString().slice(0, 10);
    const weekdayMatch =
      !request.weekdays.length || request.weekdays.includes(cursor.getDay());
    if (weekdayMatch && !request.skipDates.includes(dateKey))
      occurrences.push(cursor.toISOString());
    if (request.frequency === "monthly")
      cursor.setMonth(cursor.getMonth() + request.interval);
    else
      cursor.setDate(
        cursor.getDate() +
          (request.frequency === "fortnightly" ? 14 : 7) * request.interval,
      );
    guard++;
  }
  if (occurrences.length === maxOccurrences)
    issues.push(warning("horizon", "Expansion reached the safety horizon."));
  return result(occurrences, issues);
}
export function reconcileCredits(entries: CreditLedgerEntry[]) {
  const issues: ServiceIssue[] = [];
  const sorted = [...entries].sort((a, b) =>
    a.occurredAt.localeCompare(b.occurredAt),
  );
  let balance = 0;
  const references = new Set<string>();
  for (const entry of sorted) {
    if (references.has(entry.reference))
      issues.push(
        error("duplicate-reference", `Duplicate reference ${entry.reference}.`),
      );
    references.add(entry.reference);
    const direction = [
      "purchase",
      "release",
      "unfreeze",
      "transfer-in",
      "adjust",
    ].includes(entry.type)
      ? 1
      : -1;
    balance += entry.amount * direction;
    if (balance < 0)
      issues.push(
        error(
          "negative-balance",
          `Entry ${entry.id} makes the balance negative.`,
        ),
      );
    if (entry.balanceAfter !== balance)
      issues.push(
        error(
          "balance-mismatch",
          `Entry ${entry.id} expected balance ${balance}.`,
        ),
      );
  }
  return {
    balance,
    issues,
    valid: !issues.some((item) => item.severity === "error"),
  };
}
export function transferCredits(
  from: CreditLedgerEntry[],
  to: CreditLedgerEntry[],
  amount: number,
  reference: string,
  at = new Date(),
) {
  const issues: ServiceIssue[] = [];
  if (amount <= 0)
    issues.push(error("amount", "Transfer amount must be positive."));
  const fromState = reconcileCredits(from),
    toState = reconcileCredits(to);
  issues.push(...fromState.issues, ...toState.issues);
  if (fromState.balance < amount)
    issues.push(
      error("insufficient", "Source account has insufficient credits."),
    );
  if (from[0]?.accountId === to[0]?.accountId)
    issues.push(error("same-account", "Source and destination must differ."));
  const transferId = `transfer-${reference}`;
  const out: CreditLedgerEntry = {
    id: `${transferId}-out`,
    accountId: from[0]?.accountId ?? "",
    type: "transfer-out",
    amount,
    balanceAfter: fromState.balance - amount,
    occurredAt: at.toISOString(),
    reference: `${reference}-out`,
    relatedId: `${transferId}-in`,
  };
  const incoming: CreditLedgerEntry = {
    id: `${transferId}-in`,
    accountId: to[0]?.accountId ?? "",
    type: "transfer-in",
    amount,
    balanceAfter: toState.balance + amount,
    occurredAt: at.toISOString(),
    reference: `${reference}-in`,
    relatedId: out.id,
  };
  return result({ out, incoming }, issues);
}
export function calculatePay(entries: PayEntry[]) {
  const issues: ServiceIssue[] = [];
  let gross = 0;
  for (const entry of entries) {
    if (entry.minutes < 0)
      issues.push(error("minutes", `Entry ${entry.id} has negative minutes.`));
    if (entry.rateCents < 0)
      issues.push(error("rate", `Entry ${entry.id} has a negative rate.`));
    if (entry.kind === "teaching" && !entry.lessonId)
      issues.push(
        error("lesson", `Teaching entry ${entry.id} requires a lesson.`),
      );
    const amount =
      entry.flatCents ?? Math.round((entry.minutes / 60) * entry.rateCents);
    gross += entry.kind === "deduction" ? -Math.abs(amount) : amount;
  }
  return {
    grossCents: gross,
    issues,
    valid: !issues.some((item) => item.severity === "error"),
  };
}
export function invoiceTotals(invoice: InvoiceDraft, asOf = new Date()) {
  const issues: ServiceIssue[] = [];
  let subtotal = 0,
    discount = 0,
    tax = 0;
  for (const line of invoice.lines) {
    if (line.quantity <= 0)
      issues.push(
        error("quantity", `${line.description} quantity must be positive.`),
      );
    const base = line.quantity * line.unitCents;
    const applied = Math.min(Math.max(0, line.discountCents), base);
    subtotal += base;
    discount += applied;
    tax += Math.round((base - applied) * line.taxRate);
  }
  const total = subtotal - discount + tax;
  const paid = invoice.paymentsCents - invoice.refundsCents;
  const balance = Math.max(0, total - paid);
  const status =
    invoice.status === "void" || invoice.status === "draft"
      ? invoice.status
      : balance === 0
        ? "paid"
        : paid > 0
          ? "partial"
          : Date.parse(invoice.dueAt) < asOf.getTime()
            ? "overdue"
            : "sent";
  return {
    subtotalCents: subtotal,
    discountCents: discount,
    taxCents: tax,
    totalCents: total,
    paidCents: paid,
    balanceCents: balance,
    status,
    issues,
  };
}
export function renderTemplate(
  template: string,
  variables: Record<string, string>,
) {
  const missing = new Set<string>();
  const value = template.replace(
    /\{\{\s*([\w.]+)\s*\}\}/g,
    (_, key: string) => {
      const replacement = variables[key];
      if (replacement === undefined) {
        missing.add(key);
        return `{{${key}}}`;
      }
      return replacement;
    },
  );
  return { value, missing: [...missing], valid: missing.size === 0 };
}
export function queueMessage(
  message: StudioMessage,
  allowedRecipientIds: string[],
  template: string,
) {
  const issues: ServiceIssue[] = [];
  if (!message.recipientIds.length)
    issues.push(error("recipients", "At least one recipient is required."));
  for (const recipient of message.recipientIds)
    if (!allowedRecipientIds.includes(recipient))
      issues.push(error("scope", `Recipient ${recipient} is outside scope.`));
  if (message.recipientIds.includes(message.senderId))
    issues.push(warning("self-message", "Sender is also a recipient."));
  const rendered = renderTemplate(template, message.templateVariables);
  for (const key of rendered.missing)
    issues.push(
      error("template-variable", `Missing template variable ${key}.`),
    );
  if (message.channel === "sms" && rendered.value.length > 480)
    issues.push(
      warning("sms-length", "SMS content may be split into multiple messages."),
    );
  return result(
    { ...message, body: rendered.value, status: "queued" as const },
    issues,
  );
}
export function accessSafeguardingCase(
  caseRecord: SafeguardingCase,
  actor: StudioActor,
  purpose: string,
) {
  const issues = authorize(actor, "safeguarding", "view", caseRecord.studentId);
  if (purpose.trim().length < 10)
    issues.push(error("purpose", "A specific access purpose is required."));
  if (issues.some((item) => item.severity === "error"))
    return result(caseRecord, issues);
  return result(
    {
      ...caseRecord,
      accessLog: [
        ...caseRecord.accessLog,
        { actorId: actor.id, at: new Date().toISOString(), purpose },
      ],
    },
    issues,
  );
}
export function closeSafeguardingCase(
  caseRecord: SafeguardingCase,
  actor: StudioActor,
  reason: string,
) {
  const issues = authorize(actor, "safeguarding", "edit", caseRecord.studentId);
  if (
    caseRecord.immediateRisk &&
    !caseRecord.actions.some((action) => /refer|emergency|lead/i.test(action))
  )
    issues.push(
      error("immediate-risk", "Immediate risk requires documented escalation."),
    );
  if (reason.trim().length < 20)
    issues.push(
      error("closure-reason", "A detailed closure reason is required."),
    );
  return result(
    {
      ...caseRecord,
      status: "closed" as const,
      actions: [...caseRecord.actions, `Closed: ${reason}`],
    },
    issues,
  );
}
export function reportRows<T extends Record<string, unknown>>(
  rows: T[],
  columns: (keyof T)[],
  predicate: (row: T) => boolean = () => true,
) {
  return rows
    .filter(predicate)
    .map((row) =>
      Object.fromEntries(
        columns.map((column) => [String(column), row[column]]),
      ),
    );
}
export function csv(rows: Record<string, unknown>[]) {
  if (!rows.length) return "";
  const headings = Object.keys(rows[0]);
  const escape = (value: unknown) => {
    const text = Array.isArray(value) ? value.join("; ") : String(value ?? "");
    return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  };
  return [
    headings.map(escape).join(","),
    ...rows.map((row) =>
      headings.map((heading) => escape(row[heading])).join(","),
    ),
  ].join("\n");
}
export function validateBackup(
  envelope: BackupEnvelope,
  supportedVersion: number,
) {
  const issues: ServiceIssue[] = [];
  if (envelope.product !== "classfolio")
    issues.push(error("product", "Backup belongs to another product."));
  if (envelope.schemaVersion !== supportedVersion)
    issues.push(
      error("version", `Unsupported schema version ${envelope.schemaVersion}.`),
    );
  if (!envelope.checksum.trim())
    issues.push(error("checksum", "Backup checksum is missing."));
  if (!envelope.payload || typeof envelope.payload !== "object")
    issues.push(error("payload", "Backup payload must be an object."));
  for (const [name, count] of Object.entries(envelope.counts))
    if (!Number.isInteger(count) || count < 0)
      issues.push(error("count", `${name} has an invalid count.`));
  return result(envelope, issues);
}
export function workflowDashboard(
  actor: StudioActor,
  records: {
    workflow: StudioWorkflow;
    status: string;
    createdAt: string;
    scopeId?: string;
  }[],
) {
  return records
    .filter(
      (record) =>
        canViewWorkflow(record.workflow, actor.role) &&
        (!record.scopeId ||
          !actor.scopeIds.length ||
          actor.scopeIds.includes(record.scopeId)),
    )
    .map((record) => {
      const policy = workflowPolicy(record.workflow);
      const dueAt = workflowDueAt(record.workflow, record.createdAt);
      return {
        ...record,
        title: policy.title,
        dueAt,
        overdue: Date.parse(dueAt) < Date.now(),
        blockers: policy.blockers.length,
      };
    })
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt));
}
