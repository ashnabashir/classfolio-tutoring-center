# Security and submission checklist

## Before submission

- [ ] Run `npm ci` from the lockfile on a clean machine.
- [ ] Run `npm run check`; retain exact output.
- [ ] Run `npm run scan`; manually review every finding.
- [ ] Run `npm run verify`; confirm author email ends in `example.invalid`.
- [ ] Confirm no `.env`, private key, credential, token, real PII, or copied proprietary asset exists.
- [ ] Confirm seed emails use `.invalid` and phone/address/payment values are fictional.
- [ ] Confirm `node_modules`, `dist`, coverage, caches, and editor state are untracked.
- [ ] Review `git log --stat` and `git status --short`.
- [ ] Complete and sign the ownership declaration if required.
- [ ] Build the archive with `npm run zip` and inspect its contents.

## Runtime limitations

- Browser storage is readable by scripts running on the same origin; do not enter real student data.
- There is no authentication, authorization, server enforcement, encryption, or tamper-proof audit.
- Backup files are plain JSON and should be treated as sensitive if real data is ever entered.
- CSV/JSON exports are initiated locally and are not uploaded by the app.
- Dependencies should be monitored and lockfile updates reviewed in any maintained deployment.

## Repository hygiene

The intended archive includes `.git` to preserve authorship history, but excludes dependencies and generated output. No remote is configured by the project setup. The archive script refuses to include common secret files and writes the zip outside the project root.
