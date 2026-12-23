# Pro Brush Manager

A phone-first Next.js demonstration for ProBrush Painters. Use fictional details only. Pricing, booking, payments and decisions about contacting customers stay with the contractor.

## Local preview

Use Node.js 22 LTS with npm. Run `npm ci` (or `npm install`) and `npm run dev`, then open [localhost](http://localhost:3000). No secrets or services are required. Stop the dev server before running a production build in the same directory.

For production, run `npm run build`, then `npm start`. For code checks, run `npm run lint`, `npm run typecheck` and `npm test`. For browser tests, start the app, run `npx playwright install chromium` once, then `npm run browser`. Set BASE_URL or CHROME_BIN to use a different local server or Chromium executable.

## Using the prototype

Start at Today. Quick review opens the contact picker where available. Otherwise tap Send as SMS and select the recipient in Messages. No job, customer or price is required. Save for later keeps one review draft in this tab until refresh. Tap Demo for a guided walkthrough, simulated enquiry or reset. More contains reports, templates and business settings. On desktop the sidebar also provides shortcuts.

The App Router serves the management app at / and a public demonstration at /review. Hash navigation keeps one client session. No records are written to a server or browser database. Refresh restores fictional examples. The manifest supports standalone launch where available. There is no offline cache. An open tab can continue working offline until closed or reloaded.

[Client walkthrough](DEMO_GUIDE.md) · [Phone tests](PHONE_TESTING.md) · [Deployment](VERCEL_DEPLOYMENT.md) · [Status](PROJECT_STATUS.md) · [Future integrations](FUTURE_INTEGRATIONS.md)
