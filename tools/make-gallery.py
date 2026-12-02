"""Turn the approved past-market photos into small, web-ready gallery images.

Run from the repo root (one time setup, then the script):

    python -m venv .venv
    .venv\\Scripts\\pip install pillow          (Windows)   or   .venv/bin/pip install pillow
    .venv\\Scripts\\python tools/make-gallery.py

Input:  tools/gallery-list.json, a list like
            [{"src": "Christmas Market/IMG_1234.jpg", "name": "cookie-tray-2025"}, ...]
        where `src` is a path inside gallery-originals/ (never committed) and `name` is the
        short public file name (lower-case words joined by dashes, no people's names).
Output: public/gallery/<name>.webp         longest side 1600 px
        public/gallery/thumbs/<name>.webp  longest side 480 px

Every photo is turned the right way up, then saved WITHOUT its metadata (EXIF, GPS location,
camera details), so nothing private leaves your computer.
"""

import json
import re
import sys
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
ORIGINALS = ROOT / "gallery-originals"
LIST_FILE = ROOT / "tools" / "gallery-list.json"
FULL_DIR = ROOT / "public" / "gallery"
THUMB_DIR = FULL_DIR / "thumbs"

SIZES = [
    (FULL_DIR, 1600, 80),   # folder, longest side, WebP quality
    (THUMB_DIR, 480, 72),
]
NAME_OK = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")


def main() -> int:
    items = json.loads(LIST_FILE.read_text(encoding="utf-8"))
    for folder, _, _ in SIZES:
        folder.mkdir(parents=True, exist_ok=True)

    seen = set()
    total = 0
    for item in items:
        name = item["name"]
        if not NAME_OK.match(name):
            print(f"!! skipped {name!r}: use lower-case words joined by dashes")
            continue
        if name in seen:
            print(f"!! skipped {name!r}: name used twice")
            continue
        seen.add(name)

        src = ORIGINALS / item["src"]
        if not src.is_file():
            print(f"!! missing {src}")
            continue

        with Image.open(src) as original:
            photo = ImageOps.exif_transpose(original).convert("RGB")
        for folder, longest, quality in SIZES:
            copy = photo.copy()
            copy.thumbnail((longest, longest), Image.LANCZOS)
            out = folder / f"{name}.webp"
            # No exif= argument, so the saved file carries no metadata at all.
            copy.save(out, "WEBP", quality=quality, method=6)
            total += out.stat().st_size
        print(f"ok  {name}  ({photo.width}x{photo.height})")

    print(f"\n{len(seen)} photos, {total / 1024 / 1024:.1f} MB in total")
    return 0


if __name__ == "__main__":
    sys.exit(main())
