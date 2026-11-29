import { mkdirSync, writeFileSync } from "node:fs";

const entities = [
  [
    "Enquiry",
    "Prospective-family enquiry before enrollment",
    [
      ["source", "enum", "website|referral|walk-in|school|advertisement"],
      [
        "status",
        "enum",
        "new|contacted|qualified|trial-booked|waitlisted|converted|closed",
      ],
      ["studentName", "string", "required"],
      ["guardianName", "string", "required"],
      ["email", "email", "required"],
      ["phone", "string", "required"],
      ["subjects", "strings", "required"],
      ["yearLevel", "string", "required"],
      ["preferredTimes", "strings", "optional"],
      ["assignedTo", "id", "optional"],
      ["nextActionAt", "date", "optional"],
      ["notes", "string", "optional"],
    ],
  ],
  [
    "AdmissionApplication",
    "Admission decision and enrollment workflow",
    [
      ["enquiryId", "id", "optional"],
      ["studentId", "id", "optional"],
      [
        "status",
        "enum",
        "draft|submitted|reviewing|accepted|declined|withdrawn",
      ],
      ["submittedAt", "date", "optional"],
      ["decisionAt", "date", "optional"],
      ["requestedSubjects", "strings", "required"],
      ["learningSummary", "string", "required"],
      ["medicalSummary", "string", "optional"],
      ["consentsComplete", "boolean", "required"],
      ["documentsComplete", "boolean", "required"],
      ["reviewerId", "id", "optional"],
      ["decisionNote", "string", "optional"],
    ],
  ],
  [
    "TrialLesson",
    "Trial lesson used during admissions",
    [
      ["enquiryId", "id", "required"],
      ["tutorId", "id", "required"],
      ["roomId", "id", "optional"],
      ["startsAt", "date", "required"],
      ["endsAt", "date", "required"],
      ["subject", "string", "required"],
      [
        "outcome",
        "enum",
        "scheduled|attended|no-show|recommended|not-recommended",
      ],
      ["recommendation", "string", "optional"],
      ["quotedRateCents", "money", "required"],
      ["followUpAt", "date", "optional"],
    ],
  ],
  [
    "IntakeChecklist",
    "Required onboarding and consent tasks",
    [
      ["studentId", "id", "required"],
      ["item", "string", "required"],
      ["category", "enum", "identity|contact|medical|consent|billing|learning"],
      ["required", "boolean", "required"],
      ["completed", "boolean", "required"],
      ["completedAt", "date", "optional"],
      ["completedBy", "id", "optional"],
      ["expiresAt", "date", "optional"],
      ["note", "string", "optional"],
    ],
  ],
  [
    "LearningGoal",
    "Measurable student learning objective",
    [
      ["studentId", "id", "required"],
      ["planId", "id", "required"],
      ["title", "string", "required"],
      ["description", "string", "required"],
      ["subject", "string", "required"],
      ["baseline", "number", "optional"],
      ["target", "number", "optional"],
      ["unit", "string", "optional"],
      ["dueAt", "date", "required"],
      ["status", "enum", "not-started|in-progress|achieved|paused|replaced"],
      ["progress", "number", "required"],
      ["reviewNote", "string", "optional"],
    ],
  ],
  [
    "LearningPlan",
    "Versioned individual learning plan",
    [
      ["studentId", "id", "required"],
      ["title", "string", "required"],
      ["version", "number", "required"],
      ["startsAt", "date", "required"],
      ["reviewAt", "date", "required"],
      ["status", "enum", "draft|active|superseded|completed"],
      ["strengths", "strings", "required"],
      ["needs", "strings", "required"],
      ["strategies", "strings", "required"],
      ["ownerTutorId", "id", "required"],
      ["guardianApprovedAt", "date", "optional"],
      ["studentVoice", "string", "optional"],
    ],
  ],
  [
    "Accommodation",
    "Approved learning accommodation",
    [
      ["studentId", "id", "required"],
      ["title", "string", "required"],
      ["description", "string", "required"],
      [
        "category",
        "enum",
        "timing|environment|presentation|response|assistive-technology|other",
      ],
      ["source", "enum", "family|school|clinician|center"],
      ["startsAt", "date", "required"],
      ["endsAt", "date", "optional"],
      ["reviewAt", "date", "required"],
      ["active", "boolean", "required"],
      ["confidential", "boolean", "required"],
      ["authorizedBy", "string", "required"],
    ],
  ],
  [
    "GuardianPortalAccess",
    "Guardian portal simulation access",
    [
      ["guardianId", "id", "required"],
      ["studentIds", "ids", "required"],
      ["status", "enum", "invited|active|suspended|revoked"],
      ["invitedAt", "date", "required"],
      ["lastViewedAt", "date", "optional"],
      ["canViewGrades", "boolean", "required"],
      ["canViewAttendance", "boolean", "required"],
      ["canManageBilling", "boolean", "required"],
      ["canMessageTutors", "boolean", "required"],
      ["digestFrequency", "enum", "none|daily|weekly|monthly"],
    ],
  ],
  [
    "PortalAnnouncement",
    "Targeted guardian portal notice",
    [
      ["title", "string", "required"],
      ["body", "string", "required"],
      ["audience", "enum", "all|guardians|students|tutors|cohort"],
      ["cohortId", "id", "optional"],
      ["publishedAt", "date", "required"],
      ["expiresAt", "date", "optional"],
      ["priority", "enum", "normal|important|urgent"],
      ["acknowledgementRequired", "boolean", "required"],
      ["authorId", "id", "required"],
    ],
  ],
  [
    "TutorProfile",
    "Extended tutor professional profile",
    [
      ["tutorId", "id", "required"],
      ["bio", "string", "required"],
      ["pronouns", "string", "optional"],
      ["languages", "strings", "required"],
      ["specialisms", "strings", "required"],
      ["teachingPhilosophy", "string", "required"],
      ["maxWeeklyMinutes", "number", "required"],
      ["minimumBreakMinutes", "number", "required"],
      ["onlineEnabled", "boolean", "required"],
      ["groupEnabled", "boolean", "required"],
      ["substitutionEnabled", "boolean", "required"],
      ["profileComplete", "boolean", "required"],
    ],
  ],
  [
    "TutorSkill",
    "Verified tutor skill and proficiency",
    [
      ["tutorId", "id", "required"],
      ["subject", "string", "required"],
      ["yearLevelFrom", "number", "required"],
      ["yearLevelTo", "number", "required"],
      ["proficiency", "enum", "developing|proficient|expert"],
      ["verified", "boolean", "required"],
      ["verifiedBy", "id", "optional"],
      ["verifiedAt", "date", "optional"],
      ["note", "string", "optional"],
    ],
  ],
  [
    "TutorCredential",
    "Compliance credential or check",
    [
      ["tutorId", "id", "required"],
      [
        "type",
        "enum",
        "identity|background-check|teaching-license|first-aid|insurance|training",
      ],
      ["reference", "string", "required"],
      ["issuedAt", "date", "required"],
      ["expiresAt", "date", "optional"],
      ["status", "enum", "pending|valid|expiring|expired|rejected"],
      ["verifiedAt", "date", "optional"],
      ["verifiedBy", "id", "optional"],
      ["documentId", "id", "optional"],
      ["note", "string", "optional"],
    ],
  ],
  [
    "AvailabilityException",
    "One-off tutor availability override",
    [
      ["tutorId", "id", "required"],
      ["startsAt", "date", "required"],
      ["endsAt", "date", "required"],
      ["available", "boolean", "required"],
      ["reason", "string", "required"],
      ["repeatsAnnually", "boolean", "required"],
      ["approvedBy", "id", "optional"],
      ["createdBy", "id", "required"],
    ],
  ],
  [
    "RoomProfile",
    "Teaching room and operational rules",
    [
      ["name", "string", "required"],
      ["capacity", "number", "required"],
      ["location", "string", "required"],
      ["features", "strings", "required"],
      ["accessible", "boolean", "required"],
      ["onlineOnly", "boolean", "required"],
      ["openFrom", "time", "required"],
      ["openUntil", "time", "required"],
      ["turnaroundMinutes", "number", "required"],
      ["active", "boolean", "required"],
      ["notes", "string", "optional"],
    ],
  ],
  [
    "Resource",
    "Bookable learning resource or equipment",
    [
      ["name", "string", "required"],
      ["category", "enum", "device|book|kit|instrument|assistive|other"],
      ["quantity", "number", "required"],
      ["availableQuantity", "number", "required"],
      ["roomId", "id", "optional"],
      ["condition", "enum", "excellent|good|fair|repair|retired"],
      ["checkoutRequired", "boolean", "required"],
      ["replacementCostCents", "money", "optional"],
      ["active", "boolean", "required"],
      ["notes", "string", "optional"],
    ],
  ],
  [
    "ResourceBooking",
    "Reservation of a room resource",
    [
      ["resourceId", "id", "required"],
      ["lessonId", "id", "optional"],
      ["tutorId", "id", "required"],
      ["quantity", "number", "required"],
      ["startsAt", "date", "required"],
      ["endsAt", "date", "required"],
      ["status", "enum", "reserved|checked-out|returned|cancelled|lost"],
      ["returnedAt", "date", "optional"],
      ["conditionNote", "string", "optional"],
    ],
  ],
  [
    "RecurrenceRule",
    "Recurring timetable pattern",
    [
      ["frequency", "enum", "daily|weekly|fortnightly|monthly"],
      ["interval", "number", "required"],
      ["weekdays", "numbers", "optional"],
      ["monthDay", "number", "optional"],
      ["startsAt", "date", "required"],
      ["endsAt", "date", "optional"],
      ["occurrenceLimit", "number", "optional"],
      ["timezone", "string", "required"],
      ["skipDates", "dates", "optional"],
      ["moveFromHolidays", "boolean", "required"],
    ],
  ],
  [
    "ScheduleSeries",
    "Source record for recurring lessons",
    [
      ["title", "string", "required"],
      ["studentIds", "ids", "required"],
      ["tutorId", "id", "required"],
      ["subject", "string", "required"],
      ["roomId", "id", "optional"],
      ["durationMinutes", "number", "required"],
      ["ruleId", "id", "required"],
      ["status", "enum", "draft|active|paused|ended"],
      ["packageId", "id", "optional"],
      ["createdThrough", "date", "required"],
      ["lastExpandedAt", "date", "optional"],
    ],
  ],
  [
    "SubstitutionRequest",
    "Tutor substitution workflow",
    [
      ["lessonId", "id", "required"],
      ["originalTutorId", "id", "required"],
      ["replacementTutorId", "id", "optional"],
      ["reason", "string", "required"],
      ["status", "enum", "open|offered|accepted|declined|cancelled"],
      ["requestedAt", "date", "required"],
      ["respondBy", "date", "required"],
      ["acceptedAt", "date", "optional"],
      ["skillMatchScore", "number", "optional"],
      ["notes", "string", "optional"],
    ],
  ],
  [
    "WaitlistEntry",
    "Student waiting for a suitable place",
    [
      ["studentId", "id", "required"],
      ["subject", "string", "required"],
      ["yearLevel", "string", "required"],
      ["preferredTutorIds", "ids", "optional"],
      ["preferredWindows", "strings", "required"],
      ["deliveryModes", "strings", "required"],
      ["maxPriceCents", "money", "optional"],
      ["priority", "number", "required"],
      ["joinedAt", "date", "required"],
      ["expiresAt", "date", "optional"],
      ["status", "enum", "waiting|offered|accepted|expired|withdrawn"],
      ["offerLessonId", "id", "optional"],
    ],
  ],
  [
    "CancellationRecord",
    "Cancelled lesson and policy outcome",
    [
      ["lessonId", "id", "required"],
      ["cancelledBy", "enum", "center|tutor|guardian|student"],
      [
        "reasonCode",
        "enum",
        "illness|travel|conflict|weather|staffing|nonpayment|other",
      ],
      ["reason", "string", "required"],
      ["cancelledAt", "date", "required"],
      ["noticeMinutes", "number", "required"],
      ["chargePercent", "number", "required"],
      ["creditReturned", "number", "required"],
      ["makeupEligible", "boolean", "required"],
      ["waivedBy", "id", "optional"],
      ["waiverReason", "string", "optional"],
    ],
  ],
  [
    "MakeupEntitlement",
    "Makeup lesson entitlement",
    [
      ["studentId", "id", "required"],
      ["sourceLessonId", "id", "required"],
      ["credits", "number", "required"],
      ["issuedAt", "date", "required"],
      ["expiresAt", "date", "required"],
      ["status", "enum", "available|reserved|used|expired|void"],
      ["reservedLessonId", "id", "optional"],
      ["usedLessonId", "id", "optional"],
      ["note", "string", "optional"],
    ],
  ],
  [
    "LessonPlan",
    "Tutor-authored lesson plan",
    [
      ["lessonId", "id", "required"],
      ["tutorId", "id", "required"],
      ["title", "string", "required"],
      ["objectives", "strings", "required"],
      ["priorKnowledge", "string", "optional"],
      ["activities", "ids", "required"],
      ["materials", "ids", "optional"],
      ["differentiation", "string", "required"],
      ["assessmentApproach", "string", "required"],
      ["homeworkId", "id", "optional"],
      ["status", "enum", "draft|ready|delivered|reflected"],
      ["reflection", "string", "optional"],
    ],
  ],
  [
    "LessonActivity",
    "Timed instructional activity",
    [
      ["planId", "id", "required"],
      ["title", "string", "required"],
      ["description", "string", "required"],
      ["sequence", "number", "required"],
      ["durationMinutes", "number", "required"],
      [
        "mode",
        "enum",
        "instruction|guided-practice|independent-practice|discussion|assessment|reflection",
      ],
      ["grouping", "enum", "whole-group|pairs|individual|rotations"],
      ["successCriteria", "strings", "required"],
      ["adaptation", "string", "optional"],
    ],
  ],
  [
    "LearningMaterial",
    "Reusable learning material",
    [
      ["title", "string", "required"],
      ["description", "string", "required"],
      ["subject", "string", "required"],
      ["yearLevels", "strings", "required"],
      ["type", "enum", "worksheet|slides|video|link|book|manipulative|quiz"],
      ["location", "string", "required"],
      ["license", "string", "optional"],
      ["accessibleFormat", "boolean", "required"],
      ["tags", "strings", "required"],
      ["ownerId", "id", "required"],
      ["archived", "boolean", "required"],
    ],
  ],
  [
    "Homework",
    "Assigned work following a lesson",
    [
      ["lessonId", "id", "required"],
      ["studentIds", "ids", "required"],
      ["title", "string", "required"],
      ["instructions", "string", "required"],
      ["assignedAt", "date", "required"],
      ["dueAt", "date", "required"],
      ["estimatedMinutes", "number", "required"],
      ["materialIds", "ids", "optional"],
      ["maxScore", "number", "optional"],
      ["allowLate", "boolean", "required"],
      ["status", "enum", "draft|assigned|closed|cancelled"],
    ],
  ],
  [
    "HomeworkSubmission",
    "Student homework submission",
    [
      ["homeworkId", "id", "required"],
      ["studentId", "id", "required"],
      ["submittedAt", "date", "required"],
      ["status", "enum", "submitted|late|returned|resubmit|accepted"],
      ["text", "string", "optional"],
      ["attachmentDocumentIds", "ids", "optional"],
      ["score", "number", "optional"],
      ["feedback", "string", "optional"],
      ["markedAt", "date", "optional"],
      ["markedBy", "id", "optional"],
    ],
  ],
  [
    "Rubric",
    "Assessment scoring rubric",
    [
      ["title", "string", "required"],
      ["subject", "string", "required"],
      ["yearLevels", "strings", "required"],
      ["criterionIds", "ids", "required"],
      ["maxPoints", "number", "required"],
      ["version", "number", "required"],
      ["status", "enum", "draft|active|retired"],
      ["ownerId", "id", "required"],
      ["createdAt", "date", "required"],
      ["updatedAt", "date", "required"],
    ],
  ],
  [
    "RubricCriterion",
    "One scored rubric dimension",
    [
      ["rubricId", "id", "required"],
      ["title", "string", "required"],
      ["description", "string", "required"],
      ["sequence", "number", "required"],
      ["weight", "number", "required"],
      ["maxPoints", "number", "required"],
      ["levels", "strings", "required"],
      ["required", "boolean", "required"],
    ],
  ],
  [
    "AssessmentDefinition",
    "Reusable assessment specification",
    [
      ["title", "string", "required"],
      ["subject", "string", "required"],
      ["yearLevels", "strings", "required"],
      ["category", "enum", "diagnostic|formative|summative|project|exam"],
      ["maxScore", "number", "required"],
      ["weight", "number", "required"],
      ["rubricId", "id", "optional"],
      ["durationMinutes", "number", "optional"],
      ["instructions", "string", "required"],
      ["accommodationAllowed", "boolean", "required"],
      ["status", "enum", "draft|active|retired"],
    ],
  ],
  [
    "AssessmentAttempt",
    "Student attempt at an assessment",
    [
      ["definitionId", "id", "required"],
      ["studentId", "id", "required"],
      ["lessonId", "id", "optional"],
      ["attemptNumber", "number", "required"],
      ["startedAt", "date", "required"],
      ["submittedAt", "date", "optional"],
      ["score", "number", "optional"],
      ["maxScore", "number", "required"],
      ["criterionScores", "numbers", "optional"],
      ["status", "enum", "scheduled|in-progress|submitted|marked|void"],
      ["markerId", "id", "optional"],
      ["feedback", "string", "optional"],
    ],
  ],
  [
    "ProgressNarrative",
    "Tutor-authored progress report",
    [
      ["studentId", "id", "required"],
      ["periodStart", "date", "required"],
      ["periodEnd", "date", "required"],
      ["subject", "string", "required"],
      ["summary", "string", "required"],
      ["strengths", "strings", "required"],
      ["nextSteps", "strings", "required"],
      ["attendanceComment", "string", "required"],
      ["assessmentComment", "string", "required"],
      ["authorId", "id", "required"],
      ["status", "enum", "draft|reviewed|published|withdrawn"],
      ["publishedAt", "date", "optional"],
    ],
  ],
  [
    "CreditAccount",
    "Student lesson credit account",
    [
      ["studentId", "id", "required"],
      ["packageId", "id", "required"],
      ["currency", "string", "required"],
      ["purchased", "number", "required"],
      ["available", "number", "required"],
      ["reserved", "number", "required"],
      ["consumed", "number", "required"],
      ["frozen", "number", "required"],
      ["refunded", "number", "required"],
      ["expiresAt", "date", "optional"],
      ["status", "enum", "active|frozen|exhausted|expired|closed"],
      ["version", "number", "required"],
    ],
  ],
  [
    "CreditTransaction",
    "Immutable credit ledger entry",
    [
      ["accountId", "id", "required"],
      [
        "type",
        "enum",
        "purchase|reserve|release|consume|expire|freeze|unfreeze|transfer-in|transfer-out|refund|adjust",
      ],
      ["amount", "number", "required"],
      ["occurredAt", "date", "required"],
      ["effectiveAt", "date", "required"],
      ["lessonId", "id", "optional"],
      ["invoiceId", "id", "optional"],
      ["relatedTransactionId", "id", "optional"],
      ["actorId", "id", "required"],
      ["reason", "string", "required"],
      ["balanceAfter", "number", "required"],
      ["idempotencyKey", "string", "required"],
    ],
  ],
  [
    "CreditFreeze",
    "Temporary credit expiration pause",
    [
      ["accountId", "id", "required"],
      ["startsAt", "date", "required"],
      ["endsAt", "date", "required"],
      ["reason", "string", "required"],
      ["requestedBy", "id", "required"],
      ["approvedBy", "id", "optional"],
      ["status", "enum", "requested|approved|active|ended|declined|cancelled"],
      ["originalExpiryAt", "date", "optional"],
      ["adjustedExpiryAt", "date", "optional"],
      ["note", "string", "optional"],
    ],
  ],
  [
    "CreditTransfer",
    "Credit movement between students",
    [
      ["fromAccountId", "id", "required"],
      ["toAccountId", "id", "required"],
      ["amount", "number", "required"],
      ["requestedAt", "date", "required"],
      ["requestedBy", "id", "required"],
      ["approvedAt", "date", "optional"],
      ["approvedBy", "id", "optional"],
      ["status", "enum", "requested|approved|completed|declined|cancelled"],
      ["reason", "string", "required"],
      ["outTransactionId", "id", "optional"],
      ["inTransactionId", "id", "optional"],
    ],
  ],
  [
    "DiscountRule",
    "Invoice or package discount policy",
    [
      ["name", "string", "required"],
      ["code", "string", "optional"],
      ["type", "enum", "percent|fixed|volume|sibling|scholarship"],
      ["value", "number", "required"],
      ["appliesTo", "strings", "required"],
      ["startsAt", "date", "required"],
      ["endsAt", "date", "optional"],
      ["usageLimit", "number", "optional"],
      ["perFamilyLimit", "number", "optional"],
      ["stackable", "boolean", "required"],
      ["active", "boolean", "required"],
    ],
  ],
  [
    "RefundRequest",
    "Payment or credit refund workflow",
    [
      ["guardianId", "id", "required"],
      ["studentId", "id", "required"],
      ["invoiceId", "id", "optional"],
      ["paymentId", "id", "optional"],
      ["amountCents", "money", "required"],
      ["creditAmount", "number", "optional"],
      ["reason", "string", "required"],
      ["requestedAt", "date", "required"],
      [
        "status",
        "enum",
        "requested|reviewing|approved|processed|declined|cancelled",
      ],
      ["reviewedBy", "id", "optional"],
      ["processedAt", "date", "optional"],
      ["reference", "string", "optional"],
    ],
  ],
  [
    "TutorContract",
    "Versioned tutor engagement contract",
    [
      ["tutorId", "id", "required"],
      ["type", "enum", "employee|contractor|volunteer"],
      ["startsAt", "date", "required"],
      ["endsAt", "date", "optional"],
      ["status", "enum", "draft|active|ended|terminated"],
      ["defaultRateCents", "money", "required"],
      ["currency", "string", "required"],
      ["minimumHours", "number", "optional"],
      ["maximumHours", "number", "optional"],
      ["noticeDays", "number", "required"],
      ["documentId", "id", "optional"],
      ["signedAt", "date", "optional"],
    ],
  ],
  [
    "TutorRateRule",
    "Context-specific tutor pay rate",
    [
      ["contractId", "id", "required"],
      ["name", "string", "required"],
      [
        "kind",
        "enum",
        "teaching|group|online|planning|admin|meeting|travel|bonus",
      ],
      ["rateType", "enum", "hourly|flat|per-student|percentage"],
      ["amount", "number", "required"],
      ["subject", "string", "optional"],
      ["yearLevel", "string", "optional"],
      ["startsAt", "date", "required"],
      ["endsAt", "date", "optional"],
      ["priority", "number", "required"],
      ["active", "boolean", "required"],
    ],
  ],
  [
    "PayrollRun",
    "Tutor payroll approval batch",
    [
      ["periodStart", "date", "required"],
      ["periodEnd", "date", "required"],
      ["currency", "string", "required"],
      ["status", "enum", "draft|reviewing|approved|paid|void"],
      ["entryIds", "ids", "required"],
      ["adjustmentIds", "ids", "optional"],
      ["grossCents", "money", "required"],
      ["deductionCents", "money", "required"],
      ["netCents", "money", "required"],
      ["approvedBy", "id", "optional"],
      ["approvedAt", "date", "optional"],
      ["paidAt", "date", "optional"],
    ],
  ],
  [
    "PayrollAdjustment",
    "Manual or policy payroll adjustment",
    [
      ["tutorId", "id", "required"],
      ["payrollRunId", "id", "optional"],
      ["type", "enum", "bonus|deduction|expense|correction|minimum-guarantee"],
      ["amountCents", "money", "required"],
      ["reason", "string", "required"],
      ["occurredAt", "date", "required"],
      ["status", "enum", "draft|approved|applied|void"],
      ["approvedBy", "id", "optional"],
      ["reference", "string", "optional"],
    ],
  ],
  [
    "Expense",
    "Center operational expense",
    [
      ["vendor", "string", "required"],
      [
        "category",
        "enum",
        "rent|utilities|materials|software|marketing|training|travel|payroll|other",
      ],
      ["description", "string", "required"],
      ["amountCents", "money", "required"],
      ["taxCents", "money", "required"],
      ["incurredAt", "date", "required"],
      ["paidAt", "date", "optional"],
      ["paymentMethod", "string", "required"],
      ["receiptDocumentId", "id", "optional"],
      ["status", "enum", "draft|approved|paid|reimbursed|void"],
      ["approvedBy", "id", "optional"],
    ],
  ],
  [
    "MessageThread",
    "Family or staff conversation",
    [
      ["subject", "string", "required"],
      ["participantIds", "ids", "required"],
      ["studentId", "id", "optional"],
      [
        "category",
        "enum",
        "general|scheduling|learning|billing|safeguarding|internal",
      ],
      ["priority", "enum", "low|normal|high|urgent"],
      ["status", "enum", "open|waiting|resolved|archived"],
      ["createdAt", "date", "required"],
      ["lastMessageAt", "date", "required"],
      ["assignedTo", "id", "optional"],
      ["confidential", "boolean", "required"],
    ],
  ],
  [
    "Message",
    "Message within a conversation",
    [
      ["threadId", "id", "required"],
      ["senderId", "id", "required"],
      ["recipientIds", "ids", "required"],
      ["body", "string", "required"],
      ["sentAt", "date", "required"],
      ["channel", "enum", "portal|email|sms|internal"],
      ["status", "enum", "draft|queued|sent|delivered|failed|read"],
      ["templateId", "id", "optional"],
      ["attachmentIds", "ids", "optional"],
      ["failureReason", "string", "optional"],
    ],
  ],
  [
    "CommunicationTemplate",
    "Reusable notification template",
    [
      ["name", "string", "required"],
      ["channel", "enum", "portal|email|sms|internal"],
      ["category", "string", "required"],
      ["subject", "string", "optional"],
      ["body", "string", "required"],
      ["variables", "strings", "required"],
      ["locale", "string", "required"],
      ["version", "number", "required"],
      ["active", "boolean", "required"],
      ["updatedBy", "id", "required"],
    ],
  ],
  [
    "Notification",
    "In-app notification center item",
    [
      ["recipientId", "id", "required"],
      ["type", "string", "required"],
      ["title", "string", "required"],
      ["body", "string", "required"],
      ["entityType", "string", "optional"],
      ["entityId", "id", "optional"],
      ["createdAt", "date", "required"],
      ["readAt", "date", "optional"],
      ["dismissedAt", "date", "optional"],
      ["severity", "enum", "info|success|warning|error"],
      ["actionUrl", "string", "optional"],
    ],
  ],
  [
    "SafeguardingConcern",
    "Restricted safeguarding concern",
    [
      ["studentId", "id", "required"],
      ["reportedBy", "id", "required"],
      ["reportedAt", "date", "required"],
      [
        "category",
        "enum",
        "disclosure|observation|injury|conduct|online-safety|other",
      ],
      ["summary", "string", "required"],
      ["immediateRisk", "boolean", "required"],
      ["actionsTaken", "strings", "required"],
      ["designatedLeadId", "id", "required"],
      ["status", "enum", "open|monitoring|referred|closed"],
      ["referredAt", "date", "optional"],
      ["closedAt", "date", "optional"],
      ["confidentialityNote", "string", "required"],
    ],
  ],
  [
    "Incident",
    "Operational or student incident",
    [
      ["occurredAt", "date", "required"],
      ["location", "string", "required"],
      ["studentIds", "ids", "optional"],
      ["tutorIds", "ids", "optional"],
      ["type", "enum", "injury|behavior|property|technology|complaint|other"],
      ["severity", "enum", "minor|moderate|major|critical"],
      ["description", "string", "required"],
      ["immediateAction", "string", "required"],
      ["guardianNotifiedAt", "date", "optional"],
      ["followUpAt", "date", "optional"],
      ["ownerId", "id", "required"],
      ["status", "enum", "open|investigating|resolved|closed"],
    ],
  ],
  [
    "DocumentRecord",
    "Managed document and expiry metadata",
    [
      ["ownerType", "enum", "student|guardian|tutor|center|invoice|contract"],
      ["ownerId", "id", "required"],
      ["name", "string", "required"],
      ["category", "string", "required"],
      ["fileName", "string", "required"],
      ["mimeType", "string", "required"],
      ["sizeBytes", "number", "required"],
      ["uploadedAt", "date", "required"],
      ["expiresAt", "date", "optional"],
      ["status", "enum", "current|expiring|expired|replaced|deleted"],
      ["confidential", "boolean", "required"],
      ["checksum", "string", "required"],
    ],
  ],
  [
    "Cohort",
    "Group class or learning cohort",
    [
      ["name", "string", "required"],
      ["subject", "string", "required"],
      ["yearLevels", "strings", "required"],
      ["capacity", "number", "required"],
      ["minimumEnrollment", "number", "required"],
      ["tutorIds", "ids", "required"],
      ["roomId", "id", "optional"],
      ["startsAt", "date", "required"],
      ["endsAt", "date", "optional"],
      ["status", "enum", "forming|active|paused|completed|cancelled"],
      ["pricePerLessonCents", "money", "required"],
      ["notes", "string", "optional"],
    ],
  ],
  [
    "CohortEnrollment",
    "Student membership in a cohort",
    [
      ["cohortId", "id", "required"],
      ["studentId", "id", "required"],
      ["joinedAt", "date", "required"],
      ["leftAt", "date", "optional"],
      ["status", "enum", "invited|active|paused|withdrawn|completed"],
      ["packageId", "id", "optional"],
      ["discountId", "id", "optional"],
      ["attendanceTarget", "number", "required"],
      ["notes", "string", "optional"],
    ],
  ],
  [
    "OnlineSession",
    "Secure online lesson session metadata",
    [
      ["lessonId", "id", "required"],
      ["provider", "enum", "internal|zoom|teams|meet|other"],
      ["joinUrl", "url", "required"],
      ["hostUrl", "url", "optional"],
      ["meetingCode", "string", "optional"],
      ["passcodeHint", "string", "optional"],
      ["opensAt", "date", "required"],
      ["closesAt", "date", "required"],
      ["recordingAllowed", "boolean", "required"],
      ["attendanceSync", "boolean", "required"],
      ["status", "enum", "scheduled|open|ended|cancelled"],
    ],
  ],
  [
    "ReportDefinition",
    "Saved report configuration",
    [
      ["name", "string", "required"],
      [
        "category",
        "enum",
        "learning|attendance|finance|payroll|operations|compliance",
      ],
      ["description", "string", "required"],
      ["columns", "strings", "required"],
      ["filters", "strings", "optional"],
      ["groupBy", "strings", "optional"],
      ["sortBy", "strings", "optional"],
      ["format", "enum", "screen|csv|json"],
      ["ownerId", "id", "required"],
      ["shared", "boolean", "required"],
      ["schedule", "string", "optional"],
      ["active", "boolean", "required"],
    ],
  ],
  [
    "ImportJob",
    "Validated data import job",
    [
      ["fileName", "string", "required"],
      ["entityType", "string", "required"],
      ["startedAt", "date", "required"],
      ["completedAt", "date", "optional"],
      [
        "status",
        "enum",
        "uploaded|validating|ready|importing|completed|failed|cancelled",
      ],
      ["rowCount", "number", "required"],
      ["validCount", "number", "required"],
      ["errorCount", "number", "required"],
      ["warningCount", "number", "required"],
      ["errors", "strings", "optional"],
      ["createdIds", "ids", "optional"],
      ["actorId", "id", "required"],
    ],
  ],
  [
    "UndoRecord",
    "Reversible local mutation record",
    [
      ["actorId", "id", "required"],
      ["action", "string", "required"],
      ["entityType", "string", "required"],
      ["entityId", "id", "required"],
      ["beforeJson", "string", "optional"],
      ["afterJson", "string", "required"],
      ["createdAt", "date", "required"],
      ["expiresAt", "date", "required"],
      ["undoneAt", "date", "optional"],
      ["undoActorId", "id", "optional"],
      ["status", "enum", "available|undone|expired|blocked"],
    ],
  ],
  [
    "RoleDefinition",
    "Local simulation role",
    [
      ["name", "string", "required"],
      ["description", "string", "required"],
      ["permissionKeys", "strings", "required"],
      ["scope", "enum", "workspace|assigned-students|self|billing"],
      ["system", "boolean", "required"],
      ["active", "boolean", "required"],
      ["createdAt", "date", "required"],
      ["updatedAt", "date", "required"],
    ],
  ],
  [
    "PermissionGrant",
    "Role assignment and scope",
    [
      ["principalId", "id", "required"],
      ["principalType", "enum", "user|guardian|tutor"],
      ["roleId", "id", "required"],
      ["scopeIds", "ids", "optional"],
      ["grantedAt", "date", "required"],
      ["expiresAt", "date", "optional"],
      ["grantedBy", "id", "required"],
      ["status", "enum", "active|expired|revoked"],
      ["revokedAt", "date", "optional"],
      ["reason", "string", "optional"],
    ],
  ],
  [
    "HelpArticle",
    "Searchable in-product help content",
    [
      ["slug", "string", "required"],
      ["title", "string", "required"],
      ["summary", "string", "required"],
      ["body", "string", "required"],
      ["category", "string", "required"],
      ["keywords", "strings", "required"],
      ["audience", "strings", "required"],
      ["order", "number", "required"],
      ["published", "boolean", "required"],
      ["updatedAt", "date", "required"],
    ],
  ],
  [
    "OnboardingProgress",
    "User onboarding checklist progress",
    [
      ["principalId", "id", "required"],
      ["role", "string", "required"],
      ["stepKeys", "strings", "required"],
      ["completedStepKeys", "strings", "required"],
      ["startedAt", "date", "required"],
      ["completedAt", "date", "optional"],
      ["dismissedAt", "date", "optional"],
      ["version", "number", "required"],
      ["lastViewedAt", "date", "required"],
    ],
  ],
];

const typeMap = {
  string: "string",
  email: "string",
  url: "string",
  id: "ID",
  ids: "ID[]",
  strings: "string[]",
  number: "number",
  numbers: "number[]",
  boolean: "boolean",
  date: "ISODate",
  dates: "ISODate[]",
  time: "string",
  money: "number",
};
const model = [];
model.push(
  "// @generated by scripts/generate-operations.mjs; excluded from qualifying LOC",
);
model.push("import type { ID, ISODate } from '../types'");
model.push(
  "\nexport interface OperationalEntity {\n  id: ID\n  createdAt: ISODate\n  updatedAt: ISODate\n}",
);
for (const [name, description, fields] of entities) {
  model.push(
    `\n/** ${description}. */\nexport interface ${name} extends OperationalEntity {`,
  );
  for (const [field, type, required] of fields) {
    const optional = required === "optional" ? "?" : "";
    const valueType =
      type === "enum"
        ? required.split("|").length > 1
          ? required
          : "string"
        : typeMap[type];
    const actualType =
      type === "enum"
        ? fields
            .find((x) => x[0] === field)[2]
            .split("|")
            .map((v) => `'${v}'`)
            .join(" | ")
        : valueType;
    // enum values are carried in the third tuple element; enums are always required.
    model.push(`  ${field}${optional}: ${actualType}`);
  }
  model.push("}");
}
model.push(
  `\nexport interface OperationsData {\n${entities.map(([name]) => `  ${name[0].toLowerCase() + name.slice(1)}: ${name}[]`).join("\n")}\n}`,
);
model.push(`\nexport type OperationalEntityName = keyof OperationsData`);
model.push(
  `export type AnyOperationalEntity = OperationsData[OperationalEntityName][number]`,
);

const schema = [];
schema.push(
  "// @generated by scripts/generate-operations.mjs; excluded from qualifying LOC",
);
schema.push("import type { OperationalEntityName } from './models.generated'");
schema.push(`
export type FieldKind = 'string' | 'email' | 'url' | 'id' | 'ids' | 'strings' | 'number' | 'numbers' | 'boolean' | 'date' | 'dates' | 'time' | 'money' | 'enum'
export interface FieldRule {
  key: string
  label: string
  kind: FieldKind
  required: boolean
  values?: readonly string[]
  minimum?: number
  maximum?: number
  sensitive?: boolean
}
export interface EntitySchema {
  name: OperationalEntityName
  label: string
  description: string
  fields: readonly FieldRule[]
}
`);
schema.push(
  "export const operationalSchemas: Record<OperationalEntityName, EntitySchema> = {",
);
for (const [name, description, fields] of entities) {
  const key = name[0].toLowerCase() + name.slice(1);
  schema.push(
    `  ${key}: {\n    name: '${key}',\n    label: '${name.replace(/([a-z])([A-Z])/g, "$1 $2")}',\n    description: '${description.replaceAll("'", "\\'")}',\n    fields: [`,
  );
  schema.push(`      { key: 'id', label: 'ID', kind: 'id', required: true },`);
  schema.push(
    `      { key: 'createdAt', label: 'Created at', kind: 'date', required: true },`,
  );
  schema.push(
    `      { key: 'updatedAt', label: 'Updated at', kind: 'date', required: true },`,
  );
  for (const [field, type, required] of fields) {
    const enumValues =
      type === "enum"
        ? `, values: [${required
            .split("|")
            .map((v) => `'${v}'`)
            .join(", ")}]`
        : "";
    const isRequired = type === "enum" || required === "required";
    const sensitive =
      /medical|confidential|safeguard|passcode|hostUrl|beforeJson|afterJson/.test(
        field,
      )
        ? ", sensitive: true"
        : "";
    const label = field
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      .replace(/^./, (c) => c.toUpperCase());
    schema.push(
      `      { key: '${field}', label: '${label}', kind: '${type}', required: ${isRequired}${enumValues}${sensitive} },`,
    );
  }
  schema.push("    ],\n  },");
}
schema.push("}");
schema.push(`
export const operationalEntityNames = Object.keys(operationalSchemas) as OperationalEntityName[]
export function schemaFor(name: OperationalEntityName): EntitySchema {
  return operationalSchemas[name]
}
`);
const forms = [];
forms.push(
  `// @generated by scripts/generate-operations.mjs; excluded from qualifying LOC
import type { OperationalEntityName } from './models.generated'

export type OperationalInputControl =
  | 'text'
  | 'email'
  | 'url'
  | 'number'
  | 'money'
  | 'checkbox'
  | 'date-time'
  | 'time'
  | 'tags'
  | 'entity-list'
  | 'select'

export interface OperationalFormField {
  key: string
  label: string
  control: OperationalInputControl
  required: boolean
  options?: readonly string[]
  section: 'identity' | 'details' | 'policy' | 'status' | 'history'
  listVisible: boolean
  filterable: boolean
  sortable: boolean
  exportable: boolean
  sensitive: boolean
}

export interface OperationalWorkspaceDefinition {
  entity: OperationalEntityName
  title: string
  description: string
  icon: 'people' | 'learning' | 'calendar' | 'finance' | 'message' | 'shield' | 'settings'
  createLabel: string
  emptyTitle: string
  emptyDescription: string
  permissionNamespace: string
  defaultSort: string
  searchKeys: readonly string[]
  fields: readonly OperationalFormField[]
}
`,
);
forms.push(
  "export const operationalWorkspaces: Partial<Record<OperationalEntityName, OperationalWorkspaceDefinition>> = {",
);
const internalWorkflowEntities = new Set([
  "IntakeChecklist",
  "ResourceBooking",
  "HomeworkSubmission",
  "RubricCriterion",
  "AssessmentAttempt",
  "CreditTransaction",
  "TutorRateRule",
  "PayrollAdjustment",
  "Message",
  "Notification",
  "DocumentRecord",
  "ImportJob",
  "UndoRecord",
  "PermissionGrant",
  "OnboardingProgress",
]);
const iconFor = (name) => {
  if (/Enquiry|Admission|Guardian|Tutor|Contract|Rate/.test(name))
    return "people";
  if (/Lesson|Learning|Homework|Rubric|Assessment|Cohort/.test(name))
    return "learning";
  if (/Schedule|Waitlist|Trial|Availability|Room|Resource|Online/.test(name))
    return "calendar";
  if (/Credit|Discount|Refund|Expense|Payroll/.test(name)) return "finance";
  if (/Message|Communication|Notification|Portal/.test(name)) return "message";
  if (/Safeguard|Incident|Credential|Document|Permission|Role/.test(name))
    return "shield";
  return "settings";
};
const controlFor = (type) =>
  ({
    string: "text",
    email: "email",
    url: "url",
    id: "text",
    ids: "entity-list",
    strings: "tags",
    number: "number",
    numbers: "tags",
    boolean: "checkbox",
    date: "date-time",
    dates: "tags",
    time: "time",
    money: "money",
    enum: "select",
  })[type];
for (const [name, description, fields] of entities.filter(
  ([entityName]) => !internalWorkflowEntities.has(entityName),
)) {
  const key = name[0].toLowerCase() + name.slice(1);
  const title = name.replace(/([a-z])([A-Z])/g, "$1 $2");
  const searchKeys = fields
    .filter(([, type]) => ["string", "email"].includes(type))
    .slice(0, 5)
    .map(([field]) => `'${field}'`)
    .join(", ");
  forms.push(`  ${key}: {`);
  forms.push(`    entity: '${key}',`);
  forms.push(`    title: '${title}',`);
  forms.push(`    description: '${description.replaceAll("'", "\\'")}',`);
  forms.push(`    icon: '${iconFor(name)}',`);
  forms.push(`    createLabel: 'Add ${title.toLowerCase()}',`);
  forms.push(`    emptyTitle: 'No ${title.toLowerCase()} records',`);
  forms.push(
    `    emptyDescription: 'Create the first ${title.toLowerCase()} record to begin this workflow.',`,
  );
  forms.push(`    permissionNamespace: '${key}',`);
  forms.push(`    defaultSort: 'updatedAt',`);
  forms.push(`    searchKeys: [${searchKeys}],`);
  forms.push("    fields: [");
  forms.push(
    `      { key: 'id', label: 'ID', control: 'text', required: true, section: 'identity', listVisible: false, filterable: false, sortable: true, exportable: true, sensitive: false },`,
  );
  forms.push(
    `      { key: 'createdAt', label: 'Created at', control: 'date-time', required: true, section: 'history', listVisible: false, filterable: true, sortable: true, exportable: true, sensitive: false },`,
  );
  forms.push(
    `      { key: 'updatedAt', label: 'Updated at', control: 'date-time', required: true, section: 'history', listVisible: true, filterable: true, sortable: true, exportable: true, sensitive: false },`,
  );
  for (const [field, type, required] of fields) {
    const label = field
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      .replace(/^./, (letter) => letter.toUpperCase());
    const isSensitive =
      /medical|confidential|safeguard|passcode|hostUrl|beforeJson|afterJson/.test(
        field,
      );
    const section = /status|active|completed|approved|valid/.test(field)
      ? "status"
      : /At$|By$|version|reference/.test(field)
        ? "history"
        : /rate|amount|price|credit|capacity|duration|score|weight|limit|notice|target|progress/.test(
              field,
            )
          ? "policy"
          : "details";
    const options =
      type === "enum"
        ? `, options: [${required
            .split("|")
            .map((value) => `'${value}'`)
            .join(", ")}]`
        : "";
    forms.push(
      `      { key: '${field}', label: '${label}', control: '${controlFor(type)}', required: ${type === "enum" || required === "required"}, section: '${section}', listVisible: ${!isSensitive}, filterable: ${["enum", "boolean", "date", "id"].includes(type)}, sortable: ${["string", "number", "money", "date", "enum"].includes(type)}, exportable: ${!isSensitive}, sensitive: ${isSensitive}${options} },`,
    );
  }
  forms.push("    ],");
  forms.push("  },");
}
forms.push("}");
forms.push(`
const visibleOperationalWorkspaces = Object.values(operationalWorkspaces).filter(
  (item): item is OperationalWorkspaceDefinition => Boolean(item),
)
export const operationalWorkspaceGroups = {
  people: visibleOperationalWorkspaces.filter(item => item.icon === 'people'),
  learning: visibleOperationalWorkspaces.filter(item => item.icon === 'learning'),
  calendar: visibleOperationalWorkspaces.filter(item => item.icon === 'calendar'),
  finance: visibleOperationalWorkspaces.filter(item => item.icon === 'finance'),
  message: visibleOperationalWorkspaces.filter(item => item.icon === 'message'),
  shield: visibleOperationalWorkspaces.filter(item => item.icon === 'shield'),
  settings: visibleOperationalWorkspaces.filter(item => item.icon === 'settings'),
} as const
`);
mkdirSync("src/domain/operations", { recursive: true });
writeFileSync("src/domain/operations/models.generated.ts", model.join("\n"));
writeFileSync("src/domain/operations/schemas.generated.ts", schema.join("\n"));
writeFileSync("src/domain/operations/forms.generated.ts", forms.join("\n"));
const reference = [
  "<!-- @generated by scripts/generate-operations.mjs; excluded from qualifying LOC -->",
  "# Extended operations reference",
  "",
  "This reference is generated from the same authoritative catalog that produces Classfolio's TypeScript models, validators, import rules, and dynamic operations forms. It documents the purpose and data contract of every extended tutoring-center workflow.",
  "",
  "## Reading the field tables",
  "",
  "- `Required` means creation/import is blocked when the value is absent.",
  "- Enum choices are validated exactly as documented.",
  "- Restricted values are redacted from default audit snapshots and excluded from generic list/export surfaces.",
  "- Every record also carries an immutable ID plus created and updated timestamps.",
  "- Cross-field policies such as date order, credit conservation, payroll balance, capacity, and safeguarding state are enforced after field validation.",
  "",
];
for (const [name, description, fields] of entities) {
  reference.push(`## ${name.replace(/([a-z])([A-Z])/g, "$1 $2")}`);
  reference.push("");
  reference.push(description + ".");
  reference.push("");
  reference.push("| Field | Type | Required | Restricted |");
  reference.push("| --- | --- | --- | --- |");
  for (const [field, type, requirement] of fields) {
    const restricted =
      /medical|confidential|safeguard|passcode|hostUrl|beforeJson|afterJson/.test(
        field,
      );
    reference.push(
      `| \`${field}\` | ${type === "enum" ? `choice: ${requirement.replaceAll("|", ", ")}` : type} | ${type === "enum" || requirement === "required" ? "yes" : "no"} | ${restricted ? "yes" : "no"} |`,
    );
  }
  reference.push("");
  reference.push(
    `Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this ${name.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase()} before approval or export.`,
  );
  reference.push("");
}
reference.push("## Generation and review");
reference.push("");
reference.push(
  "Run `node scripts/generate-operations.mjs` after changing the catalog, then run formatting, type checking, tests, and the repository verification script. Generated artifacts are checked in so reviewers can inspect the complete type and UI contracts without running generation.",
);
reference.push("");
reference.push(
  "Generation reduces drift; it does not replace policy review. New sensitive fields must be marked restricted, financial changes need conservation or balance rules, and state transitions need tests before release.",
);
writeFileSync("docs/OPERATIONS_REFERENCE.md", reference.join("\n"));
console.log(`Generated ${entities.length} operational models and schemas.`);
