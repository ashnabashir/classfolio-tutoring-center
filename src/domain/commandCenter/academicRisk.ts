import type {
  AcademicIntervention,
  AssessmentRecord,
  CommandCenterData,
  LearningObjective,
  LearningPlan,
} from "./types";

export type AcademicRiskLevel = "low" | "medium" | "high" | "critical";

export interface ObjectiveHealth {
  objectiveId: string;
  title: string;
  baseline: number;
  current: number;
  target: number;
  progressPercent: number;
  timeElapsedPercent: number;
  variancePoints: number;
  evidenceCount: number;
  status: "ahead" | "on-track" | "behind" | "stalled" | "achieved";
  reasons: string[];
}

export interface AssessmentEvidence {
  assessmentId: string;
  title: string;
  subject: string;
  completedAt?: string;
  percentage?: number;
  domainCount: number;
  scoredDomainCount: number;
  evidenceComplete: boolean;
  published: boolean;
  acknowledged: boolean;
  ageDays?: number;
}

export interface InterventionHealth {
  interventionId: string;
  title: string;
  tier: number;
  plannedSessions: number;
  deliveredSessions: number;
  attendedSessions: number;
  attendancePercent: number;
  deliveryPercent: number;
  progressPercent: number;
  targetMet: boolean;
  overdueReview: boolean;
  recommendedAction:
    | "continue"
    | "improve-attendance"
    | "restore-delivery"
    | "review"
    | "escalate"
    | "close-successful";
  reasons: string[];
}

export interface StudentAcademicRisk {
  studentId: string;
  planId?: string;
  planStatus?: LearningPlan["status"];
  objectiveHealth: ObjectiveHealth[];
  assessmentEvidence: AssessmentEvidence[];
  interventionHealth: InterventionHealth[];
  overdueReviews: number;
  unacknowledgedAssessments: number;
  stalledObjectives: number;
  attendanceRiskCount: number;
  riskScore: number;
  riskLevel: AcademicRiskLevel;
  reasons: string[];
  nextAction: string;
  nextActionAt?: string;
}

export interface AcademicPortfolio {
  generatedAt: string;
  students: StudentAcademicRisk[];
  lowRisk: number;
  mediumRisk: number;
  highRisk: number;
  criticalRisk: number;
  overdueReviews: number;
  stalledObjectives: number;
  unacknowledgedAssessments: number;
  interventionAttendanceRisk: number;
  averageRiskScore: number;
}

const clamp = (value: number, minimum = 0, maximum = 100) =>
  Math.min(maximum, Math.max(minimum, value));

const percentage = (value: number, total: number) =>
  total === 0 ? 0 : Math.round((value / total) * 1000) / 10;

const dayDifference = (first: string, second: string) =>
  Math.floor((Date.parse(second) - Date.parse(first)) / 86_400_000);

function objectiveDirection(objective: LearningObjective) {
  return objective.target >= objective.baseline ? 1 : -1;
}

export function objectiveHealth(
  objective: LearningObjective,
  planStartDate: string,
  now = new Date(),
): ObjectiveHealth {
  const direction = objectiveDirection(objective);
  const totalChange = Math.abs(objective.target - objective.baseline);
  const achievedChange = (objective.current - objective.baseline) * direction;
  const progressPercent =
    objective.status === "achieved"
      ? 100
      : clamp(percentage(achievedChange, totalChange));
  const totalDays = Math.max(
    1,
    dayDifference(planStartDate, objective.dueDate),
  );
  const elapsedDays = Math.max(
    0,
    dayDifference(planStartDate, now.toISOString()),
  );
  const timeElapsedPercent = clamp(percentage(elapsedDays, totalDays));
  const variancePoints =
    Math.round((progressPercent - timeElapsedPercent) * 10) / 10;
  const reasons: string[] = [];
  let status: ObjectiveHealth["status"];
  if (objective.status === "achieved" || progressPercent >= 100) {
    status = "achieved";
    reasons.push("Target has been achieved");
  } else if (progressPercent === 0 && timeElapsedPercent >= 25) {
    status = "stalled";
    reasons.push("No measurable movement from baseline");
  } else if (variancePoints >= 10) {
    status = "ahead";
    reasons.push("Progress is ahead of elapsed plan time");
  } else if (variancePoints >= -10) {
    status = "on-track";
    reasons.push("Progress is proportionate to elapsed plan time");
  } else {
    status = "behind";
    reasons.push("Progress is behind elapsed plan time");
  }
  if (!objective.evidenceIds.length)
    reasons.push("No supporting evidence is attached");
  if (Date.parse(objective.dueDate) < now.getTime() && status !== "achieved")
    reasons.push("Objective due date has passed");
  return {
    objectiveId: objective.id,
    title: objective.title,
    baseline: objective.baseline,
    current: objective.current,
    target: objective.target,
    progressPercent,
    timeElapsedPercent,
    variancePoints,
    evidenceCount: objective.evidenceIds.length,
    status,
    reasons,
  };
}

export function assessmentEvidence(
  assessment: AssessmentRecord,
  now = new Date(),
): AssessmentEvidence {
  const scoredDomainCount = assessment.domains.filter(
    (domain) => domain.score !== undefined,
  ).length;
  const completedAt =
    assessment.completedAt ?? assessment.moderatedAt ?? assessment.publishedAt;
  return {
    assessmentId: assessment.id,
    title: assessment.title,
    subject: assessment.subject,
    completedAt,
    percentage: assessment.percentage,
    domainCount: assessment.domains.length,
    scoredDomainCount,
    evidenceComplete:
      assessment.domains.length > 0 &&
      scoredDomainCount === assessment.domains.length &&
      assessment.evidenceAttachmentIds.length > 0,
    published: assessment.status === "published",
    acknowledged: Boolean(assessment.guardianAcknowledgedAt),
    ageDays: completedAt
      ? Math.max(0, dayDifference(completedAt, now.toISOString()))
      : undefined,
  };
}

function plannedInterventionSessions(
  intervention: AcademicIntervention,
  now: Date,
) {
  const effectiveEnd = Math.min(
    now.getTime(),
    Date.parse(intervention.plannedEndDate),
  );
  const elapsedDays = Math.max(
    0,
    (effectiveEnd - Date.parse(intervention.startDate)) / 86_400_000,
  );
  return Math.max(
    1,
    Math.ceil((elapsedDays / 7) * intervention.frequencyPerWeek),
  );
}

export function interventionHealth(
  intervention: AcademicIntervention,
  now = new Date(),
): InterventionHealth {
  const delivered = intervention.sessionRecords.filter(
    (session) => session.attendance !== "cancelled",
  );
  const attended = delivered.filter(
    (session) => session.attendance === "present",
  );
  const plannedSessions = plannedInterventionSessions(intervention, now);
  const deliveryPercent = clamp(percentage(delivered.length, plannedSessions));
  const attendancePercent = percentage(attended.length, delivered.length);
  const direction =
    intervention.targetMeasure >= intervention.baselineMeasure ? 1 : -1;
  const totalChange = Math.abs(
    intervention.targetMeasure - intervention.baselineMeasure,
  );
  const achievedChange =
    (intervention.currentMeasure - intervention.baselineMeasure) * direction;
  const progressPercent = clamp(percentage(achievedChange, totalChange));
  const targetMet =
    direction === 1
      ? intervention.currentMeasure >= intervention.targetMeasure
      : intervention.currentMeasure <= intervention.targetMeasure;
  const overdueReview =
    Date.parse(intervention.reviewDate) < now.getTime() &&
    !["successful", "closed"].includes(intervention.status);
  const reasons: string[] = [];
  let recommendedAction: InterventionHealth["recommendedAction"] = "continue";
  if (targetMet) {
    recommendedAction = "close-successful";
    reasons.push("Target measure has been achieved");
  } else if (attendancePercent < 60 && delivered.length >= 2) {
    recommendedAction = "improve-attendance";
    reasons.push("Attendance is below 60 percent");
  } else if (deliveryPercent < 60) {
    recommendedAction = "restore-delivery";
    reasons.push("Delivered sessions are below plan");
  } else if (overdueReview) {
    recommendedAction = "review";
    reasons.push("Formal review is overdue");
  } else if (
    progressPercent < 25 &&
    deliveryPercent >= 75 &&
    attendancePercent >= 75
  ) {
    recommendedAction = "escalate";
    reasons.push("Delivery is adequate but measured progress is limited");
  } else {
    reasons.push("Continue delivery and monitor the next measure");
  }
  return {
    interventionId: intervention.id,
    title: intervention.title,
    tier: intervention.tier,
    plannedSessions,
    deliveredSessions: delivered.length,
    attendedSessions: attended.length,
    attendancePercent,
    deliveryPercent,
    progressPercent,
    targetMet,
    overdueReview,
    recommendedAction,
    reasons,
  };
}

function riskLevel(score: number): AcademicRiskLevel {
  if (score >= 75) return "critical";
  if (score >= 50) return "high";
  if (score >= 25) return "medium";
  return "low";
}

function nextReviewDate(
  plan: LearningPlan | undefined,
  interventions: AcademicIntervention[],
) {
  return [
    ...(plan ? [plan.reviewDate] : []),
    ...interventions.map((intervention) => intervention.reviewDate),
  ].sort((first, second) => Date.parse(first) - Date.parse(second))[0];
}

export function studentAcademicRisk(
  studentId: string,
  data: CommandCenterData,
  now = new Date(),
): StudentAcademicRisk {
  const plans = data.learningPlans
    .filter((plan) => plan.studentId === studentId)
    .sort((first, second) => second.version - first.version);
  const activePlan =
    plans.find((plan) => ["active", "under-review"].includes(plan.status)) ??
    plans[0];
  const objectives = (activePlan?.objectives ?? []).map((objective) =>
    objectiveHealth(objective, activePlan!.startDate, now),
  );
  const assessments = data.assessments
    .filter((assessment) => assessment.studentId === studentId)
    .map((assessment) => assessmentEvidence(assessment, now));
  const interventions = data.interventions.filter(
    (intervention) =>
      intervention.studentId === studentId &&
      !["closed"].includes(intervention.status),
  );
  const interventionStatuses = interventions.map((intervention) =>
    interventionHealth(intervention, now),
  );
  const overdueReviews =
    (activePlan && Date.parse(activePlan.reviewDate) < now.getTime() ? 1 : 0) +
    interventionStatuses.filter((status) => status.overdueReview).length;
  const unacknowledgedAssessments = assessments.filter(
    (assessment) => assessment.published && !assessment.acknowledged,
  ).length;
  const stalledObjectives = objectives.filter((objective) =>
    ["stalled", "behind"].includes(objective.status),
  ).length;
  const attendanceRiskCount = interventionStatuses.filter(
    (status) => status.attendancePercent < 60,
  ).length;
  let riskScore = 0;
  riskScore += Math.min(30, overdueReviews * 15);
  riskScore += Math.min(30, stalledObjectives * 15);
  riskScore += Math.min(20, attendanceRiskCount * 10);
  riskScore += Math.min(10, unacknowledgedAssessments * 5);
  if (!activePlan && interventions.length) riskScore += 15;
  if (!objectives.length && activePlan?.status === "active") riskScore += 15;
  riskScore = clamp(riskScore);
  const reasons: string[] = [];
  if (overdueReviews)
    reasons.push(`${overdueReviews} academic reviews are overdue`);
  if (stalledObjectives)
    reasons.push(`${stalledObjectives} objectives are behind or stalled`);
  if (attendanceRiskCount)
    reasons.push(`${attendanceRiskCount} interventions have attendance risk`);
  if (unacknowledgedAssessments)
    reasons.push(
      `${unacknowledgedAssessments} published assessments await acknowledgement`,
    );
  if (!reasons.length) reasons.push("No active academic risk triggers");
  const nextAction =
    overdueReviews > 0
      ? "Complete overdue academic review"
      : attendanceRiskCount > 0
        ? "Agree an attendance recovery action"
        : stalledObjectives > 0
          ? "Review strategies for stalled objectives"
          : unacknowledgedAssessments > 0
            ? "Request guardian assessment acknowledgement"
            : "Continue planned monitoring";
  return {
    studentId,
    planId: activePlan?.id,
    planStatus: activePlan?.status,
    objectiveHealth: objectives,
    assessmentEvidence: assessments,
    interventionHealth: interventionStatuses,
    overdueReviews,
    unacknowledgedAssessments,
    stalledObjectives,
    attendanceRiskCount,
    riskScore,
    riskLevel: riskLevel(riskScore),
    reasons,
    nextAction,
    nextActionAt: nextReviewDate(activePlan, interventions),
  };
}

export function buildAcademicPortfolio(
  data: CommandCenterData,
  now = new Date(),
): AcademicPortfolio {
  const studentIds = new Set([
    ...data.learningPlans.map((plan) => plan.studentId),
    ...data.assessments.map((assessment) => assessment.studentId),
    ...data.interventions.map((intervention) => intervention.studentId),
  ]);
  const students = [...studentIds]
    .map((studentId) => studentAcademicRisk(studentId, data, now))
    .sort(
      (first, second) =>
        second.riskScore - first.riskScore ||
        (first.nextActionAt
          ? Date.parse(first.nextActionAt)
          : Number.MAX_SAFE_INTEGER) -
          (second.nextActionAt
            ? Date.parse(second.nextActionAt)
            : Number.MAX_SAFE_INTEGER),
    );
  return {
    generatedAt: now.toISOString(),
    students,
    lowRisk: students.filter((student) => student.riskLevel === "low").length,
    mediumRisk: students.filter((student) => student.riskLevel === "medium")
      .length,
    highRisk: students.filter((student) => student.riskLevel === "high").length,
    criticalRisk: students.filter((student) => student.riskLevel === "critical")
      .length,
    overdueReviews: students.reduce(
      (sum, student) => sum + student.overdueReviews,
      0,
    ),
    stalledObjectives: students.reduce(
      (sum, student) => sum + student.stalledObjectives,
      0,
    ),
    unacknowledgedAssessments: students.reduce(
      (sum, student) => sum + student.unacknowledgedAssessments,
      0,
    ),
    interventionAttendanceRisk: students.reduce(
      (sum, student) => sum + student.attendanceRiskCount,
      0,
    ),
    averageRiskScore: students.length
      ? Math.round(
          (students.reduce((sum, student) => sum + student.riskScore, 0) /
            students.length) *
            10,
        ) / 10
      : 0,
  };
}
