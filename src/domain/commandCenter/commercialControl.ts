import type {
  CommandCenterData,
  DiscountApproval,
  RenewalOpportunity,
  StudentPackage,
} from "./types";

export interface EntitlementPosition {
  sessionType: string;
  subject?: string;
  totalCredits: number;
  usedCredits: number;
  reservedCredits: number;
  availableCredits: number;
  consumedPercent: number;
  expiresAt: string;
  daysUntilExpiry: number;
  status: "healthy" | "low" | "exhausted" | "expired" | "overdrawn";
}

export interface PackagePosition {
  packageId: string;
  studentId: string;
  guardianId: string;
  name: string;
  status: StudentPackage["status"];
  entitlements: EntitlementPosition[];
  totalCredits: number;
  availableCredits: number;
  reservedCredits: number;
  usedCredits: number;
  consumedPercent: number;
  nextExpiryAt?: string;
  renewalAt?: string;
  renewalRequired: boolean;
  risk: "none" | "low-balance" | "expiry" | "payment" | "overdrawn";
  reasons: string[];
}

export interface DiscountExposure {
  approvalId: string;
  studentId: string;
  guardianId: string;
  requestedBy: string;
  requestedAt: string;
  kind: DiscountApproval["discountKind"];
  requestedValue: number;
  effectiveDiscountCents: number;
  effectiveDiscountPercent: number;
  marginImpactPoints: number;
  belowPolicyMargin: boolean;
  exceedsDelegatedLimit: boolean;
  requiredRole: DiscountApproval["requiredApproverRole"];
  ageHours: number;
  status: DiscountApproval["status"];
  riskScore: number;
  reasons: string[];
}

export interface RenewalHealth {
  renewalId: string;
  packageId: string;
  studentId: string;
  guardianId: string;
  ownerId: string;
  dueAt: string;
  daysUntilDue: number;
  stage: RenewalOpportunity["stage"];
  remainingCredits: number;
  usagePercent: number;
  attendancePercent: number;
  recommendedPriceCents: number;
  discountPending: boolean;
  contactComplete: boolean;
  probabilityPercent: number;
  weightedValueCents: number;
  priorityScore: number;
  risk: "low" | "medium" | "high" | "urgent";
  nextAction: string;
  reasons: string[];
}

export interface CommercialControlDashboard {
  generatedAt: string;
  packagePositions: PackagePosition[];
  renewalHealth: RenewalHealth[];
  discountExposure: DiscountExposure[];
  activePackageValueCents: number;
  weightedRenewalValueCents: number;
  pendingDiscountValueCents: number;
  lowBalancePackages: number;
  expiringPackages: number;
  overdueRenewals: number;
  urgentRenewals: number;
  pendingDiscounts: number;
  highRiskDiscounts: number;
  actions: CommercialAction[];
}

export interface CommercialAction {
  id: string;
  area: "package" | "renewal" | "discount";
  entityId: string;
  studentId: string;
  ownerId?: string;
  title: string;
  detail: string;
  dueAt?: string;
  priority: "low" | "normal" | "high" | "urgent";
  valueAtRiskCents: number;
  action: string;
}

const percentage = (value: number, total: number) =>
  total > 0 ? Math.round((value / total) * 1000) / 10 : 0;

const dayDifference = (first: string, second: string) =>
  Math.ceil((Date.parse(second) - Date.parse(first)) / 86_400_000);

const hourDifference = (first: string, second: string) =>
  Math.max(0, Math.floor((Date.parse(second) - Date.parse(first)) / 3_600_000));

export function entitlementPosition(
  entitlement: StudentPackage["entitlements"][number],
  now = new Date(),
): EntitlementPosition {
  const availableCredits =
    entitlement.totalCredits -
    entitlement.usedCredits -
    entitlement.reservedCredits;
  const consumedPercent = percentage(
    entitlement.usedCredits + entitlement.reservedCredits,
    entitlement.totalCredits,
  );
  const daysUntilExpiry = dayDifference(
    now.toISOString(),
    entitlement.expiresAt,
  );
  const status =
    availableCredits < 0
      ? ("overdrawn" as const)
      : daysUntilExpiry < 0
        ? ("expired" as const)
        : availableCredits === 0
          ? ("exhausted" as const)
          : availableCredits <= 2 || consumedPercent >= 85
            ? ("low" as const)
            : ("healthy" as const);
  return {
    sessionType: entitlement.sessionType,
    subject: entitlement.subject,
    totalCredits: entitlement.totalCredits,
    usedCredits: entitlement.usedCredits,
    reservedCredits: entitlement.reservedCredits,
    availableCredits,
    consumedPercent,
    expiresAt: entitlement.expiresAt,
    daysUntilExpiry,
    status,
  };
}

export function packagePosition(
  studentPackage: StudentPackage,
  now = new Date(),
): PackagePosition {
  const entitlements = studentPackage.entitlements.map((entitlement) =>
    entitlementPosition(entitlement, now),
  );
  const totalCredits = entitlements.reduce(
    (sum, entitlement) => sum + entitlement.totalCredits,
    0,
  );
  const availableCredits = entitlements.reduce(
    (sum, entitlement) =>
      sum +
      (entitlement.status === "expired"
        ? 0
        : Math.max(0, entitlement.availableCredits)),
    0,
  );
  const reservedCredits = entitlements.reduce(
    (sum, entitlement) => sum + entitlement.reservedCredits,
    0,
  );
  const usedCredits = entitlements.reduce(
    (sum, entitlement) => sum + entitlement.usedCredits,
    0,
  );
  const nextExpiryAt = [...entitlements]
    .filter((entitlement) => entitlement.daysUntilExpiry >= 0)
    .sort(
      (first, second) =>
        Date.parse(first.expiresAt) - Date.parse(second.expiresAt),
    )[0]?.expiresAt;
  const reasons: string[] = [];
  let risk: PackagePosition["risk"] = "none";
  if (entitlements.some((entitlement) => entitlement.status === "overdrawn")) {
    risk = "overdrawn";
    reasons.push(
      "An entitlement has more used and reserved credits than total",
    );
  } else if (studentPackage.autoRenew && !studentPackage.paymentMethodId) {
    risk = "payment";
    reasons.push("Auto-renew is enabled without a payment method");
  } else if (
    entitlements.some(
      (entitlement) =>
        entitlement.daysUntilExpiry >= 0 &&
        entitlement.daysUntilExpiry <= 14 &&
        entitlement.availableCredits > 0,
    )
  ) {
    risk = "expiry";
    reasons.push("Unused credits expire within fourteen days");
  } else if (availableCredits <= 2) {
    risk = "low-balance";
    reasons.push("Two or fewer credits remain available");
  }
  if (!reasons.length) reasons.push("Package balance is healthy");
  const renewalRequired =
    ["active", "exhausted"].includes(studentPackage.status) &&
    (availableCredits <= 2 ||
      Boolean(
        nextExpiryAt &&
        dayDifference(now.toISOString(), nextExpiryAt) <=
          studentPackage.renewalNoticeDays,
      ));
  return {
    packageId: studentPackage.id,
    studentId: studentPackage.studentId,
    guardianId: studentPackage.guardianId,
    name: studentPackage.name,
    status: studentPackage.status,
    entitlements,
    totalCredits,
    availableCredits,
    reservedCredits,
    usedCredits,
    consumedPercent: percentage(usedCredits + reservedCredits, totalCredits),
    nextExpiryAt,
    renewalAt: studentPackage.nextRenewalAt,
    renewalRequired,
    risk,
    reasons,
  };
}

export function discountExposure(
  approval: DiscountApproval,
  now = new Date(),
): DiscountExposure {
  const effectiveDiscountCents = Math.max(
    0,
    approval.listPriceCents - approval.finalPriceCents,
  );
  const effectiveDiscountPercent = percentage(
    effectiveDiscountCents,
    approval.listPriceCents,
  );
  const marginImpactPoints =
    Math.round(
      (approval.marginBeforePercent - approval.marginAfterPercent) * 10,
    ) / 10;
  const policyComparableValue =
    approval.discountKind === "percentage"
      ? approval.value
      : effectiveDiscountPercent;
  const exceedsDelegatedLimit = policyComparableValue > approval.policyLimit;
  const belowPolicyMargin = approval.marginAfterPercent < 20;
  const ageHours = hourDifference(approval.requestedAt, now.toISOString());
  let riskScore = 0;
  const reasons: string[] = [];
  if (exceedsDelegatedLimit) {
    riskScore += 30;
    reasons.push("Requested value exceeds the delegated policy limit");
  }
  if (belowPolicyMargin) {
    riskScore += 35;
    reasons.push("Resulting margin is below twenty percent");
  }
  if (effectiveDiscountPercent >= 25) {
    riskScore += 20;
    reasons.push("Effective discount is at least twenty-five percent");
  }
  if (ageHours >= 48 && approval.status === "pending") {
    riskScore += 15;
    reasons.push("Approval has been pending for at least forty-eight hours");
  }
  if (!reasons.length) reasons.push("No commercial policy exceptions");
  return {
    approvalId: approval.id,
    studentId: approval.studentId,
    guardianId: approval.guardianId,
    requestedBy: approval.requestedBy,
    requestedAt: approval.requestedAt,
    kind: approval.discountKind,
    requestedValue: approval.value,
    effectiveDiscountCents,
    effectiveDiscountPercent,
    marginImpactPoints,
    belowPolicyMargin,
    exceedsDelegatedLimit,
    requiredRole: approval.requiredApproverRole,
    ageHours,
    status: approval.status,
    riskScore: Math.min(100, riskScore),
    reasons,
  };
}

function renewalProbability(renewal: RenewalOpportunity) {
  if (renewal.stage === "renewed") return 100;
  if (renewal.stage === "declined") return 0;
  let probability =
    renewal.stage === "negotiating"
      ? 70
      : renewal.stage === "contacted"
        ? 50
        : 30;
  if (renewal.usagePercent >= 80) probability += 10;
  if (renewal.attendancePercent >= 80) probability += 10;
  if (renewal.attendancePercent < 50) probability -= 20;
  if (renewal.remainingCredits <= 1) probability += 5;
  return Math.min(95, Math.max(5, probability));
}

export function renewalHealth(
  renewal: RenewalOpportunity,
  discounts: DiscountApproval[],
  now = new Date(),
): RenewalHealth {
  const daysUntilDue = dayDifference(now.toISOString(), renewal.dueAt);
  const discountPending = Boolean(
    renewal.discountApprovalId &&
    discounts.some(
      (approval) =>
        approval.id === renewal.discountApprovalId &&
        approval.status === "pending",
    ),
  );
  const contactComplete =
    renewal.stage !== "upcoming" || renewal.contactTaskIds.length > 0;
  const probabilityPercent = renewalProbability(renewal);
  const weightedValueCents = Math.round(
    renewal.recommendedPriceCents * (probabilityPercent / 100),
  );
  let priorityScore = 0;
  const reasons: string[] = [];
  if (daysUntilDue < 0) {
    priorityScore += 40;
    reasons.push("Renewal due date has passed");
  } else if (daysUntilDue <= 7) {
    priorityScore += 30;
    reasons.push("Renewal is due within seven days");
  } else if (daysUntilDue <= 30) {
    priorityScore += 15;
    reasons.push("Renewal is due within thirty days");
  }
  if (renewal.remainingCredits <= 1) {
    priorityScore += 25;
    reasons.push("One or fewer credits remain");
  }
  if (!contactComplete) {
    priorityScore += 15;
    reasons.push("Family contact has not been recorded");
  }
  if (discountPending) {
    priorityScore += 15;
    reasons.push("A discount decision is pending");
  }
  if (renewal.attendancePercent < 60) {
    priorityScore += 10;
    reasons.push("Attendance may reduce renewal confidence");
  }
  if (["renewed", "declined"].includes(renewal.stage)) priorityScore = 0;
  const risk =
    priorityScore >= 70
      ? ("urgent" as const)
      : priorityScore >= 45
        ? ("high" as const)
        : priorityScore >= 20
          ? ("medium" as const)
          : ("low" as const);
  const nextAction =
    renewal.stage === "renewed"
      ? "Confirm new package activation"
      : renewal.stage === "declined"
        ? "Record decline learning and close"
        : discountPending
          ? "Obtain discount decision"
          : !contactComplete
            ? "Contact family"
            : renewal.stage === "negotiating"
              ? "Progress commercial agreement"
              : "Review renewal recommendation";
  if (!reasons.length) reasons.push("Renewal is progressing within controls");
  return {
    renewalId: renewal.id,
    packageId: renewal.packageId,
    studentId: renewal.studentId,
    guardianId: renewal.guardianId,
    ownerId: renewal.ownerId,
    dueAt: renewal.dueAt,
    daysUntilDue,
    stage: renewal.stage,
    remainingCredits: renewal.remainingCredits,
    usagePercent: renewal.usagePercent,
    attendancePercent: renewal.attendancePercent,
    recommendedPriceCents: renewal.recommendedPriceCents,
    discountPending,
    contactComplete,
    probabilityPercent,
    weightedValueCents,
    priorityScore,
    risk,
    nextAction,
    reasons,
  };
}

function packageActions(positions: PackagePosition[]): CommercialAction[] {
  return positions
    .filter((position) => position.risk !== "none")
    .map((position) => ({
      id: `package-action-${position.packageId}`,
      area: "package" as const,
      entityId: position.packageId,
      studentId: position.studentId,
      title: position.name,
      detail: position.reasons.join("; "),
      dueAt: position.nextExpiryAt,
      priority:
        position.risk === "overdrawn" || position.risk === "payment"
          ? ("urgent" as const)
          : position.risk === "expiry"
            ? ("high" as const)
            : ("normal" as const),
      valueAtRiskCents: 0,
      action:
        position.risk === "payment"
          ? "Resolve renewal payment method"
          : position.risk === "overdrawn"
            ? "Reconcile package credit ledger"
            : "Contact family about package continuity",
    }));
}

function renewalActions(health: RenewalHealth[]): CommercialAction[] {
  return health
    .filter(
      (renewal) =>
        !["renewed", "declined"].includes(renewal.stage) &&
        renewal.priorityScore >= 20,
    )
    .map((renewal) => ({
      id: `renewal-action-${renewal.renewalId}`,
      area: "renewal" as const,
      entityId: renewal.renewalId,
      studentId: renewal.studentId,
      ownerId: renewal.ownerId,
      title: `Renewal due in ${renewal.daysUntilDue} days`,
      detail: renewal.reasons.join("; "),
      dueAt: renewal.dueAt,
      priority:
        renewal.risk === "urgent"
          ? ("urgent" as const)
          : renewal.risk === "high"
            ? ("high" as const)
            : ("normal" as const),
      valueAtRiskCents: renewal.recommendedPriceCents,
      action: renewal.nextAction,
    }));
}

function discountActions(exposure: DiscountExposure[]): CommercialAction[] {
  return exposure
    .filter((discount) => discount.status === "pending")
    .map((discount) => ({
      id: `discount-action-${discount.approvalId}`,
      area: "discount" as const,
      entityId: discount.approvalId,
      studentId: discount.studentId,
      title: `${discount.requiredRole} discount decision`,
      detail: discount.reasons.join("; "),
      priority:
        discount.riskScore >= 60
          ? ("urgent" as const)
          : discount.riskScore >= 30
            ? ("high" as const)
            : ("normal" as const),
      valueAtRiskCents: discount.effectiveDiscountCents,
      action: "Approve or reject with a documented rationale",
    }));
}

export function buildCommercialControlDashboard(
  data: CommandCenterData,
  now = new Date(),
): CommercialControlDashboard {
  const packagePositions = data.packages.map((studentPackage) =>
    packagePosition(studentPackage, now),
  );
  const renewalStatuses = data.renewals.map((renewal) =>
    renewalHealth(renewal, data.discountApprovals, now),
  );
  const discountStatuses = data.discountApprovals.map((approval) =>
    discountExposure(approval, now),
  );
  const actions = [
    ...packageActions(packagePositions),
    ...renewalActions(renewalStatuses),
    ...discountActions(discountStatuses),
  ].sort((first, second) => {
    const weights = { urgent: 4, high: 3, normal: 2, low: 1 };
    return (
      weights[second.priority] - weights[first.priority] ||
      second.valueAtRiskCents - first.valueAtRiskCents
    );
  });
  return {
    generatedAt: now.toISOString(),
    packagePositions,
    renewalHealth: renewalStatuses,
    discountExposure: discountStatuses,
    activePackageValueCents: data.packages
      .filter((studentPackage) => studentPackage.status === "active")
      .reduce(
        (sum, studentPackage) => sum + studentPackage.purchasePriceCents,
        0,
      ),
    weightedRenewalValueCents: renewalStatuses.reduce(
      (sum, renewal) => sum + renewal.weightedValueCents,
      0,
    ),
    pendingDiscountValueCents: discountStatuses
      .filter((discount) => discount.status === "pending")
      .reduce((sum, discount) => sum + discount.effectiveDiscountCents, 0),
    lowBalancePackages: packagePositions.filter(
      (position) => position.risk === "low-balance",
    ).length,
    expiringPackages: packagePositions.filter(
      (position) => position.risk === "expiry",
    ).length,
    overdueRenewals: renewalStatuses.filter(
      (renewal) =>
        renewal.daysUntilDue < 0 &&
        !["renewed", "declined"].includes(renewal.stage),
    ).length,
    urgentRenewals: renewalStatuses.filter(
      (renewal) => renewal.risk === "urgent",
    ).length,
    pendingDiscounts: discountStatuses.filter(
      (discount) => discount.status === "pending",
    ).length,
    highRiskDiscounts: discountStatuses.filter(
      (discount) => discount.status === "pending" && discount.riskScore >= 60,
    ).length,
    actions,
  };
}
