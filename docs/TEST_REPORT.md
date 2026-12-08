# StaySphere Automated Test Report & Known Limitations

**Test Framework:** Vitest `3.2.7` + Supertest `7.0.0`  
**Test Suite:** [staysphere.test.ts](file:///C:/Users/gnane/.gemini/antigravity/scratch/staysphere/server/tests/staysphere.test.ts)  
**Database:** Live Prisma SQLite (`dev.db`) seeded via [seed.ts](file:///C:/Users/gnane/.gemini/antigravity/scratch/staysphere/server/prisma/seed.ts)  

---

## 1. Test Execution Summary

- **Command Executed:** `npm test` (`vitest run`)
- **Result:** **12 passed (12 total), 0 failed** (Duration: `4.34s` tests / `14.34s` total)

| # | Test Case | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| 1 | Unauthenticated access to `/api/dashboard/student` | Reject with `401 Unauthorized` | Returned `401` | **PASSED** |
| 2 | Invalid student credentials at `/api/auth/login` | Reject with `401 Unauthorized` | Returned `401` | **PASSED** |
| 3 | Student login + wrong portal role enforcement | `403` on Admin tab, `200` on Student tab | Returned `403` then `200` | **PASSED** |
| 4 | Admin login + RBAC blocking student from `/api/admin/students` | `403` for Student, `200` for Admin | Returned `403` then `200` | **PASSED** |
| 5 | FairQueue FIFO join + duplicate entry prevention | First joins `#1`, duplicate `409`, second `#2` | Exact `#1`, `409`, `#2` | **PASSED** |
| 6 | FairQueue cancellation + FIFO promotion + notification | Cancelling `#1` promotes `#2` to `ACTIVE #1` & emits `LAUNDRY` notification | Promoted & notification persisted | **PASSED** |
| 7 | Facility concurrent & overlapping booking protection | Parallel `Promise.all` yields one `201` & one `409`; overlap `409` | `[201, 409]` and `409` | **PASSED** |
| 8 | Complaint overdue SLA escalation & transition guard | Overdue ticket escalated; `RESOLVED -> OPEN` rejected (`400`) | Escalated & `400` returned | **PASSED** |
| 9 | Zod payload validation & XSS sanitization | Short payload rejected (`400`); `<script>` stripped | `400` & script removed | **PASSED** |
| 10 | OOP inheritance & polymorphic dispatch | `getDashboardRoute()` & `canAccessAdminConsole()` vary by subclass | Verified across all 3 classes | **PASSED** |
| 11 | Pure FP calculations (queue, utilization, stats, green, mess) | Deterministic immutable outputs match formulas | Exact numerical assertions passed | **PASSED** |
| 12 | Utility provenance tags & Mess privacy isolation | `VERIFIED_MANUAL`/`DEMO_BASELINE` present; no student emails in mess analytics | Verified | **PASSED** |

---

## 2. Known Limitations

1. **Local Database Engine:** Local execution uses SQLite (`file:./dev.db`) via Prisma ORM because PostgreSQL is not running locally in the development sandbox. A complete PostgreSQL Prisma schema (`server/prisma/postgresql/schema.prisma`) and `docker-compose.yml` are included for Neon/PostgreSQL deployment.
2. **Email / SMS Dispatch:** Password reset requests and in-app notifications are logged in the database (`Notification` and `AuditLog`) rather than sent via an external SMTP or SMS gateway.
3. **Manual Utility Metering:** `UtilityReading` records are entered manually (`VERIFIED_MANUAL`) or seeded as demo baselines (`DEMO_BASELINE`) rather than polled from physical IoT smart meters.
4. **Safety Directory:** Contact entries represent verified campus intercom extensions and office labels; StaySphere is not an emergency dispatch service.
