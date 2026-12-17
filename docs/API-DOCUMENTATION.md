# HTTP API

Open /api/swagger/index.html and /api/swagger/v1/swagger.json in demo mode. Use the same origin as the portal. Send JSON with Content-Type application/json for writes except raw document uploads. Swagger operations can change records. Use synthetic data in a private environment.

| Method and path | Scope and payload |
|---|---|
| GET /health | Public database connectivity. 200 or 503, possibly an empty body. |
| GET /api/catalog | Active courses with IDs, names, fees and overview. |
| GET /api/syllabus | Published module IDs, titles, notes and course links. |
| POST /api/enquire | Public name, email and notes. Creates a lead. |
| POST /api/signup | Public in demo mode. name, username, email, password, confirmPassword and numeric course ID. No privileged role. |
| POST /api/login | email accepts an email or username. Send password. Returns role and sets a cookie. |
| POST /api/logout | Send an empty JSON object to sign out. |
| GET /api/data | Current identity, menu, writes, permitted rows, profile, completion and authorized directory. Treat the response as sensitive. |
| POST /api/password | currentPassword, password and confirmPassword. Revokes older sessions. |
| POST /api/profile | Complete details dictionary and photo as base64 JPEG or null. Replacement semantics. Returns completion percentage. |
| POST /api/staff | Administrator provisioning. Registration fields with role instead of course. Only Super Admin can provision Admin. |
| POST /api/save | Authorized record creation or edit. Include kind, name and required relationships. Existing id updates a row. Payments and refunds require a unique UUID token. |
| POST /api/remove/{id} | Restricted admin removal. Core student, admission, financial and audit records are protected. |
| POST /api/file/{id} | Authorized Documents row. Send X-Upload: pdf and raw PDF bytes with Content-Length up to 5,000,000 bytes. |
| GET /api/file/{id} | Authorized download. Unavailable or inaccessible files return 404. |

The four-hour ASP.NET Core session uses SameSite Strict and server-side revision checks. There is no bearer token or JWT issuer. Expect 400 for invalid fields, 401 for invalid login or expired sessions, 403 for denied access, 409 for duplicate or linked records and 415 for unsupported writes. Nginx can return 413 on request size or 503 on rate limiting. The gateway limits selected authentication and public form endpoints to two requests per second per IP with a burst of 15.

Run `python3 ops/auth-check.py` on the host for a hidden-input login and scope check. See tests/accounts.mjs and tests/smoke.mjs for executable payloads. Never log raw cookies, profiles, hashes or credential bodies.
