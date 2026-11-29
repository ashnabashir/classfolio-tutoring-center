import { useMemo, useState, type FormEvent } from "react";
import {
  AlertTriangle,
  BarChart3,
  CalendarRange,
  CircleDollarSign,
  GraduationCap,
  MessageSquareText,
  Plus,
  ShieldCheck,
  UserRoundCheck,
  UserRoundSearch,
  WalletCards,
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
  CommandCenterRepository,
  CommandRepositoryError,
} from "../domain/commandCenter/repository";
import {
  admissionVelocity,
  buildManagementSnapshot,
  payrollExposure,
} from "../domain/commandCenter/services";
import { buildAcademicPortfolio } from "../domain/commandCenter/academicRisk";
import { buildCommercialControlDashboard } from "../domain/commandCenter/commercialControl";
import type {
  AdmissionOpportunity,
  CommandCenterData,
} from "../domain/commandCenter/types";
import { validateAdmission } from "../domain/commandCenter/validation";

type Area =
  | "overview"
  | "admissions"
  | "learning"
  | "families"
  | "schedule"
  | "coverage"
  | "commercial"
  | "safeguarding"
  | "payroll";

const areas: {
  id: Area;
  title: string;
  description: string;
  icon: typeof BarChart3;
  count: (data: CommandCenterData) => number;
}[] = [
  {
    id: "overview",
    title: "Management overview",
    description: "Performance, risk, and action queue",
    icon: BarChart3,
    count: (data) => data.admissions.length + data.interventions.length,
  },
  {
    id: "admissions",
    title: "Admissions CRM",
    description: "Enquiry through enrolment",
    icon: UserRoundSearch,
    count: (data) => data.admissions.length,
  },
  {
    id: "learning",
    title: "Assessment & plans",
    description: "Evidence, objectives, interventions",
    icon: GraduationCap,
    count: (data) =>
      data.assessments.length +
      data.learningPlans.length +
      data.interventions.length,
  },
  {
    id: "families",
    title: "Parent communications",
    description: "Portal threads and response times",
    icon: MessageSquareText,
    count: (data) => data.portalThreads.length,
  },
  {
    id: "schedule",
    title: "Rooms & resources",
    description: "Bookings, capacity, and conflicts",
    icon: CalendarRange,
    count: (data) => data.resourceBookings.length,
  },
  {
    id: "coverage",
    title: "Substitute coverage",
    description: "Absence response and matching",
    icon: UserRoundCheck,
    count: (data) => data.coverageRequests.length,
  },
  {
    id: "commercial",
    title: "Packages & renewals",
    description: "Credits and discount approvals",
    icon: WalletCards,
    count: (data) => data.renewals.length + data.discountApprovals.length,
  },
  {
    id: "safeguarding",
    title: "Safeguarding",
    description: "Restricted case management",
    icon: ShieldCheck,
    count: (data) => data.safeguardingCases.length,
  },
  {
    id: "payroll",
    title: "Payroll exceptions",
    description: "Variance investigation",
    icon: CircleDollarSign,
    count: (data) => data.payrollExceptions.length,
  },
];

const createAdmission = (): AdmissionOpportunity => {
  const at = new Date().toISOString();
  return {
    id: `admission-${crypto.randomUUID()}`,
    studentName: "",
    guardianName: "",
    yearLevel: "",
    subjects: [],
    goals: [],
    supportNeeds: [],
    channels: [],
    source: "Direct",
    stage: "enquiry",
    ownerId: "local-manager",
    probability: 10,
    expectedMonthlyValueCents: 0,
    currency: "GBP",
    requirements: [],
    contacts: [],
    tasks: [],
    timeline: [],
    attachments: [],
    tags: [],
    audit: {
      createdAt: at,
      createdBy: "local-manager",
      updatedAt: at,
      updatedBy: "local-manager",
      revision: 1,
    },
  };
};

function createRepository() {
  const repository = new CommandCenterRepository(
    typeof localStorage === "undefined" ? null : localStorage,
  );
  try {
    repository.load();
  } catch {
    localStorage.removeItem(repository.storageKey);
  }
  return repository;
}

function formatMetric(value: number, unit: string) {
  if (unit === "percent") return `${value.toFixed(1)}%`;
  if (unit === "currency")
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: "GBP",
      maximumFractionDigits: 0,
    }).format(value / 100);
  return value.toLocaleString();
}

function Overview({ data }: { data: CommandCenterData }) {
  const [now] = useState(() => new Date());
  const snapshot = useMemo(() => {
    return buildManagementSnapshot(
      data,
      new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10),
      new Date(now.getFullYear(), now.getMonth() + 6, 0)
        .toISOString()
        .slice(0, 10),
      now,
    );
  }, [data, now]);
  return (
    <>
      <div className="command-section-heading">
        <div>
          <h2>Management overview</h2>
          <p>Cross-centre operational performance and risk</p>
        </div>
        <Badge tone={snapshot.alerts.length ? "warning" : "success"}>
          {snapshot.alerts.length} alerts
        </Badge>
      </div>
      <div className="command-stats">
        {snapshot.metrics.map((metric) => (
          <Card className="command-stat" key={metric.key}>
            <span>{metric.label}</span>
            <strong>{formatMetric(metric.value, metric.unit)}</strong>
            <small>
              Target {formatMetric(metric.targetValue ?? 0, metric.unit)}
            </small>
          </Card>
        ))}
      </div>
      <Card>
        <div className="command-card-heading">
          <div>
            <h3>Priority action queue</h3>
            <p>Safety, staffing, commercial, and service-level exceptions</p>
          </div>
          <AlertTriangle size={20} />
        </div>
        {snapshot.alerts.length ? (
          <div className="command-list">
            {snapshot.alerts.map((alert) => (
              <article className="command-row" key={alert.id}>
                <div className={`command-alert-icon ${alert.severity}`}>
                  <AlertTriangle size={18} />
                </div>
                <div className="command-row-main">
                  <div className="command-row-title">
                    <strong>{alert.title}</strong>
                    <Badge
                      tone={
                        alert.severity === "critical" ? "danger" : "warning"
                      }
                    >
                      {alert.severity}
                    </Badge>
                  </div>
                  <p>{alert.detail}</p>
                  <small>{alert.category}</small>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No management alerts"
            description="Overdue and high-risk work appears here."
          />
        )}
      </Card>
    </>
  );
}

function Admissions({
  data,
  onAdd,
}: {
  data: CommandCenterData;
  onAdd: () => void;
}) {
  const [query, setQuery] = useState("");
  const filtered = data.admissions.filter((value) =>
    [value.studentName, value.guardianName, value.stage, ...value.subjects]
      .join(" ")
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  return (
    <>
      <div className="command-section-heading">
        <div>
          <h2>Admissions CRM</h2>
          <p>Own each step from first enquiry through enrolment</p>
        </div>
        <Button onClick={onAdd}>
          <Plus size={16} /> Add admission
        </Button>
      </div>
      <SearchField
        label="Search admissions"
        value={query}
        onChange={setQuery}
        placeholder="Student, guardian, subject, or stage"
      />
      {filtered.length ? (
        <div className="command-list">
          {filtered.map((value) => {
            const velocity = admissionVelocity(value);
            return (
              <article className="command-row" key={value.id}>
                <div className="command-avatar">
                  {value.studentName.slice(0, 1)}
                </div>
                <div className="command-row-main">
                  <div className="command-row-title">
                    <strong>{value.studentName}</strong>
                    <Badge tone={velocity.stale ? "warning" : "info"}>
                      {value.stage}
                    </Badge>
                  </div>
                  <p>
                    {value.subjects.join(", ")} · guardian {value.guardianName}
                  </p>
                  <small>
                    {value.probability}% probability · {velocity.ageDays} days
                  </small>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState
          title="No admissions found"
          description="Add an enquiry to begin a managed admissions journey."
          action={<Button onClick={onAdd}>Add admission</Button>}
        />
      )}
    </>
  );
}

function AreaPanel({ area, data }: { area: Area; data: CommandCenterData }) {
  const definition = areas.find((value) => value.id === area)!;
  const payroll = payrollExposure(data.payrollExceptions);
  const academic = buildAcademicPortfolio(data);
  const commercial = buildCommercialControlDashboard(data);
  const descriptions: Record<
    Exclude<Area, "overview" | "admissions">,
    string[]
  > = {
    learning: [
      `${data.assessments.length} assessments`,
      `${academic.highRisk + academic.criticalRisk} students at high risk`,
      `${academic.overdueReviews} overdue academic reviews`,
    ],
    families: [
      `${data.portalThreads.length} portal threads`,
      `${data.communicationPreferences.length} communication preferences`,
      "Consent-aware delivery and response tracking",
    ],
    schedule: [
      `${data.resources.length} rooms and resources`,
      `${data.resourceBookings.length} bookings`,
      "Capacity, feature, closure, and overlap checks",
    ],
    coverage: [
      `${data.coverageRequests.length} coverage requests`,
      `${data.tutors.length} tutor profiles`,
      "Skill, availability, workload, and clearance matching",
    ],
    commercial: [
      `${commercial.lowBalancePackages} low-balance packages`,
      `${commercial.urgentRenewals} urgent renewals`,
      `${commercial.highRiskDiscounts} high-risk discount approvals`,
    ],
    safeguarding: [
      `${data.safeguardingCases.length} restricted cases`,
      "Designated-lead triage and action chronology",
      "Purpose-bound access audit and retention controls",
    ],
    payroll: [
      `${payroll.exceptionCount} unresolved exceptions`,
      `${payroll.blockingCount} payroll blockers`,
      `${(payroll.grossVarianceCents / 100).toFixed(2)} gross exposure`,
    ],
  };
  return (
    <>
      <div className="command-section-heading">
        <div>
          <h2>{definition.title}</h2>
          <p>{definition.description}</p>
        </div>
        {area === "safeguarding" ? (
          <Badge tone="danger">Restricted</Badge>
        ) : (
          <Badge tone="info">{definition.count(data)} records</Badge>
        )}
      </div>
      {area === "safeguarding" ? (
        <div className="command-safety-notice">
          <ShieldCheck size={22} />
          <div>
            <strong>Need-to-know access only</strong>
            <p>
              Case records belong in the restricted chronology, never general
              notes or parent messages.
            </p>
          </div>
        </div>
      ) : null}
      <div className="command-three-column">
        {descriptions[area as Exclude<Area, "overview" | "admissions">].map(
          (description, index) => (
            <Card key={description}>
              <strong className="command-big-number">{index + 1}</strong>
              <span>{description}</span>
              <small>Validated and locally persisted</small>
            </Card>
          ),
        )}
      </div>
      <EmptyState
        title={`${definition.title} workspace ready`}
        description="Import a command-center backup or create connected records through the typed workflow."
      />
    </>
  );
}

export function CommandCenterPage() {
  const [repository] = useState(createRepository);
  const [state, setState] = useState(repository.snapshot());
  const [area, setArea] = useState<Area>("overview");
  const [draft, setDraft] = useState<AdmissionOpportunity | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");

  const save = (event: FormEvent) => {
    event.preventDefault();
    if (!draft) return;
    const issues = validateAdmission(draft);
    if (issues.length) {
      setErrors(
        Object.fromEntries(
          issues.map((value) => [
            value.path.split(".").at(-1) ?? value.path,
            value.message,
          ]),
        ),
      );
      return;
    }
    try {
      setState(repository.create("admissions", draft));
      setDraft(null);
      setErrors({});
      setMessage("Admission saved locally.");
    } catch (reason) {
      setMessage(
        reason instanceof CommandRepositoryError
          ? reason.message
          : "Admission could not be saved.",
      );
    }
  };

  return (
    <div className="page command-page">
      <PageHeader
        eyebrow="Integrated operations"
        title="Command center"
        description="Admissions, learning, families, capacity, staffing, commercial controls, safeguarding, and payroll in one local workspace."
      />
      {message ? (
        <div className="command-notice success" role="status">
          {message}
          <button type="button" onClick={() => setMessage("")}>
            Dismiss
          </button>
        </div>
      ) : null}
      <div className="command-layout">
        <aside className="command-workspaces" aria-label="Command workspaces">
          <div className="command-workspace-intro">
            <strong>Operational areas</strong>
            <small>Revision {state.revision} · browser-local persistence</small>
          </div>
          {areas.map((value) => {
            const Icon = value.icon;
            return (
              <button
                type="button"
                key={value.id}
                className={area === value.id ? "active" : ""}
                onClick={() => setArea(value.id)}
              >
                <Icon size={18} />
                <span>
                  <strong>{value.title}</strong>
                  <small>{value.description}</small>
                </span>
                <em>{value.count(state.data)}</em>
              </button>
            );
          })}
        </aside>
        <main className="command-content">
          {area === "overview" ? <Overview data={state.data} /> : null}
          {area === "admissions" ? (
            <Admissions
              data={state.data}
              onAdd={() => setDraft(createAdmission())}
            />
          ) : null}
          {!["overview", "admissions"].includes(area) ? (
            <AreaPanel area={area} data={state.data} />
          ) : null}
        </main>
      </div>
      {draft ? (
        <Dialog
          open
          title="Add admission opportunity"
          onClose={() => setDraft(null)}
        >
          <form className="command-form" onSubmit={save}>
            <div className="command-form-grid">
              <Field label="Student name" error={errors.studentName}>
                <input
                  autoFocus
                  value={draft.studentName}
                  onChange={(event) =>
                    setDraft({ ...draft, studentName: event.target.value })
                  }
                />
              </Field>
              <Field label="Guardian name" error={errors.guardianName}>
                <input
                  value={draft.guardianName}
                  onChange={(event) =>
                    setDraft({ ...draft, guardianName: event.target.value })
                  }
                />
              </Field>
              <Field label="Year level" error={errors.yearLevel}>
                <input
                  value={draft.yearLevel}
                  onChange={(event) =>
                    setDraft({ ...draft, yearLevel: event.target.value })
                  }
                />
              </Field>
              <Field label="Subjects" error={errors.subjects}>
                <input
                  value={draft.subjects.join(", ")}
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      subjects: event.target.value
                        .split(",")
                        .map((value) => value.trim())
                        .filter(Boolean),
                    })
                  }
                />
              </Field>
            </div>
            <div className="dialog-actions">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setDraft(null)}
              >
                Cancel
              </Button>
              <Button type="submit">Save admission</Button>
            </div>
          </form>
        </Dialog>
      ) : null}
    </div>
  );
}
