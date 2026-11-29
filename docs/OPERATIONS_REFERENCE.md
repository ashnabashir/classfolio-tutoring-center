# Extended operations reference

This reference is generated from the same authoritative catalog that produces Classfolio's TypeScript models, validators, import rules, and dynamic operations forms. It documents the purpose and data contract of every extended tutoring-center workflow.

## Reading the field tables

- `Required` means creation/import is blocked when the value is absent.
- Enum choices are validated exactly as documented.
- Restricted values are redacted from default audit snapshots and excluded from generic list/export surfaces.
- Every record also carries an immutable ID plus created and updated timestamps.
- Cross-field policies such as date order, credit conservation, payroll balance, capacity, and safeguarding state are enforced after field validation.

## Enquiry

Prospective-family enquiry before enrollment.

| Field            | Type                                                                           | Required | Restricted |
| ---------------- | ------------------------------------------------------------------------------ | -------- | ---------- |
| `source`         | choice: website, referral, walk-in, school, advertisement                      | yes      | no         |
| `status`         | choice: new, contacted, qualified, trial-booked, waitlisted, converted, closed | yes      | no         |
| `studentName`    | string                                                                         | yes      | no         |
| `guardianName`   | string                                                                         | yes      | no         |
| `email`          | email                                                                          | yes      | no         |
| `phone`          | string                                                                         | yes      | no         |
| `subjects`       | strings                                                                        | yes      | no         |
| `yearLevel`      | string                                                                         | yes      | no         |
| `preferredTimes` | strings                                                                        | no       | no         |
| `assignedTo`     | id                                                                             | no       | no         |
| `nextActionAt`   | date                                                                           | no       | no         |
| `notes`          | string                                                                         | no       | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this enquiry before approval or export.

## Admission Application

Admission decision and enrollment workflow.

| Field               | Type                                                               | Required | Restricted |
| ------------------- | ------------------------------------------------------------------ | -------- | ---------- |
| `enquiryId`         | id                                                                 | no       | no         |
| `studentId`         | id                                                                 | no       | no         |
| `status`            | choice: draft, submitted, reviewing, accepted, declined, withdrawn | yes      | no         |
| `submittedAt`       | date                                                               | no       | no         |
| `decisionAt`        | date                                                               | no       | no         |
| `requestedSubjects` | strings                                                            | yes      | no         |
| `learningSummary`   | string                                                             | yes      | no         |
| `medicalSummary`    | string                                                             | no       | yes        |
| `consentsComplete`  | boolean                                                            | yes      | no         |
| `documentsComplete` | boolean                                                            | yes      | no         |
| `reviewerId`        | id                                                                 | no       | no         |
| `decisionNote`      | string                                                             | no       | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this admission application before approval or export.

## Trial Lesson

Trial lesson used during admissions.

| Field             | Type                                                               | Required | Restricted |
| ----------------- | ------------------------------------------------------------------ | -------- | ---------- |
| `enquiryId`       | id                                                                 | yes      | no         |
| `tutorId`         | id                                                                 | yes      | no         |
| `roomId`          | id                                                                 | no       | no         |
| `startsAt`        | date                                                               | yes      | no         |
| `endsAt`          | date                                                               | yes      | no         |
| `subject`         | string                                                             | yes      | no         |
| `outcome`         | choice: scheduled, attended, no-show, recommended, not-recommended | yes      | no         |
| `recommendation`  | string                                                             | no       | no         |
| `quotedRateCents` | money                                                              | yes      | no         |
| `followUpAt`      | date                                                               | no       | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this trial lesson before approval or export.

## Intake Checklist

Required onboarding and consent tasks.

| Field         | Type                                                           | Required | Restricted |
| ------------- | -------------------------------------------------------------- | -------- | ---------- |
| `studentId`   | id                                                             | yes      | no         |
| `item`        | string                                                         | yes      | no         |
| `category`    | choice: identity, contact, medical, consent, billing, learning | yes      | no         |
| `required`    | boolean                                                        | yes      | no         |
| `completed`   | boolean                                                        | yes      | no         |
| `completedAt` | date                                                           | no       | no         |
| `completedBy` | id                                                             | no       | no         |
| `expiresAt`   | date                                                           | no       | no         |
| `note`        | string                                                         | no       | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this intake checklist before approval or export.

## Learning Goal

Measurable student learning objective.

| Field         | Type                                                         | Required | Restricted |
| ------------- | ------------------------------------------------------------ | -------- | ---------- |
| `studentId`   | id                                                           | yes      | no         |
| `planId`      | id                                                           | yes      | no         |
| `title`       | string                                                       | yes      | no         |
| `description` | string                                                       | yes      | no         |
| `subject`     | string                                                       | yes      | no         |
| `baseline`    | number                                                       | no       | no         |
| `target`      | number                                                       | no       | no         |
| `unit`        | string                                                       | no       | no         |
| `dueAt`       | date                                                         | yes      | no         |
| `status`      | choice: not-started, in-progress, achieved, paused, replaced | yes      | no         |
| `progress`    | number                                                       | yes      | no         |
| `reviewNote`  | string                                                       | no       | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this learning goal before approval or export.

## Learning Plan

Versioned individual learning plan.

| Field                | Type                                         | Required | Restricted |
| -------------------- | -------------------------------------------- | -------- | ---------- |
| `studentId`          | id                                           | yes      | no         |
| `title`              | string                                       | yes      | no         |
| `version`            | number                                       | yes      | no         |
| `startsAt`           | date                                         | yes      | no         |
| `reviewAt`           | date                                         | yes      | no         |
| `status`             | choice: draft, active, superseded, completed | yes      | no         |
| `strengths`          | strings                                      | yes      | no         |
| `needs`              | strings                                      | yes      | no         |
| `strategies`         | strings                                      | yes      | no         |
| `ownerTutorId`       | id                                           | yes      | no         |
| `guardianApprovedAt` | date                                         | no       | no         |
| `studentVoice`       | string                                       | no       | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this learning plan before approval or export.

## Accommodation

Approved learning accommodation.

| Field          | Type                                                                             | Required | Restricted |
| -------------- | -------------------------------------------------------------------------------- | -------- | ---------- |
| `studentId`    | id                                                                               | yes      | no         |
| `title`        | string                                                                           | yes      | no         |
| `description`  | string                                                                           | yes      | no         |
| `category`     | choice: timing, environment, presentation, response, assistive-technology, other | yes      | no         |
| `source`       | choice: family, school, clinician, center                                        | yes      | no         |
| `startsAt`     | date                                                                             | yes      | no         |
| `endsAt`       | date                                                                             | no       | no         |
| `reviewAt`     | date                                                                             | yes      | no         |
| `active`       | boolean                                                                          | yes      | no         |
| `confidential` | boolean                                                                          | yes      | yes        |
| `authorizedBy` | string                                                                           | yes      | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this accommodation before approval or export.

## Guardian Portal Access

Guardian portal simulation access.

| Field               | Type                                        | Required | Restricted |
| ------------------- | ------------------------------------------- | -------- | ---------- |
| `guardianId`        | id                                          | yes      | no         |
| `studentIds`        | ids                                         | yes      | no         |
| `status`            | choice: invited, active, suspended, revoked | yes      | no         |
| `invitedAt`         | date                                        | yes      | no         |
| `lastViewedAt`      | date                                        | no       | no         |
| `canViewGrades`     | boolean                                     | yes      | no         |
| `canViewAttendance` | boolean                                     | yes      | no         |
| `canManageBilling`  | boolean                                     | yes      | no         |
| `canMessageTutors`  | boolean                                     | yes      | no         |
| `digestFrequency`   | choice: none, daily, weekly, monthly        | yes      | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this guardian portal access before approval or export.

## Portal Announcement

Targeted guardian portal notice.

| Field                     | Type                                             | Required | Restricted |
| ------------------------- | ------------------------------------------------ | -------- | ---------- |
| `title`                   | string                                           | yes      | no         |
| `body`                    | string                                           | yes      | no         |
| `audience`                | choice: all, guardians, students, tutors, cohort | yes      | no         |
| `cohortId`                | id                                               | no       | no         |
| `publishedAt`             | date                                             | yes      | no         |
| `expiresAt`               | date                                             | no       | no         |
| `priority`                | choice: normal, important, urgent                | yes      | no         |
| `acknowledgementRequired` | boolean                                          | yes      | no         |
| `authorId`                | id                                               | yes      | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this portal announcement before approval or export.

## Tutor Profile

Extended tutor professional profile.

| Field                 | Type    | Required | Restricted |
| --------------------- | ------- | -------- | ---------- |
| `tutorId`             | id      | yes      | no         |
| `bio`                 | string  | yes      | no         |
| `pronouns`            | string  | no       | no         |
| `languages`           | strings | yes      | no         |
| `specialisms`         | strings | yes      | no         |
| `teachingPhilosophy`  | string  | yes      | no         |
| `maxWeeklyMinutes`    | number  | yes      | no         |
| `minimumBreakMinutes` | number  | yes      | no         |
| `onlineEnabled`       | boolean | yes      | no         |
| `groupEnabled`        | boolean | yes      | no         |
| `substitutionEnabled` | boolean | yes      | no         |
| `profileComplete`     | boolean | yes      | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this tutor profile before approval or export.

## Tutor Skill

Verified tutor skill and proficiency.

| Field           | Type                                   | Required | Restricted |
| --------------- | -------------------------------------- | -------- | ---------- |
| `tutorId`       | id                                     | yes      | no         |
| `subject`       | string                                 | yes      | no         |
| `yearLevelFrom` | number                                 | yes      | no         |
| `yearLevelTo`   | number                                 | yes      | no         |
| `proficiency`   | choice: developing, proficient, expert | yes      | no         |
| `verified`      | boolean                                | yes      | no         |
| `verifiedBy`    | id                                     | no       | no         |
| `verifiedAt`    | date                                   | no       | no         |
| `note`          | string                                 | no       | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this tutor skill before approval or export.

## Tutor Credential

Compliance credential or check.

| Field        | Type                                                                                 | Required | Restricted |
| ------------ | ------------------------------------------------------------------------------------ | -------- | ---------- |
| `tutorId`    | id                                                                                   | yes      | no         |
| `type`       | choice: identity, background-check, teaching-license, first-aid, insurance, training | yes      | no         |
| `reference`  | string                                                                               | yes      | no         |
| `issuedAt`   | date                                                                                 | yes      | no         |
| `expiresAt`  | date                                                                                 | no       | no         |
| `status`     | choice: pending, valid, expiring, expired, rejected                                  | yes      | no         |
| `verifiedAt` | date                                                                                 | no       | no         |
| `verifiedBy` | id                                                                                   | no       | no         |
| `documentId` | id                                                                                   | no       | no         |
| `note`       | string                                                                               | no       | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this tutor credential before approval or export.

## Availability Exception

One-off tutor availability override.

| Field             | Type    | Required | Restricted |
| ----------------- | ------- | -------- | ---------- |
| `tutorId`         | id      | yes      | no         |
| `startsAt`        | date    | yes      | no         |
| `endsAt`          | date    | yes      | no         |
| `available`       | boolean | yes      | no         |
| `reason`          | string  | yes      | no         |
| `repeatsAnnually` | boolean | yes      | no         |
| `approvedBy`      | id      | no       | no         |
| `createdBy`       | id      | yes      | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this availability exception before approval or export.

## Room Profile

Teaching room and operational rules.

| Field               | Type    | Required | Restricted |
| ------------------- | ------- | -------- | ---------- |
| `name`              | string  | yes      | no         |
| `capacity`          | number  | yes      | no         |
| `location`          | string  | yes      | no         |
| `features`          | strings | yes      | no         |
| `accessible`        | boolean | yes      | no         |
| `onlineOnly`        | boolean | yes      | no         |
| `openFrom`          | time    | yes      | no         |
| `openUntil`         | time    | yes      | no         |
| `turnaroundMinutes` | number  | yes      | no         |
| `active`            | boolean | yes      | no         |
| `notes`             | string  | no       | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this room profile before approval or export.

## Resource

Bookable learning resource or equipment.

| Field                  | Type                                                    | Required | Restricted |
| ---------------------- | ------------------------------------------------------- | -------- | ---------- |
| `name`                 | string                                                  | yes      | no         |
| `category`             | choice: device, book, kit, instrument, assistive, other | yes      | no         |
| `quantity`             | number                                                  | yes      | no         |
| `availableQuantity`    | number                                                  | yes      | no         |
| `roomId`               | id                                                      | no       | no         |
| `condition`            | choice: excellent, good, fair, repair, retired          | yes      | no         |
| `checkoutRequired`     | boolean                                                 | yes      | no         |
| `replacementCostCents` | money                                                   | no       | no         |
| `active`               | boolean                                                 | yes      | no         |
| `notes`                | string                                                  | no       | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this resource before approval or export.

## Resource Booking

Reservation of a room resource.

| Field           | Type                                                     | Required | Restricted |
| --------------- | -------------------------------------------------------- | -------- | ---------- |
| `resourceId`    | id                                                       | yes      | no         |
| `lessonId`      | id                                                       | no       | no         |
| `tutorId`       | id                                                       | yes      | no         |
| `quantity`      | number                                                   | yes      | no         |
| `startsAt`      | date                                                     | yes      | no         |
| `endsAt`        | date                                                     | yes      | no         |
| `status`        | choice: reserved, checked-out, returned, cancelled, lost | yes      | no         |
| `returnedAt`    | date                                                     | no       | no         |
| `conditionNote` | string                                                   | no       | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this resource booking before approval or export.

## Recurrence Rule

Recurring timetable pattern.

| Field              | Type                                        | Required | Restricted |
| ------------------ | ------------------------------------------- | -------- | ---------- |
| `frequency`        | choice: daily, weekly, fortnightly, monthly | yes      | no         |
| `interval`         | number                                      | yes      | no         |
| `weekdays`         | numbers                                     | no       | no         |
| `monthDay`         | number                                      | no       | no         |
| `startsAt`         | date                                        | yes      | no         |
| `endsAt`           | date                                        | no       | no         |
| `occurrenceLimit`  | number                                      | no       | no         |
| `timezone`         | string                                      | yes      | no         |
| `skipDates`        | dates                                       | no       | no         |
| `moveFromHolidays` | boolean                                     | yes      | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this recurrence rule before approval or export.

## Schedule Series

Source record for recurring lessons.

| Field             | Type                                 | Required | Restricted |
| ----------------- | ------------------------------------ | -------- | ---------- |
| `title`           | string                               | yes      | no         |
| `studentIds`      | ids                                  | yes      | no         |
| `tutorId`         | id                                   | yes      | no         |
| `subject`         | string                               | yes      | no         |
| `roomId`          | id                                   | no       | no         |
| `durationMinutes` | number                               | yes      | no         |
| `ruleId`          | id                                   | yes      | no         |
| `status`          | choice: draft, active, paused, ended | yes      | no         |
| `packageId`       | id                                   | no       | no         |
| `createdThrough`  | date                                 | yes      | no         |
| `lastExpandedAt`  | date                                 | no       | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this schedule series before approval or export.

## Substitution Request

Tutor substitution workflow.

| Field                | Type                                                 | Required | Restricted |
| -------------------- | ---------------------------------------------------- | -------- | ---------- |
| `lessonId`           | id                                                   | yes      | no         |
| `originalTutorId`    | id                                                   | yes      | no         |
| `replacementTutorId` | id                                                   | no       | no         |
| `reason`             | string                                               | yes      | no         |
| `status`             | choice: open, offered, accepted, declined, cancelled | yes      | no         |
| `requestedAt`        | date                                                 | yes      | no         |
| `respondBy`          | date                                                 | yes      | no         |
| `acceptedAt`         | date                                                 | no       | no         |
| `skillMatchScore`    | number                                               | no       | no         |
| `notes`              | string                                               | no       | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this substitution request before approval or export.

## Waitlist Entry

Student waiting for a suitable place.

| Field               | Type                                                   | Required | Restricted |
| ------------------- | ------------------------------------------------------ | -------- | ---------- |
| `studentId`         | id                                                     | yes      | no         |
| `subject`           | string                                                 | yes      | no         |
| `yearLevel`         | string                                                 | yes      | no         |
| `preferredTutorIds` | ids                                                    | no       | no         |
| `preferredWindows`  | strings                                                | yes      | no         |
| `deliveryModes`     | strings                                                | yes      | no         |
| `maxPriceCents`     | money                                                  | no       | no         |
| `priority`          | number                                                 | yes      | no         |
| `joinedAt`          | date                                                   | yes      | no         |
| `expiresAt`         | date                                                   | no       | no         |
| `status`            | choice: waiting, offered, accepted, expired, withdrawn | yes      | no         |
| `offerLessonId`     | id                                                     | no       | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this waitlist entry before approval or export.

## Cancellation Record

Cancelled lesson and policy outcome.

| Field            | Type                                                                    | Required | Restricted |
| ---------------- | ----------------------------------------------------------------------- | -------- | ---------- |
| `lessonId`       | id                                                                      | yes      | no         |
| `cancelledBy`    | choice: center, tutor, guardian, student                                | yes      | no         |
| `reasonCode`     | choice: illness, travel, conflict, weather, staffing, nonpayment, other | yes      | no         |
| `reason`         | string                                                                  | yes      | no         |
| `cancelledAt`    | date                                                                    | yes      | no         |
| `noticeMinutes`  | number                                                                  | yes      | no         |
| `chargePercent`  | number                                                                  | yes      | no         |
| `creditReturned` | number                                                                  | yes      | no         |
| `makeupEligible` | boolean                                                                 | yes      | no         |
| `waivedBy`       | id                                                                      | no       | no         |
| `waiverReason`   | string                                                                  | no       | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this cancellation record before approval or export.

## Makeup Entitlement

Makeup lesson entitlement.

| Field              | Type                                             | Required | Restricted |
| ------------------ | ------------------------------------------------ | -------- | ---------- |
| `studentId`        | id                                               | yes      | no         |
| `sourceLessonId`   | id                                               | yes      | no         |
| `credits`          | number                                           | yes      | no         |
| `issuedAt`         | date                                             | yes      | no         |
| `expiresAt`        | date                                             | yes      | no         |
| `status`           | choice: available, reserved, used, expired, void | yes      | no         |
| `reservedLessonId` | id                                               | no       | no         |
| `usedLessonId`     | id                                               | no       | no         |
| `note`             | string                                           | no       | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this makeup entitlement before approval or export.

## Lesson Plan

Tutor-authored lesson plan.

| Field                | Type                                       | Required | Restricted |
| -------------------- | ------------------------------------------ | -------- | ---------- |
| `lessonId`           | id                                         | yes      | no         |
| `tutorId`            | id                                         | yes      | no         |
| `title`              | string                                     | yes      | no         |
| `objectives`         | strings                                    | yes      | no         |
| `priorKnowledge`     | string                                     | no       | no         |
| `activities`         | ids                                        | yes      | no         |
| `materials`          | ids                                        | no       | no         |
| `differentiation`    | string                                     | yes      | no         |
| `assessmentApproach` | string                                     | yes      | no         |
| `homeworkId`         | id                                         | no       | no         |
| `status`             | choice: draft, ready, delivered, reflected | yes      | no         |
| `reflection`         | string                                     | no       | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this lesson plan before approval or export.

## Lesson Activity

Timed instructional activity.

| Field             | Type                                                                                           | Required | Restricted |
| ----------------- | ---------------------------------------------------------------------------------------------- | -------- | ---------- |
| `planId`          | id                                                                                             | yes      | no         |
| `title`           | string                                                                                         | yes      | no         |
| `description`     | string                                                                                         | yes      | no         |
| `sequence`        | number                                                                                         | yes      | no         |
| `durationMinutes` | number                                                                                         | yes      | no         |
| `mode`            | choice: instruction, guided-practice, independent-practice, discussion, assessment, reflection | yes      | no         |
| `grouping`        | choice: whole-group, pairs, individual, rotations                                              | yes      | no         |
| `successCriteria` | strings                                                                                        | yes      | no         |
| `adaptation`      | string                                                                                         | no       | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this lesson activity before approval or export.

## Learning Material

Reusable learning material.

| Field              | Type                                                             | Required | Restricted |
| ------------------ | ---------------------------------------------------------------- | -------- | ---------- |
| `title`            | string                                                           | yes      | no         |
| `description`      | string                                                           | yes      | no         |
| `subject`          | string                                                           | yes      | no         |
| `yearLevels`       | strings                                                          | yes      | no         |
| `type`             | choice: worksheet, slides, video, link, book, manipulative, quiz | yes      | no         |
| `location`         | string                                                           | yes      | no         |
| `license`          | string                                                           | no       | no         |
| `accessibleFormat` | boolean                                                          | yes      | no         |
| `tags`             | strings                                                          | yes      | no         |
| `ownerId`          | id                                                               | yes      | no         |
| `archived`         | boolean                                                          | yes      | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this learning material before approval or export.

## Homework

Assigned work following a lesson.

| Field              | Type                                       | Required | Restricted |
| ------------------ | ------------------------------------------ | -------- | ---------- |
| `lessonId`         | id                                         | yes      | no         |
| `studentIds`       | ids                                        | yes      | no         |
| `title`            | string                                     | yes      | no         |
| `instructions`     | string                                     | yes      | no         |
| `assignedAt`       | date                                       | yes      | no         |
| `dueAt`            | date                                       | yes      | no         |
| `estimatedMinutes` | number                                     | yes      | no         |
| `materialIds`      | ids                                        | no       | no         |
| `maxScore`         | number                                     | no       | no         |
| `allowLate`        | boolean                                    | yes      | no         |
| `status`           | choice: draft, assigned, closed, cancelled | yes      | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this homework before approval or export.

## Homework Submission

Student homework submission.

| Field                   | Type                                                  | Required | Restricted |
| ----------------------- | ----------------------------------------------------- | -------- | ---------- |
| `homeworkId`            | id                                                    | yes      | no         |
| `studentId`             | id                                                    | yes      | no         |
| `submittedAt`           | date                                                  | yes      | no         |
| `status`                | choice: submitted, late, returned, resubmit, accepted | yes      | no         |
| `text`                  | string                                                | no       | no         |
| `attachmentDocumentIds` | ids                                                   | no       | no         |
| `score`                 | number                                                | no       | no         |
| `feedback`              | string                                                | no       | no         |
| `markedAt`              | date                                                  | no       | no         |
| `markedBy`              | id                                                    | no       | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this homework submission before approval or export.

## Rubric

Assessment scoring rubric.

| Field          | Type                           | Required | Restricted |
| -------------- | ------------------------------ | -------- | ---------- |
| `title`        | string                         | yes      | no         |
| `subject`      | string                         | yes      | no         |
| `yearLevels`   | strings                        | yes      | no         |
| `criterionIds` | ids                            | yes      | no         |
| `maxPoints`    | number                         | yes      | no         |
| `version`      | number                         | yes      | no         |
| `status`       | choice: draft, active, retired | yes      | no         |
| `ownerId`      | id                             | yes      | no         |
| `createdAt`    | date                           | yes      | no         |
| `updatedAt`    | date                           | yes      | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this rubric before approval or export.

## Rubric Criterion

One scored rubric dimension.

| Field         | Type    | Required | Restricted |
| ------------- | ------- | -------- | ---------- |
| `rubricId`    | id      | yes      | no         |
| `title`       | string  | yes      | no         |
| `description` | string  | yes      | no         |
| `sequence`    | number  | yes      | no         |
| `weight`      | number  | yes      | no         |
| `maxPoints`   | number  | yes      | no         |
| `levels`      | strings | yes      | no         |
| `required`    | boolean | yes      | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this rubric criterion before approval or export.

## Assessment Definition

Reusable assessment specification.

| Field                  | Type                                                    | Required | Restricted |
| ---------------------- | ------------------------------------------------------- | -------- | ---------- |
| `title`                | string                                                  | yes      | no         |
| `subject`              | string                                                  | yes      | no         |
| `yearLevels`           | strings                                                 | yes      | no         |
| `category`             | choice: diagnostic, formative, summative, project, exam | yes      | no         |
| `maxScore`             | number                                                  | yes      | no         |
| `weight`               | number                                                  | yes      | no         |
| `rubricId`             | id                                                      | no       | no         |
| `durationMinutes`      | number                                                  | no       | no         |
| `instructions`         | string                                                  | yes      | no         |
| `accommodationAllowed` | boolean                                                 | yes      | no         |
| `status`               | choice: draft, active, retired                          | yes      | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this assessment definition before approval or export.

## Assessment Attempt

Student attempt at an assessment.

| Field             | Type                                                    | Required | Restricted |
| ----------------- | ------------------------------------------------------- | -------- | ---------- |
| `definitionId`    | id                                                      | yes      | no         |
| `studentId`       | id                                                      | yes      | no         |
| `lessonId`        | id                                                      | no       | no         |
| `attemptNumber`   | number                                                  | yes      | no         |
| `startedAt`       | date                                                    | yes      | no         |
| `submittedAt`     | date                                                    | no       | no         |
| `score`           | number                                                  | no       | no         |
| `maxScore`        | number                                                  | yes      | no         |
| `criterionScores` | numbers                                                 | no       | no         |
| `status`          | choice: scheduled, in-progress, submitted, marked, void | yes      | no         |
| `markerId`        | id                                                      | no       | no         |
| `feedback`        | string                                                  | no       | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this assessment attempt before approval or export.

## Progress Narrative

Tutor-authored progress report.

| Field               | Type                                          | Required | Restricted |
| ------------------- | --------------------------------------------- | -------- | ---------- |
| `studentId`         | id                                            | yes      | no         |
| `periodStart`       | date                                          | yes      | no         |
| `periodEnd`         | date                                          | yes      | no         |
| `subject`           | string                                        | yes      | no         |
| `summary`           | string                                        | yes      | no         |
| `strengths`         | strings                                       | yes      | no         |
| `nextSteps`         | strings                                       | yes      | no         |
| `attendanceComment` | string                                        | yes      | no         |
| `assessmentComment` | string                                        | yes      | no         |
| `authorId`          | id                                            | yes      | no         |
| `status`            | choice: draft, reviewed, published, withdrawn | yes      | no         |
| `publishedAt`       | date                                          | no       | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this progress narrative before approval or export.

## Credit Account

Student lesson credit account.

| Field       | Type                                               | Required | Restricted |
| ----------- | -------------------------------------------------- | -------- | ---------- |
| `studentId` | id                                                 | yes      | no         |
| `packageId` | id                                                 | yes      | no         |
| `currency`  | string                                             | yes      | no         |
| `purchased` | number                                             | yes      | no         |
| `available` | number                                             | yes      | no         |
| `reserved`  | number                                             | yes      | no         |
| `consumed`  | number                                             | yes      | no         |
| `frozen`    | number                                             | yes      | no         |
| `refunded`  | number                                             | yes      | no         |
| `expiresAt` | date                                               | no       | no         |
| `status`    | choice: active, frozen, exhausted, expired, closed | yes      | no         |
| `version`   | number                                             | yes      | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this credit account before approval or export.

## Credit Transaction

Immutable credit ledger entry.

| Field                  | Type                                                                                                             | Required | Restricted |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------- | -------- | ---------- |
| `accountId`            | id                                                                                                               | yes      | no         |
| `type`                 | choice: purchase, reserve, release, consume, expire, freeze, unfreeze, transfer-in, transfer-out, refund, adjust | yes      | no         |
| `amount`               | number                                                                                                           | yes      | no         |
| `occurredAt`           | date                                                                                                             | yes      | no         |
| `effectiveAt`          | date                                                                                                             | yes      | no         |
| `lessonId`             | id                                                                                                               | no       | no         |
| `invoiceId`            | id                                                                                                               | no       | no         |
| `relatedTransactionId` | id                                                                                                               | no       | no         |
| `actorId`              | id                                                                                                               | yes      | no         |
| `reason`               | string                                                                                                           | yes      | no         |
| `balanceAfter`         | number                                                                                                           | yes      | no         |
| `idempotencyKey`       | string                                                                                                           | yes      | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this credit transaction before approval or export.

## Credit Freeze

Temporary credit expiration pause.

| Field              | Type                                                            | Required | Restricted |
| ------------------ | --------------------------------------------------------------- | -------- | ---------- |
| `accountId`        | id                                                              | yes      | no         |
| `startsAt`         | date                                                            | yes      | no         |
| `endsAt`           | date                                                            | yes      | no         |
| `reason`           | string                                                          | yes      | no         |
| `requestedBy`      | id                                                              | yes      | no         |
| `approvedBy`       | id                                                              | no       | no         |
| `status`           | choice: requested, approved, active, ended, declined, cancelled | yes      | no         |
| `originalExpiryAt` | date                                                            | no       | no         |
| `adjustedExpiryAt` | date                                                            | no       | no         |
| `note`             | string                                                          | no       | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this credit freeze before approval or export.

## Credit Transfer

Credit movement between students.

| Field              | Type                                                        | Required | Restricted |
| ------------------ | ----------------------------------------------------------- | -------- | ---------- |
| `fromAccountId`    | id                                                          | yes      | no         |
| `toAccountId`      | id                                                          | yes      | no         |
| `amount`           | number                                                      | yes      | no         |
| `requestedAt`      | date                                                        | yes      | no         |
| `requestedBy`      | id                                                          | yes      | no         |
| `approvedAt`       | date                                                        | no       | no         |
| `approvedBy`       | id                                                          | no       | no         |
| `status`           | choice: requested, approved, completed, declined, cancelled | yes      | no         |
| `reason`           | string                                                      | yes      | no         |
| `outTransactionId` | id                                                          | no       | no         |
| `inTransactionId`  | id                                                          | no       | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this credit transfer before approval or export.

## Discount Rule

Invoice or package discount policy.

| Field            | Type                                                 | Required | Restricted |
| ---------------- | ---------------------------------------------------- | -------- | ---------- |
| `name`           | string                                               | yes      | no         |
| `code`           | string                                               | no       | no         |
| `type`           | choice: percent, fixed, volume, sibling, scholarship | yes      | no         |
| `value`          | number                                               | yes      | no         |
| `appliesTo`      | strings                                              | yes      | no         |
| `startsAt`       | date                                                 | yes      | no         |
| `endsAt`         | date                                                 | no       | no         |
| `usageLimit`     | number                                               | no       | no         |
| `perFamilyLimit` | number                                               | no       | no         |
| `stackable`      | boolean                                              | yes      | no         |
| `active`         | boolean                                              | yes      | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this discount rule before approval or export.

## Refund Request

Payment or credit refund workflow.

| Field          | Type                                                                   | Required | Restricted |
| -------------- | ---------------------------------------------------------------------- | -------- | ---------- |
| `guardianId`   | id                                                                     | yes      | no         |
| `studentId`    | id                                                                     | yes      | no         |
| `invoiceId`    | id                                                                     | no       | no         |
| `paymentId`    | id                                                                     | no       | no         |
| `amountCents`  | money                                                                  | yes      | no         |
| `creditAmount` | number                                                                 | no       | no         |
| `reason`       | string                                                                 | yes      | no         |
| `requestedAt`  | date                                                                   | yes      | no         |
| `status`       | choice: requested, reviewing, approved, processed, declined, cancelled | yes      | no         |
| `reviewedBy`   | id                                                                     | no       | no         |
| `processedAt`  | date                                                                   | no       | no         |
| `reference`    | string                                                                 | no       | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this refund request before approval or export.

## Tutor Contract

Versioned tutor engagement contract.

| Field              | Type                                     | Required | Restricted |
| ------------------ | ---------------------------------------- | -------- | ---------- |
| `tutorId`          | id                                       | yes      | no         |
| `type`             | choice: employee, contractor, volunteer  | yes      | no         |
| `startsAt`         | date                                     | yes      | no         |
| `endsAt`           | date                                     | no       | no         |
| `status`           | choice: draft, active, ended, terminated | yes      | no         |
| `defaultRateCents` | money                                    | yes      | no         |
| `currency`         | string                                   | yes      | no         |
| `minimumHours`     | number                                   | no       | no         |
| `maximumHours`     | number                                   | no       | no         |
| `noticeDays`       | number                                   | yes      | no         |
| `documentId`       | id                                       | no       | no         |
| `signedAt`         | date                                     | no       | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this tutor contract before approval or export.

## Tutor Rate Rule

Context-specific tutor pay rate.

| Field        | Type                                                                     | Required | Restricted |
| ------------ | ------------------------------------------------------------------------ | -------- | ---------- |
| `contractId` | id                                                                       | yes      | no         |
| `name`       | string                                                                   | yes      | no         |
| `kind`       | choice: teaching, group, online, planning, admin, meeting, travel, bonus | yes      | no         |
| `rateType`   | choice: hourly, flat, per-student, percentage                            | yes      | no         |
| `amount`     | number                                                                   | yes      | no         |
| `subject`    | string                                                                   | no       | no         |
| `yearLevel`  | string                                                                   | no       | no         |
| `startsAt`   | date                                                                     | yes      | no         |
| `endsAt`     | date                                                                     | no       | no         |
| `priority`   | number                                                                   | yes      | no         |
| `active`     | boolean                                                                  | yes      | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this tutor rate rule before approval or export.

## Payroll Run

Tutor payroll approval batch.

| Field            | Type                                           | Required | Restricted |
| ---------------- | ---------------------------------------------- | -------- | ---------- |
| `periodStart`    | date                                           | yes      | no         |
| `periodEnd`      | date                                           | yes      | no         |
| `currency`       | string                                         | yes      | no         |
| `status`         | choice: draft, reviewing, approved, paid, void | yes      | no         |
| `entryIds`       | ids                                            | yes      | no         |
| `adjustmentIds`  | ids                                            | no       | no         |
| `grossCents`     | money                                          | yes      | no         |
| `deductionCents` | money                                          | yes      | no         |
| `netCents`       | money                                          | yes      | no         |
| `approvedBy`     | id                                             | no       | no         |
| `approvedAt`     | date                                           | no       | no         |
| `paidAt`         | date                                           | no       | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this payroll run before approval or export.

## Payroll Adjustment

Manual or policy payroll adjustment.

| Field          | Type                                                             | Required | Restricted |
| -------------- | ---------------------------------------------------------------- | -------- | ---------- |
| `tutorId`      | id                                                               | yes      | no         |
| `payrollRunId` | id                                                               | no       | no         |
| `type`         | choice: bonus, deduction, expense, correction, minimum-guarantee | yes      | no         |
| `amountCents`  | money                                                            | yes      | no         |
| `reason`       | string                                                           | yes      | no         |
| `occurredAt`   | date                                                             | yes      | no         |
| `status`       | choice: draft, approved, applied, void                           | yes      | no         |
| `approvedBy`   | id                                                               | no       | no         |
| `reference`    | string                                                           | no       | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this payroll adjustment before approval or export.

## Expense

Center operational expense.

| Field               | Type                                                                                      | Required | Restricted |
| ------------------- | ----------------------------------------------------------------------------------------- | -------- | ---------- |
| `vendor`            | string                                                                                    | yes      | no         |
| `category`          | choice: rent, utilities, materials, software, marketing, training, travel, payroll, other | yes      | no         |
| `description`       | string                                                                                    | yes      | no         |
| `amountCents`       | money                                                                                     | yes      | no         |
| `taxCents`          | money                                                                                     | yes      | no         |
| `incurredAt`        | date                                                                                      | yes      | no         |
| `paidAt`            | date                                                                                      | no       | no         |
| `paymentMethod`     | string                                                                                    | yes      | no         |
| `receiptDocumentId` | id                                                                                        | no       | no         |
| `status`            | choice: draft, approved, paid, reimbursed, void                                           | yes      | no         |
| `approvedBy`        | id                                                                                        | no       | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this expense before approval or export.

## Message Thread

Family or staff conversation.

| Field            | Type                                                                   | Required | Restricted |
| ---------------- | ---------------------------------------------------------------------- | -------- | ---------- |
| `subject`        | string                                                                 | yes      | no         |
| `participantIds` | ids                                                                    | yes      | no         |
| `studentId`      | id                                                                     | no       | no         |
| `category`       | choice: general, scheduling, learning, billing, safeguarding, internal | yes      | no         |
| `priority`       | choice: low, normal, high, urgent                                      | yes      | no         |
| `status`         | choice: open, waiting, resolved, archived                              | yes      | no         |
| `createdAt`      | date                                                                   | yes      | no         |
| `lastMessageAt`  | date                                                                   | yes      | no         |
| `assignedTo`     | id                                                                     | no       | no         |
| `confidential`   | boolean                                                                | yes      | yes        |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this message thread before approval or export.

## Message

Message within a conversation.

| Field           | Type                                                 | Required | Restricted |
| --------------- | ---------------------------------------------------- | -------- | ---------- |
| `threadId`      | id                                                   | yes      | no         |
| `senderId`      | id                                                   | yes      | no         |
| `recipientIds`  | ids                                                  | yes      | no         |
| `body`          | string                                               | yes      | no         |
| `sentAt`        | date                                                 | yes      | no         |
| `channel`       | choice: portal, email, sms, internal                 | yes      | no         |
| `status`        | choice: draft, queued, sent, delivered, failed, read | yes      | no         |
| `templateId`    | id                                                   | no       | no         |
| `attachmentIds` | ids                                                  | no       | no         |
| `failureReason` | string                                               | no       | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this message before approval or export.

## Communication Template

Reusable notification template.

| Field       | Type                                 | Required | Restricted |
| ----------- | ------------------------------------ | -------- | ---------- |
| `name`      | string                               | yes      | no         |
| `channel`   | choice: portal, email, sms, internal | yes      | no         |
| `category`  | string                               | yes      | no         |
| `subject`   | string                               | no       | no         |
| `body`      | string                               | yes      | no         |
| `variables` | strings                              | yes      | no         |
| `locale`    | string                               | yes      | no         |
| `version`   | number                               | yes      | no         |
| `active`    | boolean                              | yes      | no         |
| `updatedBy` | id                                   | yes      | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this communication template before approval or export.

## Notification

In-app notification center item.

| Field         | Type                                  | Required | Restricted |
| ------------- | ------------------------------------- | -------- | ---------- |
| `recipientId` | id                                    | yes      | no         |
| `type`        | string                                | yes      | no         |
| `title`       | string                                | yes      | no         |
| `body`        | string                                | yes      | no         |
| `entityType`  | string                                | no       | no         |
| `entityId`    | id                                    | no       | no         |
| `createdAt`   | date                                  | yes      | no         |
| `readAt`      | date                                  | no       | no         |
| `dismissedAt` | date                                  | no       | no         |
| `severity`    | choice: info, success, warning, error | yes      | no         |
| `actionUrl`   | string                                | no       | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this notification before approval or export.

## Safeguarding Concern

Restricted safeguarding concern.

| Field                 | Type                                                                   | Required | Restricted |
| --------------------- | ---------------------------------------------------------------------- | -------- | ---------- |
| `studentId`           | id                                                                     | yes      | no         |
| `reportedBy`          | id                                                                     | yes      | no         |
| `reportedAt`          | date                                                                   | yes      | no         |
| `category`            | choice: disclosure, observation, injury, conduct, online-safety, other | yes      | no         |
| `summary`             | string                                                                 | yes      | no         |
| `immediateRisk`       | boolean                                                                | yes      | no         |
| `actionsTaken`        | strings                                                                | yes      | no         |
| `designatedLeadId`    | id                                                                     | yes      | no         |
| `status`              | choice: open, monitoring, referred, closed                             | yes      | no         |
| `referredAt`          | date                                                                   | no       | no         |
| `closedAt`            | date                                                                   | no       | no         |
| `confidentialityNote` | string                                                                 | yes      | yes        |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this safeguarding concern before approval or export.

## Incident

Operational or student incident.

| Field                | Type                                                             | Required | Restricted |
| -------------------- | ---------------------------------------------------------------- | -------- | ---------- |
| `occurredAt`         | date                                                             | yes      | no         |
| `location`           | string                                                           | yes      | no         |
| `studentIds`         | ids                                                              | no       | no         |
| `tutorIds`           | ids                                                              | no       | no         |
| `type`               | choice: injury, behavior, property, technology, complaint, other | yes      | no         |
| `severity`           | choice: minor, moderate, major, critical                         | yes      | no         |
| `description`        | string                                                           | yes      | no         |
| `immediateAction`    | string                                                           | yes      | no         |
| `guardianNotifiedAt` | date                                                             | no       | no         |
| `followUpAt`         | date                                                             | no       | no         |
| `ownerId`            | id                                                               | yes      | no         |
| `status`             | choice: open, investigating, resolved, closed                    | yes      | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this incident before approval or export.

## Document Record

Managed document and expiry metadata.

| Field          | Type                                                        | Required | Restricted |
| -------------- | ----------------------------------------------------------- | -------- | ---------- |
| `ownerType`    | choice: student, guardian, tutor, center, invoice, contract | yes      | no         |
| `ownerId`      | id                                                          | yes      | no         |
| `name`         | string                                                      | yes      | no         |
| `category`     | string                                                      | yes      | no         |
| `fileName`     | string                                                      | yes      | no         |
| `mimeType`     | string                                                      | yes      | no         |
| `sizeBytes`    | number                                                      | yes      | no         |
| `uploadedAt`   | date                                                        | yes      | no         |
| `expiresAt`    | date                                                        | no       | no         |
| `status`       | choice: current, expiring, expired, replaced, deleted       | yes      | no         |
| `confidential` | boolean                                                     | yes      | yes        |
| `checksum`     | string                                                      | yes      | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this document record before approval or export.

## Cohort

Group class or learning cohort.

| Field                 | Type                                                  | Required | Restricted |
| --------------------- | ----------------------------------------------------- | -------- | ---------- |
| `name`                | string                                                | yes      | no         |
| `subject`             | string                                                | yes      | no         |
| `yearLevels`          | strings                                               | yes      | no         |
| `capacity`            | number                                                | yes      | no         |
| `minimumEnrollment`   | number                                                | yes      | no         |
| `tutorIds`            | ids                                                   | yes      | no         |
| `roomId`              | id                                                    | no       | no         |
| `startsAt`            | date                                                  | yes      | no         |
| `endsAt`              | date                                                  | no       | no         |
| `status`              | choice: forming, active, paused, completed, cancelled | yes      | no         |
| `pricePerLessonCents` | money                                                 | yes      | no         |
| `notes`               | string                                                | no       | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this cohort before approval or export.

## Cohort Enrollment

Student membership in a cohort.

| Field              | Type                                                  | Required | Restricted |
| ------------------ | ----------------------------------------------------- | -------- | ---------- |
| `cohortId`         | id                                                    | yes      | no         |
| `studentId`        | id                                                    | yes      | no         |
| `joinedAt`         | date                                                  | yes      | no         |
| `leftAt`           | date                                                  | no       | no         |
| `status`           | choice: invited, active, paused, withdrawn, completed | yes      | no         |
| `packageId`        | id                                                    | no       | no         |
| `discountId`       | id                                                    | no       | no         |
| `attendanceTarget` | number                                                | yes      | no         |
| `notes`            | string                                                | no       | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this cohort enrollment before approval or export.

## Online Session

Secure online lesson session metadata.

| Field              | Type                                       | Required | Restricted |
| ------------------ | ------------------------------------------ | -------- | ---------- |
| `lessonId`         | id                                         | yes      | no         |
| `provider`         | choice: internal, zoom, teams, meet, other | yes      | no         |
| `joinUrl`          | url                                        | yes      | no         |
| `hostUrl`          | url                                        | no       | yes        |
| `meetingCode`      | string                                     | no       | no         |
| `passcodeHint`     | string                                     | no       | yes        |
| `opensAt`          | date                                       | yes      | no         |
| `closesAt`         | date                                       | yes      | no         |
| `recordingAllowed` | boolean                                    | yes      | no         |
| `attendanceSync`   | boolean                                    | yes      | no         |
| `status`           | choice: scheduled, open, ended, cancelled  | yes      | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this online session before approval or export.

## Report Definition

Saved report configuration.

| Field         | Type                                                                   | Required | Restricted |
| ------------- | ---------------------------------------------------------------------- | -------- | ---------- |
| `name`        | string                                                                 | yes      | no         |
| `category`    | choice: learning, attendance, finance, payroll, operations, compliance | yes      | no         |
| `description` | string                                                                 | yes      | no         |
| `columns`     | strings                                                                | yes      | no         |
| `filters`     | strings                                                                | no       | no         |
| `groupBy`     | strings                                                                | no       | no         |
| `sortBy`      | strings                                                                | no       | no         |
| `format`      | choice: screen, csv, json                                              | yes      | no         |
| `ownerId`     | id                                                                     | yes      | no         |
| `shared`      | boolean                                                                | yes      | no         |
| `schedule`    | string                                                                 | no       | no         |
| `active`      | boolean                                                                | yes      | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this report definition before approval or export.

## Import Job

Validated data import job.

| Field          | Type                                                                         | Required | Restricted |
| -------------- | ---------------------------------------------------------------------------- | -------- | ---------- |
| `fileName`     | string                                                                       | yes      | no         |
| `entityType`   | string                                                                       | yes      | no         |
| `startedAt`    | date                                                                         | yes      | no         |
| `completedAt`  | date                                                                         | no       | no         |
| `status`       | choice: uploaded, validating, ready, importing, completed, failed, cancelled | yes      | no         |
| `rowCount`     | number                                                                       | yes      | no         |
| `validCount`   | number                                                                       | yes      | no         |
| `errorCount`   | number                                                                       | yes      | no         |
| `warningCount` | number                                                                       | yes      | no         |
| `errors`       | strings                                                                      | no       | no         |
| `createdIds`   | ids                                                                          | no       | no         |
| `actorId`      | id                                                                           | yes      | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this import job before approval or export.

## Undo Record

Reversible local mutation record.

| Field         | Type                                        | Required | Restricted |
| ------------- | ------------------------------------------- | -------- | ---------- |
| `actorId`     | id                                          | yes      | no         |
| `action`      | string                                      | yes      | no         |
| `entityType`  | string                                      | yes      | no         |
| `entityId`    | id                                          | yes      | no         |
| `beforeJson`  | string                                      | no       | yes        |
| `afterJson`   | string                                      | yes      | yes        |
| `createdAt`   | date                                        | yes      | no         |
| `expiresAt`   | date                                        | yes      | no         |
| `undoneAt`    | date                                        | no       | no         |
| `undoActorId` | id                                          | no       | no         |
| `status`      | choice: available, undone, expired, blocked | yes      | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this undo record before approval or export.

## Role Definition

Local simulation role.

| Field            | Type                                                | Required | Restricted |
| ---------------- | --------------------------------------------------- | -------- | ---------- |
| `name`           | string                                              | yes      | no         |
| `description`    | string                                              | yes      | no         |
| `permissionKeys` | strings                                             | yes      | no         |
| `scope`          | choice: workspace, assigned-students, self, billing | yes      | no         |
| `system`         | boolean                                             | yes      | no         |
| `active`         | boolean                                             | yes      | no         |
| `createdAt`      | date                                                | yes      | no         |
| `updatedAt`      | date                                                | yes      | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this role definition before approval or export.

## Permission Grant

Role assignment and scope.

| Field           | Type                             | Required | Restricted |
| --------------- | -------------------------------- | -------- | ---------- |
| `principalId`   | id                               | yes      | no         |
| `principalType` | choice: user, guardian, tutor    | yes      | no         |
| `roleId`        | id                               | yes      | no         |
| `scopeIds`      | ids                              | no       | no         |
| `grantedAt`     | date                             | yes      | no         |
| `expiresAt`     | date                             | no       | no         |
| `grantedBy`     | id                               | yes      | no         |
| `status`        | choice: active, expired, revoked | yes      | no         |
| `revokedAt`     | date                             | no       | no         |
| `reason`        | string                           | no       | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this permission grant before approval or export.

## Help Article

Searchable in-product help content.

| Field       | Type    | Required | Restricted |
| ----------- | ------- | -------- | ---------- |
| `slug`      | string  | yes      | no         |
| `title`     | string  | yes      | no         |
| `summary`   | string  | yes      | no         |
| `body`      | string  | yes      | no         |
| `category`  | string  | yes      | no         |
| `keywords`  | strings | yes      | no         |
| `audience`  | strings | yes      | no         |
| `order`     | number  | yes      | no         |
| `published` | boolean | yes      | no         |
| `updatedAt` | date    | yes      | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this help article before approval or export.

## Onboarding Progress

User onboarding checklist progress.

| Field               | Type    | Required | Restricted |
| ------------------- | ------- | -------- | ---------- |
| `principalId`       | id      | yes      | no         |
| `role`              | string  | yes      | no         |
| `stepKeys`          | strings | yes      | no         |
| `completedStepKeys` | strings | yes      | no         |
| `startedAt`         | date    | yes      | no         |
| `completedAt`       | date    | no       | no         |
| `dismissedAt`       | date    | no       | no         |
| `version`           | number  | yes      | no         |
| `lastViewedAt`      | date    | yes      | no         |

Operational review: confirm ownership, linked-record integrity, appropriate access scope, and the transition rules for this onboarding progress before approval or export.

## Generation and review

Run `node scripts/generate-operations.mjs` after changing the catalog, then run formatting, type checking, tests, and the repository verification script. Generated artifacts are checked in so reviewers can inspect the complete type and UI contracts without running generation.

Generation reduces drift; it does not replace policy review. New sensitive fields must be marked restricted, financial changes need conservation or balance rules, and state transitions need tests before release.
