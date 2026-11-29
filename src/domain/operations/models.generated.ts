import type { ID, ISODate } from "../types";

export interface OperationalEntity {
  id: ID;
  createdAt: ISODate;
  updatedAt: ISODate;
}

/** Prospective-family enquiry before enrollment. */
export interface Enquiry extends OperationalEntity {
  source: "website" | "referral" | "walk-in" | "school" | "advertisement";
  status:
    | "new"
    | "contacted"
    | "qualified"
    | "trial-booked"
    | "waitlisted"
    | "converted"
    | "closed";
  studentName: string;
  guardianName: string;
  email: string;
  phone: string;
  subjects: string[];
  yearLevel: string;
  preferredTimes?: string[];
  assignedTo?: ID;
  nextActionAt?: ISODate;
  notes?: string;
}

/** Admission decision and enrollment workflow. */
export interface AdmissionApplication extends OperationalEntity {
  enquiryId?: ID;
  studentId?: ID;
  status:
    "draft" | "submitted" | "reviewing" | "accepted" | "declined" | "withdrawn";
  submittedAt?: ISODate;
  decisionAt?: ISODate;
  requestedSubjects: string[];
  learningSummary: string;
  medicalSummary?: string;
  consentsComplete: boolean;
  documentsComplete: boolean;
  reviewerId?: ID;
  decisionNote?: string;
}

/** Trial lesson used during admissions. */
export interface TrialLesson extends OperationalEntity {
  enquiryId: ID;
  tutorId: ID;
  roomId?: ID;
  startsAt: ISODate;
  endsAt: ISODate;
  subject: string;
  outcome:
    "scheduled" | "attended" | "no-show" | "recommended" | "not-recommended";
  recommendation?: string;
  quotedRateCents: number;
  followUpAt?: ISODate;
}

/** Required onboarding and consent tasks. */
export interface IntakeChecklist extends OperationalEntity {
  studentId: ID;
  item: string;
  category:
    "identity" | "contact" | "medical" | "consent" | "billing" | "learning";
  required: boolean;
  completed: boolean;
  completedAt?: ISODate;
  completedBy?: ID;
  expiresAt?: ISODate;
  note?: string;
}

/** Measurable student learning objective. */
export interface LearningGoal extends OperationalEntity {
  studentId: ID;
  planId: ID;
  title: string;
  description: string;
  subject: string;
  baseline?: number;
  target?: number;
  unit?: string;
  dueAt: ISODate;
  status: "not-started" | "in-progress" | "achieved" | "paused" | "replaced";
  progress: number;
  reviewNote?: string;
}

/** Versioned individual learning plan. */
export interface LearningPlan extends OperationalEntity {
  studentId: ID;
  title: string;
  version: number;
  startsAt: ISODate;
  reviewAt: ISODate;
  status: "draft" | "active" | "superseded" | "completed";
  strengths: string[];
  needs: string[];
  strategies: string[];
  ownerTutorId: ID;
  guardianApprovedAt?: ISODate;
  studentVoice?: string;
}

/** Approved learning accommodation. */
export interface Accommodation extends OperationalEntity {
  studentId: ID;
  title: string;
  description: string;
  category:
    | "timing"
    | "environment"
    | "presentation"
    | "response"
    | "assistive-technology"
    | "other";
  source: "family" | "school" | "clinician" | "center";
  startsAt: ISODate;
  endsAt?: ISODate;
  reviewAt: ISODate;
  active: boolean;
  confidential: boolean;
  authorizedBy: string;
}

/** Guardian portal simulation access. */
export interface GuardianPortalAccess extends OperationalEntity {
  guardianId: ID;
  studentIds: ID[];
  status: "invited" | "active" | "suspended" | "revoked";
  invitedAt: ISODate;
  lastViewedAt?: ISODate;
  canViewGrades: boolean;
  canViewAttendance: boolean;
  canManageBilling: boolean;
  canMessageTutors: boolean;
  digestFrequency: "none" | "daily" | "weekly" | "monthly";
}

/** Targeted guardian portal notice. */
export interface PortalAnnouncement extends OperationalEntity {
  title: string;
  body: string;
  audience: "all" | "guardians" | "students" | "tutors" | "cohort";
  cohortId?: ID;
  publishedAt: ISODate;
  expiresAt?: ISODate;
  priority: "normal" | "important" | "urgent";
  acknowledgementRequired: boolean;
  authorId: ID;
}

/** Extended tutor professional profile. */
export interface TutorProfile extends OperationalEntity {
  tutorId: ID;
  bio: string;
  pronouns?: string;
  languages: string[];
  specialisms: string[];
  teachingPhilosophy: string;
  maxWeeklyMinutes: number;
  minimumBreakMinutes: number;
  onlineEnabled: boolean;
  groupEnabled: boolean;
  substitutionEnabled: boolean;
  profileComplete: boolean;
}

/** Verified tutor skill and proficiency. */
export interface TutorSkill extends OperationalEntity {
  tutorId: ID;
  subject: string;
  yearLevelFrom: number;
  yearLevelTo: number;
  proficiency: "developing" | "proficient" | "expert";
  verified: boolean;
  verifiedBy?: ID;
  verifiedAt?: ISODate;
  note?: string;
}

/** Compliance credential or check. */
export interface TutorCredential extends OperationalEntity {
  tutorId: ID;
  type:
    | "identity"
    | "background-check"
    | "teaching-license"
    | "first-aid"
    | "insurance"
    | "training";
  reference: string;
  issuedAt: ISODate;
  expiresAt?: ISODate;
  status: "pending" | "valid" | "expiring" | "expired" | "rejected";
  verifiedAt?: ISODate;
  verifiedBy?: ID;
  documentId?: ID;
  note?: string;
}

/** One-off tutor availability override. */
export interface AvailabilityException extends OperationalEntity {
  tutorId: ID;
  startsAt: ISODate;
  endsAt: ISODate;
  available: boolean;
  reason: string;
  repeatsAnnually: boolean;
  approvedBy?: ID;
  createdBy: ID;
}

/** Teaching room and operational rules. */
export interface RoomProfile extends OperationalEntity {
  name: string;
  capacity: number;
  location: string;
  features: string[];
  accessible: boolean;
  onlineOnly: boolean;
  openFrom: string;
  openUntil: string;
  turnaroundMinutes: number;
  active: boolean;
  notes?: string;
}

/** Bookable learning resource or equipment. */
export interface Resource extends OperationalEntity {
  name: string;
  category: "device" | "book" | "kit" | "instrument" | "assistive" | "other";
  quantity: number;
  availableQuantity: number;
  roomId?: ID;
  condition: "excellent" | "good" | "fair" | "repair" | "retired";
  checkoutRequired: boolean;
  replacementCostCents?: number;
  active: boolean;
  notes?: string;
}

/** Reservation of a room resource. */
export interface ResourceBooking extends OperationalEntity {
  resourceId: ID;
  lessonId?: ID;
  tutorId: ID;
  quantity: number;
  startsAt: ISODate;
  endsAt: ISODate;
  status: "reserved" | "checked-out" | "returned" | "cancelled" | "lost";
  returnedAt?: ISODate;
  conditionNote?: string;
}

/** Recurring timetable pattern. */
export interface RecurrenceRule extends OperationalEntity {
  frequency: "daily" | "weekly" | "fortnightly" | "monthly";
  interval: number;
  weekdays?: number[];
  monthDay?: number;
  startsAt: ISODate;
  endsAt?: ISODate;
  occurrenceLimit?: number;
  timezone: string;
  skipDates?: ISODate[];
  moveFromHolidays: boolean;
}

/** Source record for recurring lessons. */
export interface ScheduleSeries extends OperationalEntity {
  title: string;
  studentIds: ID[];
  tutorId: ID;
  subject: string;
  roomId?: ID;
  durationMinutes: number;
  ruleId: ID;
  status: "draft" | "active" | "paused" | "ended";
  packageId?: ID;
  createdThrough: ISODate;
  lastExpandedAt?: ISODate;
}

/** Tutor substitution workflow. */
export interface SubstitutionRequest extends OperationalEntity {
  lessonId: ID;
  originalTutorId: ID;
  replacementTutorId?: ID;
  reason: string;
  status: "open" | "offered" | "accepted" | "declined" | "cancelled";
  requestedAt: ISODate;
  respondBy: ISODate;
  acceptedAt?: ISODate;
  skillMatchScore?: number;
  notes?: string;
}

/** Student waiting for a suitable place. */
export interface WaitlistEntry extends OperationalEntity {
  studentId: ID;
  subject: string;
  yearLevel: string;
  preferredTutorIds?: ID[];
  preferredWindows: string[];
  deliveryModes: string[];
  maxPriceCents?: number;
  priority: number;
  joinedAt: ISODate;
  expiresAt?: ISODate;
  status: "waiting" | "offered" | "accepted" | "expired" | "withdrawn";
  offerLessonId?: ID;
}

/** Cancelled lesson and policy outcome. */
export interface CancellationRecord extends OperationalEntity {
  lessonId: ID;
  cancelledBy: "center" | "tutor" | "guardian" | "student";
  reasonCode:
    | "illness"
    | "travel"
    | "conflict"
    | "weather"
    | "staffing"
    | "nonpayment"
    | "other";
  reason: string;
  cancelledAt: ISODate;
  noticeMinutes: number;
  chargePercent: number;
  creditReturned: number;
  makeupEligible: boolean;
  waivedBy?: ID;
  waiverReason?: string;
}

/** Makeup lesson entitlement. */
export interface MakeupEntitlement extends OperationalEntity {
  studentId: ID;
  sourceLessonId: ID;
  credits: number;
  issuedAt: ISODate;
  expiresAt: ISODate;
  status: "available" | "reserved" | "used" | "expired" | "void";
  reservedLessonId?: ID;
  usedLessonId?: ID;
  note?: string;
}

/** Tutor-authored lesson plan. */
export interface LessonPlan extends OperationalEntity {
  lessonId: ID;
  tutorId: ID;
  title: string;
  objectives: string[];
  priorKnowledge?: string;
  activities: ID[];
  materials?: ID[];
  differentiation: string;
  assessmentApproach: string;
  homeworkId?: ID;
  status: "draft" | "ready" | "delivered" | "reflected";
  reflection?: string;
}

/** Timed instructional activity. */
export interface LessonActivity extends OperationalEntity {
  planId: ID;
  title: string;
  description: string;
  sequence: number;
  durationMinutes: number;
  mode:
    | "instruction"
    | "guided-practice"
    | "independent-practice"
    | "discussion"
    | "assessment"
    | "reflection";
  grouping: "whole-group" | "pairs" | "individual" | "rotations";
  successCriteria: string[];
  adaptation?: string;
}

/** Reusable learning material. */
export interface LearningMaterial extends OperationalEntity {
  title: string;
  description: string;
  subject: string;
  yearLevels: string[];
  type:
    | "worksheet"
    | "slides"
    | "video"
    | "link"
    | "book"
    | "manipulative"
    | "quiz";
  location: string;
  license?: string;
  accessibleFormat: boolean;
  tags: string[];
  ownerId: ID;
  archived: boolean;
}

/** Assigned work following a lesson. */
export interface Homework extends OperationalEntity {
  lessonId: ID;
  studentIds: ID[];
  title: string;
  instructions: string;
  assignedAt: ISODate;
  dueAt: ISODate;
  estimatedMinutes: number;
  materialIds?: ID[];
  maxScore?: number;
  allowLate: boolean;
  status: "draft" | "assigned" | "closed" | "cancelled";
}

/** Student homework submission. */
export interface HomeworkSubmission extends OperationalEntity {
  homeworkId: ID;
  studentId: ID;
  submittedAt: ISODate;
  status: "submitted" | "late" | "returned" | "resubmit" | "accepted";
  text?: string;
  attachmentDocumentIds?: ID[];
  score?: number;
  feedback?: string;
  markedAt?: ISODate;
  markedBy?: ID;
}

/** Assessment scoring rubric. */
export interface Rubric extends OperationalEntity {
  title: string;
  subject: string;
  yearLevels: string[];
  criterionIds: ID[];
  maxPoints: number;
  version: number;
  status: "draft" | "active" | "retired";
  ownerId: ID;
  createdAt: ISODate;
  updatedAt: ISODate;
}

/** One scored rubric dimension. */
export interface RubricCriterion extends OperationalEntity {
  rubricId: ID;
  title: string;
  description: string;
  sequence: number;
  weight: number;
  maxPoints: number;
  levels: string[];
  required: boolean;
}

/** Reusable assessment specification. */
export interface AssessmentDefinition extends OperationalEntity {
  title: string;
  subject: string;
  yearLevels: string[];
  category: "diagnostic" | "formative" | "summative" | "project" | "exam";
  maxScore: number;
  weight: number;
  rubricId?: ID;
  durationMinutes?: number;
  instructions: string;
  accommodationAllowed: boolean;
  status: "draft" | "active" | "retired";
}

/** Student attempt at an assessment. */
export interface AssessmentAttempt extends OperationalEntity {
  definitionId: ID;
  studentId: ID;
  lessonId?: ID;
  attemptNumber: number;
  startedAt: ISODate;
  submittedAt?: ISODate;
  score?: number;
  maxScore: number;
  criterionScores?: number[];
  status: "scheduled" | "in-progress" | "submitted" | "marked" | "void";
  markerId?: ID;
  feedback?: string;
}

/** Tutor-authored progress report. */
export interface ProgressNarrative extends OperationalEntity {
  studentId: ID;
  periodStart: ISODate;
  periodEnd: ISODate;
  subject: string;
  summary: string;
  strengths: string[];
  nextSteps: string[];
  attendanceComment: string;
  assessmentComment: string;
  authorId: ID;
  status: "draft" | "reviewed" | "published" | "withdrawn";
  publishedAt?: ISODate;
}

/** Student lesson credit account. */
export interface CreditAccount extends OperationalEntity {
  studentId: ID;
  packageId: ID;
  currency: string;
  purchased: number;
  available: number;
  reserved: number;
  consumed: number;
  frozen: number;
  refunded: number;
  expiresAt?: ISODate;
  status: "active" | "frozen" | "exhausted" | "expired" | "closed";
  version: number;
}

/** Immutable credit ledger entry. */
export interface CreditTransaction extends OperationalEntity {
  accountId: ID;
  type:
    | "purchase"
    | "reserve"
    | "release"
    | "consume"
    | "expire"
    | "freeze"
    | "unfreeze"
    | "transfer-in"
    | "transfer-out"
    | "refund"
    | "adjust";
  amount: number;
  occurredAt: ISODate;
  effectiveAt: ISODate;
  lessonId?: ID;
  invoiceId?: ID;
  relatedTransactionId?: ID;
  actorId: ID;
  reason: string;
  balanceAfter: number;
  idempotencyKey: string;
}

/** Temporary credit expiration pause. */
export interface CreditFreeze extends OperationalEntity {
  accountId: ID;
  startsAt: ISODate;
  endsAt: ISODate;
  reason: string;
  requestedBy: ID;
  approvedBy?: ID;
  status:
    "requested" | "approved" | "active" | "ended" | "declined" | "cancelled";
  originalExpiryAt?: ISODate;
  adjustedExpiryAt?: ISODate;
  note?: string;
}

/** Credit movement between students. */
export interface CreditTransfer extends OperationalEntity {
  fromAccountId: ID;
  toAccountId: ID;
  amount: number;
  requestedAt: ISODate;
  requestedBy: ID;
  approvedAt?: ISODate;
  approvedBy?: ID;
  status: "requested" | "approved" | "completed" | "declined" | "cancelled";
  reason: string;
  outTransactionId?: ID;
  inTransactionId?: ID;
}

/** Invoice or package discount policy. */
export interface DiscountRule extends OperationalEntity {
  name: string;
  code?: string;
  type: "percent" | "fixed" | "volume" | "sibling" | "scholarship";
  value: number;
  appliesTo: string[];
  startsAt: ISODate;
  endsAt?: ISODate;
  usageLimit?: number;
  perFamilyLimit?: number;
  stackable: boolean;
  active: boolean;
}

/** Payment or credit refund workflow. */
export interface RefundRequest extends OperationalEntity {
  guardianId: ID;
  studentId: ID;
  invoiceId?: ID;
  paymentId?: ID;
  amountCents: number;
  creditAmount?: number;
  reason: string;
  requestedAt: ISODate;
  status:
    | "requested"
    | "reviewing"
    | "approved"
    | "processed"
    | "declined"
    | "cancelled";
  reviewedBy?: ID;
  processedAt?: ISODate;
  reference?: string;
}

/** Versioned tutor engagement contract. */
export interface TutorContract extends OperationalEntity {
  tutorId: ID;
  type: "employee" | "contractor" | "volunteer";
  startsAt: ISODate;
  endsAt?: ISODate;
  status: "draft" | "active" | "ended" | "terminated";
  defaultRateCents: number;
  currency: string;
  minimumHours?: number;
  maximumHours?: number;
  noticeDays: number;
  documentId?: ID;
  signedAt?: ISODate;
}

/** Context-specific tutor pay rate. */
export interface TutorRateRule extends OperationalEntity {
  contractId: ID;
  name: string;
  kind:
    | "teaching"
    | "group"
    | "online"
    | "planning"
    | "admin"
    | "meeting"
    | "travel"
    | "bonus";
  rateType: "hourly" | "flat" | "per-student" | "percentage";
  amount: number;
  subject?: string;
  yearLevel?: string;
  startsAt: ISODate;
  endsAt?: ISODate;
  priority: number;
  active: boolean;
}

/** Tutor payroll approval batch. */
export interface PayrollRun extends OperationalEntity {
  periodStart: ISODate;
  periodEnd: ISODate;
  currency: string;
  status: "draft" | "reviewing" | "approved" | "paid" | "void";
  entryIds: ID[];
  adjustmentIds?: ID[];
  grossCents: number;
  deductionCents: number;
  netCents: number;
  approvedBy?: ID;
  approvedAt?: ISODate;
  paidAt?: ISODate;
}

/** Manual or policy payroll adjustment. */
export interface PayrollAdjustment extends OperationalEntity {
  tutorId: ID;
  payrollRunId?: ID;
  type: "bonus" | "deduction" | "expense" | "correction" | "minimum-guarantee";
  amountCents: number;
  reason: string;
  occurredAt: ISODate;
  status: "draft" | "approved" | "applied" | "void";
  approvedBy?: ID;
  reference?: string;
}

/** Center operational expense. */
export interface Expense extends OperationalEntity {
  vendor: string;
  category:
    | "rent"
    | "utilities"
    | "materials"
    | "software"
    | "marketing"
    | "training"
    | "travel"
    | "payroll"
    | "other";
  description: string;
  amountCents: number;
  taxCents: number;
  incurredAt: ISODate;
  paidAt?: ISODate;
  paymentMethod: string;
  receiptDocumentId?: ID;
  status: "draft" | "approved" | "paid" | "reimbursed" | "void";
  approvedBy?: ID;
}

/** Family or staff conversation. */
export interface MessageThread extends OperationalEntity {
  subject: string;
  participantIds: ID[];
  studentId?: ID;
  category:
    | "general"
    | "scheduling"
    | "learning"
    | "billing"
    | "safeguarding"
    | "internal";
  priority: "low" | "normal" | "high" | "urgent";
  status: "open" | "waiting" | "resolved" | "archived";
  createdAt: ISODate;
  lastMessageAt: ISODate;
  assignedTo?: ID;
  confidential: boolean;
}

/** Message within a conversation. */
export interface Message extends OperationalEntity {
  threadId: ID;
  senderId: ID;
  recipientIds: ID[];
  body: string;
  sentAt: ISODate;
  channel: "portal" | "email" | "sms" | "internal";
  status: "draft" | "queued" | "sent" | "delivered" | "failed" | "read";
  templateId?: ID;
  attachmentIds?: ID[];
  failureReason?: string;
}

/** Reusable notification template. */
export interface CommunicationTemplate extends OperationalEntity {
  name: string;
  channel: "portal" | "email" | "sms" | "internal";
  category: string;
  subject?: string;
  body: string;
  variables: string[];
  locale: string;
  version: number;
  active: boolean;
  updatedBy: ID;
}

/** In-app notification center item. */
export interface Notification extends OperationalEntity {
  recipientId: ID;
  type: string;
  title: string;
  body: string;
  entityType?: string;
  entityId?: ID;
  createdAt: ISODate;
  readAt?: ISODate;
  dismissedAt?: ISODate;
  severity: "info" | "success" | "warning" | "error";
  actionUrl?: string;
}

/** Restricted safeguarding concern. */
export interface SafeguardingConcern extends OperationalEntity {
  studentId: ID;
  reportedBy: ID;
  reportedAt: ISODate;
  category:
    | "disclosure"
    | "observation"
    | "injury"
    | "conduct"
    | "online-safety"
    | "other";
  summary: string;
  immediateRisk: boolean;
  actionsTaken: string[];
  designatedLeadId: ID;
  status: "open" | "monitoring" | "referred" | "closed";
  referredAt?: ISODate;
  closedAt?: ISODate;
  confidentialityNote: string;
}

/** Operational or student incident. */
export interface Incident extends OperationalEntity {
  occurredAt: ISODate;
  location: string;
  studentIds?: ID[];
  tutorIds?: ID[];
  type:
    "injury" | "behavior" | "property" | "technology" | "complaint" | "other";
  severity: "minor" | "moderate" | "major" | "critical";
  description: string;
  immediateAction: string;
  guardianNotifiedAt?: ISODate;
  followUpAt?: ISODate;
  ownerId: ID;
  status: "open" | "investigating" | "resolved" | "closed";
}

/** Managed document and expiry metadata. */
export interface DocumentRecord extends OperationalEntity {
  ownerType:
    "student" | "guardian" | "tutor" | "center" | "invoice" | "contract";
  ownerId: ID;
  name: string;
  category: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: ISODate;
  expiresAt?: ISODate;
  status: "current" | "expiring" | "expired" | "replaced" | "deleted";
  confidential: boolean;
  checksum: string;
}

/** Group class or learning cohort. */
export interface Cohort extends OperationalEntity {
  name: string;
  subject: string;
  yearLevels: string[];
  capacity: number;
  minimumEnrollment: number;
  tutorIds: ID[];
  roomId?: ID;
  startsAt: ISODate;
  endsAt?: ISODate;
  status: "forming" | "active" | "paused" | "completed" | "cancelled";
  pricePerLessonCents: number;
  notes?: string;
}

/** Student membership in a cohort. */
export interface CohortEnrollment extends OperationalEntity {
  cohortId: ID;
  studentId: ID;
  joinedAt: ISODate;
  leftAt?: ISODate;
  status: "invited" | "active" | "paused" | "withdrawn" | "completed";
  packageId?: ID;
  discountId?: ID;
  attendanceTarget: number;
  notes?: string;
}

/** Secure online lesson session metadata. */
export interface OnlineSession extends OperationalEntity {
  lessonId: ID;
  provider: "internal" | "zoom" | "teams" | "meet" | "other";
  joinUrl: string;
  hostUrl?: string;
  meetingCode?: string;
  passcodeHint?: string;
  opensAt: ISODate;
  closesAt: ISODate;
  recordingAllowed: boolean;
  attendanceSync: boolean;
  status: "scheduled" | "open" | "ended" | "cancelled";
}

/** Saved report configuration. */
export interface ReportDefinition extends OperationalEntity {
  name: string;
  category:
    | "learning"
    | "attendance"
    | "finance"
    | "payroll"
    | "operations"
    | "compliance";
  description: string;
  columns: string[];
  filters?: string[];
  groupBy?: string[];
  sortBy?: string[];
  format: "screen" | "csv" | "json";
  ownerId: ID;
  shared: boolean;
  schedule?: string;
  active: boolean;
}

/** Validated data import job. */
export interface ImportJob extends OperationalEntity {
  fileName: string;
  entityType: string;
  startedAt: ISODate;
  completedAt?: ISODate;
  status:
    | "uploaded"
    | "validating"
    | "ready"
    | "importing"
    | "completed"
    | "failed"
    | "cancelled";
  rowCount: number;
  validCount: number;
  errorCount: number;
  warningCount: number;
  errors?: string[];
  createdIds?: ID[];
  actorId: ID;
}

/** Reversible local mutation record. */
export interface UndoRecord extends OperationalEntity {
  actorId: ID;
  action: string;
  entityType: string;
  entityId: ID;
  beforeJson?: string;
  afterJson: string;
  createdAt: ISODate;
  expiresAt: ISODate;
  undoneAt?: ISODate;
  undoActorId?: ID;
  status: "available" | "undone" | "expired" | "blocked";
}

/** Local simulation role. */
export interface RoleDefinition extends OperationalEntity {
  name: string;
  description: string;
  permissionKeys: string[];
  scope: "workspace" | "assigned-students" | "self" | "billing";
  system: boolean;
  active: boolean;
  createdAt: ISODate;
  updatedAt: ISODate;
}

/** Role assignment and scope. */
export interface PermissionGrant extends OperationalEntity {
  principalId: ID;
  principalType: "user" | "guardian" | "tutor";
  roleId: ID;
  scopeIds?: ID[];
  grantedAt: ISODate;
  expiresAt?: ISODate;
  grantedBy: ID;
  status: "active" | "expired" | "revoked";
  revokedAt?: ISODate;
  reason?: string;
}

/** Searchable in-product help content. */
export interface HelpArticle extends OperationalEntity {
  slug: string;
  title: string;
  summary: string;
  body: string;
  category: string;
  keywords: string[];
  audience: string[];
  order: number;
  published: boolean;
  updatedAt: ISODate;
}

/** User onboarding checklist progress. */
export interface OnboardingProgress extends OperationalEntity {
  principalId: ID;
  role: string;
  stepKeys: string[];
  completedStepKeys: string[];
  startedAt: ISODate;
  completedAt?: ISODate;
  dismissedAt?: ISODate;
  version: number;
  lastViewedAt: ISODate;
}

export interface OperationsData {
  enquiry: Enquiry[];
  admissionApplication: AdmissionApplication[];
  trialLesson: TrialLesson[];
  intakeChecklist: IntakeChecklist[];
  learningGoal: LearningGoal[];
  learningPlan: LearningPlan[];
  accommodation: Accommodation[];
  guardianPortalAccess: GuardianPortalAccess[];
  portalAnnouncement: PortalAnnouncement[];
  tutorProfile: TutorProfile[];
  tutorSkill: TutorSkill[];
  tutorCredential: TutorCredential[];
  availabilityException: AvailabilityException[];
  roomProfile: RoomProfile[];
  resource: Resource[];
  resourceBooking: ResourceBooking[];
  recurrenceRule: RecurrenceRule[];
  scheduleSeries: ScheduleSeries[];
  substitutionRequest: SubstitutionRequest[];
  waitlistEntry: WaitlistEntry[];
  cancellationRecord: CancellationRecord[];
  makeupEntitlement: MakeupEntitlement[];
  lessonPlan: LessonPlan[];
  lessonActivity: LessonActivity[];
  learningMaterial: LearningMaterial[];
  homework: Homework[];
  homeworkSubmission: HomeworkSubmission[];
  rubric: Rubric[];
  rubricCriterion: RubricCriterion[];
  assessmentDefinition: AssessmentDefinition[];
  assessmentAttempt: AssessmentAttempt[];
  progressNarrative: ProgressNarrative[];
  creditAccount: CreditAccount[];
  creditTransaction: CreditTransaction[];
  creditFreeze: CreditFreeze[];
  creditTransfer: CreditTransfer[];
  discountRule: DiscountRule[];
  refundRequest: RefundRequest[];
  tutorContract: TutorContract[];
  tutorRateRule: TutorRateRule[];
  payrollRun: PayrollRun[];
  payrollAdjustment: PayrollAdjustment[];
  expense: Expense[];
  messageThread: MessageThread[];
  message: Message[];
  communicationTemplate: CommunicationTemplate[];
  notification: Notification[];
  safeguardingConcern: SafeguardingConcern[];
  incident: Incident[];
  documentRecord: DocumentRecord[];
  cohort: Cohort[];
  cohortEnrollment: CohortEnrollment[];
  onlineSession: OnlineSession[];
  reportDefinition: ReportDefinition[];
  importJob: ImportJob[];
  undoRecord: UndoRecord[];
  roleDefinition: RoleDefinition[];
  permissionGrant: PermissionGrant[];
  helpArticle: HelpArticle[];
  onboardingProgress: OnboardingProgress[];
}

export type OperationalEntityName = keyof OperationsData;
export type AnyOperationalEntity =
  OperationsData[OperationalEntityName][number];
