# StaySphere — Smart Hostel Management & Student Lifestyle Platform

**Tagline:** *Your Hostel. Smarter. Simpler. Connected.*

StaySphere is a full-stack Smart Hostel Management and Student Convenience SaaS platform designed for modern university residences. It separates the **Student Experience**, **Administrator Console**, and **Maintenance Staff Workbench** with strict server-side role-based access control, transactional business logic, and multi-paradigm software architecture.

---

## Technology Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, React Router v7, TanStack Query, Recharts, Lucide React, Zod
- **Backend:** Node.js, Express.js, TypeScript, Zod, Helmet, Express Rate Limit, Multer, Cookie-Parser, bcryptjs, JWT
- **Database:** Prisma ORM (zero-config local SQLite `dev.db` for immediate execution + production-ready PostgreSQL schema at `server/prisma/postgresql/schema.prisma`)
- **Testing:** Vitest + Supertest (real HTTP & database integration tests + pure paradigm unit tests)

---

## Quick Start (Local Development)

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Generate Prisma client, run migrations, and seed synthetic campus data:**
   ```bash
   npm run db:setup
   ```
3. **Start both the API server (`:4000`) and Vite React client (`:5173`):**
   ```bash
   npm run dev
   ```
4. **Open in browser:** `http://localhost:5173`

---

## Development Demo Accounts (Non-Production)

When `ENABLE_DEMO_ACCOUNTS=true` in `server/.env`, the `/login` page exposes quick-fill buttons for these synthetic accounts:

| Role | Name | Email | Password |
|---|---|---|---|
| Student | Aarav Mehta (Block A-204) | `aarav.mehta@staysphere.edu` | `Student@123` |
| Student | Diya Sharma (Block A-205) | `diya.sharma@staysphere.edu` | `Student@123` |
| Administrator | Dr. Meera Nair (Chief Warden) | `warden.admin@staysphere.edu` | `Admin@1234` |
| Staff | Ravi Deshmukh (Maintenance) | `ravi.tech@staysphere.edu` | `Staff@1234` |

> **Security Note:** Set `ENABLE_DEMO_ACCOUNTS=false` and replace `JWT_SECRET` in production. Never commit `.env`.

---

## PostgreSQL & Production Deployment

StaySphere ships with a native PostgreSQL schema (`server/prisma/postgresql/schema.prisma`) and `docker-compose.yml`:

1. Provision PostgreSQL (e.g., Neon, Supabase, or `docker compose up -d`).
2. Set `DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/staysphere?sslmode=require"` in `server/.env`.
3. Run:
   ```bash
   npx prisma generate --schema=server/prisma/postgresql/schema.prisma
   npx prisma migrate deploy --schema=server/prisma/postgresql/schema.prisma
   ```
4. Deploy `client/` (built via `npm --workspace=client run build`) to Vercel and `server/` (built via `npm --workspace=server run build`) to Render/Railway/Fly.io with `CLIENT_ORIGIN` pointing to your frontend URL.

---

## Documentation Index

- [API Reference](docs/API_REFERENCE.md)
- [Architecture, ER & Workflow Diagrams](docs/ARCHITECTURE_AND_DIAGRAMS.md)
- [Programming Paradigms Assignment Report (A1.1–A1.3)](docs/PROGRAMMING_PARADIGMS_REPORT.md)
- [Test Report & Known Limitations](docs/TEST_REPORT.md)
