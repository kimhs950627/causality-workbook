import { execFileSync } from 'node:child_process';
import { copyFileSync, statSync, writeFileSync } from 'node:fs';

const OUT = new URL('../build/', import.meta.url).pathname;
const CH = '/mnt/c/Program Files/Google/Chrome/Application/chrome.exe';
const WT = '/mnt/c/Users/pc/AppData/Local/Temp';

// 두 개의 다른 파일을 쓴다:
//  · cw-measure.html — 페이지네이터를 돌려 report 를 얻는 용도(dump-dom)
//  · cw-print.html   — 원본 그대로 인쇄(페이지네이터가 한 번만 실행된다)
copyFileSync(OUT + 'causality-workbook.html', `${WT}/cw-measure.html`);
copyFileSync(OUT + 'causality-workbook.html', `${WT}/cw-print.html`);

const dom = execFileSync(CH, [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--virtual-time-budget=30000',
  '--user-data-dir=C:\\Users\\pc\\AppData\\Local\\Temp\\cw-prof-measure',
  '--dump-dom', 'file:///C:/Users/pc/AppData/Local/Temp/cw-measure.html',
], { maxBuffer: 1 << 30, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });

const m = dom.match(/<script type="application\/json" id="report">([\s\S]*?)<\/script>/);
if (!m) {
  writeFileSync('/tmp/opencode/dom_debug.html', dom);
  console.error('report not found; dumped to /tmp/opencode/dom_debug.html');
  process.exit(1);
}
const report = JSON.parse(m[1]);
writeFileSync(OUT + 'report.json', JSON.stringify(report, null, 1));
console.log(`pages ${report.pages} | overflows ${report.overflows.length}`);
if (report.overflows.length) console.log('overflow:', JSON.stringify(report.overflows));
const low = report.pageHeights.map((h, i) => [i + 1, h]).filter(([, h]) => h < 150);
if (low.length) console.log('짧은 페이지(여백 과다):', JSON.stringify(low));

const winOut = 'C:\\Users\\pc\\AppData\\Local\\Temp\\cw.pdf';
try {
  execFileSync(CH, ['--headless=new', '--disable-gpu', '--no-sandbox',
    '--no-pdf-header-footer', '--virtual-time-budget=25000',
    '--user-data-dir=C:\\Users\\pc\\AppData\\Local\\Temp\\cw-prof-print',
    `--print-to-pdf=${winOut}`, 'file:///C:/Users/pc/AppData/Local/Temp/cw-print.html'],
    { stdio: 'ignore', timeout: 300000 });
} catch (e) { console.error('chrome pdf:', e.message); }
copyFileSync(`${WT}/cw.pdf`, OUT + 'causality-workbook.pdf');
console.log('pdf KB', (statSync(OUT + 'causality-workbook.pdf').size / 1024).toFixed(0));
