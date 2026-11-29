import { useMemo, useState, type FormEvent } from "react";
import {
  BookOpenCheck,
  CalendarClock,
  CircleDollarSign,
  GraduationCap,
  MessageSquareText,
  Plus,
  ShieldCheck,
  UserRoundSearch,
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
import type {
  AdmissionCandidate,
  PipelineStage,
} from "../domain/studio/admissionsLearning";
import {
  moveCandidate,
  validateCandidate,
} from "../domain/studio/admissionsLearning";
import {
  StudioRepository,
  StudioRepositoryError,
  type RepositorySnapshot,
  type StudioCollection,
} from "../domain/studio/studioRepository";

type StudioArea =
  | "admissions"
  | "learning"
  | "workforce"
  | "schedule"
  | "delivery"
  | "finance"
  | "communication"
  | "safety";

interface AreaDefinition {
  id: StudioArea;
  title: string;
  description: string;
  icon: typeof GraduationCap;
  collections: StudioCollection[];
}

const areas: AreaDefinition[] = [
  {
    id: "admissions",
    title: "Admissions",
    description: "Enquiries, screening, offers, and enrollment",
    icon: UserRoundSearch,
    collections: ["admissions", "admissionEvents", "portalGrants"],
  },
  {
    id: "learning",
    title: "Learning support",
    description: "Plans, goals, accommodations, and interventions",
    icon: GraduationCap,
    collections: [
      "learningPlans",
      "learningGoals",
      "accommodations",
      "interventions",
    ],
  },
  {
    id: "workforce",
    title: "Tutor workforce",
    description: "Recruitment, skills, availability, and compliance",
    icon: UsersRound,
    collections: ["tutorApplications", "contracts", "workEntries"],
  },
  {
    id: "schedule",
    title: "Schedule & resources",
    description: "Rooms, exceptions, substitutes, and waitlists",
    icon: CalendarClock,
    collections: [
      "resources",
      "reservations",
      "scheduleExceptions",
      "sessions",
      "waitlist",
      "cohorts",
      "onlineSessions",
    ],
  },
  {
    id: "delivery",
    title: "Learning delivery",
    description: "Lesson plans, materials, homework, and feedback",
    icon: BookOpenCheck,
    collections: ["lessonPlans", "homework", "reports"],
  },
  {
    id: "finance",
    title: "Finance & payroll",
    description: "Credits, invoices, refunds, pay, and budgets",
    icon: CircleDollarSign,
    collections: [
      "packages",
      "creditFreezes",
      "invoices",
      "discounts",
      "expenses",
      "budgets",
    ],
  },
  {
    id: "communication",
    title: "Communications",
    description: "Portal messages, templates, and preferences",
    icon: MessageSquareText,
    collections: ["messages", "messageTemplates", "communicationPreferences"],
  },
  {
    id: "safety",
    title: "Safety & governance",
    description: "Cases, incidents, approvals, audit, and access",
    icon: ShieldCheck,
    collections: [
      "safeguardingConcerns",
      "incidents",
      "permissionGrants",
      "approvalRequests",
      "auditRecords",
    ],
  },
];

const stageTone: Record<
  PipelineStage,
  "neutral" | "info" | "warning" | "success" | "danger"
> = {
  enquiry: "neutral",
  screening: "info",
  assessment: "warning",
  offered: "info",
  enrolled: "success",
  waitlisted: "warning",
  declined: "danger",
  withdrawn: "neutral",
};

const nextStage: Partial<Record<PipelineStage, PipelineStage>> = {
  enquiry: "screening",
  screening: "assessment",
  assessment: "offered",
  offered: "enrolled",
  waitlisted: "assessment",
};

const createId = () =>
  `admission-${globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)}`;

function freshAdmission(): AdmissionCandidate {
  const timestamp = new Date().toISOString();
  return {
    id: createId(),
    studentName: "",
    guardianId: "",
    guardianName: "",
    email: "",
    yearLevel: "",
    subjects: [],
    source: "Direct",
    stage: "enquiry",
    ownerId: "demo-administrator",
    createdAt: timestamp,
    updatedAt: timestamp,
    contactPreference: "email",
    notes: [],
    tasks: [],
    documents: [],
    consents: [],
    supportSummary: "",
    riskFlags: [],
    tags: [],
  };
}

function loadRepository() {
  const repository = new StudioRepository(
    typeof localStorage === "undefined" ? null : localStorage,
  );
  try {
    repository.load();
  } catch {
    localStorage.removeItem(repository.key);
  }
  return repository;
}

export function StudioPage() {
  const [repository] = useState(loadRepository);
  const [snapshot, setSnapshot] = useState<RepositorySnapshot>(
    repository.getSnapshot(),
  );
  const [area, setArea] = useState<StudioArea>("admissions");
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState<AdmissionCandidate | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");
  const [failure, setFailure] = useState("");
  const selectedArea = areas.find((item) => item.id === area)!;
  const admissions = snapshot.data.admissions;
  const matchingAdmissions = useMemo(
    () =>
      admissions.filter((candidate) =>
        [
          candidate.studentName,
          candidate.guardianName,
          candidate.email,
          candidate.yearLevel,
          candidate.stage,
          ...candidate.subjects,
        ]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
      ),
    [admissions, query],
  );
  const persist = (next: RepositorySnapshot, message: string) => {
    setSnapshot(next);
    setNotice(message);
    setFailure("");
  };
  const handleFailure = (reason: unknown) => {
    setFailure(
      reason instanceof StudioRepositoryError
        ? reason.message
        : reason instanceof Error
          ? reason.message
          : "The action could not be completed.",
    );
    setNotice("");
  };
  const createAdmission = (event: FormEvent) => {
    event.preventDefault();
    if (!draft) return;
    const issues = validateCandidate(draft).filter(
      (issue) => issue.severity === "error",
    );
    if (issues.length) {
      setErrors(
        Object.fromEntries(issues.map((issue) => [issue.field, issue.message])),
      );
      return;
    }
    try {
      persist(
        repository.create("admissions", draft, "demo-administrator"),
        `Created admission for ${draft.studentName}.`,
      );
      setDraft(null);
      setErrors({});
    } catch (reason) {
      handleFailure(reason);
    }
  };
  const progress = (candidate: AdmissionCandidate) => {
    const target = nextStage[candidate.stage];
    if (!target) return;
    const result = moveCandidate(
      candidate,
      target,
      "demo-administrator",
      target === "assessment" ? "Initial screening complete." : "",
    );
    if (!result.accepted) {
      setFailure(
        result.issues
          .filter((issue) => issue.severity === "error")
          .map((issue) => issue.message)
          .join(" "),
      );
      return;
    }
    try {
      const next = repository.transaction(
        "demo-administrator",
        (data) => ({
          ...data,
          admissions: data.admissions.map((item) =>
            item.id === candidate.id ? result.value : item,
          ),
          admissionEvents: [...data.admissionEvents, ...result.events],
        }),
        [
          {
            collection: "admissions",
            entityId: candidate.id,
            kind: "update",
            before: candidate,
            after: result.value,
          },
          ...result.events.map((admissionEvent) => ({
            collection: "admissionEvents" as const,
            entityId: admissionEvent.id,
            kind: "create" as const,
            after: admissionEvent,
          })),
        ],
      );
      persist(next, `${candidate.studentName} moved to ${target}.`);
    } catch (reason) {
      handleFailure(reason);
    }
  };
  const resetWorkspace = () => {
    if (
      !window.confirm(
        "Remove all Studio workspace records stored in this browser?",
      )
    )
      return;
    try {
      persist(
        repository.reset("demo-administrator"),
        "Studio workspace cleared.",
      );
    } catch (reason) {
      handleFailure(reason);
    }
  };
  return (
    <div className="page studio-page">
      <PageHeader
        eyebrow="Integrated operations"
        title="Studio workspace"
        description="Operate admissions, learning support, staffing, scheduling, delivery, finance, communications, and governance with browser-local persistence."
        actions={
          <>
            <Button variant="secondary" onClick={resetWorkspace}>
              Reset workspace
            </Button>
            <Button onClick={() => setDraft(freshAdmission())}>
              <Plus size={17} />
              New admission
            </Button>
          </>
        }
      />
      {notice && (
        <div className="banner banner-success" role="status">
          {notice}
        </div>
      )}
      {failure && (
        <div className="banner banner-error" role="alert">
          {failure}
        </div>
      )}
      <div className="studio-area-grid">
        {areas.map((item) => {
          const Icon = item.icon;
          const count = item.collections.reduce(
            (sum, collection) => sum + snapshot.data[collection].length,
            0,
          );
          return (
            <button
              type="button"
              key={item.id}
              className={area === item.id ? "active" : ""}
              onClick={() => setArea(item.id)}
              aria-pressed={area === item.id}
            >
              <Icon size={20} />
              <span>
                <strong>{item.title}</strong>
                <small>{item.description}</small>
              </span>
              <Badge tone={count ? "purple" : "neutral"}>{count}</Badge>
            </button>
          );
        })}
      </div>
      <Card className="studio-workspace">
        <div className="card-header">
          <div>
            <h2>{selectedArea.title}</h2>
            <p>{selectedArea.description}</p>
          </div>
          {area === "admissions" && (
            <SearchField
              value={query}
              onChange={setQuery}
              placeholder="Search admissions…"
            />
          )}
        </div>
        {area === "admissions" ? (
          matchingAdmissions.length ? (
            <div className="studio-record-list">
              {matchingAdmissions.map((candidate) => (
                <article key={candidate.id}>
                  <div>
                    <strong>{candidate.studentName}</strong>
                    <span>
                      {candidate.yearLevel} · {candidate.subjects.join(", ")}
                    </span>
                    <small>
                      Guardian: {candidate.guardianName} · {candidate.email}
                    </small>
                  </div>
                  <Badge tone={stageTone[candidate.stage]}>
                    {candidate.stage}
                  </Badge>
                  {nextStage[candidate.stage] && (
                    <Button
                      size="small"
                      variant="secondary"
                      onClick={() => progress(candidate)}
                    >
                      Move to {nextStage[candidate.stage]}
                    </Button>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <EmptyState
              title={query ? "No matching admissions" : "No admissions yet"}
              description={
                query
                  ? "Try another student, guardian, subject, or stage."
                  : "Create an enquiry to begin the screening and enrollment pipeline."
              }
              action={
                !query && (
                  <Button onClick={() => setDraft(freshAdmission())}>
                    Create admission
                  </Button>
                )
              }
            />
          )
        ) : (
          <div className="studio-collection-grid">
            {selectedArea.collections.map((collection) => (
              <article key={collection}>
                <strong>
                  {collection
                    .replace(/([A-Z])/g, " $1")
                    .replace(/^./, (letter) => letter.toUpperCase())}
                </strong>
                <span>{snapshot.data[collection].length} records</span>
                <small>
                  Persisted locally with validated repository actions
                </small>
              </article>
            ))}
          </div>
        )}
      </Card>
      <Dialog
        open={Boolean(draft)}
        title="New admission enquiry"
        description="Capture the minimum details needed to begin screening."
        onClose={() => {
          setDraft(null);
          setErrors({});
        }}
      >
        {draft && (
          <form className="form-stack" onSubmit={createAdmission}>
            <div className="form-grid">
              <Field label="Student name" error={errors.studentName}>
                <input
                  autoFocus
                  value={draft.studentName}
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      studentName: event.target.value,
                    })
                  }
                />
              </Field>
              <Field label="Guardian name" error={errors.guardianName}>
                <input
                  value={draft.guardianName}
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      guardianName: event.target.value,
                      guardianId: draft.guardianId || createId(),
                    })
                  }
                />
              </Field>
              <Field label="Guardian email" error={errors.email}>
                <input
                  type="email"
                  value={draft.email}
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      email: event.target.value,
                    })
                  }
                />
              </Field>
              <Field label="Year level" error={errors.yearLevel}>
                <input
                  value={draft.yearLevel}
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      yearLevel: event.target.value,
                    })
                  }
                />
              </Field>
              <Field
                label="Subjects"
                hint="Comma-separated"
                error={errors.subjects}
              >
                <input
                  value={draft.subjects.join(", ")}
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      subjects: event.target.value
                        .split(",")
                        .map((item) => item.trim())
                        .filter(Boolean),
                    })
                  }
                />
              </Field>
              <Field label="Enquiry source">
                <select
                  value={draft.source}
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      source: event.target.value,
                    })
                  }
                >
                  <option>Direct</option>
                  <option>Referral</option>
                  <option>School</option>
                  <option>Website</option>
                  <option>Community event</option>
                </select>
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
              <Button type="submit">Create enquiry</Button>
            </div>
          </form>
        )}
      </Dialog>
    </div>
  );
}
