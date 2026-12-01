// build.mjs — 워크북 조립 → paginated HTML → (Chrome) PDF → 책갈피
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { CSS, PAGINATOR, block, inline, resetFigCounters } from './engine.mjs';
import { coverArt } from './figs.mjs';
import { chapters, frontMatter, backMatter } from './content.mjs';

const OUT = new URL('../build/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

function renderBlock(b, ctx) {
  // 장 첫머리 h1 은 페이지네이터가 직접 그린다
  if (b.t === 'h1') {
    return { t: 'h1', no: b.no, text: b.text, short: b.short, sub: b.sub ? inline(b.sub) : '',
      html: inline(b.text), id: b.id };
  }
  if (b.t === 'h2') return { t: 'h2', txt: b.text, id: b.id || '', html: block(b, ctx) };
  return { t: b.t, html: block(b, ctx) };
}

function buildSpec() {
  resetFigCounters();
  const chs = [];
  const all = [...frontMatter, ...chapters, ...backMatter];
  for (const ch of all) {
    chs.push({ title: ch.title, no: ch.no, blocks: ch.blocks.map(b => renderBlock(b, { ch: ch.no })) });
  }
  return {
    book: '인과추론 워크북',
    cover: coverMarkup(),
    coverArt: coverArt(),
    chapters: chs,
  };
}

function coverMarkup() {
  return `<div class="cover"><div class="art">@ART@</div>
  <div class="inner">
    <div class="kicker">Causality · Workbook</div>
    <h1>인과추론<br/>워크북</h1>
    <div class="en">From correlation to counterfactual,<br/>with code you can run</div>
    <div class="sub">DAG 로 질문을 다시 쓰고, 백도어로 조정하고,<br/>
      기계학습으로 추정한다. 손으로 푸는 44개 연습문제와<br/>
      실제로 돌아가는 numpy · pandas · TensorFlow 코드.</div>
    <div class="goals">
      <div class="goal"><b>읽고</b>DAG 를 직접 그려<br/>편향의 정체를 본다</div>
      <div class="goal"><b>계산하고</b>표준화·IPW·2SLS 를<br/>손으로 따라간다</div>
      <div class="goal"><b>돌리고</b>메타러너·TARNet·<br/>DeepIV 를 구현한다</div>
    </div>
    <div class="meta">2026 · 학습용 교재 · 고3 수학 + 기초 ML 을 아는 독자를 위해<br/>
      모든 수치는 실제 실행 결과 · 모든 그림은 코드로 그린 벡터</div>
  </div></div>`;
}

const spec = buildSpec();
const html = `<!doctype html>
<html lang="ko"><head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>인과추론 워크북 — Causality Workbook</title>
<style>${CSS}</style>
</head>
<body>
<div class="wordmark">인과추론 워크북</div>
<script id="spec" type="application/json">${JSON.stringify(spec).replace(/<\//g, '<\\/')}</script>
<script>window.__SPEC__ = JSON.parse(document.getElementById('spec').textContent);</script>
<script>${PAGINATOR}</script>
</body></html>`;

writeFileSync(OUT + 'causality-workbook.html', html);
console.log('html bytes', html.length.toFixed(0));
console.log('chapters', spec.chapters.length);
