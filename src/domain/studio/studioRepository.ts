import type {
  AdmissionCandidate,
  AdmissionEvent,
  LearningGoal,
  LearningPlan,
  Accommodation,
  Intervention,
} from "./admissionsLearning";
import type {
  Cohort,
  OnlineSession,
  ResourceReservation,
  RoomResource,
  ScheduleException,
  ScheduledSession,
  TutorApplication,
  WaitlistRequest,
} from "./workforceScheduling";
import type {
  ApprovalRequest,
  AuditRecord,
  BillingInvoice,
  Budget,
  CreditFreeze,
  DiscountRule,
  Expense,
  PackageAccount,
  PermissionGrant,
  TutorContract,
  WorkEntry,
} from "./financeGovernance";
import type {
  CommunicationPreference,
  GuardianPortalGrant,
  HelpArticle,
  HomeworkAssignment,
  IncidentRecord,
  LessonPlan,
  MessageTemplate,
  OnboardingStep,
  PortalMessage,
  ReportDefinition,
  SafeguardingConcern,
} from "./deliveryCommunications";

export interface StudioData {
  version: number;
  updatedAt: string;
  admissions: AdmissionCandidate[];
  admissionEvents: AdmissionEvent[];
  learningPlans: LearningPlan[];
  learningGoals: LearningGoal[];
  accommodations: Accommodation[];
  interventions: Intervention[];
  tutorApplications: TutorApplication[];
  resources: RoomResource[];
  reservations: ResourceReservation[];
  scheduleExceptions: ScheduleException[];
  sessions: ScheduledSession[];
  waitlist: WaitlistRequest[];
  cohorts: Cohort[];
  onlineSessions: OnlineSession[];
  packages: PackageAccount[];
  creditFreezes: CreditFreeze[];
  invoices: BillingInvoice[];
  discounts: DiscountRule[];
  contracts: TutorContract[];
  workEntries: WorkEntry[];
  expenses: Expense[];
  budgets: Budget[];
  permissionGrants: PermissionGrant[];
  approvalRequests: ApprovalRequest[];
  auditRecords: AuditRecord[];
  lessonPlans: LessonPlan[];
  homework: HomeworkAssignment[];
  communicationPreferences: CommunicationPreference[];
  messageTemplates: MessageTemplate[];
  messages: PortalMessage[];
  portalGrants: GuardianPortalGrant[];
  safeguardingConcerns: SafeguardingConcern[];
  incidents: IncidentRecord[];
  reports: ReportDefinition[];
  helpArticles: HelpArticle[];
  onboardingSteps: OnboardingStep[];
}

export type StudioCollection = {
  [K in keyof StudioData]: StudioData[K] extends unknown[] ? K : never;
}[keyof StudioData];

export type StudioEntity<K extends StudioCollection> =
  StudioData[K] extends (infer E)[] ? E : never;

export interface StudioStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface RepositoryChange {
  id: string;
  collection: StudioCollection;
  entityId: string;
  kind: "create" | "update" | "delete";
  at: string;
  actorId: string;
  before?: unknown;
  after?: unknown;
}

export interface RepositorySnapshot {
  data: StudioData;
  changes: RepositoryChange[];
  revision: number;
}

export interface RepositoryValidation {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export class StudioRepositoryError extends Error {
  readonly code: string;
  readonly details: string[];

  constructor(code: string, message: string, details: string[] = []) {
    super(message);
    this.name = "StudioRepositoryError";
    this.code = code;
    this.details = details;
  }
}

const collectionNames: StudioCollection[] = [
  "admissions",
  "admissionEvents",
  "learningPlans",
  "learningGoals",
  "accommodations",
  "interventions",
  "tutorApplications",
  "resources",
  "reservations",
  "scheduleExceptions",
  "sessions",
  "waitlist",
  "cohorts",
  "onlineSessions",
  "packages",
  "creditFreezes",
  "invoices",
  "discounts",
  "contracts",
  "workEntries",
  "expenses",
  "budgets",
  "permissionGrants",
  "approvalRequests",
  "auditRecords",
  "lessonPlans",
  "homework",
  "communicationPreferences",
  "messageTemplates",
  "messages",
  "portalGrants",
  "safeguardingConcerns",
  "incidents",
  "reports",
  "helpArticles",
  "onboardingSteps",
];

export function emptyStudioData(now = new Date()): StudioData {
  return {
    version: 1,
    updatedAt: now.toISOString(),
    admissions: [],
    admissionEvents: [],
    learningPlans: [],
    learningGoals: [],
    accommodations: [],
    interventions: [],
    tutorApplications: [],
    resources: [],
    reservations: [],
    scheduleExceptions: [],
    sessions: [],
    waitlist: [],
    cohorts: [],
    onlineSessions: [],
    packages: [],
    creditFreezes: [],
    invoices: [],
    discounts: [],
    contracts: [],
    workEntries: [],
    expenses: [],
    budgets: [],
    permissionGrants: [],
    approvalRequests: [],
    auditRecords: [],
    lessonPlans: [],
    homework: [],
    communicationPreferences: [],
    messageTemplates: [],
    messages: [],
    portalGrants: [],
    safeguardingConcerns: [],
    incidents: [],
    reports: [],
    helpArticles: [],
    onboardingSteps: [],
  };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasIdentifier(value: unknown): value is { id: string } {
  return (
    isObject(value) &&
    typeof value.id === "string" &&
    value.id.trim().length > 0
  );
}

export function validateStudioData(value: unknown): RepositoryValidation {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (!isObject(value))
    return {
      valid: false,
      errors: ["Studio payload must be an object."],
      warnings,
    };
  if (value.version !== 1)
    errors.push(`Unsupported studio schema version ${String(value.version)}.`);
  if (
    typeof value.updatedAt !== "string" ||
    !Number.isFinite(Date.parse(value.updatedAt))
  )
    errors.push("Studio updatedAt must be an ISO date.");
  for (const collection of collectionNames) {
    const records = value[collection];
    if (!Array.isArray(records)) {
      errors.push(`${collection} must be an array.`);
      continue;
    }
    const identifiers = new Set<string>();
    records.forEach((record, index) => {
      if (!hasIdentifier(record)) {
        errors.push(`${collection}[${index}] requires a string id.`);
        return;
      }
      if (identifiers.has(record.id))
        errors.push(`${collection} contains duplicate id ${record.id}.`);
      identifiers.add(record.id);
    });
    if (records.length > 10000)
      warnings.push(`${collection} contains more than 10,000 local records.`);
  }
  const admissions = Array.isArray(value.admissions)
    ? value.admissions.filter(hasIdentifier)
    : [];
  const admissionIds = new Set(admissions.map((record) => record.id));
  if (Array.isArray(value.admissionEvents))
    for (const record of value.admissionEvents)
      if (
        isObject(record) &&
        typeof record.candidateId === "string" &&
        !admissionIds.has(record.candidateId)
      )
        errors.push(
          `Admission event ${String(record.id)} references missing candidate ${record.candidateId}.`,
        );
  const resources = Array.isArray(value.resources)
    ? value.resources.filter(hasIdentifier)
    : [];
  const resourceIds = new Set(resources.map((record) => record.id));
  if (Array.isArray(value.reservations))
    for (const record of value.reservations)
      if (
        isObject(record) &&
        typeof record.resourceId === "string" &&
        !resourceIds.has(record.resourceId)
      )
        errors.push(
          `Reservation ${String(record.id)} references missing resource ${record.resourceId}.`,
        );
  const sessions = Array.isArray(value.sessions)
    ? value.sessions.filter(hasIdentifier)
    : [];
  const sessionIds = new Set(sessions.map((record) => record.id));
  if (Array.isArray(value.onlineSessions))
    for (const record of value.onlineSessions)
      if (
        isObject(record) &&
        typeof record.lessonId === "string" &&
        !sessionIds.has(record.lessonId)
      )
        errors.push(
          `Online session ${String(record.id)} references missing lesson ${record.lessonId}.`,
        );
  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

function changedId(
  collection: StudioCollection,
  entityId: string,
  revision: number,
) {
  return `${collection}:${entityId}:${revision}`;
}

export class StudioRepository {
  readonly key: string;
  private readonly storage: StudioStorage | null;
  private snapshot: RepositorySnapshot;
  private listeners = new Set<(snapshot: RepositorySnapshot) => void>();

  constructor(
    storage: StudioStorage | null,
    key = "classfolio.studio.v1",
    initial = emptyStudioData(),
  ) {
    this.storage = storage;
    this.key = key;
    this.snapshot = {
      data: clone(initial),
      changes: [],
      revision: 0,
    };
  }

  load(): RepositorySnapshot {
    const raw = this.storage?.getItem(this.key);
    if (!raw) return this.getSnapshot();
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new StudioRepositoryError(
        "invalid-json",
        "Saved studio data is not valid JSON.",
      );
    }
    const validation = validateStudioData(parsed);
    if (!validation.valid)
      throw new StudioRepositoryError(
        "invalid-data",
        "Saved studio data failed validation.",
        validation.errors,
      );
    this.snapshot = {
      data: clone(parsed as StudioData),
      changes: [],
      revision: 0,
    };
    return this.getSnapshot();
  }

  getSnapshot(): RepositorySnapshot {
    return clone(this.snapshot);
  }

  subscribe(listener: (snapshot: RepositorySnapshot) => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private publish() {
    const snapshot = this.getSnapshot();
    for (const listener of this.listeners) listener(snapshot);
  }

  private persist(data: StudioData) {
    const validation = validateStudioData(data);
    if (!validation.valid)
      throw new StudioRepositoryError(
        "invalid-data",
        "Studio changes failed validation.",
        validation.errors,
      );
    try {
      this.storage?.setItem(this.key, JSON.stringify(data));
    } catch (reason) {
      throw new StudioRepositoryError(
        "storage-failed",
        reason instanceof Error
          ? reason.message
          : "Studio changes could not be stored.",
      );
    }
  }

  private commit(data: StudioData, changes: RepositoryChange[]) {
    const revision = this.snapshot.revision + 1;
    const stamped = {
      ...data,
      updatedAt: changes.at(-1)?.at ?? new Date().toISOString(),
    };
    this.persist(stamped);
    this.snapshot = {
      data: stamped,
      changes: [...this.snapshot.changes, ...changes].slice(-500),
      revision,
    };
    this.publish();
    return this.getSnapshot();
  }

  list<K extends StudioCollection>(collection: K): StudioEntity<K>[] {
    return clone(this.snapshot.data[collection]) as StudioEntity<K>[];
  }

  find<K extends StudioCollection>(
    collection: K,
    id: string,
  ): StudioEntity<K> | undefined {
    const records = this.snapshot.data[collection] as {
      id: string;
    }[];
    return clone(records.find((record) => record.id === id)) as
      StudioEntity<K> | undefined;
  }

  create<K extends StudioCollection>(
    collection: K,
    entity: StudioEntity<K>,
    actorId: string,
    at = new Date(),
  ) {
    if (!hasIdentifier(entity))
      throw new StudioRepositoryError(
        "missing-id",
        "New studio records require an id.",
      );
    if (this.find(collection, entity.id))
      throw new StudioRepositoryError(
        "duplicate-id",
        `${collection} already contains ${entity.id}.`,
      );
    const records = this.snapshot.data[collection] as unknown[];
    const data = {
      ...this.snapshot.data,
      [collection]: [...records, clone(entity)],
    };
    const atIso = at.toISOString();
    const change: RepositoryChange = {
      id: changedId(collection, entity.id, this.snapshot.revision + 1),
      collection,
      entityId: entity.id,
      kind: "create",
      at: atIso,
      actorId,
      after: clone(entity),
    };
    return this.commit(data as StudioData, [change]);
  }

  update<K extends StudioCollection>(
    collection: K,
    id: string,
    updater: (current: StudioEntity<K>) => StudioEntity<K>,
    actorId: string,
    at = new Date(),
  ) {
    const records = this.snapshot.data[collection] as {
      id: string;
    }[];
    const before = records.find((record) => record.id === id);
    if (!before)
      throw new StudioRepositoryError(
        "not-found",
        `${collection} does not contain ${id}.`,
      );
    const after = updater(clone(before) as StudioEntity<K>);
    if (!hasIdentifier(after) || after.id !== id)
      throw new StudioRepositoryError(
        "id-changed",
        "Record updates cannot change the identifier.",
      );
    const changed = records.map((record) =>
      record.id === id ? clone(after) : record,
    );
    const data = {
      ...this.snapshot.data,
      [collection]: changed,
    };
    const change: RepositoryChange = {
      id: changedId(collection, id, this.snapshot.revision + 1),
      collection,
      entityId: id,
      kind: "update",
      at: at.toISOString(),
      actorId,
      before: clone(before),
      after: clone(after),
    };
    return this.commit(data as StudioData, [change]);
  }

  delete<K extends StudioCollection>(
    collection: K,
    id: string,
    actorId: string,
    at = new Date(),
  ) {
    const records = this.snapshot.data[collection] as {
      id: string;
    }[];
    const before = records.find((record) => record.id === id);
    if (!before)
      throw new StudioRepositoryError(
        "not-found",
        `${collection} does not contain ${id}.`,
      );
    const data = {
      ...this.snapshot.data,
      [collection]: records.filter((record) => record.id !== id),
    };
    const change: RepositoryChange = {
      id: changedId(collection, id, this.snapshot.revision + 1),
      collection,
      entityId: id,
      kind: "delete",
      at: at.toISOString(),
      actorId,
      before: clone(before),
    };
    return this.commit(data as StudioData, [change]);
  }

  transaction(
    actorId: string,
    operation: (data: StudioData) => StudioData,
    summary: {
      collection: StudioCollection;
      entityId: string;
      kind: RepositoryChange["kind"];
      before?: unknown;
      after?: unknown;
    }[],
    at = new Date(),
  ) {
    const beforeRevision = this.snapshot.revision;
    const working = this.getSnapshot().data;
    const data = operation(working);
    if (this.snapshot.revision !== beforeRevision)
      throw new StudioRepositoryError(
        "concurrent-change",
        "Studio data changed during the transaction.",
      );
    const timestamp = at.toISOString();
    const changes = summary.map((item, index): RepositoryChange => ({
      id: `${changedId(
        item.collection,
        item.entityId,
        beforeRevision + 1,
      )}:${index}`,
      collection: item.collection,
      entityId: item.entityId,
      kind: item.kind,
      at: timestamp,
      actorId,
      before: clone(item.before),
      after: clone(item.after),
    }));
    return this.commit(data, changes);
  }

  export(): string {
    return JSON.stringify(this.snapshot.data, null, 2);
  }

  import(raw: string, actorId: string, at = new Date()) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new StudioRepositoryError(
        "invalid-json",
        "Imported studio backup is not valid JSON.",
      );
    }
    const validation = validateStudioData(parsed);
    if (!validation.valid)
      throw new StudioRepositoryError(
        "invalid-data",
        "Imported studio backup failed validation.",
        validation.errors,
      );
    const data = parsed as StudioData;
    const change: RepositoryChange = {
      id: changedId("auditRecords", "import", this.snapshot.revision + 1),
      collection: "auditRecords",
      entityId: "import",
      kind: "update",
      at: at.toISOString(),
      actorId,
      before: {
        updatedAt: this.snapshot.data.updatedAt,
      },
      after: {
        updatedAt: data.updatedAt,
      },
    };
    return this.commit(clone(data), [change]);
  }

  reset(actorId: string, at = new Date()) {
    const data = emptyStudioData(at);
    this.storage?.removeItem(this.key);
    const change: RepositoryChange = {
      id: changedId("auditRecords", "reset", this.snapshot.revision + 1),
      collection: "auditRecords",
      entityId: "reset",
      kind: "delete",
      at: at.toISOString(),
      actorId,
      before: {
        counts: Object.fromEntries(
          collectionNames.map((collection) => [
            collection,
            this.snapshot.data[collection].length,
          ]),
        ),
      },
      after: {
        counts: Object.fromEntries(
          collectionNames.map((collection) => [collection, 0]),
        ),
      },
    };
    return this.commit(data, [change]);
  }
}
