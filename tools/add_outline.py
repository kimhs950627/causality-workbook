#!/usr/bin/env python3
"""add_outline.py — PDF 에 책갈피(아웃라인)를 주입한다.

    add_outline.py <in.pdf> <out.pdf> <map.tsv>

map.tsv 형식:  `레벨<TAB>페이지번호(1부터)<TAB>제목`
레벨 0 = 장, 1 = 절. 헤더가 `#` 로 시작하는 줄은 주석.
"""
from __future__ import annotations

import sys
from pathlib import Path

from pypdf import PdfReader, PdfWriter
from pypdf.generic import NameObject


def main() -> int:
    src, dst, table = sys.argv[1], sys.argv[2], sys.argv[3]
    reader = PdfReader(src)
    writer = PdfWriter(clone_from=reader)
    stack: dict[int, object] = {}
    n = 0
    for line in Path(table).read_text(encoding="utf-8").splitlines():
        line = line.rstrip("\n")
        if not line or line.startswith("#"):
            continue
        level_s, page_s, title = line.split("\t", 2)
        level, page = int(level_s), int(page_s)
        parent = stack.get(level - 1) if level else None
        item = writer.add_outline_item(title, page - 1, parent=parent,
                                       bold=(level == 0))
        stack[level] = item
        for k in list(stack):
            if k > level:
                del stack[k]
        n += 1
    writer.page_mode = "/UseOutlines"
    with open(dst, "wb") as fh:
        writer.write(fh)
    print(f"outline items: {n}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
