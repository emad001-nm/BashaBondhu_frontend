# BashaBondhu Admin Frontend

React, TypeScript and Vite admin workspace. Set `VITE_API_BASE_URL` in `.env` (see `.env.example`), start the backend, then run `npm install` and `npm run dev`.

## Local and production configuration

For local work, keep the API URL in the ignored `.env.local` file (the current example is in `.env.example`) and run `npm run dev`. For a production build, copy `.env.production.example` to the ignored `.env.production`, set `VITE_API_BASE_URL` to the deployed API base URL, and run `npm run build`. Vite embeds this URL in the static bundle, so never put API secrets in frontend environment files.

## Deploy on Vercel

Import the frontend GitHub repository into Vercel. If this is the standalone frontend repository, leave Root Directory as `./`; if it is inside a monorepo, select `BashaBondhu_frontend`. The checked-in `vercel.json` builds Vite's `dist` folder and rewrites deep links to `index.html`. Set `VITE_API_BASE_URL` to the Railway API URL ending in `/api/v1`; it is public client configuration, so do not put credentials or secrets there. Add the Vercel production and preview origins to the Railway API's `CORS_ALLOWED_ORIGINS`.

Implemented screens:

- Administrator sign-in and role gate.
- Admin overview with a responsive welcome header, dashboard tabs, review queue and live account/catalogue totals.
- User directory with search, role/status filters and pagination.
- Account status changes with a reason and confirmation dialog.
- Read-only paginated audit history.
- Customer sign-in and registration using the customer auth endpoints.
- Customer home dashboard with account summary, searchable live service catalogue and booking-history empty states.
- Dedicated manager-management screen with category, division and permission assignments.
- Quotation review workspace with acceptance, expiry and complaint summaries, policy controls, reference/status filters and service-baseline price flags.
- Payment review workspace with cash-after-service entries, unpaid booking totals, status history, callback duplicate visibility and append-only reconciliation notes. Card and mobile-wallet gateways remain unconnected until credentials and callback verification are configured.
- Commission workspace with effective-dated platform, service and provider rule versions, explicit calculation policy, earnings report and immutable commission ledger.
- Payout workspace with provider balance review, masked payout information verification, audited decisions and payout history.
- Refund workspace with refund evidence preview, dispute/evidence review notes, guarded status transitions and audited execution references.
- Review workspace with policy-referenced hide/restore actions, report investigation, provider-response moderation, internal notes and immutable customer ratings/text.
- Complaint and dispute workspace with handler assignment, evidence preview, booking/payment context, case history and reasoned final decisions.
- Warranty workspace with effective service policies, customer claim review and reasoned claim decisions.
- Coupon workspace with discount rules, minimum booking amount, usage caps, service/location eligibility and campaign dates.
- Notification workspace with announcements, event/channel rules, message templates and delivery status records.
- Booking detail review includes audited before/after service evidence previews. Booking and quotation administrative changes require a reason and are recorded in backend audit history.

The client gate is only for navigation. The backend enforces admin access on every admin endpoint. Customer review/report submission and provider response submission are not yet connected, so this workspace may show no records until those flows are added. Recent-review activity signals are investigative prompts only; admins make and record all moderation decisions.
# Support management

The Admin sidebar’s Support management page includes the ticket queue, searchable status filters, ticket details and history, agent assignment, status updates, escalation, editable ticket categories and response priorities, and agent resolution metrics. The page is responsive and follows the workspace’s light/dark theme settings. Ticket data comes from the backend; no demo records are shown when the queue is empty.

# Reports and analytics

The Admin Reports page requests role, booking, finance, service-area and provider metrics from the backend for a selected date range, location and service. It exports the returned report snapshot as CSV. PDF export is not available yet.

# Audit log

The read-only Admin audit log supports filtering by actor, role, action, entity, record ID and date range. Each row shows the recorded before/after values, request IP and timestamp, with a detail view for the stored User-Agent. Fields absent from older log entries are shown as unavailable.

# System settings

The Admin System settings page edits platform identity/contact details, logo URL, locale defaults, booking and provider policies, maintenance flag, and legal text. Every save requires a reason and is audited. Commission and notification options link to their dedicated pages. Gateway secrets are never shown or edited in this ordinary settings screen.

# Roles and permissions

The Admin Roles & permissions page creates and edits custom roles, selects permission grants, assigns roles to existing users, and shows each role’s audit history. Role changes and user assignments require a reason. The sidebar hides sections a signed-in user cannot use, while backend permission checks remain authoritative.
