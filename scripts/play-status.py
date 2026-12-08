"""Read-only Google Play status for Buy Sell Trade SXM: what each track (internal, production...) serves.

Usage: python -I scripts/play-status.py
Key: C:/Users/PC/Documents/BuySellTradeSxm-secrets/play-service-account.json (never inside the repo: it is public).
Opens an edit only to read, then deletes it, so nothing is ever changed or published.
"""
from google.oauth2 import service_account
from googleapiclient.discovery import build

KEY = "C:/Users/PC/Documents/BuySellTradeSxm-secrets/play-service-account.json"
PACKAGE = "com.korekdigitalmarketing.buyselltradesxm"

creds = service_account.Credentials.from_service_account_file(
    KEY, scopes=["https://www.googleapis.com/auth/androidpublisher"])
edits = build("androidpublisher", "v3", credentials=creds, cache_discovery=False).edits()
edit = edits.insert(packageName=PACKAGE, body={}).execute()["id"]
try:
    for track in edits.tracks().list(packageName=PACKAGE, editId=edit).execute().get("tracks", []):
        for r in track.get("releases", []):
            share = f" {r['userFraction']:.0%}" if "userFraction" in r else ""
            print(f"{track['track']:<12} {r.get('name', '?'):<10} code {','.join(r.get('versionCodes', []))}  {r.get('status')}{share}")
finally:
    edits.delete(packageName=PACKAGE, editId=edit).execute()

# The API has no review state. The public store page shows what users really get: when it shows the new
# production version, Google has accepted and published it.
import re, urllib.request
page = urllib.request.urlopen(urllib.request.Request(
    f"https://play.google.com/store/apps/details?id={PACKAGE}&hl=en&gl=us", headers={"User-Agent": "Mozilla/5.0"}), timeout=30).read().decode()
live = re.search(r'\[\[\["(\d+\.\d+\.\d+)"\]\]', page)
print("LIVE on Play Store:", live.group(1) if live else "unknown (page layout changed)")
