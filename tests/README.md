# Verification and regression suites

## Read-only checks on the EC2 deployment

Run from the root. Select the correct mode. The probes run on the host against Nginx. Python 3 and Compose are sufficient. The auth probe uses a hidden terminal prompt and in-memory cookies.

```bash
mode=reuse
bash ops/verify.sh "$mode"
python3 ops/auth-check.py
```

Repeat for the required accounts. A 200 from /health checks database connectivity. Verify markup, browser JavaScript, login and data visibility separately. Compare role menus, student ownership and dashboard totals. The [manual](../docs/Proxitech-Portal-Manual.pdf) gives screenshots. The [checklist](../docs/DEMO-CHECKLIST.md) covers the functional walkthrough.

During an approved maintenance window, record a known student, fee balance and document ID privately. Download that document through an authorized session and compute its SHA-256 locally. Restart only this project and compare the same values after login.

```bash
bash ops/stack.sh "$mode" stop
bash ops/stack.sh "$mode" up -d --no-build --wait --wait-timeout 240
bash ops/verify.sh "$mode"
```

Existing records and file bytes should match. If anything differs, check project selection and both volume names before adding data. Never use real identity documents for tests.

## Mutating suites for disposable data only

These scripts add users, courses, payments, records and a synthetic PDF. Do not run them against preserved client records. Use a separate checkout on a development host with a new .env, its own database and untouched seed passwords. Start all six services as described in [installation](../docs/INSTALLATION.md). The scripts are not baked into any running service. Node 22.12+ or 24 uses built-in fetch. The Python suites need Playwright and a trusted local Chromium binary. Use an unprivileged, isolated test environment because the launch configuration disables Chromium sandboxing.

```bash
python3 -m venv .venv
.venv/bin/python -m pip install playwright
export CHROMIUM_PATH="$(command -v chromium || command -v chromium-browser)"
test -x "$CHROMIUM_PATH"
export HTTP_PORT=9091
unset URL DEMO_PASSWORD
node --env-file=.env tests/accounts.mjs
sleep 6
node --env-file=.env tests/smoke.mjs
sleep 6
.venv/bin/python tests/browser.py
.venv/bin/python tests/admission.py
```

On Ubuntu install python3-venv and Chromium if needed. Use the generated hex credentials. The Python scripts read DEMO_PASSWORD from .env in the checkout. All tests must target the same disposable stack. Do not copy a live environment file into the test checkout.

- accounts.mjs checks curriculum, signup validation, private profiles, password revision, session invalidation and staff permissions.
- smoke.mjs checks nine roles, anonymous rejection, admission, student isolation, course and batch assignment, attendance, ledger rules, learning, placement, notifications and document access.
- browser.py checks public enquiry, admin navigation, role dashboards, simulated failure, receipts and viewport width.
- admission.py checks enquiry conversion, the generated login, payment and receipt through Chromium.

Expect a zero exit from each command. Stop on the first failure. For 401 check for changed seed credentials. For 503 let the gateway rate limit cool down. For browser failures verify the executable, port, network and selectors. Update the tests with new routes, controls and authorization rules. Never include passwords or full private responses in failure messages.
