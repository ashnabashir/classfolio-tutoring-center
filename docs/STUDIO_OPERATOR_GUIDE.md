# Studio operator guide

This guide covers the hand-authored Studio workspace and its supporting domain services. The workspace is a browser-local simulation intended for evaluation, training, and workflow design. It does not replace a production identity provider, payment processor, document store, video provider, or safeguarding procedure.

## Data and persistence

Studio records are saved under a separate versioned browser key. Creating, editing, deleting, importing, and resetting records goes through `StudioRepository`.

The repository validates:

- the schema version and update timestamp;
- the presence and uniqueness of record identifiers;
- collection shape;
- admission event references;
- resource reservation references; and
- online session lesson references.

Multi-record operations use a transaction. A candidate stage change, for example, updates the candidate and appends its event in one commit. A failed validation or storage write leaves the previous snapshot unchanged.

Use **Reset workspace** only when demonstration data can be discarded. The action asks for confirmation and clears all Studio collections. It does not clear the original Classfolio demo workspace.

## Admissions and enrollment

Create an enquiry from **Studio workspace → Admissions → New admission**.

Capture only the minimum details needed for screening:

1. student and guardian names;
2. a valid guardian contact route;
3. year level;
4. requested subjects; and
5. enquiry source.

An enquiry can move to screening after basic validation. Screening can move to assessment only after a useful support summary exists. An offer requires required tasks and assessment evidence to be complete. Enrollment requires all mandatory consents and identity evidence.

Waitlist, decline, and withdrawal outcomes require a meaningful reason. The reason is retained as a private pipeline note. Do not put passwords, payment card information, diagnoses, or irrelevant protected information in notes.

Consent is versioned and tied to the guardian who can grant or withdraw it. Withdrawing consent does not erase the history. It records the withdrawal time and prevents the consent from being treated as current.

## Learning plans and support

A learning plan must contain:

- at least one strength;
- at least one identified need;
- at least one measurable goal;
- a future review date; and
- an accountable owner.

Goal evidence records a value, unit, source, date, and author. Progress is calculated from the latest evidence relative to baseline and target. A decreasing target is supported. A goal becomes achieved when evidence reaches the target in the intended direction.

Accommodations should state a practical classroom adjustment rather than a diagnosis. Active accommodations warn when assigned tutors have not acknowledged them. Acknowledgement is limited to assigned tutors.

Interventions record rationale, strategy, frequency, owner, review date, delivered sessions, student response, and outcome. Completed interventions require an outcome. Active interventions warn when review is overdue.

Plan activation validates every linked goal, accommodation, and intervention. Linked records must belong to the same student. A replacement plan uses the next sequential version and preserves the superseded plan.

## Tutor recruitment and compliance

Tutor applications progress through application, screening, interview, checks, offer, and hire.

Before interview, record availability. Before checks, record structured interview scoring. A safeguarding score below the configured minimum blocks progression. Before offer, confirm:

- identity;
- background check;
- right to work;
- safeguarding training; and
- two satisfactory references.

Credentials include issue, expiry, verification, and verifier details. Expired credentials cannot be treated as current. Compliance checks also identify credentials expiring within 60 days.

Tutor skills are bounded by subject and year range. Substitution ranking considers verified skill, full-session availability, current credentials, conflicts, exclusions, student continuity, workload, and travel.

## Rooms, resources, and schedule exceptions

Room and resource reservations validate:

- active status;
- capacity and quantity;
- required features;
- operating hours;
- maintenance windows;
- reservation overlap; and
- turnaround buffers.

Resources can represent rooms, devices, book sets, sensory equipment, science kits, or other shared inventory.

A schedule exception targets the center, room, tutor, student, or cohort. Tutor unavailability marks affected sessions as needing a substitute. Remote-only exceptions remove room assignment and switch delivery. Closures cancel affected sessions.

Waitlist ranking uses suitability and time waiting. It does not use protected traits. A place must match subject, year, weekday, time window, delivery preference, price limit, capacity, and conflict rules. Offers have a bounded response window and reserve one place.

Cohorts enforce minimum and maximum size, tutor and subject consistency, and linked session existence. Online sessions require separate HTTPS attendee and host URLs. Recording requires consent for every attending student.

## Lesson delivery and homework

A ready lesson plan requires measurable objectives, success criteria, activities, materials, assessment, and accommodation coverage.

The combined activity duration cannot exceed the lesson duration. Under-planned lessons receive a warning. Every referenced material must exist. Operators should record license and accessible-format information.

Reflection is available after delivery. It records each objective outcome, successful practice, a next adjustment, and follow-up.

Homework requires clear instructions, assigned students, a future due date, a reasonable time estimate, and available materials. Feedback identifies a specific strength and practical next step. A score always requires a positive maximum and must fall within that maximum.

## Guardian portal and communications

Portal grants are scoped by guardian, student, permission, status, verification, and expiry. A guardian linked to one student cannot view another student's records.

Messages enforce recipient scope before delivery. Safeguarding content is rejected from ordinary message threads and must be moved to the restricted case workflow.

Delivery planning respects:

- enabled channels;
- blocked senders;
- quiet hours;
- urgent-message override; and
- portal fallback.

Templates report unresolved variables instead of sending incomplete content. Avoid placing confidential host links or protected case information in templates.

## Packages, invoices, and refunds

Package availability equals purchased and transferred-in credits minus transferred-out, consumed, reserved, and frozen credits.

The ledger rejects:

- duplicate references;
- negative availability;
- releasing unreserved credits;
- unfreezing unfrozen credits; and
- incorrect running balances.

Credit transfers are atomic linked transactions. They require a positive amount, sufficient availability, transfer-enabled policy, different accounts, the same guardian scope, and an unused reference.

A freeze cannot overlap an existing freeze or exceed the remaining allowance. Approval extends package expiry by the approved freeze duration.

Invoice totals apply line discounts before tax. Captured payments minus refunds determine invoice balance and status. Duplicate payment references are rejected. Refunds cannot exceed the unrefunded captured amount and require a meaningful reason.

## Contracts, timesheets, payroll, and expenses

Active contracts require signatures, currency, dates, and rate rules. Historical rate rules are versioned with effective dates.

Rate resolution prefers the most specific applicable subject and delivery rule. Ambiguous equally specific rules are rejected. Work outside the contract period is rejected.

Payroll accepts only approved work entries and approved adjustments. Teaching, planning, administration, meetings, cancellations, and travel can use separate rates and minimum payable durations.

Expenses validate amount, tax, currency, receipt threshold, and approval. Budget position includes submitted, approved, and paid expenses in the period while excluding drafts and void records. Warning and exceeded states are calculated independently.

## Safeguarding and incidents

Software does not replace emergency action. If anyone is in immediate danger, follow the center's emergency procedure first.

A safeguarding concern records a factual account, reporter, student, source, lead, risk, actions, review date, and access history. Immediate danger requires documented escalation. Critical concerns should be reviewed within one hour.

Access requires an allowed role and a specific purpose. Every successful access appends a timestamped access entry.

Closure is available only after monitoring or referral. Non-note actions must be complete and the closure rationale must be detailed.

Incidents record occurrence, report time, location, severity, people, facts, immediate actions, ownership, notification, and review. Major and critical incidents prompt guardian-notification evidence. Closed incidents require a case review.

## Reports, imports, approvals, and backups

Report execution applies row scope and column permission before projection. Restricted columns cannot be exported to CSV. Row limits prevent accidental unbounded exports.

Import preview transforms values, reports field errors, and detects duplicate external keys. Reject-all mode commits nothing if any row is invalid. Accept-valid mode exposes valid and invalid rows separately.

Permission grants are deny-by-default and evaluate principal, resource, action, scope, effective date, expiry, and revocation.

Approvals reject self-approval and changed payload hashes. A decision requires the configured role and a meaningful reason.

Guarded undo works only inside the undo window when the current record still equals the audited after-state. Irreversible, expired, changed, and previously reversed actions are blocked.

Backup validation checks product, schema version, timestamp, creator, checksum, collection shape, and declared counts before restore.

## Help, onboarding, and accessibility

Help search is role-aware and ranks title matches above body matches. Published articles should use plain language, current routes, and keyboard instructions.

Onboarding progress is calculated from role-specific steps. Required safety steps cannot be dismissed as a path to completion.

Accessibility preferences map to stable reduced-motion, contrast, text-size, screen-reader, and keyboard-hint attributes. Operators should still test workflows with keyboard-only navigation, browser zoom, and a screen reader.

## Production boundaries

Before production use, replace browser-local simulation with:

- authenticated server-side authorization;
- encrypted database and object storage;
- malware scanning for uploads;
- transactional payment and payroll integrations;
- email and SMS delivery providers;
- secure video-session provisioning;
- immutable security audit storage;
- monitored backups and tested restoration; and
- jurisdiction-specific privacy, retention, tax, employment, and safeguarding review.
