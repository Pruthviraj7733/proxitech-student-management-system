"""Read-only checks with a hidden password prompt. Run on EC2."""
import getpass
import json
import sys
from http.cookiejar import CookieJar
from urllib.request import build_opener, HTTPCookieProcessor, ProxyHandler, Request
from urllib.error import HTTPError

client = build_opener(ProxyHandler({}), HTTPCookieProcessor(CookieJar()))
base = "http://127.0.0.1:" + (str(int(sys.argv[1])) if len(sys.argv)>1 else "9091") + "/api/"


def request(path, body=None):
    payload = None if body is None else json.dumps(body).encode()
    try:
        with client.open(Request(base + path, payload, {"Content-Type":"application/json"}), timeout=15) as response:
            raw = response.read()
            return json.loads(raw) if raw else None
    except HTTPError as error:
        sys.exit(f"{path} returned HTTP {error.code}")


if not sys.stdin.isatty():
    sys.exit("Run interactively in a private terminal")
identity = input("Login email or username: ").strip()
role = request("login", {"email": identity, "password": getpass.getpass()})
data = request("data")
request("logout", {})
if role != data["role"] or set(data["write"]) - set(data["menu"]):
    sys.exit("Role response mismatch")
if role == "Student":
    owner = data["student"]
    for row in data["rows"]:
        if row["student"] not in (None, owner) or (row["kind"] == "Students" and row["id"] != owner):
            sys.exit("Unexpected student scope")
if role not in ("Admin", "SuperAdmin") and data["users"] is not None:
    sys.exit("Unexpected directory access")
print("Login, data scope and logout checked for", role)
