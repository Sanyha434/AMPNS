# How to fill the FYDP-II USB (deadline 19 October 2026)

Do this on a PC the day you submit. Use an empty flash drive labelled **AMPNS / Sanyha Fatima & Humna**.

## Folder layout on the USB

```
AMPNS-FYDP-II/
  README.md
  01-Final-Report/
    FYDP-II_Final_Report.md
    FYDP-II_Final_Report.pdf          ← after you export/print
  02-Source-Code/
    (copy of D:\USP — see exclusions below)
  03-Database/
    ampns-schema.sql
    DATABASE_NOTES.md
  04-Academic-Notes/                  ← optional
    DEMO_SCRIPT.md
    TEST_REPORT.md
    DIAGRAMS.md
    HEC_ACCREDITATION.md
```

## Copy checklist

1. Copy `docs/FYDP-II/README.md` → USB `README.md` (root of the drive or of `AMPNS-FYDP-II`).
2. Copy `docs/FYDP-II/FYDP-II_Final_Report.md` → `01-Final-Report/`.
3. Open that report in **Microsoft Word** (File → Open) or paste into Word. Set title page, page numbers, and 1.15 line spacing. **Print one ring-bound copy** for the supervisor. Export **PDF** onto the USB as well.
4. Copy `docs/FYDP-II/ampns-schema.sql` and `DATABASE_NOTES.md` → `03-Database/`.
5. Copy the project source into `02-Source-Code/`:

   **Include:** `apps/api/src`, `apps/web/app`, `apps/web/components`, `apps/web/lib`, `mysql`, `docs`, `docker-compose.yml`, `package` json files, `.env.example`, `README.md`

   **Exclude:** `node_modules`, `apps/web/.next`, `.git` (optional to include), any `.env` that contains a real Resend API key (use `.env.example` instead)

6. Optional: copy `docs/DEMO_SCRIPT.md`, `docs/TEST_REPORT.md`, `docs/DIAGRAMS.md`, `docs/HEC_ACCREDITATION.md` into `04-Academic-Notes/`.

7. Plug the USB into another PC and confirm `README.md` opens and the report PDF opens.

## Printed item (not the USB)

- One complete **ring-bound** FYDP-II final report per group.
- Submit to your supervisor by **19 October 2026**.
- You must already have submitted FYDP-I **SRS**, **Project Allocation Form**, and **Progress Report Form**, or you are not eligible.

## If Word asks for a PDF

In Word: File → Save As → PDF. Name it `FYDP-II_Final_Report.pdf`.
