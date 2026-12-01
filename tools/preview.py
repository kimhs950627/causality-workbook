#!/usr/bin/env python3
"""preview.py — PDF 페이지를 PNG 로 뽑아 눈으로 확인한다."""
import sys
import pymupdf

src = sys.argv[1]
pages = [int(x) for x in sys.argv[2].split(',')] if len(sys.argv) > 2 else [1]
zoom = float(sys.argv[3]) if len(sys.argv) > 3 else 1.6

doc = pymupdf.open(src)
out = []
for pno in pages:
    if pno > len(doc):
        continue
    pg = doc[pno - 1]
    pix = pg.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom))
    fp = f"/tmp/opencode/pv_{pno}.png"
    pix.save(fp)
    out.append(fp)
    print(fp, pix.width, pix.height)
