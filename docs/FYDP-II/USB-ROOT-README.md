# Alumni Management and Professional Networking System (AMPNS)

University of Southern Punjab · Department of Computer Science & IT  
FYDP-II USB submission · October 2026  
**Group:** Sanyha Fatima & Humna

This flash-drive package contains **only** the items required by the FYDP-II notice:

1. This README  
2. `FYDP-II-Final-Report/` — digital final report  
3. `Source-Code/` — all project source required to run AMPNS  
4. `Database-Dataset/` — schema, seed/dataset notes, university records CSV, and a live dump when available  

---

## 1. Project title and brief description

**Title:** Alumni Management and Professional Networking System (AMPNS)

AMPNS is a role-based web portal that replaces spreadsheet alumni records with verified university identities, professional profiles, a peer Referral Hub, campus events with RSVP, and the Alumni–Student Bridge (mentorship). An Accreditation Viewer exports employment, mentorship, and event reports as CSV or PDF.

Roles: **Admin**, **Alumni**, **Student**, **Accreditation Viewer**. Sign-up looks up a registration number on the official university sheet. An administrator verifies the University ID before login.

---

## 2. Tools, technologies, and software used (frameworks)

| Layer | Technology |
|---|---|
| Presentation | Next.js 15 (App Router), React 19, TypeScript |
| Application | Node.js 20+, Express, TypeScript (`tsx`) |
| Database | MySQL 8 / MariaDB (`Database-Dataset/ampns-schema.sql`) |
| Auth | JWT (HS256), httpOnly cookie + Bearer, bcrypt cost 12 |
| Email | Resend (forgot-password) |
| University dataset | Google Sheet CSV (`Database-Dataset/university-records.csv`) |
| Reports | CSV + PDF (PDFKit) |
| Runtime | Docker Compose **or** local Node + MySQL/MariaDB |

Frameworks are declared in `Source-Code/apps/web/package.json` and `Source-Code/apps/api/package.json`. They are installed with `npm install` (section 5), not copied as `node_modules`.

---

## 3. System requirements and prerequisites

- Windows 10/11, macOS, or Linux  
- Node.js 20 LTS or newer  
- MySQL 8 or MariaDB 10.11+ on port 3306  
- Chrome, Edge, or Firefox  
- Optional: Docker Desktop  
- Ports 3000, 4000, and 3306 free  
- About 8 GB RAM and 2 GB disk after `npm install`

---

## 4. Step-by-step installation and configuration

### Option A — Docker

1. Install and start Docker Desktop.  
2. Open a terminal in **`Source-Code`**.  
3. Run:

```bash
docker compose up --build
```

4. Open http://127.0.0.1:3000

### Option B — Local Node + MySQL/MariaDB

1. Install Node.js 20+ and MySQL/MariaDB. Start the database.  
2. From `Source-Code`:

```bash
copy .env.example apps\api\.env
```

3. Edit `apps\api\.env` so the password matches your MySQL root user.  
4. Import the database (section 6).  
5. Install dependencies (section 5).  
6. Run the project (section 7).

---

## 5. Required dependencies and how to install them

In `Source-Code`:

```bash
cd apps\api
npm install

cd ..\web
npm install
```

This installs Express, Next.js, React, mysql2, jsonwebtoken, bcryptjs, PDFKit, Resend, TypeScript, and the rest listed in each `package.json`.

---

## 6. Database setup and configuration

Files are in **`Database-Dataset`**:

| File | What it is |
|---|---|
| `ampns-schema.sql` | Full schema (tables, keys) |
| `ampns-live-dump.sql` | Live MySQL dump of `ampns` (data + structure) if export succeeded |
| `university-records.csv` | Official registration-number dataset used at sign-up |
| `SEED_AND_DATASET.txt` | How seed data is generated |

Create and load:

```bash
mysql -u root -p < Database-Dataset\ampns-schema.sql
```

If `ampns-live-dump.sql` is present, prefer that (includes seeded rows):

```bash
mysql -u root -p < Database-Dataset\ampns-live-dump.sql
```

If there is no live dump, start the API once with `SEED_ON_BOOT=true`. `Source-Code/apps/api/src/seed.ts` inserts demo users, ~100 alumni, ~50 students, jobs, and events.

Demo password for seeded accounts: **`Password123!`**

| Role | Email |
|---|---|
| Admin | admin@usp.edu.pk |
| Alumni | alumni@usp.edu.pk |
| Student | student@usp.edu.pk |
| Viewer | viewer@usp.edu.pk |
| Pending | pending@usp.edu.pk |

Database name: **`ampns`**.

---

## 7. Step-by-step instructions for running the project

MySQL/MariaDB must be running.

```bash
cd Source-Code\apps\api
npm run dev
```

Second terminal:

```bash
cd Source-Code\apps\web
npm run dev
```

- Website: http://127.0.0.1:3000  
- API health: http://127.0.0.1:4000/api/health  

Print the report: open `FYDP-II-Final-Report/FYDP-II_Final_Report.html` → Print → Save as PDF → ring-bind one copy for the supervisor.
