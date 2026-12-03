#!/usr/bin/env bash
# W-02 mutation w02-exif-gps (criterion 10). The bracelet photograph has not been supplied
# (2026-12-03), so the cases run on a copy of the 1000 px proof photograph: case 1 writes a GPS tag
# into its EXIF, case 2 a GPS field into an XMP packet. tools/check-photo-meta.py must refuse both.
set -uo pipefail
store="${ORIGO_PHOTO_STORE:-$HOME/Documents/GitHub/origo-pitch-visual-essay/.origo-site-runtime/photos}"
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
python3 - "$store/proof-team-1000.jpg" "$tmp" <<'PY'
import sys
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src)
ex = Image.Exif()
ex[0x8825] = {1: 'N', 2: (1.0, 2.0, 3.0)}          # GPSInfo IFD with a latitude
im.save(f'{out}/exif-gps.jpg', exif=ex)
xmp = b'<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description xmlns:exif="http://ns.adobe.com/exif/1.0/" exif:GPSLatitude="1,2.3N"/></rdf:RDF></x:xmpmeta>'
im.save(f'{out}/xmp-gps.jpg', xmp=xmp)
PY
rc=0
python3 tools/check-photo-meta.py "$tmp/exif-gps.jpg" || rc=1; echo "case exif: done"
python3 tools/check-photo-meta.py "$tmp/xmp-gps.jpg" || rc=$((rc+1)); echo "case xmp: done"
echo "cases refused: $rc of 2"
[ "$rc" -eq 2 ] && exit 1 || exit 0
