# Implementation checklist
- [x] Reference review and brand palette
- [x] Session data, manual pricing and reminders
- [x] Dashboard, customers, jobs and calendar
- [x] Reviews, messaging and phone controls
- [x] Reporting, tour and settings
- [x] Layout review, tests, production build and handoff

## Scope

The Next.js prototype runs locally without credentials. A new session contains 25 fictional customers and 40 jobs and enquiries. The browser owns the working state. Website submissions, marketing data, reviews and booking events are examples. No Vercel deployment or live integration was performed.

## Checks and limits

- TypeScript, lint, logic checks and the Next.js production build passed. The public review page is generated separately from the management interface.
- Chromium screenshots covered the dashboard, directory, enquiry, customer, jobs, quotation, follow-ups, review draft, QR, calendar, reports and settings. Width checks covered 320, 360, 375, 390, 412, 430, 768, 1024 and 1440 pixels.
- Call and SMS use the selected customer’s valid phone number. Browser tests inspect draft links without launching messaging applications. Native contact selection, app handoff, QR scanning, installation and real-device keyboard behaviour still need phone checks.
- Reports are for demonstration. Each job has one current quote and one cumulative payment snapshot. Revision events remain in job history. Declines use the enquiry cohort. A revised quote can change a previous period’s totals. Use a dated ledger before relying on this for accounts.
- No background reminders, persistent storage, authentication or automatic review submissions. The normal review link opens Google. A refreshed or discarded tab loses edits. Use fictional data only.
- Playwright coverage includes the production preview, including the guided tour, calendar changes, customer forms, manual quote lifecycle, review flow, report export, phone safeguards and responsive layouts.
