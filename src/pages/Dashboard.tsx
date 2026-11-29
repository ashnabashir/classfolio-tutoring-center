import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  CircleDollarSign,
  Clock3,
  PackageOpen,
  TriangleAlert,
  Users,
} from "lucide-react";
import { useApp } from "../app/AppContext";
import {
  fullName,
  getDashboardMetrics,
  initials,
  invoiceBalance,
  money,
  packageBalance,
  shortDate,
  time,
} from "../domain/logic";
import {
  Avatar,
  Badge,
  Card,
  CardHeader,
  EmptyState,
  Metric,
  PageHeader,
  Progress,
} from "../components/ui";

const dashboardOpenedAt = new Date();

export function Dashboard() {
  const { data } = useApp();
  const metrics = useMemo(() => getDashboardMetrics(data), [data]);
  const lessons = [...metrics.upcoming]
    .sort((a, b) => a.start.localeCompare(b.start))
    .slice(0, 6);
  const recentAudit = data.audit.slice(0, 4);
  const attendanceCount = data.attendance.filter(
    (record) => record.status === "present" || record.status === "late",
  ).length;
  const attendanceRate = data.attendance.length
    ? Math.round((attendanceCount / data.attendance.length) * 100)
    : 0;

  return (
    <div className="page">
      <PageHeader
        eyebrow={new Intl.DateTimeFormat(undefined, {
          weekday: "long",
          month: "long",
          day: "numeric",
        }).format(dashboardOpenedAt)}
        title="Good morning, Demo administrator"
        description="Here’s what needs your attention across the learning studio."
        actions={
          <Link className="button button-primary button-normal" to="/timetable">
            Open timetable
          </Link>
        }
      />

      <div className="metric-grid">
        <Metric
          label="Lessons today"
          value={metrics.todayLessons.length}
          detail={`${metrics.upcoming.length} in the next 7 days`}
          icon={<CalendarDays size={21} />}
          tone="purple"
        />
        <Metric
          label="Active students"
          value={
            data.students.filter((student) => student.status === "active")
              .length
          }
          detail={`${data.tutors.filter((tutor) => tutor.status === "active").length} active tutors`}
          icon={<Users size={21} />}
          tone="blue"
        />
        <Metric
          label="Outstanding"
          value={money(metrics.outstanding, data.settings.currency)}
          detail={`${data.invoices.filter((invoice) => invoiceBalance(invoice) > 0).length} open invoices`}
          icon={<CircleDollarSign size={21} />}
          tone="green"
        />
        <Metric
          label="Low credit packs"
          value={metrics.lowPackages.length}
          detail="Require review or renewal"
          icon={<PackageOpen size={21} />}
          tone="orange"
        />
      </div>

      <div className="dashboard-layout">
        <Card className="dashboard-schedule">
          <CardHeader
            title="Coming up"
            description="Scheduled lessons over the next seven days"
            action={
              <Link className="text-link" to="/timetable">
                View timetable <ArrowRight size={15} />
              </Link>
            }
          />
          {lessons.length ? (
            <div className="agenda-list">
              {lessons.map((lesson) => {
                const tutor = data.tutors.find(
                  (item) => item.id === lesson.tutorId,
                );
                const students = lesson.studentIds
                  .map((id) => data.students.find((item) => item.id === id))
                  .filter(Boolean);
                const room = data.rooms.find(
                  (item) => item.id === lesson.roomId,
                );
                return (
                  <article className="agenda-item" key={lesson.id}>
                    <div className="agenda-date">
                      <strong>{shortDate(lesson.start).split(" ")[1]}</strong>
                      <span>
                        {new Intl.DateTimeFormat(undefined, {
                          weekday: "short",
                        }).format(new Date(lesson.start))}
                      </span>
                    </div>
                    <span
                      className="agenda-line"
                      style={{ background: tutor?.color }}
                    />
                    <div className="agenda-main">
                      <div>
                        <strong>{lesson.title}</strong>
                        <span>
                          {students
                            .map((student) => student && fullName(student))
                            .join(", ")}
                        </span>
                      </div>
                      <div className="agenda-meta">
                        <span>
                          <Clock3 size={14} /> {time(lesson.start)}–
                          {time(lesson.end)}
                        </span>
                        <Badge tone="neutral">
                          {lesson.delivery === "online"
                            ? "Online"
                            : (room?.name ?? "Room TBD")}
                        </Badge>
                      </div>
                    </div>
                    {tutor && (
                      <Avatar
                        initials={initials(tutor)}
                        color={tutor.color}
                        size="small"
                      />
                    )}
                  </article>
                );
              })}
            </div>
          ) : (
            <EmptyState
              title="No lessons scheduled"
              description="The next seven days are clear."
            />
          )}
        </Card>

        <div className="dashboard-side">
          <Card>
            <CardHeader
              title="Attention needed"
              description="Items that may block operations"
            />
            <div className="attention-list">
              {metrics.unmarked.length > 0 && (
                <Link to="/attendance">
                  <span className="attention-icon danger">
                    <TriangleAlert size={18} />
                  </span>
                  <div>
                    <strong>
                      {metrics.unmarked.length} unmarked lesson
                      {metrics.unmarked.length === 1 ? "" : "s"}
                    </strong>
                    <small>Complete attendance records</small>
                  </div>
                  <ArrowRight size={16} />
                </Link>
              )}
              {data.invoices.filter((invoice) => invoice.status === "overdue")
                .length > 0 && (
                <Link to="/invoices">
                  <span className="attention-icon warning">
                    <CircleDollarSign size={18} />
                  </span>
                  <div>
                    <strong>
                      {
                        data.invoices.filter(
                          (invoice) => invoice.status === "overdue",
                        ).length
                      }{" "}
                      overdue invoice
                    </strong>
                    <small>Follow up on outstanding balances</small>
                  </div>
                  <ArrowRight size={16} />
                </Link>
              )}
              {metrics.lowPackages.slice(0, 2).map((item) => {
                const student = data.students.find(
                  (candidate) => candidate.id === item.studentId,
                );
                return (
                  <Link to="/packages" key={item.id}>
                    <span className="attention-icon info">
                      <PackageOpen size={18} />
                    </span>
                    <div>
                      <strong>
                        {student ? fullName(student) : "Student"} has{" "}
                        {packageBalance(item)} free credits
                      </strong>
                      <small>{item.name}</small>
                    </div>
                    <ArrowRight size={16} />
                  </Link>
                );
              })}
              {!metrics.unmarked.length &&
                !metrics.lowPackages.length &&
                !data.invoices.some(
                  (invoice) => invoice.status === "overdue",
                ) && <p className="all-clear">You’re all caught up.</p>}
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Attendance health"
              description="Based on marked records"
            />
            <div className="attendance-health">
              <div>
                <strong>{attendanceRate}%</strong>
                <span>Attendance rate</span>
              </div>
              <Progress value={attendanceRate} label="Attendance rate" />
              <div className="health-breakdown">
                {(["present", "late", "absent", "excused"] as const).map(
                  (status) => (
                    <span key={status}>
                      <i className={`dot dot-${status}`} />
                      {status}{" "}
                      <strong>
                        {
                          data.attendance.filter(
                            (record) => record.status === status,
                          ).length
                        }
                      </strong>
                    </span>
                  ),
                )}
              </div>
            </div>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader
          title="Recent activity"
          description="Latest changes recorded in the local audit trail"
          action={
            <Link className="text-link" to="/settings/audit">
              Full audit <ArrowRight size={15} />
            </Link>
          }
        />
        <div className="activity-grid">
          {recentAudit.map((event) => (
            <article key={event.id}>
              <span className="activity-avatar">DA</span>
              <div>
                <strong>{event.summary}</strong>
                <p>
                  {event.actor} · {shortDate(event.at)} at {time(event.at)}
                </p>
              </div>
            </article>
          ))}
        </div>
      </Card>
    </div>
  );
}
