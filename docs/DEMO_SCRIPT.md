# 8-minute viva demo script

Password for all seeded users: `Password123!`

## 1. Problem (30s)

Open the login page. Speak: alumni data today lives in spreadsheets and WhatsApp groups. There is no verified identity, no mentorship lifecycle, and no export the Accreditation Office can attach to an HEC submission. AMS is the ledger and the bridge.

## 2. Register from university records (45s)

Open **Request an account**. Enter a sheet registration number, confirm the retrieved name/email, set a password, and submit. The account stays pending until an administrator verifies the University ID.

## 3. Admin portal (2 min)

Sign in as `admin@usp.edu.pk`.

- **Verify users:** open the seeded `pending@usp.edu.pk` row (or the account you just registered) → **Verify**. Try **Suspend** on a test row if asked about abuse control.
- **Departments:** open **Departments** → add or rename a code (e.g. `AI`) so dropdowns across the portal pick it up without a code change.
- **Job posts:** open a listing → **Close listing** / **Reopen listing**. Applications across all posts are visible.
- **Mentorship:** Accept / Suspend / Get in Touch on student requests (students request mentors from **Find a mentor**).
- **Events:** create and edit campus events, then review attendance.
- **Reports:** generate employment, mentorship, or event participation and export CSV/PDF.

## 4. Alumni profile, job, mentor badge (2 min)

Sign out. Sign in as `alumni@usp.edu.pk` (Ayesha Khan).

- **My profile:** three-step builder + completeness bar. Confirm **Open to mentor** and privacy toggle.
- **Referral Hub → Post a listing:** title, company, deadline, tick **Recommend to students in my department**. Submit.

## 5. Student applies and requests mentorship (2 min)

Sign in as `student@usp.edu.pk` (Ali Raza).

- **Notifications:** recommended job from Ayesha’s department.
- Open the job → **Apply via Referral Hub**.
- **Find a mentor:** filter Computer Science → open Ayesha → personal statement (5–200 characters) → send.

## 6. Alumni accepts (30s)

Back to alumni → **Mentorship** → **Accept**. Status becomes `active`. Use **Get in Touch** to email the student, or **Suspend** to close the request.

## 7. Reports (1 min)

Sign in as `viewer@usp.edu.pk`.

- **Reports:** Mentorship programme → Generate → **Export CSV** and **Export PDF**.
- Repeat Alumni employment if asked about HEC graduate outcomes.

## 8. Event RSVP (45s)

As admin (`admin@usp.edu.pk`) → **Events → Create event** (or use a seeded event). As student, **RSVP**. Show capacity `GoingCount/Capacity`. Try a second RSVP to show the already-RSVP’d path.

## 9. Close (30s)

Limitations: no native app, no WebSocket chat, no AI matching, no offline mode. Future work is already written in SRS 7.4. The v1.0 claim is a complete, role-safe Alumni–Student Bridge with institutional exports.
