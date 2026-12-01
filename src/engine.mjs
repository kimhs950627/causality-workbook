// engine.mjs — 인과추론 워크북 조판 엔진
// HTML 생성 + 브라우저 내 페이지네이터(JS) + CSS. 외부 CDN 없음(MathJax 미사용, 수식은 자체 렌더).

export const THEME = {
  bg: '#F6F3F1',
  surface: '#FFFFFF',
  fg: '#1A1418',
  muted: '#6F6B6B',
  accent: '#6E1D26',
  accentSoft: '#B04B56',
  accentDeep: '#2D0C10',
  border: '#B4B0B0',
};

const esc = (s) =>
  String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

// ── 수식 렌더 ────────────────────────────────────────────────────────────────
const SYM = {
  cdot: '·', times: '×', sum: '∑', prod: '∏', int: '∫',
  Delta: 'Δ', delta: 'δ', sigma: 'σ', Sigma: 'Σ', mu: 'μ', epsilon: 'ε',
  alpha: 'α', beta: 'β', theta: 'θ', lambda: 'λ', pi: 'π', rho: 'ρ', tau: 'τ',
  phi: 'φ', varphi: 'φ', varepsilon: 'ε', Phi: 'Φ', psi: 'ψ', gamma: 'γ', eta: 'η', kappa: 'κ',
  omega: 'ω', Omega: 'Ω', infty: '∞', partial: '∂', nabla: '∇',
  sim: '~', approx: '≈', neq: '≠', le: '≤', leq: '≤', ge: '≥', geq: '≥',
  to: '→', rightarrow: '→', longrightarrow: '⟶', Rightarrow: '⇒', implies: '⇒',
  leftarrow: '←', leftrightarrow: '↔', mapsto: '↦', in: '∈', notin: '∉',
  pm: '±', mp: '∓', ell: 'ℓ', perp: '⊥', parallel: '∥', cup: '∪', cap: '∩',
  subset: '⊂', subseteq: '⊆', emptyset: '∅', forall: '∀', exists: '∃',
  varepsilon: 'ε', vartheta: 'ϑ', ldots: '…', cdots: '⋯', dots: '…', prime: '′', degree: '°', angle: '∠',
  indep: '⫫', notindep: '⫫̸', ast: '∗', circ: '∘', oplus: '⊕',
};
const UPRIGHT_CMD = new Set(['do', 'max', 'min', 'argmax', 'argmin', 'log', 'exp', 'Var', 'Cov', 'sd', 'softmax', 'sigmoid', 'relu', 'E']);
const ACCENT = { bar: '\u0304', hat: '\u0302', tilde: '\u0303', dot: '\u0307', vec: '\u20D7' };

function italicize(t) {
  return t.replace(/[A-Za-z]+/g, (w) => `<i>${w}</i>`).replace(/[0-9]/g, (d) => `<span class="mn">${d}</span>`);
}

/** 아주 작은 LaTeX 부분집합 → HTML. */
export function math(src, display = false) {
  const s = String(src);
  let out = '';
  let i = 0;

  // 중괄호 균형을 세어 인자를 읽는다. 닫는 괄호가 없으면 남은 전체를 쓴다.
  const readArg = () => {
    if (s[i] !== '{') { const c = s[i] || ''; i += 1; return c; }
    let depth = 0, j = i;
    for (; j < s.length; j++) {
      if (s[j] === '{') depth++;
      else if (s[j] === '}') { depth--; if (depth === 0) break; }
    }
    const arg = s.slice(i + 1, j);
    i = Math.min(j + 1, s.length);
    return arg;
  };

  while (i < s.length) {
    const before = i;
    const c = s[i];
    if (c === '\\') {
      const m = /^\\([A-Za-z]+)/.exec(s.slice(i));
      if (m) {
        const name = m[1];
        i += m[0].length;
        if (UPRIGHT_CMD.has(name)) { out += `<span class="mu">${name}</span>`; continue; }
        if (ACCENT[name]) {
          while (s[i] === ' ') i += 1;
          const arg = readArg();
          const inner = /\\[A-Za-z]+/.test(arg)
            ? math(arg).replace(/^<span class="m">/, '').replace(/<\/span>$/, '')
            : italicize(arg);
          out += `<span class="macc ${name}">${inner}</span>`;
          continue;
        }
        if (name === 'text' || name === 'mathrm' || name === 'operatorname') {
          out += `<span class="mu">${esc(readArg())}</span>`;
          continue;
        }
        if (name === 'frac') {
          const a = readArg(), b = readArg();
          out += `<span class="mfrac"><span class="mnum">${math(a).replace(/^<span class="m">/, '').replace(/<\/span>$/, '')}</span>` +
                 `<span class="mden">${math(b).replace(/^<span class="m">/, '').replace(/<\/span>$/, '')}</span></span>`;
          continue;
        }
        if (name === 'mathcal' || name === 'mathbb' || name === 'p' || name === 'operatorname') {
          while (s[i] === ' ') i += 1;
          out += `<span class="mu">${esc(readArg())}</span>`;
          continue;
        }
        if (name === 'dfrac' || name === 'tfrac') {
          const a = readArg(), b = readArg();
          out += `<span class="mfrac"><span class="mnum">${math(a).replace(/^<span class="m">/, '').replace(/<\/span>$/, '')}</span>`
               + `<span class="mden">${math(b).replace(/^<span class="m">/, '').replace(/<\/span>$/, '')}</span></span>`;
          continue;
        }
        if (name === 'quad' || name === 'qquad') { out += '<span class="mquad"></span>'; continue; }
        if (name === 'arg') { out += '<span class="mu">arg</span>'; continue; }
        if (name === 'sin' || name === 'cos' || name === 'log' || name === 'exp' || name === 'max' || name === 'min') {
          out += `<span class="mu">${name}</span>`; continue;
        }
        if (name === 'not') { out += '<span class="mnot">/</span>'; while (s[i] === ' ') i += 1; continue; }
        if (name === 'sqrt') {
          out += `<span class="msqrt">√<span class="mrad">${math(readArg())}</span></span>`;
          continue;
        }
        if (name === 'left' || name === 'right' || name === 'big' || name === 'Big' || name === '!') continue;
        if (SYM[name]) { out += `<span class="mo">${SYM[name]}</span>`; continue; }
        out += `<span class="mu">${esc(name)}</span>`;
        continue;
      }
      const next = s[i + 1] || '';
      i += 2;
      if (next === ',' || next === ';' || next === ' ' || next === '!') { out += '<span class="msp"></span>'; continue; }
      out += esc(next);
      continue;
    }
    if (c === '_' || c === '^') {
      i += 1;
      const arg = readArg();
      out += c === '_' ? `<sub>${math(arg)}</sub>` : `<sup>${math(arg)}</sup>`;
      continue;
    }
    if (/[A-Za-z]/.test(c)) {
      let j = i;
      while (j < s.length && /[A-Za-z]/.test(s[j])) j += 1;
      out += `<i>${s.slice(i, j)}</i>`;
      i = j;
      continue;
    }
    if (/[0-9]/.test(c)) {
      let j = i;
      while (j < s.length && /[0-9.]/.test(s[j])) j += 1;
      out += `<span class="mn">${s.slice(i, j)}</span>`;
      i = j;
      continue;
    }
    if (c === ' ') { out += '<span class="msp"></span>'; i += 1; continue; }
    if (c === "'") { out += '<span class="mprime">′</span>'; i += 1; continue; }
    if (c === '*') { out += '<span class="mo">∗</span>'; i += 1; continue; }
    if (c === '{' || c === '}') { out += esc(c); i += 1; continue; }
    if (/[=+\-<>]/.test(c)) { out += `<span class="mrel">${esc(c)}</span>`; i += 1; continue; }
    out += esc(c);
    i += 1;
    if (i === before) i += 1;   // 안전장치: 절대 제자리에서 돌지 않는다
  }
  const tag = display ? 'div class="eq"' : 'span class="m"';
  return `<${tag}>${out}</${display ? 'div' : 'span'}>`;
}

/** 인라인 마크다운: $수식$, **굵게**, `코드`, [텍스트](url) */
export function inline(text) {
  const src = String(text == null ? '' : text);
  let out = '';
  let i = 0;
  while (i < src.length) {
    if (src[i] === '$') {
      const j = src.indexOf('$', i + 1);
      if (j > i) { out += math(src.slice(i + 1, j)); i = j + 1; continue; }
    }
    if (src.startsWith('**', i)) {
      const j = src.indexOf('**', i + 2);
      if (j > i) { out += `<b>${inline(src.slice(i + 2, j))}</b>`; i = j + 2; continue; }
    }
    if (src[i] === '`') {
      const j = src.indexOf('`', i + 1);
      if (j > i) { out += `<code>${esc(src.slice(i + 1, j))}</code>`; i = j + 1; continue; }
    }
    if (src[i] === '[') {
      const m = /^\[([^\]]+)\]\(([^)]+)\)/.exec(src.slice(i));
      if (m) { out += `<a href="${esc(m[2])}">${inline(m[1])}</a>`; i += m[0].length; continue; }
    }
    const rest = src.slice(i);
    const n = /^[^$*`\[]+/.exec(rest);
    if (n) { out += esc(n[0]); i += n[0].length; continue; }
    out += esc(src[i]); i += 1;
  }
  return out;
}

// ── 블록 → HTML ──────────────────────────────────────────────────────────────
const BOX_LABEL = {
  analogy: '비유', key: '핵심', warn: '주의', note: '메모',
  ex: '연습', ans: '정답', why: '왜', try: '해보기', med: '임상',
};

let figCounter = {}; // 장별 그림 번호

export function resetFigCounters() { figCounter = {}; }

export function block(b, ctx) {
  switch (b.t) {
    case 'h1': return ''; // 장 표지는 별도 처리
    case 'h2': return `<h2 id="${esc(b.id || '')}">${inline(b.text)}</h2>`;
    case 'h3': return `<h3>${inline(b.text)}</h3>`;
    case 'h4': return `<h4>${inline(b.text)}</h4>`;
    case 'p': return `<p${b.cls ? ` class="${b.cls}"` : ''}>${inline(b.text)}</p>`;
    case 'lead': return `<p class="lead">${inline(b.text)}</p>`;
    case 'ul': return `<ul>${b.items.map(x => `<li>${inline(x)}</li>`).join('')}</ul>`;
    case 'ol': return `<ol${b.start ? ` start="${b.start}"` : ''}>${b.items.map(x => `<li>${inline(x)}</li>`).join('')}</ol>`;
    case 'quote': return `<blockquote>${inline(b.text)}${b.by ? `<cite>${inline(b.by)}</cite>` : ''}</blockquote>`;
    case 'eq': return math(b.tex, true) + (b.note ? `<div class="eqnote">${inline(b.note)}</div>` : '');
    case 'table': {
      const head = b.head ? `<thead><tr>${b.head.map(h => `<th>${inline(h)}</th>`).join('')}</tr></thead>` : '';
      const body = b.rows.map((r, ri) => `<tr>${r.map((c, ci) => {
        const al = b.align && b.align[ci] ? ` class="ta-${b.align[ci]}"` : '';
        return `<td${al}>${inline(c)}</td>`;
      }).join('')}</tr>`).join('');
      const cap = b.caption ? `<div class="tabcap"><span class="lab">표</span> ${inline(b.caption)}</div>` : '';
      return `<div class="tblwrap${b.wide ? ' wide' : ''}">${cap}<table>${head}<tbody>${body}</tbody></table></div>`;
    }
    case 'code': {
      const cap = b.caption ? `<div class="codecap"><span class="lab">코드</span> ${inline(b.caption)}${b.title ? ` · ${inline(b.title)}` : ''}</div>` : '';
      return `<div class="codewrap">${cap}<pre><code>${esc(b.code)}</code></pre></div>`;
    }
    case 'fig': {
      const ch = ctx.ch;
      const n = (figCounter[ch] = (figCounter[ch] || 0) + 1);
      const cap = b.caption ? `<div class="figcap"><span class="lab">그림 ${ch}-${n}</span> ${inline(b.caption)}</div>` : '';
      return `<figure class="fig${b.tall ? ' tall' : ''}${b.small ? ' small' : ''}">${b.svg}${cap}</div></figure>`.replace('</div></figure>', '</figure>');
    }
    case 'box': {
      const kind = b.kind || 'note';
      const title = b.title ? `<div class="boxt">${inline(b.title)}</div>` : '';
      const body = (b.body || []).map(x => block(x, ctx)).join('');
      return `<div class="box ${kind}"><div class="boxlbl">${BOX_LABEL[kind] || kind}</div>${title}<div class="boxbody">${body}</div></div>`;
    }
    case 'kv': {
      const rows = b.rows.map(r => `<tr><th>${inline(r[0])}</th><td>${inline(r[1])}</td><td>${inline(r[2] || '')}</td></tr>`).join('');
      return `<div class="tblwrap kv"><table><tbody>${rows}</tbody></table></div>`;
    }
    case 'hr': return '<hr class="rule">';
    case 'pagebreak': return '<div class="pb"></div>';
    case 'space': return `<div style="height:${b.mm || 4}mm"></div>`;
    default: throw new Error('unknown block ' + b.t);
  }
}

// ── 페이지네이터 (브라우저에서 실행) ─────────────────────────────────────────
export const PAGINATOR = String.raw`
(function () {
  if (document.documentElement.dataset.paginated) return;
  var spec = window.__SPEC__;
  var PX_PER_MM = 96 / 25.4;
  var PAGE_W = 210, PAGE_H = 297;
  var ML = 22, MR = 20, MT = 20, MB = 18;   // mm
  var HEAD_H = 9, FOOT_H = 10;
  var CONTENT_H = PAGE_H - MT - MB - HEAD_H - FOOT_H;
  var CONTENT_W = PAGE_W - ML - MR;

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  // 측정용 스테이지
  var root = el('div', 'book');
  document.body.appendChild(root);
  var stage = root;
  stage.style.width = 'auto';

  var pages = [];         // {num, chapter, head, flow:Element}
  var toc = [];           // {level, title, page, id}
  var chapterStarts = []; // {idx, title, page}
  var curChapter = 0;

  function pageMetrics(n) {
    var p = el('div', 'page');
    p.style.width = PAGE_W + 'mm';
    p.style.height = PAGE_H + 'mm';
    var head = el('div', 'runhead');
    var flow = el('div', 'flow');
    flow.style.width = CONTENT_W + 'mm';
    flow.style.height = CONTENT_H + 'mm';
    p.appendChild(head); p.appendChild(flow);
    stage.appendChild(p);
    return { page: p, head: head, flow: flow };
  }

  function newPage(chapterTitle) {
    var m = pageMetrics();
    m.flow.style.height = CONTENT_H + 'mm';
    var pn = pages.length + 1;
    m.page.dataset.page = pn;
    pages.push({ num: pn, chapter: chapterTitle, ...m, used: 0 });
    return pages[pages.length - 1];
  }

  function fits(cur, node) {
    cur.flow.appendChild(node);
    var ok = cur.flow.scrollHeight <= cur.flow.clientHeight + 0.5;
    if (!ok) cur.flow.removeChild(node);
    return ok;
  }

  function remaining(cur) {
    var last = cur.flow.lastElementChild;
    if (!last) return CONTENT_H;
    var fr = cur.flow.getBoundingClientRect();
    var lr = last.getBoundingClientRect();
    return (fr.bottom - lr.bottom) / PX_PER_MM;
  }

  // ── 문단 쪼개기: 넘치는 문단을 단어 경계에서 두 쪽으로 나눈다 ──────────────
  function textNodes(el) {
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), out = [], n;
    while ((n = w.nextNode())) out.push(n);
    return out;
  }

  function locate(nodes, idx) {
    var acc = 0;
    for (var i = 0; i < nodes.length; i++) {
      var len = nodes[i].length;
      if (acc + len >= idx) return [nodes[i], idx - acc];
      acc += len;
    }
    var last = nodes[nodes.length - 1];
    return [last, last.length];
  }

  function slicePara(p, upto) {
    var nodes = textNodes(p);
    if (!nodes.length) return null;
    var total = nodes.reduce(function (a, n) { return a + n.length; }, 0);
    if (upto <= 0 || upto >= total) return null;
    var r1 = document.createRange();
    r1.setStart(nodes[0], 0);
    var pos = locate(nodes, upto);
    r1.setEnd(pos[0], pos[1]);
    var r2 = document.createRange();
    r2.setStart(pos[0], pos[1]);
    r2.setEndAfter(nodes[nodes.length - 1]);
    var head = p.cloneNode(false), tail = p.cloneNode(false);
    head.appendChild(r1.cloneContents());
    tail.appendChild(r2.cloneContents());
    return [head, tail];
  }

  function splitAndPlace(cur, node) {
    var p = node.querySelector('p');
    if (!p) return null;
    var nodes = textNodes(p);
    var total = nodes.reduce(function (a, n) { return a + n.length; }, 0);
    var lo = 0, hi = total, best = -1;
    var probe = node.cloneNode(true);
    while (lo <= hi) {
      var mid = Math.floor((lo + hi) / 2);
      // 단어 경계로 스냅
      var part = slicePara(p, mid);
      if (!part) { hi = mid - 1; continue; }
      var test = probe.cloneNode(true);
      test.querySelector('p').replaceWith(part[0]);
      cur.flow.appendChild(test);
      var ok = cur.flow.scrollHeight <= cur.flow.clientHeight + 0.5;
      cur.flow.removeChild(test);
      if (ok) { best = mid; lo = mid + 1; } else { hi = mid - 1; }
    }
    if (best <= 20) return null;
    var sp = slicePara(p, best);
    if (!sp) return null;
    // 마지막 단어가 잘리지 않게 조정
    var headHTML = sp[0].innerHTML, tailHTML = sp[1].innerHTML;
    var lastSpace = headHTML.lastIndexOf(' ');
    if (lastSpace > headHTML.length - 30 && lastSpace > 0) {
      tailHTML = headHTML.slice(lastSpace + 1) + ' ' + tailHTML;
      headHTML = headHTML.slice(0, lastSpace);
    }
    var first = node.cloneNode(true);
    first.querySelector('p').innerHTML = headHTML;
    cur.flow.appendChild(first);
    var rest = node.cloneNode(true);
    rest.querySelector('p').innerHTML = tailHTML;
    rest.dataset.cont = '1';
    return rest;
  }

  // 블록을 배치한다. 반환: {cur: 최종 페이지, rest: 다음 페이지로 넘길 나머지}
  // 그림은 남는 높이에 맞춰 최대 30% 까지 줄여 배치한다
  function shrinkFig(cur, node) {
    var sv = node.querySelector('svg');
    if (!sv) return false;
    var avail = remaining(cur) - 14;   // 캡션 자리
    if (avail < 45) return false;
    var vb = sv.getAttribute('viewBox').split(' ').map(Number);
    var ratio = vb[3] / vb[2];
    var full = CONTENT_W * ratio;
    if (full <= avail) return false;
    var naturalH = CONTENT_W * ratio;
    if (avail < naturalH * 0.72) return false;      // 너무 줄이면 글자가 안 읽힌다 → 다음 쪽으로
    var wmm = avail * (vb[2] / vb[3]);
    sv.style.width = wmm + 'mm';
    sv.style.height = avail + 'mm';
    sv.style.maxWidth = '100%';
    node.dataset.shrunk = String(Math.round((avail / naturalH) * 100));
    return true;
  }

  function place(cur, node, chTitle) {
    if (node.dataset.keep === '1') {
      // 제목은 뒤 내용과 같은 쪽에 있어야 한다: 아래 최소 32mm 를 남긴다
      if (fits(cur, node) && remaining(cur) >= 32) return { cur: cur, rest: null };
      cur.flow.lastElementChild && node.parentNode;
      var ph = cur.head.innerHTML;
      var np2 = newPage(chTitle);
      np2.head.innerHTML = ph;
      np2.flow.appendChild(node);
      return { cur: np2, rest: null };
    }
    if (fits(cur, node)) return { cur: cur, rest: null };
    if (node.dataset.fig === '1' && shrinkFig(cur, node) && fits(cur, node)) {
      return { cur: cur, rest: null };
    }
    if (node.dataset.split === '1' && !node.dataset.cont) {
      var rest = splitAndPlace(cur, node);
      if (rest) return { cur: cur, rest: rest };
    }
    var prevHead = cur.head.innerHTML;
    var np = newPage(chTitle);
    np.head.innerHTML = prevHead;
    if (!fits(np, node)) {
      np.flow.appendChild(node);
      np.overflow = Math.round((np.flow.scrollHeight - np.flow.clientHeight) / PX_PER_MM);
    }
    return { cur: np, rest: null };
  }

  // TOC 페이지 수 추정값을 이용한 2패스: 페이지 번호가 TOC 삽입 후에도 안정될 때까지 반복
  function build(tocPageCount) {
    // reset
    stage.innerHTML = '';
    pages = []; toc = []; chapterStarts = [];
    // 표지
    if (spec.cover) {
      var cov = el('div', 'page coverpage');
      cov.style.width = PAGE_W + 'mm'; cov.style.height = PAGE_H + 'mm';
      cov.innerHTML = spec.cover.replace('@ART@', spec.coverArt);
      stage.appendChild(cov);
      pages.push({ num: 1, chapter: null, cover: true, page: cov, head: null, flow: null });
    }
    var lists = [];
    // TOC (자리표시)
    var tocPagesActual = tocPageCount;
    for (var t = 0; t < tocPageCount; t++) {
      var tp = el('div', 'page tocp');
      tp.style.width = PAGE_W + 'mm'; tp.style.height = PAGE_H + 'mm';
      tp.setAttribute('data-toc', '1');
      tp.innerHTML = '<div class="runhead"><span class="rh-l">' + spec.book + '</span><span class="rh-r">차례</span></div>' +
        '<div class="tocbox"><div class="toccontent"></div></div>';
      stage.appendChild(tp);
      pages.push({ num: pages.length + 1, chapter: null, toc: true, page: tp });
    }

    // 본문
    var cur = null;
    spec.chapters.forEach(function (ch, ci) {
      ch.blocks.forEach(function (b) {
        if (b.t === 'h1') {
          cur = newPage(ch.title);
          chapterStarts.push({ idx: ci, title: b.text, page: cur.num, id: b.id || ('ch' + ci) });
          toc.push({ level: 0, title: b.text, page: cur.num, id: b.id || ('ch' + ci), cn: ch.no || b.no });
          var op = el('div', 'chapterhead');
          op.innerHTML = '<div class="chno">' + b.no + '</div><h1>' + b.html + '</h1>' +
            (b.sub ? '<div class="chsub">' + b.sub + '</div>' : '');
          cur.flow.appendChild(op);
          cur.head.innerHTML = '<span class="rh-l">' + spec.book + '</span><span class="rh-r">' + b.short + '</span>';
          cur.first = true;
          return;
        }
        if (b.t === 'h2' && b.toc !== false) {
          toc.push({ level: 1, title: b.txt, page: cur.num, id: b.id || '' });
        }
        if (b.t === 'pb') {
          var keep = cur; cur = newPage(ch.title); cur.head.innerHTML = keep.head.innerHTML; return;
        }
        var node = el('div', 'blk');
        node.innerHTML = b.html;
        if (b.t === 'p') node.dataset.split = '1';
        if (b.t === 'fig') node.dataset.fig = '1';
        if (b.t === 'h2' || b.t === 'h3' || b.t === 'h4') node.dataset.keep = '1';
        var guard = 0;
        while (node && guard++ < 40) {
          var res = place(cur, node, ch.title);
          cur = res.cur;
          node = res.rest;
        }
      });
    });

    // 페이지 번호 + 꼬리말
    pages.forEach(function (p) {
      if (p.cover) return;
      var f = el('div', 'pfoot', String(p.num));
      f.style.width = PAGE_W + 'mm';
      p.page.appendChild(f);
    });

    return { pages: pages, toc: toc, chapterStarts: chapterStarts, tocPages: tocPagesActual };
  }

  var result = build(2);
  // 차례가 넘치면 페이지를 늘려 다시 조판한다(최대 6쪽)
  for (var k = 0; k < 6; k++) {
    fillToc(result);
    if (tocLeftover === 0) break;
    result = build(result.tocPages + 1);
  }

  function fillToc(result) {
  var tocConts = Array.prototype.slice.call(document.querySelectorAll('.toccontent'));
  var idx = 0;
  tocConts.forEach(function (c) {
    var buf = '';
    c.innerHTML = '';
    while (idx < result.toc.length) {
      var e = result.toc[idx];
      var html = '<div class="tocrow lvl' + e.level + '"><span class="tt">' +
        (e.level === 0 ? '<span class="tcn">' + e.cn + '</span>' : '') + e.title +
        '</span><span class="tdots"></span><span class="tp">' + e.page + '</span></div>';
      c.insertAdjacentHTML('beforeend', html);
      if (c.scrollHeight > c.clientHeight + 1) {
        if (c.lastElementChild) c.lastElementChild.remove();
        break;
      }
      idx += 1;
    }
  });
  tocLeftover = result.toc.length - idx;
  }
  var tocLeftover = 0;
  result = build(2);
  for (var k2 = 0; k2 < 6; k2++) {
    fillToc(result);
    if (tocLeftover === 0) break;
    result = build(result.tocPages + 1);
  }

  // 결과 보고
  var report = {
    pages: result.pages.length,
    chapterStarts: result.chapterStarts,
    toc: result.toc,
    overflows: result.pages.filter(function (p) { return p.overflow; }).map(function (p) { return { page: p.num, mm: p.overflow }; }),
    tocLeftover: tocLeftover,
    pageHeights: result.pages.map(function (p) { return p.flow && p.flow.scrollHeight ? Math.round(p.flow.scrollHeight / PX_PER_MM) : 0; })
  };
  var rep = document.createElement('script');
  rep.type = 'application/json';
  rep.id = 'report';
  rep.textContent = JSON.stringify(report);
  document.head.appendChild(rep);
  document.documentElement.dataset.paginated = '1';
})();
`;

// ── CSS ──────────────────────────────────────────────────────────────────────
export const CSS = String.raw`
:root{
  --bg:${THEME.bg}; --surface:${THEME.surface}; --fg:${THEME.fg}; --muted:${THEME.muted};
  --accent:${THEME.accent}; --accent-soft:${THEME.accentSoft}; --accent-deep:${THEME.accentDeep};
  --border:${THEME.border};
  --serif:'Batang','BatangChe','Palatino Linotype','Book Antiqua',Georgia,serif;
  --sans:'Malgun Gothic','Segoe UI',sans-serif;
  --mono:'Consolas','D2Coding','Courier New',monospace;
  --body:10.4pt; --lh:1.82;
}
*{box-sizing:border-box}
:focus-visible{outline:2pt solid var(--accent-soft);outline-offset:2pt}
html,body{margin:0;padding:0;background:var(--bg);color:var(--fg)}
body{font-family:var(--serif);font-size:var(--body);line-height:var(--lh);word-break:keep-all;
  -webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
.wordmark{position:fixed;right:10mm;bottom:6mm;font-family:var(--sans);font-size:8pt;color:var(--muted);z-index:9}
.book{position:relative}
.page{position:relative;background:var(--surface);margin:6mm auto;overflow:hidden;
  border:.5pt solid #E2DAD5}
.runhead{position:absolute;top:0;left:0;width:100%;height:6mm;font-family:var(--sans);
  font-size:7.4pt;letter-spacing:.02em;color:var(--muted);
  display:flex;justify-content:space-between;align-items:center;
  padding:11mm 20mm 0 22mm;border-bottom:.4pt solid var(--border);margin:0;
  height:auto;padding-bottom:1.6mm}
.runhead .rh-r{color:var(--accent)}
.flow{position:absolute;left:22mm;top:20mm;width:166mm;height:238mm;overflow:hidden}
.pfoot{position:absolute;bottom:8mm;left:0;width:100%;text-align:center;
  font-family:var(--sans);font-size:8pt;color:var(--muted);letter-spacing:.08em}

/* 본문 */
.blk>p:first-child,.blk>h2:first-child,.blk>h3:first-child{margin-top:0}
p{margin:0 0 3.1mm;text-align:justify;word-break:keep-all;overflow-wrap:normal}
p.lead{font-size:11.4pt;line-height:1.78;color:var(--accent-deep);text-align:left;
  border-left:2pt solid var(--accent-soft);padding-left:4mm;margin-bottom:4.4mm}
h2{font-family:var(--sans);font-size:12.6pt;font-weight:700;color:var(--accent-deep);
  margin:6.4mm 0 2.6mm;padding-bottom:1.4mm;border-bottom:.5pt solid var(--border);
  break-after:avoid;letter-spacing:-.01em}
h3{font-family:var(--sans);font-size:10.6pt;font-weight:700;color:var(--fg);margin:4.4mm 0 1.8mm;break-after:avoid}
h4{font-family:var(--sans);font-size:9.8pt;font-weight:700;color:var(--muted);margin:3.4mm 0 1.4mm;break-after:avoid}
ul,ol{margin:0 0 3.2mm;padding-left:5.4mm}
li{margin-bottom:1.3mm;text-align:justify;word-break:keep-all}
li::marker{color:var(--accent-soft)}
b{font-weight:700}
code{font-family:var(--mono);font-size:9pt;background:#F2EEEB;padding:.3mm 1mm;border-radius:1.2mm;
  border:.3pt solid #E4DEDA;color:#4A2230}
a{color:var(--accent);text-decoration:none;border-bottom:.4pt solid var(--accent-soft)}
blockquote{margin:0 0 3.4mm;padding:2.6mm 4mm;border-left:2pt solid var(--accent-soft);
  background:#FAF7F5;font-size:10pt;color:#3A3034}
blockquote cite{display:block;margin-top:1.4mm;font-family:var(--sans);font-size:8pt;color:var(--muted);font-style:normal}
hr.rule{border:0;border-top:.4pt solid var(--border);margin:4.4mm 0}

/* 수식 */
.m,.eq{font-family:'Palatino Linotype','Book Antiqua',Georgia,'Batang',serif}
.m i,.eq i{font-style:italic;padding-right:.35pt}
.m .mu,.eq .mu{font-style:normal}
.m .mn,.eq .mn{font-style:normal;font-variant-numeric:lining-nums}
.m .mo,.eq .mo{font-style:normal;padding:0 .25em}
.m .mquad,.eq .mquad{display:inline-block;width:1.2em}
.m .mnot{font-style:normal;padding-right:.1em}
.m .mrel,.eq .mrel{font-style:normal;padding:0 .28em}
.m .msp{display:inline-block;width:.3em}
.m .mprime{font-style:normal;font-size:.72em;vertical-align:.35em;padding-left:.3pt}
.eq{margin:2.2mm 0 3.6mm;text-align:center;font-size:12.5pt;line-height:1.6;
  padding:3.4mm 4mm;background:#FBF8F6;border-top:.5pt solid #E6DDD9;border-bottom:.5pt solid #E6DDD9}
.eqnote{font-family:var(--sans);font-size:8.2pt;color:var(--muted);text-align:center;margin-top:-1.2mm}
sub,sup{font-size:.68em;line-height:0}
.mfrac{display:inline-flex;flex-direction:column;vertical-align:middle;text-align:center;margin:0 1.2pt;
  font-size:.92em;line-height:1.16}
.mnum{border-bottom:.5pt solid currentColor;padding:0 1.6pt}
.msqrt{display:inline-flex;align-items:flex-start}
.msqrt>.mrad{border-top:.6pt solid currentColor;padding:.3pt .2em 0;margin-left:.05em}
.macc{position:relative;display:inline-block;line-height:1}
.macc::after{position:absolute;left:50%;transform:translateX(-50%);font-style:normal;
  line-height:0;pointer-events:none}
.macc.hat::after{content:'^';font-size:.72em;top:-.02em;left:50%}
.macc.bar::after{content:'';left:.02em;right:.02em;top:.02em;transform:none;
  height:.055em;background:currentColor;border-radius:.03em}
.macc.tilde::after{content:'~';font-size:.68em;top:-.04em}
.macc.dot::after{content:'·';font-size:.9em;top:-.16em}

/* 박스 */
.box{position:relative;margin:2.6mm 0 4mm;padding:3.2mm 4mm 3.2mm 4.4mm;
  background:#FBF9F8;border-left:2.2pt solid var(--accent-soft)}
.boxlbl{font-family:var(--sans);font-size:7.4pt;font-weight:700;letter-spacing:.14em;
  color:var(--accent);text-transform:uppercase;margin-bottom:.9mm}
.boxt{font-family:var(--sans);font-size:9.8pt;font-weight:700;margin-bottom:1.2mm;color:var(--fg)}
.boxbody>p:last-child,.boxbody>ul:last-child,.boxbody>ol:last-child{margin-bottom:0}
.box p{font-size:9.9pt}
.box.key{background:#F7F5F2;border-left-color:var(--accent)}
.box.key .boxlbl{color:var(--accent)}
.box.analogy{background:#F8F5F1;border-left-color:#8C6A3F}
.box.analogy .boxlbl{color:#8C6A3F}
.box.warn{background:#FBF5F2;border-left:2.2pt dashed #A9552E}
.box.warn .boxlbl{color:#A9552E}
.box.ex{background:#F5F4F7;border-left-color:#5A4E6B;border-left-style:double;border-left-width:3pt}
.box.ex .boxlbl{color:#5A4E6B}
.box.ans{background:#F3F5F3;border-left-color:#41603F}
.box.ans .boxlbl{color:#41603F}
.box.med{background:#F4F6F7;border-left-color:#3D5A6C}
.box.med .boxlbl{color:#3D5A6C}
.box.try{background:#F6F5F1;border-left-color:#6B6A4E}
.box.try .boxlbl{color:#6B6A4E}

/* 표 */
.tblwrap{margin:2.4mm 0 4mm}
.tabcap{font-family:var(--sans);font-size:8pt;color:var(--muted);margin-bottom:1.2mm}
.lab{font-weight:700;color:var(--accent);letter-spacing:.03em}
table{width:100%;border-collapse:collapse;font-size:9.2pt;line-height:1.5}
th,td{padding:1.4mm 2mm;border-bottom:.4pt solid #E7E1DD;vertical-align:top;text-align:left;word-break:keep-all}
thead th{background:#F4F0ED;font-family:var(--sans);font-size:8.4pt;font-weight:700;
  border-bottom:.6pt solid var(--border);color:var(--accent-deep)}
tbody tr:nth-child(even){background:#FCFBFA}
td.ta-r,th.ta-r{text-align:right}
td.ta-c,th.ta-c{text-align:center}
.kv th{width:24%;font-family:var(--sans);font-size:8.6pt;color:var(--accent);background:transparent;border:none;
  padding-left:0;vertical-align:top;font-weight:700}
.kv td{border-bottom:.4pt dotted #DDD5D0;font-size:9.4pt}
.kv tr:nth-child(even){background:transparent}

/* 코드 */
.codewrap{margin:2.4mm 0 3.8mm;background:#FCFAF9;border:.4pt solid #E2DBD6;border-left:2pt solid #4A3A3F}
.codecap{font-family:var(--sans);font-size:8pt;color:var(--muted);padding:1.4mm 3mm 0}
pre{margin:0;padding:2.4mm 3mm 2.8mm;overflow:hidden}
pre code{display:block;font-family:var(--mono);font-size:8.2pt;line-height:1.62;background:none;border:none;
  padding:0;color:#241C20;white-space:pre-wrap;word-break:break-word}

/* 그림 */
figure.fig{margin:2.6mm 0 4.2mm;text-align:center}
figure.fig svg{max-width:100%;height:auto;display:block;margin:0 auto}
.figcap{font-family:var(--sans);font-size:8pt;color:var(--muted);margin-top:1.6mm;
  text-align:left;line-height:1.55}
.figcap .lab{color:var(--accent)}
.fig.tall svg{max-height:200mm}
.fig.small svg{max-width:78%}

/* 장 표지 */
.chapterhead{margin:0 0 6mm;padding:0 0 4mm;border-bottom:1.6pt solid var(--accent)}
.chapterhead .chno{font-family:var(--sans);font-size:8pt;font-weight:700;letter-spacing:.34em;
  color:var(--accent-soft);margin-bottom:3mm}
.chapterhead h1{font-family:var(--sans);font-size:21pt;line-height:1.28;font-weight:700;
  color:var(--accent-deep);margin:0 0 2.4mm;letter-spacing:-.02em}
.chapterhead .chsub{font-family:var(--serif);font-size:9.6pt;color:var(--muted);letter-spacing:.02em}

/* 표지 */
.coverpage{background:var(--accent-deep);color:#F7F1EE;border:none}
.cover{position:absolute;inset:0;padding:0;display:flex;flex-direction:column}
.cover .art{position:absolute;inset:0;overflow:hidden}
.cover .art svg{width:100%;height:100%;display:block}
.cover .inner{position:relative;z-index:2;padding:22mm 20mm;display:flex;flex-direction:column;height:100%}
.cover .kicker{font-family:var(--sans);font-size:9.2pt;letter-spacing:.4em;color:#D9A8A6;text-transform:uppercase}
.cover h1{font-family:var(--sans);font-size:37pt;line-height:1.16;margin:6mm 0 0;color:#FBF6F3;letter-spacing:-.03em}
.cover .en{font-family:'Palatino Linotype',Georgia,serif;font-style:italic;font-size:15pt;color:#E3BDBA;margin-top:3mm}
.cover .sub{font-family:var(--sans);font-size:10.5pt;line-height:1.8;color:#EADAD7;margin-top:7mm;max-width:120mm}
.cover .meta{margin-top:auto;font-family:var(--sans);font-size:9.2pt;color:#C79C99;line-height:1.9;
  border-top:.6pt solid rgba(233,196,192,.35);padding-top:4mm}
.cover .goals{margin-top:8mm;display:flex;gap:4mm}
.cover .goal{flex:1;border-top:1.4pt solid #B0716F;padding-top:2.6mm;font-family:var(--sans);font-size:9.2pt;color:#E7D2CF;line-height:1.6}
.cover .goal b{display:block;color:#FBF6F3;font-size:10pt;margin-bottom:1mm}

/* 차례 */
.tocbox{position:absolute;left:22mm;top:23mm;width:166mm;height:230mm;overflow:hidden}
.toccontent{padding-top:0}
.tocrow{display:flex;align-items:baseline;font-size:9.6pt;margin-bottom:1.9mm}
.tocrow.lvl0{margin-top:3.6mm;font-family:var(--sans);font-size:11pt;font-weight:700;color:var(--accent-deep)}
.tocrow.lvl1{padding-left:8mm;color:#3C3236;font-size:9.8pt}
.tocrow .tcn{display:inline-block;width:8mm;color:var(--accent-soft);font-size:8.4pt}
.tocrow .tt{flex:0 1 auto;min-width:0;overflow:hidden;white-space:nowrap}
.tocrow .tdots{flex:1 1 auto;border-bottom:.5pt dotted #CFC5C0;margin:0 2mm;transform:translateY(-.8mm)}
.tocrow .tp{font-family:var(--sans);font-size:8.6pt;color:var(--muted)}

/* 화면용 */
@media screen{
  body{padding:0;background:var(--bg)}
  .page{transition:none}
}
@page{size:210mm 297mm;margin:0}
@media (prefers-reduced-motion: reduce){
  *{animation:none !important;transition:none !important}
}
@media print{
  html,body{background:#FBFAF8}
  body{font-size:10.4pt}
  .page{margin:0 !important;width:210mm !important;height:296.6mm !important;
    break-inside:avoid;page-break-inside:avoid;break-after:page;page-break-after:always;overflow:hidden}
  .page:last-child{break-after:auto;page-break-after:auto}
  .wordmark{display:none}
  a{color:var(--accent);border-bottom:none}
}
`;
