export type StudioWorkflow =
  | "enquiry"
  | "admission"
  | "learning-plan"
  | "accommodation"
  | "guardian-portal"
  | "tutor-compliance"
  | "room-booking"
  | "resource-loan"
  | "recurring-series"
  | "substitution"
  | "waitlist"
  | "cancellation"
  | "makeup"
  | "lesson-plan"
  | "homework"
  | "rubric"
  | "assessment"
  | "progress-report"
  | "credit-freeze"
  | "credit-transfer"
  | "refund"
  | "discount"
  | "contract"
  | "timesheet"
  | "payroll"
  | "expense"
  | "message"
  | "notification"
  | "safeguarding"
  | "incident"
  | "document"
  | "cohort"
  | "online-session"
  | "report"
  | "import"
  | "audit-undo"
  | "permission"
  | "backup"
  | "onboarding"
  | "help";
export type StudioRole =
  | "owner"
  | "administrator"
  | "academic-lead"
  | "safeguarding-lead"
  | "finance"
  | "tutor"
  | "guardian"
  | "student";
export interface TransitionRule {
  from: string;
  to: string;
  roles: StudioRole[];
  approval?: StudioRole;
  reasonRequired?: boolean;
  irreversible?: boolean;
}
export interface WorkflowPolicy {
  workflow: StudioWorkflow;
  title: string;
  owner: StudioRole;
  viewRoles: StudioRole[];
  editRoles: StudioRole[];
  serviceLevelHours: number;
  retentionDays: number;
  sensitive: boolean;
  exportable: boolean;
  transitions: TransitionRule[];
  blockers: string[];
  notifications: string[];
  auditEvents: string[];
  help: string;
}
const staff: StudioRole[] = ["owner", "administrator"];
const academics: StudioRole[] = ["owner", "administrator", "academic-lead"];
const finance: StudioRole[] = ["owner", "administrator", "finance"];
const safety: StudioRole[] = ["owner", "safeguarding-lead"];
export const workflowPolicies: WorkflowPolicy[] = [
  {
    workflow: "enquiry",
    title: "Enquiry pipeline",
    owner: "administrator",
    viewRoles: [...staff, "academic-lead"],
    editRoles: staff,
    serviceLevelHours: 24,
    retentionDays: 730,
    sensitive: false,
    exportable: true,
    transitions: [
      { from: "new", to: "contacted", roles: staff },
      { from: "contacted", to: "qualified", roles: staff },
      { from: "qualified", to: "trial-booked", roles: staff },
      {
        from: "qualified",
        to: "waitlisted",
        roles: staff,
        reasonRequired: true,
      },
      { from: "trial-booked", to: "converted", roles: staff },
      { from: "new", to: "closed", roles: staff, reasonRequired: true },
    ],
    blockers: [
      "Missing guardian contact route",
      "No requested subject or year level",
    ],
    notifications: [
      "Assign enquiry owner",
      "Remind owner before next action",
      "Confirm trial booking",
    ],
    auditEvents: [
      "enquiry.created",
      "enquiry.assigned",
      "enquiry.converted",
      "enquiry.closed",
    ],
    help: "Capture only the minimum information needed before consent and enrollment.",
  },
  {
    workflow: "admission",
    title: "Admission review",
    owner: "academic-lead",
    viewRoles: [...academics, "guardian"],
    editRoles: academics,
    serviceLevelHours: 72,
    retentionDays: 2555,
    sensitive: true,
    exportable: false,
    transitions: [
      { from: "draft", to: "submitted", roles: ["guardian", "administrator"] },
      { from: "submitted", to: "reviewing", roles: academics },
      {
        from: "reviewing",
        to: "accepted",
        roles: academics,
        approval: "academic-lead",
        reasonRequired: true,
      },
      {
        from: "reviewing",
        to: "declined",
        roles: academics,
        approval: "academic-lead",
        reasonRequired: true,
      },
      {
        from: "submitted",
        to: "withdrawn",
        roles: ["guardian", "administrator"],
        reasonRequired: true,
      },
    ],
    blockers: [
      "Required consents incomplete",
      "Learning needs not reviewed",
      "Billing contact not verified",
    ],
    notifications: [
      "Acknowledge submission",
      "Notify assigned reviewer",
      "Send decision privately",
    ],
    auditEvents: [
      "admission.submitted",
      "admission.reviewed",
      "admission.decided",
    ],
    help: "Record evidence for the decision without collecting unnecessary protected information.",
  },
  {
    workflow: "learning-plan",
    title: "Individual learning plan",
    owner: "academic-lead",
    viewRoles: [...academics, "tutor", "guardian", "student"],
    editRoles: academics,
    serviceLevelHours: 120,
    retentionDays: 2555,
    sensitive: true,
    exportable: true,
    transitions: [
      {
        from: "draft",
        to: "active",
        roles: academics,
        approval: "academic-lead",
      },
      {
        from: "active",
        to: "superseded",
        roles: academics,
        reasonRequired: true,
      },
      {
        from: "active",
        to: "completed",
        roles: academics,
        reasonRequired: true,
      },
    ],
    blockers: [
      "No measurable goals",
      "Review date is missing",
      "Strategies do not address identified needs",
    ],
    notifications: [
      "Invite guardian review",
      "Remind owner before review date",
      "Notify assigned tutors of approved changes",
    ],
    auditEvents: [
      "plan.created",
      "plan.approved",
      "plan.reviewed",
      "plan.superseded",
    ],
    help: "Use observable goals, student voice, strengths, needs, and review dates.",
  },
  {
    workflow: "accommodation",
    title: "Learning accommodations",
    owner: "academic-lead",
    viewRoles: [...academics, "tutor"],
    editRoles: academics,
    serviceLevelHours: 24,
    retentionDays: 2555,
    sensitive: true,
    exportable: false,
    transitions: [
      {
        from: "proposed",
        to: "active",
        roles: academics,
        approval: "academic-lead",
      },
      { from: "active", to: "review", roles: academics },
      { from: "review", to: "active", roles: academics },
      { from: "active", to: "ended", roles: academics, reasonRequired: true },
    ],
    blockers: [
      "Authorization source missing",
      "No review date",
      "Assigned tutors have not acknowledged",
    ],
    notifications: [
      "Alert assigned tutors",
      "Request acknowledgement",
      "Schedule review reminder",
    ],
    auditEvents: [
      "accommodation.proposed",
      "accommodation.activated",
      "accommodation.acknowledged",
      "accommodation.ended",
    ],
    help: "Describe the classroom adjustment, not a diagnosis, and restrict access.",
  },
  {
    workflow: "guardian-portal",
    title: "Guardian portal access",
    owner: "administrator",
    viewRoles: [...staff, "guardian"],
    editRoles: staff,
    serviceLevelHours: 24,
    retentionDays: 365,
    sensitive: true,
    exportable: false,
    transitions: [
      { from: "invited", to: "active", roles: ["guardian", "administrator"] },
      { from: "active", to: "suspended", roles: staff, reasonRequired: true },
      { from: "suspended", to: "active", roles: staff, reasonRequired: true },
      {
        from: "active",
        to: "revoked",
        roles: staff,
        approval: "owner",
        reasonRequired: true,
      },
    ],
    blockers: [
      "Guardian identity not verified",
      "Student scope is empty",
      "Access exceeds guardian relationship",
    ],
    notifications: [
      "Send invitation",
      "Warn before invitation expiry",
      "Confirm access change",
    ],
    auditEvents: [
      "portal.invited",
      "portal.activated",
      "portal.scope_changed",
      "portal.revoked",
    ],
    help: "Scope access to linked students and grant billing, grades, attendance, and messaging separately.",
  },
  {
    workflow: "tutor-compliance",
    title: "Tutor compliance",
    owner: "administrator",
    viewRoles: [...staff, "academic-lead", "safeguarding-lead", "tutor"],
    editRoles: [...staff, "safeguarding-lead"],
    serviceLevelHours: 48,
    retentionDays: 2555,
    sensitive: true,
    exportable: false,
    transitions: [
      {
        from: "pending",
        to: "valid",
        roles: staff,
        approval: "safeguarding-lead",
      },
      { from: "valid", to: "expiring", roles: staff },
      { from: "expiring", to: "expired", roles: staff },
      { from: "pending", to: "rejected", roles: staff, reasonRequired: true },
    ],
    blockers: [
      "Verification evidence missing",
      "Expiry precedes issue date",
      "Required background check not current",
    ],
    notifications: [
      "Request missing evidence",
      "Warn at 60, 30, and 7 days",
      "Block assignment after expiry",
    ],
    auditEvents: [
      "credential.uploaded",
      "credential.verified",
      "credential.expiring",
      "credential.expired",
    ],
    help: "Never expose identity documents in generic lists or exports.",
  },
  {
    workflow: "room-booking",
    title: "Room scheduling",
    owner: "administrator",
    viewRoles: [...staff, "academic-lead", "tutor"],
    editRoles: staff,
    serviceLevelHours: 4,
    retentionDays: 365,
    sensitive: false,
    exportable: true,
    transitions: [
      { from: "draft", to: "reserved", roles: staff },
      { from: "reserved", to: "in-use", roles: [...staff, "tutor"] },
      { from: "in-use", to: "complete", roles: [...staff, "tutor"] },
      { from: "reserved", to: "cancelled", roles: staff, reasonRequired: true },
    ],
    blockers: [
      "Overlapping room reservation",
      "Class exceeds room capacity",
      "Room unavailable during turnaround window",
      "Required accessibility feature absent",
    ],
    notifications: [
      "Confirm room assignment",
      "Warn on capacity change",
      "Notify affected lessons of room change",
    ],
    auditEvents: ["room.reserved", "room.changed", "room.cancelled"],
    help: "Check capacity, operating hours, accessibility, features, and turnaround buffers.",
  },
  {
    workflow: "resource-loan",
    title: "Resource checkout",
    owner: "administrator",
    viewRoles: [...staff, "tutor"],
    editRoles: [...staff, "tutor"],
    serviceLevelHours: 8,
    retentionDays: 730,
    sensitive: false,
    exportable: true,
    transitions: [
      { from: "reserved", to: "checked-out", roles: [...staff, "tutor"] },
      { from: "checked-out", to: "returned", roles: [...staff, "tutor"] },
      { from: "checked-out", to: "lost", roles: staff, reasonRequired: true },
      { from: "reserved", to: "cancelled", roles: [...staff, "tutor"] },
    ],
    blockers: [
      "Requested quantity exceeds stock",
      "Resource already reserved",
      "Resource condition is repair or retired",
    ],
    notifications: [
      "Confirm checkout",
      "Remind before lesson end",
      "Escalate overdue or lost resources",
    ],
    auditEvents: [
      "resource.reserved",
      "resource.checked_out",
      "resource.returned",
      "resource.lost",
    ],
    help: "Reserve quantities for the lesson window and record condition when returned.",
  },
  {
    workflow: "recurring-series",
    title: "Recurring timetable series",
    owner: "administrator",
    viewRoles: [...staff, "academic-lead", "tutor", "guardian"],
    editRoles: staff,
    serviceLevelHours: 24,
    retentionDays: 730,
    sensitive: false,
    exportable: true,
    transitions: [
      { from: "draft", to: "active", roles: staff },
      { from: "active", to: "paused", roles: staff, reasonRequired: true },
      { from: "paused", to: "active", roles: staff },
      { from: "active", to: "ended", roles: staff, reasonRequired: true },
    ],
    blockers: [
      "Recurrence has no end or limit",
      "Generated occurrence conflicts",
      "Package lacks reservable credits",
      "Tutor availability exception applies",
    ],
    notifications: [
      "Send series confirmation",
      "Summarize skipped conflicts",
      "Warn before expansion horizon ends",
    ],
    auditEvents: [
      "series.created",
      "series.expanded",
      "series.paused",
      "series.ended",
    ],
    help: "Expand only through a bounded horizon and preserve overrides on individual occurrences.",
  },
  {
    workflow: "substitution",
    title: "Tutor substitution",
    owner: "academic-lead",
    viewRoles: [...academics, "tutor", "guardian"],
    editRoles: academics,
    serviceLevelHours: 4,
    retentionDays: 730,
    sensitive: false,
    exportable: true,
    transitions: [
      { from: "open", to: "offered", roles: academics },
      { from: "offered", to: "accepted", roles: ["tutor"] },
      {
        from: "offered",
        to: "declined",
        roles: ["tutor"],
        reasonRequired: true,
      },
      { from: "open", to: "cancelled", roles: academics, reasonRequired: true },
    ],
    blockers: [
      "Replacement lacks subject or year skill",
      "Replacement has a conflict",
      "Credential expires before lesson",
      "Guardian restriction excludes tutor",
    ],
    notifications: [
      "Offer replacement privately",
      "Escalate before response deadline",
      "Notify family after acceptance",
    ],
    auditEvents: [
      "substitution.requested",
      "substitution.offered",
      "substitution.accepted",
      "substitution.cancelled",
    ],
    help: "Rank replacements by skill, availability, compliance, continuity, and workload.",
  },
  {
    workflow: "waitlist",
    title: "Lesson waitlist",
    owner: "administrator",
    viewRoles: [...staff, "academic-lead", "guardian"],
    editRoles: staff,
    serviceLevelHours: 48,
    retentionDays: 730,
    sensitive: false,
    exportable: true,
    transitions: [
      { from: "waiting", to: "offered", roles: staff },
      { from: "offered", to: "accepted", roles: ["guardian", "administrator"] },
      { from: "offered", to: "expired", roles: staff },
      {
        from: "waiting",
        to: "withdrawn",
        roles: ["guardian", "administrator"],
      },
    ],
    blockers: [
      "No matching availability window",
      "Offer exceeds maximum price",
      "Student already booked",
      "Capacity no longer available",
    ],
    notifications: [
      "Send offer with deadline",
      "Remind before expiry",
      "Notify next candidate after expiry",
    ],
    auditEvents: [
      "waitlist.joined",
      "waitlist.prioritized",
      "waitlist.offered",
      "waitlist.accepted",
    ],
    help: "Use transparent priority and suitability rules; never prioritize by protected traits.",
  },
  {
    workflow: "cancellation",
    title: "Lesson cancellation",
    owner: "administrator",
    viewRoles: [...staff, "tutor", "guardian", "finance"],
    editRoles: staff,
    serviceLevelHours: 4,
    retentionDays: 2555,
    sensitive: false,
    exportable: true,
    transitions: [
      { from: "requested", to: "assessed", roles: staff },
      { from: "assessed", to: "charged", roles: [...staff, "finance"] },
      {
        from: "assessed",
        to: "waived",
        roles: staff,
        approval: "owner",
        reasonRequired: true,
      },
      { from: "assessed", to: "makeup-issued", roles: staff },
    ],
    blockers: [
      "Notice period not calculated",
      "Package transaction missing",
      "Waiver lacks approver",
    ],
    notifications: [
      "Confirm cancellation outcome",
      "Notify tutor of schedule change",
      "Send credit or charge receipt",
    ],
    auditEvents: [
      "cancellation.requested",
      "cancellation.assessed",
      "cancellation.waived",
    ],
    help: "Calculate notice from the actual cancellation time and preserve the applied policy version.",
  },
  {
    workflow: "makeup",
    title: "Makeup entitlement",
    owner: "administrator",
    viewRoles: [...staff, "guardian", "finance"],
    editRoles: staff,
    serviceLevelHours: 24,
    retentionDays: 730,
    sensitive: false,
    exportable: true,
    transitions: [
      { from: "available", to: "reserved", roles: [...staff, "guardian"] },
      { from: "reserved", to: "used", roles: staff },
      { from: "reserved", to: "available", roles: staff },
      { from: "available", to: "expired", roles: staff },
      { from: "available", to: "void", roles: staff, reasonRequired: true },
    ],
    blockers: [
      "Source cancellation is ineligible",
      "Entitlement expired",
      "Reservation exceeds entitlement",
    ],
    notifications: [
      "Confirm entitlement",
      "Warn before expiry",
      "Confirm reservation or release",
    ],
    auditEvents: [
      "makeup.issued",
      "makeup.reserved",
      "makeup.used",
      "makeup.expired",
    ],
    help: "Keep makeup entitlements distinct from purchased package credits.",
  },
  {
    workflow: "lesson-plan",
    title: "Lesson planning",
    owner: "tutor",
    viewRoles: [...academics, "tutor"],
    editRoles: [...academics, "tutor"],
    serviceLevelHours: 24,
    retentionDays: 2555,
    sensitive: false,
    exportable: true,
    transitions: [
      { from: "draft", to: "ready", roles: ["tutor"] },
      { from: "ready", to: "delivered", roles: ["tutor"] },
      { from: "delivered", to: "reflected", roles: ["tutor"] },
      { from: "ready", to: "draft", roles: ["tutor"], reasonRequired: true },
    ],
    blockers: [
      "No measurable objective",
      "Activity time exceeds lesson duration",
      "Accommodation strategy missing",
      "Assessment approach absent",
    ],
    notifications: [
      "Remind tutor before lesson",
      "Alert academic lead to missing plan",
      "Prompt reflection after lesson",
    ],
    auditEvents: [
      "plan.drafted",
      "plan.ready",
      "plan.delivered",
      "plan.reflected",
    ],
    help: "Align objective, activity, differentiation, evidence, homework, and reflection.",
  },
  {
    workflow: "homework",
    title: "Homework workflow",
    owner: "tutor",
    viewRoles: [...academics, "tutor", "guardian", "student"],
    editRoles: [...academics, "tutor"],
    serviceLevelHours: 48,
    retentionDays: 2555,
    sensitive: false,
    exportable: true,
    transitions: [
      { from: "draft", to: "assigned", roles: ["tutor"] },
      { from: "assigned", to: "closed", roles: ["tutor"] },
      {
        from: "assigned",
        to: "cancelled",
        roles: ["tutor"],
        reasonRequired: true,
      },
    ],
    blockers: [
      "Instructions or due date missing",
      "Estimated time exceeds policy",
      "Material access unavailable",
    ],
    notifications: [
      "Notify student and guardian",
      "Remind before due date",
      "Notify tutor on submission",
    ],
    auditEvents: [
      "homework.assigned",
      "homework.submitted",
      "homework.marked",
      "homework.closed",
    ],
    help: "Set clear instructions, reasonable workload, accessible materials, and feedback expectations.",
  },
  {
    workflow: "rubric",
    title: "Assessment rubric",
    owner: "academic-lead",
    viewRoles: [...academics, "tutor", "guardian", "student"],
    editRoles: academics,
    serviceLevelHours: 120,
    retentionDays: 2555,
    sensitive: false,
    exportable: true,
    transitions: [
      {
        from: "draft",
        to: "active",
        roles: academics,
        approval: "academic-lead",
      },
      { from: "active", to: "retired", roles: academics, reasonRequired: true },
    ],
    blockers: [
      "Criterion weights do not total policy target",
      "Performance levels missing",
      "Maximum points mismatch",
    ],
    notifications: [
      "Notify tutors of new version",
      "Warn assessments using retired rubric",
    ],
    auditEvents: ["rubric.created", "rubric.activated", "rubric.retired"],
    help: "Use observable criteria and preserve the rubric version used for every attempt.",
  },
  {
    workflow: "assessment",
    title: "Assessment and marking",
    owner: "academic-lead",
    viewRoles: [...academics, "tutor", "guardian", "student"],
    editRoles: [...academics, "tutor"],
    serviceLevelHours: 72,
    retentionDays: 2555,
    sensitive: true,
    exportable: true,
    transitions: [
      { from: "scheduled", to: "in-progress", roles: ["tutor"] },
      { from: "in-progress", to: "submitted", roles: ["tutor", "student"] },
      { from: "submitted", to: "marked", roles: ["tutor"] },
      { from: "submitted", to: "void", roles: academics, reasonRequired: true },
    ],
    blockers: [
      "Score exceeds maximum",
      "Required criterion unmarked",
      "Accommodation not applied",
      "Marker is not assigned",
    ],
    notifications: [
      "Notify assigned marker",
      "Publish result after review",
      "Alert guardian to released feedback",
    ],
    auditEvents: [
      "assessment.started",
      "assessment.submitted",
      "assessment.marked",
      "assessment.published",
    ],
    help: "Separate raw score, rubric evidence, weighting, feedback, and publication.",
  },
  {
    workflow: "progress-report",
    title: "Progress narratives",
    owner: "tutor",
    viewRoles: [...academics, "tutor", "guardian", "student"],
    editRoles: [...academics, "tutor"],
    serviceLevelHours: 120,
    retentionDays: 2555,
    sensitive: true,
    exportable: true,
    transitions: [
      { from: "draft", to: "reviewed", roles: academics },
      {
        from: "reviewed",
        to: "published",
        roles: academics,
        approval: "academic-lead",
      },
      {
        from: "published",
        to: "withdrawn",
        roles: academics,
        reasonRequired: true,
      },
    ],
    blockers: [
      "Reporting period invalid",
      "Evidence summary missing",
      "Next steps are not actionable",
    ],
    notifications: [
      "Request academic review",
      "Notify family after publication",
    ],
    auditEvents: [
      "report.drafted",
      "report.reviewed",
      "report.published",
      "report.withdrawn",
    ],
    help: "Use evidence-based language, celebrate strengths, and state practical next steps.",
  },
  {
    workflow: "credit-freeze",
    title: "Credit freeze",
    owner: "finance",
    viewRoles: [...finance, "guardian"],
    editRoles: finance,
    serviceLevelHours: 72,
    retentionDays: 2555,
    sensitive: false,
    exportable: true,
    transitions: [
      {
        from: "requested",
        to: "approved",
        roles: finance,
        approval: "finance",
      },
      { from: "approved", to: "active", roles: finance },
      { from: "active", to: "ended", roles: finance },
      {
        from: "requested",
        to: "declined",
        roles: finance,
        reasonRequired: true,
      },
    ],
    blockers: [
      "Freeze overlaps another freeze",
      "Adjusted expiry exceeds policy",
      "Credits already expired",
    ],
    notifications: [
      "Acknowledge request",
      "Confirm adjusted expiry",
      "Warn before freeze end",
    ],
    auditEvents: [
      "freeze.requested",
      "freeze.approved",
      "freeze.started",
      "freeze.ended",
    ],
    help: "Preserve original expiry and calculate the adjusted date from approved frozen days.",
  },
  {
    workflow: "credit-transfer",
    title: "Credit transfer",
    owner: "finance",
    viewRoles: [...finance, "guardian"],
    editRoles: finance,
    serviceLevelHours: 48,
    retentionDays: 2555,
    sensitive: false,
    exportable: true,
    transitions: [
      {
        from: "requested",
        to: "approved",
        roles: finance,
        approval: "finance",
      },
      { from: "approved", to: "completed", roles: finance, irreversible: true },
      {
        from: "requested",
        to: "declined",
        roles: finance,
        reasonRequired: true,
      },
    ],
    blockers: [
      "Source and destination match",
      "Insufficient available credits",
      "Package transfer policy disallows transfer",
    ],
    notifications: ["Acknowledge request", "Confirm both account balances"],
    auditEvents: [
      "transfer.requested",
      "transfer.approved",
      "transfer.completed",
    ],
    help: "Post linked transfer-out and transfer-in transactions atomically.",
  },
  {
    workflow: "refund",
    title: "Refund processing",
    owner: "finance",
    viewRoles: [...finance, "guardian"],
    editRoles: finance,
    serviceLevelHours: 120,
    retentionDays: 2555,
    sensitive: true,
    exportable: true,
    transitions: [
      { from: "requested", to: "reviewing", roles: finance },
      { from: "reviewing", to: "approved", roles: finance, approval: "owner" },
      { from: "approved", to: "processed", roles: finance, irreversible: true },
      {
        from: "reviewing",
        to: "declined",
        roles: finance,
        reasonRequired: true,
      },
    ],
    blockers: [
      "Refund exceeds captured payment",
      "Previously refunded amount not deducted",
      "Credit reversal missing",
    ],
    notifications: [
      "Acknowledge request",
      "Send approval or decline reason",
      "Issue refund receipt",
    ],
    auditEvents: [
      "refund.requested",
      "refund.approved",
      "refund.processed",
      "refund.declined",
    ],
    help: "Reconcile payment and credit ledgers and use an idempotency reference.",
  },
  {
    workflow: "discount",
    title: "Discount policy",
    owner: "finance",
    viewRoles: finance,
    editRoles: finance,
    serviceLevelHours: 120,
    retentionDays: 2555,
    sensitive: false,
    exportable: true,
    transitions: [
      { from: "draft", to: "active", roles: finance, approval: "owner" },
      { from: "active", to: "inactive", roles: finance, reasonRequired: true },
    ],
    blockers: [
      "Value exceeds policy maximum",
      "Date range invalid",
      "Stacking produces negative line value",
    ],
    notifications: ["Notify billing team of activation", "Warn before expiry"],
    auditEvents: [
      "discount.created",
      "discount.activated",
      "discount.applied",
      "discount.deactivated",
    ],
    help: "Apply discounts before tax according to configured jurisdiction policy.",
  },
  {
    workflow: "contract",
    title: "Tutor contracts",
    owner: "administrator",
    viewRoles: [...staff, "finance", "tutor"],
    editRoles: staff,
    serviceLevelHours: 120,
    retentionDays: 2555,
    sensitive: true,
    exportable: false,
    transitions: [
      { from: "draft", to: "active", roles: staff, approval: "owner" },
      { from: "active", to: "ended", roles: staff, reasonRequired: true },
      {
        from: "active",
        to: "terminated",
        roles: staff,
        approval: "owner",
        reasonRequired: true,
      },
    ],
    blockers: [
      "Signature missing",
      "Rate or currency missing",
      "Required credential invalid",
    ],
    notifications: [
      "Request signature",
      "Warn before end date",
      "Notify payroll of rate changes",
    ],
    auditEvents: [
      "contract.created",
      "contract.signed",
      "contract.activated",
      "contract.ended",
    ],
    help: "Version contracts and rates rather than overwriting historical terms.",
  },
  {
    workflow: "timesheet",
    title: "Tutor timesheets",
    owner: "tutor",
    viewRoles: [...finance, "tutor"],
    editRoles: [...finance, "tutor"],
    serviceLevelHours: 72,
    retentionDays: 2555,
    sensitive: false,
    exportable: true,
    transitions: [
      { from: "draft", to: "submitted", roles: ["tutor"] },
      {
        from: "submitted",
        to: "approved",
        roles: finance,
        approval: "finance",
      },
      { from: "submitted", to: "draft", roles: finance, reasonRequired: true },
      { from: "approved", to: "paid", roles: finance, irreversible: true },
    ],
    blockers: [
      "Overlapping time entries",
      "Teaching entry lacks lesson",
      "Rate rule unresolved",
      "Entry falls outside contract",
    ],
    notifications: [
      "Remind tutor before cutoff",
      "Notify finance on submission",
      "Send return reason or approval",
    ],
    auditEvents: [
      "time.created",
      "time.submitted",
      "time.returned",
      "time.approved",
      "time.paid",
    ],
    help: "Lock approved entries into a payroll run and correct with adjustments.",
  },
  {
    workflow: "payroll",
    title: "Payroll runs",
    owner: "finance",
    viewRoles: finance,
    editRoles: finance,
    serviceLevelHours: 120,
    retentionDays: 2555,
    sensitive: true,
    exportable: false,
    transitions: [
      { from: "draft", to: "reviewing", roles: finance },
      { from: "reviewing", to: "approved", roles: finance, approval: "owner" },
      { from: "approved", to: "paid", roles: finance, irreversible: true },
      { from: "draft", to: "void", roles: finance, reasonRequired: true },
    ],
    blockers: [
      "Net does not equal gross minus deductions",
      "Unapproved timesheet included",
      "Duplicate period entry",
      "Payment reference missing",
    ],
    notifications: ["Request owner approval", "Notify tutors after payment"],
    auditEvents: [
      "payroll.created",
      "payroll.reviewed",
      "payroll.approved",
      "payroll.paid",
    ],
    help: "Snapshot rates and approved entries so historical pay never changes retroactively.",
  },
  {
    workflow: "expense",
    title: "Expense management",
    owner: "finance",
    viewRoles: finance,
    editRoles: finance,
    serviceLevelHours: 120,
    retentionDays: 2555,
    sensitive: true,
    exportable: true,
    transitions: [
      { from: "draft", to: "approved", roles: finance, approval: "owner" },
      { from: "approved", to: "paid", roles: finance },
      { from: "paid", to: "reimbursed", roles: finance },
      { from: "draft", to: "void", roles: finance, reasonRequired: true },
    ],
    blockers: [
      "Receipt required above threshold",
      "Tax exceeds amount",
      "Duplicate vendor/date/amount",
    ],
    notifications: ["Request approval", "Notify claimant after reimbursement"],
    auditEvents: [
      "expense.created",
      "expense.approved",
      "expense.paid",
      "expense.reimbursed",
    ],
    help: "Store receipt metadata securely and report tax separately from net expense.",
  },
  {
    workflow: "message",
    title: "Family and staff messages",
    owner: "administrator",
    viewRoles: [...staff, "academic-lead", "tutor", "guardian", "student"],
    editRoles: [...staff, "academic-lead", "tutor", "guardian"],
    serviceLevelHours: 24,
    retentionDays: 730,
    sensitive: true,
    exportable: false,
    transitions: [
      {
        from: "open",
        to: "waiting",
        roles: [...staff, "academic-lead", "tutor"],
      },
      { from: "waiting", to: "open", roles: [...staff, "guardian"] },
      {
        from: "open",
        to: "resolved",
        roles: [...staff, "academic-lead", "tutor"],
      },
      { from: "resolved", to: "archived", roles: staff },
    ],
    blockers: [
      "Recipient outside student scope",
      "Safeguarding content in ordinary thread",
      "Template variable unresolved",
    ],
    notifications: [
      "Notify recipients by preference",
      "Escalate urgent unread message",
    ],
    auditEvents: [
      "thread.created",
      "message.sent",
      "message.failed",
      "thread.resolved",
    ],
    help: "Move safeguarding details to the restricted concern workflow.",
  },
  {
    workflow: "notification",
    title: "Notification center",
    owner: "administrator",
    viewRoles: [
      "owner",
      "administrator",
      "academic-lead",
      "safeguarding-lead",
      "finance",
      "tutor",
      "guardian",
      "student",
    ],
    editRoles: staff,
    serviceLevelHours: 4,
    retentionDays: 365,
    sensitive: false,
    exportable: false,
    transitions: [
      {
        from: "unread",
        to: "read",
        roles: [
          "owner",
          "administrator",
          "academic-lead",
          "safeguarding-lead",
          "finance",
          "tutor",
          "guardian",
          "student",
        ],
      },
      {
        from: "read",
        to: "dismissed",
        roles: [
          "owner",
          "administrator",
          "academic-lead",
          "safeguarding-lead",
          "finance",
          "tutor",
          "guardian",
          "student",
        ],
      },
    ],
    blockers: ["Recipient missing", "Action URL points outside allowed routes"],
    notifications: [],
    auditEvents: [
      "notification.created",
      "notification.read",
      "notification.dismissed",
    ],
    help: "Use notifications for action prompts, not as the authoritative business record.",
  },
  {
    workflow: "safeguarding",
    title: "Safeguarding concerns",
    owner: "safeguarding-lead",
    viewRoles: safety,
    editRoles: safety,
    serviceLevelHours: 1,
    retentionDays: 3650,
    sensitive: true,
    exportable: false,
    transitions: [
      { from: "open", to: "monitoring", roles: safety },
      { from: "open", to: "referred", roles: safety, reasonRequired: true },
      {
        from: "monitoring",
        to: "referred",
        roles: safety,
        reasonRequired: true,
      },
      {
        from: "monitoring",
        to: "closed",
        roles: safety,
        approval: "safeguarding-lead",
        reasonRequired: true,
      },
    ],
    blockers: [
      "Immediate risk has no action",
      "Designated lead missing",
      "Closure rationale missing",
    ],
    notifications: [
      "Alert designated lead immediately",
      "Escalate overdue action privately",
    ],
    auditEvents: [
      "concern.reported",
      "concern.accessed",
      "concern.referred",
      "concern.closed",
    ],
    help: "Follow emergency procedure outside the software when immediate safety is at risk.",
  },
  {
    workflow: "incident",
    title: "Incident management",
    owner: "administrator",
    viewRoles: [...staff, "safeguarding-lead", "tutor"],
    editRoles: [...staff, "safeguarding-lead"],
    serviceLevelHours: 4,
    retentionDays: 2555,
    sensitive: true,
    exportable: false,
    transitions: [
      { from: "open", to: "investigating", roles: staff },
      {
        from: "investigating",
        to: "resolved",
        roles: staff,
        reasonRequired: true,
      },
      { from: "resolved", to: "closed", roles: staff, approval: "owner" },
    ],
    blockers: [
      "Immediate action missing",
      "Major incident guardian notice missing",
      "Critical incident not escalated",
    ],
    notifications: [
      "Alert incident owner",
      "Notify guardian when appropriate",
      "Remind owner of follow-up",
    ],
    auditEvents: [
      "incident.reported",
      "incident.updated",
      "incident.resolved",
      "incident.closed",
    ],
    help: "Record facts, actions, notifications, and follow-up without speculation.",
  },
  {
    workflow: "document",
    title: "Document expiry",
    owner: "administrator",
    viewRoles: [
      ...staff,
      "academic-lead",
      "safeguarding-lead",
      "finance",
      "tutor",
      "guardian",
    ],
    editRoles: staff,
    serviceLevelHours: 48,
    retentionDays: 2555,
    sensitive: true,
    exportable: false,
    transitions: [
      { from: "current", to: "expiring", roles: staff },
      { from: "expiring", to: "expired", roles: staff },
      { from: "current", to: "replaced", roles: staff },
      {
        from: "current",
        to: "deleted",
        roles: staff,
        approval: "owner",
        reasonRequired: true,
      },
    ],
    blockers: [
      "Checksum missing",
      "Owner scope invalid",
      "Confidential document marked exportable",
    ],
    notifications: [
      "Warn owner before expiry",
      "Escalate expired compliance document",
    ],
    auditEvents: [
      "document.uploaded",
      "document.viewed",
      "document.replaced",
      "document.deleted",
    ],
    help: "Store metadata here; production files require encrypted object storage and malware scanning.",
  },
  {
    workflow: "cohort",
    title: "Group cohorts",
    owner: "academic-lead",
    viewRoles: [...academics, "tutor", "guardian", "student", "finance"],
    editRoles: academics,
    serviceLevelHours: 72,
    retentionDays: 2555,
    sensitive: false,
    exportable: true,
    transitions: [
      { from: "forming", to: "active", roles: academics },
      { from: "active", to: "paused", roles: academics, reasonRequired: true },
      { from: "paused", to: "active", roles: academics },
      { from: "active", to: "completed", roles: academics },
      {
        from: "forming",
        to: "cancelled",
        roles: academics,
        reasonRequired: true,
      },
    ],
    blockers: [
      "Enrollment below minimum",
      "Enrollment exceeds capacity",
      "Tutor or room conflict",
      "Mixed levels exceed policy range",
    ],
    notifications: [
      "Confirm enrollment",
      "Notify schedule changes",
      "Warn if minimum enrollment at risk",
    ],
    auditEvents: [
      "cohort.created",
      "cohort.enrolled",
      "cohort.started",
      "cohort.completed",
    ],
    help: "Check academic fit, capacity, staffing, pricing, and student support needs.",
  },
  {
    workflow: "online-session",
    title: "Online sessions",
    owner: "administrator",
    viewRoles: [...staff, "tutor", "guardian", "student"],
    editRoles: [...staff, "tutor"],
    serviceLevelHours: 4,
    retentionDays: 365,
    sensitive: true,
    exportable: false,
    transitions: [
      { from: "scheduled", to: "open", roles: [...staff, "tutor"] },
      { from: "open", to: "ended", roles: [...staff, "tutor"] },
      {
        from: "scheduled",
        to: "cancelled",
        roles: staff,
        reasonRequired: true,
      },
    ],
    blockers: [
      "Join URL is not HTTPS",
      "Session window differs from lesson",
      "Recording consent missing",
    ],
    notifications: [
      "Send join link near lesson time",
      "Notify host of attendee wait",
      "Close expired session",
    ],
    auditEvents: [
      "session.created",
      "session.opened",
      "session.joined",
      "session.ended",
    ],
    help: "Never expose host URLs or passcodes in list views, exports, or logs.",
  },
  {
    workflow: "report",
    title: "Reports and exports",
    owner: "administrator",
    viewRoles: [
      ...staff,
      "academic-lead",
      "safeguarding-lead",
      "finance",
      "tutor",
    ],
    editRoles: [...staff, "academic-lead", "finance"],
    serviceLevelHours: 120,
    retentionDays: 365,
    sensitive: true,
    exportable: false,
    transitions: [
      { from: "draft", to: "active", roles: staff },
      { from: "active", to: "retired", roles: staff, reasonRequired: true },
    ],
    blockers: [
      "Viewer lacks column permission",
      "Date range exceeds limit",
      "Restricted fields selected for export",
    ],
    notifications: ["Notify owner when scheduled report fails"],
    auditEvents: [
      "report.created",
      "report.viewed",
      "report.exported",
      "report.retired",
    ],
    help: "Apply row scope and field permissions before aggregation and again before export.",
  },
  {
    workflow: "import",
    title: "Validated imports",
    owner: "administrator",
    viewRoles: staff,
    editRoles: staff,
    serviceLevelHours: 24,
    retentionDays: 365,
    sensitive: true,
    exportable: false,
    transitions: [
      { from: "uploaded", to: "validating", roles: staff },
      { from: "validating", to: "ready", roles: staff },
      { from: "ready", to: "importing", roles: staff, approval: "owner" },
      { from: "importing", to: "completed", roles: staff },
      { from: "validating", to: "failed", roles: staff, reasonRequired: true },
    ],
    blockers: [
      "Unknown columns",
      "Required values invalid",
      "Duplicate external identifier",
      "Import would overwrite protected history",
    ],
    notifications: [
      "Send validation summary",
      "Notify actor when import completes",
    ],
    auditEvents: [
      "import.uploaded",
      "import.validated",
      "import.started",
      "import.completed",
      "import.failed",
    ],
    help: "Preview normalized rows and errors; never partially import without an explicit policy.",
  },
  {
    workflow: "audit-undo",
    title: "Audit and guarded undo",
    owner: "owner",
    viewRoles: [...staff, "academic-lead", "safeguarding-lead", "finance"],
    editRoles: ["owner"],
    serviceLevelHours: 1,
    retentionDays: 3650,
    sensitive: true,
    exportable: false,
    transitions: [
      { from: "available", to: "undone", roles: ["owner", "administrator"] },
      { from: "available", to: "expired", roles: staff },
      { from: "available", to: "blocked", roles: staff },
    ],
    blockers: [
      "Entity changed after recorded action",
      "Undo window expired",
      "Action is irreversible",
    ],
    notifications: ["Notify original actor after administrative undo"],
    auditEvents: ["audit.viewed", "action.undone", "undo.blocked"],
    help: "Undo only when the current record still matches the audited after-state.",
  },
  {
    workflow: "permission",
    title: "Local role permissions",
    owner: "owner",
    viewRoles: staff,
    editRoles: ["owner"],
    serviceLevelHours: 24,
    retentionDays: 2555,
    sensitive: true,
    exportable: false,
    transitions: [
      { from: "active", to: "revoked", roles: ["owner"], reasonRequired: true },
      { from: "expired", to: "active", roles: ["owner"], reasonRequired: true },
    ],
    blockers: [
      "Role grants itself",
      "Scope exceeds principal relationship",
      "No owner would remain",
    ],
    notifications: [
      "Notify principal of access changes",
      "Warn owner before grant expiry",
    ],
    auditEvents: [
      "permission.granted",
      "permission.used",
      "permission.revoked",
    ],
    help: "Deny by default and evaluate operation, entity, scope, status, and expiry.",
  },
  {
    workflow: "backup",
    title: "Backup and restore",
    owner: "owner",
    viewRoles: ["owner", "administrator"],
    editRoles: ["owner"],
    serviceLevelHours: 24,
    retentionDays: 30,
    sensitive: true,
    exportable: false,
    transitions: [
      { from: "created", to: "verified", roles: ["owner"] },
      {
        from: "verified",
        to: "restored",
        roles: ["owner"],
        approval: "owner",
        irreversible: true,
      },
      { from: "created", to: "expired", roles: ["owner"] },
    ],
    blockers: [
      "Schema version unsupported",
      "Checksum mismatch",
      "Restore validation errors",
      "Current backup not confirmed",
    ],
    notifications: ["Confirm backup download", "Summarize restore changes"],
    auditEvents: ["backup.created", "backup.validated", "backup.restored"],
    help: "Validate structure, version, references, and counts before replacing local data.",
  },
  {
    workflow: "onboarding",
    title: "Role onboarding",
    owner: "administrator",
    viewRoles: [
      ...staff,
      "academic-lead",
      "safeguarding-lead",
      "finance",
      "tutor",
      "guardian",
    ],
    editRoles: staff,
    serviceLevelHours: 168,
    retentionDays: 365,
    sensitive: false,
    exportable: false,
    transitions: [
      {
        from: "not-started",
        to: "in-progress",
        roles: [
          "owner",
          "administrator",
          "academic-lead",
          "safeguarding-lead",
          "finance",
          "tutor",
          "guardian",
        ],
      },
      {
        from: "in-progress",
        to: "complete",
        roles: [
          "owner",
          "administrator",
          "academic-lead",
          "safeguarding-lead",
          "finance",
          "tutor",
          "guardian",
        ],
      },
      {
        from: "in-progress",
        to: "dismissed",
        roles: [
          "owner",
          "administrator",
          "academic-lead",
          "safeguarding-lead",
          "finance",
          "tutor",
          "guardian",
        ],
      },
    ],
    blockers: [
      "Required safety step incomplete",
      "Role changed since onboarding started",
    ],
    notifications: ["Remind after inactivity", "Celebrate completion"],
    auditEvents: [
      "onboarding.started",
      "onboarding.step_completed",
      "onboarding.completed",
    ],
    help: "Show role-specific tasks and preserve progress across sessions.",
  },
  {
    workflow: "help",
    title: "Help and accessibility",
    owner: "administrator",
    viewRoles: [
      "owner",
      "administrator",
      "academic-lead",
      "safeguarding-lead",
      "finance",
      "tutor",
      "guardian",
      "student",
    ],
    editRoles: staff,
    serviceLevelHours: 168,
    retentionDays: 365,
    sensitive: false,
    exportable: true,
    transitions: [
      { from: "draft", to: "published", roles: staff },
      { from: "published", to: "retired", roles: staff, reasonRequired: true },
    ],
    blockers: [
      "Article lacks role audience",
      "Keyboard instructions missing for interactive workflow",
      "Linked route unavailable",
    ],
    notifications: ["Notify staff of major policy updates"],
    auditEvents: [
      "help.created",
      "help.published",
      "help.viewed",
      "help.retired",
    ],
    help: "Use plain language, keyboard-first instructions, searchable keywords, and current screenshots.",
  },
];
export function workflowPolicy(workflow: StudioWorkflow) {
  const policy = workflowPolicies.find((item) => item.workflow === workflow);
  if (!policy) throw new Error(`Unknown workflow: ${workflow}`);
  return policy;
}
export function canViewWorkflow(workflow: StudioWorkflow, role: StudioRole) {
  return workflowPolicy(workflow).viewRoles.includes(role);
}
export function canEditWorkflow(workflow: StudioWorkflow, role: StudioRole) {
  return workflowPolicy(workflow).editRoles.includes(role);
}
export function allowedTransitions(
  workflow: StudioWorkflow,
  status: string,
  role: StudioRole,
) {
  return workflowPolicy(workflow).transitions.filter(
    (rule) => rule.from === status && rule.roles.includes(role),
  );
}
export function evaluateTransition(
  workflow: StudioWorkflow,
  from: string,
  to: string,
  role: StudioRole,
  reason?: string,
  approverRole?: StudioRole,
) {
  const policy = workflowPolicy(workflow);
  const rule = policy.transitions.find(
    (item) => item.from === from && item.to === to,
  );
  if (!rule)
    return {
      allowed: false,
      reasons: [`Transition ${from} → ${to} is not defined.`],
      rule: undefined,
    };
  const reasons: string[] = [];
  if (!rule.roles.includes(role))
    reasons.push(`${role} cannot perform this transition.`);
  if (rule.reasonRequired && !reason?.trim())
    reasons.push("A reason is required.");
  if (rule.approval && rule.approval !== approverRole)
    reasons.push(`Approval from ${rule.approval} is required.`);
  return { allowed: reasons.length === 0, reasons, rule };
}
export function workflowDueAt(workflow: StudioWorkflow, createdAt: string) {
  const date = new Date(createdAt);
  if (!Number.isFinite(date.getTime()))
    throw new Error("Invalid workflow creation date.");
  date.setHours(date.getHours() + workflowPolicy(workflow).serviceLevelHours);
  return date.toISOString();
}
export function workflowRisk(workflow: StudioWorkflow) {
  const policy = workflowPolicy(workflow);
  let score = 0;
  if (policy.sensitive) score += 3;
  if (!policy.exportable) score += 2;
  if (policy.transitions.some((rule) => rule.irreversible)) score += 3;
  if (policy.transitions.some((rule) => rule.approval)) score += 2;
  if (policy.serviceLevelHours <= 4) score += 2;
  return {
    score,
    level:
      score >= 8
        ? "critical"
        : score >= 5
          ? "high"
          : score >= 3
            ? "moderate"
            : "low",
  } as const;
}
export function visiblePolicies(role: StudioRole) {
  return workflowPolicies.filter((policy) => policy.viewRoles.includes(role));
}
export function workflowSearch(query: string, role: StudioRole) {
  const needle = query.trim().toLowerCase();
  return visiblePolicies(role).filter(
    (policy) =>
      !needle ||
      [
        policy.title,
        policy.workflow,
        policy.help,
        ...policy.blockers,
        ...policy.notifications,
      ]
        .join(" ")
        .toLowerCase()
        .includes(needle),
  );
}
