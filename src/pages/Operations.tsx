import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  BookOpenCheck,
  CalendarRange,
  CircleDollarSign,
  MessagesSquare,
  Plus,
  Settings2,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  Dialog,
  EmptyState,
  Field,
  PageHeader,
  SearchField,
} from "../components/ui";
import {
  operationalWorkspaceGroups,
  operationalWorkspaces,
  type OperationalFormField,
  type OperationalWorkspaceDefinition,
} from "../domain/operations/forms.generated";
import type { OperationalEntityName } from "../domain/operations/models.generated";
import {
  normalizeOperationalRecord,
  validateOperationalRecord,
  type OperationalValidationIssue,
} from "../domain/operations/validation";

const STORAGE_KEY = "classfolio.operations.v1";
type SavedRecords = Partial<
  Record<OperationalEntityName, Record<string, unknown>[]>
>;
type GroupKey = keyof typeof operationalWorkspaceGroups;
const groupLabels: Record<GroupKey, string> = {
  people: "People & admissions",
  learning: "Learning delivery",
  calendar: "Scheduling & resources",
  finance: "Finance & payroll",
  message: "Communications",
  shield: "Safety & compliance",
  settings: "Administration",
};
const groupIcons: Record<GroupKey, typeof UsersRound> = {
  people: UsersRound,
  learning: BookOpenCheck,
  calendar: CalendarRange,
  finance: CircleDollarSign,
  message: MessagesSquare,
  shield: ShieldCheck,
  settings: Settings2,
};
const id = () =>
  `op-${globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)}`;
const now = () => new Date().toISOString();
function loadRecords(): SavedRecords {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SavedRecords) : {};
  } catch {
    return {};
  }
}
function blankValue(field: OperationalFormField): unknown {
  if (field.key === "id") return id();
  if (field.key === "createdAt" || field.key === "updatedAt") return now();
  if (field.control === "checkbox") return false;
  if (field.control === "number" || field.control === "money") return 0;
  if (field.control === "tags" || field.control === "entity-list") return [];
  if (field.control === "select") return field.options?.[0] ?? "";
  return "";
}
function makeDraft(workspace: OperationalWorkspaceDefinition) {
  return Object.fromEntries(
    workspace.fields.map((field) => [field.key, blankValue(field)]),
  );
}
function displayValue(value: unknown) {
  if (Array.isArray(value)) return value.join(", ") || "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "string" && value.includes("T")) {
    const date = new Date(value);
    if (Number.isFinite(date.getTime())) return date.toLocaleString();
  }
  return String(value ?? "—");
}

function DynamicField({
  field,
  value,
  onChange,
  error,
}: {
  field: OperationalFormField;
  value: unknown;
  onChange: (value: unknown) => void;
  error?: string;
}) {
  if (field.control === "checkbox")
    return (
      <label className="operation-checkbox">
        <input
          type="checkbox"
          checked={Boolean(value)}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span>{field.label}</span>
        {error && <small>{error}</small>}
      </label>
    );
  if (field.control === "select")
    return (
      <Field label={field.label} error={error}>
        <select
          value={String(value ?? "")}
          onChange={(event) => onChange(event.target.value)}
        >
          {field.options?.map((option) => (
            <option key={option} value={option}>
              {option.replaceAll("-", " ")}
            </option>
          ))}
        </select>
      </Field>
    );
  if (field.control === "tags" || field.control === "entity-list")
    return (
      <Field label={field.label} hint="Comma-separated values" error={error}>
        <input
          value={Array.isArray(value) ? value.join(", ") : ""}
          onChange={(event) =>
            onChange(
              event.target.value
                .split(",")
                .map((item) => item.trim())
                .filter(Boolean),
            )
          }
        />
      </Field>
    );
  if (field.control === "date-time")
    return (
      <Field label={field.label} error={error}>
        <input
          type="datetime-local"
          value={typeof value === "string" ? value.slice(0, 16) : ""}
          onChange={(event) =>
            onChange(
              event.target.value
                ? new Date(event.target.value).toISOString()
                : "",
            )
          }
        />
      </Field>
    );
  if (field.control === "number" || field.control === "money")
    return (
      <Field
        label={
          field.control === "money"
            ? `${field.label} (minor units)`
            : field.label
        }
        error={error}
      >
        <input
          type="number"
          value={Number(value ?? 0)}
          onChange={(event) => onChange(Number(event.target.value))}
        />
      </Field>
    );
  return (
    <Field label={field.label} error={error}>
      <input
        type={
          field.control === "email"
            ? "email"
            : field.control === "url"
              ? "url"
              : field.control === "time"
                ? "time"
                : "text"
        }
        value={String(value ?? "")}
        onChange={(event) => onChange(event.target.value)}
      />
    </Field>
  );
}

export function OperationsPage() {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<GroupKey>("people");
  const [selected, setSelected] = useState<OperationalEntityName>("enquiry");
  const [records, setRecords] = useState<SavedRecords>(loadRecords);
  const [draft, setDraft] = useState<Record<string, unknown> | null>(null);
  const [issues, setIssues] = useState<OperationalValidationIssue[]>([]);
  const [showInternal, setShowInternal] = useState(false);
  const workspace = operationalWorkspaces[selected];
  const visible = useMemo(
    () =>
      operationalWorkspaceGroups[group].filter(
        (item) =>
          !query ||
          `${item.title} ${item.description}`
            .toLowerCase()
            .includes(query.toLowerCase()),
      ),
    [group, query],
  );
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  }, [records]);
  const create = () => {
    if (workspace) {
      setDraft(makeDraft(workspace));
      setIssues([]);
    }
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!draft || !workspace) return;
    const normalized = normalizeOperationalRecord(workspace.entity, draft);
    const result = validateOperationalRecord(workspace.entity, normalized);
    setIssues(result.issues);
    if (!result.valid) return;
    setRecords((current) => ({
      ...current,
      [workspace.entity]: [...(current[workspace.entity] ?? []), normalized],
    }));
    setDraft(null);
  };
  const remove = (entity: OperationalEntityName, recordId: unknown) =>
    setRecords((current) => ({
      ...current,
      [entity]: (current[entity] ?? []).filter(
        (record) => record.id !== recordId,
      ),
    }));
  const fieldError = (key: string) =>
    issues.find((item) => item.path === key && item.severity === "error")
      ?.message;
  const listedFields =
    workspace?.fields
      .filter((field) => field.listVisible && !field.sensitive)
      .slice(0, 5) ?? [];
  const currentRecords = workspace ? (records[workspace.entity] ?? []) : [];
  return (
    <div className="page operations-page">
      <PageHeader
        eyebrow="Extended operations"
        title="Operations center"
        description="Configure and exercise deeper tutoring-center workflows with typed forms, validation, privacy-aware fields, and browser-local records."
        actions={
          workspace && (
            <Button onClick={create}>
              <Plus size={17} />
              {workspace.createLabel}
            </Button>
          )
        }
      />
      <div className="operations-summary">
        {(Object.keys(operationalWorkspaceGroups) as GroupKey[]).map((key) => {
          const Icon = groupIcons[key];
          const count = operationalWorkspaceGroups[key].length;
          return (
            <button
              key={key}
              type="button"
              className={group === key ? "active" : ""}
              onClick={() => setGroup(key)}
            >
              <Icon size={18} />
              <span>
                <strong>{groupLabels[key]}</strong>
                <small>{count} workflows</small>
              </span>
            </button>
          );
        })}
      </div>
      <div className="operations-layout">
        <Card className="operations-nav">
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Find a workflow…"
          />
          {visible.map((item) => (
            <button
              type="button"
              key={item.entity}
              className={selected === item.entity ? "active" : ""}
              onClick={() => setSelected(item.entity)}
            >
              <strong>{item.title}</strong>
              <small>{item.description}</small>
            </button>
          ))}
          {!visible.length && <p className="muted">No matching workflows.</p>}
        </Card>
        <div className="operations-main">
          {workspace ? (
            <>
              <Card className="operation-heading">
                <div>
                  <Badge tone="purple">{groupLabels[group]}</Badge>
                  <h2>{workspace.title}</h2>
                  <p>{workspace.description}</p>
                </div>
                <div className="operation-meta">
                  <span>{workspace.fields.length} validated fields</span>
                  <span>
                    {workspace.fields.filter((field) => field.sensitive).length}{" "}
                    restricted fields
                  </span>
                  <span>{currentRecords.length} local records</span>
                </div>
              </Card>
              <Card>
                <div className="card-header">
                  <div>
                    <h2>Records</h2>
                    <p>Local demonstration records for this workflow</p>
                  </div>
                  <label className="operation-toggle">
                    <input
                      type="checkbox"
                      checked={showInternal}
                      onChange={(event) =>
                        setShowInternal(event.target.checked)
                      }
                    />
                    Show field map
                  </label>
                </div>
                {currentRecords.length ? (
                  <div className="operation-records">
                    {currentRecords.map((record) => (
                      <article key={String(record.id)}>
                        <div className="operation-record-title">
                          <strong>
                            {displayValue(
                              record[listedFields[0]?.key] ?? record.id,
                            )}
                          </strong>
                          <Badge>
                            {displayValue(record.status ?? "record")}
                          </Badge>
                        </div>
                        <dl>
                          {listedFields.slice(1).map((field) => (
                            <div key={field.key}>
                              <dt>{field.label}</dt>
                              <dd>{displayValue(record[field.key])}</dd>
                            </div>
                          ))}
                        </dl>
                        <Button
                          size="small"
                          variant="ghost"
                          onClick={() => remove(workspace.entity, record.id)}
                        >
                          Remove demo record
                        </Button>
                      </article>
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    title={workspace.emptyTitle}
                    description={workspace.emptyDescription}
                    action={
                      <Button onClick={create}>{workspace.createLabel}</Button>
                    }
                  />
                )}
              </Card>
              {showInternal && (
                <Card>
                  <div className="card-header">
                    <div>
                      <h2>Field and access map</h2>
                      <p>Generated from the typed operational schema</p>
                    </div>
                  </div>
                  <div className="field-map">
                    {workspace.fields.map((field) => (
                      <div key={field.key}>
                        <code>{field.key}</code>
                        <span>{field.control}</span>
                        {field.required && (
                          <Badge tone="warning">required</Badge>
                        )}
                        {field.sensitive && (
                          <Badge tone="danger">restricted</Badge>
                        )}
                        {field.exportable ? (
                          <Badge tone="success">exportable</Badge>
                        ) : (
                          <Badge>not exported</Badge>
                        )}
                      </div>
                    ))}
                  </div>
                </Card>
              )}
            </>
          ) : (
            <EmptyState
              title="Choose a workflow"
              description="Select an operational area to inspect its fields and local records."
            />
          )}
        </div>
      </div>
      <Dialog
        open={Boolean(draft && workspace)}
        title={workspace?.createLabel ?? "Create record"}
        description="This typed operational form validates required fields, formats, ranges, and cross-field policies."
        onClose={() => setDraft(null)}
      >
        {draft && workspace && (
          <form className="form-stack" onSubmit={submit}>
            <div className="operation-form-sections">
              {(["identity", "details", "policy", "status"] as const).map(
                (section) => {
                  const fields = workspace.fields.filter(
                    (field) =>
                      field.section === section &&
                      field.key !== "id" &&
                      field.key !== "createdAt" &&
                      field.key !== "updatedAt",
                  );
                  if (!fields.length) return null;
                  return (
                    <section key={section}>
                      <h3>{section}</h3>
                      <div className="form-grid">
                        {fields.map((field) => (
                          <DynamicField
                            key={field.key}
                            field={field}
                            value={draft[field.key]}
                            error={fieldError(field.key)}
                            onChange={(value) =>
                              setDraft({ ...draft, [field.key]: value })
                            }
                          />
                        ))}
                      </div>
                    </section>
                  );
                },
              )}
            </div>
            {issues
              .filter((item) => item.severity === "warning")
              .map((item) => (
                <p
                  className="operation-warning"
                  key={`${item.path}-${item.code}`}
                >
                  {item.message}
                </p>
              ))}
            <div className="dialog-actions">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setDraft(null)}
              >
                Cancel
              </Button>
              <Button type="submit">Create local record</Button>
            </div>
          </form>
        )}
      </Dialog>
    </div>
  );
}
