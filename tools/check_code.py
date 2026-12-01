#!/usr/bin/env python3
"""check_code.py — HTML 에 실린 모든 코드 블록을 추출해 파이썬 문법 검사를 한다."""
import html
import re
import sys
import tempfile
import py_compile
from pathlib import Path

src = Path(sys.argv[1]).read_text(encoding="utf-8")
blocks = re.findall(r"<pre><code>(.*?)</code></pre>", src, re.S)
print(f"code blocks: {len(blocks)}")

ok = bad = 0
with tempfile.TemporaryDirectory() as td:
    for i, b in enumerate(blocks, 1):
        code = html.unescape(b)
        # 주석/설명용 의사코드 표시가 있으면 건너뛴다
        if code.lstrip().startswith(">>>"):
            continue
        fp = Path(td) / f"block_{i}.py"
        fp.write_text(code, encoding="utf-8")
        try:
            py_compile.compile(str(fp), doraise=True, cfile=str(fp) + "c")
            ok += 1
        except py_compile.PyCompileError as e:
            bad += 1
            msg = str(e).splitlines()
            print(f"\n--- block {i} FAILED ---")
            print("\n".join(msg[:6]))
print(f"\nok {ok}, failed {bad}")
sys.exit(1 if bad else 0)
