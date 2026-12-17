# Proxitech development

Use TypeScript and React in frontend, ASP.NET Core in backend and PostgreSQL through EF Core. Keep the public catalogue, admin and role portal builds independently routable. Use same-origin /api calls.

Enforce permissions and ownership on the server. Keep ledger transactions immutable, decimal and idempotent. Change schemas with new EF migrations. Use only fictional fixtures. Keep .env, document bytes, credentials and generated files out of Git.

Run npm ci, npm run build, dotnet build backend and docker compose config -q with a local .env. Run the mutating smoke suite only against a disposable demo. Update docs/SRS-IMPLEMENTATION-STATUS.md with the exact checks performed and any untested paths.

## Documentation is part of the change

Update the root README, affected component guides, runbooks, API reference, tests and SRS status in the same commit as any feature, workflow, schema, dependency, environment, build, routing or deployment change. Update the illustrated manual when user-visible steps change. Check links, shell syntax and Compose rendering without printing secrets. When a migration is added, extend ops/history.py and document upgrade and rollback. Record tested commands and explicit gaps. Keep the main branch and EC2 port 9091 examples consistent.

Scope operations to the chosen project. Never prune the host or touch KIND. Preserve private configuration and both data volumes. Use a separate project for destructive tests. Do not include private dumps, uploads, client documents or personal data in Git.
