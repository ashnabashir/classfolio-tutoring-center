import { seedData } from "./seed";
import type { AppData, AuditEvent, CollectionName, ID } from "../domain/types";
import { uniqueId } from "../domain/logic";

const STORAGE_KEY = "classfolio.data.v1";

export class RepositoryError extends Error {
  readonly causeValue?: unknown;

  constructor(message: string, causeValue?: unknown) {
    super(message);
    this.name = "RepositoryError";
    this.causeValue = causeValue;
  }
}

const copy = <T>(value: T): T => structuredClone(value);

const isUsableData = (value: unknown): value is AppData => {
  if (!value || typeof value !== "object") return false;
  const data = value as Partial<AppData>;
  return (
    data.schemaVersion === 1 &&
    Array.isArray(data.students) &&
    Array.isArray(data.lessons) &&
    Array.isArray(data.invoices) &&
    Boolean(data.settings)
  );
};

export class LocalRepository {
  private memory: AppData;
  private readonly storage: Pick<
    Storage,
    "getItem" | "setItem" | "removeItem"
  > | null;

  constructor(
    storage: Pick<Storage, "getItem" | "setItem" | "removeItem"> | null = null,
  ) {
    this.storage = storage;
    this.memory = copy(seedData);
  }

  async load(): Promise<AppData> {
    await Promise.resolve();
    if (!this.storage) return copy(this.memory);
    try {
      const raw = this.storage.getItem(STORAGE_KEY);
      if (!raw) {
        this.storage.setItem(STORAGE_KEY, JSON.stringify(seedData));
        return copy(seedData);
      }
      const parsed: unknown = JSON.parse(raw);
      if (!isUsableData(parsed))
        throw new Error("Unsupported or malformed data");
      this.memory = parsed;
      return copy(parsed);
    } catch (error) {
      throw new RepositoryError(
        "Saved data could not be loaded. Reset the demo data to recover.",
        error,
      );
    }
  }

  async save(data: AppData): Promise<AppData> {
    await Promise.resolve();
    try {
      const next = copy(data);
      this.storage?.setItem(STORAGE_KEY, JSON.stringify(next));
      this.memory = next;
      return copy(next);
    } catch (error) {
      throw new RepositoryError(
        "Changes could not be saved in this browser.",
        error,
      );
    }
  }

  async reset(): Promise<AppData> {
    try {
      this.storage?.removeItem(STORAGE_KEY);
      return this.save(seedData);
    } catch (error) {
      throw new RepositoryError("Demo data could not be reset.", error);
    }
  }

  async export(): Promise<string> {
    const data = await this.load();
    return JSON.stringify(data, null, 2);
  }

  async import(raw: string): Promise<AppData> {
    try {
      const value: unknown = JSON.parse(raw);
      if (!isUsableData(value))
        throw new Error("File is not a Classfolio v1 backup");
      return this.save(value);
    } catch (error) {
      throw new RepositoryError("Backup is invalid or unsupported.", error);
    }
  }
}

type CollectionEntity = AppData[CollectionName][number];

export type AppAction =
  | { type: "hydrate"; data: AppData }
  | { type: "replace"; data: AppData }
  | {
      type: "upsert";
      collection: CollectionName;
      value: CollectionEntity;
      audit?: Omit<AuditEvent, "id" | "at">;
    }
  | {
      type: "remove";
      collection: CollectionName;
      id: ID;
      audit?: Omit<AuditEvent, "id" | "at">;
    }
  | {
      type: "settings";
      value: AppData["settings"];
      audit?: Omit<AuditEvent, "id" | "at">;
    };

const withAudit = (
  data: AppData,
  event?: Omit<AuditEvent, "id" | "at">,
): AppData =>
  event
    ? {
        ...data,
        audit: [
          { ...event, id: uniqueId("audit"), at: new Date().toISOString() },
          ...data.audit,
        ].slice(0, 250),
      }
    : data;

export function appReducer(data: AppData, action: AppAction): AppData {
  switch (action.type) {
    case "hydrate":
    case "replace":
      return copy(action.data);
    case "settings":
      return withAudit({ ...data, settings: copy(action.value) }, action.audit);
    case "upsert": {
      const current = data[action.collection] as { id: ID }[];
      const exists = current.some((item) => item.id === action.value.id);
      const next = exists
        ? current.map((item) =>
            item.id === action.value.id ? copy(action.value) : item,
          )
        : [copy(action.value), ...current];
      return withAudit(
        { ...data, [action.collection]: next } as AppData,
        action.audit,
      );
    }
    case "remove": {
      const current = data[action.collection] as { id: ID }[];
      const next = current.filter((item) => item.id !== action.id);
      return withAudit(
        { ...data, [action.collection]: next } as AppData,
        action.audit,
      );
    }
    default:
      return data;
  }
}
