"""Probe the gateway without sending credentials or modifying application data."""
import json
import re
import sys
from urllib.error import HTTPError
from urllib.request import build_opener, ProxyHandler
urlopen = build_opener(ProxyHandler({})).open

base = "http://127.0.0.1:" + (sys.argv[1] if len(sys.argv) > 1 else "9091")


def get(path, expected=200):
    try:
        with urlopen(base + path, timeout=15) as response:
            status, data = response.status, response.read()
    except HTTPError as exc:
        status, data = exc.code, b""
    if status != expected:
        sys.exit(f"{path} returned {status}, expected {expected}")
    print(status, path)
    return data


get("/health")
for root in ("/", "/admin/", "/portal/"):
    html = get(root).decode()
    asset = re.search(r'src="([^"]+\.js)"', html)
    if not asset or not asset[1].startswith(root + "assets/"):
        sys.exit("Wrong application or asset base at " + root)
    if get(asset[1]).lstrip().startswith(b"<"):
        sys.exit("JavaScript path returned HTML")
    if root != "/" and get(root + "nested/refresh") != html.encode():
        sys.exit("Unexpected SPA fallback")
for route in ("/api/catalog", "/api/syllabus"):
    items = json.loads(get(route))
    if not isinstance(items, list) or not items:
        sys.exit("Empty or invalid " + route + ". Check published records.")
    print(len(items), "published records")
if not json.loads(get("/api/swagger/v1/swagger.json")).get("paths"):
    sys.exit("OpenAPI routes missing")
get("/api/data", 401)
