import { useMemo, useState, type FormEvent } from "react";
import {
  AlertTriangle,
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Plus,
} from "lucide-react";
import { useApp } from "../app/AppContext";
import type { Assessment, AttendanceStatus, Lesson } from "../domain/types";
import {
  assessmentPercent,
  dateInputValue,
  detectConflicts,
  fullName,
  longDate,
  shortDate,
  time,
  uniqueId,
  validateLesson,
  weightedAverage,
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
  Progress,
  SearchField,
} from "../components/ui";

const startOfWeek = (date: Date) => {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  result.setDate(result.getDate() - ((result.getDay() + 6) % 7));
  return result;
};

const addDays = (date: Date, count: number) => {
  const result = new Date(date);
  result.setDate(result.getDate() + count);
  return result;
};

const learningPageOpenedAt = new Date();

const toLocalInput = (value: string) => {
  const date = new Date(value);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
};

const blankLesson = (): Lesson => {
  const start = new Date();
  start.setDate(start.getDate() + 1);
  start.setHours(16, 0, 0, 0);
  const end = new Date(start);
  end.setMinutes(end.getMinutes() + 50);
  return {
    id: uniqueId("lesson"),
    title: "Tutoring session",
    studentIds: [],
    tutorId: "",
    subject: "Mathematics",
    roomId: "",
    delivery: "in-person",
    start: start.toISOString(),
    end: end.toISOString(),
    status: "scheduled",
  };
};

export function TimetablePage() {
  const { data, dispatch, notify } = useApp();
  const [week, setWeek] = useState(startOfWeek(learningPageOpenedAt));
  const [editing, setEditing] = useState<Lesson | null>(null);
  const [issues, setIssues] = useState<Record<string, string>>({});
  const days = Array.from({ length: 7 }, (_, index) => addDays(week, index));
  const weekEnd = addDays(week, 7);
  const lessons = data.lessons
    .filter(
      (lesson) =>
        new Date(lesson.start) >= week &&
        new Date(lesson.start) < weekEnd &&
        lesson.status !== "cancelled",
    )
    .sort((a, b) => a.start.localeCompare(b.start));
  const conflicts = editing ? detectConflicts(editing, data) : [];

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    const validation = validateLesson(editing);
    if (validation.length) {
      setIssues(
        Object.fromEntries(
          validation.map((item) => [item.field, item.message]),
        ),
      );
      return;
    }
    if (conflicts.some((conflict) => conflict.severity === "error")) return;
    dispatch({
      type: "upsert",
      collection: "lessons",
      value: editing,
      audit: {
        actor: "Demo administrator",
        action: "lesson.saved",
        entityType: "lesson",
        entityId: editing.id,
        summary: `Scheduled ${editing.title} for ${longDate(editing.start)}`,
      },
    });
    notify("Lesson saved to the timetable.");
    setEditing(null);
  };

  return (
    <div className="page">
      <PageHeader
        eyebrow="Scheduling"
        title="Timetable"
        description="Plan lessons and catch tutor, student, room, and capacity conflicts before saving."
        actions={
          <Button onClick={() => setEditing(blankLesson())}>
            <CalendarPlus size={17} /> Schedule lesson
          </Button>
        }
      />
      <Card className="calendar-card">
        <div className="calendar-toolbar">
          <div className="week-controls">
            <Button
              variant="ghost"
              size="small"
              aria-label="Previous week"
              onClick={() => setWeek(addDays(week, -7))}
            >
              <ChevronLeft size={18} />
            </Button>
            <Button
              variant="secondary"
              size="small"
              onClick={() => setWeek(startOfWeek(new Date()))}
            >
              Today
            </Button>
            <Button
              variant="ghost"
              size="small"
              aria-label="Next week"
              onClick={() => setWeek(addDays(week, 7))}
            >
              <ChevronRight size={18} />
            </Button>
          </div>
          <strong>
            {shortDate(week)} – {shortDate(addDays(week, 6))}
          </strong>
          <div className="calendar-legend">
            {data.tutors.map((tutor) => (
              <span key={tutor.id}>
                <i style={{ background: tutor.color }} />
                {tutor.firstName}
              </span>
            ))}
          </div>
        </div>
        <div className="week-grid">
          {days.map((day) => {
            const dayLessons = lessons.filter(
              (lesson) => dateInputValue(lesson.start) === dateInputValue(day),
            );
            const isToday =
              dateInputValue(day) === dateInputValue(learningPageOpenedAt);
            return (
              <section
                className={`week-day ${isToday ? "today" : ""}`}
                key={day.toISOString()}
              >
                <header>
                  <span>
                    {new Intl.DateTimeFormat(undefined, {
                      weekday: "short",
                    }).format(day)}
                  </span>
                  <strong>{day.getDate()}</strong>
                </header>
                <div className="day-lessons">
                  {dayLessons.map((lesson) => {
                    const tutor = data.tutors.find(
                      (item) => item.id === lesson.tutorId,
                    );
                    const students = lesson.studentIds
                      .map((id) => data.students.find((item) => item.id === id))
                      .filter(Boolean);
                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        className="lesson-card"
                        style={
                          {
                            "--lesson-color": tutor?.color ?? "#7157d9",
                          } as React.CSSProperties
                        }
                        onClick={() => setEditing(lesson)}
                      >
                        <time>{time(lesson.start)}</time>
                        <strong>{lesson.subject}</strong>
                        <span>
                          {students
                            .map((student) => student?.firstName)
                            .join(", ")}
                        </span>
                        <small>
                          {tutor?.firstName ?? "No tutor"} ·{" "}
                          {data.rooms.find((room) => room.id === lesson.roomId)
                            ?.name ?? "Online"}
                        </small>
                      </button>
                    );
                  })}
                  {!dayLessons.length && (
                    <span className="no-lessons">No lessons</span>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </Card>

      <Dialog
        open={Boolean(editing)}
        title={
          data.lessons.some((item) => item.id === editing?.id)
            ? "Edit lesson"
            : "Schedule lesson"
        }
        description="Conflicts update as details change."
        onClose={() => setEditing(null)}
      >
        {editing && (
          <form onSubmit={submit} className="form-stack">
            <div className="form-grid">
              <Field label="Lesson title" error={issues.title}>
                <input
                  autoFocus
                  value={editing.title}
                  onChange={(event) =>
                    setEditing({ ...editing, title: event.target.value })
                  }
                />
              </Field>
              <Field label="Subject" error={issues.subject}>
                <select
                  value={editing.subject}
                  onChange={(event) =>
                    setEditing({ ...editing, subject: event.target.value })
                  }
                >
                  {[
                    "Mathematics",
                    "English",
                    "Science",
                    "History",
                    "Physics",
                  ].map((subject) => (
                    <option key={subject}>{subject}</option>
                  ))}
                </select>
              </Field>
              <Field label="Tutor" error={issues.tutorId}>
                <select
                  value={editing.tutorId}
                  onChange={(event) =>
                    setEditing({ ...editing, tutorId: event.target.value })
                  }
                >
                  <option value="">Choose tutor</option>
                  {data.tutors
                    .filter((tutor) => tutor.status === "active")
                    .map((tutor) => (
                      <option key={tutor.id} value={tutor.id}>
                        {fullName(tutor)}
                      </option>
                    ))}
                </select>
              </Field>
              <Field label="Room">
                <select
                  disabled={editing.delivery === "online"}
                  value={editing.roomId ?? ""}
                  onChange={(event) =>
                    setEditing({ ...editing, roomId: event.target.value })
                  }
                >
                  <option value="">Choose room</option>
                  {data.rooms
                    .filter((room) => room.active)
                    .map((room) => (
                      <option key={room.id} value={room.id}>
                        {room.name} ({room.capacity})
                      </option>
                    ))}
                </select>
              </Field>
              <Field label="Starts" error={issues.start}>
                <input
                  type="datetime-local"
                  value={toLocalInput(editing.start)}
                  onChange={(event) =>
                    setEditing({
                      ...editing,
                      start: new Date(event.target.value).toISOString(),
                    })
                  }
                />
              </Field>
              <Field label="Ends" error={issues.end}>
                <input
                  type="datetime-local"
                  value={toLocalInput(editing.end)}
                  onChange={(event) =>
                    setEditing({
                      ...editing,
                      end: new Date(event.target.value).toISOString(),
                    })
                  }
                />
              </Field>
              <Field label="Delivery">
                <select
                  value={editing.delivery}
                  onChange={(event) =>
                    setEditing({
                      ...editing,
                      delivery: event.target.value as Lesson["delivery"],
                      roomId:
                        event.target.value === "online"
                          ? undefined
                          : editing.roomId,
                    })
                  }
                >
                  <option value="in-person">In person</option>
                  <option value="online">Online</option>
                </select>
              </Field>
              <Field label="Status">
                <select
                  value={editing.status}
                  onChange={(event) =>
                    setEditing({
                      ...editing,
                      status: event.target.value as Lesson["status"],
                    })
                  }
                >
                  <option value="scheduled">Scheduled</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </Field>
            </div>
            <Field label="Students" error={issues.studentIds}>
              <div className="check-options">
                {data.students
                  .filter((student) => student.status === "active")
                  .map((student) => (
                    <label key={student.id}>
                      <input
                        type="checkbox"
                        checked={editing.studentIds.includes(student.id)}
                        onChange={(event) =>
                          setEditing({
                            ...editing,
                            studentIds: event.target.checked
                              ? [...editing.studentIds, student.id]
                              : editing.studentIds.filter(
                                  (id) => id !== student.id,
                                ),
                          })
                        }
                      />
                      <span>{fullName(student)}</span>
                    </label>
                  ))}
              </div>
            </Field>
            {conflicts.length > 0 && (
              <div className="conflict-box">
                <strong>
                  <AlertTriangle size={17} /> Scheduling checks
                </strong>
                {conflicts.map((conflict, index) => (
                  <p
                    className={conflict.severity}
                    key={`${conflict.type}-${index}`}
                  >
                    <Badge
                      tone={
                        conflict.severity === "error" ? "danger" : "warning"
                      }
                    >
                      {conflict.severity}
                    </Badge>
                    {conflict.message}
                  </p>
                ))}
              </div>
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
                disabled={conflicts.some(
                  (conflict) => conflict.severity === "error",
                )}
              >
                Save lesson
              </Button>
            </div>
          </form>
        )}
      </Dialog>
    </div>
  );
}

export function AttendancePage() {
  const { data, dispatch, notify } = useApp();
  const [date, setDate] = useState(dateInputValue(learningPageOpenedAt));
  const lessons = data.lessons
    .filter(
      (lesson) =>
        dateInputValue(lesson.start) === date && lesson.status !== "cancelled",
    )
    .sort((a, b) => a.start.localeCompare(b.start));
  const mark = (
    lessonId: string,
    studentId: string,
    status: AttendanceStatus,
  ) => {
    const existing = data.attendance.find(
      (item) => item.lessonId === lessonId && item.studentId === studentId,
    );
    dispatch({
      type: "upsert",
      collection: "attendance",
      value: {
        id: existing?.id ?? uniqueId("attendance"),
        lessonId,
        studentId,
        status,
        arrivalMinutes: status === "late" ? existing?.arrivalMinutes || 5 : 0,
        markedAt: new Date().toISOString(),
      },
      audit: {
        actor: "Demo administrator",
        action: "attendance.marked",
        entityType: "lesson",
        entityId: lessonId,
        summary: `Marked attendance as ${status}`,
      },
    });
    notify(`Attendance marked ${status}.`);
  };
  return (
    <div className="page">
      <PageHeader
        eyebrow="Learning"
        title="Attendance"
        description="Mark each student and retain a traceable lesson record."
      />
      <div className="toolbar">
        <Field label="Attendance date">
          <input
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
        </Field>
        <span className="result-count">
          {lessons.length} lesson{lessons.length === 1 ? "" : "s"}
        </span>
      </div>
      {lessons.length ? (
        <div className="attendance-list">
          {lessons.map((lesson) => {
            const tutor = data.tutors.find(
              (item) => item.id === lesson.tutorId,
            );
            return (
              <Card key={lesson.id}>
                <CardHeader
                  title={lesson.title}
                  description={`${time(lesson.start)}–${time(lesson.end)} · ${tutor ? fullName(tutor) : "Tutor unavailable"}`}
                />
                {lesson.studentIds.map((studentId) => {
                  const student = data.students.find(
                    (item) => item.id === studentId,
                  );
                  const record = data.attendance.find(
                    (item) =>
                      item.lessonId === lesson.id &&
                      item.studentId === studentId,
                  );
                  if (!student) return null;
                  return (
                    <div className="attendance-row" key={studentId}>
                      <div className="person-cell">
                        <Avatar
                          initials={`${student.firstName[0]}${student.lastName[0]}`}
                          color={student.color}
                        />
                        <span>
                          <strong>{fullName(student)}</strong>
                          <small>
                            {record?.markedAt
                              ? `Marked ${time(record.markedAt)}`
                              : "Not marked"}
                          </small>
                        </span>
                      </div>
                      <div className="attendance-options">
                        {(
                          ["present", "late", "absent", "excused"] as const
                        ).map((status) => (
                          <button
                            key={status}
                            type="button"
                            className={`${status} ${record?.status === status ? "active" : ""}`}
                            onClick={() => mark(lesson.id, studentId, status)}
                          >
                            {record?.status === status && <Check size={14} />}
                            {status}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState
          title="No lessons on this date"
          description="Choose another date or add a lesson in the timetable."
          action={
            <Button
              variant="secondary"
              onClick={() => setDate(dateInputValue(new Date()))}
            >
              Jump to today
            </Button>
          }
        />
      )}
    </div>
  );
}

const blankAssessment = (studentId: string): Assessment => ({
  id: uniqueId("assessment"),
  studentId,
  subject: "Mathematics",
  title: "",
  category: "quiz",
  date: new Date().toISOString(),
  score: 0,
  maxScore: 20,
  weight: 1,
});

export function GradebookPage() {
  const { data, dispatch, notify } = useApp();
  const [studentId, setStudentId] = useState(data.students[0]?.id ?? "");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Assessment | null>(null);
  const student = data.students.find((item) => item.id === studentId);
  const assessments = useMemo(
    () =>
      data.assessments
        .filter(
          (item) =>
            item.studentId === studentId &&
            (!query ||
              `${item.title} ${item.subject}`
                .toLowerCase()
                .includes(query.toLowerCase())),
        )
        .sort((a, b) => b.date.localeCompare(a.date)),
    [data.assessments, studentId, query],
  );
  const average = weightedAverage(assessments);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (
      !editing ||
      !editing.title.trim() ||
      editing.maxScore <= 0 ||
      editing.score < 0 ||
      editing.score > editing.maxScore
    )
      return;
    dispatch({
      type: "upsert",
      collection: "assessments",
      value: editing,
      audit: {
        actor: "Demo administrator",
        action: "assessment.saved",
        entityType: "assessment",
        entityId: editing.id,
        summary: `Recorded ${editing.title}`,
      },
    });
    notify("Assessment recorded.");
    setEditing(null);
  };
  return (
    <div className="page">
      <PageHeader
        eyebrow="Learning"
        title="Gradebook"
        description="Record assessments, feedback, and weighted progress."
        actions={
          <Button
            disabled={!studentId}
            onClick={() => setEditing(blankAssessment(studentId))}
          >
            <Plus size={17} /> Add assessment
          </Button>
        }
      />
      <div className="gradebook-layout">
        <Card className="student-picker">
          <CardHeader title="Students" />
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Filter assessments…"
          />
          {data.students.map((candidate) => (
            <button
              type="button"
              key={candidate.id}
              onClick={() => setStudentId(candidate.id)}
              className={studentId === candidate.id ? "active" : ""}
            >
              <Avatar
                initials={`${candidate.firstName[0]}${candidate.lastName[0]}`}
                color={candidate.color}
                size="small"
              />
              <span>
                <strong>{fullName(candidate)}</strong>
                <small>{candidate.yearLevel}</small>
              </span>
            </button>
          ))}
        </Card>
        <div className="gradebook-main">
          <Card className="grade-summary">
            <div>
              <p>Weighted average</p>
              <strong>
                {average === null ? "—" : `${Math.round(average)}%`}
              </strong>
              <span>{student ? fullName(student) : "Select a student"}</span>
            </div>
            <div
              className="grade-ring"
              style={{ "--grade": average ?? 0 } as React.CSSProperties}
            >
              <span>
                {average === null
                  ? "N/A"
                  : average >= 85
                    ? "Excellent"
                    : average >= 70
                      ? "On track"
                      : "Support"}
              </span>
            </div>
          </Card>
          <Card className="table-card">
            <CardHeader
              title="Assessments"
              description={`${assessments.length} recorded item${assessments.length === 1 ? "" : "s"}`}
            />
            {assessments.length ? (
              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Assessment</th>
                      <th>Category</th>
                      <th>Date</th>
                      <th>Score</th>
                      <th>Progress</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {assessments.map((assessment) => {
                      const percent = assessmentPercent(assessment);
                      return (
                        <tr key={assessment.id}>
                          <td>
                            <strong>{assessment.title}</strong>
                            <small>{assessment.subject}</small>
                          </td>
                          <td>
                            <Badge>{assessment.category}</Badge>
                          </td>
                          <td>{shortDate(assessment.date)}</td>
                          <td>
                            <strong>
                              {assessment.score}/{assessment.maxScore}
                            </strong>
                            <small>{Math.round(percent)}%</small>
                          </td>
                          <td>
                            <Progress
                              value={percent}
                              label={`${assessment.title} score`}
                            />
                          </td>
                          <td>
                            <Button
                              size="small"
                              variant="ghost"
                              onClick={() => setEditing(assessment)}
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
                title="No assessments found"
                description="Record the first result for this student."
              />
            )}
          </Card>
        </div>
      </div>
      <Dialog
        open={Boolean(editing)}
        title={
          data.assessments.some((item) => item.id === editing?.id)
            ? "Edit assessment"
            : "Add assessment"
        }
        onClose={() => setEditing(null)}
      >
        {editing && (
          <form onSubmit={submit} className="form-stack">
            <div className="form-grid">
              <Field label="Title">
                <input
                  required
                  autoFocus
                  value={editing.title}
                  onChange={(event) =>
                    setEditing({ ...editing, title: event.target.value })
                  }
                />
              </Field>
              <Field label="Subject">
                <input
                  required
                  value={editing.subject}
                  onChange={(event) =>
                    setEditing({ ...editing, subject: event.target.value })
                  }
                />
              </Field>
              <Field label="Category">
                <select
                  value={editing.category}
                  onChange={(event) =>
                    setEditing({
                      ...editing,
                      category: event.target.value as Assessment["category"],
                    })
                  }
                >
                  {["quiz", "homework", "exam", "project", "diagnostic"].map(
                    (item) => (
                      <option key={item}>{item}</option>
                    ),
                  )}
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
              <Field label="Score">
                <input
                  type="number"
                  min="0"
                  max={editing.maxScore}
                  value={editing.score}
                  onChange={(event) =>
                    setEditing({
                      ...editing,
                      score: Number(event.target.value),
                    })
                  }
                />
              </Field>
              <Field label="Maximum score">
                <input
                  type="number"
                  min="1"
                  value={editing.maxScore}
                  onChange={(event) =>
                    setEditing({
                      ...editing,
                      maxScore: Number(event.target.value),
                    })
                  }
                />
              </Field>
              <Field label="Weight">
                <input
                  type="number"
                  min="0.1"
                  step="0.1"
                  value={editing.weight}
                  onChange={(event) =>
                    setEditing({
                      ...editing,
                      weight: Number(event.target.value),
                    })
                  }
                />
              </Field>
            </div>
            <Field label="Feedback">
              <textarea
                rows={4}
                value={editing.feedback ?? ""}
                onChange={(event) =>
                  setEditing({ ...editing, feedback: event.target.value })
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
              <Button type="submit">Save assessment</Button>
            </div>
          </form>
        )}
      </Dialog>
    </div>
  );
}
