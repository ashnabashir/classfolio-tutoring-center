import type {
  CommandCenterData,
  CommandCenterState,
  CommandCollection,
  CommandEntity,
} from "./types";
import { validateCommandCenterData } from "./validation";

export interface CommandStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export class CommandRepositoryError extends Error {
  readonly code: string;
  readonly details: string[];
  constructor(code: string, message: string, details: string[] = []) {
    super(message);
    this.name = "CommandRepositoryError";
    this.code = code;
    this.details = details;
  }
}

const clone = <T>(value: T): T => structuredClone(value);

export function emptyCommandCenterData(now = new Date()): CommandCenterData {
  return {
    schemaVersion: 1,
    updatedAt: now.toISOString(),
    admissions: [],
    assessments: [],
    learningPlans: [],
    portalThreads: [],
    communicationPreferences: [],
    resources: [],
    resourceBookings: [],
    tutors: [],
    coverageRequests: [],
    packages: [],
    discountApprovals: [],
    renewals: [],
    safeguardingCases: [],
    payrollExceptions: [],
    interventions: [],
  };
}

export class CommandCenterRepository {
  readonly storageKey: string;
  private readonly storage: CommandStorage | null;
  private state: CommandCenterState;
  private listeners = new Set<(state: CommandCenterState) => void>();

  constructor(
    storage: CommandStorage | null,
    storageKey = "classfolio.command-center.v1",
    initial = emptyCommandCenterData(),
  ) {
    this.storage = storage;
    this.storageKey = storageKey;
    this.state = { data: clone(initial), revision: 0 };
  }

  snapshot() {
    return clone(this.state);
  }

  subscribe(listener: (state: CommandCenterState) => void) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private publish() {
    const state = this.snapshot();
    this.listeners.forEach((listener) => listener(state));
  }

  private save(data: CommandCenterData, at = new Date()) {
    const updated = { ...data, updatedAt: at.toISOString() };
    const validation = validateCommandCenterData(updated);
    if (!validation.valid)
      throw new CommandRepositoryError(
        "validation",
        "Command center data failed validation.",
        validation.issues
          .filter((value) => value.severity === "error")
          .map((value) => `${value.path}: ${value.message}`),
      );
    try {
      this.storage?.setItem(this.storageKey, JSON.stringify(updated));
    } catch (reason) {
      throw new CommandRepositoryError(
        "storage",
        reason instanceof Error ? reason.message : "Local storage failed.",
      );
    }
    this.state = {
      data: clone(updated),
      revision: this.state.revision + 1,
      lastSavedAt: updated.updatedAt,
    };
    this.publish();
    return this.snapshot();
  }

  load() {
    const raw = this.storage?.getItem(this.storageKey);
    if (!raw) return this.snapshot();
    let value: unknown;
    try {
      value = JSON.parse(raw);
    } catch {
      throw new CommandRepositoryError("json", "Saved data is not valid JSON.");
    }
    if (!value || typeof value !== "object")
      throw new CommandRepositoryError(
        "payload",
        "Saved data must be an object.",
      );
    const data = {
      ...emptyCommandCenterData(),
      ...(value as CommandCenterData),
    };
    const validation = validateCommandCenterData(data);
    if (!validation.valid)
      throw new CommandRepositoryError(
        "validation",
        "Saved data failed validation.",
        validation.issues.map((entry) => entry.message),
      );
    this.state = {
      data: clone(data),
      revision: 0,
      lastSavedAt: data.updatedAt,
    };
    return this.snapshot();
  }

  list<K extends CommandCollection>(collection: K): CommandEntity<K>[] {
    return clone(this.state.data[collection]) as CommandEntity<K>[];
  }

  find<K extends CommandCollection>(
    collection: K,
    entityId: string,
  ): CommandEntity<K> | undefined {
    const records = this.state.data[collection] as {
      id?: string;
      personId?: string;
    }[];
    const found = records.find(
      (value) => value.id === entityId || value.personId === entityId,
    );
    return found ? (clone(found) as CommandEntity<K>) : undefined;
  }

  create<K extends CommandCollection>(
    collection: K,
    entity: CommandEntity<K>,
    at = new Date(),
  ) {
    const record = entity as { id?: string; personId?: string };
    const entityId = record.id ?? record.personId ?? "";
    if (!entityId)
      throw new CommandRepositoryError("id", "New records require an ID.");
    if (this.find(collection, entityId))
      throw new CommandRepositoryError(
        "duplicate",
        `${collection} already contains ${entityId}.`,
      );
    const current = this.state.data[collection] as unknown[];
    return this.save(
      {
        ...this.state.data,
        [collection]: [...current, clone(entity)],
      },
      at,
    );
  }

  update<K extends CommandCollection>(
    collection: K,
    entityId: string,
    updater: (value: CommandEntity<K>) => CommandEntity<K>,
    at = new Date(),
  ) {
    const current = this.state.data[collection] as {
      id?: string;
      personId?: string;
    }[];
    let found = false;
    const records = current.map((value) => {
      if (value.id !== entityId && value.personId !== entityId) return value;
      found = true;
      return updater(clone(value) as CommandEntity<K>);
    });
    if (!found)
      throw new CommandRepositoryError(
        "missing",
        `${collection} does not contain ${entityId}.`,
      );
    return this.save({ ...this.state.data, [collection]: records }, at);
  }

  remove<K extends CommandCollection>(
    collection: K,
    entityId: string,
    at = new Date(),
  ) {
    const current = this.state.data[collection] as {
      id?: string;
      personId?: string;
    }[];
    const records = current.filter(
      (value) => value.id !== entityId && value.personId !== entityId,
    );
    if (records.length === current.length)
      throw new CommandRepositoryError(
        "missing",
        `${collection} does not contain ${entityId}.`,
      );
    return this.save({ ...this.state.data, [collection]: records }, at);
  }

  exportData() {
    return JSON.stringify(this.state.data, null, 2);
  }

  importData(raw: string, at = new Date()) {
    let data: unknown;
    try {
      data = JSON.parse(raw);
    } catch {
      throw new CommandRepositoryError("json", "Import is not valid JSON.");
    }
    return this.save(data as CommandCenterData, at);
  }

  reset(at = new Date()) {
    this.storage?.removeItem(this.storageKey);
    this.state = {
      data: emptyCommandCenterData(at),
      revision: this.state.revision + 1,
    };
    this.publish();
    return this.snapshot();
  }
}
