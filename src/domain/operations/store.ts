import type {
  AnyOperationalEntity,
  OperationalEntityName,
  OperationsData,
  PermissionGrant,
  RoleDefinition,
  UndoRecord,
} from "./models.generated";
import { operationalEntityNames } from "./schemas.generated";
import {
  redactOperationalRecord,
  validateOperationalRecord,
} from "./validation";

export type OperationKind =
  "create" | "read" | "update" | "delete" | "approve" | "export";
export interface StoreAuditEvent {
  id: string;
  at: string;
  actorId: string;
  operation: OperationKind | "undo";
  entityType: OperationalEntityName;
  entityId: string;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  reason?: string;
}
export interface StoreSnapshot {
  version: number;
  data: OperationsData;
  audit: StoreAuditEvent[];
  undo: UndoRecord[];
}
export interface MutationContext {
  actorId: string;
  reason?: string;
  expectedVersion?: number;
  allowSensitiveAudit?: boolean;
}
export interface MutationResult<T> {
  value: T;
  version: number;
  auditEvent: StoreAuditEvent;
  undoRecord?: UndoRecord;
}
export class OperationalStoreError extends Error {
  readonly code:
    | "validation"
    | "not-found"
    | "duplicate"
    | "conflict"
    | "permission"
    | "undo-blocked";
  readonly details: unknown;

  constructor(
    code:
      | "validation"
      | "not-found"
      | "duplicate"
      | "conflict"
      | "permission"
      | "undo-blocked",
    message: string,
    details: unknown = undefined,
  ) {
    super(message);
    this.name = "OperationalStoreError";
    this.code = code;
    this.details = details;
  }
}

const now = () => new Date().toISOString();
const id = (prefix: string) =>
  `${prefix}-${globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)}`;
const clone = <T>(value: T): T => structuredClone(value);
export function emptyOperationsData(): OperationsData {
  return Object.fromEntries(
    operationalEntityNames.map((name) => [name, []]),
  ) as unknown as OperationsData;
}

export class OperationalStore {
  private snapshot: StoreSnapshot;
  private listeners = new Set<(snapshot: StoreSnapshot) => void>();
  constructor(initial?: Partial<OperationsData>) {
    const data = emptyOperationsData();
    for (const name of operationalEntityNames)
      if (initial?.[name])
        (data[name] as AnyOperationalEntity[]) = clone(
          initial[name] as AnyOperationalEntity[],
        );
    this.snapshot = { version: 1, data, audit: [], undo: [] };
  }
  get version() {
    return this.snapshot.version;
  }
  readSnapshot() {
    return clone(this.snapshot);
  }
  list<K extends OperationalEntityName>(name: K): OperationsData[K] {
    return clone(this.snapshot.data[name]);
  }
  find<K extends OperationalEntityName>(
    name: K,
    entityId: string,
  ): OperationsData[K][number] | undefined {
    return clone(
      (this.snapshot.data[name] as AnyOperationalEntity[]).find(
        (item) => item.id === entityId,
      ),
    ) as OperationsData[K][number] | undefined;
  }
  require<K extends OperationalEntityName>(
    name: K,
    entityId: string,
  ): OperationsData[K][number] {
    const value = this.find(name, entityId);
    if (!value)
      throw new OperationalStoreError(
        "not-found",
        `${name} ${entityId} was not found.`,
      );
    return value;
  }
  query<K extends OperationalEntityName>(
    name: K,
    predicate: (value: OperationsData[K][number]) => boolean,
  ): OperationsData[K] {
    return this.list(name).filter(predicate) as OperationsData[K];
  }
  subscribe(listener: (snapshot: StoreSnapshot) => void) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  private assertVersion(expected?: number) {
    if (expected !== undefined && expected !== this.snapshot.version)
      throw new OperationalStoreError(
        "conflict",
        `Expected version ${expected}, current version is ${this.snapshot.version}.`,
      );
  }
  private emit() {
    const value = this.readSnapshot();
    for (const listener of this.listeners) listener(value);
  }
  private auditValue(
    name: OperationalEntityName,
    value: AnyOperationalEntity | undefined,
    allowSensitive = false,
  ): Record<string, unknown> | undefined {
    if (!value) return undefined;
    return allowSensitive
      ? clone(value as unknown as Record<string, unknown>)
      : redactOperationalRecord(
          name,
          value as unknown as Record<string, unknown>,
        );
  }
  create<K extends OperationalEntityName>(
    name: K,
    value: OperationsData[K][number],
    context: MutationContext,
  ): MutationResult<OperationsData[K][number]> {
    this.assertVersion(context.expectedVersion);
    if (this.find(name, value.id))
      throw new OperationalStoreError(
        "duplicate",
        `${name} ${value.id} already exists.`,
      );
    const result = validateOperationalRecord(
      name,
      value as unknown as Record<string, unknown>,
    );
    if (!result.valid)
      throw new OperationalStoreError(
        "validation",
        `Invalid ${name}.`,
        result.issues,
      );
    const next = clone(value);
    (this.snapshot.data[name] as AnyOperationalEntity[]).push(next);
    return this.finish(name, value.id, undefined, next, "create", context);
  }
  update<K extends OperationalEntityName>(
    name: K,
    entityId: string,
    updater: (current: OperationsData[K][number]) => OperationsData[K][number],
    context: MutationContext,
  ): MutationResult<OperationsData[K][number]> {
    this.assertVersion(context.expectedVersion);
    const collection = this.snapshot.data[name] as AnyOperationalEntity[];
    const index = collection.findIndex((item) => item.id === entityId);
    if (index < 0)
      throw new OperationalStoreError(
        "not-found",
        `${name} ${entityId} was not found.`,
      );
    const before = clone(collection[index]);
    const next = updater(
      clone(before) as OperationsData[K][number],
    ) as AnyOperationalEntity;
    if (next.id !== entityId)
      throw new OperationalStoreError(
        "validation",
        "Entity ID cannot change during update.",
      );
    const touched = { ...next, updatedAt: now() } as AnyOperationalEntity;
    const result = validateOperationalRecord(
      name,
      touched as unknown as Record<string, unknown>,
    );
    if (!result.valid)
      throw new OperationalStoreError(
        "validation",
        `Invalid ${name}.`,
        result.issues,
      );
    collection[index] = clone(touched);
    return this.finish(name, entityId, before, touched, "update", context);
  }
  remove<K extends OperationalEntityName>(
    name: K,
    entityId: string,
    context: MutationContext,
  ): MutationResult<OperationsData[K][number]> {
    this.assertVersion(context.expectedVersion);
    const collection = this.snapshot.data[name] as AnyOperationalEntity[];
    const index = collection.findIndex((item) => item.id === entityId);
    if (index < 0)
      throw new OperationalStoreError(
        "not-found",
        `${name} ${entityId} was not found.`,
      );
    const before = collection.splice(index, 1)[0];
    return this.finish(name, entityId, before, undefined, "delete", context);
  }
  private finish<K extends OperationalEntityName>(
    name: K,
    entityId: string,
    before: AnyOperationalEntity | undefined,
    after: AnyOperationalEntity | undefined,
    operation: OperationKind,
    context: MutationContext,
  ): MutationResult<OperationsData[K][number]> {
    const event: StoreAuditEvent = {
      id: id("audit"),
      at: now(),
      actorId: context.actorId,
      operation,
      entityType: name,
      entityId,
      before: this.auditValue(name, before, context.allowSensitiveAudit),
      after: this.auditValue(name, after, context.allowSensitiveAudit),
      reason: context.reason,
    };
    const undoRecord: UndoRecord | undefined =
      operation === "read" || operation === "export" || operation === "approve"
        ? undefined
        : {
            id: id("undo"),
            createdAt: event.at,
            updatedAt: event.at,
            actorId: context.actorId,
            action: operation,
            entityType: name,
            entityId,
            beforeJson: before ? JSON.stringify(before) : undefined,
            afterJson: after ? JSON.stringify(after) : "null",
            expiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
            status: "available",
          };
    this.snapshot.audit.unshift(event);
    if (undoRecord) this.snapshot.undo.unshift(undoRecord);
    this.snapshot.audit = this.snapshot.audit.slice(0, 2000);
    this.snapshot.undo = this.snapshot.undo.slice(0, 100);
    this.snapshot.version++;
    this.emit();
    return {
      value: clone((after ?? before) as OperationsData[K][number]),
      version: this.snapshot.version,
      auditEvent: clone(event),
      undoRecord: clone(undoRecord),
    };
  }
  undo(recordId: string, context: MutationContext) {
    this.assertVersion(context.expectedVersion);
    const record = this.snapshot.undo.find((item) => item.id === recordId);
    if (!record)
      throw new OperationalStoreError(
        "not-found",
        "Undo record was not found.",
      );
    if (record.status !== "available")
      throw new OperationalStoreError(
        "undo-blocked",
        `Undo record is ${record.status}.`,
      );
    if (Date.parse(record.expiresAt) < Date.now()) {
      record.status = "expired";
      throw new OperationalStoreError(
        "undo-blocked",
        "Undo window has expired.",
      );
    }
    const name = record.entityType as OperationalEntityName;
    if (!operationalEntityNames.includes(name))
      throw new OperationalStoreError(
        "undo-blocked",
        "Entity type is no longer supported.",
      );
    const collection = this.snapshot.data[name] as AnyOperationalEntity[];
    const currentIndex = collection.findIndex(
      (item) => item.id === record.entityId,
    );
    const before = record.beforeJson
      ? (JSON.parse(record.beforeJson) as AnyOperationalEntity)
      : undefined;
    const after =
      record.afterJson === "null"
        ? undefined
        : (JSON.parse(record.afterJson) as AnyOperationalEntity);
    if (
      after &&
      currentIndex >= 0 &&
      JSON.stringify(collection[currentIndex]) !== JSON.stringify(after)
    )
      throw new OperationalStoreError(
        "undo-blocked",
        "Entity changed after this action and cannot be safely undone.",
      );
    if (before) {
      if (currentIndex >= 0) collection[currentIndex] = before;
      else collection.push(before);
    } else if (currentIndex >= 0) collection.splice(currentIndex, 1);
    record.status = "undone";
    record.undoneAt = now();
    record.undoActorId = context.actorId;
    const event: StoreAuditEvent = {
      id: id("audit"),
      at: now(),
      actorId: context.actorId,
      operation: "undo",
      entityType: name,
      entityId: record.entityId,
      before: this.auditValue(name, after),
      after: this.auditValue(name, before),
      reason: context.reason,
    };
    this.snapshot.audit.unshift(event);
    this.snapshot.version++;
    this.emit();
    return {
      record: clone(record),
      event: clone(event),
      version: this.snapshot.version,
    };
  }
  replace(snapshot: StoreSnapshot, expectedVersion?: number) {
    this.assertVersion(expectedVersion);
    for (const name of operationalEntityNames)
      if (!Array.isArray(snapshot.data[name]))
        throw new OperationalStoreError(
          "validation",
          `Missing ${name} collection.`,
        );
    this.snapshot = clone(snapshot);
    this.snapshot.version++;
    this.emit();
  }
}

export type PermissionKey = `${OperationKind}:${OperationalEntityName | "*"}`;
export interface PermissionDecision {
  allowed: boolean;
  reason: string;
  matchedRoleIds: string[];
}
export class PermissionService {
  private readonly roles: RoleDefinition[];
  private readonly grants: PermissionGrant[];

  constructor(roles: RoleDefinition[], grants: PermissionGrant[]) {
    this.roles = roles;
    this.grants = grants;
  }
  decide(
    principalId: string,
    operation: OperationKind,
    entity: OperationalEntityName,
    scopeId?: string,
    at = new Date(),
  ): PermissionDecision {
    const active = this.grants.filter(
      (grant) =>
        grant.principalId === principalId &&
        grant.status === "active" &&
        (!grant.expiresAt || Date.parse(grant.expiresAt) > at.getTime()) &&
        (!scopeId ||
          !grant.scopeIds?.length ||
          grant.scopeIds.includes(scopeId)),
    );
    const roles = active
      .map((grant) => this.roles.find((role) => role.id === grant.roleId))
      .filter((role): role is RoleDefinition => Boolean(role?.active));
    const expected: PermissionKey[] = [
      `${operation}:${entity}`,
      `${operation}:*`,
    ];
    const matched = roles.filter((role) =>
      role.permissionKeys.some((key) =>
        expected.includes(key as PermissionKey),
      ),
    );
    return matched.length
      ? {
          allowed: true,
          reason: `Allowed by ${matched.map((role) => role.name).join(", ")}.`,
          matchedRoleIds: matched.map((role) => role.id),
        }
      : {
          allowed: false,
          reason: `No active role grants ${operation} on ${entity}.`,
          matchedRoleIds: [],
        };
  }
  require(
    principalId: string,
    operation: OperationKind,
    entity: OperationalEntityName,
    scopeId?: string,
  ) {
    const decision = this.decide(principalId, operation, entity, scopeId);
    if (!decision.allowed)
      throw new OperationalStoreError("permission", decision.reason);
    return decision;
  }
}
