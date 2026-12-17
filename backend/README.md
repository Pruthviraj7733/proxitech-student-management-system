# ASP.NET Core API and PostgreSQL

Program.cs maps HTTP routes, cookies, validation, record operations and files. Access.cs controls roles, ownership and balances. Model.cs defines the EF context, initial migration and fixtures. Accounts.cs and Profiles.cs provide credentials, department data, profile photos and later migrations. Curriculum.cs installs original course modules once.

Api.csproj targets .NET 8 with Npgsql.EntityFrameworkCore.PostgreSQL 8.0.11 and Swashbuckle.AspNetCore 6.9.0. The multi-stage Dockerfile uses SDK 8.0 and ASP.NET 8.0, running as app on 8080. Compose injects DB, DEMO_PASSWORD, DEMO_MODE and logging. The gateway is the only published service. EF connects to proxitech-db, PostgreSQL 16 Alpine on port 5432. Use the [configuration table](../docs/INSTALLATION.md).

```bash
dotnet restore backend/Api.csproj
dotnet build backend --no-restore
bash ops/stack.sh reuse build proxitech-api
```

Run from the root. Follow [database startup and backup](../docs/DATABASE-BACKUP-RESTORE.md) before [deployment](../docs/DEPLOYMENT.md). Test /health, Swagger and the [API suites](../tests/README.md). Diagnose startup failures through service logs, TCP authentication and EF migration history. Keep credentials private. Never serialize password hashes or trust client-selected roles. Add forward migrations and update the history validator, API reference and recovery guide together. For production separate the high-privilege migration user from the application role.
