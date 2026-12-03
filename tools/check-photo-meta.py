#!/usr/bin/env python3
"""W-02 D3b: refuse any served photograph carrying metadata (a phone photo can carry GPS).
  python3 tools/check-photo-meta.py <file>...
Fails with "photo metadata: <file> (<what>)" for any EXIF block, or any XMP packet or text chunk
containing "gps" (case-folded). Prints "photo metadata: clean (<n> files)" on success. Exits 2 if
Pillow cannot be imported, so a missing tool never reads as a pass."""
import sys
try:
    from PIL import Image
except Exception as e:  # pragma: no cover
    print(f"photo metadata: Pillow unavailable ({e})"); sys.exit(2)

files = sys.argv[1:]
if not files:
    print("photo metadata: no files given"); sys.exit(2)
bad = []
for f in files:
    raw = open(f, "rb").read()
    with Image.open(f) as im:
        exif = im.getexif()
        if len(exif) or im.info.get("exif"):
            bad.append((f, "exif block")); continue
        xmp = im.info.get("xmp") or im.info.get("XML:com.adobe.xmp") or b""
        if isinstance(xmp, str): xmp = xmp.encode()
        if b"gps" in xmp.lower() or (b"<x:xmpmeta" in raw and b"gps" in raw.lower()):
            bad.append((f, "gps in xmp")); continue
        texts = " ".join(str(v) for k, v in im.info.items() if isinstance(v, (str, bytes)) and k not in ("icc_profile",))
        if "gps" in texts.lower():
            bad.append((f, "gps in text chunk"))
for f, what in bad:
    print(f"photo metadata: {f} ({what})")
if bad:
    sys.exit(1)
print(f"photo metadata: clean ({len(files)} files)")
