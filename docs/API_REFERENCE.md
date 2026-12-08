# StaySphere REST API Reference

Base URL: `/api` (proxied from Vite `:5173` to Express `:4000`).  
Authentication: `httpOnly` signed JWT cookie (`staysphere_token`) or `Authorization: Bearer <token>`.

## Health & Public
- `GET /api/health` — API health and database connectivity check
- `GET /api/public/rooms` — Hostel blocks, floors, and rooms for registration

## Authentication (`/api/auth`)
- `GET /api/auth/demo-accounts` — Returns synthetic dev credentials when `ENABLE_DEMO_ACCOUNTS=true`
- `POST /api/auth/login` — Rate-limited login (`{ email, password, expectedRole? }`)
- `POST /api/auth/register` — Student registration and profile setup
- `POST /api/auth/logout` — Clears session cookie
- `GET /api/auth/me` — Current user session + OOP polymorphic permissions
- `PATCH /api/auth/profile` — Update student bio, dietary preference, notification/motion prefs
- `POST /api/auth/reset-password` — Change password with current password verification

## Dashboards (`/api/dashboard`)
- `GET /api/dashboard/student` (`STUDENT`) — Aggregated student overview
- `GET /api/dashboard/admin` (`ADMIN`) — Admin KPIs, pending items, audit log preview
- `GET /api/dashboard/staff` (`STAFF | ADMIN`) — Assigned maintenance tickets & ready parcels

## FairQueue Laundry (`/api/laundry`)
- `GET /api/laundry/machines` — Machines + FIFO positioned queues + wait estimates
- `POST /api/laundry/machines/:id/join` (`STUDENT`) — Transactional FIFO join with duplicate protection
- `POST /api/laundry/entries/:id/cancel` — Cancel entry & promote next FIFO resident
- `POST /api/laundry/entries/:id/complete` — Finish active cycle & promote next FIFO resident
- `POST /api/laundry/machines/:id/report-fault` — Creates `LAUNDRY` complaint ticket
- `POST /api/laundry/machines` (`ADMIN`) — Add washing machine
- `PATCH /api/laundry/machines/:id` (`ADMIN`) — Update machine status/cycle/grace rules
- `POST /api/laundry/entries/:id/admin-action` (`ADMIN`) — `COMPLETED | NO_SHOW | REMOVED_BY_ADMIN`

## Facility Discovery & Booking (`/api/facilities`)
- `GET /api/facilities` — Facilities with 7-day utilization %
- `GET /api/facilities/:id/slots?date=YYYY-MM-DD` — Hourly availability matrix
- `GET /api/facilities/bookings/list` — Student's bookings or all bookings (`ADMIN`)
- `POST /api/facilities/bookings` — Transactional conflict-free reservation
- `POST /api/facilities/bookings/:id/cancel` — Cancel booking
- `PATCH /api/facilities/bookings/:id/status` (`ADMIN`) — Approve/cancel/complete
- `POST /api/facilities`, `PATCH /api/facilities/:id` (`ADMIN`) — Configure facilities

## HostelPulse Complaints (`/api/complaints`)
- `GET /api/complaints` — Scoped by role (own / assigned / all) + FP stats summary
- `POST /api/complaints` — Multipart form with optional image upload (`image/jpeg, png, webp` <= 3MB)
- `PATCH /api/complaints/:id` (`ADMIN | STAFF`) — Update status/priority/staff/notes with transition validation
- `POST /api/complaints/:id/rate` — Student 1–5 rating on `RESOLVED` tickets
- `POST /api/complaints/escalate-overdue` (`ADMIN`) — SLA overdue escalation sweep

## Parcels & Shared Resources
- `GET /api/parcels`, `POST /api/parcels` (`ADMIN | STAFF`), `PATCH /api/parcels/:id/status`, `POST /api/parcels/:id/confirm-collection` (`STUDENT`)
- `GET /api/resources`, `POST /api/resources` (`ADMIN`), `PATCH /api/resources/:id` (`ADMIN`), `POST /api/resources/:id/report-issue`

## Mess, Lost & Found, Marketplace, Notices
- `GET /api/mess/menu`, `PUT /api/mess/menu` (`ADMIN | STAFF`), `POST /api/mess/attendance` (`STUDENT`), `GET /api/mess/analytics` (`ADMIN | STAFF` — aggregate only), `GET|POST /api/mess/feedback`
- `GET /api/lost-found`, `POST /api/lost-found` (multipart photo), `POST /api/lost-found/:id/claims`, `PATCH /api/lost-found/claims/:claimId` (`ADMIN`), `PATCH /api/lost-found/:id/moderate` (`ADMIN`)
- `GET /api/marketplace`, `POST /api/marketplace`, `PATCH /api/marketplace/:id`
- `GET /api/notices`, `POST /api/notices` (`ADMIN`), `POST /api/notices/:id/acknowledge`, `DELETE /api/notices/:id` (`ADMIN`)

## GreenHostel, Safety, Community, Notifications, Admin
- `GET /api/green/overview`, `POST /api/green/readings` (`ADMIN`), `POST /api/green/eco-reports`, `PATCH /api/green/eco-reports/:id` (`ADMIN | STAFF`), `POST /api/green/challenges`, `POST /api/green/challenges/:id/join`
- `GET /api/safety`, `POST|PATCH /api/safety/contacts` (`ADMIN`), `POST /api/safety/concerns`, `PATCH /api/safety/concerns/:id` (`ADMIN`)
- `GET|POST /api/community/events`, `POST /api/community/events/:id/register`, `GET|POST /api/community/suggestions`, `POST /api/community/suggestions/:id/vote`, `GET|POST /api/community/polls`, `POST /api/community/polls/:id/vote`, `GET /api/community/study-partners`, `PUT /api/community/study-partners/me`
- `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `POST /api/notifications/read-all`, `DELETE /api/notifications/history`, `POST /api/notifications/reminders`, `PATCH /api/notifications/reminders/:id/toggle`, `GET /api/notifications/activity/mine`
- `GET /api/admin/students`, `PATCH /api/admin/students/:id/room`, `GET|POST /api/admin/blocks`, `GET /api/admin/staff`, `GET /api/admin/analytics`, `GET /api/admin/export/:type`, `GET /api/admin/audit-logs`, `GET|PUT /api/admin/settings`
