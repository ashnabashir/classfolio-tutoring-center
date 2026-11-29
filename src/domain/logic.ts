import type {
  AppData,
  Assessment,
  Invoice,
  Lesson,
  LessonPackage,
  ScheduleConflict,
  Student,
  TimesheetEntry,
  Tutor,
  ValidationIssue,
} from "./types";

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export const money = (cents: number, currency = "USD") =>
  new Intl.NumberFormat(undefined, { style: "currency", currency }).format(
    cents / 100,
  );

export const shortDate = (value: string | Date) =>
  new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(
    new Date(value),
  );

export const longDate = (value: string | Date) =>
  new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));

export const time = (value: string | Date) =>
  new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));

export const dateInputValue = (value: string | Date) => {
  const date = new Date(value);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
};

export const fullName = (person: { firstName: string; lastName: string }) =>
  `${person.firstName} ${person.lastName}`;

export const initials = (person: { firstName: string; lastName: string }) =>
  `${person.firstName[0] ?? ""}${person.lastName[0] ?? ""}`.toUpperCase();

export const lessonMinutes = (lesson: Pick<Lesson, "start" | "end">) =>
  Math.max(
    0,
    Math.round(
      (new Date(lesson.end).getTime() - new Date(lesson.start).getTime()) /
        60_000,
    ),
  );

export const overlaps = (
  startA: string | Date,
  endA: string | Date,
  startB: string | Date,
  endB: string | Date,
) =>
  new Date(startA).getTime() < new Date(endB).getTime() &&
  new Date(endA).getTime() > new Date(startB).getTime();

const minutesOfDay = (value: string) => {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
};

const dateMinutes = (value: string) => {
  const date = new Date(value);
  return date.getHours() * 60 + date.getMinutes();
};

export function detectConflicts(
  candidate: Lesson,
  data: AppData,
): ScheduleConflict[] {
  const conflicts: ScheduleConflict[] = [];
  const start = new Date(candidate.start);
  const end = new Date(candidate.end);
  if (
    !Number.isFinite(start.getTime()) ||
    !Number.isFinite(end.getTime()) ||
    end <= start
  ) {
    return [
      {
        type: "availability",
        severity: "error",
        message: "End time must be after start time.",
      },
    ];
  }
  const tutor = data.tutors.find((item) => item.id === candidate.tutorId);
  const room = data.rooms.find((item) => item.id === candidate.roomId);
  const active = data.lessons.filter(
    (lesson) =>
      lesson.id !== candidate.id &&
      lesson.status !== "cancelled" &&
      overlaps(candidate.start, candidate.end, lesson.start, lesson.end),
  );

  for (const lesson of active) {
    if (lesson.tutorId === candidate.tutorId) {
      conflicts.push({
        type: "tutor",
        severity: "error",
        lessonId: lesson.id,
        message: `${tutor ? fullName(tutor) : "Tutor"} is already assigned at this time.`,
      });
    }
    const shared = lesson.studentIds.filter((id) =>
      candidate.studentIds.includes(id),
    );
    for (const studentId of shared) {
      const student = data.students.find((item) => item.id === studentId);
      conflicts.push({
        type: "student",
        severity: "error",
        lessonId: lesson.id,
        message: `${student ? fullName(student) : "A student"} is already booked at this time.`,
      });
    }
    if (
      candidate.delivery === "in-person" &&
      lesson.delivery === "in-person" &&
      candidate.roomId &&
      candidate.roomId === lesson.roomId
    ) {
      conflicts.push({
        type: "room",
        severity: "error",
        lessonId: lesson.id,
        message: `${room?.name ?? "Room"} is already occupied at this time.`,
      });
    }
  }

  if (room && candidate.studentIds.length > room.capacity) {
    conflicts.push({
      type: "capacity",
      severity: "error",
      message: `${room.name} seats ${room.capacity}; this lesson has ${candidate.studentIds.length} students.`,
    });
  }

  if (tutor) {
    const day = start.getDay();
    const lessonStart = dateMinutes(candidate.start);
    const lessonEnd = dateMinutes(candidate.end);
    const available = tutor.availability.some(
      (window) =>
        window.day === day &&
        lessonStart >= minutesOfDay(window.start) &&
        lessonEnd <= minutesOfDay(window.end),
    );
    if (!available) {
      conflicts.push({
        type: "availability",
        severity: "warning",
        message: `${fullName(tutor)} is outside their stated availability.`,
      });
    }
    if (!tutor.subjects.includes(candidate.subject)) {
      conflicts.push({
        type: "availability",
        severity: "warning",
        message: `${fullName(tutor)} does not list ${candidate.subject} as a teaching subject.`,
      });
    }
  }
  return conflicts;
}

export function validateLesson(lesson: Lesson): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (!lesson.title.trim())
    issues.push({ field: "title", message: "Title is required." });
  if (!lesson.tutorId)
    issues.push({ field: "tutorId", message: "Choose a tutor." });
  if (!lesson.subject)
    issues.push({ field: "subject", message: "Choose a subject." });
  if (!lesson.studentIds.length)
    issues.push({
      field: "studentIds",
      message: "Choose at least one student.",
    });
  if (!lesson.start)
    issues.push({ field: "start", message: "Start time is required." });
  if (!lesson.end)
    issues.push({ field: "end", message: "End time is required." });
  if (lessonMinutes(lesson) < 15)
    issues.push({
      field: "end",
      message: "Lessons must be at least 15 minutes.",
    });
  if (lessonMinutes(lesson) > 240)
    issues.push({ field: "end", message: "Lessons cannot exceed 4 hours." });
  return issues;
}

export function validateStudent(student: Student): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (student.firstName.trim().length < 2)
    issues.push({ field: "firstName", message: "Enter a first name." });
  if (student.lastName.trim().length < 2)
    issues.push({ field: "lastName", message: "Enter a last name." });
  if (!student.yearLevel)
    issues.push({ field: "yearLevel", message: "Choose a year level." });
  if (!student.guardianIds.length)
    issues.push({ field: "guardianIds", message: "Link a guardian." });
  if (new Date(student.birthDate) > new Date())
    issues.push({
      field: "birthDate",
      message: "Birth date cannot be in the future.",
    });
  return issues;
}

export function validateTutor(tutor: Tutor): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (!tutor.firstName.trim())
    issues.push({ field: "firstName", message: "Enter a first name." });
  if (!tutor.lastName.trim())
    issues.push({ field: "lastName", message: "Enter a last name." });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(tutor.email))
    issues.push({ field: "email", message: "Enter a valid email." });
  if (!tutor.subjects.length)
    issues.push({ field: "subjects", message: "Add at least one subject." });
  if (tutor.payRateCents < 0)
    issues.push({
      field: "payRateCents",
      message: "Pay rate cannot be negative.",
    });
  if (tutor.hourlyRateCents < tutor.payRateCents) {
    issues.push({
      field: "hourlyRateCents",
      message: "Client rate is below tutor pay rate.",
    });
  }
  return issues;
}

export const assessmentPercent = (assessment: Assessment) =>
  assessment.maxScore > 0 ? (assessment.score / assessment.maxScore) * 100 : 0;

export function weightedAverage(assessments: Assessment[]) {
  const valid = assessments.filter(
    (item) => item.maxScore > 0 && item.weight > 0,
  );
  const weight = valid.reduce((sum, item) => sum + item.weight, 0);
  if (!weight) return null;
  return (
    valid.reduce(
      (sum, item) => sum + assessmentPercent(item) * item.weight,
      0,
    ) / weight
  );
}

export function packageBalance(item: LessonPackage) {
  return Math.max(
    0,
    item.purchasedCredits - item.usedCredits - item.reservedCredits,
  );
}

export function packageHealth(
  item: LessonPackage,
): "healthy" | "low" | "empty" {
  const balance = packageBalance(item);
  if (balance <= 0) return "empty";
  if (balance <= Math.max(2, item.purchasedCredits * 0.2)) return "low";
  return "healthy";
}

export function invoiceSubtotal(invoice: Invoice) {
  return invoice.lines.reduce(
    (sum, line) => sum + line.quantity * line.unitPriceCents,
    0,
  );
}

export function invoiceTax(invoice: Invoice) {
  return invoice.lines.reduce(
    (sum, line) =>
      sum + Math.round(line.quantity * line.unitPriceCents * line.taxRate),
    0,
  );
}

export function invoiceTotal(invoice: Invoice) {
  return invoiceSubtotal(invoice) + invoiceTax(invoice);
}

export function invoicePaid(invoice: Invoice) {
  return invoice.payments.reduce(
    (sum, payment) => sum + payment.amountCents,
    0,
  );
}

export function invoiceBalance(invoice: Invoice) {
  return Math.max(0, invoiceTotal(invoice) - invoicePaid(invoice));
}

export function effectiveInvoiceStatus(invoice: Invoice): Invoice["status"] {
  if (invoice.status === "void" || invoice.status === "draft")
    return invoice.status;
  const balance = invoiceBalance(invoice);
  if (balance <= 0) return "paid";
  if (invoicePaid(invoice) > 0) return "partial";
  if (new Date(invoice.dueAt) < new Date()) return "overdue";
  return "sent";
}

export const timesheetPay = (entry: TimesheetEntry) =>
  Math.round((entry.minutes / 60) * entry.rateCents);

export function dateRange(daysBefore: number, daysAfter = 0) {
  const from = new Date();
  from.setHours(0, 0, 0, 0);
  from.setDate(from.getDate() - daysBefore);
  const to = new Date();
  to.setHours(23, 59, 59, 999);
  to.setDate(to.getDate() + daysAfter);
  return { from, to };
}

export const within = (value: string, from: Date, to: Date) => {
  const timeValue = new Date(value).getTime();
  return timeValue >= from.getTime() && timeValue <= to.getTime();
};

export function getDashboardMetrics(data: AppData) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const week = dateRange(0, 7);
  const todayLessons = data.lessons.filter(
    (lesson) =>
      lesson.status !== "cancelled" && within(lesson.start, today, tomorrow),
  );
  const upcoming = data.lessons.filter(
    (lesson) =>
      lesson.status === "scheduled" &&
      within(lesson.start, new Date(), week.to),
  );
  const outstanding = data.invoices.reduce(
    (sum, invoice) => sum + invoiceBalance(invoice),
    0,
  );
  const lowPackages = data.packages.filter(
    (item) => packageHealth(item) !== "healthy",
  );
  const unmarked = data.lessons.filter(
    (lesson) =>
      lesson.status === "completed" &&
      lesson.studentIds.some(
        (studentId) =>
          !data.attendance.some(
            (record) =>
              record.lessonId === lesson.id && record.studentId === studentId,
          ),
      ),
  );
  return { todayLessons, upcoming, outstanding, lowPackages, unmarked };
}

export function uniqueId(prefix: string) {
  const random =
    globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2);
  return `${prefix}-${random}`;
}

export function csvEscape(value: unknown) {
  const text = String(value ?? "");
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function toCsv(rows: Record<string, unknown>[]) {
  if (!rows.length) return "";
  const headings = Object.keys(rows[0]);
  return [
    headings.map(csvEscape).join(","),
    ...rows.map((row) =>
      headings.map((heading) => csvEscape(row[heading])).join(","),
    ),
  ].join("\n");
}
