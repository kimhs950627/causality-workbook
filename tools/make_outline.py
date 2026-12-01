#!/usr/bin/env python3
"""make_outline.py — report.json 의 장·절·페이지 번호로 PDF 책갈피 표를 만든다."""
import json
import sys
from pathlib import Path

report = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
out = Path(sys.argv[2])

lines = ["# level\tpage\ttitle"]
lines.append(f"0\t1\t표지")
lines.append(f"1\t{report['toc'][0]['page'] if False else 2}\t차례")

n_ch = 0
for e in report["toc"]:
    if e["level"] == 0:
        n_ch += 1
        lines.append(f"0\t{e['page']}\t{e['title']}")
    else:
        lines.append(f"1\t{e['page']}\t{e['title']}")

out.write_text("\n".join(lines) + "\n", encoding="utf-8")
print(f"outline rows: {len(lines) - 1}")
print(f"chapters: {n_ch}")
