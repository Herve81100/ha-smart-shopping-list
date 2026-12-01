#!/usr/bin/env python3
"""
Seed a Home Assistant Local To-do entity with a CSV product catalog.

Every item is created as `completed` (in catalog, not on the active shopping
list) with its aisle prefix and optional frequency tag (`[Weekly]`/`[Monthly]`
or `[Hebdo]`/`[Mensuel]`).

Zero external dependencies — uses Python standard library only.

Usage:
    python3 import_catalog.py \
        --url http://homeassistant.local:8123 \
        --token YOUR_LONG_LIVED_ACCESS_TOKEN \
        --entity todo.shopping \
        --csv catalog_en.csv

Tip:
    Temporarily disable your "Log Purchases" automation before running a bulk
    import so the seeded items are not logged as purchases!
"""

import argparse
import csv
import json
import sys
import time
import urllib.error
import urllib.request


def ha_post(base_url: str, token: str, path: str, payload: dict) -> dict:
    url = f"{base_url.rstrip('/')}{path}"
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=data,
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        body = resp.read().decode("utf-8")
        return json.loads(body) if body else {}


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Import a CSV product catalog into a Home Assistant Local To-do list."
    )
    parser.add_argument("--url", required=True, help="Home Assistant URL (e.g. http://homeassistant.local:8123)")
    parser.add_argument("--token", required=True, help="Home Assistant Long-Lived Access Token")
    parser.add_argument("--entity", required=True, help="Target todo entity ID (e.g. todo.shopping)")
    parser.add_argument("--csv", required=True, help="Path to CSV file (aisle_prefix,item,frequency)")
    parser.add_argument(
        "--delay",
        type=float,
        default=0.15,
        help="Delay in seconds between API calls (default: 0.15)",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Print items that would be imported without calling Home Assistant",
    )
    args = parser.parse_args()

    rows = []
    with open(args.csv, mode="r", encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        for row in reader:
            prefix = (row.get("aisle_prefix") or "").strip()
            item = (row.get("item") or "").strip()
            freq = (row.get("frequency") or "").strip()
            if not item:
                continue
            summary = f"{prefix} : {item}" if prefix else item
            description = f"[{freq}]" if freq else ""
            rows.append((summary, description))

    print(f"Loaded {len(rows)} items from {args.csv}")
    if args.dry_run:
        for summary, desc in rows[:15]:
            print(f"  [DRY-RUN] {summary}  {desc}")
        if len(rows) > 15:
            print(f"  ... and {len(rows) - 15} more")
        return 0

    for idx, (summary, desc) in enumerate(rows, start=1):
        try:
            add_payload = {"entity_id": args.entity, "item": summary}
            if desc:
                add_payload["description"] = desc
            ha_post(args.url, args.token, "/api/services/todo/add_item", add_payload)

            update_payload = {
                "entity_id": args.entity,
                "item": summary,
                "status": "completed",
            }
            ha_post(args.url, args.token, "/api/services/todo/update_item", update_payload)
            print(f"[{idx}/{len(rows)}] Imported: {summary} {desc}")
            if args.delay > 0:
                time.sleep(args.delay)
        except urllib.error.HTTPError as err:
            print(f"HTTP error on '{summary}': {err.code} {err.reason}", file=sys.stderr)
            return 1
        except Exception as err:
            print(f"Error on '{summary}': {err}", file=sys.stderr)
            return 1

    print("\nDone! All catalog items were imported as completed (ready in your catalog).")
    print("Remember to re-enable your 'Log Purchases' automation if you paused it.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
