export interface PackageAccount {
  id: string;
  studentId: string;
  guardianId: string;
  packageName: string;
  purchasedCredits: number;
  consumedCredits: number;
  reservedCredits: number;
  frozenCredits: number;
  transferredIn: number;
  transferredOut: number;
  purchasedAt: string;
  expiresAt?: string;
  status: "active" | "frozen" | "exhausted" | "expired" | "refunded";
  transferAllowed: boolean;
  freezeDaysAllowed: number;
  freezeDaysUsed: number;
  ledger: CreditTransaction[];
}

export interface CreditTransaction {
  id: string;
  accountId: string;
  kind:
    | "purchase"
    | "reserve"
    | "release"
    | "consume"
    | "freeze"
    | "unfreeze"
    | "transfer-in"
    | "transfer-out"
    | "expire"
    | "refund"
    | "adjustment";
  credits: number;
  signedCredits: number;
  balanceAfter: number;
  availableAfter: number;
  occurredAt: string;
  reference: string;
  relatedTransactionId?: string;
  actorId: string;
  note?: string;
}

export interface CreditFreeze {
  id: string;
  accountId: string;
  startsAt: string;
  endsAt: string;
  reason: string;
  status: "requested" | "approved" | "active" | "ended" | "declined";
  requestedBy: string;
  approvedBy?: string;
  approvedAt?: string;
}

export interface FinanceIssue {
  field: string;
  code: string;
  message: string;
  severity: "error" | "warning";
}

const financeError = (
  field: string,
  code: string,
  message: string,
): FinanceIssue => ({
  field,
  code,
  message,
  severity: "error",
});

const financeWarning = (
  field: string,
  code: string,
  message: string,
): FinanceIssue => ({
  field,
  code,
  message,
  severity: "warning",
});

const signedDirection: Record<CreditTransaction["kind"], 1 | -1> = {
  purchase: 1,
  reserve: 0 as unknown as 1,
  release: 0 as unknown as 1,
  consume: -1,
  freeze: 0 as unknown as 1,
  unfreeze: 0 as unknown as 1,
  "transfer-in": 1,
  "transfer-out": -1,
  expire: -1,
  refund: -1,
  adjustment: 1,
};

export function packageBalances(account: PackageAccount) {
  const total =
    account.purchasedCredits + account.transferredIn - account.transferredOut;
  const available =
    total -
    account.consumedCredits -
    account.reservedCredits -
    account.frozenCredits;
  return {
    total,
    available,
    consumed: account.consumedCredits,
    reserved: account.reservedCredits,
    frozen: account.frozenCredits,
  };
}

export function validatePackageAccount(
  account: PackageAccount,
  now = new Date(),
): FinanceIssue[] {
  const issues: FinanceIssue[] = [];
  for (const [field, value] of Object.entries({
    purchasedCredits: account.purchasedCredits,
    consumedCredits: account.consumedCredits,
    reservedCredits: account.reservedCredits,
    frozenCredits: account.frozenCredits,
    transferredIn: account.transferredIn,
    transferredOut: account.transferredOut,
    freezeDaysAllowed: account.freezeDaysAllowed,
    freezeDaysUsed: account.freezeDaysUsed,
  }))
    if (!Number.isFinite(value) || value < 0)
      issues.push(
        financeError(
          field,
          "nonnegative",
          `${field} must be a nonnegative number.`,
        ),
      );
  const balance = packageBalances(account);
  if (balance.available < 0)
    issues.push(
      financeError(
        "credits",
        "over-allocated",
        "Consumed, reserved, and frozen credits exceed the package total.",
      ),
    );
  if (account.freezeDaysUsed > account.freezeDaysAllowed)
    issues.push(
      financeError(
        "freezeDaysUsed",
        "allowance",
        "Used freeze days exceed the package allowance.",
      ),
    );
  if (account.status === "exhausted" && balance.available !== 0)
    issues.push(
      financeError(
        "status",
        "balance",
        "An exhausted package must have no available credits.",
      ),
    );
  if (
    account.status === "expired" &&
    account.expiresAt &&
    Date.parse(account.expiresAt) > now.getTime()
  )
    issues.push(
      financeError(
        "status",
        "premature-expiry",
        "Package is marked expired before its expiry date.",
      ),
    );
  const references = new Set<string>();
  for (const transaction of account.ledger) {
    if (transaction.accountId !== account.id)
      issues.push(
        financeError(
          "ledger",
          "account",
          `Transaction ${transaction.id} belongs to another account.`,
        ),
      );
    if (transaction.credits <= 0)
      issues.push(
        financeError(
          "ledger",
          "credits",
          `Transaction ${transaction.id} must use positive credits.`,
        ),
      );
    if (!transaction.reference.trim())
      issues.push(
        financeError(
          "ledger",
          "reference",
          `Transaction ${transaction.id} needs a reference.`,
        ),
      );
    if (references.has(transaction.reference))
      issues.push(
        financeError(
          "ledger",
          "duplicate-reference",
          `Reference ${transaction.reference} is duplicated.`,
        ),
      );
    references.add(transaction.reference);
  }
  return issues;
}

export function reconcilePackageLedger(account: PackageAccount): {
  valid: boolean;
  issues: FinanceIssue[];
  balance: number;
  available: number;
} {
  const issues: FinanceIssue[] = [];
  const ordered = [...account.ledger].sort((a, b) =>
    a.occurredAt.localeCompare(b.occurredAt),
  );
  let balance = 0;
  let reserved = 0;
  let frozen = 0;
  for (const transaction of ordered) {
    if (transaction.kind === "reserve") reserved += transaction.credits;
    else if (transaction.kind === "release") reserved -= transaction.credits;
    else if (transaction.kind === "freeze") frozen += transaction.credits;
    else if (transaction.kind === "unfreeze") frozen -= transaction.credits;
    else balance += transaction.signedCredits;
    const available = balance - reserved - frozen;
    if (
      !["reserve", "release", "freeze", "unfreeze"].includes(transaction.kind)
    ) {
      const expected =
        transaction.kind === "adjustment"
          ? transaction.signedCredits
          : transaction.credits * signedDirection[transaction.kind];
      if (transaction.signedCredits !== expected)
        issues.push(
          financeError(
            "ledger",
            "direction",
            `Transaction ${transaction.id} has an invalid signed amount.`,
          ),
        );
    }
    if (reserved < 0)
      issues.push(
        financeError(
          "ledger",
          "negative-reserved",
          `Transaction ${transaction.id} releases unreserved credits.`,
        ),
      );
    if (frozen < 0)
      issues.push(
        financeError(
          "ledger",
          "negative-frozen",
          `Transaction ${transaction.id} unfreezes unavailable credits.`,
        ),
      );
    if (available < 0)
      issues.push(
        financeError(
          "ledger",
          "negative-available",
          `Transaction ${transaction.id} produces a negative available balance.`,
        ),
      );
    if (transaction.balanceAfter !== balance)
      issues.push(
        financeError(
          "ledger",
          "balance-after",
          `Transaction ${transaction.id} balance should be ${balance}.`,
        ),
      );
    if (transaction.availableAfter !== available)
      issues.push(
        financeError(
          "ledger",
          "available-after",
          `Transaction ${transaction.id} available balance should be ${available}.`,
        ),
      );
  }
  return {
    valid: !issues.length,
    issues,
    balance,
    available: balance - reserved - frozen,
  };
}

export function requestCreditFreeze(
  account: PackageAccount,
  freeze: CreditFreeze,
  existing: CreditFreeze[],
) {
  const issues = validatePackageAccount(account);
  if (freeze.accountId !== account.id)
    issues.push(
      financeError(
        "accountId",
        "mismatch",
        "Freeze belongs to another package account.",
      ),
    );
  const starts = Date.parse(freeze.startsAt);
  const ends = Date.parse(freeze.endsAt);
  if (ends <= starts)
    issues.push(
      financeError("endsAt", "order", "Freeze end must follow start."),
    );
  const days = Math.ceil((ends - starts) / 86400000);
  const remaining = account.freezeDaysAllowed - account.freezeDaysUsed;
  if (days > remaining)
    issues.push(
      financeError(
        "endsAt",
        "allowance",
        `Only ${remaining} freeze day(s) remain.`,
      ),
    );
  if (freeze.reason.trim().length < 10)
    issues.push(
      financeError(
        "reason",
        "required",
        "A meaningful freeze reason is required.",
      ),
    );
  const overlap = existing.some(
    (item) =>
      item.accountId === account.id &&
      !["declined", "ended"].includes(item.status) &&
      starts < Date.parse(item.endsAt) &&
      ends > Date.parse(item.startsAt),
  );
  if (overlap)
    issues.push(
      financeError(
        "startsAt",
        "overlap",
        "Freeze overlaps an existing request.",
      ),
    );
  return {
    freeze,
    days,
    issues,
    accepted: !issues.some((issue) => issue.severity === "error"),
  };
}

export function approveCreditFreeze(
  account: PackageAccount,
  freeze: CreditFreeze,
  approverId: string,
  at = new Date(),
) {
  const issues: FinanceIssue[] = [];
  if (freeze.status !== "requested")
    issues.push(
      financeError(
        "status",
        "not-requested",
        "Only a requested freeze can be approved.",
      ),
    );
  if (!approverId)
    issues.push(
      financeError(
        "approvedBy",
        "required",
        "Freeze approval requires an approver.",
      ),
    );
  const days = Math.ceil(
    (Date.parse(freeze.endsAt) - Date.parse(freeze.startsAt)) / 86400000,
  );
  if (account.freezeDaysUsed + days > account.freezeDaysAllowed)
    issues.push(
      financeError(
        "endsAt",
        "allowance",
        "Freeze exceeds the remaining allowance.",
      ),
    );
  if (issues.length)
    return {
      account,
      freeze,
      issues,
      approved: false,
    };
  const extendedExpiry = account.expiresAt
    ? new Date(Date.parse(account.expiresAt) + days * 86400000).toISOString()
    : undefined;
  return {
    account: {
      ...account,
      freezeDaysUsed: account.freezeDaysUsed + days,
      expiresAt: extendedExpiry,
    },
    freeze: {
      ...freeze,
      status: "approved" as const,
      approvedBy: approverId,
      approvedAt: at.toISOString(),
    },
    issues,
    approved: true,
  };
}

export function transferPackageCredits(
  source: PackageAccount,
  destination: PackageAccount,
  credits: number,
  reference: string,
  actorId: string,
  at = new Date(),
) {
  const issues = [
    ...validatePackageAccount(source),
    ...validatePackageAccount(destination),
  ];
  if (!source.transferAllowed)
    issues.push(
      financeError(
        "source",
        "policy",
        "Source package does not allow transfers.",
      ),
    );
  if (source.id === destination.id)
    issues.push(
      financeError(
        "destination",
        "same-account",
        "Source and destination must differ.",
      ),
    );
  if (source.guardianId !== destination.guardianId)
    issues.push(
      financeError(
        "destination",
        "guardian-scope",
        "Transfers are limited to the same guardian account.",
      ),
    );
  if (credits <= 0)
    issues.push(
      financeError("credits", "positive", "Transfer credits must be positive."),
    );
  if (packageBalances(source).available < credits)
    issues.push(
      financeError(
        "credits",
        "insufficient",
        "Source package has insufficient available credits.",
      ),
    );
  if (!reference.trim())
    issues.push(
      financeError("reference", "required", "Transfer reference is required."),
    );
  if (
    source.ledger.some((item) => item.reference.startsWith(reference)) ||
    destination.ledger.some((item) => item.reference.startsWith(reference))
  )
    issues.push(
      financeError(
        "reference",
        "duplicate",
        "Transfer reference has already been used.",
      ),
    );
  if (issues.some((issue) => issue.severity === "error"))
    return {
      source,
      destination,
      issues,
      transferred: false,
    };
  const timestamp = at.toISOString();
  const sourceBalances = packageBalances(source);
  const destinationBalances = packageBalances(destination);
  const outId = `${reference}:out`;
  const inId = `${reference}:in`;
  const out: CreditTransaction = {
    id: outId,
    accountId: source.id,
    kind: "transfer-out",
    credits,
    signedCredits: -credits,
    balanceAfter: sourceBalances.total - credits,
    availableAfter: sourceBalances.available - credits,
    occurredAt: timestamp,
    reference: `${reference}:out`,
    relatedTransactionId: inId,
    actorId,
  };
  const incoming: CreditTransaction = {
    id: inId,
    accountId: destination.id,
    kind: "transfer-in",
    credits,
    signedCredits: credits,
    balanceAfter: destinationBalances.total + credits,
    availableAfter: destinationBalances.available + credits,
    occurredAt: timestamp,
    reference: `${reference}:in`,
    relatedTransactionId: outId,
    actorId,
  };
  return {
    source: {
      ...source,
      transferredOut: source.transferredOut + credits,
      ledger: [...source.ledger, out],
    },
    destination: {
      ...destination,
      transferredIn: destination.transferredIn + credits,
      ledger: [...destination.ledger, incoming],
    },
    transactions: {
      out,
      incoming,
    },
    issues,
    transferred: true,
  };
}

export interface DiscountRule {
  id: string;
  code: string;
  name: string;
  type: "percentage" | "fixed";
  value: number;
  startsAt: string;
  endsAt?: string;
  minimumSubtotalCents: number;
  maximumDiscountCents?: number;
  eligibleSubjectIds: string[];
  eligiblePackageIds: string[];
  guardianId?: string;
  maximumUses?: number;
  uses: number;
  stackable: boolean;
  active: boolean;
}

export interface BillingLine {
  id: string;
  description: string;
  quantity: number;
  unitCents: number;
  taxRate: number;
  subjectId?: string;
  packageId?: string;
  discountCents: number;
}

export interface BillingPayment {
  id: string;
  amountCents: number;
  method: "card" | "bank" | "cash" | "credit";
  status: "pending" | "captured" | "failed" | "refunded" | "part-refunded";
  paidAt: string;
  reference: string;
  refundedCents: number;
}

export interface BillingInvoice {
  id: string;
  number: string;
  guardianId: string;
  studentId: string;
  issuedAt: string;
  dueAt: string;
  currency: string;
  status: "draft" | "sent" | "partial" | "paid" | "overdue" | "void";
  lines: BillingLine[];
  payments: BillingPayment[];
  discountIds: string[];
  note?: string;
}

export function validateDiscountRule(
  rule: DiscountRule,
  now = new Date(),
): FinanceIssue[] {
  const issues: FinanceIssue[] = [];
  if (!rule.code.trim())
    issues.push(financeError("code", "required", "Discount code is required."));
  if (!rule.name.trim())
    issues.push(financeError("name", "required", "Discount name is required."));
  if (rule.value <= 0)
    issues.push(
      financeError("value", "positive", "Discount value must be positive."),
    );
  if (rule.type === "percentage" && rule.value > 100)
    issues.push(
      financeError(
        "value",
        "percentage",
        "Percentage discount cannot exceed 100.",
      ),
    );
  if (rule.endsAt && Date.parse(rule.endsAt) <= Date.parse(rule.startsAt))
    issues.push(
      financeError("endsAt", "order", "Discount end must follow start."),
    );
  if (rule.active && rule.endsAt && Date.parse(rule.endsAt) < now.getTime())
    issues.push(
      financeWarning(
        "endsAt",
        "expired",
        "Active discount has passed its end date.",
      ),
    );
  if (rule.maximumUses !== undefined && rule.uses > rule.maximumUses)
    issues.push(
      financeError(
        "uses",
        "maximum",
        "Discount use count exceeds its maximum.",
      ),
    );
  return issues;
}

export function applyDiscounts(
  invoice: BillingInvoice,
  rules: DiscountRule[],
  at = new Date(),
) {
  const issues: FinanceIssue[] = [];
  const active = rules.filter((rule) => {
    if (!rule.active) return false;
    if (Date.parse(rule.startsAt) > at.getTime()) return false;
    if (rule.endsAt && Date.parse(rule.endsAt) < at.getTime()) return false;
    if (rule.maximumUses !== undefined && rule.uses >= rule.maximumUses)
      return false;
    if (rule.guardianId && rule.guardianId !== invoice.guardianId) return false;
    return true;
  });
  if (
    active.filter((rule) => !rule.stackable).length > 1 ||
    (active.some((rule) => !rule.stackable) && active.length > 1)
  )
    issues.push(
      financeError(
        "discountIds",
        "stacking",
        "Non-stackable discounts cannot be combined.",
      ),
    );
  const lines = invoice.lines.map((line) => {
    const subtotal = line.quantity * line.unitCents;
    let remaining = subtotal;
    let discountCents = 0;
    for (const rule of active) {
      if (subtotal < rule.minimumSubtotalCents) continue;
      if (
        rule.eligibleSubjectIds.length &&
        (!line.subjectId || !rule.eligibleSubjectIds.includes(line.subjectId))
      )
        continue;
      if (
        rule.eligiblePackageIds.length &&
        (!line.packageId || !rule.eligiblePackageIds.includes(line.packageId))
      )
        continue;
      let amount =
        rule.type === "percentage"
          ? Math.round((remaining * rule.value) / 100)
          : rule.value;
      if (rule.maximumDiscountCents !== undefined)
        amount = Math.min(amount, rule.maximumDiscountCents);
      amount = Math.min(amount, remaining);
      discountCents += amount;
      remaining -= amount;
    }
    return {
      ...line,
      discountCents,
    };
  });
  return {
    invoice: {
      ...invoice,
      lines,
      discountIds: active.map((rule) => rule.id),
    },
    appliedRules: active,
    issues,
  };
}

export function billingTotals(invoice: BillingInvoice, asOf = new Date()) {
  const issues: FinanceIssue[] = [];
  let subtotalCents = 0;
  let discountCents = 0;
  let taxCents = 0;
  for (const line of invoice.lines) {
    if (line.quantity <= 0)
      issues.push(
        financeError(
          "lines",
          "quantity",
          `Line ${line.id} quantity must be positive.`,
        ),
      );
    if (line.unitCents < 0)
      issues.push(
        financeError(
          "lines",
          "unit-price",
          `Line ${line.id} price cannot be negative.`,
        ),
      );
    if (line.taxRate < 0 || line.taxRate > 1)
      issues.push(
        financeError(
          "lines",
          "tax-rate",
          `Line ${line.id} tax rate must be between zero and one.`,
        ),
      );
    const subtotal = line.quantity * line.unitCents;
    const discount = Math.min(Math.max(0, line.discountCents), subtotal);
    subtotalCents += subtotal;
    discountCents += discount;
    taxCents += Math.round((subtotal - discount) * line.taxRate);
  }
  const totalCents = subtotalCents - discountCents + taxCents;
  const capturedCents = invoice.payments
    .filter((payment) =>
      ["captured", "part-refunded", "refunded"].includes(payment.status),
    )
    .reduce(
      (sum, payment) => sum + payment.amountCents - payment.refundedCents,
      0,
    );
  const balanceCents = Math.max(0, totalCents - capturedCents);
  const status =
    invoice.status === "void" || invoice.status === "draft"
      ? invoice.status
      : balanceCents === 0
        ? "paid"
        : capturedCents > 0
          ? "partial"
          : Date.parse(invoice.dueAt) < asOf.getTime()
            ? "overdue"
            : "sent";
  return {
    subtotalCents,
    discountCents,
    taxCents,
    totalCents,
    capturedCents,
    balanceCents,
    status,
    issues,
  };
}

export function recordInvoicePayment(
  invoice: BillingInvoice,
  payment: BillingPayment,
) {
  const totals = billingTotals(invoice);
  const issues = [...totals.issues];
  if (invoice.status === "void")
    issues.push(
      financeError("status", "void", "A void invoice cannot receive payment."),
    );
  if (payment.amountCents <= 0)
    issues.push(
      financeError(
        "amountCents",
        "positive",
        "Payment amount must be positive.",
      ),
    );
  if (payment.amountCents > totals.balanceCents)
    issues.push(
      financeWarning(
        "amountCents",
        "overpayment",
        "Payment exceeds the invoice balance.",
      ),
    );
  if (!payment.reference.trim())
    issues.push(
      financeError("reference", "required", "Payment reference is required."),
    );
  if (invoice.payments.some((item) => item.reference === payment.reference))
    issues.push(
      financeError(
        "reference",
        "duplicate",
        "Payment reference is already recorded.",
      ),
    );
  if (issues.some((issue) => issue.severity === "error"))
    return {
      invoice,
      issues,
      recorded: false,
    };
  const changed: BillingInvoice = {
    ...invoice,
    payments: [
      ...invoice.payments,
      {
        ...payment,
        status: "captured",
      },
    ],
  };
  return {
    invoice: {
      ...changed,
      status: billingTotals(changed).status,
    },
    issues,
    recorded: true,
  };
}

export function refundInvoicePayment(
  invoice: BillingInvoice,
  paymentId: string,
  amountCents: number,
  reason: string,
) {
  const issues: FinanceIssue[] = [];
  const payment = invoice.payments.find((item) => item.id === paymentId);
  if (!payment)
    issues.push(
      financeError("paymentId", "not-found", "Payment does not exist."),
    );
  if (payment && !["captured", "part-refunded"].includes(payment.status))
    issues.push(
      financeError("paymentId", "status", "Payment is not refundable."),
    );
  if (amountCents <= 0)
    issues.push(
      financeError(
        "amountCents",
        "positive",
        "Refund amount must be positive.",
      ),
    );
  if (payment && payment.refundedCents + amountCents > payment.amountCents)
    issues.push(
      financeError(
        "amountCents",
        "maximum",
        "Refund exceeds the unrefunded payment amount.",
      ),
    );
  if (reason.trim().length < 10)
    issues.push(
      financeError(
        "reason",
        "required",
        "A meaningful refund reason is required.",
      ),
    );
  if (!payment || issues.length)
    return {
      invoice,
      issues,
      refunded: false,
    };
  const refunded = payment.refundedCents + amountCents;
  const changed: BillingInvoice = {
    ...invoice,
    payments: invoice.payments.map((item) =>
      item.id === paymentId
        ? {
            ...item,
            refundedCents: refunded,
            status:
              refunded === item.amountCents ? "refunded" : "part-refunded",
          }
        : item,
    ),
    note: [invoice.note, `Refund: ${reason.trim()}`].filter(Boolean).join("\n"),
  };
  return {
    invoice: {
      ...changed,
      status: billingTotals(changed).status,
    },
    issues,
    refunded: true,
  };
}

export interface TutorContract {
  id: string;
  tutorId: string;
  startsAt: string;
  endsAt?: string;
  status: "draft" | "active" | "ended" | "terminated";
  currency: string;
  employmentType: "employee" | "contractor";
  signedAt?: string;
  signedByTutorAt?: string;
  rateRules: TutorRateRule[];
}

export interface TutorRateRule {
  id: string;
  kind:
    "teaching" | "planning" | "admin" | "meeting" | "cancellation" | "travel";
  subjectId?: string;
  delivery?: "in-person" | "online";
  effectiveFrom: string;
  effectiveUntil?: string;
  hourlyCents: number;
  minimumMinutes: number;
}

export interface WorkEntry {
  id: string;
  tutorId: string;
  contractId: string;
  kind: TutorRateRule["kind"];
  subjectId?: string;
  delivery?: "in-person" | "online";
  lessonId?: string;
  startsAt: string;
  endsAt: string;
  minutes: number;
  status: "draft" | "submitted" | "approved" | "paid" | "rejected";
  note?: string;
}

export interface PayrollAdjustment {
  id: string;
  tutorId: string;
  kind: "bonus" | "deduction" | "reimbursement" | "correction";
  amountCents: number;
  reason: string;
  approvedBy?: string;
  approvedAt?: string;
}

export function validateContract(contract: TutorContract): FinanceIssue[] {
  const issues: FinanceIssue[] = [];
  if (!contract.tutorId)
    issues.push(
      financeError("tutorId", "required", "Contract tutor is required."),
    );
  if (!contract.currency.trim())
    issues.push(
      financeError("currency", "required", "Contract currency is required."),
    );
  if (
    contract.endsAt &&
    Date.parse(contract.endsAt) <= Date.parse(contract.startsAt)
  )
    issues.push(
      financeError("endsAt", "order", "Contract end must follow start."),
    );
  if (
    contract.status === "active" &&
    (!contract.signedAt || !contract.signedByTutorAt)
  )
    issues.push(
      financeError(
        "status",
        "signature",
        "Active contract requires both signatures.",
      ),
    );
  if (!contract.rateRules.length)
    issues.push(
      financeError(
        "rateRules",
        "required",
        "Contract needs at least one rate rule.",
      ),
    );
  for (const rule of contract.rateRules) {
    if (rule.hourlyCents < 0)
      issues.push(
        financeError(
          "rateRules",
          "negative-rate",
          `Rate ${rule.id} cannot be negative.`,
        ),
      );
    if (rule.minimumMinutes < 0)
      issues.push(
        financeError(
          "rateRules",
          "negative-minimum",
          `Rate ${rule.id} minimum cannot be negative.`,
        ),
      );
    if (
      rule.effectiveUntil &&
      Date.parse(rule.effectiveUntil) <= Date.parse(rule.effectiveFrom)
    )
      issues.push(
        financeError(
          "rateRules",
          "date-order",
          `Rate ${rule.id} end must follow start.`,
        ),
      );
  }
  return issues;
}

export function resolveRate(entry: WorkEntry, contract: TutorContract) {
  const issues = validateContract(contract);
  if (entry.tutorId !== contract.tutorId)
    issues.push(
      financeError(
        "tutorId",
        "contract",
        "Work entry tutor does not match the contract.",
      ),
    );
  if (entry.contractId !== contract.id)
    issues.push(
      financeError(
        "contractId",
        "mismatch",
        "Work entry references another contract.",
      ),
    );
  if (
    Date.parse(entry.startsAt) < Date.parse(contract.startsAt) ||
    (contract.endsAt && Date.parse(entry.endsAt) > Date.parse(contract.endsAt))
  )
    issues.push(
      financeError(
        "startsAt",
        "outside-contract",
        "Work entry falls outside the contract period.",
      ),
    );
  const applicable = contract.rateRules
    .filter(
      (rule) =>
        rule.kind === entry.kind &&
        (!rule.subjectId || rule.subjectId === entry.subjectId) &&
        (!rule.delivery || rule.delivery === entry.delivery) &&
        Date.parse(rule.effectiveFrom) <= Date.parse(entry.startsAt) &&
        (!rule.effectiveUntil ||
          Date.parse(rule.effectiveUntil) >= Date.parse(entry.endsAt)),
    )
    .sort((a, b) => {
      const specificityA =
        Number(Boolean(a.subjectId)) + Number(Boolean(a.delivery));
      const specificityB =
        Number(Boolean(b.subjectId)) + Number(Boolean(b.delivery));
      return (
        specificityB - specificityA ||
        b.effectiveFrom.localeCompare(a.effectiveFrom)
      );
    });
  if (!applicable.length)
    issues.push(
      financeError(
        "rateRules",
        "missing",
        "No contract rate applies to this work entry.",
      ),
    );
  if (
    applicable.length > 1 &&
    applicable[0].subjectId === applicable[1].subjectId &&
    applicable[0].delivery === applicable[1].delivery &&
    applicable[0].effectiveFrom === applicable[1].effectiveFrom
  )
    issues.push(
      financeError(
        "rateRules",
        "ambiguous",
        "Multiple equally specific rates apply.",
      ),
    );
  const rule = applicable[0];
  const payableMinutes = rule
    ? Math.max(entry.minutes, rule.minimumMinutes)
    : entry.minutes;
  return {
    rule,
    payableMinutes,
    amountCents: rule
      ? Math.round((payableMinutes / 60) * rule.hourlyCents)
      : 0,
    issues,
  };
}

export function calculatePayroll(
  entries: WorkEntry[],
  contracts: TutorContract[],
  adjustments: PayrollAdjustment[],
) {
  const issues: FinanceIssue[] = [];
  const tutorTotals = new Map<
    string,
    {
      grossCents: number;
      adjustmentsCents: number;
      netCents: number;
      entryIds: string[];
      adjustmentIds: string[];
    }
  >();
  const entryIds = new Set<string>();
  for (const entry of entries) {
    if (entryIds.has(entry.id))
      issues.push(
        financeError(
          "entries",
          "duplicate",
          `Work entry ${entry.id} is duplicated.`,
        ),
      );
    entryIds.add(entry.id);
    if (entry.status !== "approved")
      issues.push(
        financeError(
          "entries",
          "not-approved",
          `Work entry ${entry.id} is not approved.`,
        ),
      );
    const contract = contracts.find((item) => item.id === entry.contractId);
    if (!contract) {
      issues.push(
        financeError(
          "entries",
          "contract",
          `Work entry ${entry.id} has no contract.`,
        ),
      );
      continue;
    }
    const resolved = resolveRate(entry, contract);
    issues.push(...resolved.issues);
    const current = tutorTotals.get(entry.tutorId) ?? {
      grossCents: 0,
      adjustmentsCents: 0,
      netCents: 0,
      entryIds: [],
      adjustmentIds: [],
    };
    current.grossCents += resolved.amountCents;
    current.entryIds.push(entry.id);
    tutorTotals.set(entry.tutorId, current);
  }
  for (const adjustment of adjustments) {
    if (!adjustment.approvedAt || !adjustment.approvedBy)
      issues.push(
        financeError(
          "adjustments",
          "approval",
          `Adjustment ${adjustment.id} is not approved.`,
        ),
      );
    if (adjustment.amountCents < 0)
      issues.push(
        financeError(
          "adjustments",
          "negative",
          `Adjustment ${adjustment.id} amount must be nonnegative.`,
        ),
      );
    if (adjustment.reason.trim().length < 10)
      issues.push(
        financeError(
          "adjustments",
          "reason",
          `Adjustment ${adjustment.id} needs a meaningful reason.`,
        ),
      );
    const current = tutorTotals.get(adjustment.tutorId) ?? {
      grossCents: 0,
      adjustmentsCents: 0,
      netCents: 0,
      entryIds: [],
      adjustmentIds: [],
    };
    const direction = adjustment.kind === "deduction" ? -1 : 1;
    current.adjustmentsCents += direction * adjustment.amountCents;
    current.adjustmentIds.push(adjustment.id);
    tutorTotals.set(adjustment.tutorId, current);
  }
  const totals = [...tutorTotals.entries()].map(([tutorId, total]) => ({
    tutorId,
    ...total,
    netCents: total.grossCents + total.adjustmentsCents,
  }));
  if (totals.some((total) => total.netCents < 0))
    issues.push(
      financeError(
        "totals",
        "negative-net",
        "A tutor payroll total is negative.",
      ),
    );
  return {
    totals,
    issues,
    grossCents: totals.reduce((sum, total) => sum + total.grossCents, 0),
    adjustmentCents: totals.reduce(
      (sum, total) => sum + total.adjustmentsCents,
      0,
    ),
    netCents: totals.reduce((sum, total) => sum + total.netCents, 0),
    valid: !issues.some((issue) => issue.severity === "error"),
  };
}

export interface Expense {
  id: string;
  categoryId: string;
  vendor: string;
  occurredAt: string;
  amountCents: number;
  taxCents: number;
  currency: string;
  status: "draft" | "submitted" | "approved" | "paid" | "void";
  claimantId?: string;
  receiptReference?: string;
  note: string;
  approvedBy?: string;
}

export interface Budget {
  id: string;
  categoryId: string;
  name: string;
  startsAt: string;
  endsAt: string;
  amountCents: number;
  warningPercent: number;
}

export function validateExpense(
  expense: Expense,
  receiptThresholdCents: number,
): FinanceIssue[] {
  const issues: FinanceIssue[] = [];
  if (!expense.vendor.trim())
    issues.push(
      financeError("vendor", "required", "Expense vendor is required."),
    );
  if (expense.amountCents <= 0)
    issues.push(
      financeError(
        "amountCents",
        "positive",
        "Expense amount must be positive.",
      ),
    );
  if (expense.taxCents < 0 || expense.taxCents > expense.amountCents)
    issues.push(
      financeError(
        "taxCents",
        "range",
        "Tax must be between zero and the expense total.",
      ),
    );
  if (!expense.currency.trim())
    issues.push(
      financeError("currency", "required", "Expense currency is required."),
    );
  if (expense.amountCents >= receiptThresholdCents && !expense.receiptReference)
    issues.push(
      financeError(
        "receiptReference",
        "required",
        "A receipt is required above the threshold.",
      ),
    );
  if (["approved", "paid"].includes(expense.status) && !expense.approvedBy)
    issues.push(
      financeError(
        "approvedBy",
        "required",
        "Approved expenses require an approver.",
      ),
    );
  return issues;
}

export function budgetPosition(budget: Budget, expenses: Expense[]) {
  const issues: FinanceIssue[] = [];
  if (Date.parse(budget.endsAt) <= Date.parse(budget.startsAt))
    issues.push(
      financeError("endsAt", "order", "Budget end must follow start."),
    );
  if (budget.amountCents < 0)
    issues.push(
      financeError(
        "amountCents",
        "nonnegative",
        "Budget amount cannot be negative.",
      ),
    );
  if (budget.warningPercent < 0 || budget.warningPercent > 100)
    issues.push(
      financeError(
        "warningPercent",
        "range",
        "Warning percent must be between zero and 100.",
      ),
    );
  const applicable = expenses.filter(
    (expense) =>
      expense.categoryId === budget.categoryId &&
      !["draft", "void"].includes(expense.status) &&
      Date.parse(expense.occurredAt) >= Date.parse(budget.startsAt) &&
      Date.parse(expense.occurredAt) <= Date.parse(budget.endsAt),
  );
  const committedCents = applicable.reduce(
    (sum, expense) => sum + expense.amountCents,
    0,
  );
  const paidCents = applicable
    .filter((expense) => expense.status === "paid")
    .reduce((sum, expense) => sum + expense.amountCents, 0);
  const remainingCents = budget.amountCents - committedCents;
  const usedPercent = budget.amountCents
    ? Math.round((committedCents / budget.amountCents) * 100)
    : committedCents
      ? 100
      : 0;
  return {
    budget,
    applicable,
    committedCents,
    paidCents,
    remainingCents,
    usedPercent,
    warning: usedPercent >= budget.warningPercent,
    exceeded: remainingCents < 0,
    issues,
  };
}

export type GovernanceRole =
  | "owner"
  | "administrator"
  | "academic-lead"
  | "safeguarding-lead"
  | "finance"
  | "tutor"
  | "guardian"
  | "student";

export type GovernanceAction =
  "view" | "create" | "edit" | "delete" | "approve" | "export" | "restore";

export interface PermissionGrant {
  id: string;
  principalId: string;
  role: GovernanceRole;
  resource: string;
  actions: GovernanceAction[];
  scopeIds: string[];
  startsAt: string;
  endsAt?: string;
  revokedAt?: string;
  grantedBy: string;
}

export interface ApprovalRequest {
  id: string;
  resource: string;
  resourceId: string;
  operation: string;
  requestedBy: string;
  requestedAt: string;
  requiredRole: GovernanceRole;
  status: "pending" | "approved" | "declined" | "expired";
  decidedBy?: string;
  decidedAt?: string;
  reason: string;
  payloadHash: string;
}

export interface AuditRecord {
  id: string;
  at: string;
  actorId: string;
  action: string;
  resource: string;
  resourceId: string;
  summary: string;
  before?: unknown;
  after?: unknown;
  reversibleUntil?: string;
  reversedBy?: string;
  reversedAt?: string;
}

export function permissionDecision(
  principalId: string,
  resource: string,
  action: GovernanceAction,
  grants: PermissionGrant[],
  scopeId?: string,
  at = new Date(),
) {
  const applicable = grants.filter(
    (grant) =>
      grant.principalId === principalId &&
      grant.resource === resource &&
      grant.actions.includes(action) &&
      !grant.revokedAt &&
      Date.parse(grant.startsAt) <= at.getTime() &&
      (!grant.endsAt || Date.parse(grant.endsAt) > at.getTime()),
  );
  const scoped = applicable.filter(
    (grant) =>
      !scopeId || !grant.scopeIds.length || grant.scopeIds.includes(scopeId),
  );
  return {
    allowed: scoped.length > 0,
    grants: scoped,
    reason: scoped.length
      ? "An active grant permits this operation."
      : applicable.length
        ? "Active grants do not include the requested scope."
        : "No active grant permits this operation.",
  };
}

export function decideApproval(
  request: ApprovalRequest,
  actorId: string,
  actorRoles: GovernanceRole[],
  decision: "approved" | "declined",
  reason: string,
  payloadHash: string,
  at = new Date(),
) {
  const issues: FinanceIssue[] = [];
  if (request.status !== "pending")
    issues.push(
      financeError(
        "status",
        "not-pending",
        "Only pending approvals can be decided.",
      ),
    );
  if (!actorRoles.includes(request.requiredRole))
    issues.push(
      financeError(
        "actor",
        "role",
        `Approval requires the ${request.requiredRole} role.`,
      ),
    );
  if (request.requestedBy === actorId)
    issues.push(
      financeError(
        "actor",
        "self-approval",
        "Requester cannot approve their own operation.",
      ),
    );
  if (request.payloadHash !== payloadHash)
    issues.push(
      financeError(
        "payloadHash",
        "changed",
        "The resource changed after approval was requested.",
      ),
    );
  if (reason.trim().length < 10)
    issues.push(
      financeError(
        "reason",
        "required",
        "Approval decision requires a meaningful reason.",
      ),
    );
  if (issues.length)
    return {
      request,
      issues,
      decided: false,
    };
  return {
    request: {
      ...request,
      status: decision,
      decidedBy: actorId,
      decidedAt: at.toISOString(),
      reason: reason.trim(),
    },
    issues,
    decided: true,
  };
}

export function guardedUndo(
  record: AuditRecord,
  current: unknown,
  actorId: string,
  at = new Date(),
) {
  const issues: FinanceIssue[] = [];
  if (!record.reversibleUntil)
    issues.push(
      financeError(
        "reversibleUntil",
        "irreversible",
        "This action is not reversible.",
      ),
    );
  if (
    record.reversibleUntil &&
    Date.parse(record.reversibleUntil) < at.getTime()
  )
    issues.push(
      financeError(
        "reversibleUntil",
        "expired",
        "The undo window has expired.",
      ),
    );
  if (record.reversedAt)
    issues.push(
      financeError(
        "reversedAt",
        "already-reversed",
        "This action was already reversed.",
      ),
    );
  if (JSON.stringify(current) !== JSON.stringify(record.after))
    issues.push(
      financeError(
        "current",
        "changed",
        "The resource changed after the audited action.",
      ),
    );
  if (issues.length)
    return {
      value: current,
      record,
      issues,
      undone: false,
    };
  return {
    value: record.before,
    record: {
      ...record,
      reversedBy: actorId,
      reversedAt: at.toISOString(),
    },
    issues,
    undone: true,
  };
}

export interface BackupBundle {
  product: "classfolio";
  schemaVersion: number;
  createdAt: string;
  createdBy: string;
  checksum: string;
  counts: Record<string, number>;
  payload: Record<string, unknown>;
}

export function validateBackupBundle(
  bundle: BackupBundle,
  supportedVersion: number,
  checksum: (payload: Record<string, unknown>) => string,
) {
  const issues: FinanceIssue[] = [];
  if (bundle.product !== "classfolio")
    issues.push(
      financeError("product", "mismatch", "Backup belongs to another product."),
    );
  if (bundle.schemaVersion !== supportedVersion)
    issues.push(
      financeError(
        "schemaVersion",
        "unsupported",
        `Schema version ${bundle.schemaVersion} is unsupported.`,
      ),
    );
  if (!Number.isFinite(Date.parse(bundle.createdAt)))
    issues.push(
      financeError("createdAt", "date", "Backup creation date is invalid."),
    );
  if (!bundle.createdBy)
    issues.push(
      financeError("createdBy", "required", "Backup creator is required."),
    );
  const actualChecksum = checksum(bundle.payload);
  if (bundle.checksum !== actualChecksum)
    issues.push(
      financeError(
        "checksum",
        "mismatch",
        "Backup checksum does not match its payload.",
      ),
    );
  for (const [collection, expected] of Object.entries(bundle.counts)) {
    const value = bundle.payload[collection];
    if (!Array.isArray(value))
      issues.push(
        financeError(
          `payload.${collection}`,
          "collection",
          `${collection} is not an array.`,
        ),
      );
    else if (value.length !== expected)
      issues.push(
        financeError(
          `counts.${collection}`,
          "mismatch",
          `${collection} count should be ${value.length}.`,
        ),
      );
  }
  return {
    valid: !issues.length,
    issues,
    actualChecksum,
  };
}
