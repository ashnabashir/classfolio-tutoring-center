import { describe, expect, it } from "vitest";
import {
  activateLearningPlan,
  addCandidateNote,
  captureConsent,
  goalProgress,
  moveCandidate,
  recordGoalEvidence,
  validateCandidate,
  validateLearningPlan,
  type AdmissionCandidate,
  type LearningGoal,
  type LearningPlan,
} from "./admissionsLearning";
import {
  applyScheduleException,
  offerWaitlistPlace,
  rankSubstitutes,
  reservationConflicts,
  validateOnlineSession,
  type RoomResource,
  type ScheduledSession,
  type SubstitutionCandidate,
  type WaitlistRequest,
} from "./workforceScheduling";
import {
  applyDiscounts,
  billingTotals,
  budgetPosition,
  decideApproval,
  guardedUndo,
  permissionDecision,
  recordInvoicePayment,
  transferPackageCredits,
  type BillingInvoice,
  type PackageAccount,
} from "./financeGovernance";
import {
  accessibilityAttributes,
  addHomeworkFeedback,
  planMessageDelivery,
  portalAccessDecision,
  previewImport,
  runReport,
  validateLessonPlan,
  type HomeworkAssignment,
  type LessonPlan as DeliveryLessonPlan,
} from "./deliveryCommunications";
import {
  StudioRepository,
  StudioRepositoryError,
  emptyStudioData,
  validateStudioData,
  type StudioStorage,
} from "./studioRepository";

const now = new Date("2026-03-10T10:00:00.000Z");

function candidate(
  overrides: Partial<AdmissionCandidate> = {},
): AdmissionCandidate {
  return {
    id: "candidate-1",
    studentName: "Amina Patel",
    guardianId: "guardian-1",
    guardianName: "Ravi Patel",
    email: "ravi@classfolio.example.invalid",
    phone: "020 555 0100",
    yearLevel: "8",
    subjects: ["Mathematics"],
    source: "Referral",
    stage: "enquiry",
    ownerId: "admin-1",
    createdAt: "2026-03-01T10:00:00.000Z",
    updatedAt: "2026-03-01T10:00:00.000Z",
    desiredStartAt: "2026-04-01T10:00:00.000Z",
    contactPreference: "email",
    notes: [],
    tasks: [],
    documents: [],
    consents: [],
    supportSummary: "Amina would benefit from diagnostic assessment.",
    riskFlags: [],
    tags: ["referral"],
    ...overrides,
  };
}

function goal(overrides: Partial<LearningGoal> = {}): LearningGoal {
  return {
    id: "goal-1",
    studentId: "student-1",
    title: "Increase algebra fluency",
    description: "Solve linear equations independently with clear working.",
    domain: "Mathematics",
    baseline: 40,
    target: 80,
    unit: "percent",
    status: "active",
    startsAt: "2026-03-01T00:00:00.000Z",
    dueAt: "2026-06-01T00:00:00.000Z",
    ownerId: "tutor-1",
    evidence: [],
    milestones: [],
    ...overrides,
  };
}

function learningPlan(overrides: Partial<LearningPlan> = {}): LearningPlan {
  return {
    id: "plan-1",
    studentId: "student-1",
    version: 1,
    status: "draft",
    ownerId: "lead-1",
    createdAt: "2026-03-01T00:00:00.000Z",
    reviewAt: "2026-06-01T00:00:00.000Z",
    studentVoice: "I want to feel confident solving equations.",
    strengths: ["Explains reasoning verbally"],
    needs: ["Independent algebra fluency"],
    goalIds: ["goal-1"],
    accommodationIds: [],
    interventionIds: [],
    ...overrides,
  };
}

describe("admissions pipeline", () => {
  it("reports missing candidate identity and contact fields", () => {
    const issues = validateCandidate(
      candidate({
        studentName: "",
        guardianName: "",
        email: "not-an-email",
        subjects: [],
      }),
    );
    expect(issues.map((issue) => issue.field)).toEqual(
      expect.arrayContaining([
        "studentName",
        "guardianName",
        "email",
        "subjects",
      ]),
    );
  });

  it("moves a complete enquiry into screening", () => {
    const result = moveCandidate(candidate(), "screening", "admin-1", "", now);
    expect(result.accepted).toBe(true);
    expect(result.value.stage).toBe("screening");
    expect(result.events).toHaveLength(1);
    expect(result.events[0].before).toBe("enquiry");
    expect(result.events[0].after).toBe("screening");
  });

  it("rejects undefined pipeline transitions", () => {
    const result = moveCandidate(candidate(), "enrolled", "admin-1", "", now);
    expect(result.accepted).toBe(false);
    expect(result.value.stage).toBe("enquiry");
    expect(result.issues).toContainEqual(
      expect.objectContaining({
        code: "transition",
      }),
    );
  });

  it("requires a reason for waitlisting", () => {
    const result = moveCandidate(
      candidate({
        stage: "screening",
      }),
      "waitlisted",
      "admin-1",
      "No",
      now,
    );
    expect(result.accepted).toBe(false);
    expect(result.issues).toContainEqual(
      expect.objectContaining({
        field: "reason",
      }),
    );
  });

  it("adds a normalized candidate note", () => {
    const result = addCandidateNote(
      candidate(),
      "admin-1",
      "  Guardian requested an afternoon assessment.  ",
      false,
      now,
    );
    expect(result.accepted).toBe(true);
    expect(result.value.notes[0].body).toBe(
      "Guardian requested an afternoon assessment.",
    );
    expect(result.value.notes[0].private).toBe(false);
  });

  it("warns when a note appears to contain credentials", () => {
    const result = addCandidateNote(
      candidate(),
      "admin-1",
      "Temporary password was shared.",
      true,
      now,
    );
    expect(result.accepted).toBe(true);
    expect(result.issues).toContainEqual(
      expect.objectContaining({
        code: "sensitive",
      }),
    );
  });

  it("prevents another guardian changing consent", () => {
    const current = candidate({
      consents: [
        {
          id: "consent-1",
          kind: "terms",
          required: true,
          granted: false,
          guardianId: "guardian-1",
          version: "1",
        },
      ],
    });
    const result = captureConsent(
      current,
      "consent-1",
      "guardian-2",
      true,
      "guardian-2",
      now,
    );
    expect(result.accepted).toBe(false);
    expect(result.value.consents[0].granted).toBe(false);
  });
});

describe("learning plans", () => {
  it("calculates progress from the latest evidence", () => {
    const progress = goalProgress(
      goal({
        evidence: [
          {
            id: "evidence-1",
            measuredAt: "2026-03-04T00:00:00.000Z",
            value: 55,
            source: "quiz",
            note: "First check",
            recordedBy: "tutor-1",
          },
          {
            id: "evidence-2",
            measuredAt: "2026-03-08T00:00:00.000Z",
            value: 70,
            source: "quiz",
            note: "Second check",
            recordedBy: "tutor-1",
          },
        ],
      }),
    );
    expect(progress.current).toBe(70);
    expect(progress.percent).toBe(75);
    expect(progress.remaining).toBe(10);
  });

  it("marks a goal achieved when target evidence arrives", () => {
    const result = recordGoalEvidence(goal(), {
      id: "evidence-target",
      measuredAt: now.toISOString(),
      value: 82,
      source: "independent assessment",
      note: "Target exceeded",
      recordedBy: "tutor-1",
    });
    expect(result.achieved).toBe(true);
    expect(result.goal.status).toBe("achieved");
  });

  it("rejects duplicate goal evidence identifiers", () => {
    const existing = {
      id: "same",
      measuredAt: "2026-03-01T00:00:00.000Z",
      value: 50,
      source: "quiz",
      note: "Existing",
      recordedBy: "tutor-1",
    };
    const result = recordGoalEvidence(
      goal({
        evidence: [existing],
      }),
      {
        ...existing,
        value: 60,
      },
    );
    expect(result.achieved).toBe(false);
    expect(result.issues[0].path).toBe("id");
  });

  it("validates linked goals belong to the plan student", () => {
    const issues = validateLearningPlan(
      learningPlan(),
      [
        goal({
          studentId: "student-2",
        }),
      ],
      [],
      [],
      [],
      now,
    );
    expect(issues).toContainEqual(
      expect.objectContaining({
        path: "goalIds",
        severity: "error",
      }),
    );
  });

  it("activates a complete draft learning plan", () => {
    const result = activateLearningPlan(
      learningPlan(),
      [goal()],
      [],
      [],
      [],
      "lead-1",
      now,
    );
    expect(result.activated).toBe(true);
    expect(result.plan.status).toBe("active");
    expect(result.plan.approvedBy).toBe("lead-1");
  });
});

function session(overrides: Partial<ScheduledSession> = {}): ScheduledSession {
  return {
    id: "session-1",
    title: "Year 8 Mathematics",
    tutorId: "tutor-original",
    studentIds: ["student-1"],
    roomId: "room-1",
    startsAt: "2026-03-10T14:00:00.000Z",
    endsAt: "2026-03-10T15:00:00.000Z",
    delivery: "in-person",
    subject: "Mathematics",
    yearLevel: 8,
    status: "scheduled",
    ...overrides,
  };
}

describe("workforce and schedule", () => {
  it("detects room capacity and missing features", () => {
    const room: RoomResource = {
      id: "room-1",
      name: "Blue room",
      type: "room",
      quantity: 1,
      capacity: 2,
      features: ["whiteboard"],
      accessible: true,
      active: true,
      location: "Ground floor",
      openTime: "08:00",
      closeTime: "20:00",
      turnaroundMinutes: 10,
      maintenance: [],
    };
    const issues = reservationConflicts(
      {
        id: "reservation-1",
        resourceId: "room-1",
        lessonId: "lesson-1",
        startsAt: "2026-03-10T14:00:00.000Z",
        endsAt: "2026-03-10T15:00:00.000Z",
        quantity: 1,
        attendeeCount: 3,
        requiredFeatures: ["projector"],
        status: "held",
        reservedBy: "admin-1",
      },
      room,
      [],
    );
    expect(issues.map((issue) => issue.code)).toEqual(
      expect.arrayContaining(["capacity", "missing"]),
    );
  });

  it("applies tutor exceptions as substitution needs", () => {
    const result = applyScheduleException(
      {
        id: "exception-1",
        targetType: "tutor",
        targetId: "tutor-original",
        kind: "unavailable",
        startsAt: "2026-03-10T13:00:00.000Z",
        endsAt: "2026-03-10T16:00:00.000Z",
        reason: "Tutor reported illness",
        createdBy: "admin-1",
        createdAt: now.toISOString(),
      },
      [session()],
    );
    expect(result.affected).toHaveLength(1);
    expect(result.sessions[0].status).toBe("needs-substitute");
  });

  it("ranks an eligible skilled substitute first", () => {
    const eligible: SubstitutionCandidate = {
      tutorId: "tutor-eligible",
      skills: [
        {
          subject: "Mathematics",
          minimumYear: 7,
          maximumYear: 10,
          level: "expert",
          verified: true,
        },
      ],
      availability: [
        {
          id: "availability-1",
          weekday: 2,
          start: "13:00",
          end: "17:00",
          timezone: "UTC",
          delivery: "either",
          effectiveFrom: "2026-01-01T00:00:00.000Z",
        },
      ],
      credentials: [
        "background-check",
        "right-to-work",
        "safeguarding-training",
      ].map((type, index) => ({
        id: `credential-${index}`,
        type: type as
          "background-check" | "right-to-work" | "safeguarding-training",
        status: "verified" as const,
        verifiedAt: "2026-01-01T00:00:00.000Z",
        verifiedBy: "admin-1",
      })),
      activeSessionCount: 3,
      studentHistoryIds: ["student-1"],
      excludedStudentIds: [],
      travelMinutes: 10,
    };
    const ranked = rankSubstitutes(
      session(),
      [
        eligible,
        {
          ...eligible,
          tutorId: "tutor-unskilled",
          skills: [],
        },
      ],
      [],
      undefined,
      now,
    );
    expect(ranked[0].tutorId).toBe("tutor-eligible");
    expect(ranked[0].eligible).toBe(true);
    expect(ranked[1].eligible).toBe(false);
  });

  it("offers a waiting place with a bounded expiry", () => {
    const request: WaitlistRequest = {
      id: "wait-1",
      studentId: "student-1",
      subject: "Mathematics",
      yearLevel: 8,
      earliestStart: "13:00",
      latestEnd: "18:00",
      weekdays: [2],
      delivery: "either",
      maximumPriceCents: 5000,
      joinedAt: "2026-02-01T00:00:00.000Z",
      status: "waiting",
    };
    const result = offerWaitlistPlace(
      request,
      {
        id: "place-1",
        subject: "Mathematics",
        minimumYear: 7,
        maximumYear: 9,
        startsAt: "2026-03-10T14:00:00.000Z",
        endsAt: "2026-03-10T15:00:00.000Z",
        delivery: "in-person",
        priceCents: 4000,
        remainingCapacity: 2,
      },
      24,
      now,
    );
    expect(result.offered).toBe(true);
    expect(result.request.status).toBe("offered");
    expect(result.place.remainingCapacity).toBe(1);
    expect(result.request.offerExpiresAt).toBe("2026-03-11T10:00:00.000Z");
  });

  it("protects online host links and recording consent", () => {
    const issues = validateOnlineSession(
      {
        id: "online-1",
        lessonId: "session-1",
        provider: "Example",
        attendeeUrl: "http://meeting.test/attend",
        hostUrl: "http://meeting.test/attend",
        opensAt: "2026-03-10T14:05:00.000Z",
        closesAt: "2026-03-10T14:55:00.000Z",
        recordingEnabled: true,
        recordingConsentIds: [],
        waitingRoom: false,
        status: "scheduled",
      },
      session({
        delivery: "online",
        roomId: undefined,
      }),
    );
    expect(issues.map((issue) => issue.code)).toEqual(
      expect.arrayContaining([
        "secure-url",
        "shared-host-link",
        "consent",
        "disabled",
      ]),
    );
  });
});

function packageAccount(
  id: string,
  overrides: Partial<PackageAccount> = {},
): PackageAccount {
  return {
    id,
    studentId: `student-${id}`,
    guardianId: "guardian-1",
    packageName: "Ten lessons",
    purchasedCredits: 10,
    consumedCredits: 2,
    reservedCredits: 1,
    frozenCredits: 0,
    transferredIn: 0,
    transferredOut: 0,
    purchasedAt: "2026-01-01T00:00:00.000Z",
    expiresAt: "2026-12-31T00:00:00.000Z",
    status: "active",
    transferAllowed: true,
    freezeDaysAllowed: 30,
    freezeDaysUsed: 0,
    ledger: [],
    ...overrides,
  };
}

function invoice(overrides: Partial<BillingInvoice> = {}): BillingInvoice {
  return {
    id: "invoice-1",
    number: "INV-001",
    guardianId: "guardian-1",
    studentId: "student-1",
    issuedAt: "2026-03-01T00:00:00.000Z",
    dueAt: "2026-03-20T00:00:00.000Z",
    currency: "GBP",
    status: "sent",
    lines: [
      {
        id: "line-1",
        description: "Tuition package",
        quantity: 2,
        unitCents: 5000,
        taxRate: 0.2,
        packageId: "package-1",
        discountCents: 0,
      },
    ],
    payments: [],
    discountIds: [],
    ...overrides,
  };
}

describe("finance and governance", () => {
  it("posts linked package transfer transactions", () => {
    const result = transferPackageCredits(
      packageAccount("source"),
      packageAccount("destination", {
        purchasedCredits: 5,
        consumedCredits: 0,
        reservedCredits: 0,
      }),
      3,
      "transfer-1",
      "finance-1",
      now,
    );
    expect(result.transferred).toBe(true);
    expect(result.source.transferredOut).toBe(3);
    expect(result.destination.transferredIn).toBe(3);
    expect(result.transactions?.out.relatedTransactionId).toBe(
      result.transactions?.incoming.id,
    );
  });

  it("rejects transfers beyond available credits", () => {
    const result = transferPackageCredits(
      packageAccount("source"),
      packageAccount("destination"),
      9,
      "transfer-2",
      "finance-1",
      now,
    );
    expect(result.transferred).toBe(false);
    expect(result.issues).toContainEqual(
      expect.objectContaining({
        code: "insufficient",
      }),
    );
  });

  it("applies a percentage discount before tax", () => {
    const result = applyDiscounts(
      invoice(),
      [
        {
          id: "discount-1",
          code: "TEN",
          name: "Ten percent",
          type: "percentage",
          value: 10,
          startsAt: "2026-01-01T00:00:00.000Z",
          minimumSubtotalCents: 0,
          eligibleSubjectIds: [],
          eligiblePackageIds: [],
          uses: 0,
          stackable: true,
          active: true,
        },
      ],
      now,
    );
    const totals = billingTotals(result.invoice, now);
    expect(totals.subtotalCents).toBe(10000);
    expect(totals.discountCents).toBe(1000);
    expect(totals.taxCents).toBe(1800);
    expect(totals.totalCents).toBe(10800);
  });

  it("records payment and updates invoice status", () => {
    const result = recordInvoicePayment(invoice(), {
      id: "payment-1",
      amountCents: 12000,
      method: "card",
      status: "pending",
      paidAt: now.toISOString(),
      reference: "provider-123",
      refundedCents: 0,
    });
    expect(result.recorded).toBe(true);
    expect(result.invoice.status).toBe("paid");
    expect(result.invoice.payments[0].status).toBe("captured");
  });

  it("calculates committed and paid budget position", () => {
    const position = budgetPosition(
      {
        id: "budget-1",
        categoryId: "books",
        name: "Books",
        startsAt: "2026-01-01T00:00:00.000Z",
        endsAt: "2026-12-31T00:00:00.000Z",
        amountCents: 100000,
        warningPercent: 80,
      },
      [
        {
          id: "expense-1",
          categoryId: "books",
          vendor: "Book supplier",
          occurredAt: "2026-03-01T00:00:00.000Z",
          amountCents: 85000,
          taxCents: 0,
          currency: "GBP",
          status: "paid",
          note: "Course books",
          approvedBy: "owner-1",
        },
      ],
    );
    expect(position.committedCents).toBe(85000);
    expect(position.paidCents).toBe(85000);
    expect(position.warning).toBe(true);
    expect(position.exceeded).toBe(false);
  });

  it("denies permission outside the grant scope", () => {
    const decision = permissionDecision(
      "tutor-1",
      "student",
      "view",
      [
        {
          id: "grant-1",
          principalId: "tutor-1",
          role: "tutor",
          resource: "student",
          actions: ["view"],
          scopeIds: ["student-1"],
          startsAt: "2026-01-01T00:00:00.000Z",
          grantedBy: "owner-1",
        },
      ],
      "student-2",
      now,
    );
    expect(decision.allowed).toBe(false);
    expect(decision.reason).toContain("scope");
  });

  it("blocks self-approval", () => {
    const result = decideApproval(
      {
        id: "approval-1",
        resource: "refund",
        resourceId: "refund-1",
        operation: "process",
        requestedBy: "owner-1",
        requestedAt: now.toISOString(),
        requiredRole: "owner",
        status: "pending",
        reason: "",
        payloadHash: "same",
      },
      "owner-1",
      ["owner"],
      "approved",
      "Reviewed supporting evidence.",
      "same",
      now,
    );
    expect(result.decided).toBe(false);
    expect(result.issues[0].code).toBe("self-approval");
  });

  it("blocks undo after the resource changed", () => {
    const result = guardedUndo(
      {
        id: "audit-1",
        at: now.toISOString(),
        actorId: "admin-1",
        action: "student.updated",
        resource: "student",
        resourceId: "student-1",
        summary: "Changed year level",
        before: {
          year: 7,
        },
        after: {
          year: 8,
        },
        reversibleUntil: "2026-03-10T11:00:00.000Z",
      },
      {
        year: 9,
      },
      "owner-1",
      now,
    );
    expect(result.undone).toBe(false);
    expect(result.issues[0].code).toBe("changed");
  });
});

describe("delivery, messages, and reporting", () => {
  const lessonPlan: DeliveryLessonPlan = {
    id: "plan-1",
    lessonId: "lesson-1",
    tutorId: "tutor-1",
    durationMinutes: 60,
    status: "draft",
    objectives: [
      {
        id: "objective-1",
        statement: "Solve five linear equations independently.",
        successCriteria: ["Four of five are correct"],
      },
    ],
    activities: [
      {
        id: "activity-1",
        title: "Guided examples",
        minutes: 25,
        method: "guided-practice",
        instructions: "Model two examples and ask checking questions.",
        materialIds: ["worksheet-1"],
        accommodationIds: ["accommodation-1"],
      },
      {
        id: "activity-2",
        title: "Independent check",
        minutes: 25,
        method: "assessment",
        instructions: "Student completes five equations independently.",
        materialIds: ["worksheet-1"],
        accommodationIds: ["accommodation-1"],
      },
    ],
    materials: [
      {
        id: "worksheet-1",
        title: "Linear equations check",
        kind: "worksheet",
        location: "/materials/equations",
        accessibleFormat: true,
        license: "Center-created",
        restricted: false,
      },
    ],
    priorKnowledge: "Inverse operations",
    differentiation: "Use worked example card if needed.",
    assessmentApproach: "Review independent responses.",
    updatedAt: now.toISOString(),
  };

  it("accepts a complete differentiated lesson plan", () => {
    const issues = validateLessonPlan(lessonPlan, ["accommodation-1"]);
    expect(issues.filter((issue) => issue.severity === "error")).toEqual([]);
  });

  it("requires planned accommodations in lesson activities", () => {
    const issues = validateLessonPlan(lessonPlan, ["missing-accommodation"]);
    expect(issues).toContainEqual(
      expect.objectContaining({
        code: "accommodation",
      }),
    );
  });

  it("adds actionable homework feedback", () => {
    const homework: HomeworkAssignment = {
      id: "homework-1",
      lessonId: "lesson-1",
      studentIds: ["student-1"],
      title: "Equation practice",
      instructions: "Complete questions one through five.",
      assignedAt: "2026-03-10T10:00:00.000Z",
      dueAt: "2026-03-17T10:00:00.000Z",
      estimatedMinutes: 30,
      materialIds: [],
      status: "assigned",
      submissions: [
        {
          id: "submission-1",
          studentId: "student-1",
          submittedAt: "2026-03-15T10:00:00.000Z",
          content: "Completed answers",
          attachmentIds: [],
          status: "submitted",
        },
      ],
    };
    const result = addHomeworkFeedback(homework, "submission-1", {
      id: "feedback-1",
      authorId: "tutor-1",
      createdAt: now.toISOString(),
      strengths: "Clear inverse operations.",
      nextSteps: "Check negative signs before submitting.",
      score: 4,
      maximumScore: 5,
    });
    expect(result.marked).toBe(true);
    expect(result.homework.submissions[0].status).toBe("marked");
  });

  it("defers nonurgent delivery during quiet hours", () => {
    const result = planMessageDelivery(
      {
        id: "message-1",
        threadId: "thread-1",
        senderId: "tutor-1",
        recipientIds: ["guardian-1"],
        subject: "Lesson update",
        body: "Amina made strong progress today.",
        channel: "email",
        status: "draft",
        createdAt: now.toISOString(),
        urgent: false,
        studentScopeIds: ["student-1"],
      },
      [
        {
          principalId: "guardian-1",
          email: true,
          sms: false,
          portal: true,
          digest: "immediate",
          quietStartsAt: "09:00",
          quietEndsAt: "11:00",
          timezone: "UTC",
          language: "en",
          blockedSenderIds: [],
        },
      ],
      ["guardian-1"],
      now,
    );
    expect(result.targets[0].deliverAt).toBe("2026-03-10T11:00:00.000Z");
  });

  it("enforces guardian portal student scope", () => {
    const decision = portalAccessDecision(
      {
        id: "portal-1",
        guardianId: "guardian-1",
        studentIds: ["student-1"],
        permissions: ["learning"],
        status: "active",
        invitedAt: "2026-01-01T00:00:00.000Z",
        verifiedAt: "2026-01-02T00:00:00.000Z",
      },
      "guardian-1",
      "student-2",
      "learning",
      now,
    );
    expect(decision.allowed).toBe(false);
    expect(decision.reasons).toContain("Student is outside guardian scope.");
  });

  it("applies row and column scope before reporting", () => {
    const result = runReport(
      {
        id: "report-1",
        name: "Active students",
        source: "students",
        columns: [
          {
            key: "name",
            label: "Name",
            type: "text",
            restricted: false,
          },
        ],
        filters: [
          {
            key: "status",
            operator: "equals",
            value: "active",
          },
        ],
        scopeIds: ["student-1"],
        ownerId: "admin-1",
        exportFormat: "csv",
        maximumRows: 100,
      },
      [
        {
          id: "student-1",
          name: "Amina",
          status: "active",
        },
        {
          id: "student-2",
          name: "Noah",
          status: "active",
        },
      ],
      ["name"],
      (row) => row.id === "student-1",
    );
    expect(result.rows).toEqual([
      {
        name: "Amina",
      },
    ]);
  });

  it("previews imports without partial reject-all commits", () => {
    const result = previewImport(
      {
        id: "import-1",
        entity: "student",
        columns: [
          {
            source: "Email",
            target: "email",
            required: true,
            transform: "lowercase",
          },
          {
            source: "Year",
            target: "year",
            required: true,
            transform: "number",
          },
        ],
        duplicateKey: "email",
        mode: "reject-all",
      },
      [
        {
          Email: "AMINA@CLASSFOLIO.EXAMPLE.INVALID",
          Year: "8",
        },
        {
          Email: "",
          Year: "not-a-number",
        },
      ],
      [],
    );
    expect(result.valid).toHaveLength(1);
    expect(result.invalid).toHaveLength(1);
    expect(result.importable).toEqual([]);
    expect(result.canCommit).toBe(false);
  });

  it("maps accessibility preferences to stable attributes", () => {
    const result = accessibilityAttributes({
      reducedMotion: true,
      highContrast: true,
      largeText: false,
      screenReaderMode: true,
      keyboardHints: true,
      dateFormat: "day-first",
    });
    expect(result.className).toContain("reduce-motion");
    expect(result.className).toContain("high-contrast");
    expect(result.dataAttributes["data-motion"]).toBe("reduced");
  });
});

class MemoryStorage implements StudioStorage {
  values = new Map<string, string>();

  getItem(key: string) {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string) {
    this.values.set(key, value);
  }

  removeItem(key: string) {
    this.values.delete(key);
  }
}

describe("studio repository", () => {
  it("creates an empty valid studio data set", () => {
    const data = emptyStudioData(now);
    expect(validateStudioData(data)).toEqual({
      valid: true,
      errors: [],
      warnings: [],
    });
  });

  it("persists created admissions", () => {
    const storage = new MemoryStorage();
    const repository = new StudioRepository(storage);
    repository.create("admissions", candidate(), "admin-1", now);
    const reloaded = new StudioRepository(storage);
    const snapshot = reloaded.load();
    expect(snapshot.data.admissions).toHaveLength(1);
    expect(snapshot.data.admissions[0].studentName).toBe("Amina Patel");
  });

  it("notifies subscribers after a commit", () => {
    const repository = new StudioRepository(new MemoryStorage());
    const revisions: number[] = [];
    repository.subscribe((snapshot) => revisions.push(snapshot.revision));
    repository.create("admissions", candidate(), "admin-1", now);
    expect(revisions).toEqual([1]);
  });

  it("refuses duplicate identifiers", () => {
    const repository = new StudioRepository(new MemoryStorage());
    repository.create("admissions", candidate(), "admin-1", now);
    expect(() =>
      repository.create("admissions", candidate(), "admin-1", now),
    ).toThrowError(StudioRepositoryError);
  });

  it("updates a record without allowing id changes", () => {
    const repository = new StudioRepository(new MemoryStorage());
    repository.create("admissions", candidate(), "admin-1", now);
    expect(() =>
      repository.update(
        "admissions",
        "candidate-1",
        (current) => ({
          ...current,
          id: "different",
        }),
        "admin-1",
        now,
      ),
    ).toThrowError(
      expect.objectContaining({
        code: "id-changed",
      }),
    );
  });

  it("commits related records atomically", () => {
    const repository = new StudioRepository(new MemoryStorage());
    const current = candidate();
    const updated = {
      ...current,
      stage: "screening" as const,
    };
    const snapshot = repository.transaction(
      "admin-1",
      (data) => ({
        ...data,
        admissions: [updated],
        admissionEvents: [
          {
            id: "event-1",
            candidateId: current.id,
            type: "stage-changed",
            actorId: "admin-1",
            at: now.toISOString(),
            summary: "Moved to screening.",
          },
        ],
      }),
      [
        {
          collection: "admissions",
          entityId: current.id,
          kind: "create",
          after: updated,
        },
        {
          collection: "admissionEvents",
          entityId: "event-1",
          kind: "create",
        },
      ],
      now,
    );
    expect(snapshot.revision).toBe(1);
    expect(snapshot.data.admissions[0].stage).toBe("screening");
    expect(snapshot.data.admissionEvents).toHaveLength(1);
    expect(snapshot.changes).toHaveLength(2);
  });

  it("rejects malformed imported backups", () => {
    const repository = new StudioRepository(new MemoryStorage());
    expect(() =>
      repository.import(
        JSON.stringify({
          version: 1,
        }),
        "owner-1",
        now,
      ),
    ).toThrowError(
      expect.objectContaining({
        code: "invalid-data",
      }),
    );
  });

  it("clears every collection on reset", () => {
    const repository = new StudioRepository(new MemoryStorage());
    repository.create("admissions", candidate(), "admin-1", now);
    const snapshot = repository.reset("owner-1", now);
    expect(snapshot.data.admissions).toEqual([]);
    expect(snapshot.data.sessions).toEqual([]);
    expect(snapshot.revision).toBe(2);
  });
});
