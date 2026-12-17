# Docker and EC2 operations

Run from the repository root with Ubuntu Bash, Python 3, sudo, Docker Engine, Compose and BuildKit. Read [installation](../docs/INSTALLATION.md), [deployment](../docs/DEPLOYMENT.md) and [recovery](../docs/DATABASE-BACKUP-RESTORE.md). These scripts run on the host. They are not application containers.

- stack.sh chooses the Compose file, project and environment explicitly. reuse selects the original project and .env. fresh selects proxitech-fresh and .env.fresh. Use the same mode for the entire lifecycle.
- new-env.py exclusively creates a private file for a new database. check-config.py consumes Compose JSON through a pipe. deploy.sh validates settings, inspects volume identities, pulls the runtime images, builds the four targets and starts PostgreSQL before any backup or migration.
- backup.sh archives PostgreSQL and the document volume. history.py validates the migration sequence. verify.sh checks services, schema, record counts and uploads. routes.py tests HTTP and assets. auth-check.py reads credentials privately.
- docker-compose.yml defines six restart-unless-stopped services on the project default bridge. database and documents are persistent named volumes. Gateway access is 9091 to port 80. The API and PostgreSQL have no public bindings.

```bash
bash ops/deploy.sh reuse check
bash ops/stack.sh reuse config --services
```

For an initial deployment run only the selected path in the deployment guide. Use bash ops/verify.sh reuse after startup. On error see [diagnostics](../docs/TROUBLESHOOTING.md). Update checks when route names, volumes, ports or migrations change. Never enable shell tracing, output resolved configuration or run a global cleanup on shared hosts.
