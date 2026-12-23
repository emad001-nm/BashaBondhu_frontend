# BashaBondhu Admin Frontend

React, TypeScript and Vite admin workspace. Set `VITE_API_BASE_URL` in `.env` (see `.env.example`), start the backend, then run `npm install` and `npm run dev`.

Implemented screens:

- Administrator sign-in and role gate.
- Admin overview with a responsive welcome header, dashboard tabs, review queue and live account/catalogue totals.
- User directory with search, role/status filters and pagination.
- Account status changes with a reason and confirmation dialog.
- Read-only paginated audit history.
- Customer sign-in and registration using the customer auth endpoints.
- Customer home dashboard with account summary, searchable live service catalogue and booking-history empty states.
- Dedicated manager-management screen with category, division and permission assignments.

The client gate is only for navigation. The backend enforces admin access on every admin endpoint. This frontend slice does not yet include the remaining admin workspaces from the specification (verification, roles/permissions, locations, services CRUD, booking/finance, disputes, support, reports and settings).
