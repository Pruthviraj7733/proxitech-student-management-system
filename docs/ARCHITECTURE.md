# Request flow and ownership

The repository is a modular demo with three static builds and one ASP.NET Core process. The browser uses relative URLs. Only the gateway publishes a port.

```text
Browser → EC2 9091 → proxitech-nginx:80
                       ├─ /         → proxitech-website:80 → dist/site
                       ├─ /admin/   → proxitech-admin:80   → dist/admin
                       ├─ /portal/  → proxitech-portal:80  → dist/portal
                       └─ /api/ and /health → proxitech-api:8080
                                               ├─ proxitech-db:5432 → database
                                               └─ /app/uploads     → documents
```

A page request receives index.html and assets. Nginx strips the application prefix when forwarding to each internal web server. Vite includes the correct asset prefix and the SPA fallback handles refresh. Hash navigation stays in the browser. The React client fetches JSON from the same gateway. Protected calls carry a cookie, which the server validates against the account revision. Access.cs selects allowed modules, writes and visible rows. EF Core uses parameterized queries and returns data through the gateway. Sign-out removes the browser session. Password changes increment the revision.

The public application creates enquiries or pending applicants. Conversion creates a student, admission and fee account in a database transaction. A signup keeps its original password. Existing staff logins map to roles. Trainer visibility depends on assigned batch email and student visibility on identity and batch. A visible menu is not an authorization boundary.

The schema uses Accounts and typed-by-kind Records with optional student, batch and linked-record references. Decimal columns hold money. A unique request token protects ledger writes against duplicate processing. Outstanding = original fee − approved discount − confirmed payments + refunds. Failed payments have zero effect. Student payments are simulated. Direct offline postings require human verification. The reconciliation view aggregates the local ledger.

The gateway waits for healthy web and API services. The API waits for pg_isready, then migrates and conditionally seeds. Health checks alone cannot prove successful login, cross-account isolation, document recovery or correct frontend asset routing. Follow the [verification guide](../tests/README.md).
