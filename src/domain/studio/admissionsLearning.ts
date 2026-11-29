export type PipelineStage =
  | "enquiry"
  | "screening"
  | "assessment"
  | "offered"
  | "enrolled"
  | "waitlisted"
  | "declined"
  | "withdrawn";

export type ContactChannel = "email" | "phone" | "portal" | "in-person";

export interface PipelineNote {
  id: string;
  authorId: string;
  body: string;
  createdAt: string;
  private: boolean;
}

export interface AdmissionTask {
  id: string;
  title: string;
  ownerId: string;
  dueAt: string;
  completedAt?: string;
  required: boolean;
}

export interface AdmissionDocument {
  id: string;
  category: "identity" | "school-report" | "assessment" | "medical" | "other";
  name: string;
  receivedAt: string;
  expiresAt?: string;
  verifiedAt?: string;
  verifiedBy?: string;
  restricted: boolean;
}

export interface AdmissionConsent {
  id: string;
  kind:
    | "terms"
    | "privacy"
    | "emergency"
    | "photo"
    | "recording"
    | "information-sharing";
  required: boolean;
  granted: boolean;
  guardianId: string;
  capturedAt?: string;
  withdrawnAt?: string;
  version: string;
}

export interface AdmissionCandidate {
  id: string;
  studentName: string;
  preferredName?: string;
  guardianId: string;
  guardianName: string;
  email: string;
  phone?: string;
  yearLevel: string;
  subjects: string[];
  source: string;
  stage: PipelineStage;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
  desiredStartAt?: string;
  contactPreference: ContactChannel;
  notes: PipelineNote[];
  tasks: AdmissionTask[];
  documents: AdmissionDocument[];
  consents: AdmissionConsent[];
  supportSummary: string;
  riskFlags: string[];
  tags: string[];
}

export interface AdmissionEvent {
  id: string;
  candidateId: string;
  type:
    | "created"
    | "stage-changed"
    | "note-added"
    | "task-completed"
    | "consent-updated"
    | "document-verified"
    | "owner-changed";
  actorId: string;
  at: string;
  summary: string;
  before?: unknown;
  after?: unknown;
}

export interface AdmissionIssue {
  field: string;
  code: string;
  message: string;
  severity: "error" | "warning";
}

export interface AdmissionResult<T> {
  value: T;
  issues: AdmissionIssue[];
  events: AdmissionEvent[];
  accepted: boolean;
}

const admissionError = (
  field: string,
  code: string,
  message: string,
): AdmissionIssue => ({
  field,
  code,
  message,
  severity: "error",
});

const admissionWarning = (
  field: string,
  code: string,
  message: string,
): AdmissionIssue => ({
  field,
  code,
  message,
  severity: "warning",
});

const admissionResult = <T>(
  value: T,
  issues: AdmissionIssue[],
  events: AdmissionEvent[] = [],
): AdmissionResult<T> => ({
  value,
  issues,
  events,
  accepted: !issues.some((issue) => issue.severity === "error"),
});

const eventId = (
  candidateId: string,
  type: AdmissionEvent["type"],
  at: string,
) => `${candidateId}:${type}:${at}`;

const event = (
  candidateId: string,
  type: AdmissionEvent["type"],
  actorId: string,
  at: string,
  summary: string,
  before?: unknown,
  after?: unknown,
): AdmissionEvent => ({
  id: eventId(candidateId, type, at),
  candidateId,
  type,
  actorId,
  at,
  summary,
  before,
  after,
});

export function validateCandidate(
  candidate: AdmissionCandidate,
): AdmissionIssue[] {
  const issues: AdmissionIssue[] = [];
  if (!candidate.studentName.trim())
    issues.push(
      admissionError("studentName", "required", "Student name is required."),
    );
  if (!candidate.guardianName.trim())
    issues.push(
      admissionError("guardianName", "required", "Guardian name is required."),
    );
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(candidate.email))
    issues.push(
      admissionError("email", "format", "A valid guardian email is required."),
    );
  if (!candidate.yearLevel.trim())
    issues.push(
      admissionError("yearLevel", "required", "Year level is required."),
    );
  if (!candidate.subjects.length)
    issues.push(
      admissionError(
        "subjects",
        "required",
        "At least one requested subject is required.",
      ),
    );
  if (!candidate.ownerId)
    issues.push(
      admissionError("ownerId", "required", "A pipeline owner is required."),
    );
  if (candidate.phone && candidate.phone.replace(/\D/g, "").length < 7)
    issues.push(
      admissionWarning("phone", "short", "The phone number may be incomplete."),
    );
  if (
    candidate.desiredStartAt &&
    Date.parse(candidate.desiredStartAt) < Date.parse(candidate.createdAt)
  )
    issues.push(
      admissionWarning(
        "desiredStartAt",
        "past-start",
        "Desired start is before the enquiry date.",
      ),
    );
  const taskIds = new Set<string>();
  for (const task of candidate.tasks) {
    if (taskIds.has(task.id))
      issues.push(
        admissionError(
          "tasks",
          "duplicate-id",
          `Task ${task.id} appears more than once.`,
        ),
      );
    taskIds.add(task.id);
    if (!task.title.trim())
      issues.push(
        admissionError(
          "tasks",
          "missing-title",
          `Task ${task.id} has no title.`,
        ),
      );
    if (!task.ownerId)
      issues.push(
        admissionError(
          "tasks",
          "missing-owner",
          `Task ${task.id} has no owner.`,
        ),
      );
  }
  const consentKeys = new Set<string>();
  for (const consent of candidate.consents) {
    const key = `${consent.kind}:${consent.guardianId}:${consent.version}`;
    if (consentKeys.has(key))
      issues.push(
        admissionError(
          "consents",
          "duplicate",
          `Consent ${consent.kind} is duplicated.`,
        ),
      );
    consentKeys.add(key);
    if (consent.granted && !consent.capturedAt)
      issues.push(
        admissionError(
          "consents",
          "capture-time",
          `Granted ${consent.kind} consent needs a capture time.`,
        ),
      );
    if (consent.withdrawnAt && consent.granted)
      issues.push(
        admissionError(
          "consents",
          "withdrawn-granted",
          `Withdrawn ${consent.kind} consent cannot remain granted.`,
        ),
      );
  }
  return issues;
}

const allowedPipelineMoves: Record<PipelineStage, PipelineStage[]> = {
  enquiry: ["screening", "withdrawn"],
  screening: ["assessment", "waitlisted", "declined", "withdrawn"],
  assessment: ["offered", "waitlisted", "declined", "withdrawn"],
  offered: ["enrolled", "withdrawn"],
  enrolled: [],
  waitlisted: ["assessment", "withdrawn"],
  declined: [],
  withdrawn: [],
};

export function admissionReadinessIssues(
  candidate: AdmissionCandidate,
  target: PipelineStage,
  now = new Date(),
): AdmissionIssue[] {
  const issues = validateCandidate(candidate);
  if (!allowedPipelineMoves[candidate.stage].includes(target))
    issues.push(
      admissionError(
        "stage",
        "transition",
        `${candidate.stage} cannot move directly to ${target}.`,
      ),
    );
  if (target === "assessment" && !candidate.supportSummary.trim())
    issues.push(
      admissionError(
        "supportSummary",
        "required",
        "A support summary is required before assessment.",
      ),
    );
  if (target === "offered") {
    const incomplete = candidate.tasks.filter(
      (task) => task.required && !task.completedAt,
    );
    for (const task of incomplete)
      issues.push(
        admissionError(
          "tasks",
          "incomplete",
          `Required task "${task.title}" is incomplete.`,
        ),
      );
    const unverified = candidate.documents.filter(
      (document) => document.category === "assessment" && !document.verifiedAt,
    );
    if (unverified.length)
      issues.push(
        admissionError(
          "documents",
          "assessment-unverified",
          "Assessment evidence must be verified before an offer.",
        ),
      );
  }
  if (target === "enrolled") {
    const missing = candidate.consents.filter(
      (consent) =>
        consent.required &&
        (!consent.granted ||
          Boolean(consent.withdrawnAt) ||
          !consent.capturedAt),
    );
    for (const consent of missing)
      issues.push(
        admissionError(
          "consents",
          "required",
          `${consent.kind} consent is required before enrollment.`,
        ),
      );
    if (!candidate.documents.some((item) => item.category === "identity"))
      issues.push(
        admissionError(
          "documents",
          "identity",
          "Identity evidence is required before enrollment.",
        ),
      );
  }
  for (const document of candidate.documents) {
    if (document.expiresAt && Date.parse(document.expiresAt) <= now.getTime())
      issues.push(
        admissionWarning(
          "documents",
          "expired",
          `${document.name} has expired.`,
        ),
      );
  }
  return issues;
}

export function moveCandidate(
  candidate: AdmissionCandidate,
  target: PipelineStage,
  actorId: string,
  reason: string,
  at = new Date(),
): AdmissionResult<AdmissionCandidate> {
  const issues = admissionReadinessIssues(candidate, target, at);
  if (
    ["waitlisted", "declined", "withdrawn"].includes(target) &&
    reason.trim().length < 10
  )
    issues.push(
      admissionError(
        "reason",
        "required",
        "A meaningful reason is required for this outcome.",
      ),
    );
  if (issues.some((issue) => issue.severity === "error"))
    return admissionResult(candidate, issues);
  const timestamp = at.toISOString();
  const changed: AdmissionCandidate = {
    ...candidate,
    stage: target,
    updatedAt: timestamp,
    notes: reason.trim()
      ? [
          ...candidate.notes,
          {
            id: `${candidate.id}:stage-note:${timestamp}`,
            authorId: actorId,
            body: reason.trim(),
            createdAt: timestamp,
            private: true,
          },
        ]
      : candidate.notes,
  };
  return admissionResult(changed, issues, [
    event(
      candidate.id,
      "stage-changed",
      actorId,
      timestamp,
      `Moved admission from ${candidate.stage} to ${target}.`,
      candidate.stage,
      target,
    ),
  ]);
}

export function addCandidateNote(
  candidate: AdmissionCandidate,
  actorId: string,
  body: string,
  privateNote: boolean,
  at = new Date(),
): AdmissionResult<AdmissionCandidate> {
  const issues: AdmissionIssue[] = [];
  const normalized = body.trim();
  if (normalized.length < 3)
    issues.push(
      admissionError("note", "too-short", "A note must contain useful detail."),
    );
  if (normalized.length > 4000)
    issues.push(
      admissionError(
        "note",
        "too-long",
        "A note cannot exceed 4,000 characters.",
      ),
    );
  if (/\b(password|passcode|credit card)\b/i.test(normalized))
    issues.push(
      admissionWarning(
        "note",
        "sensitive",
        "Do not place credentials or payment details in notes.",
      ),
    );
  if (issues.some((issue) => issue.severity === "error"))
    return admissionResult(candidate, issues);
  const timestamp = at.toISOString();
  const note: PipelineNote = {
    id: `${candidate.id}:note:${timestamp}`,
    authorId: actorId,
    body: normalized,
    createdAt: timestamp,
    private: privateNote,
  };
  const changed = {
    ...candidate,
    notes: [...candidate.notes, note],
    updatedAt: timestamp,
  };
  return admissionResult(changed, issues, [
    event(
      candidate.id,
      "note-added",
      actorId,
      timestamp,
      privateNote ? "Added a private pipeline note." : "Added a shared note.",
    ),
  ]);
}

export function completeAdmissionTask(
  candidate: AdmissionCandidate,
  taskId: string,
  actorId: string,
  at = new Date(),
): AdmissionResult<AdmissionCandidate> {
  const issues: AdmissionIssue[] = [];
  const task = candidate.tasks.find((item) => item.id === taskId);
  if (!task)
    issues.push(
      admissionError(
        "task",
        "not-found",
        `Admission task ${taskId} does not exist.`,
      ),
    );
  if (task?.completedAt)
    issues.push(
      admissionWarning(
        "task",
        "already-complete",
        "The admission task was already completed.",
      ),
    );
  if (!task || task.completedAt) return admissionResult(candidate, issues);
  const timestamp = at.toISOString();
  const changed = {
    ...candidate,
    tasks: candidate.tasks.map((item) =>
      item.id === taskId
        ? {
            ...item,
            completedAt: timestamp,
          }
        : item,
    ),
    updatedAt: timestamp,
  };
  return admissionResult(changed, issues, [
    event(
      candidate.id,
      "task-completed",
      actorId,
      timestamp,
      `Completed admission task "${task.title}".`,
    ),
  ]);
}

export function captureConsent(
  candidate: AdmissionCandidate,
  consentId: string,
  guardianId: string,
  granted: boolean,
  actorId: string,
  at = new Date(),
): AdmissionResult<AdmissionCandidate> {
  const issues: AdmissionIssue[] = [];
  const consent = candidate.consents.find((item) => item.id === consentId);
  if (!consent)
    issues.push(
      admissionError(
        "consent",
        "not-found",
        `Consent ${consentId} does not exist.`,
      ),
    );
  if (consent && consent.guardianId !== guardianId)
    issues.push(
      admissionError(
        "guardianId",
        "scope",
        "The guardian cannot update this consent.",
      ),
    );
  if (!consent || issues.some((issue) => issue.severity === "error"))
    return admissionResult(candidate, issues);
  const timestamp = at.toISOString();
  const changed = {
    ...candidate,
    consents: candidate.consents.map((item) =>
      item.id === consentId
        ? {
            ...item,
            granted,
            capturedAt: granted ? timestamp : item.capturedAt,
            withdrawnAt: granted ? undefined : timestamp,
          }
        : item,
    ),
    updatedAt: timestamp,
  };
  return admissionResult(changed, issues, [
    event(
      candidate.id,
      "consent-updated",
      actorId,
      timestamp,
      `${consent.kind} consent was ${granted ? "granted" : "withdrawn"}.`,
      consent.granted,
      granted,
    ),
  ]);
}

export function verifyAdmissionDocument(
  candidate: AdmissionCandidate,
  documentId: string,
  verifierId: string,
  at = new Date(),
): AdmissionResult<AdmissionCandidate> {
  const issues: AdmissionIssue[] = [];
  const document = candidate.documents.find((item) => item.id === documentId);
  if (!document)
    issues.push(
      admissionError(
        "document",
        "not-found",
        `Document ${documentId} does not exist.`,
      ),
    );
  if (document?.expiresAt && Date.parse(document.expiresAt) <= at.getTime())
    issues.push(
      admissionError(
        "document",
        "expired",
        "An expired document cannot be verified.",
      ),
    );
  if (!document || issues.some((issue) => issue.severity === "error"))
    return admissionResult(candidate, issues);
  const timestamp = at.toISOString();
  const changed = {
    ...candidate,
    documents: candidate.documents.map((item) =>
      item.id === documentId
        ? {
            ...item,
            verifiedAt: timestamp,
            verifiedBy: verifierId,
          }
        : item,
    ),
    updatedAt: timestamp,
  };
  return admissionResult(changed, issues, [
    event(
      candidate.id,
      "document-verified",
      verifierId,
      timestamp,
      `Verified ${document.name}.`,
    ),
  ]);
}

export interface EnrollmentPlacement {
  id: string;
  candidateId: string;
  studentId: string;
  packageId: string;
  tutorId?: string;
  cohortId?: string;
  startsAt: string;
  status: "pending" | "active" | "paused" | "ended";
  createdAt: string;
}

export function createEnrollment(
  candidate: AdmissionCandidate,
  studentId: string,
  packageId: string,
  startsAt: string,
  actorId: string,
  at = new Date(),
): AdmissionResult<EnrollmentPlacement> {
  const issues: AdmissionIssue[] = [];
  if (candidate.stage !== "enrolled")
    issues.push(
      admissionError(
        "stage",
        "not-enrolled",
        "The candidate must be enrolled before placement.",
      ),
    );
  if (!studentId.trim())
    issues.push(
      admissionError("studentId", "required", "A student record is required."),
    );
  if (!packageId.trim())
    issues.push(
      admissionError("packageId", "required", "A package is required."),
    );
  if (!Number.isFinite(Date.parse(startsAt)))
    issues.push(
      admissionError(
        "startsAt",
        "date",
        "A valid enrollment start date is required.",
      ),
    );
  const createdAt = at.toISOString();
  const placement: EnrollmentPlacement = {
    id: `${candidate.id}:enrollment`,
    candidateId: candidate.id,
    studentId,
    packageId,
    startsAt,
    status: "pending",
    createdAt,
  };
  return admissionResult(placement, issues, [
    event(
      candidate.id,
      "stage-changed",
      actorId,
      createdAt,
      "Created the enrollment placement.",
    ),
  ]);
}

export interface LearningGoal {
  id: string;
  studentId: string;
  title: string;
  description: string;
  domain: string;
  baseline: number;
  target: number;
  unit: string;
  status: "draft" | "active" | "achieved" | "paused" | "retired";
  startsAt: string;
  dueAt: string;
  ownerId: string;
  evidence: GoalEvidence[];
  milestones: GoalMilestone[];
}

export interface GoalEvidence {
  id: string;
  measuredAt: string;
  value: number;
  source: string;
  note: string;
  recordedBy: string;
}

export interface GoalMilestone {
  id: string;
  title: string;
  targetValue: number;
  dueAt: string;
  achievedAt?: string;
}

export interface Accommodation {
  id: string;
  studentId: string;
  title: string;
  instruction: string;
  setting: "all" | "in-person" | "online" | "assessment" | "homework";
  source: string;
  startsAt: string;
  reviewAt: string;
  endsAt?: string;
  active: boolean;
  acknowledgedTutorIds: string[];
}

export interface Intervention {
  id: string;
  studentId: string;
  title: string;
  rationale: string;
  strategy: string;
  frequency: string;
  ownerId: string;
  startsAt: string;
  reviewAt: string;
  status: "planned" | "active" | "review" | "completed" | "stopped";
  sessions: InterventionSession[];
  outcome?: string;
}

export interface InterventionSession {
  id: string;
  occurredAt: string;
  minutes: number;
  deliveredBy: string;
  note: string;
  response: "not-observed" | "limited" | "expected" | "strong";
}

export interface LearningPlan {
  id: string;
  studentId: string;
  version: number;
  status: "draft" | "active" | "superseded" | "completed";
  ownerId: string;
  createdAt: string;
  approvedAt?: string;
  approvedBy?: string;
  reviewAt: string;
  studentVoice: string;
  strengths: string[];
  needs: string[];
  goalIds: string[];
  accommodationIds: string[];
  interventionIds: string[];
  guardianComment?: string;
}

export interface LearningIssue {
  path: string;
  message: string;
  severity: "error" | "warning";
}

const learningError = (path: string, message: string): LearningIssue => ({
  path,
  message,
  severity: "error",
});

const learningWarning = (path: string, message: string): LearningIssue => ({
  path,
  message,
  severity: "warning",
});

export function validateLearningGoal(
  goal: LearningGoal,
  now = new Date(),
): LearningIssue[] {
  const issues: LearningIssue[] = [];
  if (!goal.title.trim())
    issues.push(learningError("title", "A goal title is required."));
  if (!goal.description.trim())
    issues.push(
      learningError("description", "Describe the observable learning outcome."),
    );
  if (!goal.unit.trim())
    issues.push(learningError("unit", "A measurement unit is required."));
  if (!Number.isFinite(goal.baseline))
    issues.push(learningError("baseline", "Baseline must be numeric."));
  if (!Number.isFinite(goal.target))
    issues.push(learningError("target", "Target must be numeric."));
  if (goal.baseline === goal.target)
    issues.push(
      learningWarning("target", "Target should differ from baseline."),
    );
  if (Date.parse(goal.dueAt) <= Date.parse(goal.startsAt))
    issues.push(
      learningError("dueAt", "Goal due date must follow its start date."),
    );
  if (goal.status === "active" && Date.parse(goal.dueAt) < now.getTime())
    issues.push(
      learningWarning("dueAt", "This active goal is overdue for review."),
    );
  if (goal.status === "achieved" && !goal.evidence.length)
    issues.push(
      learningError("evidence", "An achieved goal requires evidence."),
    );
  for (let index = 1; index < goal.evidence.length; index++) {
    if (
      Date.parse(goal.evidence[index].measuredAt) <
      Date.parse(goal.evidence[index - 1].measuredAt)
    )
      issues.push(
        learningWarning(
          "evidence",
          "Goal evidence is not in chronological order.",
        ),
      );
  }
  return issues;
}

export function goalProgress(goal: LearningGoal) {
  const direction = goal.target - goal.baseline;
  const latest = [...goal.evidence]
    .sort((a, b) => a.measuredAt.localeCompare(b.measuredAt))
    .at(-1);
  const current = latest?.value ?? goal.baseline;
  const raw =
    direction === 0 ? 0 : ((current - goal.baseline) / direction) * 100;
  const percent = Math.max(0, Math.min(100, Math.round(raw)));
  return {
    baseline: goal.baseline,
    target: goal.target,
    current,
    percent,
    remaining: goal.target - current,
    latest,
  };
}

export function recordGoalEvidence(
  goal: LearningGoal,
  evidence: GoalEvidence,
): {
  goal: LearningGoal;
  issues: LearningIssue[];
  achieved: boolean;
} {
  const issues: LearningIssue[] = [];
  if (!Number.isFinite(evidence.value))
    issues.push(learningError("value", "Evidence value must be numeric."));
  if (!evidence.source.trim())
    issues.push(learningError("source", "Evidence source is required."));
  if (!Number.isFinite(Date.parse(evidence.measuredAt)))
    issues.push(learningError("measuredAt", "Evidence date is invalid."));
  if (goal.evidence.some((item) => item.id === evidence.id))
    issues.push(learningError("id", "Evidence identifier is already in use."));
  if (issues.some((issue) => issue.severity === "error"))
    return {
      goal,
      issues,
      achieved: false,
    };
  const withEvidence: LearningGoal = {
    ...goal,
    evidence: [...goal.evidence, evidence].sort((a, b) =>
      a.measuredAt.localeCompare(b.measuredAt),
    ),
  };
  const progress = goalProgress(withEvidence);
  const increasing = goal.target >= goal.baseline;
  const achieved = increasing
    ? progress.current >= goal.target
    : progress.current <= goal.target;
  return {
    goal: achieved
      ? {
          ...withEvidence,
          status: "achieved",
        }
      : withEvidence,
    issues,
    achieved,
  };
}

export function validateAccommodation(
  accommodation: Accommodation,
  assignedTutorIds: string[],
  now = new Date(),
): LearningIssue[] {
  const issues: LearningIssue[] = [];
  if (!accommodation.title.trim())
    issues.push(learningError("title", "Accommodation title is required."));
  if (accommodation.instruction.trim().length < 10)
    issues.push(
      learningError(
        "instruction",
        "Provide a practical accommodation instruction.",
      ),
    );
  if (!accommodation.source.trim())
    issues.push(learningError("source", "Authorization source is required."));
  if (Date.parse(accommodation.reviewAt) <= Date.parse(accommodation.startsAt))
    issues.push(
      learningError("reviewAt", "Review date must follow start date."),
    );
  if (
    accommodation.endsAt &&
    Date.parse(accommodation.endsAt) < now.getTime() &&
    accommodation.active
  )
    issues.push(
      learningError("endsAt", "An ended accommodation cannot remain active."),
    );
  const missing = assignedTutorIds.filter(
    (id) => !accommodation.acknowledgedTutorIds.includes(id),
  );
  if (accommodation.active && missing.length)
    issues.push(
      learningWarning(
        "acknowledgedTutorIds",
        `${missing.length} assigned tutor(s) have not acknowledged this accommodation.`,
      ),
    );
  return issues;
}

export function acknowledgeAccommodation(
  accommodation: Accommodation,
  tutorId: string,
  assignedTutorIds: string[],
): {
  accommodation: Accommodation;
  issues: LearningIssue[];
} {
  const issues: LearningIssue[] = [];
  if (!assignedTutorIds.includes(tutorId))
    issues.push(
      learningError(
        "tutorId",
        "Only an assigned tutor may acknowledge this accommodation.",
      ),
    );
  if (accommodation.acknowledgedTutorIds.includes(tutorId))
    issues.push(
      learningWarning(
        "tutorId",
        "This tutor has already acknowledged the accommodation.",
      ),
    );
  if (issues.some((issue) => issue.severity === "error"))
    return {
      accommodation,
      issues,
    };
  return {
    accommodation: {
      ...accommodation,
      acknowledgedTutorIds: Array.from(
        new Set([...accommodation.acknowledgedTutorIds, tutorId]),
      ),
    },
    issues,
  };
}

export function validateIntervention(
  intervention: Intervention,
  now = new Date(),
): LearningIssue[] {
  const issues: LearningIssue[] = [];
  if (!intervention.title.trim())
    issues.push(learningError("title", "Intervention title is required."));
  if (intervention.rationale.trim().length < 15)
    issues.push(
      learningError(
        "rationale",
        "Explain why the intervention is appropriate.",
      ),
    );
  if (intervention.strategy.trim().length < 15)
    issues.push(
      learningError("strategy", "Describe the intervention strategy."),
    );
  if (!intervention.frequency.trim())
    issues.push(
      learningError("frequency", "Intervention frequency is required."),
    );
  if (!intervention.ownerId)
    issues.push(learningError("ownerId", "Intervention owner is required."));
  if (Date.parse(intervention.reviewAt) <= Date.parse(intervention.startsAt))
    issues.push(
      learningError("reviewAt", "Review date must follow start date."),
    );
  if (
    intervention.status === "active" &&
    Date.parse(intervention.reviewAt) < now.getTime()
  )
    issues.push(
      learningWarning("reviewAt", "Active intervention is overdue for review."),
    );
  if (intervention.status === "completed" && !intervention.outcome?.trim())
    issues.push(
      learningError("outcome", "Completed interventions require an outcome."),
    );
  for (const session of intervention.sessions) {
    if (session.minutes <= 0 || session.minutes > 240)
      issues.push(
        learningError(
          "sessions",
          `Session ${session.id} has an invalid duration.`,
        ),
      );
    if (!session.deliveredBy)
      issues.push(
        learningError("sessions", `Session ${session.id} has no tutor.`),
      );
  }
  return issues;
}

export function interventionSummary(intervention: Intervention) {
  const deliveredMinutes = intervention.sessions.reduce(
    (sum, session) => sum + session.minutes,
    0,
  );
  const responseWeights: Record<InterventionSession["response"], number> = {
    "not-observed": 0,
    limited: 1,
    expected: 2,
    strong: 3,
  };
  const observed = intervention.sessions.filter(
    (session) => session.response !== "not-observed",
  );
  const responseScore = observed.length
    ? observed.reduce(
        (sum, session) => sum + responseWeights[session.response],
        0,
      ) / observed.length
    : 0;
  return {
    deliveredSessions: intervention.sessions.length,
    deliveredMinutes,
    responseScore,
    responseLabel:
      responseScore >= 2.5
        ? "strong"
        : responseScore >= 1.5
          ? "expected"
          : responseScore > 0
            ? "limited"
            : "not-observed",
  };
}

export function validateLearningPlan(
  plan: LearningPlan,
  goals: LearningGoal[],
  accommodations: Accommodation[],
  interventions: Intervention[],
  assignedTutorIds: string[],
  now = new Date(),
): LearningIssue[] {
  const issues: LearningIssue[] = [];
  if (!plan.studentVoice.trim())
    issues.push(
      learningWarning("studentVoice", "Capture the student's perspective."),
    );
  if (!plan.strengths.length)
    issues.push(
      learningError("strengths", "Record at least one student strength."),
    );
  if (!plan.needs.length)
    issues.push(learningError("needs", "Record at least one learning need."));
  if (!plan.goalIds.length)
    issues.push(
      learningError(
        "goalIds",
        "An active learning plan needs at least one goal.",
      ),
    );
  if (Date.parse(plan.reviewAt) <= Date.parse(plan.createdAt))
    issues.push(learningError("reviewAt", "Plan review must follow creation."));
  if (plan.status === "active" && Date.parse(plan.reviewAt) < now.getTime())
    issues.push(
      learningWarning(
        "reviewAt",
        "Active learning plan is overdue for review.",
      ),
    );
  for (const goalId of plan.goalIds) {
    const goal = goals.find((item) => item.id === goalId);
    if (!goal)
      issues.push(learningError("goalIds", `Goal ${goalId} does not exist.`));
    else if (goal.studentId !== plan.studentId)
      issues.push(
        learningError("goalIds", `Goal ${goalId} belongs to another student.`),
      );
    else issues.push(...validateLearningGoal(goal, now));
  }
  for (const accommodationId of plan.accommodationIds) {
    const accommodation = accommodations.find(
      (item) => item.id === accommodationId,
    );
    if (!accommodation)
      issues.push(
        learningError(
          "accommodationIds",
          `Accommodation ${accommodationId} does not exist.`,
        ),
      );
    else if (accommodation.studentId !== plan.studentId)
      issues.push(
        learningError(
          "accommodationIds",
          `Accommodation ${accommodationId} belongs to another student.`,
        ),
      );
    else
      issues.push(
        ...validateAccommodation(accommodation, assignedTutorIds, now),
      );
  }
  for (const interventionId of plan.interventionIds) {
    const intervention = interventions.find(
      (item) => item.id === interventionId,
    );
    if (!intervention)
      issues.push(
        learningError(
          "interventionIds",
          `Intervention ${interventionId} does not exist.`,
        ),
      );
    else if (intervention.studentId !== plan.studentId)
      issues.push(
        learningError(
          "interventionIds",
          `Intervention ${interventionId} belongs to another student.`,
        ),
      );
    else issues.push(...validateIntervention(intervention, now));
  }
  return issues;
}

export function activateLearningPlan(
  plan: LearningPlan,
  goals: LearningGoal[],
  accommodations: Accommodation[],
  interventions: Intervention[],
  assignedTutorIds: string[],
  approverId: string,
  at = new Date(),
) {
  const issues = validateLearningPlan(
    plan,
    goals,
    accommodations,
    interventions,
    assignedTutorIds,
    at,
  );
  if (plan.status !== "draft")
    issues.push(learningError("status", "Only a draft plan can be activated."));
  if (!approverId)
    issues.push(learningError("approvedBy", "An approver is required."));
  if (issues.some((issue) => issue.severity === "error"))
    return {
      plan,
      issues,
      activated: false,
    };
  return {
    plan: {
      ...plan,
      status: "active" as const,
      approvedAt: at.toISOString(),
      approvedBy: approverId,
    },
    issues,
    activated: true,
  };
}

export function supersedeLearningPlan(
  current: LearningPlan,
  next: LearningPlan,
  at = new Date(),
) {
  const issues: LearningIssue[] = [];
  if (current.status !== "active")
    issues.push(
      learningError("current.status", "Only an active plan can be superseded."),
    );
  if (next.status !== "draft")
    issues.push(
      learningError("next.status", "Replacement plan must be a draft."),
    );
  if (current.studentId !== next.studentId)
    issues.push(
      learningError(
        "studentId",
        "Replacement plan must belong to the same student.",
      ),
    );
  if (next.version !== current.version + 1)
    issues.push(
      learningError("version", "Replacement plan version must be sequential."),
    );
  if (Date.parse(next.createdAt) < Date.parse(current.createdAt))
    issues.push(
      learningError(
        "createdAt",
        "Replacement plan cannot predate the current plan.",
      ),
    );
  if (issues.length)
    return {
      current,
      next,
      issues,
      superseded: false,
    };
  return {
    current: {
      ...current,
      status: "superseded" as const,
      reviewAt: at.toISOString(),
    },
    next,
    issues,
    superseded: true,
  };
}

export function learningPlanSnapshot(
  plan: LearningPlan,
  goals: LearningGoal[],
  accommodations: Accommodation[],
  interventions: Intervention[],
) {
  const linkedGoals = goals.filter((goal) => plan.goalIds.includes(goal.id));
  const linkedAccommodations = accommodations.filter((item) =>
    plan.accommodationIds.includes(item.id),
  );
  const linkedInterventions = interventions.filter((item) =>
    plan.interventionIds.includes(item.id),
  );
  const goalSummaries = linkedGoals.map((goal) => ({
    id: goal.id,
    title: goal.title,
    status: goal.status,
    progress: goalProgress(goal),
  }));
  const achieved = goalSummaries.filter(
    (goal) => goal.status === "achieved",
  ).length;
  return {
    planId: plan.id,
    studentId: plan.studentId,
    version: plan.version,
    status: plan.status,
    reviewAt: plan.reviewAt,
    goals: goalSummaries,
    goalCompletionPercent: linkedGoals.length
      ? Math.round((achieved / linkedGoals.length) * 100)
      : 0,
    accommodations: linkedAccommodations.map((item) => ({
      id: item.id,
      title: item.title,
      setting: item.setting,
      active: item.active,
    })),
    interventions: linkedInterventions.map((item) => ({
      id: item.id,
      title: item.title,
      status: item.status,
      summary: interventionSummary(item),
    })),
  };
}
