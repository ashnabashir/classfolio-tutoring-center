import { describe, expect, it } from "vitest";
import { seedData } from "../data/seed";
import type { Invoice, Lesson, LessonPackage } from "./types";
import {
  detectConflicts,
  effectiveInvoiceStatus,
  invoiceBalance,
  invoiceTotal,
  packageBalance,
  timesheetPay,
  toCsv,
  validateLesson,
  weightedAverage,
} from "./logic";

describe("schedule conflict detection", () => {
  it("detects tutor, student, and room overlaps", () => {
    const existing = seedData.lessons[0];
    const candidate: Lesson = {
      ...existing,
      id: "candidate",
      studentIds: [...existing.studentIds],
    };
    const conflicts = detectConflicts(candidate, seedData);
    expect(conflicts.map((item) => item.type)).toEqual(
      expect.arrayContaining(["tutor", "student", "room"]),
    );
    expect(conflicts.filter((item) => item.severity === "error")).toHaveLength(
      3,
    );
  });

  it("warns when a tutor is outside availability", () => {
    const candidate: Lesson = {
      id: "outside",
      title: "Early lesson",
      studentIds: ["s-ada"],
      tutorId: "t-soren",
      subject: "Mathematics",
      delivery: "online",
      start: "2026-11-30T06:00:00.000Z",
      end: "2026-11-30T06:50:00.000Z",
      status: "scheduled",
    };
    expect(
      detectConflicts(candidate, { ...seedData, lessons: [] }),
    ).toContainEqual(
      expect.objectContaining({ type: "availability", severity: "warning" }),
    );
  });

  it("rejects invalid lesson durations", () => {
    const lesson = { ...seedData.lessons[0], end: seedData.lessons[0].start };
    expect(validateLesson(lesson)).toContainEqual(
      expect.objectContaining({ field: "end" }),
    );
  });
});

describe("billing calculations", () => {
  const invoice: Invoice = {
    id: "invoice",
    number: "TEST-1",
    guardianId: "guardian",
    studentId: "student",
    issuedAt: "2026-01-01",
    dueAt: "2026-01-15",
    status: "sent",
    lines: [
      {
        id: "one",
        description: "Package",
        quantity: 2,
        unitPriceCents: 10000,
        taxRate: 0.1,
      },
      {
        id: "two",
        description: "Book",
        quantity: 1,
        unitPriceCents: 2500,
        taxRate: 0,
      },
    ],
    payments: [
      {
        id: "payment",
        amountCents: 5000,
        paidAt: "2026-01-05",
        method: "card",
      },
    ],
  };

  it("calculates tax, total, and remaining balance in cents", () => {
    expect(invoiceTotal(invoice)).toBe(24500);
    expect(invoiceBalance(invoice)).toBe(19500);
  });

  it("derives partial status when any payment exists", () => {
    expect(effectiveInvoiceStatus(invoice)).toBe("partial");
  });

  it("caps invoice balances at zero", () => {
    const overpaid = {
      ...invoice,
      payments: [{ ...invoice.payments[0], amountCents: 30000 }],
    };
    expect(invoiceBalance(overpaid)).toBe(0);
    expect(effectiveInvoiceStatus(overpaid)).toBe("paid");
  });
});

describe("learning and payroll calculations", () => {
  it("uses assessment weights", () => {
    const average = weightedAverage([
      {
        id: "a",
        studentId: "s",
        subject: "Math",
        title: "A",
        category: "quiz",
        date: "2026-01-01",
        score: 50,
        maxScore: 100,
        weight: 1,
      },
      {
        id: "b",
        studentId: "s",
        subject: "Math",
        title: "B",
        category: "exam",
        date: "2026-01-02",
        score: 100,
        maxScore: 100,
        weight: 3,
      },
    ]);
    expect(average).toBe(87.5);
  });

  it("does not expose negative package availability", () => {
    const item: LessonPackage = {
      id: "p",
      studentId: "s",
      name: "Test",
      purchasedCredits: 5,
      usedCredits: 4,
      reservedCredits: 3,
      priceCents: 0,
      purchasedAt: "2026-01-01",
      status: "active",
    };
    expect(packageBalance(item)).toBe(0);
  });

  it("prorates tutor pay by minute", () => {
    expect(
      timesheetPay({
        id: "t",
        tutorId: "tutor",
        date: "2026-01-01",
        minutes: 45,
        rateCents: 4000,
        kind: "teaching",
        status: "approved",
      }),
    ).toBe(3000);
  });
});

describe("CSV export", () => {
  it("escapes commas, quotes, and line breaks", () => {
    const csv = toCsv([{ name: "Vale, Ada", note: 'Said "hello"\nagain' }]);
    expect(csv).toBe('name,note\n"Vale, Ada","Said ""hello""\nagain"');
  });

  it("returns an empty string for no rows", () => {
    expect(toCsv([])).toBe("");
  });
});
