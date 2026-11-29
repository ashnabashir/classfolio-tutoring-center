export type EntityId = string;
export type IsoDate = string;
export type IsoDateTime = string;
export type CurrencyCode = "GBP" | "USD" | "EUR" | "AUD" | "CAD";
export type Priority = "low" | "normal" | "high" | "urgent";
export type WorkflowStatus =
  | "draft"
  | "open"
  | "pending"
  | "approved"
  | "rejected"
  | "completed"
  | "cancelled";

export interface ContactAddress {
  line1: string;
  line2?: string;
  city: string;
  region?: string;
  postalCode: string;
  country: string;
}

export interface ContactChannel {
  kind: "email" | "sms" | "phone" | "portal";
  value: string;
  verifiedAt?: IsoDateTime;
  preferred: boolean;
  consentGranted: boolean;
}

export interface AuditStamp {
  createdAt: IsoDateTime;
  createdBy: EntityId;
  updatedAt: IsoDateTime;
  updatedBy: EntityId;
  revision: number;
}

export interface Attachment {
  id: EntityId;
  name: string;
  mediaType: string;
  sizeBytes: number;
  checksum: string;
  uploadedAt: IsoDateTime;
  uploadedBy: EntityId;
  classification: "general" | "financial" | "academic" | "restricted";
}

export interface TimelineEntry {
  id: EntityId;
  occurredAt: IsoDateTime;
  actorId: EntityId;
  category: string;
  summary: string;
  detail?: string;
  relatedEntityId?: EntityId;
}

export interface TaskItem {
  id: EntityId;
  title: string;
  description?: string;
  ownerId: EntityId;
  dueAt?: IsoDateTime;
  priority: Priority;
  status: "todo" | "doing" | "blocked" | "done";
  completedAt?: IsoDateTime;
  blockedReason?: string;
  tags: string[];
}

export type AdmissionStage =
  | "enquiry"
  | "contacted"
  | "consultation"
  | "assessment"
  | "offer"
  | "enrolled"
  | "waitlisted"
  | "declined"
  | "withdrawn";

export interface AdmissionContact {
  id: EntityId;
  candidateId: EntityId;
  direction: "inbound" | "outbound";
  channel: ContactChannel["kind"];
  occurredAt: IsoDateTime;
  staffId: EntityId;
  subject: string;
  outcome: string;
  nextAction?: string;
  nextActionAt?: IsoDateTime;
}

export interface AdmissionRequirement {
  id: EntityId;
  label: string;
  category: "identity" | "consent" | "academic" | "medical" | "payment";
  required: boolean;
  status: "missing" | "requested" | "received" | "verified" | "waived";
  receivedAt?: IsoDateTime;
  verifiedBy?: EntityId;
  note?: string;
}

export interface AdmissionOpportunity {
  id: EntityId;
  studentName: string;
  guardianName: string;
  guardianId?: EntityId;
  dateOfBirth?: IsoDate;
  yearLevel: string;
  schoolName?: string;
  subjects: string[];
  goals: string[];
  supportNeeds: string[];
  channels: ContactChannel[];
  address?: ContactAddress;
  source: string;
  campaign?: string;
  stage: AdmissionStage;
  ownerId: EntityId;
  probability: number;
  expectedMonthlyValueCents: number;
  currency: CurrencyCode;
  preferredStartDate?: IsoDate;
  consultationAt?: IsoDateTime;
  assessmentId?: EntityId;
  learningPlanId?: EntityId;
  packageId?: EntityId;
  lossReason?: string;
  requirements: AdmissionRequirement[];
  contacts: AdmissionContact[];
  tasks: TaskItem[];
  timeline: TimelineEntry[];
  attachments: Attachment[];
  tags: string[];
  audit: AuditStamp;
}

export type AssessmentKind =
  | "diagnostic"
  | "baseline"
  | "formative"
  | "summative"
  | "mock"
  | "standardised";

export interface AssessmentDomain {
  id: EntityId;
  name: string;
  maximumScore: number;
  score?: number;
  percentage?: number;
  band?: string;
  confidence: "low" | "medium" | "high";
  observation?: string;
  misconceptionCodes: string[];
}

export interface AssessmentAdjustment {
  id: EntityId;
  name: string;
  description: string;
  approvedBy?: EntityId;
  approvedAt?: IsoDateTime;
  used: boolean;
}

export interface AssessmentRecord {
  id: EntityId;
  studentId: EntityId;
  title: string;
  subject: string;
  kind: AssessmentKind;
  provider?: string;
  framework?: string;
  scheduledAt: IsoDateTime;
  startedAt?: IsoDateTime;
  completedAt?: IsoDateTime;
  tutorId: EntityId;
  roomId?: EntityId;
  durationMinutes: number;
  status: "scheduled" | "in-progress" | "scored" | "moderated" | "published";
  domains: AssessmentDomain[];
  adjustments: AssessmentAdjustment[];
  rawScore?: number;
  maximumScore?: number;
  percentage?: number;
  grade?: string;
  standardisedScore?: number;
  percentile?: number;
  strengths: string[];
  developmentAreas: string[];
  recommendations: string[];
  evidenceAttachmentIds: EntityId[];
  moderatedBy?: EntityId;
  moderatedAt?: IsoDateTime;
  publishedAt?: IsoDateTime;
  guardianAcknowledgedAt?: IsoDateTime;
  audit: AuditStamp;
}

export interface LearningObjective {
  id: EntityId;
  title: string;
  description: string;
  subject: string;
  baseline: number;
  target: number;
  current: number;
  unit: string;
  dueDate: IsoDate;
  status: "planned" | "active" | "achieved" | "paused" | "closed";
  measurementMethod: string;
  evidenceIds: EntityId[];
  reviewNotes: string[];
}

export interface LearningStrategy {
  id: EntityId;
  title: string;
  rationale: string;
  instructions: string;
  frequency: string;
  ownerId: EntityId;
  reviewDate: IsoDate;
  effectiveness?: "unknown" | "limited" | "effective" | "highly-effective";
}

export interface LearningPlan {
  id: EntityId;
  studentId: EntityId;
  title: string;
  version: number;
  status: "draft" | "awaiting-consent" | "active" | "under-review" | "closed";
  ownerId: EntityId;
  startDate: IsoDate;
  reviewDate: IsoDate;
  endDate?: IsoDate;
  studentVoice: string;
  guardianPriorities: string[];
  strengths: string[];
  barriers: string[];
  accommodations: string[];
  objectives: LearningObjective[];
  strategies: LearningStrategy[];
  assessmentIds: EntityId[];
  interventionIds: EntityId[];
  tutorIds: EntityId[];
  guardianConsentAt?: IsoDateTime;
  guardianConsentBy?: EntityId;
  reviewHistory: TimelineEntry[];
  audit: AuditStamp;
}

export type PortalThreadCategory =
  | "general"
  | "attendance"
  | "learning"
  | "billing"
  | "schedule"
  | "safeguarding";

export interface PortalRecipient {
  personId: EntityId;
  displayName: string;
  role: "guardian" | "student" | "tutor" | "manager";
  readAt?: IsoDateTime;
  archivedAt?: IsoDateTime;
}

export interface PortalMessage {
  id: EntityId;
  threadId: EntityId;
  authorId: EntityId;
  authorName: string;
  sentAt: IsoDateTime;
  body: string;
  attachmentIds: EntityId[];
  recipients: PortalRecipient[];
  editedAt?: IsoDateTime;
  withdrawnAt?: IsoDateTime;
}

export interface PortalThread {
  id: EntityId;
  subject: string;
  category: PortalThreadCategory;
  studentId?: EntityId;
  guardianIds: EntityId[];
  tutorIds: EntityId[];
  managerIds: EntityId[];
  status: "open" | "waiting-family" | "waiting-centre" | "resolved" | "closed";
  priority: Priority;
  sensitive: boolean;
  messages: PortalMessage[];
  tags: string[];
  lastMessageAt?: IsoDateTime;
  responseDueAt?: IsoDateTime;
  resolvedAt?: IsoDateTime;
  audit: AuditStamp;
}

export interface CommunicationPreference {
  personId: EntityId;
  locale: string;
  timezone: string;
  preferredChannel: ContactChannel["kind"];
  quietHoursStart?: string;
  quietHoursEnd?: string;
  billingMessages: boolean;
  learningUpdates: boolean;
  attendanceAlerts: boolean;
  marketingMessages: boolean;
  emergencyMessages: boolean;
  updatedAt: IsoDateTime;
}

export type ResourceKind =
  | "classroom"
  | "meeting-room"
  | "device"
  | "equipment"
  | "vehicle"
  | "online-room";

export interface OpeningPeriod {
  weekday: number;
  opensAt: string;
  closesAt: string;
}

export interface ResourceDefinition {
  id: EntityId;
  name: string;
  kind: ResourceKind;
  siteId: EntityId;
  capacity: number;
  features: string[];
  accessibilityFeatures: string[];
  openingPeriods: OpeningPeriod[];
  turnaroundMinutes: number;
  hourlyCostCents?: number;
  active: boolean;
  unavailableFrom?: IsoDateTime;
  unavailableUntil?: IsoDateTime;
  unavailableReason?: string;
  audit: AuditStamp;
}

export interface ResourceBooking {
  id: EntityId;
  resourceId: EntityId;
  sessionId?: EntityId;
  title: string;
  startsAt: IsoDateTime;
  endsAt: IsoDateTime;
  setupStartsAt?: IsoDateTime;
  cleanupEndsAt?: IsoDateTime;
  attendeeCount: number;
  requiredFeatures: string[];
  requestedBy: EntityId;
  approvedBy?: EntityId;
  status: "tentative" | "confirmed" | "checked-in" | "completed" | "cancelled";
  recurrenceId?: EntityId;
  notes?: string;
  audit: AuditStamp;
}

export interface TutorSkill {
  subject: string;
  yearLevels: string[];
  proficiency: "developing" | "competent" | "expert";
  verifiedAt?: IsoDateTime;
}

export interface TutorAvailability {
  weekday: number;
  startsAt: string;
  endsAt: string;
  siteIds: EntityId[];
  online: boolean;
}

export interface TutorProfile {
  id: EntityId;
  displayName: string;
  active: boolean;
  skills: TutorSkill[];
  availability: TutorAvailability[];
  maximumWeeklyMinutes: number;
  scheduledWeeklyMinutes: number;
  travelRadiusKm: number;
  siteIds: EntityId[];
  onlineEnabled: boolean;
  safeguardingClearedUntil?: IsoDate;
  firstAidUntil?: IsoDate;
  reliabilityScore: number;
  substituteOptIn: boolean;
}

export interface CoverageRequirement {
  subject: string;
  yearLevel: string;
  siteId?: EntityId;
  online: boolean;
  safeguardingRequired: boolean;
  firstAidRequired: boolean;
  requiredSkills: string[];
}

export interface SubstituteCandidate {
  tutorId: EntityId;
  score: number;
  reasons: string[];
  warnings: string[];
  available: boolean;
  travelMinutes?: number;
  incrementalCostCents?: number;
  contactedAt?: IsoDateTime;
  response: "not-contacted" | "pending" | "accepted" | "declined";
}

export interface CoverageRequest {
  id: EntityId;
  sessionId: EntityId;
  absentTutorId: EntityId;
  startsAt: IsoDateTime;
  endsAt: IsoDateTime;
  reason: string;
  noticeMinutes: number;
  priority: Priority;
  requirement: CoverageRequirement;
  candidates: SubstituteCandidate[];
  assignedTutorId?: EntityId;
  assignedAt?: IsoDateTime;
  assignedBy?: EntityId;
  status: "open" | "contacting" | "covered" | "uncovered" | "cancelled";
  familyNotifiedAt?: IsoDateTime;
  audit: AuditStamp;
}

export interface PackageEntitlement {
  subject?: string;
  sessionType: string;
  minutesPerCredit: number;
  totalCredits: number;
  usedCredits: number;
  reservedCredits: number;
  expiresAt: IsoDateTime;
}

export interface StudentPackage {
  id: EntityId;
  studentId: EntityId;
  guardianId: EntityId;
  name: string;
  currency: CurrencyCode;
  purchasePriceCents: number;
  listPriceCents: number;
  entitlements: PackageEntitlement[];
  autoRenew: boolean;
  renewalNoticeDays: number;
  nextRenewalAt?: IsoDateTime;
  paymentMethodId?: EntityId;
  status:
    "pending" | "active" | "paused" | "exhausted" | "expired" | "cancelled";
  salesOwnerId?: EntityId;
  audit: AuditStamp;
}

export interface DiscountApproval {
  id: EntityId;
  packageId?: EntityId;
  guardianId: EntityId;
  studentId: EntityId;
  requestedBy: EntityId;
  requestedAt: IsoDateTime;
  reason: string;
  discountKind: "percentage" | "fixed" | "complimentary-credit";
  value: number;
  listPriceCents: number;
  finalPriceCents: number;
  marginBeforePercent: number;
  marginAfterPercent: number;
  policyLimit: number;
  requiredApproverRole: "team-lead" | "manager" | "director";
  decidedBy?: EntityId;
  decidedAt?: IsoDateTime;
  decisionNote?: string;
  status: "pending" | "approved" | "rejected" | "expired" | "withdrawn";
  audit: AuditStamp;
}

export interface RenewalOpportunity {
  id: EntityId;
  packageId: EntityId;
  studentId: EntityId;
  guardianId: EntityId;
  dueAt: IsoDateTime;
  recommendedPackageName: string;
  recommendedPriceCents: number;
  currency: CurrencyCode;
  remainingCredits: number;
  usagePercent: number;
  attendancePercent: number;
  progressSummary: string;
  ownerId: EntityId;
  stage: "upcoming" | "contacted" | "negotiating" | "renewed" | "declined";
  contactTaskIds: EntityId[];
  discountApprovalId?: EntityId;
  renewedPackageId?: EntityId;
  audit: AuditStamp;
}

export type SafeguardingConcernType =
  | "disclosure"
  | "observation"
  | "online-safety"
  | "attendance"
  | "conduct"
  | "medical"
  | "other";

export interface SafeguardingAction {
  id: EntityId;
  title: string;
  detail: string;
  ownerId: EntityId;
  dueAt?: IsoDateTime;
  completedAt?: IsoDateTime;
  outcome?: string;
  externalReference?: string;
}

export interface SafeguardingAccess {
  actorId: EntityId;
  accessedAt: IsoDateTime;
  purpose: string;
  action: "viewed" | "updated" | "exported" | "shared";
}

export interface SafeguardingCase {
  id: EntityId;
  reference: string;
  studentId: EntityId;
  concernType: SafeguardingConcernType;
  reportedAt: IsoDateTime;
  reportedBy: EntityId;
  receivedBy: EntityId;
  factualAccount: string;
  immediateRisk: boolean;
  emergencyActionTaken?: string;
  riskLevel: "low" | "medium" | "high" | "critical";
  designatedLeadId: EntityId;
  deputyLeadId?: EntityId;
  status: "new" | "triage" | "monitoring" | "referred" | "closed";
  referralAgency?: string;
  referralAt?: IsoDateTime;
  referralReference?: string;
  reviewAt?: IsoDateTime;
  closedAt?: IsoDateTime;
  closureReason?: string;
  actions: SafeguardingAction[];
  chronology: TimelineEntry[];
  attachmentIds: EntityId[];
  authorisedViewerIds: EntityId[];
  accessLog: SafeguardingAccess[];
  retentionUntil: IsoDate;
  audit: AuditStamp;
}

export type PayrollExceptionKind =
  | "missing-timesheet"
  | "session-mismatch"
  | "rate-mismatch"
  | "overtime"
  | "late-cancellation"
  | "travel"
  | "bonus"
  | "deduction"
  | "duplicate";

export interface PayrollEvidence {
  id: EntityId;
  label: string;
  source: "timesheet" | "session" | "contract" | "manager" | "attachment";
  referenceId: EntityId;
  amountCents?: number;
  minutes?: number;
  capturedAt: IsoDateTime;
}

export interface PayrollException {
  id: EntityId;
  payrollPeriodId: EntityId;
  tutorId: EntityId;
  kind: PayrollExceptionKind;
  detectedAt: IsoDateTime;
  detectedBy: "system" | EntityId;
  description: string;
  expectedAmountCents?: number;
  actualAmountCents?: number;
  varianceCents: number;
  expectedMinutes?: number;
  actualMinutes?: number;
  status: "open" | "investigating" | "awaiting-tutor" | "resolved" | "waived";
  severity: "information" | "warning" | "blocking";
  ownerId?: EntityId;
  tutorResponse?: string;
  resolution?: string;
  adjustmentCents?: number;
  resolvedBy?: EntityId;
  resolvedAt?: IsoDateTime;
  evidence: PayrollEvidence[];
  timeline: TimelineEntry[];
  audit: AuditStamp;
}

export interface InterventionSession {
  id: EntityId;
  interventionId: EntityId;
  occurredAt: IsoDateTime;
  tutorId: EntityId;
  durationMinutes: number;
  attendance: "present" | "late" | "absent" | "cancelled";
  activity: string;
  observation: string;
  measureValue?: number;
  evidenceIds: EntityId[];
}

export interface AcademicIntervention {
  id: EntityId;
  studentId: EntityId;
  learningPlanId?: EntityId;
  title: string;
  subject: string;
  reason: string;
  tier: 1 | 2 | 3;
  priority: Priority;
  ownerId: EntityId;
  tutorIds: EntityId[];
  startDate: IsoDate;
  plannedEndDate: IsoDate;
  reviewDate: IsoDate;
  baselineMeasure: number;
  targetMeasure: number;
  currentMeasure: number;
  measureUnit: string;
  frequencyPerWeek: number;
  plannedMinutesPerSession: number;
  status:
    "proposed" | "active" | "review" | "successful" | "escalated" | "closed";
  entryCriteria: string[];
  exitCriteria: string[];
  strategies: string[];
  sessionRecords: InterventionSession[];
  assessmentIds: EntityId[];
  guardianNotifiedAt?: IsoDateTime;
  studentVoice?: string;
  reviewOutcome?: string;
  nextTier?: 1 | 2 | 3;
  audit: AuditStamp;
}

export interface MetricValue {
  key: string;
  label: string;
  value: number;
  unit: "count" | "percent" | "currency" | "minutes" | "days" | "score";
  previousValue?: number;
  targetValue?: number;
  trend: "up" | "down" | "flat" | "unknown";
  favourableDirection: "up" | "down";
  status: "good" | "watch" | "risk" | "unknown";
}

export interface AnalyticsSlice {
  key: string;
  label: string;
  value: number;
  share: number;
  colour?: string;
}

export interface AnalyticsSeriesPoint {
  period: string;
  value: number;
  comparison?: number;
  target?: number;
}

export interface ManagementAlert {
  id: EntityId;
  category:
    | "admissions"
    | "learning"
    | "communications"
    | "scheduling"
    | "coverage"
    | "commercial"
    | "safeguarding"
    | "payroll";
  severity: "information" | "warning" | "critical";
  title: string;
  detail: string;
  entityId?: EntityId;
  ownerId?: EntityId;
  dueAt?: IsoDateTime;
  createdAt: IsoDateTime;
  acknowledgedAt?: IsoDateTime;
  acknowledgedBy?: EntityId;
}

export interface ManagementSnapshot {
  generatedAt: IsoDateTime;
  periodStart: IsoDate;
  periodEnd: IsoDate;
  metrics: MetricValue[];
  admissionPipeline: AnalyticsSlice[];
  interventionOutcomes: AnalyticsSlice[];
  roomUtilisation: AnalyticsSeriesPoint[];
  revenueForecast: AnalyticsSeriesPoint[];
  tutorCapacity: AnalyticsSeriesPoint[];
  alerts: ManagementAlert[];
}

export interface CommandCenterData {
  schemaVersion: 1;
  updatedAt: IsoDateTime;
  admissions: AdmissionOpportunity[];
  assessments: AssessmentRecord[];
  learningPlans: LearningPlan[];
  portalThreads: PortalThread[];
  communicationPreferences: CommunicationPreference[];
  resources: ResourceDefinition[];
  resourceBookings: ResourceBooking[];
  tutors: TutorProfile[];
  coverageRequests: CoverageRequest[];
  packages: StudentPackage[];
  discountApprovals: DiscountApproval[];
  renewals: RenewalOpportunity[];
  safeguardingCases: SafeguardingCase[];
  payrollExceptions: PayrollException[];
  interventions: AcademicIntervention[];
}

export type CommandCollection = {
  [K in keyof CommandCenterData]: CommandCenterData[K] extends unknown[]
    ? K
    : never;
}[keyof CommandCenterData];

export type CommandEntity<K extends CommandCollection> =
  CommandCenterData[K] extends (infer Entity)[] ? Entity : never;

export interface CommandCenterState {
  data: CommandCenterData;
  revision: number;
  lastSavedAt?: IsoDateTime;
}

export interface ValidationIssue {
  path: string;
  code: string;
  message: string;
  severity: "error" | "warning";
}

export interface ValidationResult {
  valid: boolean;
  issues: ValidationIssue[];
}
