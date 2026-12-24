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

Optional "hide": areas to blank out (names, account numbers), each a list of [x, y] corners
given as fractions of the picture, 0 to 1. The original is never changed.
Photos that already have web copies are skipped; add --all to make every one again.

Every photo is turned the right way up, then saved WITHOUT its metadata (EXIF, GPS location,
camera details), so nothing private leaves your computer.
"""

import json
import re
import sys
from pathlib import Path

from PIL import Image, ImageCms, ImageDraw, ImageOps

try:  # iPhone .heic photos need: pip install pillow-heif
    import pillow_heif
    pillow_heif.register_heif_opener()
except ImportError:
    pass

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


def to_srgb(photo):
    """Phone photos often use wider colours; convert so they look right without a profile."""
    icc = photo.info.get("icc_profile")
    if icc:
        import io
        try:
            return ImageCms.profileToProfile(photo, ImageCms.ImageCmsProfile(io.BytesIO(icc)),
                                             ImageCms.createProfile("sRGB"), outputMode="RGB")
        except ImageCms.PyCMSError:
            pass
    return photo.convert("RGB")


def hide_area(photo, corners):
    """Replace an area with one flat colour taken from it. Nothing readable is left."""
    points = [(x * photo.width, y * photo.height) for x, y in corners]
    xs, ys = [p[0] for p in points], [p[1] for p in points]
    box = (max(0, int(min(xs))), max(0, int(min(ys))),
           min(photo.width, int(max(xs)) + 1), min(photo.height, int(max(ys)) + 1))
    size = (box[2] - box[0], box[3] - box[1])
    area = photo.crop(box)
    # Use the lighter tones (the paper, not the ink) so the patch looks like blank paper.
    light = []
    for band in area.resize((64, 64), Image.BOX).split():
        light.append(sorted(band.tobytes())[int(64 * 64 * 0.85)])
    wash = Image.new("RGB", size, tuple(light))
    mask = Image.new("L", size, 0)
    ImageDraw.Draw(mask).polygon([(x - box[0], y - box[1]) for x, y in points], fill=255)
    photo.paste(wash, box, mask)


def main() -> int:
    redo = "--all" in sys.argv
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

        if not redo and all((folder / f"{name}.webp").is_file() for folder, _, _ in SIZES):
            continue

        src = ORIGINALS / item["src"]
        if not src.is_file():
            print(f"!! missing {src}")
            continue

        with Image.open(src) as original:
            photo = to_srgb(ImageOps.exif_transpose(original))
        for corners in item.get("hide", []):
            hide_area(photo, corners)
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
