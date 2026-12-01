// figs.mjs — 손으로 그린 SVG 도해. 외부 이미지·아이콘 없음.
const C = {
  ink: '#1A1418', mute: '#6F6B6B', line: '#B4B0B0',
  acc: '#6E1D26', accS: '#B04B56', deep: '#2D0C10',
  paper: '#FFFFFF', tint: '#F4EFEC', warm: '#8C6A3F', cool: '#3D5A6C', green: '#41603F',
};
const F = `font-family="Malgun Gothic, sans-serif"`;
const SER = `font-family="'Palatino Linotype', Georgia, 'Batang', serif"`;

let uid = 0;
const nid = () => `f${++uid}`;

const svg = (w, h, body, cls = '') =>
  `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" class="${cls}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;

// ── 노드 ────────────────────────────────────────────────────────────────────
function node(x, y, label, sub, opt = {}) {
  const r = opt.r || 26;
  const fill = opt.fill || C.paper;
  const stroke = opt.stroke || C.ink;
  const sw = opt.sw || 1.4;
  const dash = opt.dashed ? ' stroke-dasharray="4 3"' : '';
  const tcol = opt.tcol || C.ink;
  const fsz = opt.fsz || 15;
  let g = `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"${dash}/>`;
  g += `<text x="${x}" y="${y + fsz * 0.36}" text-anchor="middle" ${SER} font-size="${fsz}"
        font-style="italic" fill="${tcol}">${label}</text>`;
  if (sub) {
    g += `<text x="${x}" y="${y + r + 13}" text-anchor="middle" ${F} font-size="9.5" fill="${C.mute}">${sub}</text>`;
  }
  return g;
}

// ── 간선 ────────────────────────────────────────────────────────────────────
function edge(x1, y1, x2, y2, opt = {}) {
  const r1 = opt.r1 || 26, r2 = opt.r2 || 26;
  const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy);
  const ux = dx / d, uy = dy / d;
  const sx = x1 + ux * r1, sy = y1 + uy * r1;
  const ex = x2 - ux * (r2 + 7), ey = y2 - uy * (r2 + 7);
  const col = opt.color || C.ink;
  const sw = opt.sw || 1.3;
  const dash = opt.dashed ? ' stroke-dasharray="5 4"' : '';
  const cut = opt.cut ? ' stroke-dasharray="7 5"' : '';
  const mid = opt.label
    ? `<text x="${(sx + ex) / 2 + (opt.lx || 0)}" y="${(sy + ey) / 2 + (opt.ly || -5)}"
        text-anchor="middle" ${F} font-size="9" fill="${C.mute}"
        paint-order="stroke" stroke="${C.paper}" stroke-width="3">${opt.label}</text>`
    : '';
  let head = `<path d="M${ex} ${ey} l${-ux * 7 - uy * 4} ${-uy * 7 + ux * 4} M${ex} ${ey} l${-ux * 7 + uy * 4} ${-uy * 7 - ux * 4}"
      stroke="${col}" stroke-width="${sw}" fill="none" stroke-linecap="round"/>`;
  if (opt.cut) {
    // do() 절단 표시: 중간에 X 표시
    const mx = (sx + ex) / 2, my = (sy + ey) / 2;
    head = `<path d="M${sx} ${sy} L${mx - 6} ${my - 6}" stroke="${col}" stroke-width="${sw}" stroke-dasharray="5 4"/>
      <path d="M${mx - 5} ${my + 5} l10 -10 M${mx - 5} ${my - 5} l10 10" stroke="${C.accS}" stroke-width="2"/>
      <path d="M${mx + 6} ${my + 6} L${ex} ${ey}" stroke="${col}" stroke-width="${sw}" stroke-dasharray="5 4"/>
      ${head}`;
  }
  return `<line x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" stroke="${col}" stroke-width="${sw}"${dash}${cut}/>${head}${mid}`;
}

/** DAG 한 장. nodes: [{id,x,y,label,sub,...}], edges: [{a,b,label,dashed,cut,color}] */
export function dag(nodes, edges, opt = {}) {
  const W = opt.w || 460, H = opt.h || 300;
  const map = Object.fromEntries(nodes.map(n => [n.id, n]));
  let s = '';
  if (opt.zones) {
    for (const z of opt.zones) {
      s += `<rect x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="6"
        fill="none" stroke="${z.color || C.accS}" stroke-width="1" stroke-dasharray="4 4" opacity=".55"/>`;
      s += `<text x="${z.x + 6}" y="${z.y + 12}" ${F} font-size="8.5" fill="${z.color || C.accS}">${z.label}</text>`;
    }
  }
  for (const e of edges) {
    const a = map[e.a], b = map[e.b];
    s += edge(a.x, a.y, b.x, b.y, { r1: a.r || 26, r2: b.r || 26, ...e });
  }
  for (const n of nodes) s += node(n.x, n.y, n.label, n.sub, n);
  if (opt.legend) {
    s += `<text x="${W - 8}" y="${H - 6}" text-anchor="end" ${F} font-size="8.5" fill="${C.mute}">${opt.legend}</text>`;
  }
  return svg(W, H, s);
}

// ── 프리셋 ──────────────────────────────────────────────────────────────────
export const forkFig = () => dag(
  [{ id: 'Z', x: 230, y: 44, label: 'Z', sub: '건강관심', fill: C.tint },
   { id: 'X', x: 120, y: 196, label: 'X', sub: '운동' },
   { id: 'Y', x: 340, y: 196, label: 'Y', sub: '체중' }],
  [{ a: 'Z', b: 'X' }, { a: 'Z', b: 'Y' }, { a: 'X', b: 'Y', color: C.acc, sw: 1.9 }],
  { h: 250, legend: '굵은 화살표 = 우리가 알고 싶은 효과' });

export const chainFig = () => dag(
  [{ id: 'X', x: 90, y: 120, label: 'X', sub: '흡연' },
   { id: 'M', x: 230, y: 120, label: 'M', sub: '타르 축적', fill: C.tint },
   { id: 'Y', x: 370, y: 120, label: 'Y', sub: '폐암' }],
  [{ a: 'X', b: 'M' }, { a: 'M', b: 'Y' }, { a: 'X', b: 'Y', dashed: true, color: C.mute }],
  { w: 460, h: 200, legend: '점선 = 매개를 거치지 않는 직접 경로' });

export const colliderFig = () => dag(
  [{ id: 'T', x: 110, y: 60, label: 'T', sub: '재능' },
   { id: 'E', x: 350, y: 60, label: 'E', sub: '노력' },
   { id: 'S', x: 230, y: 200, label: 'S', sub: '합격', fill: '#FBEFEC', stroke: C.acc }],
  [{ a: 'T', b: 'S' }, { a: 'E', b: 'S' }],
  { w: 460, h: 250, legend: 'S 를 조건화하면 T 와 E 가 인위적으로 연결된다' });

// ── 표지 일러스트 ───────────────────────────────────────────────────────────
export function coverArt() {
  const w = 800, h = 1123;
  const pts = [
    [120, 210], [300, 130], [520, 200], [660, 340], [430, 330],
    [210, 400], [350, 520], [560, 560], [700, 700], [430, 720],
    [180, 640], [300, 840], [520, 880], [660, 960],
  ];
  const edges = [[0, 1], [1, 2], [2, 3], [1, 4], [4, 5], [5, 0], [4, 6], [6, 7], [7, 3],
                 [7, 8], [6, 9], [9, 10], [10, 5], [9, 11], [11, 12], [12, 13], [12, 8], [8, 9]];
  const id = nid();
  let s = `<svg viewBox="0 0 ${w} ${h}" width="100%" height="100%"
    preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs>
    <radialGradient id="${id}g" cx="50%" cy="34%" r="72%">
      <stop offset="0%" stop-color="#4A1A20"/>
      <stop offset="52%" stop-color="#2D0C10"/>
      <stop offset="100%" stop-color="#190708"/>
    </radialGradient>
    <pattern id="${id}p" width="26" height="26" patternUnits="userSpaceOnUse">
      <circle cx="1" cy="1" r="0.9" fill="#B0716F" opacity=".28"/>
    </pattern>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#${id}g)"/>
  <rect width="${w}" height="${h}" fill="url(#${id}p)"/>`;

  // 성좌
  s += `<g stroke="#B0716F" stroke-width="0.85" opacity=".42" fill="none">`;
  for (const [a, b] of edges) {
    s += `<line x1="${pts[a][0]}" y1="${pts[a][1]}" x2="${pts[b][0]}" y2="${pts[b][1]}"/>`;
  }
  s += `</g>`;
  // 노드
  pts.forEach(([x, y], i) => {
    const r = i % 4 === 0 ? 4.6 : 2.6;
    s += `<circle cx="${x}" cy="${y}" r="${r}" fill="#E3BDBA" opacity="${i % 4 === 0 ? 0.95 : 0.6}"/>`;
    if (i % 4 === 0) {
      s += `<circle cx="${x}" cy="${y}" r="12" fill="none" stroke="#B0716F" stroke-width="0.7" opacity=".5"/>`;
    }
  });
  // 밀집 구름 (하단)
  let dots = '';
  let sd = 12345;
  const rnd = () => { sd = (sd * 1103515245 + 12345) % 2147483648; return sd / 2147483648; };
  for (let i = 0; i < 420; i++) {
    const cx = 60 + rnd() * 690;
    const cy = 560 + rnd() * 520;
    const dist = Math.hypot((cx - 400) / 300, (cy - 820) / 260);
    if (rnd() > 0.35 + dist * 0.55) continue;
    dots += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(0.7 + rnd() * 1.3).toFixed(2)}"
      fill="#C79C99" opacity="${(0.10 + rnd() * 0.3).toFixed(2)}"/>`;
  }
  s += dots;
  // 곡선 흐름 (개입 = 방향이 바뀌는 화살)
  s += `<g fill="none" stroke="#D9A8A6" stroke-width="1.1" opacity=".5">
    <path d="M150 470 C 300 430, 380 560, 300 690"/>
    <path d="M600 480 C 470 470, 520 620, 640 700"/>
    <path d="M250 760 C 380 800, 500 760, 560 830"/>
  </g>`;
  s += `</svg>`;
  return s;
}

// ── 확률공간 자르기 (조건부확률의 벡터 시각화) ──────────────────────────────
export function sliceFig() {
  const W = 460, H = 260;
  let s = '';
  const x0 = 40, y0 = 30, w = 240, h = 200;
  s += `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="#F7F4F2" stroke="${C.line}"/>`;
  s += `<rect x="${x0 + 26}" y="${y0}" width="${70}" height="${h}" fill="${C.acc}" opacity=".14"/>`;
  s += `<rect x="${x0}" y="${y0 + 118}" width="${w}" height="${72}" fill="#8C6A3F" opacity=".13"/>`;
  s += `<rect x="${x0 + 26}" y="${y0 + 118}" width="${70}" height="${72}" fill="${C.acc}" opacity=".3"/>`;
  s += `<text x="${x0 + 61}" y="${y0 - 8}" text-anchor="middle" ${SER} font-size="13" font-style="italic">X=1</text>`;
  s += `<text x="${x0 - 10}" y="${y0 + 158}" text-anchor="end" ${SER} font-size="13" font-style="italic">Y=1</text>`;
  s += `<text x="${x0 + 200}" y="${y0 + h + 22}" text-anchor="middle" ${F} font-size="9.5" fill="${C.mute}">전체 확률공간 (넓이 = 확률)</text>`;
  // 오른쪽: 식
  s += `<text x="330" y="72" text-anchor="middle" ${SER} font-size="12" fill="${C.ink}">P(Y=1 | X=1)</text>`;
  s += `<text x="330" y="96" text-anchor="middle" ${F} font-size="9" fill="${C.mute}">= (진한 넓이) ÷ (세로 띠)</text>`;
  s += `<text x="330" y="146" text-anchor="middle" ${SER} font-size="12" fill="${C.acc}">P(Y=1, do(X=1))</text>`;
  s += `<text x="330" y="170" text-anchor="middle" ${F} font-size="9" fill="${C.mute}">= 띠 전체를 덮으면서</text>`;
  s += `<text x="330" y="184" text-anchor="middle" ${F} font-size="9" fill="${C.mute}">모양을 다시 칠한다</text>`;
  s += `<path d="M292 128 q 18 -14 34 0" fill="none" stroke="${C.accS}" stroke-width="1.2"/>
        <path d="M322 124 l6 4 -7 3z" fill="${C.accS}"/>`;
  return svg(W, H, s);
}

// ── 잔차화 = 직교투영 ───────────────────────────────────────────────────────
export function projectionFig() {
  const W = 460, H = 280;
  const O = [70, 230], ax = 330, ay = 60;
  const bx = 210, by = 205;
  let s = '';
  s += `<line x1="${O[0]}" y1="${O[1]}" x2="${O[0] + ax}" y2="${O[1] - ay}" stroke="${C.line}" stroke-width="1"/>`;
  s += `<line x1="${O[0]}" y1="${O[1]}" x2="${O[0] + bx}" y2="${O[1] - by}" stroke="${C.ink}" stroke-width="1.6"/>`;
  const px = O[0] + bx + 40, py = O[1] - by - 60;
  s += `<line x1="${O[0]}" y1="${O[1]}" x2="${px}" y2="${py}" stroke="${C.acc}" stroke-width="1.8"/>`;
  // 투영점
  const t = (bx * ax + by * ay) / (ax * ax + ay * ay);
  const fx = O[0] + t * ax, fy = O[1] - t * ay;
  s += `<line x1="${px}" y1="${py}" x2="${fx}" y2="${fy}" stroke="${C.accS}" stroke-width="1.2" stroke-dasharray="5 4"/>`;
  s += `<circle cx="${fx}" cy="${fy}" r="3.4" fill="${C.acc}"/>`;
  s += `<path d="M${fx} ${fy} l10 5 M${fx} ${fy} l-6 9" stroke="${C.mute}" stroke-width="0.8" fill="none"/>`;
  s += `<text x="${O[0] + ax - 6}" y="${O[1] - ay - 10}" text-anchor="end" ${SER} font-size="13" font-style="italic">Z 공간</text>`;
  s += `<text x="${O[0] + bx + 8}" y="${O[1] - by + 4}" ${SER} font-size="13" font-style="italic">Y</text>`;
  s += `<text x="${px + 8}" y="${py - 4}" ${SER} font-size="13" font-style="italic" fill="${C.acc}">X</text>`;
  s += `<text x="${(fx + px) / 2 + 10}" y="${(fy + py) / 2}" ${F} font-size="9.5" fill="${C.acc}">잔차</text>`;
  s += `<text x="330" y="250" text-anchor="middle" ${F} font-size="9.5" fill="${C.mute}">Z 로 설명되지 않는 부분만 남긴다</text>`;
  return svg(W, H, s);
}

// ── 성향점수 분포 겹침 ──────────────────────────────────────────────────────
export function overlapFig() {
  const W = 460, H = 240;
  const x0 = 44, x1 = 420, yb = 186, h = 120;
  const gauss = (x, mu, sd) => Math.exp(-0.5 * ((x - mu) / sd) ** 2);
  let p1 = '', p2 = '';
  for (let i = 0; i <= 100; i++) {
    const t = i / 100, x = x0 + t * (x1 - x0);
    const a = gauss(t, 0.36, 0.16), b = gauss(t, 0.64, 0.16);
    p1 += `${i ? 'L' : 'M'}${x.toFixed(1)} ${(yb - a * h).toFixed(1)}`;
    p2 += `${i ? 'L' : 'M'}${x.toFixed(1)} ${(yb - b * h).toFixed(1)}`;
  }
  let s = `<rect x="${x0}" y="${yb - h}" width="${x1 - x0}" height="${h}" fill="${C.tint}"/>`;
  s += `<path d="${p1} L${x1} ${yb} L${x0} ${yb}Z" fill="${C.acc}" opacity=".22"/>`;
  s += `<path d="${p2} L${x1} ${yb} L${x0} ${yb}Z" fill="${C.cool}" opacity=".22"/>`;
  s += `<path d="${p1}" fill="none" stroke="${C.acc}" stroke-width="1.5"/>`;
  s += `<path d="${p2}" fill="none" stroke="${C.cool}" stroke-width="1.5"/>`;
  s += `<line x1="${x0}" y1="${yb}" x2="${x1}" y2="${yb}" stroke="${C.line}"/>`;
  s += `<text x="${x0}" y="${yb + 16}" ${F} font-size="9" fill="${C.mute}">0</text>`;
  s += `<text x="${x1}" y="${yb + 16}" text-anchor="end" ${F} font-size="9" fill="${C.mute}">1</text>`;
  s += `<text x="${(x0 + x1) / 2}" y="${yb + 30}" text-anchor="middle" ${F} font-size="9.5" fill="${C.mute}">성향점수 P(X=1|Z)</text>`;
  s += `<text x="${x0 + 10}" y="${yb - h + 4}" ${F} font-size="9.5" fill="${C.acc}">처치군</text>`;
  s += `<text x="${x1 - 10}" y="${yb - h + 4}" text-anchor="end" ${F} font-size="9.5" fill="${C.cool}">대조군</text>`;
  s += `<rect x="${x0 + 0.86 * (x1 - x0)}" y="${yb - h}" width="${0.14 * (x1 - x0)}" height="${h}" fill="${C.accS}" opacity=".1"/>`;
  s += `<text x="${x0 + 0.93 * (x1 - x0)}" y="${yb - 8}" text-anchor="middle" ${F} font-size="8.5" fill="${C.acc}">겹침 없음</text>`;
  return svg(W, H, s);
}

// ── 심슨의 역설 ─────────────────────────────────────────────────────────────
export function simpsonFig() {
  const W = 460, H = 270;
  const x0 = 66, y0 = 30, w = 330, h = 180;
  const rate = (v) => y0 + h - (v / 0.24) * h;
  let s = `<line x1="${x0}" y1="${y0 + h}" x2="${x0 + w}" y2="${y0 + h}" stroke="${C.line}"/>`;
  s += `<line x1="${x0}" y1="${y0}" x2="${x0}" y2="${y0 + h}" stroke="${C.line}"/>`;
  [0, 0.06, 0.12, 0.18, 0.24].forEach(v => {
    s += `<text x="${x0 - 8}" y="${rate(v) + 3}" text-anchor="end" ${F} font-size="8.5" fill="${C.mute}">${(v * 100).toFixed(0)}%</text>`;
    s += `<line x1="${x0}" y1="${rate(v)}" x2="${x0 + w}" y2="${rate(v)}" stroke="#EDE7E3"/>`;
  });
  const xs = [x0 + 70, x0 + 250];
  const names = ['경증', '중증'];
  const A = [0.0210, 0.1800], B = [0.0300, 0.2000];
  xs.forEach((x, i) => {
    s += `<circle cx="${x - 22}" cy="${rate(A[i])}" r="5.5" fill="${C.acc}"/>`;
    s += `<circle cx="${x + 22}" cy="${rate(B[i])}" r="5.5" fill="${C.cool}"/>`;
    s += `<text x="${x}" y="${y0 + h + 16}" text-anchor="middle" ${F} font-size="9.5" fill="${C.mute}">${names[i]}</text>`;
    if (i === 0) {
      s += `<text x="${x - 24}" y="${rate(A[i]) - 9}" text-anchor="middle" ${F} font-size="8.5" fill="${C.acc}">${(A[i]*100).toFixed(1)}</text>`;
      s += `<text x="${x + 26}" y="${rate(B[i]) - 9}" text-anchor="middle" ${F} font-size="8.5" fill="${C.cool}">${(B[i]*100).toFixed(1)}</text>`;
    } else {
      s += `<text x="${x - 26}" y="${rate(A[i]) - 9}" text-anchor="middle" ${F} font-size="8.5" fill="${C.acc}">18.0</text>`;
      s += `<text x="${x + 26}" y="${rate(B[i]) - 9}" text-anchor="middle" ${F} font-size="8.5" fill="${C.cool}">20.0</text>`;
    }
  });
  // 전체 값
  s += `<circle cx="${x0 + 160}" cy="${rate(0.0348)}" r="6.5" fill="none" stroke="${C.acc}" stroke-width="1.6"/>`;
  s += `<circle cx="${x0 + 196}" cy="${rate(0.1150)}" r="6.5" fill="none" stroke="${C.cool}" stroke-width="1.6"/>`;
  s += `<text x="${x0 + 160}" y="${rate(0.0348) - 11}" text-anchor="middle" ${F} font-size="8.5" fill="${C.acc}">3.5%</text>`;
  s += `<text x="${x0 + 200}" y="${rate(0.1150) - 11}" ${F} font-size="8.5" fill="${C.cool}">11.5%</text>`;
  s += `<text x="${x0 + 178}" y="${rate(0.1150) + 26}" text-anchor="middle" ${F} font-size="8.5" fill="${C.mute}">병원 전체(합산)</text>`;
  s += `<text x="${x0 + w - 4}" y="${y0 + 14}" text-anchor="end" ${F} font-size="9.5" fill="${C.mute}">합병증 발생률</text>`;
  s += `<circle cx="${x0 + 250}" cy="${y0 - 8}" r="4" fill="${C.acc}"/><text x="${x0 + 258}" y="${y0 - 5}" ${F} font-size="9" fill="${C.mute}">A 병원</text>`;
  s += `<circle cx="${x0 + 310}" cy="${y0 - 8}" r="4" fill="${C.cool}"/><text x="${x0 + 318}" y="${y0 - 5}" ${F} font-size="9" fill="${C.mute}">B 병원</text>`;
  return svg(W, H, s);
}

// ── 반사실: 두 세계 ────────────────────────────────────────────────────────
export function counterfactualFig() {
  const W = 460, H = 280;
  let s = '';
  const box = (x, y, w, h, title, fill) => {
    s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${fill}" stroke="${C.line}"/>`;
    s += `<text x="${x + w / 2}" y="${y + 16}" text-anchor="middle" ${F} font-size="9.5" fill="${C.mute}">${title}</text>`;
  };
  box(24, 26, 190, 108, '실제 세계 (관측)', '#FAF7F5');
  box(248, 26, 190, 108, '반사실 세계 (상상)', '#F5F2EF');
  s += node(78, 92, 'X', null, { r: 18, fill: C.acc, stroke: C.acc, tcol: '#fff', fsz: 12 });
  s += node(158, 92, 'Y', null, { r: 18, fsz: 12 });
  s += `<text x="${78}" y="${126}" text-anchor="middle" ${F} font-size="8.5" fill="${C.mute}">x=1</text>`;
  s += `<text x="${158}" y="${126}" text-anchor="middle" ${F} font-size="8.5" fill="${C.mute}">y=관측</text>`;
  s += edge(78, 92, 158, 92, { r1: 18, r2: 18 });
  s += node(302, 92, 'X', null, { r: 18, dashed: true, fsz: 12, tcol: C.mute, stroke: C.mute });
  s += node(382, 92, 'Y', null, { r: 18, fill: C.tint, stroke: C.accS, fsz: 12 });
  s += `<text x="${302}" y="${126}" text-anchor="middle" ${F} font-size="8.5" fill="${C.mute}">x=0</text>`;
  s += `<text x="${382}" y="${126}" text-anchor="middle" ${F} font-size="8.5" fill="${C.acc}">y=?</text>`;
  s += edge(302, 92, 382, 92, { r1: 18, r2: 18, dashed: true, color: C.accS });
  s += `<path d="M222 92 q 12 -22 22 0" fill="none" stroke="${C.mute}" stroke-width="1"/>`;
  s += `<text x="232" y="70" text-anchor="middle" ${SER} font-size="12" font-style="italic">do</text>`;
  // 하단: 같은 U
  s += `<rect x="24" y="168" width="414" height="74" rx="4" fill="${C.tint}" stroke="${C.line}"/>`;
  s += node(120, 205, 'U', null, { r: 16, fill: '#EFE7E3', stroke: C.warm, fsz: 12 });
  s += `<text x="120" y="232" text-anchor="middle" ${F} font-size="8.5" fill="${C.warm}">미관측 (고정)</text>`;
  s += `<text x="250" y="196" ${F} font-size="9" fill="${C.mute}">두 세계는 같은 U 를 공유한다.</text>`;
  s += `<text x="250" y="212" ${F} font-size="9" fill="${C.mute}">그래서 개인 수준 반사실은 관측으로</text>`;
  s += `<text x="250" y="226" ${F} font-size="9" fill="${C.mute}">확인할 수 없다 (근본 문제).</text>`;
  return svg(W, H, s);
}

// ── E-value 곡선 ────────────────────────────────────────────────────────────
export function evalueFig() {
  const W = 460, H = 260;
  const x0 = 62, y0 = 26, w = 350, h = 180;
  const X = (rr) => x0 + ((rr - 1) / 2.0) * w;
  const Y = (e) => y0 + h - ((e - 1) / 5) * h;
  let s = `<line x1="${x0}" y1="${y0 + h}" x2="${x0 + w}" y2="${y0 + h}" stroke="${C.line}"/>`;
  s += `<line x1="${x0}" y1="${y0}" x2="${x0}" y2="${y0 + h}" stroke="${C.line}"/>`;
  [1, 2, 3, 4, 5, 6].forEach(v => {
    if (v > 1) s += `<text x="${x0 - 8}" y="${Y(v) + 3}" text-anchor="end" ${F} font-size="8.5" fill="${C.mute}">${v}</text>`;
  });
  [1, 1.5, 2, 2.5, 3].forEach(v => {
    s += `<text x="${X(v)}" y="${y0 + h + 15}" text-anchor="middle" ${F} font-size="8.5" fill="${C.mute}">${v}</text>`;
  });
  let d = '';
  for (let i = 0; i <= 60; i++) {
    const rr = 1 + (i / 60) * 2.0;
    const e = rr + Math.sqrt(rr * (rr - 1));
    d += `${i ? 'L' : 'M'}${X(rr).toFixed(1)} ${Y(Math.min(e, 5)).toFixed(1)}`;
  }
  s += `<path d="${d}" fill="none" stroke="${C.acc}" stroke-width="1.8"/>`;
  [[1.5, 2.366], [1.8, 3.000], [2.0, 3.414]].forEach(([rr, e]) => {
    s += `<circle cx="${X(rr)}" cy="${Y(e)}" r="3.6" fill="${C.acc}"/>`;
    s += `<text x="${X(rr) + 7}" y="${Y(e) - 6}" ${F} font-size="8.5" fill="${C.acc}">${e.toFixed(2)}</text>`;
  });
  s += `<text x="${x0 + w}" y="${y0 + h + 30}" text-anchor="end" ${F} font-size="9.5" fill="${C.mute}">관측 위험비 RR</text>`;
  s += `<text x="${x0 - 42}" y="${y0 + h / 2}" ${F} font-size="9.5" fill="${C.mute}" transform="rotate(-90 ${x0 - 42} ${y0 + h / 2})" text-anchor="middle">E-value</text>`;
  return svg(W, H, s);
}

// ── 매개분해 막대 ───────────────────────────────────────────────────────────
export function mediationFig() {
  const W = 460, H = 230;
  const x0 = 120, y0 = 44, w = 270;
  const total = 7.751, ind = 4.764, dir = 2.987;
  const sc = w / total;
  let s = '';
  const bar = (y, val, color, label, sub) => {
    s += `<rect x="${x0}" y="${y}" width="${(val * sc).toFixed(1)}" height="30" fill="${color}"/>`;
    s += `<text x="${x0 - 10}" y="${y + 20}" text-anchor="end" ${F} font-size="9.5" fill="${C.ink}">${label}</text>`;
    s += `<text x="${x0 + val * sc + 8}" y="${y + 20}" ${F} font-size="9.5" fill="${color}">${val.toFixed(3)}${sub || ''}</text>`;
  };
  bar(y0, total, C.deep, '총효과', ' (100%)');
  bar(y0 + 54, ind, C.acc, '간접 a·b', ' (61.5%)');
  bar(y0 + 108, dir, C.cool, '직접 c′', ' (38.5%)');
  s += `<line x1="${x0}" y1="${y0 + 150}" x2="${x0 + total * sc}" y2="${y0 + 150}" stroke="${C.line}"/>`;
  s += `<text x="${x0}" y="${y0 + 168}" ${F} font-size="8.5" fill="${C.mute}">x 축: HbA1c 감소 (mmol/mol 상당)</text>`;
  s += `<text x="${x0 + total * sc}" y="${y0 + 168}" text-anchor="end" ${F} font-size="8.5" fill="${C.mute}">간접 + 직접 = 총효과</text>`;
  return svg(W, H, s);
}

// ── Love plot (균형) ────────────────────────────────────────────────────────
export function balanceFig() {
  const W = 460, H = 250;
  const x0 = 150, y0 = 40, w = 250, h = 170;
  const X = (v) => x0 + (v / 0.8) * w;
  let s = `<line x1="${x0}" y1="${y0 - 8}" x2="${x0}" y2="${y0 + h}" stroke="${C.line}"/>`;
  [0, 0.1, 0.2, 0.4, 0.6, 0.8].forEach(v => {
    s += `<line x1="${X(v)}" y1="${y0 - 8}" x2="${X(v)}" y2="${y0 + h}" stroke="#EDE7E3"/>`;
    s += `<text x="${X(v)}" y="${y0 + h + 14}" text-anchor="middle" ${F} font-size="8" fill="${C.mute}">${v}</text>`;
  });
  s += `<line x1="${X(0.1)}" y1="${y0 - 8}" x2="${X(0.1)}" y2="${y0 + h}" stroke="${C.accS}" stroke-dasharray="4 3" stroke-width="1.2"/>`;
  s += `<text x="${X(0.1) + 4}" y="${y0 - 12}" ${F} font-size="8" fill="${C.acc}">0.1 기준</text>`;
  const covs = ['Z1 나이', 'Z2 흡연', 'Z3 HbA1c', 'Z4 병기', 'Z5 성별'];
  const before = [0.71, 0.55, 0.62, 0.34, 0.12];
  const after = [0.10, 0.07, 0.13, 0.06, 0.03];
  covs.forEach((c, i) => {
    const y = y0 + 16 + i * 30;
    s += `<text x="${x0 - 10}" y="${y + 3}" text-anchor="end" ${F} font-size="8.5" fill="${C.ink}">${c}</text>`;
    s += `<circle cx="${X(before[i])}" cy="${y}" r="3.8" fill="none" stroke="${C.mute}" stroke-width="1.2"/>`;
    s += `<circle cx="${X(after[i])}" cy="${y}" r="3.8" fill="${C.acc}"/>`;
    s += `<line x1="${X(after[i])}" y1="${y}" x2="${X(before[i])}" y2="${y}" stroke="#D8CFCA" stroke-width="0.8"/>`;
  });
  s += `<text x="${W - 10}" y="${y0 + h + 30}" text-anchor="end" ${F} font-size="8.5" fill="${C.mute}">표준화 평균차(SMD)</text>`;
  s += `<circle cx="${x0 + 170}" cy="${y0 - 12}" r="3.4" fill="none" stroke="${C.mute}"/><text x="${x0 + 178}" y="${y0 - 9}" ${F} font-size="8" fill="${C.mute}">조정 전</text>`;
  s += `<circle cx="${x0 + 222}" cy="${y0 - 12}" r="3.4" fill="${C.acc}"/><text x="${x0 + 230}" y="${y0 - 9}" ${F} font-size="8" fill="${C.acc}">조정 후</text>`;
  return svg(W, H, s);
}

// ── PC 알고리즘 3단계 ──────────────────────────────────────────────────────
export function pcFig() {
  const W = 460, H = 250;
  const pos = { A: [60, 60], B: [200, 60], C: [120, 170], D: [300, 140] };
  const panel = (ox, title, edges, orient) => {
    let s = `<text x="${ox + 130}" y="24" text-anchor="middle" ${F} font-size="9" fill="${C.mute}">${title}</text>`;
    for (const e of edges) {
      const [x1, y1] = pos[e[0]], [x2, y2] = pos[e[1]];
      s += `<line x1="${ox + x1}" y1="${y1}" x2="${ox + x2}" y2="${y2}"
        stroke="${e[2] ? C.acc : C.ink}" stroke-width="${e[2] ? 1.8 : 1.2}"
        ${e[2] ? '' : 'stroke-dasharray="4 3"'} marker-end="url(#${markerId})"/>`;
    }
    for (const k in pos) {
      let x = pos[k][0], y = pos[k][1];
      if (k === 'D') { x -= 120; }
      s += node(ox + x, y, k, null, { r: 15, fsz: 11 });
    }
    return s;
  };
  const markerId = nid();
  let s = `<defs><marker id="${markerId}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5"
    orient="auto"><path d="M0 0 L10 5 L0 10z" fill="${C.ink}"/></marker></defs>`;
  s += panel(30, '1 완전그래프', [['A', 'B'], ['A', 'C'], ['A', 'D'], ['B', 'C'], ['B', 'D'], ['C', 'D']], false);
  s += panel(180, '2 독립성 검정으로\n가장자리 제거', [['A', 'B'], ['B', 'C'], ['C', 'D']], false);
  s += `<path d="M180 -10 L180 230" stroke="${C.line}" stroke-dasharray="2 4"/>`;
  return svg(W, H, s);
}

// ── 인과 딥러닝: 표현 공유 구조 ────────────────────────────────────────────
export function tarnetFig() {
  const W = 460, H = 250;
  let s = '';
  const layer = (x, ys, label, color, r = 9) => {
    ys.forEach(y => { s += `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="${C.line}" stroke-width=".8"/>`; });
    s += `<text x="${x}" y="${Math.max(...ys) + 26}" text-anchor="middle" ${F} font-size="8.5" fill="${C.mute}">${label}</text>`;
  };
  const l1 = [70, 100, 130], l2 = [62, 92, 122, 152], l3 = [78, 112, 146];
  layer(60, l1, 'Z', '#EFE7E3');
  layer(170, l2, 'φ(Z) 공유 표현', C.tint);
  layer(300, [76, 116], '헤드', '#F0EDEA');
  layer(400, [76], 'ŷ(0)', C.tint);
  layer(400, [116], 'ŷ(1)', '#F3E6E4');
  for (let i = 0; i < l1.length; i++) for (let j = 0; j < l2.length; j++) {
    if ((i + j) % 2) continue;
    s += `<line x1="${60 + 9}" y1="${l1[i]}" x2="${170 - 9}" y2="${l2[j]}" stroke="${C.line}" stroke-width=".5" opacity=".7"/>`;
  }
  for (let j = 0; j < l2.length; j++) for (const y of [76, 116]) {
    if ((j + y) % 3) continue;
    s += `<line x1="${170 + 9}" y1="${l2[j]}" x2="${300 - 9}" y2="${y}" stroke="${C.line}" stroke-width=".5" opacity=".7"/>`;
  }
  s += `<line x1="309" y1="76" x2="391" y2="76" stroke="${C.ink}" stroke-width="1.1"/>`;
  s += `<line x1="309" y1="116" x2="391" y2="116" stroke="${C.acc}" stroke-width="1.1"/>`;
  s += `<text x="345" y="70" text-anchor="middle" ${F} font-size="8.5" fill="${C.mute}">t=0</text>`;
  s += `<text x="345" y="132" text-anchor="middle" ${F} font-size="8.5" fill="${C.acc}">t=1</text>`;
  s += `<rect x="148" y="40" width="44" height="132" fill="none" stroke="${C.accS}" stroke-dasharray="4 3" rx="4"/>`;
  s += `<text x="${W - 8}" y="${H - 8}" text-anchor="end" ${F} font-size="8.5" fill="${C.mute}">손실은 자기 처치군 헤드에만 흐른다</text>`;
  return svg(W, H, s);
}

// ── 도구변수 구조 ──────────────────────────────────────────────────────────
export function ivFig() {
  return dag(
    [{ id: 'I', x: 70, y: 60, label: 'I', sub: '도구변수', fill: C.tint },
     { id: 'X', x: 230, y: 60, label: 'X', sub: '처치' },
     { id: 'Y', x: 390, y: 60, label: 'Y', sub: '결과' },
     { id: 'U', x: 230, y: 200, label: 'U', sub: '미관측 교란', fill: '#FBEFEC', stroke: C.accS }],
    [{ a: 'I', b: 'X' }, { a: 'X', b: 'Y', color: C.acc, sw: 1.9 },
     { a: 'U', b: 'X', color: C.accS }, { a: 'U', b: 'Y', color: C.accS }],
    { w: 460, h: 250, legend: 'I 는 U 와 무관하게 X 를 흔든다' });
}

// ── 개입의 세 층위 (Pearl's ladder) ────────────────────────────────────────
export function ladderFig() {
  const W = 460, H = 260;
  const steps = [
    ['3', '반사실', '만약 ~했다면?', 'p(y_{x} | e)', C.deep],
    ['2', '개입', '내가 바꾸면?', 'p(y | do(x))', C.acc],
    ['1', '관측', '무엇이 보이나?', 'p(y | x)', '#8C6A3F'],
  ];
  let s = '';
  steps.forEach(([n, name, q, f, col], i) => {
    const y = 40 + i * 64, h = 54, x = 60 + i * 44, w = 330 - i * 44;
    s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${col}" opacity="${0.1 + i * 0.06}" stroke="${col}" stroke-width="1"/>`;
    s += `<text x="${x + 18}" y="${y + 34}" ${F} font-size="17" fill="${col}">${n}</text>`;
    s += `<text x="${x + 46}" y="${y + 24}" ${F} font-size="10.5" fill="${C.ink}">${name}</text>`;
    s += `<text x="${x + 46}" y="${y + 40}" ${F} font-size="8.5" fill="${C.mute}">${q}</text>`;
    s += `<text x="${x + w - 12}" y="${y + 33}" text-anchor="end" ${SER} font-size="11" font-style="italic" fill="${col}">${f}</text>`;
  });
  s += `<text x="${W - 8}" y="${H - 6}" text-anchor="end" ${F} font-size="8.5" fill="${C.mute}">위로 갈수록 더 강한 가정이 필요하다</text>`;
  return svg(W, H, s);
}

// ── d-분리: 경로 차단 ──────────────────────────────────────────────────────
export function dsepFig() {
  const W = 460, H = 230;
  let s = '';
  const mk = (ox, title, blocked, note) => {
    const y = 90;
    let g = `<text x="${ox + 105}" y="26" text-anchor="middle" ${F} font-size="9.5" fill="${C.mute}">${title}</text>`;
    const pts = [[ox + 20, y], [ox + 95, y], [ox + 175, y]];
    const names = ['A', 'C', 'B'];
    const col = blocked ? C.mute : C.acc;
    g += `<line x1="${pts[0][0] + 14}" y1="${y}" x2="${pts[1][0] - 14}" y2="${y}" stroke="${col}" stroke-width="1.4"/>`;
    g += `<line x1="${pts[1][0] + 14}" y1="${y}" x2="${pts[2][0] - 14}" y2="${y}" stroke="${col}" stroke-width="1.4"/>`;
    if (blocked) g += `<line x1="${pts[1][0] - 10}" y1="${y - 10}" x2="${pts[1][0] + 10}" y2="${y + 10}" stroke="${C.accS}" stroke-width="2.4"/>`;
    pts.forEach((p, i) => { g += node(p[0], p[1], names[i], null, { r: 14, fsz: 10.5, fill: i === 1 && blocked ? '#F7F4F2' : '#fff' }); });
    g += `<text x="${ox + 105}" y="${y + 62}" text-anchor="middle" ${F} font-size="8.5" fill="${C.mute}">${note}</text>`;
    return g;
  };
  s += mk(20, '사슬 A → C → B', true, 'C 를 조건화하면 차단');
  s += mk(250, '충돌 A → C ← B', false, 'C 를 조건화하면 열림');
  return svg(W, H, s);
}

// ── 파이프라인: 처방 결정 ──────────────────────────────────────────────────
export function pipelineFig() {
  const W = 460, H = 265;
  const boxes = [
    ['1', '질문을 개입형으로', 'p(y|do(x)) 인가, p(y|x) 인가'],
    ['2', 'DAG 를 그린다', '변수·화살표·미관측 U'],
    ['3', '조정집합을 찾는다', '백도어·전방도어·IV'],
    ['4', '추정·균형 확인', 'SMD < 0.1, 오버랩'],
    ['5', '민감도·불확실성', 'E-value, 신뢰구간'],
  ];
  let s = '';
  boxes.forEach((b, i) => {
    const y = 22 + i * 46;
    s += `<rect x="40" y="${y}" width="330" height="36" rx="3" fill="${C.surface || '#fff'}" stroke="${C.line}"/>`;
    s += `<rect x="40" y="${y}" width="4" height="36" fill="${C.acc}"/>`;
    s += `<text x="58" y="${y + 23}" ${F} font-size="9" fill="${C.acc}">${b[0]}</text>`;
    s += `<text x="74" y="${y + 16}" ${F} font-size="9.5" fill="${C.ink}">${b[1]}</text>`;
    s += `<text x="74" y="${y + 29}" ${F} font-size="8.5" fill="${C.mute}">${b[2]}</text>`;
    if (i < 4) s += `<line x1="205" y1="${y + 36}" x2="205" y2="${y + 46}" stroke="${C.accS}" stroke-width="1"/>`;
  });
  s += `<path d="M372 40 q 40 70 0 140" fill="none" stroke="${C.accS}" stroke-width="1" stroke-dasharray="4 3"/>
    <text x="392" y="112" ${F} font-size="8.5" fill="${C.acc}">가정이</text>
    <text x="392" y="124" ${F} font-size="8.5" fill="${C.acc}">틀리면</text>
    <text x="392" y="136" ${F} font-size="8.5" fill="${C.acc}">되돌아간다</text>`;
  return svg(W, H, s);
}
