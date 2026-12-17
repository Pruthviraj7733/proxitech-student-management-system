# SRS coverage and verification

## Account and curriculum update

- The updated API migrated an existing test database. Signup, duplicate and invalid credentials, restricted staff creation, administrator creation restrictions, username and email sign-in, incorrect current passwords, revocation of other sessions and rejection of the previous password were tested.
- Chromium verified partial profile saving, photo upload, 100% completion, admission and retention of login and profile. Eight distinct department forms were checked at 390 px. The updated five course pages offer seven linked modules each, direct PDF downloads and printing. Course outlines are original teaching proposals and require institute review.
- Personal information is self-reported. The demo still lacks identity verification, recovery, malware scanning and production-grade data protection. Full clean Docker image builds and the live EC2 upgrade were not run. Tests used locally compiled outputs loaded into the six existing containers.

## Initial delivery

This delivery covers selected demo workflows from SRS v1.0. A tested workflow means the listed checks passed. It does not imply every field, edge case or screen in that module was exercised.

| Area | Status | Scope and gaps |
| --- | --- | --- |
| Public experience | Implemented and tested | Course listing, enquiry submission, admin visibility. Sample programmes. About and contact use hash routes. |
| Brand | Partially implemented | Blue and red theme with an inline vector approximation of the supplied image. Original image bytes were unavailable. |
| Authentication and authorization | Implemented and tested | Nine seeded roles, hashed passwords, cookie login, anonymous rejection, student isolation and rejected cross-account reads and writes. Static permissions. |
| Enquiries and admissions | Implemented and tested | Lead update, conversion, student edit, automatic admission, discounted fee and new login. Follow-up dates and notes are stored on the lead. No counsellor ownership queues. |
| Academics | Implemented and tested | Course, fee, batch, seeded trainer login, allocation and daily attendance. One current batch per student. Reassignment does not reprice the admission. |
| Finance | Implemented and tested | Installment entry, verified offline recording, confirmed and failed demo payments, negative amount and duplicate rejection, refund and receipt view. Aggregate balance only. Reconciliation is a summary. No automatic installment allocation, tax ledger or maker-checker. |
| Payments and delivery | Simulated | Demo success/failure selector, no money or payment credentials. Student notices are database records. No external provider calls. |
| Learning | Implemented and tested | Assignment creation, text submission, evaluation and student feedback. Evaluation shares the answer notes field. |
| Placements | Implemented and tested | Company, linked job, interview, placement status and student visibility. No automated matching. |
| Documents | Partially implemented | Private volume, PDF size and header checks, upload and cross-account denial tested. No antivirus or document approval process. |
| Timetable, materials, assessments, expenses, support, certificates | Implemented but not tested end to end | Shared record forms and lists, date and note fields, printable details. No automatic course completion or certificate signing. |
| Staff, HR and operations | Partially implemented | Dashboard and navigation tested. Staff, trainer, leave, attendance and task registers use basic forms. Use Users & roles to provision a staff login. The staff register alone does not create one. |
| Reports and administration | Partially implemented | Metrics, charts, totals, audit entries, user and permission views. Settings store notes only. Only Super Admin can provision Admin accounts. Student and ledger removal restricted. |
| Schema and migration | Partially implemented | EF migration, account and typed-by-kind record tables with self references, unique indexes, numeric amounts and transaction locks. Simplified shared table in place of per-module entities. No multi-tenant isolation. |
| Deployment | Partially implemented | Compose config validated. Six healthy services locally with host-compiled runtime images. The full multi-stage Docker build exceeded local storage. EC2, TLS and normal clean Docker build remain unverified. |
| Production extensions | Deferred | MFA, identity lifecycle, editable permissions, payroll, detailed HR workflows, S3, messaging adapters, real Razorpay, export packs, complete security audit and recovery drills. |

## Checks run

- .NET 8 SDK build completed with zero errors and warnings. TypeScript and Vite built all three applications. Vite reported library directive and bundle-size warnings.
- PostgreSQL initialized with demo fixtures. OpenAPI JSON and health returned HTTP 200 via Nginx. All six container checks passed. Restarting PostgreSQL, the API and Nginx preserved 257 of 257 records.
- tests/smoke.mjs exercised real HTTP calls through the gateway and persisted synthetic records. tests/browser.py ran against Chromium for public enquiry, all role dashboards, admin navigation, simulated failure and receipt view. Mobile checks verify document width after layout settles.
- The verification environment used locally published .NET and Vite outputs copied into the runtime Docker stages with image-name overrides. The final source includes a minor seed loop correction for 16 initial students. The already seeded test volume retained its original fixtures.
- The application remains a demo. Next validate a clean Compose build on a larger host, replace the logo with the original asset, split the record schema by domain, and harden identity and financial controls before a production pilot.
- A separate Chromium journey submitted a new enquiry, admitted the applicant, logged in with the generated account, simulated a successful payment and opened the receipt.

## Main branch deployment documentation review

Reviewed the source merged at cb99476. Re-ran npm ci, TypeScript and all three Vite builds, .NET 8 build using restored dependencies, Compose config validation, Nginx configuration check, both Node suites and both Chromium suites on isolated local demo data. All passed. The browser tests used the existing six local runtime containers on port 8080. No clean EC2 deployment was run.

The gateway probe confirmed three pages, JavaScript assets, nested SPA paths, database health, catalogue, syllabus, OpenAPI and anonymous rejection. Local PostgreSQL 16 TCP authentication, read-only PG_VERSION detection, four expected EF migrations, custom-format dump and isolated restore were checked. While the admission test was still writing, counts changed. After tests finished, the repeated restore matched 36 accounts, 463 records and four migrations. This illustrates why the runbook stops writers for coordinated backups. The lightweight archive helper produced a readable document tarball. Full file restoration and recovery cutover were not tested.

The constrained local Docker storage could not accommodate another PostgreSQL helper container. The runbook now uses the smaller Nginx Alpine image for read-only filesystem checks and document archives. The full uncached Docker build, EC2 credentials, actual EC2 volumes, security group, DNS, TLS, live traffic and KIND coexistence remain unverified. Do not infer readiness from configuration checks alone.

Both project configurations passed the 9091 validator with private test values. The validator rejected an 8080 mapping. The new interactive login probe passed against the local 8080 gateway with Admin, Student and Trainer. Documentation links and Bash examples were checked. The automated application suites passed again after updating test diagnostics and Chromium path handling.
