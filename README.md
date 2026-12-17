# Proxitech Student Management System

A private training-institute demonstration covering enquiry, admission, course allocation, attendance, learning, fee collection and placement. Students have individual records. Staff share an operational database with role-specific access. The aim is to replace disconnected spreadsheets and keep admissions, teaching and finance consistent.

**Existing Ubuntu EC2 host on port 9091** — follow the [ordered deployment runbook](docs/DEPLOYMENT.md). It starts with an existing checkout, zero running application containers and two retained volumes. The default recommendation is option A. Option B creates a separate empty installation without deleting the original data.

[Illustrated 32-page manual](docs/Proxitech-Portal-Manual.pdf) · [Client walkthrough](docs/DEMO-CHECKLIST.md) · [Verification history and limitations](docs/SRS-IMPLEMENTATION-STATUS.md)

## Architecture and application flow

```text
Browser → host 9091 → proxitech-nginx:80
                     ├─ /             → proxitech-website:80
                     ├─ /admin/       → proxitech-admin:80
                     ├─ /portal/      → proxitech-portal:80
                     └─ /api/, /health → proxitech-api:8080
                                         ├─ proxitech-db:5432 → database
                                         └─ /app/uploads → documents
```

The gateway returns static application files first. React then requests JSON over the same origin. The API validates the session, role and resource ownership before reading or writing PostgreSQL through EF Core. It returns scoped JSON or an authorized file through the gateway. See [request flow and financial rules](docs/ARCHITECTURE.md).

| Component | Stack and dependencies |
|---|---|
| Public, administrator and user interfaces | React and React DOM 19.3.1, TypeScript 5.9.3, Vite 8.4.4, Node 22 Alpine builder |
| UI and exports | Tailwind CSS 3.4.19, PostCSS 8.5.35, Autoprefixer 10.7.1, Inter 5.3.2, Lucide React 1.94.0, Recharts 3.11.3, jsPDF 4.2.1 |
| API | C# and ASP.NET Core .NET 8 SDK/runtime, built-in password hashing and cookie sessions, EF Core 8 via Npgsql.EntityFrameworkCore.PostgreSQL 8.0.11, Swashbuckle 6.9.0 |
| Storage and routing | PostgreSQL 16 Alpine, Nginx 1.27 Alpine, Docker Engine, Compose v2+ and BuildKit, Linux bridge and named volumes |
| Development and checks | npm lockfile, Prettier 3.10.3, Node 22.12+ or 24, Python 3, Playwright and Chromium |

Container tags select version lines and can move. Review supported security patches and pin audited digests before production. The source of dependency versions is package-lock.json and backend/Api.csproj.

## Repository map

| Location | Responsibility |
|---|---|
| [frontend](frontend/README.md), index.html, package.json, package-lock.json, tsconfig.json, postcss.config.js | Public pages, admin and role portals, profiles, charts, syllabus PDF, TypeScript and CSS build |
| [backend](backend/README.md) | Program.cs HTTP API, Access.cs policies, Model.cs schema and seed, Accounts.cs, Profiles.cs and Curriculum.cs |
| docker-compose.yml, .env.example, [ops](ops/README.md) | Six services, environment template, project selection, initial deployment, backup and verification |
| [nginx](nginx/README.md) | gateway.conf for routing and limits, site.conf for SPA refresh |
| [tests](tests/README.md) | API integration and browser journeys |
| [docs](docs/DEPLOYMENT.md), [AGENTS.md](AGENTS.md) | Runbooks, manual, coverage and documentation maintenance |

## Login directory

Use these addresses on the host or through the tunnel below. The example emails are seeded login identifiers. They do not provide mailboxes.

| Experience | Account or URL | Responsibilities |
|---|---|---|
| Website | http://localhost:9091/ | Catalogue, syllabus download and print, enquiries and signup |
| Admin and Super Admin | admin@proxitech.demo, superadmin@proxitech.demo | Admissions, students, courses, batches, staff provisioning, finance, analytics, permissions and audit |
| Student | student@proxitech.demo | Profile, schedule, attendance, materials, assignments, assessments, fees, receipts, support and placements |
| Trainer | trainer@proxitech.demo | Assigned batches, attendance, coursework and evaluation |
| HR | hr@proxitech.demo | Staff register, staff attendance and leave |
| Accountant | accountant@proxitech.demo | Installments, offline collection, refunds, expenses and reconciliation |
| Counsellor | counsellor@proxitech.demo | Enquiries, follow-ups and conversion |
| Placement | placement@proxitech.demo | Companies, openings, interviews and offers |
| Operations | operations@proxitech.demo | Batch coordination, timetable, tasks, notices and support |

Use http://localhost:9091/admin/ for administrators and http://localhost:9091/portal/ for students and staff. Seed accounts use the DEMO_PASSWORD from first initialization until individually changed. A new signup at /portal/#signup creates a pending applicant. Admission preserves the chosen credentials. Direct admissions without signup use the current configured initial password. Administrators create staff logins under Users & roles. Every user can change their password and complete a department profile with a photo. Password changes revoke other sessions. Use separate browser profiles when testing roles.

## Host preparation and environment

Suggested Ubuntu 24.04 LTS baseline is 2 vCPUs, 4 GiB RAM and 30+ GB storage, with more space for backups and builds. Check actual Docker storage and memory before proceeding. Restrict inbound TCP 22 to trusted administrator IPs. Keep 5432, 8080 and 9091 closed to the public. For client access use a valid HTTPS certificate on a restricted 443 listener. Permit 9091 only from its trusted proxy or load balancer. No paid infrastructure is created by these scripts.

For a **new checkout only**, use [installation and software prerequisites](docs/INSTALLATION.md). Do not run this block in an existing repository or replace a working Docker installation.

```bash
sudo apt-get update
sudo apt-get install -y git docker.io docker-compose-v2 docker-buildx python3 curl ca-certificates iproute2 tar
sudo systemctl enable --now docker
git clone --branch main https://github.com/Pruthviraj7733/proxitech-student-management-system.git
cd proxitech-student-management-system
python3 ops/new-env.py .env
```

| Host variable | Requirement |
|---|---|
| POSTGRES_PASSWORD | Original database password for reuse. New random hex value only for an empty cluster. |
| DEMO_PASSWORD | At least 12 characters. Changing the file does not reset previously stored hashes. |
| DEMO_MODE | Set to true for seed, interactive login, public registration and Swagger. |
| HTTP_PORT | Set to 9091. The supplied example uses 9091. Compose itself falls back to 80. |

The API receives DB from Compose. POSTGRES_DB is sms. No JWT secret is used. The environment generator creates independent credentials without printing them. Protect .env and .env.fresh with permissions 600. See [configuration details](docs/INSTALLATION.md#environment-contract).

## Existing EC2 deployment from zero containers

Follow [the full procedure](docs/DEPLOYMENT.md) including the remote URL, branch, clean tree, capacity and port checks. Use the existing directory. Stop on errors. The short form below assumes the verified origin and clean main branch.

```bash
cd /opt/proxitech-student-management-system
git status -sb
git fetch origin
git pull --ff-only origin main
test "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)" && git log -1 --oneline
```

Choose **one** deployment mode. A preserves both original volumes, checks PostgreSQL 16, starts the database alone, tests authentication and backs up before migration.

```bash
bash ops/deploy.sh reuse check && bash ops/deploy.sh reuse
```

B creates new private settings, a separate Compose project and two new volumes. No existing volume is deleted. Do not run B if A is already using 9091.

```bash
python3 ops/new-env.py .env.fresh && bash ops/deploy.sh fresh check && bash ops/deploy.sh fresh
```

The helper runs config validation, pulls PostgreSQL and Nginx, builds with --parallel 1 build --pull --no-cache, starts PostgreSQL and then uses up -d --no-build --wait. Compose creates the network and volumes. EF applies four migrations before requests are served. Empty demo databases receive accounts, courses, batches, payments, attendance and linked records. Curriculum installation uses a one-time marker. Never use down -v for an upgrade.

For a new local checkout with empty storage, use these Docker commands instead of the EC2 reuse helper. The optional host developer build is included first.

```bash
npm ci
npm run build
dotnet restore backend/Api.csproj
dotnet build backend --no-restore
sudo docker compose config -q
sudo docker compose pull proxitech-db proxitech-nginx
sudo docker compose --parallel 1 build --pull --no-cache
sudo docker compose up -d --wait --wait-timeout 240
python3 ops/routes.py
```

## Verification and demonstration

On the EC2 host choose reuse or fresh consistently. PostgreSQL uses pg_isready. The API probes /health. Nginx and the static sites request their local home pages. The separate verifier checks each container, schema history, role and module counts, uploads, assets and anonymous denial.

```bash
mode=reuse
bash ops/verify.sh "$mode"
python3 ops/auth-check.py
df -h /
```

From a laptop use `ssh -i /path/to/key.pem -N -L 9091:127.0.0.1:9091 ubuntu@EC2_PUBLIC_IP`. Open the local URLs above. [Swagger UI](http://localhost:9091/api/swagger/index.html) and [OpenAPI](http://localhost:9091/api/swagger/v1/swagger.json) require demo mode. See [all endpoints](docs/API-DOCUMENTATION.md) for catalogue, syllabus, enquiry, signup, login, logout, password, profile, staff, data, save, remove and file operations.

Use the [testing instructions](tests/README.md) and [client checklist](docs/DEMO-CHECKLIST.md). Walk through course enquiry, conversion, attendance, assignment, payment, receipt and placement. Run mutating automated tests on disposable data only.

## Operations, recovery and cleanup

From the root, keep the selected mode. Run individual commands when appropriate. Do not execute the whole maintenance list during a live presentation.

```bash
mode=reuse
stack() { bash ops/stack.sh "$mode" "$@"; }
stack ps -a
stack logs --tail=50 proxitech-api
stack logs --tail=50 proxitech-nginx
sudo docker system df
```

- Restart existing containers with `stack restart`. For planned shutdown use `stack stop`. Resume with `stack up -d --wait`. Recreate the gateway after changing upstream containers.
- Before later updates stop writers with `stack stop proxitech-nginx proxitech-api`, keep PostgreSQL healthy and run `bash ops/backup.sh "$mode"`. Secure both archives and the matching revision. [Restore into a separate project](docs/DATABASE-BACKUP-RESTORE.md) and compare counts and files before switching. Follow [future update steps](docs/DEPLOYMENT.md#resume-and-future-updates).
- On missing variables or failed authentication check the selected private file and the original database credentials. On 502 verify upstream service health. On port conflicts or disk pressure identify the resource owner before changing anything. See [troubleshooting](docs/TROUBLESHOOTING.md).
- No cleanup is needed for a no-cache build. Inspect `stack images`, `sudo docker system df -v` and `sudo docker buildx ls`. Only after approval remove an individually verified unused Proxitech image with docker image rm and its exact ID. Docker build cache is shared. Leave it alone on KIND hosts. For an exclusively owned disposable builder, review docker buildx du --builder NAME and use docker buildx prune --builder NAME interactively only after approval. Never prune globally or remove persistent volumes as routine maintenance.

## Release boundary and references

The [coverage report](docs/SRS-IMPLEMENTATION-STATUS.md) separates verified workflows, simulations and remaining work. Payments are simulated, messaging is in-app, staff registers and financial reconciliation are simplified, and user profiles are self-reported. Use synthetic data. Before real deployment replace shared passwords, implement MFA, verified identities and recovery, secure cookies, encrypted durable keys, least-privilege database access, tested off-host backups, document scanning, retention controls, signed payment callbacks and audit monitoring. Verify the curriculum and original branding with the institute. Validate the clean build and HTTPS on the intended infrastructure.

Official references include [Compose](https://docs.docker.com/compose/), [Ubuntu Docker installation](https://docs.docker.com/engine/install/ubuntu/), [PostgreSQL 16 backups](https://www.postgresql.org/docs/16/backup.html), [EF migrations](https://learn.microsoft.com/ef/core/managing-schemas/migrations/), [Nginx proxying](https://nginx.org/en/docs/http/ngx_http_proxy_module.html), [Vite](https://vite.dev/guide/), [Node.js](https://nodejs.org/en/download), [.NET](https://dotnet.microsoft.com/download/dotnet/8.0) and [EC2 security groups](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/ec2-security-groups.html).
