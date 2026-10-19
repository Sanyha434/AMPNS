# AMS diagrams (export to PNG for the bound SRS)

Paste each mermaid block into [mermaid.live](https://mermaid.live) or VS Code Markdown preview and export PNG for Figures 1–6.

## Figure 1 — Three-tier architecture

```mermaid
flowchart LR
  subgraph presentation [Tier 1 Presentation]
    Browser[Browser]
    NextApp[Next.js App Router]
    Browser --> NextApp
  end
  subgraph application [Tier 2 Application]
    API[Express REST API]
    JWT[JWT RBAC middleware]
    API --> JWT
  end
  subgraph data [Tier 3 Data]
    DB[(MySQL 8)]
  end
  NextApp -->|JSON cookie or Bearer| API
  JWT --> DB
```

## Use cases by actor

```mermaid
flowchart TB
  student[Student]
  student --> s1[Search alumni profiles]
  student --> s2[Apply via Referral Hub]
  student --> s3[Request a mentor]
  student --> s4[RSVP to events]
```

```mermaid
flowchart TB
  alumni[Alumni]
  alumni --> a1[Manage professional profile]
  alumni --> a2[Post job listings]
  alumni --> a3[Refer students]
  alumni --> a4[Accept or complete mentorship]
  alumni --> a5[RSVP to events]
  alumni --> a6[Create campus events]
```

```mermaid
flowchart TB
  viewer[Accreditation Viewer]
  viewer --> v1[View statistics]
  viewer --> v2[Export CSV and PDF]
```

## Mentorship activity

```mermaid
flowchart TD
  startNode[Student opens mentor directory] --> filterNode[Filter dept year industry]
  filterNode --> openNode{Open to mentor?}
  openNode -->|no| stopNode[Request disabled]
  openNode -->|yes| stmt[Write personal statement]
  stmt --> pending[Status Pending]
  pending --> alumniAct{Alumni decision}
  alumniAct -->|decline| declined[Status Declined]
  alumniAct -->|accept| active[Status Active]
  active --> notes[Optional session notes]
  notes --> done[Status Completed]
```

## Mentorship sequence

```mermaid
sequenceDiagram
  participant Student
  participant NextUI as Next.js
  participant API as Express API
  participant DB as MySQL
  participant Alumni
  Student->>NextUI: Send request + statement
  NextUI->>API: POST /api/mentorships
  API->>API: JWT role equals student
  API->>DB: INSERT Mentorships Pending
  API->>DB: INSERT Notification for alumni
  API-->>NextUI: 201 mentorship
  Alumni->>NextUI: Accept
  NextUI->>API: PATCH action accept
  API->>DB: UPDATE Status Active
  API->>DB: Notify student
  API-->>NextUI: mentorship Active
```

## DFD Level 0

```mermaid
flowchart LR
  alumniExt[Alumni]
  studentExt[Students]
  accExt[Accreditation]
  sys[AMS core]
  alumniExt -->|profiles jobs RSVP mentorship events| sys
  studentExt -->|applications requests RSVP| sys
  sys -->|listings confirmations notifications| alumniExt
  sys -->|listings confirmations notifications| studentExt
  sys -->|reports CSV PDF| accExt
```

## ERD (logical)

```mermaid
erDiagram
  Users ||--o| Profiles : has
  Profiles ||--o{ Profile_Skills : tagged
  Skills ||--o{ Profile_Skills : used
  Users ||--o{ Jobs : posts
  Jobs ||--o{ Job_Applications : receives
  Users ||--o{ Job_Applications : applies
  Users ||--o{ Events : creates
  Events ||--o{ Event_Participants : tracks
  Users ||--o{ Event_Participants : rsvps
  Users ||--o{ Mentorships : mentors
  Users ||--o{ Mentorships : mentee
  Users ||--o{ Notifications : receives
```

## Class sketch (implementation)

```mermaid
classDiagram
  class User {
    userId
    email
    role
    isVerified
  }
  class Profile {
    completeness
    mentorBadge
    hideContact
  }
  class Job {
    title
    recommendToDepartment
  }
  class Mentorship {
    status
    personalStatement
  }
  class Event {
    capacity
    eventDate
  }
  User --> Profile
  User --> Job
  User --> Mentorship
  User --> Event
```
