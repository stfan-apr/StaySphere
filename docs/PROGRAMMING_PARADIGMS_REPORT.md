# StaySphere — Programming Paradigms Assignment Report

**Product:** StaySphere (*Your Hostel. Smarter. Simpler. Connected.*)  

---

## A1.1 — Programming Paradigms

### 1. Introduction to Programming Paradigms
A programming paradigm is a foundational style of structuring computation, state, and control flow. Complex multi-user platforms benefit from combining complementary paradigms rather than forcing every concern into a single model. StaySphere intentionally separates domain modeling, pure analytical computations, reactive side-effects, and transactional business workflows across four paradigms.

### 2. Object-Oriented Programming (OOP)
OOP models real-world entities by bundling state and behavior into classes supporting **encapsulation**, **abstraction**, **inheritance**, and **polymorphism**.
- **Relevance to StaySphere:** Hostel actors (`StudentEntity`, `AdminEntity`, `StaffEntity`) share identity attributes via `BaseUser` while diverging polymorphically on `getDashboardRoute()`, `getPermissions()`, and `getDisplayBadge()`. Physical hostel assets (`FacilityEntity`, `WashingMachineEntity`) extend `HostelResource` to encapsulate status and operating-window rules.

### 3. Functional Programming (FP)
FP treats computation as the evaluation of pure, side-effect-free mathematical functions over immutable data.
- **Relevance to StaySphere:** Queue waiting-time estimation, facility utilization percentages, complaint SLA averages, sustainability scoring, Lost & Found similarity matching, and mess demand forecasting must be deterministic, free of database side-effects, and trivially unit-testable.

### 4. Event-Driven Programming
Event-driven architecture decouples event producers from downstream consumers via a publish/subscribe bus.
- **Relevance to StaySphere:** When a booking is confirmed, a laundry queue advances, a parcel arrives, or an emergency alert is broadcast, `StaySphereEventBus` (`server/src/paradigms/events/eventBus.ts`) emits typed domain events so notification persistence and audit logging occur reactively without cluttering core business logic. On the client, `ToastEventBus` (`client/src/lib/toastBus.ts`) decouples API mutations from toast UI rendering.

### 5. Procedural Programming
Procedural programming expresses multi-step operations as an explicit sequence of guard checks, state mutations, and error handling.
- **Relevance to StaySphere:** Booking conflict resolution, FIFO laundry queue promotion, complaint state updates, SLA escalation sweeps, and parcel registration execute as sequential steps inside atomic Prisma `$transaction` blocks (`server/src/paradigms/procedural/workflows.ts`).

### 6. Comparison of Paradigms in StaySphere

| Paradigm | Primary Abstraction | State Handling | Best Suited For in StaySphere |
|---|---|---|---|
| **OOP** | Classes & Interfaces | Encapsulated instance fields | User roles, resources, state-transition rules |
| **Functional** | Pure functions | Immutable values | Wait times, utilization %, eco scores, matching |
| **Event-Driven** | Events & Subscribers | Asynchronous message payloads | Notifications, audit trails, UI toasts |
| **Procedural** | Sequential routines | Stepwise transactional flow | Multi-step DB transactions & SLA sweeps |

---

## A1.2 — System Development and Implementation

### 1. Problem Statement & Objectives
University hostels often rely on fragmented notice boards, manual paper registers, and ad-hoc chat groups, causing laundry queue disputes, double-booked facilities, slow maintenance tracking, and opaque utility usage. StaySphere digitizes all 10 core objectives—shared resources, FairQueue laundry, facility reservations, HostelPulse complaints, centralized notices, mess attendance/forecasting, GreenHostel sustainability, community engagement, and centralized admin governance.

### 2. Functional & Non-Functional Requirements
- **Functional:** Role-separated Student/Admin/Staff portals; transactional FIFO laundry; conflict-free slot booking; image-backed complaints with SLA escalation; parcel tracking; mess menus & aggregate demand estimates; Lost & Found matching; campus marketplace; targeted notices; GreenHostel utility tracking; safety directory; CSV exports.
- **Non-Functional:** Sub-second API responses, `bcryptjs` password hashing, JWT `httpOnly` cookie auth, strict RBAC (`requireRole`), Zod schema validation, XSS sanitization, rate limiting, and WCAG-friendly reduced-motion support.

### 3. System Architecture & Database Design
See [ARCHITECTURE_AND_DIAGRAMS.md](ARCHITECTURE_AND_DIAGRAMS.md) for the full Mermaid System Architecture Diagram, ER Diagram, and Workflow Diagrams. The relational schema (`server/prisma/schema.prisma` and PostgreSQL production schema `server/prisma/postgresql/schema.prisma`) normalizes 34 models with foreign keys, composite unique constraints (e.g. `@@unique([userId, date, mealType])` on `MealAttendance`), and query indexes.

### 4. Programming Paradigm Mapping Table (Actual Source References)

| Paradigm | Concept Demonstrated | Actual File Path | Key Symbols |
|---|---|---|---|
| **OOP** | Abstract base classes, inheritance, encapsulation, polymorphism | `server/src/paradigms/oop/entities.ts` | `BaseUser`, `StudentEntity`, `AdminEntity`, `StaffEntity`, `HostelResource`, `FacilityEntity`, `WashingMachineEntity`, `BookingEntity`, `QueueManager`, `ComplaintEntity` |
| **Functional** | Pure functions, immutable `filter/map/reduce`, deterministic math | `server/src/paradigms/fp/calculations.ts` | `computeQueuePositions`, `estimateQueueWaitMinutes`, `calculateFacilityUtilization`, `computeComplaintStats`, `calculateSustainabilityScore`, `computeLostFoundMatchScore`, `estimateMealDemand` |
| **Event-Driven** | Typed `EventEmitter` pub/sub & client observer bus | `server/src/paradigms/events/eventBus.ts`, `client/src/lib/toastBus.ts` | `StaySphereEventBus`, `domainEvents`, `registerDomainEventListeners`, `ToastEventBus` |
| **Procedural** | Step-by-step guard checks & atomic `$transaction` workflows | `server/src/paradigms/procedural/workflows.ts` | `processBookingWorkflow`, `joinLaundryQueueWorkflow`, `advanceOrCancelQueueWorkflow`, `updateComplaintWorkflow`, `escalateOverdueComplaintsWorkflow`, `registerParcelWorkflow` |

### 5. Algorithms & Input / Processing / Output
- **FairQueue FIFO Algorithm:** Filters `ACTIVE` and `WAITING` entries, sorts `ACTIVE` first then ascending `joinedAt`, assigns 1-based positions, and computes wait time as `activeRemainingMin + (idx - 1) * cycleMinutes`.
- **Conflict-Free Booking Algorithm:** Inside `prisma.$transaction`, verifies `FacilityEntity.isOperational()` and `isWithinOperatingHours(start, end)`, checks `BookingEntity.overlaps(start, end)` against existing same-day non-cancelled bookings, and rejects with `409 Conflict` on overlap.
- **Sustainability Score Formula:** `clamp(65 + WaterSavingsBonus(±15) + ElectricitySavingsBonus(±15) + min(10, ResolvedEcoReports * 2) + min(10, ChallengeParticipants * 1.5), 0, 100)`.

### 6. Test Plan & Actual Results
Full test cases, expected outputs, and actual observed results (`12/12 PASSED` via Vitest + Supertest) are documented in [TEST_REPORT.md](TEST_REPORT.md).

### 7. Limitations & Future Enhancements
See Section 2 of [TEST_REPORT.md](TEST_REPORT.md). Future work includes live IoT smart-meter ingestion via MQTT, institutional SSO (OAuth2/OIDC), and automated SMTP email digests.

---

## A1.3 — User Interface and User Experience

### 1. UI/UX Objectives & Design System
StaySphere follows a warm, high-clarity SaaS aesthetic combining Linear's structural precision with Notion's calm navigation:
- **Canvas & Surfaces:** Warm Ivory `#F8F7F3`, Sand `#F1EFE9`, Surface White `#FFFFFF`, Warm Border `#EAE8E2`.
- **Typography & Ink:** `DM Sans` headings, `Plus Jakarta Sans` / `Inter` body, Deep Charcoal `#252525`, Muted Grey `#777777`, `tabular-nums` for statistics.
- **Accents & Semantics:** Vibrant Orange `#FF7138`, Coral `#FF936C`, Soft Green `#2E9B70`, Amber `#E9A23B`, Muted Red `#D9534F`.

### 2. Navigation & Distinct Module Layouts
- **Student Portal (`STUDENT_NAV`):** Collapsible sidebar grouped into Overview, Hostel Services, Daily Life, Community, Wellbeing, and Account, transforming into a slide-over drawer on mobile viewports.
- **Administrator Console (`ADMIN_NAV`):** Dedicated management navigation grouped into Overview, Hostel Management, Operations, Student Services, Sustainability & Safety, and Administration.
- **Accessibility:** Semantic headings, keyboard-dismissible modals, high-contrast status badges, and explicit `reduced-motion` support via both OS media queries and user profile settings.

### 3. Live Application Verification & Screenshot Evidence
Live browser verification and screenshot captures are stored under `docs/screenshots/`.
