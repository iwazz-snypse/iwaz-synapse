from __future__ import annotations

import argparse
import json
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path


RESOURCE_FILES = {
    "index": "index.json",
    "documentContents": "documentContents.json",
    "searchIndex": "searchIndex.json",
}


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Upload a generated wiki snapshot to the Railway API.")
    parser.add_argument("--input", type=Path, default=Path("public/wiki-data"), help="Generated index directory.")
    parser.add_argument("--api-base-url", default=os.environ.get("IWAZ_WIKI_API_BASE_URL"), help="Railway API base URL.")
    parser.add_argument(
        "--ingest-key",
        default=os.environ.get("IWAZ_WIKI_INGEST_KEY") or os.environ.get("WIKI_INGEST_KEY"),
        help="Wiki ingestion secret.",
    )
    parser.add_argument("--dry-run", action="store_true", help="Validate the payload without transmitting it.")
    return parser.parse_args()


def load_payload(directory: Path) -> dict[str, object]:
    payload: dict[str, object] = {}
    for field, filename in RESOURCE_FILES.items():
        path = directory / filename
        if not path.is_file():
            raise ValueError(f"Missing generated resource: {path}")
        payload[field] = json.loads(path.read_text(encoding="utf-8"))
    index_count = payload["index"]["dataset"]["documentCount"]  # type: ignore[index]
    search_count = payload["searchIndex"]["documentCount"]  # type: ignore[index]
    contents_count = len(payload["documentContents"])  # type: ignore[arg-type]
    if index_count < 1 or len({index_count, search_count, contents_count}) != 1:
        raise ValueError("Generated wiki resource counts do not match")
    return payload


def main() -> int:
    args = parse_args()
    try:
        payload = load_payload(args.input.resolve())
    except (OSError, json.JSONDecodeError, ValueError) as error:
        print(str(error), file=sys.stderr)
        return 2
    body = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    summary = {
        "documentCount": payload["index"]["dataset"]["documentCount"],  # type: ignore[index]
        "chunkCount": payload["searchIndex"]["chunkCount"],  # type: ignore[index]
        "payloadBytes": len(body),
    }
    if args.dry_run:
        print(json.dumps({"status": "validated", **summary}, ensure_ascii=False, indent=2))
        return 0
    if not args.api_base_url or not args.ingest_key:
        print("IWAZ_WIKI_API_BASE_URL and IWAZ_WIKI_INGEST_KEY (or WIKI_INGEST_KEY) are required.", file=sys.stderr)
        return 2
    endpoint = f"{args.api_base_url.rstrip('/')}/api/v1/wiki/snapshot"
    request = urllib.request.Request(
        endpoint,
        data=body,
        method="PUT",
        headers={
            "Content-Type": "application/json; charset=utf-8",
            "X-Wiki-Ingest-Key": args.ingest_key,
            "User-Agent": "iwaz-wiki-ingestion/1.0",
        },
    )
    try:
        with urllib.request.urlopen(request, timeout=90) as response:
            result = json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as error:
        detail = error.read().decode("utf-8", errors="replace")[:500]
        print(f"Wiki upload failed ({error.code}): {detail}", file=sys.stderr)
        return 1
    except urllib.error.URLError as error:
        print(f"Wiki upload failed: {error.reason}", file=sys.stderr)
        return 1
    print(json.dumps({**summary, **result}, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
