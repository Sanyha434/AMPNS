# Alumni Management and Networking System

**Final Year Design Project (FYDP) Report**

University of Southern Punjab, Multan  
Department of Computer Science & IT  
BS Computer Science

**Supervisor:** Ms. Sonia Jamil

**Submitted by**

| Student Name | Roll No |
|---|---|
| Sanyha Fatima | BSCS-023R22P-1 |
| Hamna Maqsood | BSCS-023R22-37 |

**Submitted To:** Ms. Sonia Jamil  
**Year:** 2026

The FYDP-I SRS cover used the shortened line “Alumni Management and Professional”. This report uses the approved title **Alumni Management and Networking System**. Printable PDF: `FYDP-II_Final_Report.pdf`.

---

## Copyright Statement

Copyright © 2026 by the University of Southern Punjab, Multan, and the authors: Sanyha Fatima and Hamna Maqsood.

**All rights reserved.**

This Final Year Design Project Report entitled **“Alumni Management and Networking System”** is submitted to the Department of Computer Science, University of Southern Punjab, Multan, in partial fulfilment of the requirements for the degree of Bachelor of Science in Computer Science. The copyright of this project report, including its written content, system design, diagrams, source-code excerpts, database design, interface designs, and related documentation, is reserved by the University of Southern Punjab, Multan, subject to the academic rights of the authors.

No part of this report may be reproduced, stored in a retrieval system, or transmitted in any form or by any means, whether electronic, mechanical, photocopying, recording, or otherwise, without prior written permission from the University of Southern Punjab, Multan, except where permitted for academic reference, research, examination, or other lawful educational purposes.

The copyright of third-party software libraries, frameworks, images, academic articles, datasets, documentation, and other external materials cited in this report remains with their respective owners.

---

## Author Declaration

We hereby declare that the Final Year Design Project (FYDP) Report entitled **“Alumni Management and Networking System”** is our original work completed under the supervision of Ms. Sonia Jamil, Department of Computer Science, University of Southern Punjab, Multan, in partial fulfilment of the requirements for the degree of Bachelor of Science in Computer Science.

We further declare that this report has not been submitted, in whole or in part, to any other institution for the award of any degree, diploma, or certificate. All sources of information, ideas, research work, software libraries, images, and materials used in this report have been properly acknowledged and referenced.

We understand and accept responsibility for the originality, accuracy, and academic integrity of the work presented in this report.

**Name:** Sanyha Fatima · **Roll No:** BSCS-023R22P-1 · **Date:** 19th October, 2026  

**Name:** Hamna Maqsood · **Roll No:** BSCS-023R22-37 · **Date:** 19th October, 2026

---

## Acknowledgment

All praise and thanks are due to Allah Almighty, whose guidance and blessings gave us the strength, patience and ability to complete this Final Year Design Project.

We would like to express our sincere gratitude to our supervisor, **Ms. Sonia Jamil**, for her continuous guidance, valuable suggestions and constant encouragement throughout the development of the Alumni Management and Networking System. Her feedback helped us to shape the project and to improve it at every stage.

We are also thankful to the Department of Computer Science, University of Southern Punjab, Multan, and to all our teachers for providing us with the knowledge, the facilities and the academic environment needed to carry out this work. We extend our thanks to the students, supervisors and administrative staff who took part in our questionnaires and interviews and helped us to understand the problems of the current alumni record-keeping process.

Finally, we are grateful to our families and friends for their prayers, patience and support, without which this work would not have been possible.

Sanyha Fatima  
Hamna Maqsood

---

## Approval / Certificate

It is certified that the Final Year Design Project (FYDP) Report entitled **“Alumni Management and Networking System”** has been completed by Sanyha Fatima (BSCS-023R22P-1) and Hamna Maqsood (BSCS-023R22-37) under the supervision of Ms. Sonia Jamil, Department of Computer Science, University of Southern Punjab, Multan, in partial fulfilment of the requirements for the degree of Bachelor of Science in Computer Science.

The work presented in this report has been examined and found satisfactory in scope, quality, and standard for submission and evaluation.

**Approved By:** Ms. Sonia Jamil, Project Supervisor — signature and date lines on the printed PDF.

Dean / Head of Department and External Examiner blocks are left for the department.

---

## Abstract

Alumni records at many Pakistani universities still live in spreadsheets, paper registers and informal chat groups. Identity is hard to verify, job referrals happen off-system, mentorship is informal, and HEC-style employment reporting is unreliable. This project implements the **Alumni Management and Networking System** for the University of Southern Punjab, Multan: a three-tier web portal with four roles (Administrator, Alumni, Student, Accreditation Viewer).

Students and alumni register with an official university registration number. The server looks up the shared university sheet, creates a pending account, and an administrator verifies the University ID before login. Alumni maintain professional profiles. Students search the directory, apply through a Referral Hub, request mentors, and RSVP to events. Administrators verify users and export reports. Accreditation viewers export employment, mentorship and event files as CSV or PDF.

The implemented stack is Next.js 15, Node.js with Express and TypeScript, and MySQL/MariaDB, with JWT and bcrypt authentication.

**Keywords:** alumni management, mentorship, referral hub, RBAC, Next.js, Express, MySQL.

---

## Table of contents

(Dotted leaders and right-aligned page numbers are in the printed PDF.)

1. Introduction ........................................................ 1  
&nbsp;&nbsp;1.1 Background ..................................................... 1  
&nbsp;&nbsp;1.2 Problem Statement .............................................. 1  
&nbsp;&nbsp;1.3 Objectives ..................................................... 1  
&nbsp;&nbsp;1.4 Scope .......................................................... 2  
&nbsp;&nbsp;1.5 Significance ................................................... 2  
2. Literature Review ................................................... 3  
3. Methodology ......................................................... 4  
4. System Design ....................................................... 6  
5. Results and Discussion .............................................. 8  
6. Conclusion ......................................................... 10  
7. References ......................................................... 11  
8. Appendices ......................................................... 12  
9. Glossary ........................................................... 13  
10. Implementation and Deployment Plan ................................ 14  
11. User Guide ........................................................ 15  

---

## 1. Introduction

### 1.1 Background

The University of Southern Punjab still depends on scattered alumni data. FYDP-I specified a centralized portal. FYDP-II delivers the running system, seeded database, and this report. Presentation is Next.js; the API is Express in TypeScript; data is a 3NF MySQL/MariaDB schema with RBAC.

### 1.2 Problem statement

Without a verified alumni ledger: identity is not tied to a registration number; job referrals are off-system; mentorship has no lifecycle; event attendance is not exportable; accreditation extracts are inconsistent; legacy PHP directories are weakly secured and have no Alumni–Student Bridge.

### 1.3 Objectives

1. Register users from official records (registration-number lookup).  
2. Four-role RBAC with administrator verification.  
3. Alumni profile builder (employment, skills, privacy, mentor badge).  
4. Referral Hub (post, recommend, apply, inbox).  
5. Campus events with RSVP, capacity, attendance CSV.  
6. Alumni–Student Bridge (directory, request, accept/decline/complete, sessions).  
7. Employment, mentorship and event reports for the Accreditation Viewer.  
8. Reproducible run path (Docker or Node + MySQL/XAMPP) and USB README.

### 1.4 Scope

**In scope:** FR-1 to FR-10 as implemented. **Out of scope:** native mobile app, WebSocket chat, AI matching, LMS sync, bulk CSV import, Urdu UI.

### 1.5 Significance

The system turns a passive directory into verified identity, peer referrals, structured mentorship, and HEC-oriented extracts, packaged for viva on one USB plus one ring-bound copy.

---

## 2. Literature Review

### 2.1 Review of related work

PHP phone-book directories and later jQuery/PHP engagement sites lack mentorship tagging, strong JWT security, sheet-based identity, and accreditation PDF/CSV. Commercial tools (Salesforce, Almabase, LinkedIn Alumni) do not match a local USP registration sheet.

### 2.2 Gap analysis

This project adds a Next.js portal, department/mentor filters, Open-to-mentor badge, alumni-owned Referral Hub, JWT + bcrypt + parameterized SQL, mentorship lifecycle, official sheet lookup, and viewer reports.

---

## 3. Methodology

### 3.1 Project design

Incremental FYDP-II build from the SRS: schema, auth, profiles, jobs, events, mentorship, reports, packaging.

### 3.2 Technology stack

| Layer | SRS option | Implementation |
|---|---|---|
| Presentation | React SPA | Next.js 15, React 19 |
| Application | Laravel or Express | Node.js + Express + TypeScript |
| Database | MySQL 8 | MySQL 8 / MariaDB (XAMPP or Docker) |
| Auth | JWT, bcrypt | JWT cookie, bcrypt 12 |
| Email | SMTP | Resend reset; in-app job notifications |

### 3.3 Implementation

Sign-up looks up the Google Sheet by registration number. Admin verifies University ID. Profiles, Referral Hub, events, mentorship, departments (01-CS style), and CSV/PDF reports are implemented. Mixed `localhost` / `127.0.0.1` fetch errors are avoided by Next.js rewriting `/api/*` to Express.

### 3.4 Testing

`npm run test:srs` covers TC-AUTH, TC-PROF, TC-JOB, TC-EVT, TC-MENT, TC-RPT. Postman collection and a viva demo script are in `docs/`.

---

## 4. System Design

### 4.1 Design overview

Four actors share one portal. Students apply and request mentors; alumni post jobs and mentor; admins verify identity; viewers export reports.

### 4.2 Architecture

Browser → Next.js (3000) → Express `/api/*` (4000) → MySQL/MariaDB (3306).

Mentorship: directory → filter → personal statement → Pending → Accept/Decline → Active → sessions → Completed.

Sign-up: registration number → sheet lookup → pending user → admin verify → JWT login.

### 4.3 Data design

Core tables: Departments, Users, Profiles, Skills, Profile_Skills, Jobs, Job_Applications, Events, Event_Participants, Mentorships, Mentorship_Requests, Mentorship_Sessions, Employment_History, Notifications. Foreign keys use ON DELETE CASCADE. Queries use `mysql2` placeholders.

---

## 5. Results and Discussion

Seeded demo: admin pending count, alumni directory, Referral Hub, mentorship board, events, viewer reports.

Portal: http://127.0.0.1:3000/  
API: http://127.0.0.1:4000/api/health  

Demo password: `Password123!`  
admin@usp.edu.pk · alumni@usp.edu.pk · student@usp.edu.pk · viewer@usp.edu.pk · pending@usp.edu.pk

Objectives in 1.3 are met in v1.0. Stack change versus June SRS is Next.js + Express; FR-1–FR-10 are unchanged.

---

## 6. Conclusion

### 6.1 Summary

The system replaces spreadsheet alumni records with verified identities, profiles, referrals, events, mentorship and accreditation extracts.

### 6.2 Contributions

Sheet-based sign-up, four-role RBAC, Alumni–Student Bridge, alumni Referral Hub, CSV/PDF reports, USB/Docker run path.

### 6.3 Future work

Native app, WebSocket chat, AI matching, LMS sync, bulk import, analytics dashboard, Urdu UI (SRS 7.4).

---

## 7. References

1. Sanyha Fatima & Hamna Maqsood. (2026). Software Requirements Specification: Alumni Management and Networking System (FYDP-I). University of Southern Punjab, Multan.  
2. IEEE Std 830-1998.  
3. Pressman & Maxim (2020). Software Engineering: A Practitioner’s Approach.  
4. Sommerville (2016). Software Engineering.  
5. HEC Pakistan computing accreditation standards.  
6. Next.js, Express, MySQL/MariaDB, RFC 7519, OWASP Top Ten, React documentation.

---

## 8. Appendices

USB: printed ring-bound report; digital PDF; source without node_modules/.next; schema and dataset; 7-point README.

---

## 9. Glossary

**AMNS** — Alumni Management and Networking System (this title). **AMPNS** — working title in the FYDP-I SRS. **RBAC**, **JWT**, **Referral Hub**, **Alumni–Student Bridge**, **Accreditation Viewer**, **HEC** — as used in the body.

---

## 10. Implementation and Deployment Plan

Install Node 20, start XAMPP MySQL or Docker, copy `.env.example` to `apps/api/.env`, `npm install` in api and web, `npm run dev` both. Or `docker compose up --build`. Only one process may bind port 3306.

---

## 11. User Guide

Open http://127.0.0.1:3000. Register with a sheet registration number, then wait for admin verify — or use a seeded account. If fetch fails, prefer 127.0.0.1. If “No record found”, the number is not on the shared sheet.

**Contact:** Sanyha Fatima (BSCS-023R22P-1), Hamna Maqsood (BSCS-023R22-37). Supervisor: Ms. Sonia Jamil.
