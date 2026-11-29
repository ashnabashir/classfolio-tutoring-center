import type {
  AcademicIntervention,
  AdmissionOpportunity,
  AdmissionStage,
  AssessmentRecord,
  CommandCenterData,
  CoverageRequest,
  DiscountApproval,
  ManagementAlert,
  ManagementSnapshot,
  MetricValue,
  PayrollException,
  ResourceBooking,
  ResourceDefinition,
  SubstituteCandidate,
  TutorProfile,
} from "./types";

export class CommandPolicyError extends Error {
  readonly code: string;
  readonly fields: string[];
  constructor(code: string, message: string, fields: string[] = []) {
    super(message);
    this.name = "CommandPolicyError";
    this.code = code;
    this.fields = fields;
  }
}

const admissionMoves: Record<AdmissionStage, AdmissionStage[]> = {
  enquiry: ["contacted", "withdrawn"],
  contacted: ["consultation", "waitlisted", "declined", "withdrawn"],
  consultation: ["assessment", "offer", "waitlisted", "declined", "withdrawn"],
  assessment: ["offer", "waitlisted", "declined", "withdrawn"],
  offer: ["enrolled", "waitlisted", "declined", "withdrawn"],
  enrolled: [],
  waitlisted: ["contacted", "consultation", "assessment", "offer", "withdrawn"],
  declined: ["contacted"],
  withdrawn: ["contacted"],
};

const percent = (value: number, total: number) =>
  total ? Math.round((value / total) * 1000) / 10 : 0;
const days = (first: string, second: string) =>
  Math.ceil((Date.parse(second) - Date.parse(first)) / 86_400_000);
const clock = (value: string) => {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
};
const overlaps = (aStart: string, aEnd: string, bStart: string, bEnd: string) =>
  Date.parse(aStart) < Date.parse(bEnd) &&
  Date.parse(bStart) < Date.parse(aEnd);

export function advanceAdmission(
  value: AdmissionOpportunity,
  stage: AdmissionStage,
  actorId: string,
  at = new Date(),
  reason?: string,
): AdmissionOpportunity {
  if (!admissionMoves[value.stage].includes(stage))
    throw new CommandPolicyError(
      "admission-transition",
      `Admissions cannot move from ${value.stage} to ${stage}.`,
      ["stage"],
    );
  if (
    stage === "enrolled" &&
    value.requirements.some(
      (item) => item.required && !["verified", "waived"].includes(item.status),
    )
  )
    throw new CommandPolicyError(
      "admission-requirements",
      "Verify or waive every required item before enrolment.",
      ["requirements"],
    );
  if (["declined", "withdrawn"].includes(stage) && !reason?.trim())
    throw new CommandPolicyError(
      "admission-loss",
      "A closure reason is required.",
      ["lossReason"],
    );
  const occurredAt = at.toISOString();
  return {
    ...value,
    stage,
    probability:
      stage === "enrolled"
        ? 100
        : ["declined", "withdrawn"].includes(stage)
          ? 0
          : value.probability,
    lossReason: reason?.trim(),
    timeline: [
      ...value.timeline,
      {
        id: `timeline-${value.audit.revision + 1}`,
        occurredAt,
        actorId,
        category: "admission-stage",
        summary: `Moved from ${value.stage} to ${stage}`,
        detail: reason,
      },
    ],
    audit: {
      ...value.audit,
      updatedAt: occurredAt,
      updatedBy: actorId,
      revision: value.audit.revision + 1,
    },
  };
}

export function admissionPipelineValue(values: AdmissionOpportunity[]) {
  return values
    .filter(
      (value) => !["enrolled", "declined", "withdrawn"].includes(value.stage),
    )
    .reduce(
      (sum, value) =>
        sum +
        Math.round(value.expectedMonthlyValueCents * (value.probability / 100)),
      0,
    );
}

export function admissionVelocity(
  value: AdmissionOpportunity,
  now = new Date(),
) {
  return {
    ageDays: Math.max(0, days(value.audit.createdAt, now.toISOString())),
    stale:
      !["enrolled", "declined", "withdrawn"].includes(value.stage) &&
      days(value.audit.updatedAt, now.toISOString()) > 7,
  };
}

export function scoreAssessment(
  value: AssessmentRecord,
  scores: Record<string, number>,
  actorId: string,
  at = new Date(),
) {
  const domains = value.domains.map((domain) => {
    const score = scores[domain.id];
    if (score === undefined)
      throw new CommandPolicyError(
        "score-missing",
        `A score is required for ${domain.name}.`,
      );
    if (score < 0 || score > domain.maximumScore)
      throw new CommandPolicyError(
        "score-range",
        `${domain.name} score is outside its range.`,
      );
    return {
      ...domain,
      score,
      percentage: percent(score, domain.maximumScore),
    };
  });
  const rawScore = domains.reduce((sum, domain) => sum + domain.score, 0);
  const maximumScore = domains.reduce(
    (sum, domain) => sum + domain.maximumScore,
    0,
  );
  return {
    ...value,
    domains,
    rawScore,
    maximumScore,
    percentage: percent(rawScore, maximumScore),
    status: "scored" as const,
    completedAt: value.completedAt ?? at.toISOString(),
    audit: {
      ...value.audit,
      updatedAt: at.toISOString(),
      updatedBy: actorId,
      revision: value.audit.revision + 1,
    },
  };
}

export interface BookingConflict {
  bookingId: string;
  resourceId: string;
  kind: "time" | "capacity" | "feature" | "closure";
  message: string;
}

export function bookingConflicts(
  value: ResourceBooking,
  resource: ResourceDefinition,
  existing: ResourceBooking[],
): BookingConflict[] {
  const conflicts: BookingConflict[] = [];
  if (value.attendeeCount > resource.capacity)
    conflicts.push({
      bookingId: value.id,
      resourceId: resource.id,
      kind: "capacity",
      message: `Capacity is ${resource.capacity}.`,
    });
  const missing = value.requiredFeatures.filter(
    (feature) => !resource.features.includes(feature),
  );
  if (missing.length)
    conflicts.push({
      bookingId: value.id,
      resourceId: resource.id,
      kind: "feature",
      message: `Missing ${missing.join(", ")}.`,
    });
  if (
    resource.unavailableFrom &&
    resource.unavailableUntil &&
    overlaps(
      value.startsAt,
      value.endsAt,
      resource.unavailableFrom,
      resource.unavailableUntil,
    )
  )
    conflicts.push({
      bookingId: value.id,
      resourceId: resource.id,
      kind: "closure",
      message: resource.unavailableReason ?? "Resource unavailable.",
    });
  existing
    .filter(
      (other) =>
        other.id !== value.id &&
        other.resourceId === value.resourceId &&
        other.status !== "cancelled" &&
        overlaps(value.startsAt, value.endsAt, other.startsAt, other.endsAt),
    )
    .forEach((other) =>
      conflicts.push({
        bookingId: value.id,
        resourceId: resource.id,
        kind: "time",
        message: `Conflicts with ${other.title}.`,
      }),
    );
  return conflicts;
}

function tutorAvailable(tutor: TutorProfile, request: CoverageRequest) {
  if (!tutor.active || !tutor.substituteOptIn) return false;
  const starts = new Date(request.startsAt);
  const ends = new Date(request.endsAt);
  const startMinutes = starts.getHours() * 60 + starts.getMinutes();
  const endMinutes = ends.getHours() * 60 + ends.getMinutes();
  return tutor.availability.some(
    (window) =>
      window.weekday === starts.getDay() &&
      clock(window.startsAt) <= startMinutes &&
      clock(window.endsAt) >= endMinutes &&
      (request.requirement.online
        ? window.online && tutor.onlineEnabled
        : Boolean(
            request.requirement.siteId &&
            window.siteIds.includes(request.requirement.siteId),
          )),
  );
}

export function rankSubstitutes(
  request: CoverageRequest,
  tutors: TutorProfile[],
  now = new Date(),
): SubstituteCandidate[] {
  return tutors
    .filter((tutor) => tutor.id !== request.absentTutorId)
    .map((tutor) => {
      let score = 0;
      const reasons: string[] = [];
      const warnings: string[] = [];
      const available = tutorAvailable(tutor, request);
      if (available) {
        score += 35;
        reasons.push("Available for complete session");
      } else warnings.push("Outside availability");
      const skill = tutor.skills.find(
        (entry) =>
          entry.subject.toLowerCase() ===
            request.requirement.subject.toLowerCase() &&
          entry.yearLevels.includes(request.requirement.yearLevel),
      );
      if (skill) {
        score += skill.proficiency === "expert" ? 30 : 20;
        reasons.push(`${skill.proficiency} subject match`);
      } else warnings.push("No verified subject match");
      score += Math.round(tutor.reliabilityScore / 5);
      if (
        request.requirement.safeguardingRequired &&
        (!tutor.safeguardingClearedUntil ||
          Date.parse(tutor.safeguardingClearedUntil) < now.getTime())
      ) {
        score = 0;
        warnings.push("Safeguarding clearance expired");
      }
      return {
        tutorId: tutor.id,
        score,
        reasons,
        warnings,
        available,
        response: "not-contacted" as const,
      };
    })
    .filter((candidate) => candidate.score > 0)
    .sort((first, second) => second.score - first.score);
}

export function decideDiscount(
  value: DiscountApproval,
  decision: "approved" | "rejected",
  actorId: string,
  note: string,
  actorRole: DiscountApproval["requiredApproverRole"],
  at = new Date(),
) {
  if (value.status !== "pending")
    throw new CommandPolicyError(
      "discount-state",
      "Request is already decided.",
    );
  const roles = ["team-lead", "manager", "director"];
  if (roles.indexOf(actorRole) < roles.indexOf(value.requiredApproverRole))
    throw new CommandPolicyError(
      "discount-authority",
      `This request requires a ${value.requiredApproverRole}.`,
    );
  if (!note.trim())
    throw new CommandPolicyError("discount-note", "Decision note is required.");
  return {
    ...value,
    status: decision,
    decidedBy: actorId,
    decidedAt: at.toISOString(),
    decisionNote: note.trim(),
    audit: {
      ...value.audit,
      updatedAt: at.toISOString(),
      updatedBy: actorId,
      revision: value.audit.revision + 1,
    },
  };
}

export function packageBalance(
  value: CommandCenterData["packages"][number],
  now = new Date(),
) {
  const balances = value.entitlements.map((entry) => {
    const remaining =
      entry.totalCredits - entry.usedCredits - entry.reservedCredits;
    return {
      remaining,
      available: Date.parse(entry.expiresAt) > now.getTime() ? remaining : 0,
      expiresAt: entry.expiresAt,
    };
  });
  return {
    totalRemaining: balances.reduce((sum, entry) => sum + entry.remaining, 0),
    totalAvailable: balances.reduce((sum, entry) => sum + entry.available, 0),
  };
}

export function prioritiseRenewals(
  values: CommandCenterData["renewals"],
  now = new Date(),
) {
  return values
    .map((renewal) => {
      const daysUntilDue = days(now.toISOString(), renewal.dueAt);
      let score = daysUntilDue <= 7 ? 40 : daysUntilDue <= 30 ? 25 : 0;
      if (renewal.remainingCredits <= 2) score += 25;
      if (renewal.usagePercent >= 80) score += 20;
      if (["renewed", "declined"].includes(renewal.stage)) score = 0;
      return {
        renewal,
        score,
        daysUntilDue,
        reason: daysUntilDue < 0 ? "Overdue" : "Renewal approaching",
      };
    })
    .sort((first, second) => second.score - first.score);
}

export function payrollExposure(values: PayrollException[]) {
  const open = values.filter(
    (value) => !["resolved", "waived"].includes(value.status),
  );
  return {
    exceptionCount: open.length,
    blockingCount: open.filter((value) => value.severity === "blocking").length,
    grossVarianceCents: open.reduce(
      (sum, value) => sum + Math.abs(value.varianceCents),
      0,
    ),
    netVarianceCents: open.reduce((sum, value) => sum + value.varianceCents, 0),
    unassignedCount: open.filter((value) => !value.ownerId).length,
  };
}

export function interventionProgress(value: AcademicIntervention) {
  const targetChange = value.targetMeasure - value.baselineMeasure;
  const currentChange = value.currentMeasure - value.baselineMeasure;
  const attended = value.sessionRecords.filter(
    (entry) => entry.attendance === "present",
  ).length;
  const recorded = value.sessionRecords.filter(
    (entry) => entry.attendance !== "cancelled",
  ).length;
  return {
    progressPercent: targetChange
      ? Math.max(0, percent(currentChange, targetChange))
      : 0,
    sessionsDelivered: attended,
    attendancePercent: percent(attended, recorded),
    targetMet:
      targetChange >= 0
        ? value.currentMeasure >= value.targetMeasure
        : value.currentMeasure <= value.targetMeasure,
  };
}

function metric(
  key: string,
  label: string,
  value: number,
  unit: MetricValue["unit"],
  targetValue: number,
  direction: MetricValue["favourableDirection"],
): MetricValue {
  const good = direction === "up" ? value >= targetValue : value <= targetValue;
  return {
    key,
    label,
    value,
    unit,
    targetValue,
    trend: "unknown",
    favourableDirection: direction,
    status: good ? "good" : "watch",
  };
}

function alerts(data: CommandCenterData, now: Date): ManagementAlert[] {
  const result: ManagementAlert[] = [];
  data.admissions.forEach((value) => {
    if (admissionVelocity(value, now).stale)
      result.push({
        id: `stale-${value.id}`,
        category: "admissions",
        severity: "warning",
        title: "Admission follow-up overdue",
        detail: `${value.studentName} has not been updated in seven days.`,
        entityId: value.id,
        ownerId: value.ownerId,
        createdAt: now.toISOString(),
      });
  });
  data.coverageRequests.forEach((value) => {
    if (["open", "contacting", "uncovered"].includes(value.status))
      result.push({
        id: `cover-${value.id}`,
        category: "coverage",
        severity: "critical",
        title: "Tutor cover required",
        detail: `${value.requirement.subject} remains uncovered.`,
        entityId: value.id,
        dueAt: value.startsAt,
        createdAt: now.toISOString(),
      });
  });
  data.safeguardingCases.forEach((value) => {
    if (value.status !== "closed" && value.riskLevel === "critical")
      result.push({
        id: `safety-${value.id}`,
        category: "safeguarding",
        severity: "critical",
        title: "Safeguarding action required",
        detail: `Restricted case ${value.reference} requires lead action.`,
        entityId: value.id,
        ownerId: value.designatedLeadId,
        createdAt: now.toISOString(),
      });
  });
  return result.sort((first, second) =>
    first.severity === second.severity
      ? 0
      : first.severity === "critical"
        ? -1
        : 1,
  );
}

export function buildManagementSnapshot(
  data: CommandCenterData,
  periodStart: string,
  periodEnd: string,
  now = new Date(),
): ManagementSnapshot {
  const decisions = data.admissions.filter((value) =>
    ["enrolled", "declined"].includes(value.stage),
  );
  const payroll = payrollExposure(data.payrollExceptions);
  const metrics = [
    metric(
      "conversion",
      "Admission conversion",
      percent(
        decisions.filter((value) => value.stage === "enrolled").length,
        decisions.length,
      ),
      "percent",
      65,
      "up",
    ),
    metric(
      "pipeline",
      "Weighted pipeline",
      admissionPipelineValue(data.admissions),
      "currency",
      500_000,
      "up",
    ),
    metric(
      "coverage",
      "Substitute coverage",
      percent(
        data.coverageRequests.filter((value) => value.status === "covered")
          .length,
        data.coverageRequests.length,
      ),
      "percent",
      95,
      "up",
    ),
    metric(
      "payroll",
      "Payroll blockers",
      payroll.blockingCount,
      "count",
      0,
      "down",
    ),
    metric(
      "interventions",
      "Successful interventions",
      data.interventions.filter((value) => value.status === "successful")
        .length,
      "count",
      1,
      "up",
    ),
    metric(
      "renewals",
      "Renewals completed",
      data.renewals.filter((value) => value.stage === "renewed").length,
      "count",
      1,
      "up",
    ),
    metric(
      "rooms",
      "Resource bookings",
      data.resourceBookings.length,
      "count",
      1,
      "up",
    ),
    metric(
      "messages",
      "Parent threads",
      data.portalThreads.length,
      "count",
      1,
      "up",
    ),
  ];
  const stages = [...new Set(data.admissions.map((value) => value.stage))];
  const admissionPipeline = stages.map((stage) => {
    const value = data.admissions.filter((item) => item.stage === stage).length;
    return {
      key: stage,
      label: stage,
      value,
      share: percent(value, data.admissions.length),
    };
  });
  const outcomes = [
    ...new Set(data.interventions.map((value) => value.status)),
  ];
  const interventionOutcomes = outcomes.map((status) => {
    const value = data.interventions.filter(
      (item) => item.status === status,
    ).length;
    return {
      key: status,
      label: status,
      value,
      share: percent(value, data.interventions.length),
    };
  });
  return {
    generatedAt: now.toISOString(),
    periodStart,
    periodEnd,
    metrics,
    admissionPipeline,
    interventionOutcomes,
    roomUtilisation: [],
    revenueForecast: [],
    tutorCapacity: [],
    alerts: alerts(data, now),
  };
}
