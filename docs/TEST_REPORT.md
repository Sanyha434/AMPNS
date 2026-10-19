# SRS test report (Section 6.2)

Environment: local AMS API (`http://localhost:4000`) + seeded MySQL.  
Runner: `npm run test:srs` from the repository root.  
Password used: `Password123!`

| Test Case ID | Description | Expected | Result | Evidence |
|---|---|---|---|---|
| TC-AUTH-01 | Verified alumni login returns JWT | HTTP 200 + token | Pending live run | `apps/api/src/srs-tests.ts` |
| TC-AUTH-02 | Wrong password fails clearly | HTTP 401 | Pending live run | same |
| TC-AUTH-03 | Student cannot call admin users API | HTTP 403 | Pending live run | same |
| TC-PROF-01 | Alumni can save a complete profile | HTTP 200 + profile | Pending live run | same |
| TC-PROF-02 | Privacy toggle hides contact from non-batch-mates | `contactHidden` or null phone | Pending live run | same |
| TC-JOB-01 | Alumni post appears on Referral Hub | HTTP 201 | Pending live run | same |
| TC-JOB-02 | Recommend notifies department students | Notification list contains job | Pending live run | same |
| TC-EVT-01 | Admin event appears on calendar | HTTP 201 | Pending live run | same |
| TC-EVT-02 | RSVP writes Event_Participants | HTTP 200 | Pending live run | same |
| TC-MENT-01 | Student can request Open-to-Mentor alumni | HTTP 201 or 409 duplicate | Pending live run | same |
| TC-MENT-02 | Accept sets Mentorships.Status = Active | HTTP 200 active | Pending live run | same |
| TC-RPT-01 | Dashboard shows alumni and mentorship counts | totals.alumni is a number | Pending live run | same |

Re-run after `docker compose up` and paste PASS/FAIL from the console into the Result column for the bound thesis copy.

## Non-functional notes (SRS 6.4)

- SQL injection: all queries use `mysql2` placeholders (`?`). Do not concatenate user input into SQL.
- JWT tampering: `requireAuth` verifies HS256; invalid tokens return 401.
- Responsiveness: CSS layout collapses sidebar/grids below 960px (Chrome device mode: iPhone / 1080p).
- Load testing with JMeter is optional for v1.0 and not required to close the functional register above.
