"""Name the hashed assets in the bucket that no deploy has uploaded for a while, in batches for `delete-objects`.

Deploys keep the assets of earlier builds: a tab opened before a deploy still loads the old chunk files when it moves
to another page, and once they are gone it gets index.html instead of JavaScript ("Unexpected token '<'"). Every
deploy uploads the whole of build/static again, which renews LastModified of every current file, so an asset that no
deploy has uploaded for the given number of days belongs to a build nobody has had open since.

Usage: stale_static_assets.py <list-objects-v2 JSON> <build directory> <days>
Prints one JSON document per batch of at most 1000 keys, as `aws s3api delete-objects --delete` takes it.
"""

import json
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

PREFIX = "static/"
BATCH = 1000


def modified(item):
    # The AWS CLI writes "+00:00"; older Pythons cannot read the "Z" that S3 itself uses
    return datetime.fromisoformat(item["LastModified"].replace("Z", "+00:00"))


def stale_keys(objects, current, cutoff):
    return sorted(
        item["Key"]
        for item in objects
        if item["Key"].startswith(PREFIX) and item["Key"] not in current and modified(item) < cutoff
    )


def main():
    listing, build, days = Path(sys.argv[1]), Path(sys.argv[2]), int(sys.argv[3])
    if days < 1:
        raise SystemExit("Keep old assets for at least a day")
    current = {path.relative_to(build).as_posix() for path in (build / PREFIX).rglob("*") if path.is_file()}
    if not current:
        raise SystemExit(f"No assets in {build / PREFIX}: refusing to judge what is stale without the new build")
    text = listing.read_text().strip()
    objects = (json.loads(text).get("Contents") or []) if text else []
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    keys = stale_keys(objects, current, cutoff)
    for start in range(0, len(keys), BATCH):
        print(json.dumps({"Objects": [{"Key": key} for key in keys[start : start + BATCH]], "Quiet": True}))
    print(f"{len(keys)} old assets to delete, {len(current)} in this build", file=sys.stderr)


if __name__ == "__main__":
    main()
