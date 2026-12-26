# Customer experience scope

## Product audience

The platform serves residential customers and office/commercial property owners looking for home and property services. The service network includes electricians, plumbers, AC and appliance technicians, cleaners, pest-control professionals, carpenters, painters and general maintenance professionals. Regional managers, support agents and platform administrators operate the service; they use role-specific workspaces rather than customer screens.

## Access model

The platform has six primary roles: `CUSTOMER`, `PROVIDER`, `SERVICE_MANAGER`, `REGIONAL_OPERATOR`, `SUPPORT_AGENT` and `ADMIN`. The shared sign-in resolves the destination from the authenticated role. Customer routes require a customer session; public discovery can be browsed before sign-in, while booking and account actions require authentication. Backend authorization remains authoritative.

## Customer experience requirements

- Responsive public home, service catalogue, service details and location-aware discovery.
- Customer account with overview, bookings, addresses, saved providers, quotations, payments/invoices, reviews, reminders, complaints/disputes, support, notifications, profile and security.
- Booking flow: select service, describe the work, choose an address and time, choose booking or quotation, review the price/terms, then confirm.
- Show only active services covered by the selected location. Present verification, warranty and price claims only when backed by platform records.
- Protect provider identity documents, private contact details and internal verification information from public responses.

## Current delivery

The public home at `/` is connected to the active category, location and service catalogue endpoints. Service search asks for a division (and optionally a district) before returning location-filtered services. `/customer` remains the signed-in workspace with service browsing and booking requests. The complete customer dashboard modules listed above are the product scope; screens must be connected to their own backend endpoints before they display account or financial records. Do not use sample providers, reviews, transactions or booking totals as real platform data.

## Design direction

Use clear service language, calm navy and teal colors, generous readable spacing, consistent controls and layouts that adapt to phone, tablet and desktop widths. Keep the customer journey visible, avoid decorative copy that repeats the same promise, and use meaningful empty/error states when data is unavailable.
