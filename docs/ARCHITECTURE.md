# Architecture

## Shape

Classfolio is a client-side modular monolith. Routes compose page-level use cases; pages consume a single typed application context; the context coordinates a reducer and a storage repository; pure domain functions own calculations and validation. Dependencies point inward: UI may use domain logic, while domain code knows nothing about React or browser storage.

## State and persistence

`AppProvider` loads once, exposes immutable reducer actions, and debounces writes. `LocalRepository` clones values at boundaries so callers cannot mutate its memory accidentally. A schema-version and structural guard protect startup/import. Storage failures become `RepositoryError` messages visible to the user. The reducer centralizes upsert/remove/settings behavior and prepends bounded audit events.

The single-document approach is deliberate for a small offline demo: operations are atomic at the localStorage level, backup is simple, and no relational synchronization layer is needed. It is not appropriate for concurrent multi-user production traffic.

## Domain design

Money is represented as integer minor units to avoid floating-point currency drift. Times are ISO strings at persistence boundaries and `Date` objects only during calculation. Package availability is purchased minus used minus reserved, capped at zero. Invoice status is derived from balance, payments, due date, and explicit draft/void states. Assessment averages use positive weights only.

Conflict detection is a pure function. It rejects overlapping tutor, student, and physical room bookings and room over-capacity. Tutor availability and subject mismatch are warnings so an administrator can intentionally override them. Invalid intervals fail before overlap checks.

## UI design

The fixed desktop shell becomes an off-canvas mobile navigation. Semantic headings, labels, tables, dialogs, status regions, focus rings, reduced-motion handling, and a skip link support accessibility. Reusable primitives keep badges, fields, errors, empty states, loading, metrics, and dialogs coherent without introducing a component framework.

## Failure handling

- startup storage failure: blocking recovery state with reset
- save failure: persistent alert while in-memory work remains visible
- invalid import: rejected without replacing current records
- invalid forms: inline field errors or disabled unsafe submission
- scheduling conflicts: hard errors block save; warnings explain risk
- missing linked records: fallback labels instead of render crashes
- empty filters/dates: task-specific empty states

## Production evolution

Introduce an authenticated API and relational database behind the repository interface. Add role/tenant authorization, optimistic concurrency, server validation, background jobs, idempotent billing, immutable audit storage, encrypted backups, observability, and tested migrations. Keep pure domain modules shared where policy permits; replace local IDs and browser persistence at the boundary.
