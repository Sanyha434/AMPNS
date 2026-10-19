# SRS stack amendment (implementation)

**Project:** Alumni Management System (AMS)  
**Document status:** Implementation refinement of [PRD/SRS_AMPNS_Final_Updated.docx](../PRD/SRS_AMPNS_Final_Updated.docx)  
**Date:** September 2026

## Decision

Chapters 2.3, 4.1, 4.3 and 5.1 of the SRS allowed a React SPA with PHP Laravel **or** Node.js Express, locally hosted on XAMPP. The implementation stack is refined as follows. **Functional requirements FR-1 through FR-10 are unchanged.**

| Layer | SRS (June 2026) | Implementation (v1.0) |
|---|---|---|
| Presentation | React.js 18 SPA | **Next.js (App Router)** |
| API | PHP 8 Laravel/Slim **or** Node 18 Express | **Node.js + Express + TypeScript** |
| Database | MySQL 8.x | **MySQL 8.x** (unchanged) |
| Local runtime | XAMPP | **Docker Compose** (web + api + mysql) |
| Auth | JWT HS256, bcrypt | JWT HS256, bcrypt cost 12 (unchanged) |
| Notifications | SMTP (SendGrid) | **In-app notifications** (SMTP listed as a limitation) |

## Rationale

1. A single JavaScript/TypeScript toolchain (Next.js + Express) reduces integration risk on a one-month implementation calendar.
2. Docker Compose gives the evaluation committee a one-command, reproducible demonstration (`docker compose up --build`) instead of a machine-specific XAMPP install.
3. Next.js App Router provides routing, layouts, and a production build without replacing the three-tier architecture specified in SRS 2.1: the browser still consumes a stateless JSON API over REST.
4. MySQL 8, 3NF schema, foreign keys, parameterized queries, and RBAC remain exactly as specified.

## Limitations carried forward

Real-time chat, AI mentor recommendation, React Native, LMS sync, and bulk legacy import remain future work (SRS 7.4). Email delivery via SMTP is deferred; the v1.0 system uses in-app notifications so the Referral Hub “Recommend to department” requirement (TC-JOB-02) is still demonstrable.
