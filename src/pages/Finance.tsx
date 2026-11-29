import { useState, type FormEvent } from "react";
import {
  ArrowDownToLine,
  CircleDollarSign,
  Clock3,
  FileText,
  Plus,
  WalletCards,
} from "lucide-react";
import { useApp } from "../app/AppContext";
import type { Invoice, LessonPackage, TimesheetEntry } from "../domain/types";
import {
  dateInputValue,
  effectiveInvoiceStatus,
  fullName,
  invoiceBalance,
  invoicePaid,
  invoiceTotal,
  money,
  packageBalance,
  packageHealth,
  shortDate,
  timesheetPay,
  toCsv,
  uniqueId,
} from "../domain/logic";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Dialog,
  EmptyState,
  Field,
  Metric,
  PageHeader,
  Progress,
  SearchField,
  Segmented,
  StatRow,
} from "../components/ui";

function download(name: string, content: string, type = "text/csv") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function PackagesPage() {
  const { data, dispatch, notify } = useApp();
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<LessonPackage | null>(null);
  const packages = data.packages.filter((item) => {
    const student = data.students.find(
      (candidate) => candidate.id === item.studentId,
    );
    return (
      !query ||
      `${item.name} ${student ? fullName(student) : ""}`
        .toLowerCase()
        .includes(query.toLowerCase())
    );
  });
  const totalRemaining = packages.reduce(
    (sum, item) => sum + packageBalance(item),
    0,
  );
  const totalReserved = packages.reduce(
    (sum, item) => sum + item.reservedCredits,
    0,
  );

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (
      !editing ||
      !editing.studentId ||
      editing.purchasedCredits <= 0 ||
      editing.priceCents < 0
    )
      return;
    dispatch({
      type: "upsert",
      collection: "packages",
      value: editing,
      audit: {
        actor: "Demo administrator",
        action: "package.saved",
        entityType: "package",
        entityId: editing.id,
        summary: `Saved package ${editing.name}`,
      },
    });
    notify("Lesson package saved.");
    setEditing(null);
  };
  const blank = (): LessonPackage => ({
    id: uniqueId("package"),
    studentId: data.students[0]?.id ?? "",
    name: "10 lesson pack",
    purchasedCredits: 10,
    usedCredits: 0,
    reservedCredits: 0,
    priceCents: 65000,
    purchasedAt: new Date().toISOString(),
    status: "active",
  });
  return (
    <div className="page">
      <PageHeader
        eyebrow="Billing"
        title="Lesson packages"
        description="Track purchased, consumed, reserved, and available credits."
        actions={
          <Button onClick={() => setEditing(blank())}>
            <Plus size={17} /> New package
          </Button>
        }
      />
      <div className="metric-grid compact-metrics">
        <Metric
          label="Active packages"
          value={packages.filter((item) => item.status === "active").length}
          icon={<WalletCards size={21} />}
        />
        <Metric
          label="Available credits"
          value={totalRemaining}
          icon={<CircleDollarSign size={21} />}
          tone="green"
        />
        <Metric
          label="Reserved credits"
          value={totalReserved}
          icon={<Clock3 size={21} />}
          tone="blue"
        />
        <Metric
          label="Low or empty"
          value={
            packages.filter((item) => packageHealth(item) !== "healthy").length
          }
          icon={<WalletCards size={21} />}
          tone="orange"
        />
      </div>
      <div className="toolbar">
        <SearchField
          value={query}
          onChange={setQuery}
          placeholder="Search students or packages…"
        />
      </div>
      <div className="package-grid">
        {packages.map((item) => {
          const student = data.students.find(
            (candidate) => candidate.id === item.studentId,
          );
          const available = packageBalance(item);
          const health = packageHealth(item);
          return (
            <Card className="package-card" key={item.id}>
              <div className="package-card-top">
                <div>
                  <Badge
                    tone={
                      health === "healthy"
                        ? "success"
                        : health === "low"
                          ? "warning"
                          : "danger"
                    }
                  >
                    {health}
                  </Badge>
                  <h2>{item.name}</h2>
                  <p>{student ? fullName(student) : "Unknown student"}</p>
                </div>
                <strong>
                  {available}
                  <small> credits free</small>
                </strong>
              </div>
              <Progress
                value={item.usedCredits + item.reservedCredits}
                max={item.purchasedCredits}
                label={`${item.name} credits committed`}
              />
              <div className="package-stats">
                <StatRow label="Purchased" value={item.purchasedCredits} />
                <StatRow label="Used" value={item.usedCredits} />
                <StatRow label="Reserved" value={item.reservedCredits} />
                <StatRow
                  label="Price"
                  value={money(item.priceCents, data.settings.currency)}
                />
              </div>
              <div className="card-footer">
                <span>Purchased {shortDate(item.purchasedAt)}</span>
                <Button
                  variant="ghost"
                  size="small"
                  onClick={() => setEditing(item)}
                >
                  Adjust
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
      {!packages.length && (
        <EmptyState
          title="No packages found"
          description="Add a package to begin tracking credits."
        />
      )}
      <Dialog
        open={Boolean(editing)}
        title={
          data.packages.some((item) => item.id === editing?.id)
            ? "Adjust package"
            : "New lesson package"
        }
        onClose={() => setEditing(null)}
      >
        {editing && (
          <form onSubmit={submit} className="form-stack">
            <div className="form-grid">
              <Field label="Student">
                <select
                  value={editing.studentId}
                  onChange={(event) =>
                    setEditing({ ...editing, studentId: event.target.value })
                  }
                >
                  {data.students.map((student) => (
                    <option key={student.id} value={student.id}>
                      {fullName(student)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Package name">
                <input
                  required
                  value={editing.name}
                  onChange={(event) =>
                    setEditing({ ...editing, name: event.target.value })
                  }
                />
              </Field>
              <Field label="Purchased credits">
                <input
                  type="number"
                  min="1"
                  value={editing.purchasedCredits}
                  onChange={(event) =>
                    setEditing({
                      ...editing,
                      purchasedCredits: Number(event.target.value),
                    })
                  }
                />
              </Field>
              <Field label="Used credits">
                <input
                  type="number"
                  min="0"
                  max={editing.purchasedCredits}
                  value={editing.usedCredits}
                  onChange={(event) =>
                    setEditing({
                      ...editing,
                      usedCredits: Number(event.target.value),
                    })
                  }
                />
              </Field>
              <Field label="Reserved credits">
                <input
                  type="number"
                  min="0"
                  max={editing.purchasedCredits}
                  value={editing.reservedCredits}
                  onChange={(event) =>
                    setEditing({
                      ...editing,
                      reservedCredits: Number(event.target.value),
                    })
                  }
                />
              </Field>
              <Field label="Package price">
                <input
                  type="number"
                  min="0"
                  value={editing.priceCents / 100}
                  onChange={(event) =>
                    setEditing({
                      ...editing,
                      priceCents: Math.round(Number(event.target.value) * 100),
                    })
                  }
                />
              </Field>
              <Field label="Status">
                <select
                  value={editing.status}
                  onChange={(event) =>
                    setEditing({
                      ...editing,
                      status: event.target.value as LessonPackage["status"],
                    })
                  }
                >
                  {["active", "exhausted", "expired", "refunded"].map(
                    (status) => (
                      <option key={status}>{status}</option>
                    ),
                  )}
                </select>
              </Field>
            </div>
            {editing.usedCredits + editing.reservedCredits >
              editing.purchasedCredits && (
              <p className="inline-error">
                Used and reserved credits cannot exceed purchased credits.
              </p>
            )}
            <div className="dialog-actions">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setEditing(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  editing.usedCredits + editing.reservedCredits >
                  editing.purchasedCredits
                }
              >
                Save package
              </Button>
            </div>
          </form>
        )}
      </Dialog>
    </div>
  );
}

export function TimesheetsPage() {
  const { data, dispatch, notify } = useApp();
  const [status, setStatus] = useState<
    "all" | "draft" | "submitted" | "approved" | "paid"
  >("all");
  const [editing, setEditing] = useState<TimesheetEntry | null>(null);
  const entries = data.timesheets
    .filter((item) => status === "all" || item.status === status)
    .sort((a, b) => b.date.localeCompare(a.date));
  const owed = data.timesheets
    .filter((item) => item.status === "approved")
    .reduce((sum, item) => sum + timesheetPay(item), 0);
  const submitted = data.timesheets.filter(
    (item) => item.status === "submitted",
  );
  const blank = (): TimesheetEntry => ({
    id: uniqueId("timesheet"),
    tutorId: data.tutors[0]?.id ?? "",
    date: new Date().toISOString(),
    minutes: 60,
    rateCents: data.tutors[0]?.payRateCents ?? 0,
    kind: "admin",
    status: "draft",
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!editing || editing.minutes <= 0 || editing.rateCents < 0) return;
    dispatch({
      type: "upsert",
      collection: "timesheets",
      value: editing,
      audit: {
        actor: "Demo administrator",
        action: "timesheet.saved",
        entityType: "timesheet",
        entityId: editing.id,
        summary: `Saved ${editing.minutes} minute ${editing.kind} entry`,
      },
    });
    notify("Timesheet entry saved.");
    setEditing(null);
  };
  const approveAll = () => {
    submitted.forEach((entry) =>
      dispatch({
        type: "upsert",
        collection: "timesheets",
        value: { ...entry, status: "approved" },
        audit: {
          actor: "Demo administrator",
          action: "timesheet.approved",
          entityType: "timesheet",
          entityId: entry.id,
          summary: "Approved timesheet entry",
        },
      }),
    );
    notify(
      `${submitted.length} submitted entr${submitted.length === 1 ? "y" : "ies"} approved.`,
    );
  };
  return (
    <div className="page">
      <PageHeader
        eyebrow="Payroll"
        title="Tutor pay & timesheets"
        description="Review teaching and non-teaching time before payroll."
        actions={
          <>
            <Button
              variant="secondary"
              disabled={!submitted.length}
              onClick={approveAll}
            >
              Approve submitted ({submitted.length})
            </Button>
            <Button onClick={() => setEditing(blank())}>
              <Plus size={17} /> Add time
            </Button>
          </>
        }
      />
      <div className="metric-grid compact-metrics">
        <Metric
          label="Awaiting review"
          value={submitted.length}
          icon={<Clock3 size={21} />}
          tone="orange"
        />
        <Metric
          label="Approved pay"
          value={money(owed, data.settings.currency)}
          icon={<CircleDollarSign size={21} />}
          tone="green"
        />
        <Metric
          label="Total hours"
          value={(
            data.timesheets.reduce((sum, item) => sum + item.minutes, 0) / 60
          ).toFixed(1)}
          icon={<Clock3 size={21} />}
          tone="blue"
        />
      </div>
      <div className="toolbar">
        <Segmented
          value={status}
          onChange={setStatus}
          label="Timesheet status"
          options={["all", "draft", "submitted", "approved", "paid"].map(
            (item) => ({
              value: item as typeof status,
              label: item[0].toUpperCase() + item.slice(1),
            }),
          )}
        />
      </div>
      <Card className="table-card">
        {entries.length ? (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Tutor</th>
                  <th>Date</th>
                  <th>Work</th>
                  <th>Duration</th>
                  <th>Rate</th>
                  <th>Pay</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => {
                  const tutor = data.tutors.find(
                    (item) => item.id === entry.tutorId,
                  );
                  return (
                    <tr key={entry.id}>
                      <td>
                        <strong>
                          {tutor ? fullName(tutor) : "Unknown tutor"}
                        </strong>
                      </td>
                      <td>{shortDate(entry.date)}</td>
                      <td>
                        <strong>{entry.kind}</strong>
                        <small>
                          {entry.note ||
                            data.lessons.find(
                              (lesson) => lesson.id === entry.lessonId,
                            )?.title ||
                            "—"}
                        </small>
                      </td>
                      <td>
                        {Math.floor(entry.minutes / 60)}h {entry.minutes % 60}m
                      </td>
                      <td>{money(entry.rateCents)}/hr</td>
                      <td>
                        <strong>{money(timesheetPay(entry))}</strong>
                      </td>
                      <td>
                        <Badge
                          tone={
                            entry.status === "approved" ||
                            entry.status === "paid"
                              ? "success"
                              : entry.status === "submitted"
                                ? "warning"
                                : "neutral"
                          }
                        >
                          {entry.status}
                        </Badge>
                      </td>
                      <td>
                        <Button
                          size="small"
                          variant="ghost"
                          onClick={() => setEditing(entry)}
                        >
                          Edit
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="No entries in this view"
            description="Change the filter or add a time entry."
          />
        )}
      </Card>
      <Dialog
        open={Boolean(editing)}
        title={
          data.timesheets.some((item) => item.id === editing?.id)
            ? "Edit time entry"
            : "Add time entry"
        }
        onClose={() => setEditing(null)}
      >
        {editing && (
          <form onSubmit={submit} className="form-stack">
            <div className="form-grid">
              <Field label="Tutor">
                <select
                  value={editing.tutorId}
                  onChange={(event) => {
                    const tutor = data.tutors.find(
                      (item) => item.id === event.target.value,
                    );
                    setEditing({
                      ...editing,
                      tutorId: event.target.value,
                      rateCents: tutor?.payRateCents ?? editing.rateCents,
                    });
                  }}
                >
                  {data.tutors.map((tutor) => (
                    <option key={tutor.id} value={tutor.id}>
                      {fullName(tutor)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Date">
                <input
                  type="date"
                  value={dateInputValue(editing.date)}
                  onChange={(event) =>
                    setEditing({
                      ...editing,
                      date: new Date(event.target.value).toISOString(),
                    })
                  }
                />
              </Field>
              <Field label="Work type">
                <select
                  value={editing.kind}
                  onChange={(event) =>
                    setEditing({
                      ...editing,
                      kind: event.target.value as TimesheetEntry["kind"],
                    })
                  }
                >
                  {["teaching", "planning", "admin", "meeting"].map((kind) => (
                    <option key={kind}>{kind}</option>
                  ))}
                </select>
              </Field>
              <Field label="Minutes">
                <input
                  type="number"
                  min="1"
                  max="720"
                  value={editing.minutes}
                  onChange={(event) =>
                    setEditing({
                      ...editing,
                      minutes: Number(event.target.value),
                    })
                  }
                />
              </Field>
              <Field label="Rate / hour">
                <input
                  type="number"
                  min="0"
                  value={editing.rateCents / 100}
                  onChange={(event) =>
                    setEditing({
                      ...editing,
                      rateCents: Math.round(Number(event.target.value) * 100),
                    })
                  }
                />
              </Field>
              <Field label="Status">
                <select
                  value={editing.status}
                  onChange={(event) =>
                    setEditing({
                      ...editing,
                      status: event.target.value as TimesheetEntry["status"],
                    })
                  }
                >
                  {["draft", "submitted", "approved", "paid"].map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Note">
              <textarea
                rows={3}
                value={editing.note ?? ""}
                onChange={(event) =>
                  setEditing({ ...editing, note: event.target.value })
                }
              />
            </Field>
            <div className="dialog-actions">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setEditing(null)}
              >
                Cancel
              </Button>
              <Button type="submit">Save time</Button>
            </div>
          </form>
        )}
      </Dialog>
    </div>
  );
}

export function InvoicesPage() {
  const { data, dispatch, notify } = useApp();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "open" | "paid" | "overdue">(
    "all",
  );
  const [editing, setEditing] = useState<Invoice | null>(null);
  const invoices = data.invoices
    .filter((invoice) => {
      const guardian = data.guardians.find(
        (item) => item.id === invoice.guardianId,
      );
      const status = effectiveInvoiceStatus(invoice);
      const filterMatch =
        filter === "all" ||
        (filter === "open"
          ? ["sent", "partial"].includes(status)
          : status === filter);
      return (
        filterMatch &&
        (!query ||
          `${invoice.number} ${guardian ? fullName(guardian) : ""}`
            .toLowerCase()
            .includes(query.toLowerCase()))
      );
    })
    .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));
  const outstanding = data.invoices.reduce(
    (sum, invoice) => sum + invoiceBalance(invoice),
    0,
  );
  const collected = data.invoices.reduce(
    (sum, invoice) => sum + invoicePaid(invoice),
    0,
  );
  const blank = (): Invoice => {
    const student = data.students[0];
    const due = new Date();
    due.setDate(due.getDate() + 14);
    return {
      id: uniqueId("invoice"),
      number: `${data.settings.invoicePrefix}-${1040 + data.invoices.length + 1}`,
      guardianId: student?.guardianIds[0] ?? "",
      studentId: student?.id ?? "",
      issuedAt: new Date().toISOString(),
      dueAt: due.toISOString(),
      status: "draft",
      lines: [
        {
          id: uniqueId("line"),
          description: "Lesson package",
          quantity: 1,
          unitPriceCents: 65000,
          taxRate: data.settings.defaultTaxRate,
        },
      ],
      payments: [],
    };
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (
      !editing ||
      !editing.number ||
      !editing.guardianId ||
      !editing.studentId ||
      !editing.lines.length
    )
      return;
    dispatch({
      type: "upsert",
      collection: "invoices",
      value: editing,
      audit: {
        actor: "Demo administrator",
        action: "invoice.saved",
        entityType: "invoice",
        entityId: editing.id,
        summary: `Saved invoice ${editing.number}`,
      },
    });
    notify(`Invoice ${editing.number} saved.`);
    setEditing(null);
  };
  return (
    <div className="page">
      <PageHeader
        eyebrow="Billing"
        title="Invoices"
        description="Issue invoices, capture demo payments, and monitor balances."
        actions={
          <Button onClick={() => setEditing(blank())}>
            <Plus size={17} /> New invoice
          </Button>
        }
      />
      <div className="metric-grid compact-metrics">
        <Metric
          label="Outstanding"
          value={money(outstanding, data.settings.currency)}
          icon={<CircleDollarSign size={21} />}
          tone="orange"
        />
        <Metric
          label="Collected"
          value={money(collected, data.settings.currency)}
          icon={<CircleDollarSign size={21} />}
          tone="green"
        />
        <Metric
          label="Overdue"
          value={
            data.invoices.filter(
              (invoice) => effectiveInvoiceStatus(invoice) === "overdue",
            ).length
          }
          icon={<FileText size={21} />}
          tone="purple"
        />
      </div>
      <div className="toolbar">
        <SearchField
          value={query}
          onChange={setQuery}
          placeholder="Search invoice or guardian…"
        />
        <Segmented
          value={filter}
          onChange={setFilter}
          label="Invoice filter"
          options={[
            { value: "all", label: "All" },
            { value: "open", label: "Open" },
            { value: "paid", label: "Paid" },
            { value: "overdue", label: "Overdue" },
          ]}
        />
      </div>
      <Card className="table-card">
        {invoices.length ? (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Family</th>
                  <th>Issued / due</th>
                  <th>Total</th>
                  <th>Balance</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((invoice) => {
                  const guardian = data.guardians.find(
                    (item) => item.id === invoice.guardianId,
                  );
                  const student = data.students.find(
                    (item) => item.id === invoice.studentId,
                  );
                  const status = effectiveInvoiceStatus(invoice);
                  return (
                    <tr key={invoice.id}>
                      <td>
                        <strong>{invoice.number}</strong>
                        <small>
                          {invoice.lines.length} line item
                          {invoice.lines.length === 1 ? "" : "s"}
                        </small>
                      </td>
                      <td>
                        <strong>
                          {guardian ? fullName(guardian) : "Unknown guardian"}
                        </strong>
                        <small>
                          {student ? fullName(student) : "Unknown student"}
                        </small>
                      </td>
                      <td>
                        <strong>{shortDate(invoice.issuedAt)}</strong>
                        <small>Due {shortDate(invoice.dueAt)}</small>
                      </td>
                      <td>
                        {money(invoiceTotal(invoice), data.settings.currency)}
                      </td>
                      <td>
                        <strong>
                          {money(
                            invoiceBalance(invoice),
                            data.settings.currency,
                          )}
                        </strong>
                      </td>
                      <td>
                        <Badge
                          tone={
                            status === "paid"
                              ? "success"
                              : status === "overdue"
                                ? "danger"
                                : status === "partial"
                                  ? "warning"
                                  : "info"
                          }
                        >
                          {status}
                        </Badge>
                      </td>
                      <td>
                        <Button
                          variant="ghost"
                          size="small"
                          onClick={() => setEditing(invoice)}
                        >
                          Open
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="No invoices found"
            description="Change the filter or create a new invoice."
          />
        )}
      </Card>
      <Dialog
        open={Boolean(editing)}
        title={editing?.number ?? "Invoice"}
        description={
          editing
            ? `Total ${money(invoiceTotal(editing), data.settings.currency)} · Balance ${money(invoiceBalance(editing), data.settings.currency)}`
            : undefined
        }
        onClose={() => setEditing(null)}
      >
        {editing && (
          <form onSubmit={submit} className="form-stack">
            <div className="form-grid">
              <Field label="Invoice number">
                <input
                  required
                  value={editing.number}
                  onChange={(event) =>
                    setEditing({ ...editing, number: event.target.value })
                  }
                />
              </Field>
              <Field label="Student">
                <select
                  value={editing.studentId}
                  onChange={(event) => {
                    const student = data.students.find(
                      (item) => item.id === event.target.value,
                    );
                    setEditing({
                      ...editing,
                      studentId: event.target.value,
                      guardianId: student?.guardianIds[0] ?? "",
                    });
                  }}
                >
                  {data.students.map((student) => (
                    <option key={student.id} value={student.id}>
                      {fullName(student)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Issue date">
                <input
                  type="date"
                  value={dateInputValue(editing.issuedAt)}
                  onChange={(event) =>
                    setEditing({
                      ...editing,
                      issuedAt: new Date(event.target.value).toISOString(),
                    })
                  }
                />
              </Field>
              <Field label="Due date">
                <input
                  type="date"
                  value={dateInputValue(editing.dueAt)}
                  onChange={(event) =>
                    setEditing({
                      ...editing,
                      dueAt: new Date(event.target.value).toISOString(),
                    })
                  }
                />
              </Field>
              <Field label="Status">
                <select
                  value={editing.status}
                  onChange={(event) =>
                    setEditing({
                      ...editing,
                      status: event.target.value as Invoice["status"],
                    })
                  }
                >
                  {["draft", "sent", "partial", "paid", "overdue", "void"].map(
                    (status) => (
                      <option key={status}>{status}</option>
                    ),
                  )}
                </select>
              </Field>
            </div>
            <h3>Line item</h3>
            {editing.lines.map((line, index) => (
              <div className="line-item" key={line.id}>
                <Field label="Description">
                  <input
                    value={line.description}
                    onChange={(event) =>
                      setEditing({
                        ...editing,
                        lines: editing.lines.map((item, itemIndex) =>
                          itemIndex === index
                            ? { ...item, description: event.target.value }
                            : item,
                        ),
                      })
                    }
                  />
                </Field>
                <Field label="Quantity">
                  <input
                    type="number"
                    min="1"
                    value={line.quantity}
                    onChange={(event) =>
                      setEditing({
                        ...editing,
                        lines: editing.lines.map((item, itemIndex) =>
                          itemIndex === index
                            ? { ...item, quantity: Number(event.target.value) }
                            : item,
                        ),
                      })
                    }
                  />
                </Field>
                <Field label="Unit price">
                  <input
                    type="number"
                    min="0"
                    value={line.unitPriceCents / 100}
                    onChange={(event) =>
                      setEditing({
                        ...editing,
                        lines: editing.lines.map((item, itemIndex) =>
                          itemIndex === index
                            ? {
                                ...item,
                                unitPriceCents: Math.round(
                                  Number(event.target.value) * 100,
                                ),
                              }
                            : item,
                        ),
                      })
                    }
                  />
                </Field>
              </div>
            ))}
            <div className="dialog-actions">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setEditing(null)}
              >
                Cancel
              </Button>
              <Button type="submit">Save invoice</Button>
            </div>
          </form>
        )}
      </Dialog>
    </div>
  );
}

export function ReportsPage() {
  const { data, notify } = useApp();
  const completedLessons = data.lessons.filter(
    (lesson) => lesson.status === "completed",
  );
  const teachingRevenue = data.invoices.reduce(
    (sum, invoice) => sum + invoicePaid(invoice),
    0,
  );
  const tutorCost = data.timesheets.reduce(
    (sum, entry) => sum + timesheetPay(entry),
    0,
  );
  const margin = teachingRevenue - tutorCost;
  const byTutor = data.tutors.map((tutor) => {
    const entries = data.timesheets.filter(
      (entry) => entry.tutorId === tutor.id,
    );
    return {
      tutor: fullName(tutor),
      hours: entries.reduce((sum, entry) => sum + entry.minutes, 0) / 60,
      pay: entries.reduce((sum, entry) => sum + timesheetPay(entry), 0),
    };
  });
  const exportInvoices = () => {
    const rows = data.invoices.map((invoice) => ({
      invoice: invoice.number,
      status: effectiveInvoiceStatus(invoice),
      issued: dateInputValue(invoice.issuedAt),
      due: dateInputValue(invoice.dueAt),
      total: (invoiceTotal(invoice) / 100).toFixed(2),
      paid: (invoicePaid(invoice) / 100).toFixed(2),
      balance: (invoiceBalance(invoice) / 100).toFixed(2),
    }));
    download("classfolio-invoices.csv", toCsv(rows));
    notify("Invoice report downloaded.");
  };
  return (
    <div className="page">
      <PageHeader
        eyebrow="Insights"
        title="Reports"
        description="A local operational snapshot calculated from workspace records."
        actions={
          <Button onClick={exportInvoices}>
            <ArrowDownToLine size={17} /> Export invoices CSV
          </Button>
        }
      />
      <div className="metric-grid">
        <Metric
          label="Collected revenue"
          value={money(teachingRevenue)}
          icon={<CircleDollarSign size={21} />}
          tone="green"
        />
        <Metric
          label="Recorded tutor cost"
          value={money(tutorCost)}
          icon={<CircleDollarSign size={21} />}
          tone="orange"
        />
        <Metric
          label="Contribution"
          value={money(margin)}
          detail="Before overhead and tax"
          icon={<CircleDollarSign size={21} />}
          tone="purple"
        />
        <Metric
          label="Completed lessons"
          value={completedLessons.length}
          icon={<FileText size={21} />}
          tone="blue"
        />
      </div>
      <div className="report-grid">
        <Card>
          <CardHeader title="Tutor workload" description="All recorded time" />
          <div className="bar-list">
            {byTutor.map((row) => {
              const max = Math.max(...byTutor.map((item) => item.hours), 1);
              return (
                <div key={row.tutor}>
                  <div>
                    <strong>{row.tutor}</strong>
                    <span>
                      {row.hours.toFixed(1)} hrs · {money(row.pay)}
                    </span>
                  </div>
                  <Progress
                    value={row.hours}
                    max={max}
                    label={`${row.tutor} workload`}
                  />
                </div>
              );
            })}
          </div>
        </Card>
        <Card>
          <CardHeader
            title="Invoice health"
            description="Current balances by effective status"
          />
          <div className="donut-summary">
            {(["paid", "sent", "partial", "overdue", "draft"] as const).map(
              (status) => {
                const matching = data.invoices.filter(
                  (invoice) => effectiveInvoiceStatus(invoice) === status,
                );
                return (
                  <StatRow
                    key={status}
                    label={status[0].toUpperCase() + status.slice(1)}
                    value={`${matching.length} · ${money(matching.reduce((sum, invoice) => sum + invoiceBalance(invoice), 0))}`}
                  />
                );
              },
            )}
          </div>
        </Card>
        <Card>
          <CardHeader
            title="Subject mix"
            description="Scheduled and completed lessons"
          />
          <div className="bar-list">
            {Array.from(
              new Set(data.lessons.map((lesson) => lesson.subject)),
            ).map((subject) => {
              const count = data.lessons.filter(
                (lesson) => lesson.subject === subject,
              ).length;
              return (
                <div key={subject}>
                  <div>
                    <strong>{subject}</strong>
                    <span>{count} lessons</span>
                  </div>
                  <Progress
                    value={count}
                    max={Math.max(data.lessons.length, 1)}
                    label={`${subject} share`}
                  />
                </div>
              );
            })}
          </div>
        </Card>
        <Card>
          <CardHeader
            title="Data notes"
            description="Interpret this demo report carefully"
          />
          <ul className="note-list">
            <li>Revenue reflects payments recorded, not accrual accounting.</li>
            <li>
              Tutor cost uses timesheet entry rates and includes all statuses.
            </li>
            <li>
              Contribution excludes rent, tax, supplies, and other overhead.
            </li>
            <li>Exports contain fictional demo data only.</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
