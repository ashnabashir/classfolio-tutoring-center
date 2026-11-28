# Data model

## Core relationships

- Student references one or more Guardians and owns Assessments and LessonPackages.
- Lesson references one Tutor, zero or one Room, and one or more Students.
- AttendanceRecord joins one Lesson and one Student.
- LessonPackage belongs to a Student and tracks purchased, used, and reserved credits.
- TimesheetEntry belongs to a Tutor and may reference a Lesson.
- Invoice belongs to a billing Guardian and Student, embeds line items and payments.
- AuditEvent references an entity by type and ID without owning it.
- CenterSettings is the singleton workspace configuration.

## Invariants

- IDs are stable opaque strings; display numbers are separate.
- End time follows start; lesson duration is 15–240 minutes.
- Active overlapping lessons cannot share tutor, student, or room.
- Room capacity must cover student count.
- Scores are between zero and maximum; maximum and weight are positive.
- Currency values are integer cents.
- Package used plus reserved should not exceed purchased.
- Invoice balance cannot be negative even if overpaid.
- Timesheet duration is positive and pay is prorated by minute.

## Deletion policy

The demo exposes upsert flows and keeps historical relationships. The reducer supports removal for tested repository completeness, but product pages avoid destructive deletes. A production system should archive people and void financial records rather than hard-delete evidence.

## Fictional seed policy

Seed records are generated for demonstration. Names, schools, addresses, phone numbers, emails, and payment references are fictional. Relative lesson dates keep the dashboard useful whenever the project is run. Seed content is intentionally small so application logic remains the majority of first-party code.
