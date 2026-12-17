# Proxitech Student Management System

A single-institute demonstration with a public training catalogue, an admin portal and a shared role-based portal. The three Vite builds share React components, TypeScript, Tailwind, Inter, Lucide and Recharts. Each frontend runs in its own Nginx container. ASP.NET Core 8 serves a same-origin API with password hashing, cookie sessions and server-side access checks.

```text
Browser → Nginx gateway (only published port)
          ├─ /             → website
          ├─ /admin/       → admin
          ├─ /portal/      → student and staff
          └─ /api/, /health → ASP.NET Core → EF Core / Npgsql → PostgreSQL 16
                                         └─ private PDF volume
```

## Run locally

Use Docker with Compose v2 and BuildKit, Git, Bash and OpenSSL. Allow ample space for .NET and Node build layers. On a fresh checkout run the following once.

```bash
git clone --branch demo/student-management https://github.com/Pruthviraj7733/proxitech-student-management-system.git
cd proxitech-student-management-system
umask 077
printf 'POSTGRES_PASSWORD=%s\nDEMO_PASSWORD=%s\nDEMO_MODE=true\nHTTP_PORT=8080\n' "$(openssl rand -hex 24)" "$(openssl rand -hex 12)" > .env
docker compose config -q
docker compose up -d --build
docker compose ps
curl -f http://localhost:8080/health
grep '^DEMO_PASSWORD=' .env
```

Keep .env private. POSTGRES_PASSWORD initializes the database. Use hex values to avoid connection-string delimiters. DEMO_PASSWORD must have at least 12 characters. DEMO_MODE=true enables seeding, login and Swagger. Turning it off does not provision production authentication. HTTP_PORT defaults to 80. The setup example uses 8080. Reuse the same environment on restart. Changing the file does not rotate existing database passwords or account hashes.

## Login and demonstration

- Public site at http://localhost:8080/ with syllabus, course fees and enquiry capture.
- Admin at http://localhost:8080/admin/ for admin@proxitech.demo or superadmin@proxitech.demo.
- Role portal at http://localhost:8080/portal/ for student@proxitech.demo, trainer@proxitech.demo, accountant@proxitech.demo, counsellor@proxitech.demo, placement@proxitech.demo, hr@proxitech.demo and operations@proxitech.demo.
- All demo logins use the generated DEMO_PASSWORD. Newly admitted students sign in with their registration email and the same password. Staff login on the website redirects non-admin roles to the role portal.
- Use separate browser profiles to demonstrate simultaneous roles. Refresh after edits by another role. Use only synthetic records.

Follow [the walkthrough](docs/DEMO-CHECKLIST.md) from enquiry through admission, training, collections and placements. See [status and verification](docs/SRS-IMPLEMENTATION-STATUS.md) before presenting.

## Ubuntu EC2

Use a fresh Ubuntu 24.04 LTS instance, for example 2 vCPUs, 4 GB RAM and 30 GB disk. Restrict inbound SSH to your own IP. Keep ports 8080 and 5432 closed to public access during setup. On the instance run these commands with a GitHub login that can read the repository.

```bash
sudo apt-get update
sudo apt-get install -y docker.io docker-compose-v2 git openssl curl
sudo systemctl enable --now docker
git clone --branch demo/student-management https://github.com/Pruthviraj7733/proxitech-student-management-system.git
cd proxitech-student-management-system
umask 077
printf 'POSTGRES_PASSWORD=%s\nDEMO_PASSWORD=%s\nDEMO_MODE=true\nHTTP_PORT=8080\n' "$(openssl rand -hex 24)" "$(openssl rand -hex 12)" > .env
sudo docker compose config -q
sudo docker compose up -d --build
sudo docker compose ps
curl -fsS http://127.0.0.1:8080/health
grep '^DEMO_PASSWORD=' .env
```

For a private walkthrough, forward the gateway from your computer with `ssh -i /path/to/key.pem -N -L 8080:127.0.0.1:8080 ubuntu@EC2_PUBLIC_IP` and use the local URLs above. For direct remote access place an HTTPS listener with a valid certificate in front of the gateway, restrict 443 to trusted client IPs and allow 8080 only from the load balancer security group. Preserve paths and forward /api and /health. Avoid sending credentials over public HTTP. No AWS resources were provisioned.

## Source and API

- frontend/main.tsx handles public content and login. frontend/Portal.tsx implements navigation, dashboards, tables and actions. Vite BASE_URL selects each experience.
- backend/Program.cs implements the API. Access.cs defines role menus, writes, visibility and balances. Model.cs contains the EF model, initial migration and fixtures.
- nginx/ contains the gateway and SPA fallback. docker-compose.yml defines six services, their dependencies, health checks and named volumes.
- Swagger UI is at /api/swagger/index.html and OpenAPI JSON at /api/swagger/v1/swagger.json. GET /api/catalog and POST /api/enquire are public. POST /api/login takes email and password. Send the returned session cookie on GET /api/data and POST /api/save, /api/remove/{id}, /api/logout. Send JSON for writes. POST /api/file/{id} accepts a PDF body with X-Upload set, GET downloads the authorized file.
- Records use a kind, display name, status, date, notes and optional student, batch and related record IDs. A new payment or refund needs a unique token UUID. Confirmed payment IDs identify printable receipts. Outstanding equals course fee less approved discount less confirmed payments plus refunds. Installments describe the schedule. Payment posting uses the aggregate account balance. Cancellation, waivers and credit adjustments are deferred.

## Verification and operations

```bash
npm ci
npm run build
dotnet build backend
docker compose ps
docker compose logs --tail=80 proxitech-api proxitech-nginx
docker compose exec proxitech-db pg_isready -U postgres -d sms
docker compose restart
```

The optional local builds require Node 22.12+ or 24 and .NET 8 SDK. The following tests create records. Use a disposable demo database only. The browser test needs Python Playwright and Chromium at /usr/bin/chromium.

```bash
node --env-file=.env tests/smoke.mjs
HTTP_PORT=8080 python3 tests/browser.py
HTTP_PORT=8080 python3 tests/admission.py
```

PostgreSQL data and uploads persist in the database and documents volumes across restarts and normal docker compose down. Keep both volumes and .env together. Do not use down -v with data you need. Startup applies migrations and seeds an empty account table. Use one API replica. Recreating the API may invalidate sessions. Restart the gateway after separately replacing upstream containers if it returns 502. If startup fails, check the database health, disk space, available port and .env values. Inspect logs without sharing passwords.

## Production boundary

This is a private demo. The shared password allows impersonation of every role. Use dedicated identity provisioning, unique credentials, MFA for admins, account recovery, login throttling per user, HTTPS, secure cookies and durable encrypted key management before real use. Replace the single-institute record model with typed domain tables and resource policies, add pagination on the server, complete audit controls, tested backups and restore, malware scanning, encrypted document storage and retention rules. Use real gateway order creation, signed callbacks, replay protection and reconciliation before accepting money. External email, SMS and WhatsApp delivery are deferred. The demo sends only in-app notices. Replace the inline Logo component with the approved original artwork before release.
