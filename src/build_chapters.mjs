import { mkdirSync, writeFileSync, rmSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { CSS, PAGINATOR, block, inline, resetFigCounters } from './engine.mjs';
import { coverArt } from './figs.mjs';
import { chapters, frontMatter, backMatter } from './content.mjs';

const ROOT = new URL('../', import.meta.url).pathname;
const OUT = ROOT + 'build/';
const CHDIR = ROOT + 'build/chapters/';
mkDir(CHDIR);
function mkDir(p) { try { mkdirSync(p, { recursive: true }); } catch {} }

const CH = '/mnt/c/Program Files/Google/Chrome/Application/chrome.exe';
const WT = '/mnt/c/Users/pc/AppData/Local/Temp';

function renderBlock(b, ctx) {
  if (b.t === 'h1') {
    return { t: 'h1', no: b.no, text: b.text, short: b.short,
      sub: b.sub ? inline(b.sub) : '', html: inline(b.text), id: b.id };
  }
  if (b.t === 'h2') return { t: 'h2', txt: b.text, id: b.id || '', html: block(b, ctx) };
  return { t: b.t, html: block(b, ctx) };
}

function pageFor(ch, cover) {
  resetFigCounters();
  return {
    book: '인과추론 워크북',
    cover: cover || null,
    coverArt: cover ? coverArt() : '',
    chapters: [{ title: ch.title, no: ch.no, blocks: ch.blocks.map(b => renderBlock(b, { ch: ch.no })) }],
  };
}

function htmlFor(spec, title) {
  return `<!doctype html>
<html lang="ko"><head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>${title}</title>
<style>${CSS}</style>
</head>
<body>
<script id="spec" type="application/json">${JSON.stringify(spec).replace(/<\//g, '<\\/')}</script>
<script>window.__SPEC__ = JSON.parse(document.getElementById('spec').textContent);</script>
<script>${PAGINATOR}</script>
</body></html>`;
}

function pdf(htmlPath, pdfPath, tag) {
  const name = `cw-${tag}.html`;
  execFileSync('cp', [htmlPath, `${WT}/${name}`]);
  const winPdf = `C:\\Users\\pc\\AppData\\Local\\Temp\\cw-${tag}.pdf`;
  execFileSync(CH, ['--headless=new', '--disable-gpu', '--no-sandbox',
    '--no-pdf-header-footer', '--virtual-time-budget=20000',
    '--user-data-dir=C:\\Users\\pc\\AppData\\Local\\Temp\\cw-prof-ch',
    `--print-to-pdf=${winPdf}`, `file:///C:/Users/pc/AppData/Local/Temp/${name}`],
    { stdio: 'ignore', timeout: 300000 });
  execFileSync('cp', [`${WT}/cw-${tag}.pdf`, pdfPath]);
}

const all = [...frontMatter, ...chapters, ...backMatter];
let made = 0;
for (const ch of all) {
  const slug = String(ch.no).padStart(2, '0');
  const base = ch.no === 0 ? '00-머리말'
    : ch.no === 99 ? '90-부록A-기호'
    : ch.no === 100 ? '91-부록B-연습문제'
    : ch.no === 101 ? '92-부록C-더공부'
    : `${slug}-${(ch.short || ch.title).replace(/[\/\\:*?"<>| ]/g, '')}`;
  const spec = pageFor(ch);
  const h = htmlFor(spec, `${ch.title} — 인과추론 워크북`);
  const hp = `${CHDIR}${base}.html`;
  writeFileSync(hp, h);
  try {
    pdf(hp, `${CHDIR}${base}.pdf`, base.replace(/[^0-9A-Za-z-]/g, ''));
    made++;
  } catch (e) {
    console.log('pdf fail', base, e.message);
  }
  console.log(base);
}
console.log('chapter files', made);
