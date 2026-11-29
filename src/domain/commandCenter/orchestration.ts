import type {
  AcademicIntervention,
  AdmissionOpportunity,
  CommandCenterData,
  CoverageRequest,
  DiscountApproval,
  LearningPlan,
  PayrollException,
  PortalThread,
  RenewalOpportunity,
  ResourceBooking,
  ResourceDefinition,
  SafeguardingCase,
  StudentPackage,
  TutorProfile,
} from "./types";

export interface QueueItem {
  id: string;
  area:
    | "admissions"
    | "learning"
    | "families"
    | "resources"
    | "coverage"
    | "renewals"
    | "discounts"
    | "safeguarding"
    | "payroll";
  title: string;
  summary: string;
  ownerId?: string;
  dueAt?: string;
  priority: "low" | "normal" | "high" | "urgent";
  entityId: string;
  action: string;
  blocked: boolean;
  blockedReason?: string;
}

export interface ServiceLevel {
  key: string;
  label: string;
  targetMinutes: number;
  warningMinutes: number;
  calendar: "elapsed" | "business";
  applies: (data: CommandCenterData) => QueueItem[];
}

export interface CapacityWindow {
  startsAt: string;
  endsAt: string;
  availableTutorMinutes: number;
  scheduledTutorMinutes: number;
  availableRoomMinutes: number;
  scheduledRoomMinutes: number;
  tutorUtilisation: number;
  roomUtilisation: number;
  tutorShortfallMinutes: number;
  roomShortfallMinutes: number;
}

export interface ForecastAssumption {
  conversionPercent: number;
  renewalPercent: number;
  averagePackageCents: number;
  averageTutorCostCents: number;
  fixedCostCents: number;
  discountLeakagePercent: number;
}

export interface CommercialForecast {
  weightedAdmissionsCents: number;
  expectedRenewalsCents: number;
  grossRevenueCents: number;
  tutorCostCents: number;
  discountLeakageCents: number;
  fixedCostCents: number;
  contributionCents: number;
  contributionPercent: number;
  assumptions: ForecastAssumption;
}

export interface StudentSupportView {
  studentId: string;
  activePlan?: LearningPlan;
  activeInterventions: AcademicIntervention[];
  openAdmission?: AdmissionOpportunity;
  activePackages: StudentPackage[];
  openThreads: PortalThread[];
  nextReviewAt?: string;
  overdueReviews: number;
  availableCredits: number;
  supportRisk: "low" | "medium" | "high";
  reasons: string[];
}

export interface TutorOperationsView {
  tutor: TutorProfile;
  openCoverage: CoverageRequest[];
  payrollExceptions: PayrollException[];
  remainingWeeklyMinutes: number;
  clearanceStatus: "valid" | "expiring" | "expired" | "missing";
  workloadStatus: "available" | "balanced" | "full" | "overloaded";
  actionRequired: boolean;
  reasons: string[];
}

export interface GovernanceView {
  pendingDiscounts: DiscountApproval[];
  restrictedCases: SafeguardingCase[];
  payrollBlockers: PayrollException[];
  overdueFamilyThreads: PortalThread[];
  unapprovedBookings: ResourceBooking[];
  totalItems: number;
  urgentItems: number;
}

const percentage = (value: number, total: number) =>
  total > 0 ? Math.round((value / total) * 1000) / 10 : 0;

const minuteDifference = (start: string, end: string) =>
  Math.max(0, Math.round((Date.parse(end) - Date.parse(start)) / 60_000));
const overlaps = (
  firstStart: string,
  firstEnd: string,
  secondStart: string,
  secondEnd: string,
) =>
  Date.parse(firstStart) < Date.parse(secondEnd) &&
  Date.parse(secondStart) < Date.parse(firstEnd);

const isOpenAdmission = (value: AdmissionOpportunity) =>
  !["enrolled", "declined", "withdrawn"].includes(value.stage);

const isOpenThread = (value: PortalThread) =>
  !["resolved", "closed"].includes(value.status);

const isOpenPayroll = (value: PayrollException) =>
  !["resolved", "waived"].includes(value.status);

const isOpenCase = (value: SafeguardingCase) => value.status !== "closed";

const packageCredits = (value: StudentPackage, now: Date) =>
  value.entitlements
    .filter((entry) => Date.parse(entry.expiresAt) > now.getTime())
    .reduce(
      (sum, entry) =>
        sum +
        Math.max(
          0,
          entry.totalCredits - entry.usedCredits - entry.reservedCredits,
        ),
      0,
    );

export function admissionQueue(
  admissions: AdmissionOpportunity[],
  now = new Date(),
): QueueItem[] {
  return admissions
    .filter(isOpenAdmission)
    .map((value) => {
      const openTask = [...value.tasks]
        .filter((task) => task.status !== "done")
        .sort(
          (first, second) =>
            Date.parse(first.dueAt ?? "9999-12-31") -
            Date.parse(second.dueAt ?? "9999-12-31"),
        )[0];
      const staleDays = Math.max(
        0,
        Math.floor(
          (now.getTime() - Date.parse(value.audit.updatedAt)) / 86_400_000,
        ),
      );
      const blocked =
        value.stage === "offer" &&
        value.requirements.some(
          (entry) =>
            entry.required && !["verified", "waived"].includes(entry.status),
        );
      return {
        id: `admission-${value.id}`,
        area: "admissions" as const,
        title: value.studentName,
        summary: `${value.stage} · ${value.subjects.join(", ")}`,
        ownerId: value.ownerId,
        dueAt: openTask?.dueAt,
        priority:
          staleDays >= 14
            ? ("urgent" as const)
            : staleDays >= 7
              ? ("high" as const)
              : ("normal" as const),
        entityId: value.id,
        action: openTask?.title ?? "Record next admissions contact",
        blocked,
        blockedReason: blocked
          ? "Required evidence remains unverified"
          : undefined,
      };
    })
    .sort(
      (first, second) =>
        Date.parse(first.dueAt ?? "9999-12-31") -
        Date.parse(second.dueAt ?? "9999-12-31"),
    );
}

export function learningReviewQueue(
  plans: LearningPlan[],
  interventions: AcademicIntervention[],
  now = new Date(),
): QueueItem[] {
  const planItems = plans
    .filter((plan) => ["active", "under-review"].includes(plan.status))
    .map((plan): QueueItem => {
      const overdue = Date.parse(plan.reviewDate) < now.getTime();
      const blocked = plan.status === "active" && !plan.guardianConsentAt;
      return {
        id: `plan-${plan.id}`,
        area: "learning",
        title: plan.title,
        summary: `${plan.objectives.length} objectives · version ${plan.version}`,
        ownerId: plan.ownerId,
        dueAt: plan.reviewDate,
        priority: overdue ? "urgent" : "normal",
        entityId: plan.id,
        action: overdue
          ? "Complete learning plan review"
          : "Prepare review evidence",
        blocked,
        blockedReason: blocked ? "Guardian consent is not recorded" : undefined,
      };
    });
  const interventionItems = interventions
    .filter((value) => ["active", "review"].includes(value.status))
    .map((value): QueueItem => {
      const overdue = Date.parse(value.reviewDate) < now.getTime();
      const expectedSessions = Math.max(
        1,
        Math.ceil(
          (Math.max(0, now.getTime() - Date.parse(value.startDate)) /
            604_800_000) *
            value.frequencyPerWeek,
        ),
      );
      const delivered = value.sessionRecords.filter(
        (entry) => entry.attendance === "present",
      ).length;
      const blocked = delivered < expectedSessions * 0.5;
      return {
        id: `intervention-${value.id}`,
        area: "learning",
        title: value.title,
        summary: `${delivered} of ${expectedSessions} expected sessions delivered`,
        ownerId: value.ownerId,
        dueAt: value.reviewDate,
        priority: overdue ? "urgent" : blocked ? "high" : "normal",
        entityId: value.id,
        action: overdue
          ? "Record intervention outcome"
          : "Review progress evidence",
        blocked,
        blockedReason: blocked ? "Delivery is below half of plan" : undefined,
      };
    });
  return [...planItems, ...interventionItems].sort(
    (first, second) =>
      Date.parse(first.dueAt ?? "9999-12-31") -
      Date.parse(second.dueAt ?? "9999-12-31"),
  );
}

export function familyResponseQueue(
  threads: PortalThread[],
  now = new Date(),
): QueueItem[] {
  return threads
    .filter((thread) => thread.status === "waiting-centre")
    .map((thread): QueueItem => {
      const overdue =
        thread.responseDueAt !== undefined &&
        Date.parse(thread.responseDueAt) < now.getTime();
      return {
        id: `thread-${thread.id}`,
        area: "families",
        title: thread.subject,
        summary: `${thread.category} · ${thread.messages.length} messages`,
        ownerId: thread.managerIds[0] ?? thread.tutorIds[0],
        dueAt: thread.responseDueAt,
        priority: overdue
          ? thread.priority === "urgent"
            ? "urgent"
            : "high"
          : thread.priority,
        entityId: thread.id,
        action: "Respond to family",
        blocked: false,
      };
    })
    .sort(
      (first, second) =>
        Date.parse(first.dueAt ?? "9999-12-31") -
        Date.parse(second.dueAt ?? "9999-12-31"),
    );
}

export function coverageQueue(
  requests: CoverageRequest[],
  now = new Date(),
): QueueItem[] {
  return requests
    .filter((request) =>
      ["open", "contacting", "uncovered"].includes(request.status),
    )
    .map((request): QueueItem => {
      const minutesUntil = minuteDifference(
        now.toISOString(),
        request.startsAt,
      );
      const accepted = request.candidates.filter(
        (candidate) => candidate.response === "accepted",
      );
      return {
        id: `coverage-${request.id}`,
        area: "coverage",
        title: `${request.requirement.subject} cover`,
        summary: `${request.requirement.yearLevel} · ${accepted.length} accepted candidates`,
        ownerId: request.assignedBy,
        dueAt: request.startsAt,
        priority:
          minutesUntil <= 240
            ? "urgent"
            : minutesUntil <= 1_440
              ? "high"
              : request.priority,
        entityId: request.id,
        action: accepted.length
          ? "Assign accepted substitute"
          : "Contact ranked substitute tutors",
        blocked: !request.candidates.length,
        blockedReason: request.candidates.length
          ? undefined
          : "No eligible substitute candidates",
      };
    });
}

export function commercialQueue(
  renewals: RenewalOpportunity[],
  discounts: DiscountApproval[],
  now = new Date(),
): QueueItem[] {
  const renewalItems = renewals
    .filter((renewal) => !["renewed", "declined"].includes(renewal.stage))
    .map((renewal): QueueItem => {
      const dueDays = Math.ceil(
        (Date.parse(renewal.dueAt) - now.getTime()) / 86_400_000,
      );
      return {
        id: `renewal-${renewal.id}`,
        area: "renewals",
        title: renewal.recommendedPackageName,
        summary: `${renewal.remainingCredits} credits remaining · ${renewal.usagePercent}% used`,
        ownerId: renewal.ownerId,
        dueAt: renewal.dueAt,
        priority:
          dueDays < 0
            ? "urgent"
            : dueDays <= 7
              ? "high"
              : dueDays <= 30
                ? "normal"
                : "low",
        entityId: renewal.id,
        action:
          renewal.stage === "upcoming"
            ? "Contact family about renewal"
            : "Progress renewal decision",
        blocked: Boolean(
          renewal.discountApprovalId &&
          discounts.some(
            (approval) =>
              approval.id === renewal.discountApprovalId &&
              approval.status === "pending",
          ),
        ),
        blockedReason: renewal.discountApprovalId
          ? "Discount approval may be pending"
          : undefined,
      };
    });
  const discountItems = discounts
    .filter((approval) => approval.status === "pending")
    .map((approval): QueueItem => ({
      id: `discount-${approval.id}`,
      area: "discounts",
      title: `${approval.discountKind} discount`,
      summary: `${approval.requiredApproverRole} decision · margin ${approval.marginAfterPercent}%`,
      ownerId: undefined,
      dueAt: undefined,
      priority:
        approval.marginAfterPercent < 20
          ? "urgent"
          : approval.value > approval.policyLimit
            ? "high"
            : "normal",
      entityId: approval.id,
      action: "Approve or reject discount",
      blocked: false,
    }));
  return [...renewalItems, ...discountItems];
}

export function governanceView(
  data: CommandCenterData,
  now = new Date(),
): GovernanceView {
  const pendingDiscounts = data.discountApprovals.filter(
    (value) => value.status === "pending",
  );
  const restrictedCases = data.safeguardingCases.filter(isOpenCase);
  const payrollBlockers = data.payrollExceptions.filter(
    (value) => isOpenPayroll(value) && value.severity === "blocking",
  );
  const overdueFamilyThreads = data.portalThreads.filter(
    (value) =>
      value.status === "waiting-centre" &&
      Boolean(value.responseDueAt) &&
      Date.parse(value.responseDueAt!) < now.getTime(),
  );
  const unapprovedBookings = data.resourceBookings.filter(
    (value) => value.status === "tentative",
  );
  const totalItems =
    pendingDiscounts.length +
    restrictedCases.length +
    payrollBlockers.length +
    overdueFamilyThreads.length +
    unapprovedBookings.length;
  const urgentItems =
    restrictedCases.filter((value) =>
      ["critical", "high"].includes(value.riskLevel),
    ).length +
    payrollBlockers.length +
    overdueFamilyThreads.filter((value) => value.priority === "urgent").length;
  return {
    pendingDiscounts,
    restrictedCases,
    payrollBlockers,
    overdueFamilyThreads,
    unapprovedBookings,
    totalItems,
    urgentItems,
  };
}

export function studentSupportView(
  studentId: string,
  data: CommandCenterData,
  now = new Date(),
): StudentSupportView {
  const plans = data.learningPlans
    .filter((value) => value.studentId === studentId)
    .sort((first, second) => second.version - first.version);
  const activePlan = plans.find((value) =>
    ["active", "under-review"].includes(value.status),
  );
  const activeInterventions = data.interventions.filter(
    (value) =>
      value.studentId === studentId &&
      ["active", "review"].includes(value.status),
  );
  const openAdmission = data.admissions.find(
    (value) => value.id === studentId && isOpenAdmission(value),
  );
  const activePackages = data.packages.filter(
    (value) => value.studentId === studentId && value.status === "active",
  );
  const openThreads = data.portalThreads.filter(
    (value) => value.studentId === studentId && isOpenThread(value),
  );
  const reviewDates = [
    ...(activePlan ? [activePlan.reviewDate] : []),
    ...activeInterventions.map((value) => value.reviewDate),
  ].sort((first, second) => Date.parse(first) - Date.parse(second));
  const overdueReviews = reviewDates.filter(
    (value) => Date.parse(value) < now.getTime(),
  ).length;
  const availableCredits = activePackages.reduce(
    (sum, value) => sum + packageCredits(value, now),
    0,
  );
  const reasons: string[] = [];
  if (overdueReviews) reasons.push(`${overdueReviews} reviews are overdue`);
  if (!availableCredits) reasons.push("No available package credits");
  if (
    activeInterventions.some(
      (value) => value.currentMeasure === value.baselineMeasure,
    )
  )
    reasons.push("An intervention has not moved from baseline");
  if (openThreads.some((value) => value.status === "waiting-centre"))
    reasons.push("A family message awaits a centre response");
  return {
    studentId,
    activePlan,
    activeInterventions,
    openAdmission,
    activePackages,
    openThreads,
    nextReviewAt: reviewDates[0],
    overdueReviews,
    availableCredits,
    supportRisk:
      reasons.length >= 3 ? "high" : reasons.length ? "medium" : "low",
    reasons,
  };
}

export function tutorOperationsView(
  tutor: TutorProfile,
  data: CommandCenterData,
  now = new Date(),
): TutorOperationsView {
  const openCoverage = data.coverageRequests.filter(
    (value) =>
      value.assignedTutorId === tutor.id &&
      !["cancelled"].includes(value.status),
  );
  const payrollExceptions = data.payrollExceptions.filter(
    (value) => value.tutorId === tutor.id && isOpenPayroll(value),
  );
  const remainingWeeklyMinutes =
    tutor.maximumWeeklyMinutes - tutor.scheduledWeeklyMinutes;
  const clearanceDays = tutor.safeguardingClearedUntil
    ? Math.ceil(
        (Date.parse(tutor.safeguardingClearedUntil) - now.getTime()) /
          86_400_000,
      )
    : undefined;
  const clearanceStatus =
    clearanceDays === undefined
      ? ("missing" as const)
      : clearanceDays < 0
        ? ("expired" as const)
        : clearanceDays <= 60
          ? ("expiring" as const)
          : ("valid" as const);
  const workloadStatus =
    remainingWeeklyMinutes < 0
      ? ("overloaded" as const)
      : remainingWeeklyMinutes === 0
        ? ("full" as const)
        : remainingWeeklyMinutes < tutor.maximumWeeklyMinutes * 0.2
          ? ("balanced" as const)
          : ("available" as const);
  const reasons: string[] = [];
  if (clearanceStatus !== "valid")
    reasons.push(`Safeguarding clearance is ${clearanceStatus}`);
  if (workloadStatus === "overloaded")
    reasons.push("Scheduled workload exceeds the weekly maximum");
  if (payrollExceptions.length)
    reasons.push(`${payrollExceptions.length} payroll exceptions are open`);
  return {
    tutor,
    openCoverage,
    payrollExceptions,
    remainingWeeklyMinutes,
    clearanceStatus,
    workloadStatus,
    actionRequired: reasons.length > 0,
    reasons,
  };
}

export function capacityWindow(
  startsAt: string,
  endsAt: string,
  tutors: TutorProfile[],
  resources: ResourceDefinition[],
  bookings: ResourceBooking[],
): CapacityWindow {
  const windowMinutes = minuteDifference(startsAt, endsAt);
  const activeTutors = tutors.filter((value) => value.active);
  const activeResources = resources.filter((value) => value.active);
  const availableTutorMinutes = activeTutors.length * windowMinutes;
  const availableRoomMinutes = activeResources.length * windowMinutes;
  const windowBookings = bookings.filter(
    (value) =>
      value.status !== "cancelled" &&
      overlaps(value.startsAt, value.endsAt, startsAt, endsAt),
  );
  const scheduledRoomMinutes = windowBookings.reduce(
    (sum, value) =>
      sum +
      minuteDifference(
        new Date(
          Math.max(Date.parse(value.startsAt), Date.parse(startsAt)),
        ).toISOString(),
        new Date(
          Math.min(Date.parse(value.endsAt), Date.parse(endsAt)),
        ).toISOString(),
      ),
    0,
  );
  const scheduledTutorMinutes = activeTutors.reduce(
    (sum, value) => sum + Math.min(windowMinutes, value.scheduledWeeklyMinutes),
    0,
  );
  return {
    startsAt,
    endsAt,
    availableTutorMinutes,
    scheduledTutorMinutes,
    availableRoomMinutes,
    scheduledRoomMinutes,
    tutorUtilisation: percentage(scheduledTutorMinutes, availableTutorMinutes),
    roomUtilisation: percentage(scheduledRoomMinutes, availableRoomMinutes),
    tutorShortfallMinutes: Math.max(
      0,
      scheduledTutorMinutes - availableTutorMinutes,
    ),
    roomShortfallMinutes: Math.max(
      0,
      scheduledRoomMinutes - availableRoomMinutes,
    ),
  };
}

export function commercialForecast(
  data: CommandCenterData,
  assumptions: ForecastAssumption,
): CommercialForecast {
  const weightedAdmissionsCents = data.admissions
    .filter(isOpenAdmission)
    .reduce(
      (sum, value) =>
        sum +
        Math.round(
          value.expectedMonthlyValueCents *
            (value.probability / 100) *
            (assumptions.conversionPercent / 100),
        ),
      0,
    );
  const expectedRenewalsCents = data.renewals
    .filter((value) => !["renewed", "declined"].includes(value.stage))
    .reduce(
      (sum, value) =>
        sum +
        Math.round(
          value.recommendedPriceCents * (assumptions.renewalPercent / 100),
        ),
      0,
    );
  const grossRevenueCents = weightedAdmissionsCents + expectedRenewalsCents;
  const tutorCostCents = data.tutors.reduce(
    (sum, value) =>
      sum +
      Math.round(
        (value.scheduledWeeklyMinutes / 60) * assumptions.averageTutorCostCents,
      ),
    0,
  );
  const discountLeakageCents = Math.round(
    grossRevenueCents * (assumptions.discountLeakagePercent / 100),
  );
  const contributionCents =
    grossRevenueCents -
    tutorCostCents -
    discountLeakageCents -
    assumptions.fixedCostCents;
  return {
    weightedAdmissionsCents,
    expectedRenewalsCents,
    grossRevenueCents,
    tutorCostCents,
    discountLeakageCents,
    fixedCostCents: assumptions.fixedCostCents,
    contributionCents,
    contributionPercent: percentage(contributionCents, grossRevenueCents),
    assumptions,
  };
}

export function unifiedActionQueue(
  data: CommandCenterData,
  now = new Date(),
): QueueItem[] {
  const weights = {
    urgent: 4,
    high: 3,
    normal: 2,
    low: 1,
  };
  return [
    ...admissionQueue(data.admissions, now),
    ...learningReviewQueue(data.learningPlans, data.interventions, now),
    ...familyResponseQueue(data.portalThreads, now),
    ...coverageQueue(data.coverageRequests, now),
    ...commercialQueue(data.renewals, data.discountApprovals, now),
  ].sort(
    (first, second) =>
      weights[second.priority] - weights[first.priority] ||
      Number(second.blocked) - Number(first.blocked) ||
      Date.parse(first.dueAt ?? "9999-12-31") -
        Date.parse(second.dueAt ?? "9999-12-31"),
  );
}

export const operationalServiceLevels: ServiceLevel[] = [
  {
    key: "new-admission",
    label: "New admission response",
    targetMinutes: 240,
    warningMinutes: 180,
    calendar: "business",
    applies: (data) =>
      admissionQueue(data.admissions).filter(
        (item) => item.summary.startsWith("enquiry"),
      ),
  },
  {
    key: "family-response",
    label: "Parent portal response",
    targetMinutes: 1_440,
    warningMinutes: 960,
    calendar: "elapsed",
    applies: (data) => familyResponseQueue(data.portalThreads),
  },
  {
    key: "urgent-family-response",
    label: "Urgent parent response",
    targetMinutes: 120,
    warningMinutes: 90,
    calendar: "elapsed",
    applies: (data) =>
      familyResponseQueue(data.portalThreads).filter(
        (item) => item.priority === "urgent",
      ),
  },
  {
    key: "same-day-cover",
    label: "Same-day substitute coverage",
    targetMinutes: 60,
    warningMinutes: 45,
    calendar: "elapsed",
    applies: (data) =>
      coverageQueue(data.coverageRequests).filter(
        (item) => item.priority === "urgent",
      ),
  },
  {
    key: "learning-review",
    label: "Learning plan review",
    targetMinutes: 10_080,
    warningMinutes: 8_640,
    calendar: "elapsed",
    applies: (data) =>
      learningReviewQueue(data.learningPlans, data.interventions),
  },
  {
    key: "renewal-contact",
    label: "Package renewal contact",
    targetMinutes: 2_880,
    warningMinutes: 1_440,
    calendar: "business",
    applies: (data) =>
      commercialQueue(data.renewals, data.discountApprovals).filter(
        (item) => item.area === "renewals",
      ),
  },
  {
    key: "discount-decision",
    label: "Discount approval decision",
    targetMinutes: 1_440,
    warningMinutes: 960,
    calendar: "business",
    applies: (data) =>
      commercialQueue(data.renewals, data.discountApprovals).filter(
        (item) => item.area === "discounts",
      ),
  },
];

export function serviceLevelStatus(
  level: ServiceLevel,
  item: QueueItem,
  now = new Date(),
) {
  const dueAt = item.dueAt ? Date.parse(item.dueAt) : undefined;
  const remainingMinutes =
    dueAt === undefined
      ? undefined
      : Math.round((dueAt - now.getTime()) / 60_000);
  const elapsedMinutes =
    remainingMinutes === undefined
      ? 0
      : level.targetMinutes - remainingMinutes;
  const state =
    remainingMinutes !== undefined && remainingMinutes < 0
      ? ("breached" as const)
      : elapsedMinutes >= level.warningMinutes
        ? ("warning" as const)
        : ("within-target" as const);
  return {
    levelKey: level.key,
    itemId: item.id,
    targetMinutes: level.targetMinutes,
    warningMinutes: level.warningMinutes,
    remainingMinutes,
    elapsedMinutes,
    state,
  };
}

export function serviceLevelReport(
  data: CommandCenterData,
  now = new Date(),
) {
  return operationalServiceLevels.map((level) => {
    const items = level.applies(data);
    const statuses = items.map((item) => serviceLevelStatus(level, item, now));
    const breached = statuses.filter(
      (status) => status.state === "breached",
    ).length;
    const warning = statuses.filter(
      (status) => status.state === "warning",
    ).length;
    return {
      key: level.key,
      label: level.label,
      itemCount: items.length,
      breached,
      warning,
      withinTarget: statuses.length - breached - warning,
      compliancePercent: percentage(
        statuses.length - breached,
        statuses.length,
      ),
      statuses,
    };
  });
}
