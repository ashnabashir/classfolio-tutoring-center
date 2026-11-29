import { describe, expect, it } from "vitest";
import { CommandCenterRepository, emptyCommandCenterData } from "./repository";
import {
  admissionPipelineValue,
  advanceAdmission,
  bookingConflicts,
  buildManagementSnapshot,
  decideDiscount,
  interventionProgress,
  payrollExposure,
  rankSubstitutes,
  scoreAssessment,
} from "./services";
import type {
  AcademicIntervention,
  AdmissionOpportunity,
  AssessmentRecord,
  AuditStamp,
  CoverageRequest,
  DiscountApproval,
  ResourceBooking,
  ResourceDefinition,
  TutorProfile,
} from "./types";
import { validateAdmission, validateCommandCenterData } from "./validation";
import { buildAcademicPortfolio, objectiveHealth } from "./academicRisk";
import {
  buildCommercialControlDashboard,
  entitlementPosition,
} from "./commercialControl";

const now = "2026-11-29T08:00:00.000Z";
const audit: AuditStamp = {
  createdAt: now,
  createdBy: "manager-1",
  updatedAt: now,
  updatedBy: "manager-1",
  revision: 1,
};

function admission(
  overrides: Partial<AdmissionOpportunity> = {},
): AdmissionOpportunity {
  return {
    id: "admission-1",
    studentName: "Demo Student",
    guardianName: "Demo Guardian",
    yearLevel: "Year 8",
    subjects: ["Mathematics"],
    goals: ["Improve algebra confidence"],
    supportNeeds: [],
    channels: [
      {
        kind: "email",
        value: "guardian@example.invalid",
        preferred: true,
        consentGranted: true,
      },
    ],
    source: "Direct",
    stage: "enquiry",
    ownerId: "manager-1",
    probability: 25,
    expectedMonthlyValueCents: 20_000,
    currency: "GBP",
    requirements: [],
    contacts: [],
    tasks: [],
    timeline: [],
    attachments: [],
    tags: [],
    audit,
    ...overrides,
  };
}

function assessment(): AssessmentRecord {
  return {
    id: "assessment-1",
    studentId: "student-1",
    title: "Mathematics baseline",
    subject: "Mathematics",
    kind: "baseline",
    scheduledAt: now,
    tutorId: "tutor-1",
    durationMinutes: 60,
    status: "in-progress",
    domains: [
      {
        id: "number",
        name: "Number",
        maximumScore: 20,
        confidence: "high",
        misconceptionCodes: [],
      },
      {
        id: "algebra",
        name: "Algebra",
        maximumScore: 30,
        confidence: "medium",
        misconceptionCodes: [],
      },
    ],
    adjustments: [],
    strengths: [],
    developmentAreas: [],
    recommendations: [],
    evidenceAttachmentIds: [],
    audit,
  };
}

function resource(): ResourceDefinition {
  return {
    id: "room-1",
    name: "Room One",
    kind: "classroom",
    siteId: "site-1",
    capacity: 4,
    features: ["whiteboard"],
    accessibilityFeatures: [],
    openingPeriods: [
      {
        weekday: 0,
        opensAt: "08:00",
        closesAt: "18:00",
      },
    ],
    turnaroundMinutes: 10,
    active: true,
    audit,
  };
}

function booking(
  id: string,
  startsAt: string,
  endsAt: string,
): ResourceBooking {
  return {
    id,
    resourceId: "room-1",
    title: `Booking ${id}`,
    startsAt,
    endsAt,
    attendeeCount: 3,
    requiredFeatures: ["whiteboard"],
    requestedBy: "manager-1",
    status: "tentative",
    audit,
  };
}

function coverage(): CoverageRequest {
  return {
    id: "coverage-1",
    sessionId: "session-1",
    absentTutorId: "tutor-absent",
    startsAt: "2026-11-29T10:00:00.000Z",
    endsAt: "2026-11-29T11:00:00.000Z",
    reason: "Illness",
    noticeMinutes: 120,
    priority: "urgent",
    requirement: {
      subject: "Mathematics",
      yearLevel: "Year 8",
      siteId: "site-1",
      online: false,
      safeguardingRequired: true,
      firstAidRequired: false,
      requiredSkills: [],
    },
    candidates: [],
    status: "open",
    audit,
  };
}

function tutor(): TutorProfile {
  return {
    id: "tutor-1",
    displayName: "Demo Tutor",
    active: true,
    skills: [
      {
        subject: "Mathematics",
        yearLevels: ["Year 8"],
        proficiency: "expert",
      },
    ],
    availability: [
      {
        weekday: 0,
        startsAt: "09:00",
        endsAt: "17:00",
        siteIds: ["site-1"],
        online: true,
      },
    ],
    maximumWeeklyMinutes: 1_200,
    scheduledWeeklyMinutes: 600,
    travelRadiusKm: 20,
    siteIds: ["site-1"],
    onlineEnabled: true,
    safeguardingClearedUntil: "2027-12-01",
    firstAidUntil: "2027-12-01",
    reliabilityScore: 95,
    substituteOptIn: true,
  };
}

describe("command center admissions and assessment", () => {
  it("validates and advances an admission with audit history", () => {
    const original = admission();
    expect(validateAdmission(original)).toEqual([]);
    const contacted = advanceAdmission(
      original,
      "contacted",
      "manager-2",
      new Date("2026-11-29T09:00:00.000Z"),
    );
    expect(contacted.stage).toBe("contacted");
    expect(contacted.timeline).toHaveLength(1);
    expect(contacted.audit.revision).toBe(2);
    expect(contacted.audit.updatedBy).toBe("manager-2");
  });

  it("requires complete evidence before enrolment", () => {
    const offered = admission({
      stage: "offer",
      requirements: [
        {
          id: "consent",
          label: "Guardian consent",
          category: "consent",
          required: true,
          status: "requested",
        },
      ],
    });
    expect(() => advanceAdmission(offered, "enrolled", "manager-1")).toThrow(
      "Verify or waive",
    );
  });

  it("calculates weighted pipeline value", () => {
    const value = admissionPipelineValue([
      admission({
        id: "one",
        probability: 50,
        expectedMonthlyValueCents: 20_000,
      }),
      admission({
        id: "two",
        probability: 25,
        expectedMonthlyValueCents: 40_000,
      }),
      admission({
        id: "three",
        stage: "enrolled",
        probability: 100,
        expectedMonthlyValueCents: 50_000,
      }),
    ]);
    expect(value).toBe(20_000);
  });

  it("scores all assessment domains and derives percentage", () => {
    const scored = scoreAssessment(
      assessment(),
      {
        number: 15,
        algebra: 24,
      },
      "tutor-1",
    );
    expect(scored.rawScore).toBe(39);
    expect(scored.maximumScore).toBe(50);
    expect(scored.percentage).toBe(78);
    expect(scored.status).toBe("scored");
  });
});

describe("command center scheduling and coverage", () => {
  it("detects booking overlap, capacity, and missing features", () => {
    const candidate = {
      ...booking(
        "candidate",
        "2026-11-29T10:00:00.000Z",
        "2026-11-29T11:00:00.000Z",
      ),
      attendeeCount: 8,
      requiredFeatures: ["whiteboard", "projector"],
    };
    const existing = booking(
      "existing",
      "2026-11-29T10:30:00.000Z",
      "2026-11-29T11:30:00.000Z",
    );
    const conflicts = bookingConflicts(candidate, resource(), [existing]);
    expect(conflicts.map((item) => item.kind).sort()).toEqual([
      "capacity",
      "feature",
      "time",
    ]);
  });

  it("ranks a safe available subject specialist first", () => {
    const candidates = rankSubstitutes(
      coverage(),
      [
        tutor(),
        {
          ...tutor(),
          id: "tutor-2",
          reliabilityScore: 60,
          skills: [],
        },
      ],
      new Date("2026-11-29T08:00:00.000Z"),
    );
    expect(candidates[0].tutorId).toBe("tutor-1");
    expect(candidates[0].score).toBeGreaterThan(candidates[1].score);
  });

  it("excludes tutors whose safeguarding clearance expired", () => {
    const candidates = rankSubstitutes(
      coverage(),
      [
        {
          ...tutor(),
          safeguardingClearedUntil: "2026-01-01",
        },
      ],
      new Date("2026-11-29T08:00:00.000Z"),
    );
    expect(candidates).toEqual([]);
  });
});

describe("command center finance, intervention, and analytics", () => {
  it("enforces discount approval authority", () => {
    const approval: DiscountApproval = {
      id: "discount-1",
      guardianId: "guardian-1",
      studentId: "student-1",
      requestedBy: "sales-1",
      requestedAt: now,
      reason: "Sibling support",
      discountKind: "percentage",
      value: 20,
      listPriceCents: 100_000,
      finalPriceCents: 80_000,
      marginBeforePercent: 50,
      marginAfterPercent: 35,
      policyLimit: 10,
      requiredApproverRole: "director",
      status: "pending",
      audit,
    };
    expect(() =>
      decideDiscount(
        approval,
        "approved",
        "manager-1",
        "Within retention plan",
        "manager",
      ),
    ).toThrow("requires a director");
    const decided = decideDiscount(
      approval,
      "approved",
      "director-1",
      "Approved for documented sibling support",
      "director",
    );
    expect(decided.status).toBe("approved");
    expect(decided.decidedBy).toBe("director-1");
  });

  it("summarises unresolved payroll exposure", () => {
    const exposure = payrollExposure([
      {
        id: "payroll-1",
        payrollPeriodId: "period-1",
        tutorId: "tutor-1",
        kind: "rate-mismatch",
        detectedAt: now,
        detectedBy: "system",
        description: "Rate differs from contract",
        varianceCents: 2_500,
        status: "open",
        severity: "blocking",
        evidence: [],
        timeline: [],
        audit,
      },
      {
        id: "payroll-2",
        payrollPeriodId: "period-1",
        tutorId: "tutor-2",
        kind: "travel",
        detectedAt: now,
        detectedBy: "system",
        description: "Travel claim",
        varianceCents: -500,
        status: "resolved",
        severity: "warning",
        resolvedBy: "manager-1",
        resolvedAt: now,
        resolution: "Matched receipt",
        evidence: [],
        timeline: [],
        audit,
      },
    ]);
    expect(exposure.exceptionCount).toBe(1);
    expect(exposure.blockingCount).toBe(1);
    expect(exposure.grossVarianceCents).toBe(2_500);
    expect(exposure.netVarianceCents).toBe(2_500);
  });

  it("calculates intervention delivery and target progress", () => {
    const intervention: AcademicIntervention = {
      id: "intervention-1",
      studentId: "student-1",
      title: "Reading fluency",
      subject: "English",
      reason: "Baseline below expected range",
      tier: 2,
      priority: "high",
      ownerId: "tutor-1",
      tutorIds: ["tutor-1"],
      startDate: "2026-11-01",
      plannedEndDate: "2027-01-31",
      reviewDate: "2026-12-15",
      baselineMeasure: 50,
      targetMeasure: 70,
      currentMeasure: 60,
      measureUnit: "words per minute",
      frequencyPerWeek: 2,
      plannedMinutesPerSession: 30,
      status: "active",
      entryCriteria: ["Below 60 words per minute"],
      exitCriteria: ["At least 70 words per minute"],
      strategies: ["Repeated reading"],
      sessionRecords: [
        {
          id: "session-1",
          interventionId: "intervention-1",
          occurredAt: "2026-11-05T10:00:00.000Z",
          tutorId: "tutor-1",
          durationMinutes: 30,
          attendance: "present",
          activity: "Repeated reading",
          observation: "Improved phrasing",
          measureValue: 60,
          evidenceIds: [],
        },
      ],
      assessmentIds: [],
      audit,
    };
    const progress = interventionProgress(intervention);
    expect(progress.progressPercent).toBe(50);
    expect(progress.sessionsDelivered).toBe(1);
    expect(progress.targetMet).toBe(false);
  });

  it("builds management metrics and priority alerts", () => {
    const data = emptyCommandCenterData(new Date("2026-11-29T08:00:00.000Z"));
    data.admissions.push(
      admission({
        audit: {
          ...audit,
          updatedAt: "2026-11-01T08:00:00.000Z",
        },
      }),
    );
    const snapshot = buildManagementSnapshot(
      data,
      "2026-11-01",
      "2027-04-30",
      new Date("2026-11-29T08:00:00.000Z"),
    );
    expect(snapshot.metrics.length).toBeGreaterThanOrEqual(8);
    expect(snapshot.alerts[0].category).toBe("admissions");
  });
});

describe("command center local repository", () => {
  it("persists validated records and notifies subscribers", () => {
    const values = new Map<string, string>();
    const repository = new CommandCenterRepository({
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
      removeItem: (key) => values.delete(key),
    });
    let revision = -1;
    repository.subscribe((state) => {
      revision = state.revision;
    });
    repository.create("admissions", admission());
    expect(repository.list("admissions")).toHaveLength(1);
    expect(revision).toBe(1);
    expect(values.has(repository.storageKey)).toBe(true);
    const reloaded = new CommandCenterRepository({
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
      removeItem: (key) => values.delete(key),
    });
    expect(reloaded.load().data.admissions[0].studentName).toBe("Demo Student");
  });

  it("rejects duplicate identifiers", () => {
    const repository = new CommandCenterRepository(null);
    repository.create("admissions", admission());
    expect(() => repository.create("admissions", admission())).toThrow(
      "already contains",
    );
  });

  it("validates the complete empty schema", () => {
    const result = validateCommandCenterData(emptyCommandCenterData());
    expect(result.valid).toBe(true);
    expect(result.issues).toEqual([]);
  });
});

describe("command center focused controls", () => {
  it("measures objective progress against elapsed plan time", () => {
    const health = objectiveHealth(
      {
        id: "objective-1",
        title: "Algebra fluency",
        description: "Solve linear equations independently",
        subject: "Mathematics",
        baseline: 40,
        target: 80,
        current: 60,
        unit: "percent",
        dueDate: "2026-12-31",
        status: "active",
        measurementMethod: "Weekly probe",
        evidenceIds: ["evidence-1"],
        reviewNotes: [],
      },
      "2026-11-01",
      new Date("2026-11-30T08:00:00.000Z"),
    );
    expect(health.progressPercent).toBe(50);
    expect(health.evidenceCount).toBe(1);
    expect(["ahead", "on-track", "behind"]).toContain(health.status);
  });

  it("builds an empty academic portfolio without false risk", () => {
    const portfolio = buildAcademicPortfolio(emptyCommandCenterData());
    expect(portfolio.students).toEqual([]);
    expect(portfolio.criticalRisk).toBe(0);
    expect(portfolio.averageRiskScore).toBe(0);
  });

  it("flags overdrawn package entitlements", () => {
    const position = entitlementPosition(
      {
        sessionType: "Individual",
        minutesPerCredit: 60,
        totalCredits: 10,
        usedCredits: 9,
        reservedCredits: 2,
        expiresAt: "2027-01-31T23:59:59.000Z",
      },
      new Date("2026-11-29T08:00:00.000Z"),
    );
    expect(position.availableCredits).toBe(-1);
    expect(position.status).toBe("overdrawn");
  });

  it("builds a commercial dashboard with no phantom exposure", () => {
    const dashboard = buildCommercialControlDashboard(emptyCommandCenterData());
    expect(dashboard.actions).toEqual([]);
    expect(dashboard.weightedRenewalValueCents).toBe(0);
    expect(dashboard.pendingDiscountValueCents).toBe(0);
  });
});
