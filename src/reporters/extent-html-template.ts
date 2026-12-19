import fs from 'fs';
import path from 'path';
import { ResultSummary, TestData, escapeHtml, serializeForScript } from './extent-model';

export interface ExtentHtmlData {
  reportTitle: string;
  projectName: string;
  author: string;
  generatedAt: string;
  startTime: Date;
  endTime: Date;
  totalDuration: number;
  slowStepMs: number;
  tests: TestData[];
  summary: ResultSummary;
  globalErrors: string[];
  meta: Record<string, string>;
}

const assetsDir = path.join(__dirname, 'assets');
const readAsset = (name: string): string => fs.readFileSync(path.join(assetsDir, name), 'utf-8');

// Self-contained page: no CDN, so the report opens offline on isolated networks.
export function renderExtentHtml(data: ExtentHtmlData): string {
  return `<!DOCTYPE html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(data.reportTitle)}</title>
<style>${readAsset('extent-report.css')}</style>
</head>
<body>
<header class="hdr">
  <h1 id="title"></h1>
  <span class="chip" id="chipProject"></span>
  <span class="chip" id="chipEnv"></span>
  <span class="chip" id="chipTime"></span>
  <span class="chip" id="chipDur"></span>
  <span class="chip" id="chipAuthor"></span>
  <span class="spacer"></span>
  <button class="btn" id="btnTheme" type="button" aria-label="Toggle dark mode">Dark mode</button>
  <button class="btn" id="btnCsv" type="button">Export CSV</button>
  <button class="btn" id="btnPrint" type="button">Print</button>
</header>
<main>
  <div id="verdict"></div>
  <div id="errors"></div>
  <section class="cards" id="cards" aria-label="Run summary"></section>
  <nav class="tabs" role="tablist">
    <button class="tab on" role="tab" data-pane="paneTests" type="button">Tests</button>
    <button class="tab" role="tab" data-pane="paneDash" type="button">Dashboard</button>
    <button class="tab" role="tab" data-pane="paneEnv" type="button">Environment</button>
  </nav>
  <section class="pane on" id="paneTests">
    <div class="split">
      <aside class="list-card">
        <div class="toolbar">
          <input id="search" type="search" placeholder="Search name, feature, tag ( / )" aria-label="Search tests" />
          <div class="seg" id="statusSeg"></div>
          <select id="sort" aria-label="Sort tests">
            <option value="status">Sort: failed first</option>
            <option value="order">Sort: execution order</option>
            <option value="slow">Sort: slowest first</option>
            <option value="name">Sort: name</option>
          </select>
          <div class="seg" id="tagSeg"></div>
        </div>
        <div class="list" id="list"></div>
      </aside>
      <article class="detail" id="detail" aria-live="polite"></article>
    </div>
  </section>
  <section class="pane" id="paneDash"></section>
  <section class="pane" id="paneEnv"></section>
</main>
<div class="lb" id="lb" role="dialog" aria-modal="true" aria-label="Screenshot preview">
  <div class="lb-bar">
    <strong id="lbTitle"></strong>
    <span class="chip" id="lbMeta"></span>
    <button class="btn" id="lbPrev" type="button">Prev</button>
    <button class="btn" id="lbNext" type="button">Next</button>
    <button class="btn" id="lbZoom" type="button">Fit / 100%</button>
    <a class="btn" id="lbDl" download>Download</a>
    <button class="btn" id="lbClose" type="button">Close</button>
  </div>
  <div class="lb-view"><img id="lbImg" alt="" /></div>
</div>
<script id="extent-data" type="application/json">${serializeForScript({
    title: data.reportTitle,
    project: data.projectName,
    author: data.author,
    generatedAt: data.generatedAt,
    startTime: data.startTime,
    endTime: data.endTime,
    totalDuration: data.totalDuration,
    slowStepMs: data.slowStepMs,
    tests: data.tests,
    summary: data.summary,
    globalErrors: data.globalErrors,
    meta: data.meta,
  })}</script>
<script>${readAsset('extent-report.js').replace(/<\/script/gi, '<\\/script')}</script>
</body>
</html>`;
}
