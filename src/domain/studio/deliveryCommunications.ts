export interface LessonObjective {
  id: string;
  statement: string;
  successCriteria: string[];
  goalId?: string;
}

export interface LessonActivity {
  id: string;
  title: string;
  minutes: number;
  method:
    | "instruction"
    | "guided-practice"
    | "independent-practice"
    | "discussion"
    | "assessment"
    | "reflection";
  instructions: string;
  materialIds: string[];
  accommodationIds: string[];
}

export interface LessonMaterial {
  id: string;
  title: string;
  kind: "document" | "link" | "video" | "worksheet" | "manipulative" | "book";
  location: string;
  accessibleFormat: boolean;
  license: string;
  restricted: boolean;
}

export interface LessonPlan {
  id: string;
  lessonId: string;
  tutorId: string;
  durationMinutes: number;
  status: "draft" | "ready" | "delivered" | "reflected";
  objectives: LessonObjective[];
  activities: LessonActivity[];
  materials: LessonMaterial[];
  priorKnowledge: string;
  differentiation: string;
  assessmentApproach: string;
  homeworkId?: string;
  reflection?: LessonReflection;
  updatedAt: string;
}

export interface LessonReflection {
  recordedAt: string;
  recordedBy: string;
  objectiveOutcomes: Record<
    string,
    "not-met" | "partly-met" | "met" | "exceeded"
  >;
  whatWorked: string;
  changeNextTime: string;
  followUp: string;
}

export interface HomeworkAssignment {
  id: string;
  lessonId: string;
  studentIds: string[];
  title: string;
  instructions: string;
  assignedAt: string;
  dueAt: string;
  estimatedMinutes: number;
  materialIds: string[];
  status: "draft" | "assigned" | "closed" | "cancelled";
  submissions: HomeworkSubmission[];
}

export interface HomeworkSubmission {
  id: string;
  studentId: string;
  submittedAt: string;
  content: string;
  attachmentIds: string[];
  status: "submitted" | "returned" | "resubmitted" | "marked";
  feedback?: HomeworkFeedback;
}

export interface HomeworkFeedback {
  id: string;
  authorId: string;
  createdAt: string;
  strengths: string;
  nextSteps: string;
  score?: number;
  maximumScore?: number;
  privateNote?: string;
}

export interface DeliveryIssue {
  path: string;
  code: string;
  message: string;
  severity: "error" | "warning";
}

const deliveryError = (
  path: string,
  code: string,
  message: string,
): DeliveryIssue => ({
  path,
  code,
  message,
  severity: "error",
});

const deliveryWarning = (
  path: string,
  code: string,
  message: string,
): DeliveryIssue => ({
  path,
  code,
  message,
  severity: "warning",
});

export function validateLessonPlan(
  plan: LessonPlan,
  requiredAccommodationIds: string[] = [],
): DeliveryIssue[] {
  const issues: DeliveryIssue[] = [];
  if (!plan.lessonId)
    issues.push(
      deliveryError(
        "lessonId",
        "required",
        "Lesson plan must be linked to a lesson.",
      ),
    );
  if (!plan.tutorId)
    issues.push(
      deliveryError("tutorId", "required", "Lesson plan requires a tutor."),
    );
  if (plan.durationMinutes < 15 || plan.durationMinutes > 480)
    issues.push(
      deliveryError(
        "durationMinutes",
        "range",
        "Lesson duration must be between 15 and 480 minutes.",
      ),
    );
  if (!plan.objectives.length)
    issues.push(
      deliveryError(
        "objectives",
        "required",
        "Record at least one measurable objective.",
      ),
    );
  for (const objective of plan.objectives) {
    if (objective.statement.trim().length < 10)
      issues.push(
        deliveryError(
          "objectives",
          "statement",
          `Objective ${objective.id} needs an observable statement.`,
        ),
      );
    if (!objective.successCriteria.length)
      issues.push(
        deliveryError(
          "objectives",
          "criteria",
          `Objective ${objective.id} needs success criteria.`,
        ),
      );
  }
  if (!plan.activities.length)
    issues.push(
      deliveryError(
        "activities",
        "required",
        "Lesson plan requires at least one activity.",
      ),
    );
  const plannedMinutes = plan.activities.reduce(
    (sum, activity) => sum + activity.minutes,
    0,
  );
  if (plannedMinutes > plan.durationMinutes)
    issues.push(
      deliveryError(
        "activities",
        "duration",
        `Activities exceed lesson duration by ${plannedMinutes - plan.durationMinutes} minutes.`,
      ),
    );
  if (plannedMinutes < plan.durationMinutes * 0.6)
    issues.push(
      deliveryWarning(
        "activities",
        "under-planned",
        "Less than 60% of the lesson has planned activities.",
      ),
    );
  for (const activity of plan.activities) {
    if (activity.minutes <= 0)
      issues.push(
        deliveryError(
          "activities",
          "minutes",
          `Activity ${activity.id} must have a positive duration.`,
        ),
      );
    if (!activity.instructions.trim())
      issues.push(
        deliveryError(
          "activities",
          "instructions",
          `Activity ${activity.id} needs instructions.`,
        ),
      );
    for (const materialId of activity.materialIds)
      if (!plan.materials.some((material) => material.id === materialId))
        issues.push(
          deliveryError(
            "activities",
            "material",
            `Activity ${activity.id} references missing material ${materialId}.`,
          ),
        );
  }
  for (const accommodationId of requiredAccommodationIds)
    if (
      !plan.activities.some((activity) =>
        activity.accommodationIds.includes(accommodationId),
      )
    )
      issues.push(
        deliveryError(
          "activities",
          "accommodation",
          `Required accommodation ${accommodationId} is not planned.`,
        ),
      );
  if (!plan.assessmentApproach.trim())
    issues.push(
      deliveryError(
        "assessmentApproach",
        "required",
        "Describe how learning will be checked.",
      ),
    );
  if (!plan.differentiation.trim())
    issues.push(
      deliveryWarning(
        "differentiation",
        "missing",
        "Consider how the lesson will adapt to student response.",
      ),
    );
  for (const material of plan.materials) {
    if (!material.title.trim())
      issues.push(
        deliveryError(
          "materials",
          "title",
          `Material ${material.id} has no title.`,
        ),
      );
    if (!material.location.trim())
      issues.push(
        deliveryError(
          "materials",
          "location",
          `Material ${material.id} has no location.`,
        ),
      );
    if (!material.license.trim())
      issues.push(
        deliveryWarning(
          "materials",
          "license",
          `Material ${material.id} has no recorded license.`,
        ),
      );
  }
  return issues;
}

export function markLessonPlanReady(
  plan: LessonPlan,
  requiredAccommodationIds: string[],
  at = new Date(),
) {
  const issues = validateLessonPlan(plan, requiredAccommodationIds);
  if (plan.status !== "draft")
    issues.push(
      deliveryError(
        "status",
        "not-draft",
        "Only a draft lesson plan can be marked ready.",
      ),
    );
  if (issues.some((issue) => issue.severity === "error"))
    return {
      plan,
      issues,
      ready: false,
    };
  return {
    plan: {
      ...plan,
      status: "ready" as const,
      updatedAt: at.toISOString(),
    },
    issues,
    ready: true,
  };
}

export function reflectOnLesson(
  plan: LessonPlan,
  reflection: LessonReflection,
) {
  const issues: DeliveryIssue[] = [];
  if (plan.status !== "delivered")
    issues.push(
      deliveryError(
        "status",
        "not-delivered",
        "Reflection is available after delivery.",
      ),
    );
  for (const objective of plan.objectives)
    if (!reflection.objectiveOutcomes[objective.id])
      issues.push(
        deliveryError(
          "objectiveOutcomes",
          "missing",
          `Record an outcome for objective ${objective.id}.`,
        ),
      );
  if (reflection.whatWorked.trim().length < 10)
    issues.push(
      deliveryError(
        "whatWorked",
        "required",
        "Record specific successful practice.",
      ),
    );
  if (reflection.changeNextTime.trim().length < 10)
    issues.push(
      deliveryError(
        "changeNextTime",
        "required",
        "Record a practical next adjustment.",
      ),
    );
  if (issues.length)
    return {
      plan,
      issues,
      reflected: false,
    };
  return {
    plan: {
      ...plan,
      status: "reflected" as const,
      reflection,
      updatedAt: reflection.recordedAt,
    },
    issues,
    reflected: true,
  };
}

export function validateHomework(
  homework: HomeworkAssignment,
  availableMaterialIds: string[],
): DeliveryIssue[] {
  const issues: DeliveryIssue[] = [];
  if (!homework.title.trim())
    issues.push(
      deliveryError("title", "required", "Homework title is required."),
    );
  if (homework.instructions.trim().length < 10)
    issues.push(
      deliveryError(
        "instructions",
        "required",
        "Homework needs clear instructions.",
      ),
    );
  if (!homework.studentIds.length)
    issues.push(
      deliveryError(
        "studentIds",
        "required",
        "Assign homework to at least one student.",
      ),
    );
  if (Date.parse(homework.dueAt) <= Date.parse(homework.assignedAt))
    issues.push(
      deliveryError(
        "dueAt",
        "order",
        "Homework due date must follow assignment.",
      ),
    );
  if (homework.estimatedMinutes < 5 || homework.estimatedMinutes > 240)
    issues.push(
      deliveryError(
        "estimatedMinutes",
        "range",
        "Estimated homework time must be between 5 and 240 minutes.",
      ),
    );
  for (const materialId of homework.materialIds)
    if (!availableMaterialIds.includes(materialId))
      issues.push(
        deliveryError(
          "materialIds",
          "missing",
          `Homework material ${materialId} is unavailable.`,
        ),
      );
  const students = new Set<string>();
  for (const submission of homework.submissions) {
    if (!homework.studentIds.includes(submission.studentId))
      issues.push(
        deliveryError(
          "submissions",
          "student",
          `Submission ${submission.id} belongs to an unassigned student.`,
        ),
      );
    if (students.has(submission.studentId))
      issues.push(
        deliveryWarning(
          "submissions",
          "multiple",
          `Student ${submission.studentId} has multiple submissions.`,
        ),
      );
    students.add(submission.studentId);
  }
  return issues;
}

export function addHomeworkFeedback(
  homework: HomeworkAssignment,
  submissionId: string,
  feedback: HomeworkFeedback,
) {
  const issues: DeliveryIssue[] = [];
  const submission = homework.submissions.find(
    (item) => item.id === submissionId,
  );
  if (!submission)
    issues.push(
      deliveryError(
        "submissionId",
        "not-found",
        "Homework submission does not exist.",
      ),
    );
  if (feedback.strengths.trim().length < 5)
    issues.push(
      deliveryError(
        "strengths",
        "required",
        "Feedback should identify a specific strength.",
      ),
    );
  if (feedback.nextSteps.trim().length < 5)
    issues.push(
      deliveryError(
        "nextSteps",
        "required",
        "Feedback should provide a practical next step.",
      ),
    );
  if (feedback.score !== undefined && feedback.maximumScore === undefined)
    issues.push(
      deliveryError(
        "maximumScore",
        "required",
        "A maximum score is required when a score is provided.",
      ),
    );
  if (
    feedback.score !== undefined &&
    feedback.maximumScore !== undefined &&
    (feedback.score < 0 ||
      feedback.maximumScore <= 0 ||
      feedback.score > feedback.maximumScore)
  )
    issues.push(
      deliveryError(
        "score",
        "range",
        "Feedback score must be within the maximum.",
      ),
    );
  if (!submission || issues.length)
    return {
      homework,
      issues,
      marked: false,
    };
  return {
    homework: {
      ...homework,
      submissions: homework.submissions.map((item) =>
        item.id === submissionId
          ? {
              ...item,
              status: "marked" as const,
              feedback,
            }
          : item,
      ),
    },
    issues,
    marked: true,
  };
}

export interface CommunicationPreference {
  principalId: string;
  email: boolean;
  sms: boolean;
  portal: boolean;
  digest: "immediate" | "daily" | "weekly" | "none";
  quietStartsAt?: string;
  quietEndsAt?: string;
  timezone: string;
  language: string;
  accessibilityFormat?: "plain-text" | "large-text";
  blockedSenderIds: string[];
}

export interface MessageTemplate {
  id: string;
  name: string;
  subject: string;
  body: string;
  channel: "email" | "sms" | "portal";
  requiredVariables: string[];
  audience: "guardian" | "student" | "tutor" | "staff";
  active: boolean;
}

export interface PortalMessage {
  id: string;
  threadId: string;
  senderId: string;
  recipientIds: string[];
  subject: string;
  body: string;
  channel: "email" | "sms" | "portal" | "internal";
  status: "draft" | "queued" | "sent" | "delivered" | "failed" | "read";
  createdAt: string;
  sentAt?: string;
  urgent: boolean;
  studentScopeIds: string[];
  templateId?: string;
}

export interface DeliveryTarget {
  recipientId: string;
  channel: "email" | "sms" | "portal";
  deliverAt: string;
  content: string;
  subject: string;
}

export function renderMessageTemplate(
  template: MessageTemplate,
  variables: Record<string, string>,
) {
  const missing = template.requiredVariables.filter(
    (key) => variables[key] === undefined,
  );
  const replace = (value: string) =>
    value.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, key: string) =>
      variables[key] === undefined ? `{{${key}}}` : variables[key],
    );
  return {
    subject: replace(template.subject),
    body: replace(template.body),
    missing,
    valid: missing.length === 0,
  };
}

function isQuietTime(preference: CommunicationPreference, at: Date) {
  if (!preference.quietStartsAt || !preference.quietEndsAt) return false;
  const minute = at.getUTCHours() * 60 + at.getUTCMinutes();
  const [startHour, startMinute] = preference.quietStartsAt
    .split(":")
    .map(Number);
  const [endHour, endMinute] = preference.quietEndsAt.split(":").map(Number);
  const start = startHour * 60 + startMinute;
  const end = endHour * 60 + endMinute;
  return start <= end
    ? minute >= start && minute < end
    : minute >= start || minute < end;
}

function afterQuietTime(preference: CommunicationPreference, at: Date) {
  if (!preference.quietEndsAt) return at;
  const [hour, minute] = preference.quietEndsAt.split(":").map(Number);
  const delivery = new Date(at);
  delivery.setUTCHours(hour, minute, 0, 0);
  if (delivery <= at) delivery.setUTCDate(delivery.getUTCDate() + 1);
  return delivery;
}

export function planMessageDelivery(
  message: PortalMessage,
  preferences: CommunicationPreference[],
  allowedRecipientIds: string[],
  at = new Date(),
) {
  const issues: DeliveryIssue[] = [];
  if (!message.recipientIds.length)
    issues.push(
      deliveryError(
        "recipientIds",
        "required",
        "Message requires at least one recipient.",
      ),
    );
  if (!message.subject.trim() && message.channel !== "sms")
    issues.push(
      deliveryError("subject", "required", "Message subject is required."),
    );
  if (!message.body.trim())
    issues.push(deliveryError("body", "required", "Message body is required."));
  for (const recipientId of message.recipientIds)
    if (!allowedRecipientIds.includes(recipientId))
      issues.push(
        deliveryError(
          "recipientIds",
          "scope",
          `Recipient ${recipientId} is outside the sender scope.`,
        ),
      );
  if (message.body.length > 480 && message.channel === "sms")
    issues.push(
      deliveryWarning(
        "body",
        "sms-length",
        "Long SMS content may be split into several messages.",
      ),
    );
  if (
    /\b(immediate danger|abuse disclosure|safeguarding concern)\b/i.test(
      message.body,
    )
  )
    issues.push(
      deliveryError(
        "body",
        "safeguarding",
        "Move safeguarding content to the restricted case workflow.",
      ),
    );
  if (issues.some((issue) => issue.severity === "error"))
    return {
      targets: [] as DeliveryTarget[],
      issues,
    };
  const targets: DeliveryTarget[] = [];
  for (const recipientId of message.recipientIds) {
    const preference = preferences.find(
      (item) => item.principalId === recipientId,
    );
    if (!preference) {
      issues.push(
        deliveryWarning(
          "preferences",
          "missing",
          `Recipient ${recipientId} has no communication preferences; portal was used.`,
        ),
      );
      targets.push({
        recipientId,
        channel: "portal",
        deliverAt: at.toISOString(),
        content: message.body,
        subject: message.subject,
      });
      continue;
    }
    if (preference.blockedSenderIds.includes(message.senderId)) {
      issues.push(
        deliveryWarning(
          "recipientIds",
          "blocked",
          `Recipient ${recipientId} has blocked this sender.`,
        ),
      );
      continue;
    }
    const preferredChannel =
      message.channel === "internal" ? "portal" : message.channel;
    const channelEnabled =
      preferredChannel === "email"
        ? preference.email
        : preferredChannel === "sms"
          ? preference.sms
          : preference.portal;
    const channel = channelEnabled
      ? preferredChannel
      : preference.portal
        ? "portal"
        : preference.email
          ? "email"
          : preference.sms
            ? "sms"
            : undefined;
    if (!channel) {
      issues.push(
        deliveryWarning(
          "preferences",
          "no-channel",
          `Recipient ${recipientId} has disabled every channel.`,
        ),
      );
      continue;
    }
    const quiet = isQuietTime(preference, at);
    const deliverAt =
      quiet && !message.urgent ? afterQuietTime(preference, at) : at;
    targets.push({
      recipientId,
      channel,
      deliverAt: deliverAt.toISOString(),
      content: message.body,
      subject: message.subject,
    });
  }
  return {
    targets,
    issues,
  };
}

export interface GuardianPortalGrant {
  id: string;
  guardianId: string;
  studentIds: string[];
  permissions: (
    | "attendance"
    | "billing"
    | "learning"
    | "messages"
    | "schedule"
    | "documents"
  )[];
  status: "invited" | "active" | "suspended" | "revoked";
  invitedAt: string;
  expiresAt?: string;
  verifiedAt?: string;
  lastUsedAt?: string;
}

export function portalAccessDecision(
  grant: GuardianPortalGrant,
  guardianId: string,
  studentId: string,
  permission: GuardianPortalGrant["permissions"][number],
  at = new Date(),
) {
  const reasons: string[] = [];
  if (grant.guardianId !== guardianId)
    reasons.push("Grant belongs to another guardian.");
  if (grant.status !== "active")
    reasons.push(`Portal grant is ${grant.status}.`);
  if (!grant.verifiedAt) reasons.push("Guardian identity is not verified.");
  if (!grant.studentIds.includes(studentId))
    reasons.push("Student is outside guardian scope.");
  if (!grant.permissions.includes(permission))
    reasons.push(`Portal grant does not include ${permission}.`);
  if (grant.expiresAt && Date.parse(grant.expiresAt) <= at.getTime())
    reasons.push("Portal grant has expired.");
  return {
    allowed: reasons.length === 0,
    reasons,
  };
}

export interface SafeguardingConcern {
  id: string;
  studentId: string;
  reportedBy: string;
  reportedAt: string;
  source: "student" | "guardian" | "tutor" | "staff" | "other";
  factualAccount: string;
  immediateDanger: boolean;
  location?: string;
  witnesses: string[];
  status: "open" | "triaged" | "monitoring" | "referred" | "closed";
  leadId: string;
  riskLevel: "low" | "medium" | "high" | "critical";
  actions: SafeguardingAction[];
  accessLog: CaseAccess[];
  reviewAt: string;
  closureReason?: string;
}

export interface SafeguardingAction {
  id: string;
  type:
    | "contacted-lead"
    | "emergency-services"
    | "guardian-contact"
    | "external-referral"
    | "safety-plan"
    | "follow-up"
    | "note";
  summary: string;
  ownerId: string;
  dueAt?: string;
  completedAt?: string;
}

export interface CaseAccess {
  actorId: string;
  role: string;
  purpose: string;
  accessedAt: string;
}

export interface IncidentRecord {
  id: string;
  occurredAt: string;
  reportedAt: string;
  location: string;
  category:
    | "injury"
    | "behavior"
    | "property"
    | "technology"
    | "complaint"
    | "near-miss";
  severity: "minor" | "moderate" | "major" | "critical";
  peopleIds: string[];
  factualAccount: string;
  immediateActions: string[];
  guardianNotifiedAt?: string;
  ownerId: string;
  status: "open" | "investigating" | "resolved" | "closed";
  reviews: CaseReview[];
}

export interface CaseReview {
  id: string;
  reviewerId: string;
  reviewedAt: string;
  findings: string;
  recommendations: string[];
  followUpAt?: string;
}

export function validateSafeguardingConcern(
  concern: SafeguardingConcern,
  now = new Date(),
): DeliveryIssue[] {
  const issues: DeliveryIssue[] = [];
  if (!concern.studentId)
    issues.push(
      deliveryError("studentId", "required", "Concern requires a student."),
    );
  if (!concern.reportedBy)
    issues.push(
      deliveryError("reportedBy", "required", "Concern requires a reporter."),
    );
  if (concern.factualAccount.trim().length < 20)
    issues.push(
      deliveryError(
        "factualAccount",
        "required",
        "Record a sufficiently detailed factual account.",
      ),
    );
  if (!concern.leadId)
    issues.push(
      deliveryError(
        "leadId",
        "required",
        "Assign a designated safeguarding lead.",
      ),
    );
  if (concern.immediateDanger) {
    const escalated = concern.actions.some((action) =>
      ["contacted-lead", "emergency-services", "external-referral"].includes(
        action.type,
      ),
    );
    if (!escalated)
      issues.push(
        deliveryError(
          "actions",
          "immediate-danger",
          "Immediate danger requires documented escalation.",
        ),
      );
  }
  if (
    concern.riskLevel === "critical" &&
    concern.status === "open" &&
    Date.parse(concern.reviewAt) > now.getTime() + 3600000
  )
    issues.push(
      deliveryWarning(
        "reviewAt",
        "critical-review",
        "Critical concerns should be reviewed within one hour.",
      ),
    );
  if (
    concern.status === "closed" &&
    (!concern.closureReason || concern.closureReason.trim().length < 20)
  )
    issues.push(
      deliveryError(
        "closureReason",
        "required",
        "Closed concerns need a detailed rationale.",
      ),
    );
  return issues;
}

export function accessSafeguardingConcern(
  concern: SafeguardingConcern,
  actorId: string,
  role: string,
  allowedRoles: string[],
  purpose: string,
  at = new Date(),
) {
  const issues: DeliveryIssue[] = [];
  if (!allowedRoles.includes(role))
    issues.push(
      deliveryError("role", "denied", "Role cannot access safeguarding cases."),
    );
  if (purpose.trim().length < 10)
    issues.push(
      deliveryError(
        "purpose",
        "required",
        "A specific access purpose is required.",
      ),
    );
  if (issues.length)
    return {
      concern,
      issues,
      allowed: false,
    };
  return {
    concern: {
      ...concern,
      accessLog: [
        ...concern.accessLog,
        {
          actorId,
          role,
          purpose: purpose.trim(),
          accessedAt: at.toISOString(),
        },
      ],
    },
    issues,
    allowed: true,
  };
}

export function closeSafeguardingConcern(
  concern: SafeguardingConcern,
  actorId: string,
  reason: string,
  at = new Date(),
) {
  const issues = validateSafeguardingConcern(concern, at);
  if (!["monitoring", "referred"].includes(concern.status))
    issues.push(
      deliveryError(
        "status",
        "transition",
        "Concern must be monitored or referred before closure.",
      ),
    );
  const incomplete = concern.actions.filter(
    (action) => action.type !== "note" && !action.completedAt,
  );
  if (incomplete.length)
    issues.push(
      deliveryError(
        "actions",
        "incomplete",
        `${incomplete.length} safeguarding action(s) remain incomplete.`,
      ),
    );
  if (reason.trim().length < 20)
    issues.push(
      deliveryError(
        "closureReason",
        "required",
        "Closure requires a detailed rationale.",
      ),
    );
  if (issues.some((issue) => issue.severity === "error"))
    return {
      concern,
      issues,
      closed: false,
    };
  return {
    concern: {
      ...concern,
      status: "closed" as const,
      closureReason: reason.trim(),
      actions: [
        ...concern.actions,
        {
          id: `${concern.id}:closure:${at.toISOString()}`,
          type: "note" as const,
          summary: `Closed by ${actorId}: ${reason.trim()}`,
          ownerId: actorId,
          completedAt: at.toISOString(),
        },
      ],
    },
    issues,
    closed: true,
  };
}

export function validateIncident(incident: IncidentRecord): DeliveryIssue[] {
  const issues: DeliveryIssue[] = [];
  if (Date.parse(incident.reportedAt) < Date.parse(incident.occurredAt))
    issues.push(
      deliveryError(
        "reportedAt",
        "order",
        "Incident cannot be reported before it occurred.",
      ),
    );
  if (!incident.location.trim())
    issues.push(
      deliveryError("location", "required", "Incident location is required."),
    );
  if (incident.factualAccount.trim().length < 20)
    issues.push(
      deliveryError(
        "factualAccount",
        "required",
        "Record a detailed factual account.",
      ),
    );
  if (!incident.immediateActions.length)
    issues.push(
      deliveryError(
        "immediateActions",
        "required",
        "Record the immediate action taken.",
      ),
    );
  if (
    ["major", "critical"].includes(incident.severity) &&
    !incident.guardianNotifiedAt
  )
    issues.push(
      deliveryWarning(
        "guardianNotifiedAt",
        "notification",
        "Record whether and when the guardian was notified.",
      ),
    );
  if (!incident.ownerId)
    issues.push(
      deliveryError("ownerId", "required", "Incident needs an owner."),
    );
  if (incident.status === "closed" && !incident.reviews.length)
    issues.push(
      deliveryError(
        "reviews",
        "required",
        "Closed incidents require a case review.",
      ),
    );
  return issues;
}

export interface ReportColumn {
  key: string;
  label: string;
  type: "text" | "number" | "date" | "boolean";
  restricted: boolean;
  aggregate?: "sum" | "average" | "minimum" | "maximum" | "count";
}

export interface ReportFilter {
  key: string;
  operator:
    | "equals"
    | "not-equals"
    | "contains"
    | "greater-than"
    | "less-than"
    | "on-or-after"
    | "on-or-before"
    | "is-empty";
  value?: string | number | boolean;
}

export interface ReportDefinition {
  id: string;
  name: string;
  source: string;
  columns: ReportColumn[];
  filters: ReportFilter[];
  scopeIds: string[];
  ownerId: string;
  exportFormat: "csv" | "json";
  maximumRows: number;
}

function compareFilter(actual: unknown, filter: ReportFilter) {
  const expected = filter.value;
  if (filter.operator === "is-empty")
    return actual === undefined || actual === null || actual === "";
  if (filter.operator === "equals") return actual === expected;
  if (filter.operator === "not-equals") return actual !== expected;
  if (filter.operator === "contains")
    return String(actual ?? "")
      .toLowerCase()
      .includes(String(expected ?? "").toLowerCase());
  if (filter.operator === "greater-than")
    return Number(actual) > Number(expected);
  if (filter.operator === "less-than") return Number(actual) < Number(expected);
  if (filter.operator === "on-or-after")
    return Date.parse(String(actual)) >= Date.parse(String(expected));
  return Date.parse(String(actual)) <= Date.parse(String(expected));
}

export function runReport(
  definition: ReportDefinition,
  rows: Record<string, unknown>[],
  allowedColumns: string[],
  rowScope: (row: Record<string, unknown>) => boolean,
) {
  const issues: DeliveryIssue[] = [];
  if (!definition.name.trim())
    issues.push(deliveryError("name", "required", "Report name is required."));
  if (!definition.columns.length)
    issues.push(
      deliveryError(
        "columns",
        "required",
        "Select at least one report column.",
      ),
    );
  for (const column of definition.columns) {
    if (!allowedColumns.includes(column.key))
      issues.push(
        deliveryError(
          "columns",
          "permission",
          `Column ${column.key} is not permitted.`,
        ),
      );
    if (column.restricted && definition.exportFormat === "csv")
      issues.push(
        deliveryError(
          "columns",
          "restricted-export",
          `Restricted column ${column.key} cannot be exported.`,
        ),
      );
  }
  if (definition.maximumRows < 1 || definition.maximumRows > 10000)
    issues.push(
      deliveryError(
        "maximumRows",
        "range",
        "Maximum rows must be between one and 10,000.",
      ),
    );
  if (issues.some((issue) => issue.severity === "error"))
    return {
      rows: [],
      totalMatched: 0,
      truncated: false,
      issues,
    };
  const matched = rows
    .filter(rowScope)
    .filter((row) =>
      definition.filters.every((filter) =>
        compareFilter(row[filter.key], filter),
      ),
    );
  const selected = matched
    .slice(0, definition.maximumRows)
    .map((row) =>
      Object.fromEntries(
        definition.columns.map((column) => [column.key, row[column.key]]),
      ),
    );
  return {
    rows: selected,
    totalMatched: matched.length,
    truncated: matched.length > selected.length,
    issues,
  };
}

function csvEscape(value: unknown) {
  const text = String(value ?? "");
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function exportReport(
  definition: ReportDefinition,
  rows: Record<string, unknown>[],
) {
  if (definition.exportFormat === "json") return JSON.stringify(rows, null, 2);
  const headings = definition.columns.map((column) => column.label);
  const keys = definition.columns.map((column) => column.key);
  return [
    headings.map(csvEscape).join(","),
    ...rows.map((row) => keys.map((key) => csvEscape(row[key])).join(",")),
  ].join("\r\n");
}

export interface ImportColumn {
  source: string;
  target: string;
  required: boolean;
  transform: "text" | "trim" | "lowercase" | "number" | "boolean" | "date";
}

export interface ImportDefinition {
  id: string;
  entity: string;
  columns: ImportColumn[];
  duplicateKey: string;
  mode: "reject-all" | "accept-valid";
}

export interface ImportRowResult {
  index: number;
  value: Record<string, unknown>;
  errors: string[];
}

function transformImportValue(
  value: unknown,
  transform: ImportColumn["transform"],
) {
  if (transform === "text") return String(value ?? "");
  if (transform === "trim") return String(value ?? "").trim();
  if (transform === "lowercase")
    return String(value ?? "")
      .trim()
      .toLowerCase();
  if (transform === "number") {
    const number = Number(value);
    if (!Number.isFinite(number)) throw new Error("must be numeric");
    return number;
  }
  if (transform === "boolean") {
    const normalized = String(value).trim().toLowerCase();
    if (["true", "yes", "1"].includes(normalized)) return true;
    if (["false", "no", "0"].includes(normalized)) return false;
    throw new Error("must be true or false");
  }
  const date = new Date(String(value));
  if (!Number.isFinite(date.getTime())) throw new Error("must be a valid date");
  return date.toISOString();
}

export function previewImport(
  definition: ImportDefinition,
  rows: Record<string, unknown>[],
  existingKeys: string[],
) {
  const seen = new Set(existingKeys);
  const results: ImportRowResult[] = rows.map((row, index) => {
    const value: Record<string, unknown> = {};
    const errors: string[] = [];
    for (const column of definition.columns) {
      const source = row[column.source];
      if (
        column.required &&
        (source === undefined ||
          source === null ||
          String(source).trim() === "")
      ) {
        errors.push(`${column.source} is required`);
        continue;
      }
      if (source === undefined || source === null) continue;
      try {
        value[column.target] = transformImportValue(source, column.transform);
      } catch (reason) {
        errors.push(
          `${column.source} ${reason instanceof Error ? reason.message : String(reason)}`,
        );
      }
    }
    const duplicate = String(value[definition.duplicateKey] ?? "");
    if (duplicate) {
      if (seen.has(duplicate))
        errors.push(`${definition.duplicateKey} duplicates ${duplicate}`);
      seen.add(duplicate);
    }
    return {
      index,
      value,
      errors,
    };
  });
  const valid = results.filter((result) => !result.errors.length);
  const invalid = results.filter((result) => result.errors.length);
  return {
    results,
    valid,
    invalid,
    importable: definition.mode === "reject-all" && invalid.length ? [] : valid,
    canCommit:
      valid.length > 0 &&
      (definition.mode === "accept-valid" || invalid.length === 0),
  };
}

export interface HelpArticle {
  id: string;
  title: string;
  summary: string;
  body: string;
  keywords: string[];
  roles: string[];
  route?: string;
  keyboardInstructions: string;
  updatedAt: string;
  status: "draft" | "published" | "retired";
}

export interface OnboardingStep {
  id: string;
  role: string;
  title: string;
  description: string;
  required: boolean;
  safetyCritical: boolean;
  route?: string;
  completedAt?: string;
  dismissedAt?: string;
}

export function searchHelp(
  articles: HelpArticle[],
  query: string,
  role: string,
) {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return articles
    .filter(
      (article) =>
        article.status === "published" && article.roles.includes(role),
    )
    .map((article) => {
      const haystack = [
        article.title,
        article.summary,
        article.body,
        ...article.keywords,
      ]
        .join(" ")
        .toLowerCase();
      const score = words.reduce(
        (sum, word) =>
          sum +
          (article.title.toLowerCase().includes(word)
            ? 5
            : haystack.includes(word)
              ? 1
              : 0),
        0,
      );
      return {
        article,
        score,
      };
    })
    .filter((result) => !words.length || result.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.article.updatedAt.localeCompare(a.article.updatedAt),
    );
}

export function onboardingProgress(steps: OnboardingStep[], role: string) {
  const applicable = steps.filter((step) => step.role === role);
  const completed = applicable.filter((step) => step.completedAt);
  const required = applicable.filter((step) => step.required);
  const requiredCompleted = required.filter((step) => step.completedAt);
  const blocked = applicable.filter(
    (step) => step.safetyCritical && !step.completedAt && step.dismissedAt,
  );
  return {
    applicable,
    completed,
    required,
    blocked,
    percent: applicable.length
      ? Math.round((completed.length / applicable.length) * 100)
      : 100,
    complete:
      requiredCompleted.length === required.length && blocked.length === 0,
  };
}

export function completeOnboardingStep(
  steps: OnboardingStep[],
  stepId: string,
  role: string,
  at = new Date(),
) {
  const issues: DeliveryIssue[] = [];
  const step = steps.find((item) => item.id === stepId);
  if (!step)
    issues.push(
      deliveryError("stepId", "not-found", "Onboarding step does not exist."),
    );
  if (step && step.role !== role)
    issues.push(
      deliveryError(
        "role",
        "scope",
        "Onboarding step belongs to another role.",
      ),
    );
  if (!step || issues.length)
    return {
      steps,
      issues,
      completed: false,
    };
  return {
    steps: steps.map((item) =>
      item.id === stepId
        ? {
            ...item,
            completedAt: at.toISOString(),
            dismissedAt: undefined,
          }
        : item,
    ),
    issues,
    completed: true,
  };
}

export interface AccessibilityPreference {
  reducedMotion: boolean;
  highContrast: boolean;
  largeText: boolean;
  screenReaderMode: boolean;
  keyboardHints: boolean;
  dateFormat: "locale" | "day-first" | "month-first";
}

export function accessibilityAttributes(preference: AccessibilityPreference) {
  const classes = [
    preference.reducedMotion && "reduce-motion",
    preference.highContrast && "high-contrast",
    preference.largeText && "large-text",
    preference.screenReaderMode && "screen-reader-mode",
    preference.keyboardHints && "show-keyboard-hints",
  ].filter(Boolean) as string[];
  return {
    className: classes.join(" "),
    dataAttributes: {
      "data-motion": preference.reducedMotion ? "reduced" : "full",
      "data-contrast": preference.highContrast ? "high" : "standard",
      "data-text-size": preference.largeText ? "large" : "standard",
    },
  };
}
