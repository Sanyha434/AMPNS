# Alumni Management and Professional Networking System (AMPNS)

**FYDP-II Final Report**

University of Southern Punjab  
Faculty of Computer Science & Information Technology  
Department of Computer Science & IT

**Submitted by**  
Sanyha Fatima  
Humna

**Submission deadline:** 19 October 2026

---

## Declaration

We declare that this FYDP-II report and the accompanying software are our original work, completed under departmental supervision. Material taken from other sources is acknowledged. The system submitted on the USB matches this report.

**Group members:** Sanyha Fatima, Humna  
**Date:** October 2026

---

## Abstract

Alumni records at many Pakistani universities still live in spreadsheets and informal chat groups. That makes identity hard to verify, mentorship informal, and HEC-style employment reporting unreliable. This project implements the **Alumni Management and Professional Networking System (AMPNS)**: a three-tier web portal with four roles (Admin, Alumni, Student, Accreditation Viewer).

Students and alumni register with a university registration number. The server looks up the official Google Sheet, creates a pending account, and an administrator verifies the University ID before login. Alumni maintain professional profiles (employment history, skills, privacy, mentor badge). Students search the alumni directory, apply through a Referral Hub, request mentors, and RSVP to campus events. Administrators verify users, assign roles, moderate jobs, create events, and export reports. Accreditation viewers export employment, mentorship, and event participation as CSV or PDF.

The implementation stack is Next.js 15, Node.js + Express + TypeScript, and MySQL/MariaDB, with JWT and bcrypt authentication. This report describes the problem, requirements, design, implementation, testing, and how to run the submitted system.

---

## Acknowledgements

We thank the Department of Computer Science & IT, University of Southern Punjab, our FYDP supervisor, and the evaluation committee. Demo data and the shared university sheet are used only for academic demonstration.

---

## Table of contents

1. Introduction  
2. Problem statement and objectives  
3. Scope and limitations  
4. Literature and related systems  
5. Requirements summary  
6. System design  
7. Implementation  
8. Testing  
9. Results and demonstration  
10. Conclusion and future work  
11. References  
Appendix A — Demo logins  
Appendix B — USB contents  

---

## 1. Introduction

AMPNS is the FYDP-II implementation of the Alumni Management and Professional Networking System specified in FYDP-I (SRS). FYDP-I defined the problem, actors, and functional requirements FR-1 to FR-10. FYDP-II delivers a running system, a seeded database, academic diagrams, and this report.

The product is a browser-based portal. The presentation tier is Next.js. The application tier is a REST API. The data tier is a relational database in third normal form. Role-based access control (RBAC) is enforced on both the API (`requireAuth`) and the portal shell.

---

## 2. Problem statement and objectives

### 2.1 Problem

Without a verified alumni ledger:

- Identity is not tied to a university registration number.
- Job referrals happen off-system, so departments cannot see outcomes.
- Mentorship has no Pending → Active → Completed lifecycle.
- Event attendance is not exportable.
- Accreditation offices cannot attach consistent CSV/PDF extracts to a review pack.

### 2.2 Objectives

1. Register users from official university records (registration-number lookup).
2. Enforce four-role RBAC with administrator verification.
3. Provide an alumni profile builder with employment history, skills, and privacy.
4. Provide a Referral Hub (post, recommend to department, apply, inbox).
5. Provide campus events with RSVP capacity, attendance, and CSV export.
6. Provide an Alumni–Student Bridge (directory, request, accept/decline/complete, sessions).
7. Provide employment, mentorship, and event reports for the Accreditation Viewer.
8. Ship a reproducible run path (Docker or local Node + MySQL) and a USB README.

---

## 3. Scope and limitations

**In scope (v1.0):** FR-1 to FR-10 as implemented: auth, RBAC, profiles, jobs, events, mentorship, notifications, reports, department codes, sheet-based sign-up, forgot-password email, LinkedIn apply URL on jobs.

**Out of scope (SRS 4.5 / 7.3):** native mobile app, WebSocket chat, AI mentor matching, LMS sync, bulk legacy CSV import, Urdu UI.

---

## 4. Literature and related systems

University alumni products (Salesforce Nonprofit, Almabase, LinkedIn Alumni) are commercial and rarely match a local registration sheet plus HEC-style extracts. AMPNS is a teaching-scale, on-premises system: verified `.edu` / sheet identity, mentorship state machine, and three accreditation reports. It is not an LMS and does not replace the student information system.

---

## 5. Requirements summary

| ID | Requirement | Implementation |
|---|---|---|
| FR-1 | Registration | `GET /api/auth/lookup`, `POST /api/auth/register` from Google Sheet |
| FR-2 | Login / logout | JWT cookie + Bearer, bcrypt 12 |
| FR-3 | RBAC | Admin, Alumni, Student, Viewer; admin is API superuser |
| FR-4 | Profile | Multi-step builder, completeness, employment, skills, privacy |
| FR-5 | Alumni directory | Search/filter verified alumni |
| FR-6 | Referral Hub | Post, recommend, apply, inbox, LinkedIn URL |
| FR-7 | Events | Create/edit, RSVP, capacity, attendance CSV |
| FR-8 | Mentorship | Directory, request board, lifecycle, sessions |
| FR-9 | Notifications | In-app list; Resend for password reset |
| FR-10 | Reports | Employment, mentorship, events — CSV/PDF |

Non-functional: parameterized SQL, HTTPS-ready cookies (`secure` false on localhost), rate limits on auth routes, responsive layout below 960 px.

---

## 6. System design

### 6.1 Architecture

Three-tier client–server:

```
Browser → Next.js (port 3000) → Express /api/* (port 4000) → MySQL/MariaDB (3306)
```

Next.js proxies `/api/*` to Express in development so the browser stays same-origin (avoids “Failed to fetch” when using `127.0.0.1`).

### 6.2 Actors and use cases

- **Student:** register, search alumni, apply for jobs, request mentor, RSVP, notifications.
- **Alumni:** profile, post jobs, applications inbox, accept mentorship, RSVP, Get in Touch (mailto).
- **Admin:** verify/suspend, assign roles, moderate jobs, mentorship oversight, create events, reports, departments.
- **Viewer:** read-only reports and event attendance.

### 6.3 Mentorship lifecycle

Student opens directory → filters → Open to mentor → personal statement → **Pending** → alumni Accept / Decline → **Active** → optional session notes → **Completed**. Students can also post an open request; alumni use **Get in Touch** (`mailto:`).

### 6.4 Data model (logical)

Core entities: `Users`, `Departments`, `Profiles`, `Skills`, `Jobs`, `Job_Applications`, `Events`, `Event_Participants`, `Mentorships`, `Mentorship_Requests`, `Mentorship_Sessions`, `Employment_History`, `Notifications`.

Foreign keys use `ON DELETE CASCADE`. Queries use `mysql2` placeholders (`?`).

### 6.5 Department codes

Departments are stored as short codes and shown with a numeric prefix, for example `01-CS` (Computer Science), `02-IT`, `03-SE`. Sign-up maps Google Sheet Program ID 1/2/3 to CS/IT/SE. Dropdowns use the same catalog.

### 6.6 Security

- Passwords: bcrypt cost 12.  
- Sessions: JWT HS256, httpOnly cookie, SameSite Lax.  
- Unverified non-admin users receive 403.  
- Admin cannot be created from the public register form. Role assignment is admin-only (`alumni` / `student` / `viewer`).  
- Auth and lookup routes are rate-limited.

---

## 7. Implementation

### 7.1 Repository layout

```
apps/web          Next.js portal
apps/api          Express API, seed, SRS tests
mysql/init.sql    Schema
docs/             Academic notes and this FYDP-II pack
docker-compose.yml
```

### 7.2 Presentation

`apps/web` uses the App Router. Portal routes sit under `app/(portal)/` with a shared `Shell` (sidebar by role). Auth state is a React context reading `/api/auth/me`.

### 7.3 Application

`apps/api/src/index.ts` mounts routers: auth, admin, profiles, jobs, mentorships, events, notifications, reports, dashboard. `ensureSchema()` applies `mysql/init.sql` on boot. `seedAll()` fills demo data when `Users` is empty.

### 7.4 Sign-up from the university sheet

The user enters only a registration number and a password. The API fetches the shared sheet (CSV), matches the number (case-insensitive, exact), and writes name, email, department code, and student/alumni role from Status. Unknown numbers return *No record found*. Example sheet IDs: `BSCS-0231A22-1`, `BSCS-0231A22-2`, `BSEng-0231A22-3`.

### 7.5 Stack amendment versus FYDP-I SRS

The June SRS allowed React + Laravel/XAMPP **or** Node. Implementation uses Next.js + Express + Docker/MySQL. Functional requirements are unchanged. SMTP for job recommend is replaced by in-app notifications; password reset uses Resend.

---

## 8. Testing

Automated SRS IDs live in `apps/api/src/srs-tests.ts` (`npm run test:srs`):

| ID | Check |
|---|---|
| TC-AUTH-01 | Verified alumni login returns JWT |
| TC-AUTH-02 | Wrong password → 401 |
| TC-AUTH-03 | Student cannot list admin users |
| TC-AUTH-04 / TC-RBAC-01 | Admin users API; student cannot PATCH role |
| TC-PROF-01 / 02 | Profile save; privacy hide |
| TC-JOB-01 / 02 | Job post; department recommend notification |
| TC-EVT-01 / 02 | Event create; student RSVP |
| TC-MENT-01 / 02 | Mentorship request; accept → Active |
| TC-RPT-01 | Dashboard totals |

Manual viva path is documented in `docs/DEMO_SCRIPT.md` (register → admin verify → alumni job → student apply/mentor → reports).

---

## 9. Results and demonstration

A seeded instance demonstrates:

- Admin dashboard with pending-verification count.  
- Alumni directory of verified alumni with mentor chips.  
- Referral Hub listings and student applications.  
- Mentorship board with Get in Touch.  
- Event calendar and attendance export.  
- Viewer CSV/PDF reports.

Demo password for all seeded accounts: `Password123!`.

Portal: `http://127.0.0.1:3000/`  
API: `http://127.0.0.1:4000/api/health`

---

## 10. Conclusion and future work

AMPNS delivers a complete v1.0 Alumni–Student Bridge with verified identity, RBAC, and accreditation extracts. Future work (SRS 7.4): native mobile client, real-time messaging, AI mentor matching, LMS sync, and Urdu UI.

---

## 11. References

1. AMPNS Software Requirements Specification (FYDP-I), University of Southern Punjab, 2026.  
2. Higher Education Commission of Pakistan, computing programme review guidance (employment outcomes and student support).  
3. Next.js documentation, https://nextjs.org/docs  
4. Express.js documentation, https://expressjs.com  
5. MySQL 8 reference manual, https://dev.mysql.com/doc/  
6. JSON Web Token (RFC 7519).  
7. `docs/SRS_STACK_AMENDMENT.md`, `docs/DIAGRAMS.md`, `docs/TEST_REPORT.md`, `docs/HEC_ACCREDITATION.md` (this repository).

---

## Appendix A — Demo logins

| Role | Email | Password |
|---|---|---|
| Admin | admin@usp.edu.pk | Password123! |
| Alumni | alumni@usp.edu.pk | Password123! |
| Student | student@usp.edu.pk | Password123! |
| Viewer | viewer@usp.edu.pk | Password123! |
| Pending | pending@usp.edu.pk | Password123! |

---

## Appendix B — USB contents (FYDP-II notice)

Each group must submit:

1. **Printed report:** one complete, ring-bound copy of this FYDP-II final report.  
2. **USB flash drive:**
   - Digital copy of this final report  
   - Full source code (repository without `node_modules` / `.next`)  
   - Database schema (`ampns-schema.sql`) and dataset notes  
   - README with title, tools, requirements, install, dependencies, database, and run steps  

See `docs/FYDP-II/README.md` and `docs/FYDP-II/USB_ASSEMBLY_GUIDE.md`.

**Supervisor note:** Students who have not submitted FYDP-I SRS, Project Allocation Form, and Progress Report Form are not eligible for FYDP-II submission (departmental notification, deadline 19 October 2026).
