# Public website, Admin and Student & Staff portals

All three targets use React 19, TypeScript 5, Vite 8, Tailwind 3, Inter, Lucide, Recharts and jsPDF from the root package-lock.json. index.html loads frontend/main.tsx. Vite BASE_URL selects the experience at build time. Each target serves static output via Nginx. There are no frontend secrets or runtime API host variables. Requests go to same-origin /api.

| Target | Entry and responsibilities | Verification |
|---|---|---|
| proxitech-website | / uses main.tsx for catalogue and enquiries, Syllabus.tsx for course modules, PDF downloads and printing | Open a course, download the PDF, check Print, submit a synthetic enquiry and check Enquiries |
| proxitech-admin | /admin/ uses Portal.tsx for institute records, role controls, dashboards and finance | Admin login, check Users & roles, select an enquiry, verify batch and admission |
| proxitech-portal | /portal/ uses Accounts.tsx for signup, pending application, profile and password changes. Portal.tsx renders role dashboards | Test a student and trainer in separate sessions and check record visibility |

From the project root after [installation](../docs/INSTALLATION.md), run the following for the original project.

```bash
npm ci
npm run build
bash ops/stack.sh reuse --parallel 1 build proxitech-website proxitech-admin proxitech-portal
```

The build produces dist/site, dist/admin and dist/portal. frontend/Dockerfile builds in Node 22 Alpine and copies the appropriate folder to each target. Start through the [gateway procedure](../docs/DEPLOYMENT.md). Use python3 ops/routes.py and the [browser suite](../tests/README.md). Verify generated CSS and mobile layouts after changes to style.css or postcss.config.js. For stale assets or wrong base paths see [troubleshooting](../docs/TROUBLESHOOTING.md). Maintain authorization in the API even when menus hide actions. Never put credentials in a Vite bundle. Update the illustrated manual for workflow changes.
