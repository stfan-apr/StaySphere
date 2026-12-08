# StaySphere System Architecture, ER & Workflow Diagrams

## 1. System Architecture Diagram

```mermaid
flowchart LR
    subgraph Client ["React + TypeScript SPA (Vite :5173)"]
        UI["Role-Separated UI\n(Student / Admin / Staff)"]
        TQ["TanStack Query + Fetch API"]
        TB["Toast Event Bus"]
        UI --> TQ
        UI --> TB
    end

    subgraph Server ["Node.js + Express REST API (:4000)"]
        SEC["Helmet + CORS + RateLimit + Sanitizer"]
        AUTH["JWT Auth + RBAC Middleware"]
        OOP["OOP Domain Entities\n(BaseUser, HostelResource, QueueManager)"]
        FP["Pure FP Calculations\n(Queue Wait, Score, Utilization, Demand)"]
        PROC["Procedural Workflows\n(Prisma $transaction)"]
        EV["Event-Driven Bus\n(StaySphereEventBus)"]
        SEC --> AUTH --> PROC
        PROC --> OOP
        PROC --> FP
        PROC --> EV
    end

    subgraph Data ["Persistence & Storage"]
        DB[("Prisma ORM\nSQLite (dev) / PostgreSQL (prod)")]
        UP["Validated Image Uploads (/uploads)"]
    end

    TQ -->|HTTPS / JSON + Cookies| SEC
    PROC --> DB
    EV -->|Async Listeners| DB
    SEC --> UP
```

---

## 2. Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    User ||--o| StudentProfile : has
    User ||--o| AdminProfile : has
    User ||--o| StaffProfile : has
    HostelBlock ||--o{ HostelFloor : contains
    HostelFloor ||--o{ Room : contains
    Room ||--o{ StudentProfile : houses

    Facility ||--o{ Booking : receives
    User ||--o{ Booking : books

    HostelBlock ||--o{ WashingMachine : operates
    WashingMachine ||--o{ QueueEntry : queues
    User ||--o{ QueueEntry : joins

    User ||--o{ Complaint : files
    Complaint ||--o{ ComplaintStatusHistory : logs

    User ||--o{ Parcel : receives
    Parcel ||--o{ ParcelHistory : tracks

    HostelBlock ||--o{ UtilityReading : records
    User ||--o{ Notification : receives
    User ||--o{ AuditLog : performs
```

---

## 3. Major Workflow Diagrams

### 3.1 FairQueue Laundry Workflow

```mermaid
flowchart TD
    A["Student clicks Join Queue"] --> B{"Machine operational?"}
    B -- No --> ERR1["409 Maintenance/Offline"]
    B -- Yes --> C{"Active/Waiting entry exists?"}
    C -- Yes --> ERR2["409 Duplicate Entry Prevented"]
    C -- No --> D{"Queue empty & machine AVAILABLE?"}
    D -- Yes --> E["Create ACTIVE #1 + Set Machine IN_USE"]
    D -- No --> F["Create WAITING #N + Compute FP Wait Est"]
    E --> G["Emit QUEUE_JOINED -> Persist Notification"]
    F --> G
    H["Complete / Cancel / Admin No-Show"] --> I["Re-index remaining FIFO & promote next WAITING to ACTIVE"]
    I --> J["Emit QUEUE_PROMOTED -> Notify Next Resident"]
```

### 3.2 Conflict-Free Facility Booking Workflow

```mermaid
flowchart TD
    A["Submit Booking (facilityId, date, startHour, endHour)"] --> B["Validate hours & FacilityEntity operating window"]
    B --> C["Open Prisma $transaction"]
    C --> D{"Overlapping user or capacity conflict?"}
    D -- Yes --> E["Rollback & Return 409 Conflict"]
    D -- No --> F["Insert CONFIRMED or PENDING Booking"]
    F --> G["Emit BOOKING_CREATED -> Persist Notification"]
```

### 3.3 HostelPulse Complaint & SLA Escalation Workflow

```mermaid
flowchart TD
    A["Student submits complaint (+ optional validated image)"] --> B["Compute SLA deadline from SystemSetting"]
    B --> C["Create Ticket OPEN + StatusHistory"]
    C --> D["Admin/Staff updates via ComplaintEntity.canTransitionTo"]
    D --> E{"Overdue & Unresolved?"}
    E -- Yes --> F["Escalation Sweep -> ESCALATED + URGENT + AuditLog"]
    E -- No --> G["Resolved -> Student rates 1-5 stars"]
```
