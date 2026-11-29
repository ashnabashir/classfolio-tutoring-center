import { describe, expect, it } from "vitest";
import { appReducer, LocalRepository, RepositoryError } from "./repository";
import { seedData } from "./seed";

class MemoryStorage {
  private values = new Map<string, string>();
  getItem(key: string) {
    return this.values.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.values.set(key, value);
  }
  removeItem(key: string) {
    this.values.delete(key);
  }
}

describe("LocalRepository", () => {
  it("seeds empty storage and returns independent copies", async () => {
    const repository = new LocalRepository(new MemoryStorage());
    const first = await repository.load();
    first.students[0].firstName = "Changed";
    const second = await repository.load();
    expect(second.students[0].firstName).not.toBe("Changed");
  });

  it("round-trips saved data", async () => {
    const repository = new LocalRepository(new MemoryStorage());
    const data = await repository.load();
    data.settings.centerName = "Local Test Center";
    await repository.save(data);
    expect((await repository.load()).settings.centerName).toBe(
      "Local Test Center",
    );
  });

  it("rejects invalid imports without replacing data", async () => {
    const repository = new LocalRepository(new MemoryStorage());
    await expect(
      repository.import('{"not":"classfolio"}'),
    ).rejects.toBeInstanceOf(RepositoryError);
    expect((await repository.load()).settings.centerName).toBe(
      seedData.settings.centerName,
    );
  });

  it("resets saved changes to seed state", async () => {
    const repository = new LocalRepository(new MemoryStorage());
    await repository.save({
      ...seedData,
      settings: { ...seedData.settings, centerName: "Changed" },
    });
    expect((await repository.reset()).settings.centerName).toBe(
      seedData.settings.centerName,
    );
  });
});

describe("appReducer", () => {
  it("upserts an entity and records an audit event", () => {
    const student = { ...seedData.students[0], firstName: "Updated" };
    const result = appReducer(seedData, {
      type: "upsert",
      collection: "students",
      value: student,
      audit: {
        actor: "Tester",
        action: "student.saved",
        entityType: "student",
        entityId: student.id,
        summary: "Updated a student",
      },
    });
    expect(
      result.students.find((item) => item.id === student.id)?.firstName,
    ).toBe("Updated");
    expect(result.audit[0]).toEqual(
      expect.objectContaining({ action: "student.saved" }),
    );
  });

  it("removes an entity by id", () => {
    const result = appReducer(seedData, {
      type: "remove",
      collection: "assessments",
      id: seedData.assessments[0].id,
    });
    expect(result.assessments).toHaveLength(seedData.assessments.length - 1);
  });
});
