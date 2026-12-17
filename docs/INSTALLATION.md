# Installation and configuration

Already have the EC2 checkout? Skip installation and follow [Deployment](DEPLOYMENT.md). The following provisioning example is only for a new Ubuntu 24.04 LTS host with the Ubuntu repositories enabled. Avoid replacing an existing Docker installation.

```bash
sudo apt-get update
sudo apt-get install -y git docker.io docker-compose-v2 docker-buildx python3 curl ca-certificates iproute2 tar
sudo systemctl enable --now docker
git --version
sudo docker compose version
sudo docker buildx version
git clone --branch main https://github.com/Pruthviraj7733/proxitech-student-management-system.git
cd proxitech-student-management-system
```

Allow outbound HTTPS for GitHub, Docker Hub, Microsoft Container Registry, NuGet and npm. Suggested starting capacity is 2 vCPUs, 4 GiB RAM and 30+ GB SSD with additional room for backups. On shared machines check free RAM and Docker storage separately. Use Ubuntu's Docker packages or [Docker's Ubuntu instructions](https://docs.docker.com/engine/install/ubuntu/), never mix package families.

## Environment contract

| Name | Setting and purpose |
|---|---|
| POSTGRES_PASSWORD | Required by Compose for the postgres role and embedded in the API's Npgsql connection string. Keep the original for reuse. Use random hex for new installations. |
| DEMO_PASSWORD | Required by Compose. At least 12 characters for demo startup. Initial seed and direct admission password. Existing hashes remain unchanged. |
| DEMO_MODE | Literal lowercase true enables fixture creation, course installation, login, public registration and Swagger. Default false disables demo login. This alone cannot turn the build into a production deployment. |
| HTTP_PORT | Use 9091 for EC2. Nginx listens on 80 internally. Compose fallback is 80 if unset. |
| DB, POSTGRES_DB, Logging__LogLevel__Default | Compose supplies these internally. Host proxitech-db, database sms, user postgres, port 5432 and Warning logging. Leave them out of the host file. |
| URL | Optional test-only base URL. Defaults depend on the test and HTTP_PORT. Never point the mutating suite at real data. |

The four user-configurable names match the earlier application. Only the example port changed from 80 to 9091. No JWT signing secret, API key or AWS access key is required. ASP.NET Core issues protected session cookies. Data Protection keys are container-local. Replacement can sign users out.

For a new empty installation only, run `python3 ops/new-env.py .env` from the root. It uses the OS cryptographic random generator to create independent 32-byte database and 24-byte login secrets encoded in hex, with owner-only access. Option B uses .env.fresh instead. A pre-existing file causes an error. Copy credentials into an approved password manager privately, for example by secure file transfer to an encrypted workstation. Never print, source, commit or screenshot the file.

For reuse, inspect only names and safe settings. Use a private editor or secret manager to repair missing values. Preserve the original database secret. Quote literal dollar signs with single quotes in Compose env files. Avoid connection-string delimiters. A missing original database secret requires recovery before reuse.

```bash
awk -F= '/^[A-Za-z_][A-Za-z_0-9]*=/{print $1}' .env
grep -E '^(DEMO_MODE=true|HTTP_PORT=9091)$' .env
bash ops/deploy.sh reuse check
```

The validator checks resolved values in memory. It cannot authenticate until the database starts. Never run unfiltered docker compose config, docker inspect, printenv or shell tracing around credentials.

## Local developer setup

Docker-only deployment needs no host Node or .NET. For source builds install Node 22.12+ or 24 with npm and .NET SDK 8. From the root run the following.

```bash
npm ci
npm run build
dotnet restore backend/Api.csproj
dotnet build backend --no-restore
sudo docker compose config -q
sudo docker compose --parallel 1 build
sudo docker compose up -d --wait
python3 ops/routes.py
```

This local example assumes a new .env on port 9091 and no existing project of the same name. Compose provides routing, cookies, storage and database DNS. A standalone Vite server has no gateway proxy. Rebuild after source edits. See [testing](../tests/README.md) for disposable test data.

To use a newly generated demo password without printing it, transfer only the login secret over SSH into a private local password manager. An alternative is to use an approved SFTP client and open the private file in a protected editor. Do not send .env to clients. The PostgreSQL password is never required in the portal.
