# 인과추론 워크북 — Causality Workbook

고3 수학과 기초 머신러닝을 아는 독자를 위한 인과추론 학습 교재.
상관과 개입의 구분에서 시작해 DAG·do-calculus·교란·콜라이더·매개분석을 지나,
인과 딥러닝(메타러너·TARNet·CFR·DML·DeepIV)과 인과 발견, 민감도 분석까지 다룬다.

**15장 + 부록 3 · 105쪽 · A4 · 연습문제 44개 (전부 해설 포함)**

## 읽기

- [`build/causality-workbook.pdf`](build/causality-workbook.pdf) — 통합본, 책갈피 145개
- [`build/causality-workbook.html`](build/causality-workbook.html) — 웹/화면용
- [`build/chapters/`](build/chapters) — 장별 HTML + PDF 19쌍

## 목차

| 장 | 제목 | 페이지 |
|---|---|---|
| 1 | 상관에서 인과로 | 7 |
| 2 | 교란 | 13 |
| 3 | 심슨의 역설 | 20 |
| 4 | DAG 와 do-calculus | 26 |
| 5 | 조정의 세 가지 도구 | 33 |
| 6 | 콜라이더와 선택 편향 | 41 |
| 7 | 매개분석 | 47 |
| 8 | 조건부 독립과 d-분리 | 53 |
| 9 | 머신러닝으로 조정하기 | 58 |
| 10 | 인과 표현학습 | 66 |
| 11 | 인과 발견 | 71 |
| 12 | 도구변수와 DeepIV | 77 |
| 13 | 반사실과 개인화 | 82 |
| 14 | 민감도 분석과 정직성 | 87 |
| 15 | 하나의 임상 질문을 끝까지 | 92 |
| A | 기호와 용어 | 100 |
| B | 연습문제 총정리 | 102 |
| C | 더 공부하려면 | 104 |

## 무엇이 들어 있나

- **수치 예시** — 35개 코드 블록, 전부 `py_compile` 통과. 표의 모든 숫자는 실
  행 출력과 대조해 맞췄다.
- **인과 딥러닝** — TARNet·CFR·DML·DeepIV·NOTEARS·LiNGAM 을 numpy 로 직접 학
  습시킨 결과를 표로 비교했다. keras/TensorFlow 구현도 함께 실었다.
- **시각화** — DAG 12종, 확률공간·직교투영·성향점수 겹침·러브플롯·E-value 곡선
  등 전부 코드로 그린 SVG. 외부 이미지 없음.
- **표지 일러스트** — 성좌와 확률 구름을 벡터로 생성.

## 재현

```bash
# 1. 수치 검증 (고전 통계 장)
python3 tools/verify.py

# 2. 인과 딥러닝 실험 (numpy 로 직접 학습)
python3 tools/verify_dl.py

# 3. 조판 → PDF
node src/build.mjs
node src/render.mjs

# 4. 책갈피 주입
python3 tools/make_outline.py build/report.json build/outline.tsv
python3 tools/add_outline.py build/causality-workbook.pdf out.pdf build/outline.tsv

# 5. 장별 파일
node src/build_chapters.mjs
```

PDF 렌더링은 Windows Chrome 헤드리스(`src/render.mjs`)를 쓴다. `@page` 크기를
존중하는 로컬 엔진이 Chrome 뿐이기 때문이다.

## 구조

```
src/
  engine.mjs        조판 엔진: 수식 렌더러, 블록→HTML, 브라우저 페이지네이터, CSS
  figs.mjs          SVG 도해 라이브러리 (DAG, 확률공간, 러브플롯, 표지)
  content.mjs       장 목록
  ch/ch01..ch15.mjs 장 원고
  front.mjs         머리말과 부록
  build.mjs         통합 HTML 생성
  build_chapters.mjs 장별 HTML/PDF 생성
  render.mjs        Chrome 으로 PDF 인쇄 + 페이지 넘침 보고
tools/
  verify.py         고전 통계 장 수치 검증
  verify_dl.py      인과 딥러닝 실험
  make_outline.py   책갈피 표 생성
  add_outline.py    PDF 책갈피 주입
  preview.py        PDF → PNG 미리보기
  check_code.py     코드 블록 문법 검사
```

## 검사

- `design-lint.py` — 0 HIGH / 0 MED / 0 LOW
- `page-check.sh` — 0 HIGH / 0 MED
- 페이지 넘침 0, 고아 제목 0, A4 210×297mm 실측

## 환경

Python 3.12 · numpy 2.5 · pandas 3.1 · scikit-learn 1.6 · scipy 1.16 ·
TensorFlow 2.16+ (9·10·12장) · Node 24 · Chrome

## 라이선스

학습용 교재. 코드 예시는 자유롭게 쓰되, 본문 인용 시 출처를 밝혀 주세요.
