# AMS — Alumni Management System

University of Southern Punjab · Department of Computer Science & IT  
Final Year Project · Sanyha Fatima & Humna

AMS is a role-based web portal that replaces spreadsheet alumni records with verified professional profiles, a peer **Referral Hub**, campus events with RSVP, and the **Alumni–Student Bridge** (mentorship). Accreditation viewers can export employment, mentorship, and event reports as CSV or PDF.

## Demo logins

Password for every seeded account: `Password123!`

| Role | Email | Purpose in viva |
|---|---|---|
| Admin | `admin@usp.edu.pk` | Verify/suspend users, manage departments, moderate jobs, mentorship, create events, reports |
| Alumni | `alumni@usp.edu.pk` | Ayesha Khan — profile, post recommended job, accept mentorship, RSVP |
| Student | `student@usp.edu.pk` | Ali Raza — apply, request mentor, RSVP |
| Viewer | `viewer@usp.edu.pk` | Read-only HEC-style reports |
| Pending | `pending@usp.edu.pk` | Unverified alumni — use **Verify users** in the admin portal |

## Architecture

Three-tier client–server:

- **Presentation:** Next.js (App Router) at `http://localhost:3000`
- **Application:** Node.js + Express + TypeScript REST API at `http://localhost:4000`
- **Data:** MySQL 8 (3NF schema, foreign keys, parameterized queries)

JWT (HS256) in an httpOnly cookie, with a Bearer token fallback. Passwords are bcrypt cost 12. RBAC: Admin, Alumni, Student, Accreditation Viewer. Admins verify and suspend accounts, maintain the **Departments** catalog (dropdowns load from the API), moderate the Referral Hub, oversee mentorship, create campus events, and export reports.

```
Browser → Next.js UI → Express /api/* → MySQL
```

## Quick start (Docker — preferred for viva)

```bash
docker compose up --build
```

Then open http://localhost:3000. The API seeds ~100 alumni, 50 students, 20 jobs, and 20 events on first boot.

## Local development (without Docker)

1. Install Node.js 20+ and MySQL 8.
2. Create database user/password matching `.env.example` (default root / `ampns`).
3. Copy `.env.example` to `.env` if you need to override hosts.

```bash
cd apps/api && npm install && npm run dev
# in a second terminal
cd apps/web && npm install && npm run dev
```

The API creates the schema from `mysql/init.sql` and seeds data when the `Users` table is empty.

## SRS automated checks

With the API running and seeded:

```bash
npm run test:srs
```

This executes the SRS 6.2 IDs (`TC-AUTH-01` … `TC-RPT-01`).

## Repository layout

```
apps/web          Next.js portal
apps/api          Express API, seed, SRS tests
mysql/init.sql    Schema (Users, Profiles, Skills, Jobs, Mentorships, …)
docs/             Stack amendment, diagrams, demo script, test report, HEC note
docker-compose.yml
```

## Functional scope (v1.0)

Maps to FR-1 … FR-10 in the SRS: registration (pending admin verification) and JWT login, four-role RBAC, alumni profile builder, Referral Hub with department recommend + applications, events + RSVP capacity, mentorship Pending → Active → Completed, and report export.

Explicitly **out of scope** (SRS 4.5 / 7.3): native mobile app, WebSocket chat, AI mentor matching, LMS sync, bulk legacy CSV import, Urdu UI.

## Academic documents

- [docs/FYDP-II/README.md](docs/FYDP-II/README.md) — **USB README** (title, tools, install, dependencies, database, run steps)
- [docs/FYDP-II/FYDP-II_Final_Report.md](docs/FYDP-II/FYDP-II_Final_Report.md) — FYDP-II final report (print ring-bound)
- [docs/FYDP-II/USB_ASSEMBLY_GUIDE.md](docs/FYDP-II/USB_ASSEMBLY_GUIDE.md) — how to copy the flash drive
- [docs/FYDP-II/DATABASE_NOTES.md](docs/FYDP-II/DATABASE_NOTES.md) — schema and seed dataset
- [docs/SRS_STACK_AMENDMENT.md](docs/SRS_STACK_AMENDMENT.md) — stack change vs the June SRS
- [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md) — 8-minute viva walkthrough
- [docs/TEST_REPORT.md](docs/TEST_REPORT.md) — SRS test case register
- [docs/DIAGRAMS.md](docs/DIAGRAMS.md) — architecture, ERD, use cases, sequence
- [docs/HEC_ACCREDITATION.md](docs/HEC_ACCREDITATION.md) — why the reports exist
