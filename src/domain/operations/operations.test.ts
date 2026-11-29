import { describe, expect, it, vi } from "vitest";
import type {
  CreditAccount,
  PayrollRun,
  Resource,
  SafeguardingConcern,
} from "./models.generated";
import {
  operationalEntityNames,
  operationalSchemas,
} from "./schemas.generated";
import { operationalWorkspaces } from "./forms.generated";
import {
  normalizeOperationalRecord,
  redactOperationalRecord,
  validateImportRows,
  validateOperationalRecord,
} from "./validation";
import {
  emptyOperationsData,
  OperationalStore,
  OperationalStoreError,
  PermissionService,
} from "./store";

const stamp = "2026-11-29T10:00:00.000Z";
const base = { id: "record-1", createdAt: stamp, updatedAt: stamp };
const resource: Resource = {
  ...base,
  name: "Algebra tiles",
  category: "kit",
  quantity: 10,
  availableQuantity: 8,
  condition: "good",
  checkoutRequired: true,
  active: true,
};
const account: CreditAccount = {
  ...base,
  studentId: "student-1",
  packageId: "package-1",
  currency: "USD",
  purchased: 10,
  available: 4,
  reserved: 2,
  consumed: 3,
  frozen: 1,
  refunded: 0,
  status: "active",
  version: 1,
};
const payroll: PayrollRun = {
  ...base,
  periodStart: "2026-11-01T00:00:00.000Z",
  periodEnd: "2026-11-15T23:59:59.000Z",
  currency: "USD",
  status: "draft",
  entryIds: ["entry-1"],
  grossCents: 100000,
  deductionCents: 5000,
  netCents: 95000,
};

describe("operational schema catalog", () => {
  it("defines every operational model exactly once", () => {
    expect(operationalEntityNames).toHaveLength(60);
    expect(new Set(operationalEntityNames).size).toBe(60);
  });
  it("includes identity and history fields in every schema", () => {
    for (const schema of Object.values(operationalSchemas)) {
      expect(schema.fields.map((field) => field.key)).toEqual(
        expect.arrayContaining(["id", "createdAt", "updatedAt"]),
      );
    }
  });
  it("does not expose sensitive workflow fields in list or export forms", () => {
    for (const workspace of Object.values(operationalWorkspaces)) {
      if (!workspace) continue;
      for (const field of workspace.fields.filter(
        (candidate) => candidate.sensitive,
      )) {
        expect(field.listVisible).toBe(false);
        expect(field.exportable).toBe(false);
      }
    }
  });
  it("gives every visible workflow search and permission metadata", () => {
    for (const workspace of Object.values(operationalWorkspaces)) {
      if (!workspace) continue;
      expect(workspace.permissionNamespace).toBe(workspace.entity);
      expect(workspace.defaultSort).toBeTruthy();
      expect(workspace.fields.length).toBeGreaterThan(3);
    }
  });
});

describe("operational field validation", () => {
  it("accepts a balanced resource record", () => {
    expect(validateOperationalRecord("resource", resource).valid).toBe(true);
  });
  it("rejects available inventory above total stock", () => {
    const result = validateOperationalRecord("resource", {
      ...resource,
      availableQuantity: 11,
    });
    expect(result.valid).toBe(false);
    expect(result.issues).toContainEqual(
      expect.objectContaining({ code: "inventory", path: "availableQuantity" }),
    );
  });
  it("rejects malformed identifiers", () => {
    const result = validateOperationalRecord("resource", {
      ...resource,
      id: "!",
    });
    expect(result.issues).toContainEqual(
      expect.objectContaining({ code: "identifier", path: "id" }),
    );
  });
  it("rejects choices outside an enum", () => {
    const result = validateOperationalRecord("resource", {
      ...resource,
      condition: "unknown",
    });
    expect(result.issues).toContainEqual(
      expect.objectContaining({ code: "choice", path: "condition" }),
    );
  });
  it("rejects invalid date order", () => {
    const result = validateOperationalRecord("availabilityException", {
      ...base,
      tutorId: "tutor-1",
      startsAt: "2026-12-02T10:00:00Z",
      endsAt: "2026-12-01T10:00:00Z",
      available: false,
      reason: "Leave",
      repeatsAnnually: false,
      createdBy: "admin-1",
    });
    expect(result.issues).toContainEqual(
      expect.objectContaining({ code: "date-order" }),
    );
  });
  it("rejects a credit transfer to the source account", () => {
    const result = validateOperationalRecord("creditTransfer", {
      ...base,
      fromAccountId: "account-1",
      toAccountId: "account-1",
      amount: 2,
      requestedAt: stamp,
      requestedBy: "admin-1",
      status: "requested",
      reason: "Sibling transfer",
    });
    expect(result.issues).toContainEqual(
      expect.objectContaining({ code: "self-transfer" }),
    );
  });
  it("enforces credit conservation", () => {
    expect(validateOperationalRecord("creditAccount", account).valid).toBe(
      true,
    );
    const result = validateOperationalRecord("creditAccount", {
      ...account,
      available: 5,
    });
    expect(result.issues).toContainEqual(
      expect.objectContaining({ code: "credit-conservation" }),
    );
  });
  it("enforces payroll balance", () => {
    expect(validateOperationalRecord("payrollRun", payroll).valid).toBe(true);
    const result = validateOperationalRecord("payrollRun", {
      ...payroll,
      netCents: 96000,
    });
    expect(result.issues).toContainEqual(
      expect.objectContaining({ code: "payroll-balance" }),
    );
  });
  it("rejects scores above maximum", () => {
    const result = validateOperationalRecord("assessmentAttempt", {
      ...base,
      definitionId: "assessment-1",
      studentId: "student-1",
      attemptNumber: 1,
      startedAt: stamp,
      score: 21,
      maxScore: 20,
      status: "marked",
    });
    expect(result.issues).toContainEqual(
      expect.objectContaining({ code: "score-range" }),
    );
  });
  it("rejects cohort minimum above capacity", () => {
    const result = validateOperationalRecord("cohort", {
      ...base,
      name: "Group",
      subject: "Math",
      yearLevels: ["Year 7"],
      capacity: 4,
      minimumEnrollment: 5,
      tutorIds: ["tutor-1"],
      startsAt: stamp,
      status: "forming",
      pricePerLessonCents: 5000,
    });
    expect(result.issues).toContainEqual(
      expect.objectContaining({ code: "cohort-capacity" }),
    );
  });
  it("warns about insecure session URLs", () => {
    const result = validateOperationalRecord("onlineSession", {
      ...base,
      lessonId: "lesson-1",
      provider: "internal",
      joinUrl: "http://example.invalid/join",
      opensAt: stamp,
      closesAt: "2026-11-29T11:00:00Z",
      recordingAllowed: false,
      attendanceSync: true,
      status: "scheduled",
    });
    expect(result.valid).toBe(true);
    expect(result.issues).toContainEqual(
      expect.objectContaining({ code: "url-insecure", severity: "warning" }),
    );
  });
  it("warns when recording online lessons", () => {
    const result = validateOperationalRecord("onlineSession", {
      ...base,
      lessonId: "lesson-1",
      provider: "internal",
      joinUrl: "https://example.invalid/join",
      opensAt: stamp,
      closesAt: "2026-11-29T11:00:00Z",
      recordingAllowed: true,
      attendanceSync: true,
      status: "scheduled",
    });
    expect(result.issues).toContainEqual(
      expect.objectContaining({ code: "privacy-review" }),
    );
  });
  it("blocks closing an immediate-risk concern", () => {
    const concern: SafeguardingConcern = {
      ...base,
      studentId: "student-1",
      reportedBy: "tutor-1",
      reportedAt: stamp,
      category: "disclosure",
      summary: "Restricted fictional concern",
      immediateRisk: true,
      actionsTaken: ["Contacted lead"],
      designatedLeadId: "lead-1",
      status: "closed",
      closedAt: stamp,
      confidentialityNote: "Restricted",
    };
    expect(
      validateOperationalRecord("safeguardingConcern", concern).issues,
    ).toContainEqual(expect.objectContaining({ code: "risk-status" }));
  });
  it("reports unknown fields without failing an otherwise valid record", () => {
    const result = validateOperationalRecord("resource", {
      ...resource,
      legacyCode: "old",
    });
    expect(result.valid).toBe(true);
    expect(result.issues).toContainEqual(
      expect.objectContaining({ code: "unknown-field", severity: "warning" }),
    );
  });
});

describe("normalization, redaction, and imports", () => {
  it("trims text and converts numeric and boolean strings", () => {
    const result = normalizeOperationalRecord("resource", {
      ...resource,
      name: "  Algebra tiles ",
      quantity: "10",
      active: "true",
    });
    expect(result.name).toBe("Algebra tiles");
    expect(result.quantity).toBe(10);
    expect(result.active).toBe(true);
  });
  it("normalizes comma-independent arrays without empty values", () => {
    const result = normalizeOperationalRecord("learningPlan", {
      ...base,
      studentId: "student-1",
      title: "Plan",
      version: 1,
      startsAt: stamp,
      reviewAt: stamp,
      status: "draft",
      strengths: [" Reasoning ", ""],
      needs: [" fluency "],
      strategies: [" modeling "],
      ownerTutorId: "tutor-1",
    });
    expect(result.strengths).toEqual(["Reasoning"]);
  });
  it("redacts restricted safeguarding detail", () => {
    const redacted = redactOperationalRecord("safeguardingConcern", {
      ...base,
      medicalSummary: "secret",
      confidentialityNote: "restricted",
    });
    expect(redacted.confidentialityNote).toBe("[REDACTED]");
  });
  it("summarizes valid, invalid, and warning imports", () => {
    const summary = validateImportRows("resource", [
      resource,
      { ...resource, id: "bad id" },
      "not a record",
    ]);
    expect(summary.valid).toBe(false);
    expect(summary.validCount).toBe(1);
    expect(summary.errorCount).toBeGreaterThanOrEqual(2);
  });
  it("does not mutate imported objects during normalization", () => {
    const original = { ...resource, name: "  Kit  " };
    const snapshot = structuredClone(original);
    normalizeOperationalRecord("resource", original);
    expect(original).toEqual(snapshot);
  });
});

describe("operational store", () => {
  it("creates and reads independently cloned entities", () => {
    const store = new OperationalStore();
    store.create("resource", resource, { actorId: "admin-1" });
    const read = store.require("resource", resource.id);
    read.name = "Changed";
    expect(store.require("resource", resource.id).name).toBe("Algebra tiles");
  });
  it("rejects duplicate IDs", () => {
    const store = new OperationalStore();
    store.create("resource", resource, { actorId: "admin-1" });
    expect(() =>
      store.create("resource", resource, { actorId: "admin-1" }),
    ).toThrowError(OperationalStoreError);
  });
  it("rejects invalid updates without changing the entity", () => {
    const store = new OperationalStore();
    store.create("resource", resource, { actorId: "admin-1" });
    expect(() =>
      store.update(
        "resource",
        resource.id,
        (current) => ({ ...current, quantity: -1 }),
        { actorId: "admin-1" },
      ),
    ).toThrowError(OperationalStoreError);
    expect(store.require("resource", resource.id).quantity).toBe(10);
  });
  it("uses optimistic version checks", () => {
    const store = new OperationalStore();
    const version = store.version;
    store.create("resource", resource, {
      actorId: "admin-1",
      expectedVersion: version,
    });
    expect(() =>
      store.update("resource", resource.id, (current) => current, {
        actorId: "admin-1",
        expectedVersion: version,
      }),
    ).toThrowError(expect.objectContaining({ code: "conflict" }));
  });
  it("records redacted audit events", () => {
    const store = new OperationalStore();
    const concern: SafeguardingConcern = {
      ...base,
      studentId: "student-1",
      reportedBy: "tutor-1",
      reportedAt: stamp,
      category: "observation",
      summary: "Fictional restricted summary",
      immediateRisk: false,
      actionsTaken: ["Logged"],
      designatedLeadId: "lead-1",
      status: "monitoring",
      confidentialityNote: "Private",
    };
    const result = store.create("safeguardingConcern", concern, {
      actorId: "lead-1",
    });
    expect(result.auditEvent.after?.confidentialityNote).toBe("[REDACTED]");
  });
  it("notifies subscribers after mutation", () => {
    const store = new OperationalStore();
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    store.create("resource", resource, { actorId: "admin-1" });
    expect(listener).toHaveBeenCalledOnce();
    unsubscribe();
    store.remove("resource", resource.id, { actorId: "admin-1" });
    expect(listener).toHaveBeenCalledOnce();
  });
  it("undoes a create while within the undo window", () => {
    const store = new OperationalStore();
    const created = store.create("resource", resource, { actorId: "admin-1" });
    expect(store.list("resource")).toHaveLength(1);
    store.undo(created.undoRecord!.id, { actorId: "admin-1" });
    expect(store.list("resource")).toHaveLength(0);
  });
  it("undoes an update and restores the previous value", () => {
    const store = new OperationalStore();
    store.create("resource", resource, { actorId: "admin-1" });
    const changed = store.update(
      "resource",
      resource.id,
      (current) => ({ ...current, name: "Updated kit" }),
      { actorId: "admin-1" },
    );
    store.undo(changed.undoRecord!.id, { actorId: "admin-1" });
    expect(store.require("resource", resource.id).name).toBe("Algebra tiles");
  });
  it("blocks undo after a later conflicting update", () => {
    const store = new OperationalStore();
    store.create("resource", resource, { actorId: "admin-1" });
    const first = store.update(
      "resource",
      resource.id,
      (current) => ({ ...current, name: "First" }),
      { actorId: "admin-1" },
    );
    store.update(
      "resource",
      resource.id,
      (current) => ({ ...current, name: "Second" }),
      { actorId: "admin-1" },
    );
    expect(() =>
      store.undo(first.undoRecord!.id, { actorId: "admin-1" }),
    ).toThrowError(expect.objectContaining({ code: "undo-blocked" }));
  });
  it("returns empty typed collections for a new store", () => {
    const data = emptyOperationsData();
    for (const name of operationalEntityNames) expect(data[name]).toEqual([]);
  });
});

describe("local role permissions", () => {
  const roles = [
    {
      ...base,
      id: "role-admin",
      name: "Administrator",
      description: "All operations",
      permissionKeys: [
        "create:*",
        "read:*",
        "update:*",
        "delete:*",
        "approve:*",
        "export:*",
      ],
      scope: "workspace" as const,
      system: true,
      active: true,
    },
    {
      ...base,
      id: "role-tutor",
      name: "Tutor",
      description: "Learning access",
      permissionKeys: ["read:learningPlan", "update:lessonPlan"],
      scope: "assigned-students" as const,
      system: true,
      active: true,
    },
  ];
  const grants = [
    {
      ...base,
      id: "grant-1",
      principalId: "user-1",
      principalType: "user" as const,
      roleId: "role-tutor",
      scopeIds: ["student-1"],
      grantedAt: stamp,
      grantedBy: "admin-1",
      status: "active" as const,
    },
  ];
  it("allows a matching scoped permission", () => {
    const service = new PermissionService(roles, grants);
    expect(
      service.decide("user-1", "read", "learningPlan", "student-1").allowed,
    ).toBe(true);
  });
  it("denies a permission absent from the role", () => {
    const service = new PermissionService(roles, grants);
    expect(
      service.decide("user-1", "delete", "learningPlan", "student-1").allowed,
    ).toBe(false);
  });
  it("denies a valid permission outside its assigned scope", () => {
    const service = new PermissionService(roles, grants);
    expect(
      service.decide("user-1", "read", "learningPlan", "student-2").allowed,
    ).toBe(false);
  });
  it("honors wildcard permissions", () => {
    const service = new PermissionService(roles, [
      { ...grants[0], roleId: "role-admin" },
    ]);
    expect(service.decide("user-1", "delete", "expense").allowed).toBe(true);
  });
  it("ignores expired grants", () => {
    const service = new PermissionService(roles, [
      { ...grants[0], expiresAt: "2025-01-01T00:00:00Z" },
    ]);
    expect(
      service.decide(
        "user-1",
        "read",
        "learningPlan",
        "student-1",
        new Date(stamp),
      ).allowed,
    ).toBe(false);
  });
  it("throws a typed error when permission is required", () => {
    const service = new PermissionService(roles, grants);
    expect(() =>
      service.require("user-1", "approve", "payrollRun"),
    ).toThrowError(expect.objectContaining({ code: "permission" }));
  });
});
