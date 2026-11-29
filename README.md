# Classfolio

Classfolio is a fictional tutoring-center operations workspace built with React, Vite, and strict TypeScript. It brings scheduling, attendance, learning records, lesson credits, tutor pay, and billing into one responsive interface. All data is fictional and persisted only in the current browser.

## Features

- Dashboard with lessons, balances, low-credit alerts, and audit events
- Student, guardian, and tutor records with validated create/edit flows
- Timetable with tutor, student, room, capacity, subject, and availability checks
- Attendance, weighted gradebook, and learning profiles
- Packages that distinguish used, reserved, and available credits
- Timesheets, pay calculations, approval workflow, invoices, and CSV reports
- Settings, JSON backup/restore, safe demo reset, and audit history
- Operations center covering admissions, learning plans, compliance, rooms,
  recurrence, substitutions, waitlists, lesson delivery, rubrics, credit
  ledgers, refunds, contracts, payroll, messaging, safeguarding, cohorts,
  online sessions, permissions, imports, and undo workflows
- Sixty typed operational models with shared runtime schemas, privacy-aware
  form metadata, normalization, cross-field validation, audit redaction, local
  permissions, optimistic updates, and guarded undo
- Responsive, accessible UI with loading, error, and empty states

## Quick start

Requires Node.js 20.19+ or 22.12+ and npm.

```bash
npm install
npm run dev
```

No environment variables, credentials, database, or external service are required.

## Quality commands

```bash
npm run lint       # oxlint
npm run typecheck  # TypeScript
npm test           # domain and repository tests
npm run build      # production bundle
npm run check      # all quality gates
npm run loc        # first-party LOC report
npm run scan       # heuristic secret/PII scan
npm run verify     # repository checks
npm run zip        # submission archive, including .git
npm run format     # format first-party source and docs
npm run generate:operations # regenerate models, schemas, forms, and reference
```

## Data and privacy

The app writes one versioned JSON document to localStorage under `classfolio.data.v1`. The repository validates imported data, clones read/write values, and surfaces storage errors. Export and import are explicit. There is no authentication or server because this is a portfolio demonstration, not a production student-record system.

All names, addresses, contact details, schools, references, and identifiers are invented. The `.invalid` domain and reserved 555-style numbers prevent accidental contact.

## Project map

- `src/app`: application state and persistence orchestration
- `src/components`: layout and reusable accessible primitives
- `src/data`: local repository and fictional seed
- `src/domain`: types, validation, calculations, conflict detection, and the
  extended operations catalog/store
- `src/pages`: routed product areas
- `docs`: architecture, model, interview, and submission notes
- `scripts`: LOC, scan, verification, and archive tools

See `docs/ARCHITECTURE.md`, `docs/DATA_MODEL.md`, and
`docs/OPERATIONS_REFERENCE.md` for deeper detail.

## Scope boundary

Production use would require authenticated roles, a transactional server/database, tenant isolation, encryption, immutable server-side auditing, backups, retention policy, and jurisdiction-specific student privacy review.
