export interface TutorApplication {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  status:
    | "applied"
    | "screening"
    | "interview"
    | "checks"
    | "offered"
    | "hired"
    | "declined"
    | "withdrawn";
  subjects: TutorSkill[];
  availability: AvailabilitySlot[];
  credentials: TutorCredential[];
  interviewScores: InterviewScore[];
  references: ReferenceCheck[];
  appliedAt: string;
  updatedAt: string;
  ownerId: string;
  desiredRateCents: number;
  notes: string[];
}

export interface TutorSkill {
  subject: string;
  minimumYear: number;
  maximumYear: number;
  level: "developing" | "proficient" | "expert";
  verified: boolean;
}

export interface AvailabilitySlot {
  id: string;
  weekday: number;
  start: string;
  end: string;
  timezone: string;
  delivery: "in-person" | "online" | "either";
  effectiveFrom: string;
  effectiveUntil?: string;
}

export interface TutorCredential {
  id: string;
  type:
    | "identity"
    | "background-check"
    | "right-to-work"
    | "qualification"
    | "first-aid"
    | "safeguarding-training";
  status: "requested" | "received" | "verified" | "rejected" | "expired";
  issuedAt?: string;
  expiresAt?: string;
  verifiedAt?: string;
  verifiedBy?: string;
  reference?: string;
}

export interface InterviewScore {
  id: string;
  interviewerId: string;
  occurredAt: string;
  subjectKnowledge: number;
  communication: number;
  safeguarding: number;
  reliability: number;
  recommendation: "strong-yes" | "yes" | "reserve" | "no";
  note: string;
}

export interface ReferenceCheck {
  id: string;
  refereeName: string;
  relationship: string;
  requestedAt: string;
  receivedAt?: string;
  satisfactory?: boolean;
  verifiedBy?: string;
}

export interface WorkforceIssue {
  path: string;
  code: string;
  message: string;
  severity: "error" | "warning";
}

const workforceError = (
  path: string,
  code: string,
  message: string,
): WorkforceIssue => ({
  path,
  code,
  message,
  severity: "error",
});

const workforceWarning = (
  path: string,
  code: string,
  message: string,
): WorkforceIssue => ({
  path,
  code,
  message,
  severity: "warning",
});

const timeMinutes = (time: string) => {
  const parts = time.split(":").map(Number);
  if (
    parts.length !== 2 ||
    !Number.isInteger(parts[0]) ||
    !Number.isInteger(parts[1])
  )
    return Number.NaN;
  return parts[0] * 60 + parts[1];
};

export function validateAvailabilitySlot(
  slot: AvailabilitySlot,
): WorkforceIssue[] {
  const issues: WorkforceIssue[] = [];
  if (slot.weekday < 0 || slot.weekday > 6)
    issues.push(
      workforceError(
        "weekday",
        "range",
        "Weekday must be between Sunday and Saturday.",
      ),
    );
  const start = timeMinutes(slot.start);
  const end = timeMinutes(slot.end);
  if (!Number.isFinite(start))
    issues.push(
      workforceError("start", "format", "Start must use HH:MM format."),
    );
  if (!Number.isFinite(end))
    issues.push(workforceError("end", "format", "End must use HH:MM format."));
  if (Number.isFinite(start) && Number.isFinite(end) && end <= start)
    issues.push(
      workforceError("end", "order", "Availability end must follow start."),
    );
  if (!slot.timezone.trim())
    issues.push(
      workforceError(
        "timezone",
        "required",
        "Availability timezone is required.",
      ),
    );
  if (
    slot.effectiveUntil &&
    Date.parse(slot.effectiveUntil) < Date.parse(slot.effectiveFrom)
  )
    issues.push(
      workforceError(
        "effectiveUntil",
        "order",
        "Availability end date must follow its start date.",
      ),
    );
  return issues;
}

export function validateTutorApplication(
  application: TutorApplication,
  now = new Date(),
): WorkforceIssue[] {
  const issues: WorkforceIssue[] = [];
  if (!application.firstName.trim())
    issues.push(
      workforceError("firstName", "required", "First name is required."),
    );
  if (!application.lastName.trim())
    issues.push(
      workforceError("lastName", "required", "Last name is required."),
    );
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(application.email))
    issues.push(
      workforceError("email", "format", "A valid email is required."),
    );
  if (!application.ownerId)
    issues.push(
      workforceError("ownerId", "required", "Recruitment owner is required."),
    );
  if (!application.subjects.length)
    issues.push(
      workforceError(
        "subjects",
        "required",
        "Record at least one teaching skill.",
      ),
    );
  if (application.desiredRateCents < 0)
    issues.push(
      workforceError(
        "desiredRateCents",
        "negative",
        "Desired rate cannot be negative.",
      ),
    );
  for (const skill of application.subjects) {
    if (!skill.subject.trim())
      issues.push(
        workforceError(
          "subjects",
          "subject",
          "Every skill requires a subject.",
        ),
      );
    if (skill.minimumYear > skill.maximumYear)
      issues.push(
        workforceError(
          "subjects",
          "year-range",
          `${skill.subject} minimum year exceeds maximum year.`,
        ),
      );
  }
  for (const slot of application.availability)
    issues.push(...validateAvailabilitySlot(slot));
  const slotIds = new Set<string>();
  for (const slot of application.availability) {
    if (slotIds.has(slot.id))
      issues.push(
        workforceError(
          "availability",
          "duplicate-id",
          `Availability ${slot.id} is duplicated.`,
        ),
      );
    slotIds.add(slot.id);
  }
  for (const credential of application.credentials) {
    if (
      credential.issuedAt &&
      credential.expiresAt &&
      Date.parse(credential.expiresAt) <= Date.parse(credential.issuedAt)
    )
      issues.push(
        workforceError(
          "credentials",
          "expiry-order",
          `${credential.type} expiry must follow issue date.`,
        ),
      );
    if (
      credential.status === "verified" &&
      (!credential.verifiedAt || !credential.verifiedBy)
    )
      issues.push(
        workforceError(
          "credentials",
          "verification",
          `${credential.type} verification metadata is incomplete.`,
        ),
      );
    if (
      credential.status === "verified" &&
      credential.expiresAt &&
      Date.parse(credential.expiresAt) <= now.getTime()
    )
      issues.push(
        workforceError(
          "credentials",
          "expired",
          `${credential.type} is marked verified but has expired.`,
        ),
      );
  }
  return issues;
}

const applicationMoves: Record<
  TutorApplication["status"],
  TutorApplication["status"][]
> = {
  applied: ["screening", "withdrawn"],
  screening: ["interview", "declined", "withdrawn"],
  interview: ["checks", "declined", "withdrawn"],
  checks: ["offered", "declined", "withdrawn"],
  offered: ["hired", "withdrawn"],
  hired: [],
  declined: [],
  withdrawn: [],
};

export function complianceState(
  credentials: TutorCredential[],
  required: TutorCredential["type"][],
  asOf = new Date(),
) {
  const current = credentials.filter(
    (credential) =>
      credential.status === "verified" &&
      (!credential.expiresAt ||
        Date.parse(credential.expiresAt) > asOf.getTime()),
  );
  const missing = required.filter(
    (type) => !current.some((credential) => credential.type === type),
  );
  const expiring = current.filter(
    (credential) =>
      credential.expiresAt &&
      Date.parse(credential.expiresAt) - asOf.getTime() <= 60 * 86400000,
  );
  return {
    eligible: missing.length === 0,
    current,
    missing,
    expiring,
  };
}

export function progressTutorApplication(
  application: TutorApplication,
  target: TutorApplication["status"],
  actorId: string,
  reason: string,
  at = new Date(),
) {
  const issues = validateTutorApplication(application, at);
  if (!applicationMoves[application.status].includes(target))
    issues.push(
      workforceError(
        "status",
        "transition",
        `${application.status} cannot move directly to ${target}.`,
      ),
    );
  if (["declined", "withdrawn"].includes(target) && reason.trim().length < 10)
    issues.push(
      workforceError(
        "reason",
        "required",
        "A meaningful outcome reason is required.",
      ),
    );
  if (target === "interview" && !application.availability.length)
    issues.push(
      workforceError(
        "availability",
        "required",
        "Availability is required before interview.",
      ),
    );
  if (target === "checks") {
    if (!application.interviewScores.length)
      issues.push(
        workforceError(
          "interviewScores",
          "required",
          "Interview scoring is required before checks.",
        ),
      );
    if (application.interviewScores.some((score) => score.safeguarding < 3))
      issues.push(
        workforceError(
          "interviewScores",
          "safeguarding",
          "Safeguarding score does not meet the minimum.",
        ),
      );
  }
  if (target === "offered") {
    const compliance = complianceState(
      application.credentials,
      [
        "identity",
        "background-check",
        "right-to-work",
        "safeguarding-training",
      ],
      at,
    );
    for (const type of compliance.missing)
      issues.push(
        workforceError(
          "credentials",
          "missing",
          `${type} must be current before an offer.`,
        ),
      );
    const satisfactory = application.references.filter(
      (reference) => reference.satisfactory,
    );
    if (satisfactory.length < 2)
      issues.push(
        workforceError(
          "references",
          "minimum",
          "Two satisfactory references are required.",
        ),
      );
  }
  if (target === "hired" && application.status !== "offered")
    issues.push(
      workforceError(
        "status",
        "offer",
        "Only an offered candidate can be hired.",
      ),
    );
  if (issues.some((issue) => issue.severity === "error"))
    return {
      application,
      issues,
      changed: false,
    };
  const timestamp = at.toISOString();
  return {
    application: {
      ...application,
      status: target,
      updatedAt: timestamp,
      notes: reason.trim()
        ? [...application.notes, `${timestamp} ${actorId}: ${reason.trim()}`]
        : application.notes,
    },
    issues,
    changed: true,
  };
}

export interface RoomResource {
  id: string;
  name: string;
  type: "room" | "device" | "book-set" | "sensory" | "science-kit" | "other";
  quantity: number;
  capacity?: number;
  features: string[];
  accessible: boolean;
  active: boolean;
  location: string;
  openTime?: string;
  closeTime?: string;
  turnaroundMinutes: number;
  maintenance: MaintenanceWindow[];
}

export interface MaintenanceWindow {
  id: string;
  startsAt: string;
  endsAt: string;
  reason: string;
  blocksUse: boolean;
}

export interface ResourceReservation {
  id: string;
  resourceId: string;
  lessonId: string;
  startsAt: string;
  endsAt: string;
  quantity: number;
  attendeeCount: number;
  requiredFeatures: string[];
  status: "held" | "confirmed" | "checked-out" | "returned" | "cancelled";
  reservedBy: string;
  conditionOut?: string;
  conditionIn?: string;
}

const overlaps = (aStart: string, aEnd: string, bStart: string, bEnd: string) =>
  Date.parse(aStart) < Date.parse(bEnd) &&
  Date.parse(aEnd) > Date.parse(bStart);

export function validateResource(resource: RoomResource): WorkforceIssue[] {
  const issues: WorkforceIssue[] = [];
  if (!resource.name.trim())
    issues.push(
      workforceError("name", "required", "Resource name is required."),
    );
  if (resource.quantity < 1)
    issues.push(
      workforceError(
        "quantity",
        "minimum",
        "Resource quantity must be at least one.",
      ),
    );
  if (resource.type === "room" && (!resource.capacity || resource.capacity < 1))
    issues.push(
      workforceError(
        "capacity",
        "required",
        "Rooms require a positive capacity.",
      ),
    );
  if (
    resource.openTime &&
    resource.closeTime &&
    timeMinutes(resource.closeTime) <= timeMinutes(resource.openTime)
  )
    issues.push(
      workforceError(
        "closeTime",
        "order",
        "Closing time must follow opening time.",
      ),
    );
  if (resource.turnaroundMinutes < 0)
    issues.push(
      workforceError(
        "turnaroundMinutes",
        "negative",
        "Turnaround cannot be negative.",
      ),
    );
  for (const window of resource.maintenance) {
    if (Date.parse(window.endsAt) <= Date.parse(window.startsAt))
      issues.push(
        workforceError(
          "maintenance",
          "order",
          `Maintenance ${window.id} ends before it starts.`,
        ),
      );
    if (!window.reason.trim())
      issues.push(
        workforceError(
          "maintenance",
          "reason",
          `Maintenance ${window.id} needs a reason.`,
        ),
      );
  }
  return issues;
}

export function reservationConflicts(
  reservation: ResourceReservation,
  resource: RoomResource,
  existing: ResourceReservation[],
): WorkforceIssue[] {
  const issues = validateResource(resource);
  if (!resource.active)
    issues.push(
      workforceError(
        "resourceId",
        "inactive",
        "Inactive resources cannot be reserved.",
      ),
    );
  if (reservation.resourceId !== resource.id)
    issues.push(
      workforceError(
        "resourceId",
        "mismatch",
        "Reservation resource does not match.",
      ),
    );
  if (Date.parse(reservation.endsAt) <= Date.parse(reservation.startsAt))
    issues.push(
      workforceError("endsAt", "order", "Reservation end must follow start."),
    );
  if (reservation.quantity < 1)
    issues.push(
      workforceError(
        "quantity",
        "minimum",
        "Reservation quantity must be positive.",
      ),
    );
  if (resource.capacity && reservation.attendeeCount > resource.capacity)
    issues.push(
      workforceError(
        "attendeeCount",
        "capacity",
        `${resource.name} capacity is ${resource.capacity}.`,
      ),
    );
  for (const feature of reservation.requiredFeatures)
    if (!resource.features.includes(feature))
      issues.push(
        workforceError(
          "requiredFeatures",
          "missing",
          `${resource.name} does not provide ${feature}.`,
        ),
      );
  for (const window of resource.maintenance)
    if (
      window.blocksUse &&
      overlaps(
        reservation.startsAt,
        reservation.endsAt,
        window.startsAt,
        window.endsAt,
      )
    )
      issues.push(
        workforceError(
          "startsAt",
          "maintenance",
          `${resource.name} is unavailable: ${window.reason}.`,
        ),
      );
  const competing = existing.filter(
    (item) =>
      item.resourceId === resource.id &&
      item.id !== reservation.id &&
      !["cancelled", "returned"].includes(item.status) &&
      overlaps(
        reservation.startsAt,
        reservation.endsAt,
        new Date(
          Date.parse(item.startsAt) - resource.turnaroundMinutes * 60000,
        ).toISOString(),
        new Date(
          Date.parse(item.endsAt) + resource.turnaroundMinutes * 60000,
        ).toISOString(),
      ),
  );
  const usedQuantity = competing.reduce((sum, item) => sum + item.quantity, 0);
  if (usedQuantity + reservation.quantity > resource.quantity)
    issues.push(
      workforceError(
        "quantity",
        "unavailable",
        `Only ${Math.max(0, resource.quantity - usedQuantity)} unit(s) are available.`,
      ),
    );
  if (resource.openTime && resource.closeTime) {
    const start = new Date(reservation.startsAt);
    const end = new Date(reservation.endsAt);
    const startMinute = start.getHours() * 60 + start.getMinutes();
    const endMinute = end.getHours() * 60 + end.getMinutes();
    if (
      startMinute < timeMinutes(resource.openTime) ||
      endMinute > timeMinutes(resource.closeTime)
    )
      issues.push(
        workforceError(
          "startsAt",
          "hours",
          "Reservation is outside resource opening hours.",
        ),
      );
  }
  return issues;
}

export function reserveResource(
  reservation: ResourceReservation,
  resource: RoomResource,
  existing: ResourceReservation[],
) {
  const issues = reservationConflicts(reservation, resource, existing);
  return {
    reservation: issues.some((issue) => issue.severity === "error")
      ? reservation
      : {
          ...reservation,
          status: "confirmed" as const,
        },
    issues,
    reserved: !issues.some((issue) => issue.severity === "error"),
  };
}

export interface ScheduleException {
  id: string;
  targetType: "center" | "room" | "tutor" | "student" | "cohort";
  targetId: string;
  kind:
    | "closure"
    | "unavailable"
    | "different-hours"
    | "remote-only"
    | "capacity-change";
  startsAt: string;
  endsAt: string;
  reason: string;
  replacementCapacity?: number;
  createdBy: string;
  createdAt: string;
}

export interface ScheduledSession {
  id: string;
  title: string;
  tutorId: string;
  studentIds: string[];
  cohortId?: string;
  roomId?: string;
  startsAt: string;
  endsAt: string;
  delivery: "in-person" | "online";
  subject: string;
  yearLevel: number;
  status: "scheduled" | "needs-substitute" | "cancelled" | "completed";
}

export function affectedSessions(
  exception: ScheduleException,
  sessions: ScheduledSession[],
) {
  return sessions.filter((session) => {
    if (
      !overlaps(
        exception.startsAt,
        exception.endsAt,
        session.startsAt,
        session.endsAt,
      )
    )
      return false;
    if (exception.targetType === "center") return true;
    if (exception.targetType === "room")
      return session.roomId === exception.targetId;
    if (exception.targetType === "tutor")
      return session.tutorId === exception.targetId;
    if (exception.targetType === "student")
      return session.studentIds.includes(exception.targetId);
    return session.cohortId === exception.targetId;
  });
}

export function applyScheduleException(
  exception: ScheduleException,
  sessions: ScheduledSession[],
) {
  const issues: WorkforceIssue[] = [];
  if (Date.parse(exception.endsAt) <= Date.parse(exception.startsAt))
    issues.push(
      workforceError("endsAt", "order", "Exception end must follow start."),
    );
  if (exception.reason.trim().length < 5)
    issues.push(
      workforceError(
        "reason",
        "required",
        "A useful exception reason is required.",
      ),
    );
  if (
    exception.kind === "capacity-change" &&
    (!exception.replacementCapacity || exception.replacementCapacity < 1)
  )
    issues.push(
      workforceError(
        "replacementCapacity",
        "required",
        "Capacity changes need a positive replacement capacity.",
      ),
    );
  if (issues.length)
    return {
      sessions,
      affected: [],
      issues,
    };
  const affected = affectedSessions(exception, sessions);
  const changed = sessions.map((session) => {
    if (!affected.some((item) => item.id === session.id)) return session;
    if (exception.targetType === "tutor" || exception.kind === "unavailable")
      return {
        ...session,
        status: "needs-substitute" as const,
      };
    if (exception.kind === "remote-only")
      return {
        ...session,
        delivery: "online" as const,
        roomId: undefined,
      };
    return {
      ...session,
      status: "cancelled" as const,
    };
  });
  return {
    sessions: changed,
    affected,
    issues,
  };
}

export interface SubstitutionCandidate {
  tutorId: string;
  skills: TutorSkill[];
  availability: AvailabilitySlot[];
  credentials: TutorCredential[];
  activeSessionCount: number;
  studentHistoryIds: string[];
  excludedStudentIds: string[];
  travelMinutes: number;
}

export interface RankedSubstitute {
  tutorId: string;
  eligible: boolean;
  score: number;
  reasons: string[];
  blockers: string[];
}

function slotCoversSession(slot: AvailabilitySlot, session: ScheduledSession) {
  const start = new Date(session.startsAt);
  const end = new Date(session.endsAt);
  const startMinute = start.getUTCHours() * 60 + start.getUTCMinutes();
  const endMinute = end.getUTCHours() * 60 + end.getUTCMinutes();
  return (
    slot.weekday === start.getUTCDay() &&
    timeMinutes(slot.start) <= startMinute &&
    timeMinutes(slot.end) >= endMinute &&
    Date.parse(slot.effectiveFrom) <= start.getTime() &&
    (!slot.effectiveUntil ||
      Date.parse(slot.effectiveUntil) >= end.getTime()) &&
    (slot.delivery === "either" || slot.delivery === session.delivery)
  );
}

export function rankSubstitutes(
  session: ScheduledSession,
  candidates: SubstitutionCandidate[],
  conflictingSessions: ScheduledSession[],
  requiredCredentials: TutorCredential["type"][] = [
    "background-check",
    "right-to-work",
    "safeguarding-training",
  ],
  asOf = new Date(),
): RankedSubstitute[] {
  return candidates
    .map((candidate) => {
      const blockers: string[] = [];
      const reasons: string[] = [];
      let score = 0;
      const skill = candidate.skills.find(
        (item) =>
          item.subject === session.subject &&
          item.minimumYear <= session.yearLevel &&
          item.maximumYear >= session.yearLevel &&
          item.verified,
      );
      if (!skill) blockers.push("No verified subject and year-level skill.");
      else {
        score +=
          skill.level === "expert"
            ? 35
            : skill.level === "proficient"
              ? 25
              : 15;
        reasons.push(`${skill.level} verified subject skill.`);
      }
      if (
        !candidate.availability.some((slot) => slotCoversSession(slot, session))
      )
        blockers.push("Tutor is not available for the full session.");
      else {
        score += 20;
        reasons.push("Availability covers the session.");
      }
      const compliance = complianceState(
        candidate.credentials,
        requiredCredentials,
        asOf,
      );
      if (!compliance.eligible)
        blockers.push(`Missing credentials: ${compliance.missing.join(", ")}.`);
      else {
        score += 20;
        reasons.push("Required credentials are current.");
      }
      const conflict = conflictingSessions.some(
        (other) =>
          other.tutorId === candidate.tutorId &&
          other.status !== "cancelled" &&
          overlaps(
            session.startsAt,
            session.endsAt,
            other.startsAt,
            other.endsAt,
          ),
      );
      if (conflict) blockers.push("Tutor has a conflicting session.");
      const excluded = session.studentIds.filter((studentId) =>
        candidate.excludedStudentIds.includes(studentId),
      );
      if (excluded.length)
        blockers.push("Tutor is excluded for an attending student.");
      const continuity = session.studentIds.filter((studentId) =>
        candidate.studentHistoryIds.includes(studentId),
      ).length;
      score += continuity * 8;
      if (continuity)
        reasons.push(`Continuity with ${continuity} attending student(s).`);
      score += Math.max(0, 15 - candidate.activeSessionCount);
      if (candidate.travelMinutes <= 20) {
        score += 10;
        reasons.push("Travel time is practical.");
      } else if (session.delivery === "in-person")
        reasons.push("Longer travel may reduce resilience.");
      return {
        tutorId: candidate.tutorId,
        eligible: blockers.length === 0,
        score: blockers.length ? 0 : score,
        reasons,
        blockers,
      };
    })
    .sort(
      (a, b) =>
        Number(b.eligible) - Number(a.eligible) ||
        b.score - a.score ||
        a.tutorId.localeCompare(b.tutorId),
    );
}

export interface WaitlistRequest {
  id: string;
  studentId: string;
  subject: string;
  yearLevel: number;
  earliestStart: string;
  latestEnd: string;
  weekdays: number[];
  delivery: "in-person" | "online" | "either";
  maximumPriceCents: number;
  joinedAt: string;
  priorityReason?: "returning" | "sibling" | "urgent-support";
  status: "waiting" | "offered" | "accepted" | "expired" | "withdrawn";
  offerExpiresAt?: string;
}

export interface OpenPlace {
  id: string;
  subject: string;
  minimumYear: number;
  maximumYear: number;
  startsAt: string;
  endsAt: string;
  delivery: "in-person" | "online";
  priceCents: number;
  remainingCapacity: number;
}

export function rankWaitlist(
  place: OpenPlace,
  requests: WaitlistRequest[],
  existingStudentSessions: ScheduledSession[],
) {
  return requests
    .filter((request) => request.status === "waiting")
    .map((request) => {
      const blockers: string[] = [];
      let suitability = 0;
      const start = new Date(place.startsAt);
      const end = new Date(place.endsAt);
      const startMinute = start.getHours() * 60 + start.getMinutes();
      const endMinute = end.getHours() * 60 + end.getMinutes();
      if (request.subject !== place.subject)
        blockers.push("Subject does not match.");
      if (
        request.yearLevel < place.minimumYear ||
        request.yearLevel > place.maximumYear
      )
        blockers.push("Year level is outside the place range.");
      if (!request.weekdays.includes(start.getDay()))
        blockers.push("Weekday does not match.");
      if (
        startMinute < timeMinutes(request.earliestStart) ||
        endMinute > timeMinutes(request.latestEnd)
      )
        blockers.push("Time is outside the requested window.");
      if (request.delivery !== "either" && request.delivery !== place.delivery)
        blockers.push("Delivery mode does not match.");
      if (place.priceCents > request.maximumPriceCents)
        blockers.push("Price exceeds the stated maximum.");
      if (place.remainingCapacity < 1)
        blockers.push("Place has no remaining capacity.");
      const conflict = existingStudentSessions.some(
        (session) =>
          session.studentIds.includes(request.studentId) &&
          session.status !== "cancelled" &&
          overlaps(
            session.startsAt,
            session.endsAt,
            place.startsAt,
            place.endsAt,
          ),
      );
      if (conflict)
        blockers.push("Student already has a session at this time.");
      suitability +=
        request.priorityReason === "urgent-support"
          ? 20
          : request.priorityReason === "returning"
            ? 10
            : request.priorityReason === "sibling"
              ? 5
              : 0;
      const waitingDays = Math.max(
        0,
        Math.floor((Date.now() - Date.parse(request.joinedAt)) / 86400000),
      );
      suitability += Math.min(60, waitingDays);
      return {
        request,
        eligible: blockers.length === 0,
        suitability,
        blockers,
      };
    })
    .sort(
      (a, b) =>
        Number(b.eligible) - Number(a.eligible) ||
        b.suitability - a.suitability ||
        a.request.joinedAt.localeCompare(b.request.joinedAt),
    );
}

export function offerWaitlistPlace(
  request: WaitlistRequest,
  place: OpenPlace,
  hoursToRespond: number,
  at = new Date(),
) {
  const issues: WorkforceIssue[] = [];
  if (request.status !== "waiting")
    issues.push(
      workforceError(
        "status",
        "not-waiting",
        "Only a waiting request can receive an offer.",
      ),
    );
  if (place.remainingCapacity < 1)
    issues.push(
      workforceError("remainingCapacity", "full", "No capacity remains."),
    );
  if (hoursToRespond < 1 || hoursToRespond > 168)
    issues.push(
      workforceError(
        "hoursToRespond",
        "range",
        "Offer window must be between one hour and seven days.",
      ),
    );
  if (issues.length)
    return {
      request,
      place,
      issues,
      offered: false,
    };
  const expiry = new Date(at);
  expiry.setHours(expiry.getHours() + hoursToRespond);
  return {
    request: {
      ...request,
      status: "offered" as const,
      offerExpiresAt: expiry.toISOString(),
    },
    place: {
      ...place,
      remainingCapacity: place.remainingCapacity - 1,
    },
    issues,
    offered: true,
  };
}

export interface Cohort {
  id: string;
  name: string;
  subject: string;
  minimumYear: number;
  maximumYear: number;
  minimumSize: number;
  maximumSize: number;
  tutorId: string;
  studentIds: string[];
  status: "forming" | "active" | "paused" | "completed" | "cancelled";
  startsAt: string;
  endsAt: string;
  sessionIds: string[];
}

export function validateCohort(
  cohort: Cohort,
  sessions: ScheduledSession[],
): WorkforceIssue[] {
  const issues: WorkforceIssue[] = [];
  if (!cohort.name.trim())
    issues.push(workforceError("name", "required", "Cohort name is required."));
  if (cohort.minimumYear > cohort.maximumYear)
    issues.push(
      workforceError(
        "maximumYear",
        "range",
        "Maximum year must not be below minimum year.",
      ),
    );
  if (cohort.minimumSize < 1)
    issues.push(
      workforceError(
        "minimumSize",
        "minimum",
        "Minimum cohort size must be positive.",
      ),
    );
  if (cohort.maximumSize < cohort.minimumSize)
    issues.push(
      workforceError(
        "maximumSize",
        "range",
        "Maximum cohort size must meet the minimum.",
      ),
    );
  if (cohort.studentIds.length > cohort.maximumSize)
    issues.push(
      workforceError(
        "studentIds",
        "capacity",
        "Cohort enrollment exceeds capacity.",
      ),
    );
  if (
    cohort.status === "active" &&
    cohort.studentIds.length < cohort.minimumSize
  )
    issues.push(
      workforceError(
        "studentIds",
        "minimum",
        "Active cohort does not meet minimum enrollment.",
      ),
    );
  const linked = cohort.sessionIds.map((id) =>
    sessions.find((session) => session.id === id),
  );
  if (linked.some((session) => !session))
    issues.push(
      workforceError(
        "sessionIds",
        "missing",
        "One or more cohort sessions do not exist.",
      ),
    );
  if (
    linked.some(
      (session) =>
        session &&
        (session.tutorId !== cohort.tutorId ||
          session.subject !== cohort.subject),
    )
  )
    issues.push(
      workforceError(
        "sessionIds",
        "mismatch",
        "Cohort sessions must use the cohort tutor and subject.",
      ),
    );
  return issues;
}

export interface OnlineSession {
  id: string;
  lessonId: string;
  provider: string;
  attendeeUrl: string;
  hostUrl: string;
  opensAt: string;
  closesAt: string;
  recordingEnabled: boolean;
  recordingConsentIds: string[];
  waitingRoom: boolean;
  status: "scheduled" | "open" | "ended" | "cancelled";
}

export function validateOnlineSession(
  online: OnlineSession,
  lesson: ScheduledSession,
): WorkforceIssue[] {
  const issues: WorkforceIssue[] = [];
  if (online.lessonId !== lesson.id)
    issues.push(
      workforceError(
        "lessonId",
        "mismatch",
        "Online session is linked to another lesson.",
      ),
    );
  if (lesson.delivery !== "online")
    issues.push(
      workforceError(
        "lessonId",
        "delivery",
        "Only online lessons can use an online session.",
      ),
    );
  if (!online.attendeeUrl.startsWith("https://"))
    issues.push(
      workforceError(
        "attendeeUrl",
        "secure-url",
        "Attendee URL must use HTTPS.",
      ),
    );
  if (!online.hostUrl.startsWith("https://"))
    issues.push(
      workforceError("hostUrl", "secure-url", "Host URL must use HTTPS."),
    );
  if (online.attendeeUrl === online.hostUrl)
    issues.push(
      workforceError(
        "hostUrl",
        "shared-host-link",
        "Host and attendee URLs must differ.",
      ),
    );
  if (Date.parse(online.opensAt) > Date.parse(lesson.startsAt))
    issues.push(
      workforceWarning(
        "opensAt",
        "late-open",
        "Online room opens after the lesson starts.",
      ),
    );
  if (Date.parse(online.closesAt) < Date.parse(lesson.endsAt))
    issues.push(
      workforceWarning(
        "closesAt",
        "early-close",
        "Online room closes before the lesson ends.",
      ),
    );
  if (
    online.recordingEnabled &&
    online.recordingConsentIds.length < lesson.studentIds.length
  )
    issues.push(
      workforceError(
        "recordingConsentIds",
        "consent",
        "Recording requires consent for every attending student.",
      ),
    );
  if (!online.waitingRoom)
    issues.push(
      workforceWarning(
        "waitingRoom",
        "disabled",
        "A waiting room is recommended for student safety.",
      ),
    );
  return issues;
}
