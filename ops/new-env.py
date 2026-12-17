"""Create credentials for an empty database exclusively. Never rewrite a file."""
import os
import secrets
import sys

if sys.argv[1:] not in ([".env"], [".env.fresh"]):
    sys.exit("Use python3 ops/new-env.py .env.fresh or .env for a new database only")
os.umask(0o077)
with open(sys.argv[1], "x", encoding="ascii") as output:
    output.write(f"POSTGRES_PASSWORD={secrets.token_hex(32)}\n")
    output.write(f"DEMO_PASSWORD={secrets.token_hex(24)}\n")
    output.write("DEMO_MODE=true\nHTTP_PORT=9091\n")
print("Created private credentials. Store them in a password manager.")
