import type {
  AcademicIntervention,
  AdmissionOpportunity,
  AssessmentRecord,
  CommandCenterData,
  CommunicationPreference,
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
  ValidationIssue,
  ValidationResult,
} from "./types";

type Validator<T> = (value: T, path?: string) => ValidationIssue[];

const issue = (
  path: string,
  code: string,
  message: string,
  severity: ValidationIssue["severity"] = "error",
): ValidationIssue => ({ path, code, message, severity });

const present = (value: string | undefined) => Boolean(value?.trim());
const validDate = (value: string | undefined) =>
  Boolean(value && Number.isFinite(Date.parse(value)));

function required(
  value: string | undefined,
  path: string,
  label: string,
  issues: ValidationIssue[],
) {
  if (!present(value))
    issues.push(issue(path, "required", `${label} is required.`));
}

function date(
  value: string | undefined,
  path: string,
  label: string,
  issues: ValidationIssue[],
) {
  if (!validDate(value))
    issues.push(issue(path, "invalid-date", `${label} must be a valid date.`));
}

function ids(records: { id: string }[], path: string) {
  const issues: ValidationIssue[] = [];
  const seen = new Set<string>();
  records.forEach((record, index) => {
    if (!present(record.id))
      issues.push(issue(`${path}.${index}.id`, "required", "ID is required."));
    else if (seen.has(record.id))
      issues.push(
        issue(`${path}.${index}.id`, "duplicate", "ID must be unique."),
      );
    seen.add(record.id);
  });
  return issues;
}

function audit(
  value: { createdAt: string; updatedAt: string; revision: number },
  path: string,
) {
  const issues: ValidationIssue[] = [];
  date(value.createdAt, `${path}.createdAt`, "Created time", issues);
  date(value.updatedAt, `${path}.updatedAt`, "Updated time", issues);
  if (!Number.isInteger(value.revision) || value.revision < 1)
    issues.push(
      issue(
        `${path}.revision`,
        "range",
        "Revision must be a positive integer.",
      ),
    );
  return issues;
}

export const validateAdmission: Validator<AdmissionOpportunity> = (
  value,
  path = "admission",
) => {
  const issues: ValidationIssue[] = [];
  required(value.id, `${path}.id`, "Admission ID", issues);
  required(value.studentName, `${path}.studentName`, "Student name", issues);
  required(value.guardianName, `${path}.guardianName`, "Guardian name", issues);
  required(value.yearLevel, `${path}.yearLevel`, "Year level", issues);
  required(value.ownerId, `${path}.ownerId`, "Owner", issues);
  if (!value.subjects.length)
    issues.push(
      issue(`${path}.subjects`, "required", "Add at least one subject."),
    );
  if (value.probability < 0 || value.probability > 100)
    issues.push(
      issue(`${path}.probability`, "range", "Probability must be 0 to 100."),
    );
  if (value.expectedMonthlyValueCents < 0)
    issues.push(
      issue(
        `${path}.expectedMonthlyValueCents`,
        "range",
        "Expected value cannot be negative.",
      ),
    );
  value.channels.forEach((channel, index) => {
    required(
      channel.value,
      `${path}.channels.${index}.value`,
      "Contact value",
      issues,
    );
    if (channel.preferred && !channel.consentGranted)
      issues.push(
        issue(
          `${path}.channels.${index}.consentGranted`,
          "consent",
          "Preferred channels require consent.",
        ),
      );
  });
  if (
    value.stage === "enrolled" &&
    value.requirements.some(
      (item) => item.required && !["verified", "waived"].includes(item.status),
    )
  )
    issues.push(
      issue(
        `${path}.requirements`,
        "incomplete",
        "Required evidence must be verified before enrolment.",
      ),
    );
  issues.push(...ids(value.requirements, `${path}.requirements`));
  issues.push(...audit(value.audit, `${path}.audit`));
  return issues;
};

const validateAssessment: Validator<AssessmentRecord> = (
  value,
  path = "assessment",
) => {
  const issues: ValidationIssue[] = [];
  required(value.id, `${path}.id`, "Assessment ID", issues);
  required(value.studentId, `${path}.studentId`, "Student", issues);
  required(value.title, `${path}.title`, "Title", issues);
  required(value.subject, `${path}.subject`, "Subject", issues);
  required(value.tutorId, `${path}.tutorId`, "Tutor", issues);
  date(value.scheduledAt, `${path}.scheduledAt`, "Scheduled time", issues);
  if (value.durationMinutes < 5 || value.durationMinutes > 480)
    issues.push(
      issue(
        `${path}.durationMinutes`,
        "range",
        "Duration must be 5 to 480 minutes.",
      ),
    );
  if (!value.domains.length)
    issues.push(
      issue(`${path}.domains`, "required", "Add an assessment domain."),
    );
  value.domains.forEach((domain, index) => {
    required(domain.name, `${path}.domains.${index}.name`, "Domain", issues);
    if (domain.maximumScore <= 0)
      issues.push(
        issue(
          `${path}.domains.${index}.maximumScore`,
          "range",
          "Maximum score must be positive.",
        ),
      );
    if (
      domain.score !== undefined &&
      (domain.score < 0 || domain.score > domain.maximumScore)
    )
      issues.push(
        issue(
          `${path}.domains.${index}.score`,
          "range",
          "Score must fit the domain range.",
        ),
      );
  });
  issues.push(...ids(value.domains, `${path}.domains`));
  issues.push(...audit(value.audit, `${path}.audit`));
  return issues;
};

const validatePlan: Validator<LearningPlan> = (
  value,
  path = "learningPlan",
) => {
  const issues: ValidationIssue[] = [];
  required(value.id, `${path}.id`, "Learning plan ID", issues);
  required(value.studentId, `${path}.studentId`, "Student", issues);
  required(value.ownerId, `${path}.ownerId`, "Owner", issues);
  date(value.startDate, `${path}.startDate`, "Start date", issues);
  date(value.reviewDate, `${path}.reviewDate`, "Review date", issues);
  if (Date.parse(value.reviewDate) < Date.parse(value.startDate))
    issues.push(
      issue(
        `${path}.reviewDate`,
        "chronology",
        "Review must follow the start.",
      ),
    );
  if (!value.objectives.length)
    issues.push(issue(`${path}.objectives`, "required", "Add an objective."));
  if (value.status === "active" && !value.guardianConsentAt)
    issues.push(
      issue(
        `${path}.guardianConsentAt`,
        "consent",
        "Active plans require consent.",
      ),
    );
  issues.push(...ids(value.objectives, `${path}.objectives`));
  issues.push(...audit(value.audit, `${path}.audit`));
  return issues;
};

const validateThread: Validator<PortalThread> = (
  value,
  path = "portalThread",
) => {
  const issues: ValidationIssue[] = [];
  required(value.id, `${path}.id`, "Thread ID", issues);
  required(value.subject, `${path}.subject`, "Subject", issues);
  if (
    !value.guardianIds.length &&
    !value.tutorIds.length &&
    !value.managerIds.length
  )
    issues.push(issue(`${path}.recipients`, "required", "Add a recipient."));
  if (value.category === "safeguarding" && !value.sensitive)
    issues.push(
      issue(
        `${path}.sensitive`,
        "classification",
        "Safeguarding is sensitive.",
      ),
    );
  value.messages.forEach((message, index) => {
    required(message.body, `${path}.messages.${index}.body`, "Message", issues);
    date(
      message.sentAt,
      `${path}.messages.${index}.sentAt`,
      "Sent time",
      issues,
    );
  });
  issues.push(...ids(value.messages, `${path}.messages`));
  issues.push(...audit(value.audit, `${path}.audit`));
  return issues;
};

const validatePreference: Validator<CommunicationPreference> = (
  value,
  path = "communicationPreference",
) => {
  const issues: ValidationIssue[] = [];
  required(value.personId, `${path}.personId`, "Person", issues);
  required(value.locale, `${path}.locale`, "Locale", issues);
  required(value.timezone, `${path}.timezone`, "Timezone", issues);
  date(value.updatedAt, `${path}.updatedAt`, "Updated time", issues);
  if (Boolean(value.quietHoursStart) !== Boolean(value.quietHoursEnd))
    issues.push(
      issue(
        `${path}.quietHours`,
        "window",
        "Quiet hours need a start and end.",
      ),
    );
  return issues;
};

const validateResource: Validator<ResourceDefinition> = (
  value,
  path = "resource",
) => {
  const issues: ValidationIssue[] = [];
  required(value.id, `${path}.id`, "Resource ID", issues);
  required(value.name, `${path}.name`, "Resource name", issues);
  required(value.siteId, `${path}.siteId`, "Site", issues);
  if (!Number.isInteger(value.capacity) || value.capacity < 1)
    issues.push(
      issue(`${path}.capacity`, "range", "Capacity must be positive."),
    );
  value.openingPeriods.forEach((period, index) => {
    if (period.weekday < 0 || period.weekday > 6)
      issues.push(
        issue(
          `${path}.openingPeriods.${index}.weekday`,
          "range",
          "Invalid weekday.",
        ),
      );
    if (period.opensAt >= period.closesAt)
      issues.push(
        issue(
          `${path}.openingPeriods.${index}`,
          "chronology",
          "Invalid hours.",
        ),
      );
  });
  issues.push(...audit(value.audit, `${path}.audit`));
  return issues;
};

const validateBooking: Validator<ResourceBooking> = (
  value,
  path = "resourceBooking",
) => {
  const issues: ValidationIssue[] = [];
  required(value.id, `${path}.id`, "Booking ID", issues);
  required(value.resourceId, `${path}.resourceId`, "Resource", issues);
  required(value.title, `${path}.title`, "Title", issues);
  date(value.startsAt, `${path}.startsAt`, "Start", issues);
  date(value.endsAt, `${path}.endsAt`, "End", issues);
  if (Date.parse(value.startsAt) >= Date.parse(value.endsAt))
    issues.push(
      issue(`${path}.endsAt`, "chronology", "End must follow start."),
    );
  if (value.attendeeCount < 1)
    issues.push(issue(`${path}.attendeeCount`, "range", "Add an attendee."));
  issues.push(...audit(value.audit, `${path}.audit`));
  return issues;
};

const validateTutor: Validator<TutorProfile> = (value, path = "tutor") => {
  const issues: ValidationIssue[] = [];
  required(value.id, `${path}.id`, "Tutor ID", issues);
  required(value.displayName, `${path}.displayName`, "Tutor name", issues);
  if (!value.skills.length)
    issues.push(issue(`${path}.skills`, "required", "Add a verified skill."));
  if (value.reliabilityScore < 0 || value.reliabilityScore > 100)
    issues.push(
      issue(
        `${path}.reliabilityScore`,
        "range",
        "Reliability must be 0 to 100.",
      ),
    );
  return issues;
};

const validateCoverage: Validator<CoverageRequest> = (
  value,
  path = "coverageRequest",
) => {
  const issues: ValidationIssue[] = [];
  required(value.id, `${path}.id`, "Coverage ID", issues);
  required(value.sessionId, `${path}.sessionId`, "Session", issues);
  required(
    value.absentTutorId,
    `${path}.absentTutorId`,
    "Absent tutor",
    issues,
  );
  if (Date.parse(value.startsAt) >= Date.parse(value.endsAt))
    issues.push(
      issue(`${path}.endsAt`, "chronology", "End must follow start."),
    );
  if (value.status === "covered" && !value.assignedTutorId)
    issues.push(
      issue(
        `${path}.assignedTutorId`,
        "required",
        "Covered work needs a tutor.",
      ),
    );
  issues.push(...audit(value.audit, `${path}.audit`));
  return issues;
};

const validatePackage: Validator<StudentPackage> = (
  value,
  path = "package",
) => {
  const issues: ValidationIssue[] = [];
  required(value.id, `${path}.id`, "Package ID", issues);
  required(value.studentId, `${path}.studentId`, "Student", issues);
  required(value.guardianId, `${path}.guardianId`, "Guardian", issues);
  if (!value.entitlements.length)
    issues.push(
      issue(`${path}.entitlements`, "required", "Add an entitlement."),
    );
  value.entitlements.forEach((entry, index) => {
    if (entry.usedCredits + entry.reservedCredits > entry.totalCredits)
      issues.push(
        issue(
          `${path}.entitlements.${index}`,
          "balance",
          "Used and reserved credits exceed total credits.",
        ),
      );
  });
  issues.push(...audit(value.audit, `${path}.audit`));
  return issues;
};

const validateDiscount: Validator<DiscountApproval> = (
  value,
  path = "discountApproval",
) => {
  const issues: ValidationIssue[] = [];
  required(value.id, `${path}.id`, "Approval ID", issues);
  required(value.reason, `${path}.reason`, "Reason", issues);
  if (value.finalPriceCents < 0 || value.finalPriceCents > value.listPriceCents)
    issues.push(
      issue(`${path}.finalPriceCents`, "range", "Invalid final price."),
    );
  if (value.status === "approved" && !value.decidedBy)
    issues.push(
      issue(`${path}.decidedBy`, "required", "Decision maker required."),
    );
  issues.push(...audit(value.audit, `${path}.audit`));
  return issues;
};

const validateRenewal: Validator<RenewalOpportunity> = (
  value,
  path = "renewal",
) => {
  const issues: ValidationIssue[] = [];
  required(value.id, `${path}.id`, "Renewal ID", issues);
  required(value.packageId, `${path}.packageId`, "Package", issues);
  date(value.dueAt, `${path}.dueAt`, "Due date", issues);
  if (value.usagePercent < 0 || value.usagePercent > 100)
    issues.push(
      issue(`${path}.usagePercent`, "range", "Usage must be 0 to 100."),
    );
  issues.push(...audit(value.audit, `${path}.audit`));
  return issues;
};

const validateSafety: Validator<SafeguardingCase> = (
  value,
  path = "safeguardingCase",
) => {
  const issues: ValidationIssue[] = [];
  required(value.id, `${path}.id`, "Case ID", issues);
  required(value.reference, `${path}.reference`, "Reference", issues);
  required(
    value.factualAccount,
    `${path}.factualAccount`,
    "Factual account",
    issues,
  );
  required(value.designatedLeadId, `${path}.designatedLeadId`, "Lead", issues);
  if (value.immediateRisk && !present(value.emergencyActionTaken))
    issues.push(
      issue(`${path}.emergencyActionTaken`, "risk", "Record emergency action."),
    );
  issues.push(...audit(value.audit, `${path}.audit`));
  return issues;
};

const validatePayroll: Validator<PayrollException> = (
  value,
  path = "payrollException",
) => {
  const issues: ValidationIssue[] = [];
  required(value.id, `${path}.id`, "Exception ID", issues);
  required(value.payrollPeriodId, `${path}.payrollPeriodId`, "Period", issues);
  required(value.description, `${path}.description`, "Description", issues);
  if (
    ["resolved", "waived"].includes(value.status) &&
    !present(value.resolution)
  )
    issues.push(
      issue(`${path}.resolution`, "required", "Resolution required."),
    );
  issues.push(...audit(value.audit, `${path}.audit`));
  return issues;
};

const validateIntervention: Validator<AcademicIntervention> = (
  value,
  path = "intervention",
) => {
  const issues: ValidationIssue[] = [];
  required(value.id, `${path}.id`, "Intervention ID", issues);
  required(value.studentId, `${path}.studentId`, "Student", issues);
  required(value.title, `${path}.title`, "Title", issues);
  if (value.frequencyPerWeek < 1 || value.frequencyPerWeek > 14)
    issues.push(
      issue(`${path}.frequencyPerWeek`, "range", "Frequency is 1 to 14."),
    );
  if (!value.entryCriteria.length || !value.exitCriteria.length)
    issues.push(
      issue(path, "criteria", "Entry and exit criteria are required."),
    );
  issues.push(...ids(value.sessionRecords, `${path}.sessionRecords`));
  issues.push(...audit(value.audit, `${path}.audit`));
  return issues;
};

export function validateCommandCenterData(
  data: CommandCenterData,
): ValidationResult {
  const issues: ValidationIssue[] = [];
  if (data.schemaVersion !== 1)
    issues.push(
      issue("schemaVersion", "unsupported", "Schema must be version 1."),
    );
  date(data.updatedAt, "updatedAt", "Updated time", issues);
  const groups: [string, unknown[], Validator<unknown>][] = [
    ["admissions", data.admissions, validateAdmission as Validator<unknown>],
    ["assessments", data.assessments, validateAssessment as Validator<unknown>],
    ["learningPlans", data.learningPlans, validatePlan as Validator<unknown>],
    ["portalThreads", data.portalThreads, validateThread as Validator<unknown>],
    [
      "communicationPreferences",
      data.communicationPreferences,
      validatePreference as Validator<unknown>,
    ],
    ["resources", data.resources, validateResource as Validator<unknown>],
    [
      "resourceBookings",
      data.resourceBookings,
      validateBooking as Validator<unknown>,
    ],
    ["tutors", data.tutors, validateTutor as Validator<unknown>],
    [
      "coverageRequests",
      data.coverageRequests,
      validateCoverage as Validator<unknown>,
    ],
    ["packages", data.packages, validatePackage as Validator<unknown>],
    [
      "discountApprovals",
      data.discountApprovals,
      validateDiscount as Validator<unknown>,
    ],
    ["renewals", data.renewals, validateRenewal as Validator<unknown>],
    [
      "safeguardingCases",
      data.safeguardingCases,
      validateSafety as Validator<unknown>,
    ],
    [
      "payrollExceptions",
      data.payrollExceptions,
      validatePayroll as Validator<unknown>,
    ],
    [
      "interventions",
      data.interventions,
      validateIntervention as Validator<unknown>,
    ],
  ];
  groups.forEach(([name, records, validator]) => {
    issues.push(...ids(records as { id: string }[], name));
    records.forEach((record, index) =>
      issues.push(...validator(record, `${name}.${index}`)),
    );
  });
  const resourceIds = new Set(data.resources.map((value) => value.id));
  data.resourceBookings.forEach((value, index) => {
    if (!resourceIds.has(value.resourceId))
      issues.push(
        issue(
          `resourceBookings.${index}.resourceId`,
          "reference",
          "Resource does not exist.",
        ),
      );
  });
  const packageIds = new Set(data.packages.map((value) => value.id));
  data.renewals.forEach((value, index) => {
    if (!packageIds.has(value.packageId))
      issues.push(
        issue(
          `renewals.${index}.packageId`,
          "reference",
          "Package does not exist.",
        ),
      );
  });
  return {
    valid: !issues.some((value) => value.severity === "error"),
    issues,
  };
}
