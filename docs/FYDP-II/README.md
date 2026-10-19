# Alumni Management and Professional Networking System (AMPNS)

University of Southern Punjab · Department of Computer Science & IT  
FYDP-II Final Submission · October 2026  
**Group:** Sanyha Fatima & Humna

This README is the USB guide required for FYDP-II. It covers project identity, tools, system requirements, install steps, dependencies, database setup, and how to run the project.

---

## 1. Project title and brief description

**Title:** Alumni Management and Professional Networking System (AMPNS)

AMPNS is a role-based web portal that replaces spreadsheet alumni records with verified university identities, professional profiles, a peer Referral Hub, campus events with RSVP, and an Alumni–Student Bridge (mentorship lifecycle). An Accreditation Viewer can export employment, mentorship, and event reports as CSV or PDF for HEC-style programme review.

Four roles: **Admin**, **Alumni**, **Student**, **Accreditation Viewer**. Registration is looked up from the official university Google Sheet by registration number. An administrator verifies the University ID before the account can sign in.

---

## 2. Tools, technologies, and software used

| Layer | Technology |
|---|---|
| Presentation | Next.js 15 (App Router), React 19, TypeScript |
| Application | Node.js 20+, Express, TypeScript (`tsx`) |
| Database | MySQL 8 / MariaDB 10+ (schema in `mysql/init.sql`) |
| Auth | JWT (HS256), httpOnly cookie + Bearer fallback, bcrypt cost 12 |
| Email | Resend (forgot-password) |
| University records | Google Sheets CSV lookup (registration number) |
| Reports | CSV + PDF (PDFKit) |
| Runtime (viva) | Docker Compose **or** local Node + MySQL/MariaDB |
| Editor / VCS | Visual Studio Code / Cursor, Git |

---

## 3. System requirements and prerequisites

**Hardware:** 8 GB RAM recommended; ~2 GB free disk for Node modules and the database.

**Software (local run without Docker):**

- Windows 10/11, macOS, or Linux
- [Node.js 20 LTS](https://nodejs.org/) or newer (`node -v`, `npm -v`)
- MySQL 8 **or** MariaDB 10.11+ listening on port `3306`
- A modern browser (Chrome, Edge, or Firefox)
- Optional: [Docker Desktop](https://www.docker.com/products/docker-desktop/) for one-command demo

**Software (Docker run):** Docker Desktop only. Ports `3000`, `4000`, and `3306` must be free.

---

## 4. Step-by-step installation and configuration

### Option A — Docker (preferred for viva)

1. Install Docker Desktop and start it.
2. Copy this repository onto the machine (or use the USB `02-Source-Code` folder).
3. In a terminal at the project root (`D:\USP` or the USB copy):

```bash
docker compose up --build
```

4. Wait until the `api` service prints `AMPNS API listening on 4000`.
5. Open **http://localhost:3000**.

### Option B — Local Node + MySQL/MariaDB (this development machine)

1. Install Node.js 20+ and MySQL 8 or MariaDB.
2. Start the database server. Create a root login (empty password **or** password `ampns` — match `.env`).
3. Copy environment files:

```bash
copy .env.example apps\api\.env
```

On this project the API already has `apps/api/.env`. Typical local values:

```
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=
MYSQL_DATABASE=ampns
API_PORT=4000
WEB_ORIGIN=http://localhost:3000
GOOGLE_SHEET_ID=1tFIe8NCm7osu-5IAsP5rerHNe-Ms3y9eFb87_WT9wcc
```

4. Install dependencies (see section 5).
5. Start API then web (see section 7).

---

## 5. Required dependencies and how to install them

From the **project root**, install both apps:

```bash
cd apps\api
npm install

cd ..\web
npm install
```

Do **not** commit or copy `node_modules` or `apps/web/.next` onto the USB. Re-run `npm install` on the evaluation machine.

Main API packages: `express`, `mysql2`, `jsonwebtoken`, `bcryptjs`, `cors`, `cookie-parser`, `express-rate-limit`, `pdfkit`, `resend`, `tsx`, `typescript`.

Main web packages: `next`, `react`, `react-dom`, `typescript`.

---

## 6. Database setup and configuration

1. Schema file: `mysql/init.sql` (also copied to `docs/FYDP-II/ampns-schema.sql`).
2. Database name: **`ampns`**.
3. The API runs `ensureSchema()` on boot: it applies `mysql/init.sql` and light migrations, then seeds data if `Users` is empty (`SEED_ON_BOOT=true`).
4. Seeded demo accounts (password for all: **`Password123!`**):

| Role | Email |
|---|---|
| Admin | `admin@usp.edu.pk` |
| Alumni | `alumni@usp.edu.pk` |
| Student | `student@usp.edu.pk` |
| Viewer | `viewer@usp.edu.pk` |
| Unverified | `pending@usp.edu.pk` |

5. First boot also seeds about 100 alumni, 50 students, 20 jobs, and 20 events.
6. Manual import (optional, if you do not want the API to create the schema):

```bash
mysql -u root -e "SOURCE mysql/init.sql"
```

7. University registration numbers for **new** sign-up come from the shared Google Sheet (not from MySQL). The sheet must be **Anyone with the link → Viewer**.

---

## 7. Step-by-step instructions for running the project

**After dependencies are installed and MySQL/MariaDB is running:**

```bash
cd apps\api
npm run dev
```

In a **second** terminal:

```bash
cd apps\web
npm run dev
```

- Website: **http://127.0.0.1:3000/** (prefer `127.0.0.1` over `localhost` if the browser blocks the chat link)
- API health: **http://127.0.0.1:4000/api/health**
- Register: **http://127.0.0.1:3000/register**
- Admin dashboard (after login): **http://127.0.0.1:3000/dashboard**

Sign in with a demo account from the table above. Admin verifies pending users under **Verify users**.

**SRS automated checks** (API must be running and seeded):

```bash
cd apps\api
npm run test:srs
```

**Stop:** close both terminals (Ctrl+C). For Docker: `docker compose down`.

---

## USB folder layout (copy these onto the flash drive)

```
AMPNS-FYDP-II/
  README.md                          ← this file
  01-Final-Report/
    FYDP-II_Final_Report.md
  02-Source-Code/                    ← full repo except node_modules and .next
  03-Database/
    ampns-schema.sql
    DATABASE_NOTES.md
  04-Academic-Notes/                 ← optional extras (demo script, tests, diagrams)
```

Printed deliverable (not on the USB): **one ring-bound** copy of the FYDP-II final report per group, submitted to the supervisor by **19 October 2026**.
