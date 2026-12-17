"""Reject unknown, missing or non-contiguous EF migrations."""
import sys

expected = [
    "20260101000000_Initial",
    "20261218000000_AccountProfiles",
    "20261218000001_DepartmentProfiles",
    "20261218000002_Avatars",
]
actual = sys.stdin.read().splitlines()
if not actual or actual != expected[:len(actual)]:
    sys.exit("Unknown migration history. Stop and investigate before deploying.")
if sys.argv[1] == "after" and actual != expected:
    sys.exit("Migrations incomplete. Inspect proxitech-api logs.")
print("Recognized migrations:", ", ".join(actual))
