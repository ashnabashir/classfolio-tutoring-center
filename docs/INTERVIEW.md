# Interview talking points

## Product decisions

1. Reserved credits prevent a package from appearing spendable after future lessons have claimed capacity.
2. Effective invoice status is calculated, avoiding stale “sent” labels after payment or due date changes.
3. Scheduling warnings and errors differ: collisions are impossible states, while availability can be overridden by an administrator.
4. Local persistence keeps the demonstration zero-setup but the repository boundary makes replacement practical.
5. Financial values use cents and payroll uses minute-level proration.

## Technical walkthrough

Start with `domain/types.ts` for language and boundaries, then `domain/logic.ts` for policy. Show `data/repository.ts` for persistence and reducer behavior, `AppContext.tsx` for orchestration, then one schedule and one billing page. Finish with tests that cover conflict combinations, money, weights, package caps, CSV escaping, import safety, and reducer auditing.

## Trade-offs to discuss

- A single JSON document is simpler and atomic locally but unsuitable for concurrent edits or large data.
- Embedded invoice lines/payments preserve invoice context but production payments need immutable ledgers and idempotency.
- Browser-local audit is useful UX evidence, not tamper-proof compliance evidence.
- Native controls maximize accessibility and robustness; a production calendar might use virtualization and richer drag/drop after keyboard parity is designed.
- Seed dates are relative for demo usefulness, which sacrifices snapshot reproducibility in visual tests.

## Next increments

Role-based portals, recurring-lesson expansion, credit reservation transactions, invoice PDF generation, notification queues, server-side reports, timezone-aware recurrence, optimistic concurrency, import migrations, and end-to-end accessibility checks.
