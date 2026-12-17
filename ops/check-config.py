"""Read resolved Compose JSON on stdin. Never print credential values."""
import json
import sys

config = json.load(sys.stdin)
services = config["services"]
api = services["proxitech-api"]["environment"]
password = services["proxitech-db"]["environment"]["POSTGRES_PASSWORD"]
errors = []
if not password.strip() or any(c in password for c in ";\n\r\"'") or password.strip() != password:
    errors.append("Check POSTGRES_PASSWORD for connection string delimiters or whitespace")
if api["DB"] != "Host=proxitech-db;Database=sms;Username=postgres;Password=" + password:
    errors.append("Unexpected API connection configuration")
if len(api["DEMO_PASSWORD"]) < 12 or api["DEMO_PASSWORD"].isspace():
    errors.append("Use at least 12 characters for DEMO_PASSWORD")
if api["DEMO_MODE"] != "true":
    errors.append("DEMO_MODE must be lowercase true for this demonstration")
ports = [(name, str(port["published"]), port["target"])
         for name, service in services.items() for port in service.get("ports", [])]
if ports != [("proxitech-nginx", "9091", 80)]:
    errors.append("Expected only proxitech-nginx on 9091:80")
for volume in ("database", "documents"):
    if config["volumes"][volume]["name"] != config["name"] + "_" + volume:
        errors.append("Unexpected volume mapping for " + volume)
if errors:
    sys.exit("\n".join(errors))
print("Configuration valid for", config["name"], "on 9091. Database password still needs a TCP check.")
