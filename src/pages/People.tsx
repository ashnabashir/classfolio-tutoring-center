import { useMemo, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { BookOpen, Mail, MapPin, Phone, Plus } from "lucide-react";
import { useApp } from "../app/AppContext";
import type { Student, Tutor } from "../domain/types";
import {
  fullName,
  initials,
  money,
  uniqueId,
  validateStudent,
  validateTutor,
} from "../domain/logic";
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardHeader,
  Dialog,
  EmptyState,
  Field,
  PageHeader,
  SearchField,
  StatRow,
} from "../components/ui";

const blankStudent = (): Student => ({
  id: uniqueId("student"),
  firstName: "",
  lastName: "",
  birthDate: "2013-01-01",
  yearLevel: "Year 7",
  school: "",
  guardianIds: [],
  subjects: [],
  learningGoals: [],
  accommodations: [],
  color: "#7157d9",
  status: "active",
  joinedAt: new Date().toISOString(),
});

export function StudentsPage() {
  const { data, dispatch, notify } = useApp();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | "active" | "inactive">("active");
  const [editing, setEditing] = useState<Student | null>(null);
  const [issues, setIssues] = useState<Record<string, string>>({});

  const students = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return data.students
      .filter((student) => status === "all" || student.status === status)
      .filter(
        (student) =>
          !needle ||
          [
            fullName(student),
            student.school,
            student.yearLevel,
            ...student.subjects,
          ]
            .join(" ")
            .toLowerCase()
            .includes(needle),
      )
      .sort((a, b) => a.lastName.localeCompare(b.lastName));
  }, [data.students, query, status]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    const found = validateStudent(editing);
    if (found.length) {
      setIssues(
        Object.fromEntries(found.map((issue) => [issue.field, issue.message])),
      );
      return;
    }
    dispatch({
      type: "upsert",
      collection: "students",
      value: editing,
      audit: {
        actor: "Demo administrator",
        action: "student.saved",
        entityType: "student",
        entityId: editing.id,
        summary: `Saved student ${fullName(editing)}`,
      },
    });
    notify(`${fullName(editing)} saved.`);
    setEditing(null);
    setIssues({});
  };

  return (
    <div className="page">
      <PageHeader
        eyebrow="People"
        title="Students & guardians"
        description="Learning profiles, family contacts, goals, and enrollment status."
        actions={
          <Button onClick={() => setEditing(blankStudent())}>
            <Plus size={17} /> Add student
          </Button>
        }
      />
      <div className="toolbar">
        <SearchField
          value={query}
          onChange={setQuery}
          placeholder="Search students, schools, subjects…"
        />
        <label className="select-control">
          <span className="sr-only">Status</span>
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value as typeof status)}
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="all">All students</option>
          </select>
        </label>
        <span className="result-count">
          {students.length} student{students.length === 1 ? "" : "s"}
        </span>
      </div>
      {students.length ? (
        <Card className="table-card">
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Year & school</th>
                  <th>Subjects</th>
                  <th>Guardian</th>
                  <th>Credits</th>
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => {
                  const guardian = data.guardians.find((item) =>
                    student.guardianIds.includes(item.id),
                  );
                  const packages = data.packages.filter(
                    (item) =>
                      item.studentId === student.id && item.status === "active",
                  );
                  const credits = packages.reduce(
                    (sum, item) =>
                      sum +
                      Math.max(
                        0,
                        item.purchasedCredits -
                          item.usedCredits -
                          item.reservedCredits,
                      ),
                    0,
                  );
                  return (
                    <tr key={student.id}>
                      <td>
                        <Link
                          className="person-cell"
                          to={`/students/${student.id}`}
                        >
                          <Avatar
                            initials={initials(student)}
                            color={student.color}
                          />
                          <span>
                            <strong>{fullName(student)}</strong>
                            <small>
                              {student.preferredName &&
                              student.preferredName !== student.firstName
                                ? `Goes by ${student.preferredName}`
                                : student.status}
                            </small>
                          </span>
                        </Link>
                      </td>
                      <td>
                        <strong>{student.yearLevel}</strong>
                        <small>{student.school || "School not set"}</small>
                      </td>
                      <td>
                        <div className="badge-row">
                          {student.subjects.length ? (
                            student.subjects.map((subject) => (
                              <Badge key={subject}>{subject}</Badge>
                            ))
                          ) : (
                            <span className="muted">None set</span>
                          )}
                        </div>
                      </td>
                      <td>
                        {guardian ? (
                          <>
                            <strong>{fullName(guardian)}</strong>
                            <small>{guardian.relationship}</small>
                          </>
                        ) : (
                          <span className="muted">Not linked</span>
                        )}
                      </td>
                      <td>
                        <Badge tone={credits <= 1 ? "warning" : "success"}>
                          {credits} available
                        </Badge>
                      </td>
                      <td>
                        <Button
                          variant="ghost"
                          size="small"
                          onClick={() => setEditing(student)}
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
        </Card>
      ) : (
        <EmptyState
          title="No students found"
          description="Try a different search or add a new student profile."
          action={
            <Button onClick={() => setEditing(blankStudent())}>
              Add student
            </Button>
          }
        />
      )}

      <Dialog
        open={Boolean(editing)}
        title={
          data.students.some((item) => item.id === editing?.id)
            ? "Edit student"
            : "Add student"
        }
        description="Fields marked required are validated before saving."
        onClose={() => setEditing(null)}
      >
        {editing && (
          <form onSubmit={submit} className="form-stack">
            <div className="form-grid">
              <Field label="First name" error={issues.firstName}>
                <input
                  autoFocus
                  value={editing.firstName}
                  onChange={(event) =>
                    setEditing({ ...editing, firstName: event.target.value })
                  }
                />
              </Field>
              <Field label="Last name" error={issues.lastName}>
                <input
                  value={editing.lastName}
                  onChange={(event) =>
                    setEditing({ ...editing, lastName: event.target.value })
                  }
                />
              </Field>
              <Field label="Preferred name">
                <input
                  value={editing.preferredName ?? ""}
                  onChange={(event) =>
                    setEditing({
                      ...editing,
                      preferredName: event.target.value,
                    })
                  }
                />
              </Field>
              <Field label="Birth date" error={issues.birthDate}>
                <input
                  type="date"
                  value={editing.birthDate.slice(0, 10)}
                  onChange={(event) =>
                    setEditing({ ...editing, birthDate: event.target.value })
                  }
                />
              </Field>
              <Field label="Year level" error={issues.yearLevel}>
                <select
                  value={editing.yearLevel}
                  onChange={(event) =>
                    setEditing({ ...editing, yearLevel: event.target.value })
                  }
                >
                  {Array.from({ length: 8 }, (_, index) => (
                    <option key={index}>Year {index + 5}</option>
                  ))}
                </select>
              </Field>
              <Field label="School">
                <input
                  value={editing.school}
                  onChange={(event) =>
                    setEditing({ ...editing, school: event.target.value })
                  }
                />
              </Field>
              <Field label="Guardian" error={issues.guardianIds}>
                <select
                  value={editing.guardianIds[0] ?? ""}
                  onChange={(event) =>
                    setEditing({
                      ...editing,
                      guardianIds: event.target.value
                        ? [event.target.value]
                        : [],
                    })
                  }
                >
                  <option value="">Choose guardian</option>
                  {data.guardians.map((guardian) => (
                    <option key={guardian.id} value={guardian.id}>
                      {fullName(guardian)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Status">
                <select
                  value={editing.status}
                  onChange={(event) =>
                    setEditing({
                      ...editing,
                      status: event.target.value as Student["status"],
                    })
                  }
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="archived">Archived</option>
                </select>
              </Field>
            </div>
            <Field label="Subjects" hint="Comma-separated">
              <input
                value={editing.subjects.join(", ")}
                onChange={(event) =>
                  setEditing({
                    ...editing,
                    subjects: event.target.value
                      .split(",")
                      .map((item) => item.trim())
                      .filter(Boolean),
                  })
                }
              />
            </Field>
            <Field label="Learning goals" hint="One goal per line">
              <textarea
                rows={3}
                value={editing.learningGoals.join("\n")}
                onChange={(event) =>
                  setEditing({
                    ...editing,
                    learningGoals: event.target.value
                      .split("\n")
                      .filter(Boolean),
                  })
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
              <Button type="submit">Save student</Button>
            </div>
          </form>
        )}
      </Dialog>
    </div>
  );
}

export function StudentDetailPage() {
  const { id } = useParams();
  const { data } = useApp();
  const student = data.students.find((item) => item.id === id);
  if (!student)
    return (
      <div className="page">
        <EmptyState
          title="Student not found"
          description="This profile may have been removed."
          action={
            <Link
              className="button button-secondary button-normal"
              to="/students"
            >
              Back to students
            </Link>
          }
        />
      </div>
    );
  const guardians = data.guardians.filter((guardian) =>
    student.guardianIds.includes(guardian.id),
  );
  const lessons = data.lessons
    .filter((lesson) => lesson.studentIds.includes(student.id))
    .sort((a, b) => b.start.localeCompare(a.start));
  const assessments = data.assessments.filter(
    (item) => item.studentId === student.id,
  );
  const packages = data.packages.filter(
    (item) => item.studentId === student.id,
  );
  return (
    <div className="page">
      <PageHeader
        eyebrow="Student profile"
        title={fullName(student)}
        description={`${student.yearLevel} · ${student.school}`}
        actions={
          <Link
            className="button button-secondary button-normal"
            to="/students"
          >
            Back to students
          </Link>
        }
      />
      <div className="profile-hero card">
        <Avatar
          initials={initials(student)}
          color={student.color}
          size="large"
        />
        <div>
          <h2>{student.preferredName || student.firstName}</h2>
          <p>
            Joined {new Date(student.joinedAt).toLocaleDateString()} ·{" "}
            <Badge tone={student.status === "active" ? "success" : "neutral"}>
              {student.status}
            </Badge>
          </p>
        </div>
        <div className="profile-chips">
          {student.subjects.map((subject) => (
            <Badge key={subject} tone="purple">
              {subject}
            </Badge>
          ))}
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-main">
          <Card>
            <CardHeader
              title="Learning plan"
              description="Goals and classroom support"
            />
            <div className="content-block">
              <h3>Current goals</h3>
              {student.learningGoals.length ? (
                <ul className="check-list">
                  {student.learningGoals.map((goal) => (
                    <li key={goal}>{goal}</li>
                  ))}
                </ul>
              ) : (
                <p className="muted">No goals recorded.</p>
              )}
              <h3>Accommodations</h3>
              {student.accommodations.length ? (
                <div className="badge-row">
                  {student.accommodations.map((item) => (
                    <Badge key={item} tone="info">
                      {item}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="muted">No accommodations recorded.</p>
              )}
            </div>
          </Card>
          <Card>
            <CardHeader
              title="Recent lessons"
              description={`${lessons.length} lesson records`}
            />
            {lessons.length ? (
              <div className="simple-list">
                {lessons.slice(0, 5).map((lesson) => {
                  const tutor = data.tutors.find(
                    (item) => item.id === lesson.tutorId,
                  );
                  return (
                    <div key={lesson.id}>
                      <span className="list-icon">
                        <BookOpen size={17} />
                      </span>
                      <div>
                        <strong>{lesson.title}</strong>
                        <small>
                          {new Date(lesson.start).toLocaleString()} ·{" "}
                          {tutor ? fullName(tutor) : "Tutor unavailable"}
                        </small>
                      </div>
                      <Badge
                        tone={
                          lesson.status === "completed" ? "success" : "info"
                        }
                      >
                        {lesson.status}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            ) : (
              <EmptyState
                title="No lessons yet"
                description="Scheduled lessons will appear here."
              />
            )}
          </Card>
          <Card>
            <CardHeader
              title="Assessment snapshot"
              description="Recent marked work"
            />
            {assessments.length ? (
              <div className="simple-list">
                {assessments.map((assessment) => (
                  <div key={assessment.id}>
                    <div>
                      <strong>{assessment.title}</strong>
                      <small>
                        {assessment.subject} ·{" "}
                        {new Date(assessment.date).toLocaleDateString()}
                      </small>
                    </div>
                    <strong>
                      {Math.round(
                        (assessment.score / assessment.maxScore) * 100,
                      )}
                      %
                    </strong>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                title="No assessments"
                description="Scores will appear when assessments are added."
              />
            )}
          </Card>
        </div>
        <div className="detail-side">
          <Card>
            <CardHeader title="Guardian contacts" />
            {guardians.map((guardian) => (
              <div className="contact-card" key={guardian.id}>
                <strong>{fullName(guardian)}</strong>
                <span>{guardian.relationship}</span>
                <a href={`mailto:${guardian.email}`}>
                  <Mail size={15} />
                  {guardian.email}
                </a>
                <a href={`tel:${guardian.phone}`}>
                  <Phone size={15} />
                  {guardian.phone}
                </a>
                <span>
                  <MapPin size={15} />
                  {guardian.address.city}, {guardian.address.region}
                </span>
              </div>
            ))}
          </Card>
          <Card>
            <CardHeader title="Package summary" />
            {packages.length ? (
              packages.map((item) => (
                <div className="package-mini" key={item.id}>
                  <strong>{item.name}</strong>
                  <StatRow label="Purchased" value={item.purchasedCredits} />
                  <StatRow label="Used" value={item.usedCredits} />
                  <StatRow label="Reserved" value={item.reservedCredits} />
                  <StatRow
                    label="Available"
                    value={Math.max(
                      0,
                      item.purchasedCredits -
                        item.usedCredits -
                        item.reservedCredits,
                    )}
                  />
                </div>
              ))
            ) : (
              <p className="muted">No package linked.</p>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

const blankTutor = (): Tutor => ({
  id: uniqueId("tutor"),
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  subjects: [],
  yearLevels: [],
  hourlyRateCents: 7000,
  payRateCents: 4000,
  employmentType: "contractor",
  color: "#2f9f8f",
  status: "active",
  availability: [],
});

export function TutorsPage() {
  const { data, dispatch, notify } = useApp();
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Tutor | null>(null);
  const [issues, setIssues] = useState<Record<string, string>>({});
  const tutors = data.tutors.filter(
    (tutor) =>
      !query ||
      [fullName(tutor), ...tutor.subjects]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    const found = validateTutor(editing);
    if (found.length)
      return setIssues(
        Object.fromEntries(found.map((item) => [item.field, item.message])),
      );
    dispatch({
      type: "upsert",
      collection: "tutors",
      value: editing,
      audit: {
        actor: "Demo administrator",
        action: "tutor.saved",
        entityType: "tutor",
        entityId: editing.id,
        summary: `Saved tutor ${fullName(editing)}`,
      },
    });
    notify(`${fullName(editing)} saved.`);
    setEditing(null);
  };

  return (
    <div className="page">
      <PageHeader
        eyebrow="People"
        title="Tutors"
        description="Teaching expertise, availability, rates, and workload."
        actions={
          <Button onClick={() => setEditing(blankTutor())}>
            <Plus size={17} /> Add tutor
          </Button>
        }
      />
      <div className="toolbar">
        <SearchField
          value={query}
          onChange={setQuery}
          placeholder="Search tutors or subjects…"
        />
        <span className="result-count">{tutors.length} tutors</span>
      </div>
      <div className="tutor-grid">
        {tutors.map((tutor) => {
          const upcoming = data.lessons.filter(
            (lesson) =>
              lesson.tutorId === tutor.id &&
              lesson.status === "scheduled" &&
              new Date(lesson.start) >= new Date(),
          ).length;
          return (
            <Card className="tutor-card" key={tutor.id}>
              <div className="tutor-card-top">
                <Avatar
                  initials={initials(tutor)}
                  color={tutor.color}
                  size="large"
                />
                <Badge tone={tutor.status === "active" ? "success" : "neutral"}>
                  {tutor.status}
                </Badge>
              </div>
              <h2>{fullName(tutor)}</h2>
              <p>{tutor.employmentType}</p>
              <div className="badge-row">
                {tutor.subjects.map((subject) => (
                  <Badge key={subject} tone="purple">
                    {subject}
                  </Badge>
                ))}
              </div>
              <div className="tutor-stats">
                <div>
                  <strong>{upcoming}</strong>
                  <span>Upcoming</span>
                </div>
                <div>
                  <strong>{money(tutor.payRateCents)}</strong>
                  <span>Pay / hour</span>
                </div>
                <div>
                  <strong>{tutor.availability.length}</strong>
                  <span>Available days</span>
                </div>
              </div>
              <div className="card-footer">
                <a href={`mailto:${tutor.email}`}>
                  <Mail size={15} /> {tutor.email}
                </a>
                <Button
                  variant="ghost"
                  size="small"
                  onClick={() => setEditing(tutor)}
                >
                  Edit
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
      {!tutors.length && (
        <EmptyState
          title="No tutors found"
          description="Try a different search."
        />
      )}
      <Dialog
        open={Boolean(editing)}
        title={
          data.tutors.some((item) => item.id === editing?.id)
            ? "Edit tutor"
            : "Add tutor"
        }
        description="Rates are stored in the workspace currency."
        onClose={() => setEditing(null)}
      >
        {editing && (
          <form onSubmit={submit} className="form-stack">
            <div className="form-grid">
              <Field label="First name" error={issues.firstName}>
                <input
                  autoFocus
                  value={editing.firstName}
                  onChange={(event) =>
                    setEditing({ ...editing, firstName: event.target.value })
                  }
                />
              </Field>
              <Field label="Last name" error={issues.lastName}>
                <input
                  value={editing.lastName}
                  onChange={(event) =>
                    setEditing({ ...editing, lastName: event.target.value })
                  }
                />
              </Field>
              <Field label="Email" error={issues.email}>
                <input
                  type="email"
                  value={editing.email}
                  onChange={(event) =>
                    setEditing({ ...editing, email: event.target.value })
                  }
                />
              </Field>
              <Field label="Phone">
                <input
                  value={editing.phone}
                  onChange={(event) =>
                    setEditing({ ...editing, phone: event.target.value })
                  }
                />
              </Field>
              <Field label="Client rate / hour" error={issues.hourlyRateCents}>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={editing.hourlyRateCents / 100}
                  onChange={(event) =>
                    setEditing({
                      ...editing,
                      hourlyRateCents: Math.round(
                        Number(event.target.value) * 100,
                      ),
                    })
                  }
                />
              </Field>
              <Field label="Pay rate / hour" error={issues.payRateCents}>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={editing.payRateCents / 100}
                  onChange={(event) =>
                    setEditing({
                      ...editing,
                      payRateCents: Math.round(
                        Number(event.target.value) * 100,
                      ),
                    })
                  }
                />
              </Field>
              <Field label="Employment">
                <select
                  value={editing.employmentType}
                  onChange={(event) =>
                    setEditing({
                      ...editing,
                      employmentType: event.target
                        .value as Tutor["employmentType"],
                    })
                  }
                >
                  <option value="employee">Employee</option>
                  <option value="contractor">Contractor</option>
                </select>
              </Field>
              <Field label="Status">
                <select
                  value={editing.status}
                  onChange={(event) =>
                    setEditing({
                      ...editing,
                      status: event.target.value as Tutor["status"],
                    })
                  }
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </Field>
            </div>
            <Field
              label="Subjects"
              hint="Comma-separated"
              error={issues.subjects}
            >
              <input
                value={editing.subjects.join(", ")}
                onChange={(event) =>
                  setEditing({
                    ...editing,
                    subjects: event.target.value
                      .split(",")
                      .map((item) => item.trim())
                      .filter(Boolean),
                  })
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
              <Button type="submit">Save tutor</Button>
            </div>
          </form>
        )}
      </Dialog>
    </div>
  );
}
