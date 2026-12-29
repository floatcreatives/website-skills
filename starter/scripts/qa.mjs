#!/usr/bin/env node
// Float QA gate: one command, real browser.
//   npm run build && npm run qa
// Serves ./dist, visits every built page at 390 / 768 / 1440, writes full-page
// screenshots to qa/, checks horizontal overflow, console/page errors and axe-core
// accessibility violations, then prints a summary and exits 1 on failures.
//
// Env:
//   BASE=http://host:port     use an already-running server instead of ./dist
//   QA_VIEWPORTS=390,1440     widths to test (default 390,768,1440)
//   QA_PAGES=/a/,/b/          limit to these paths
//   QA_DIR=qa                 output directory
//   QA_NO_AXE=1               skip the accessibility scan
//   QA_MAX_A11Y=serious       axe impact that fails the gate (default serious; critical|serious|moderate|minor)

import { createServer } from 'node:http';
import { readFile, readdir, stat, mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, resolve, normalize, sep } from 'node:path';
import { chromium } from 'playwright';

const DIST = resolve('dist');
const OUT = resolve(process.env.QA_DIR || 'qa');
const WIDTHS = (process.env.QA_VIEWPORTS || '390,768,1440')
  .split(',').map((n) => parseInt(n.trim(), 10)).filter((n) => n > 0);
const AXE_DISABLED = process.env.QA_NO_AXE === '1';
const IMPACT_ORDER = ['minor', 'moderate', 'serious', 'critical'];
const FAIL_IMPACT = process.env.QA_MAX_A11Y || 'serious';

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif',
  '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml', '.webmanifest': 'application/manifest+json',
};

async function walk(dir, rel = '') {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const relPath = rel ? `${rel}/${entry.name}` : entry.name;
    if (entry.isDirectory()) out.push(...await walk(join(dir, entry.name), relPath));
    else out.push(relPath);
  }
  return out;
}

async function discoverPages() {
  if (!existsSync(DIST)) {
    console.error('No dist/ found. Run `npm run build` first (or set BASE to a running server).');
    process.exit(2);
  }
  const files = await walk(DIST);
  return files
    .filter((f) => f.endsWith('.html') && !f.endsWith('404.html') && !f.split('/').some((p) => p.startsWith('_')))
    .map((f) => (f === 'index.html' ? '/' : f.endsWith('/index.html') ? `/${f.slice(0, -'index.html'.length)}` : `/${f.replace(/\.html$/, '')}/`))
    .sort((a, b) => (a === '/' ? -1 : b === '/' ? 1 : a.localeCompare(b)));
}

function startServer(root) {
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://x');
      let filePath = normalize(join(root, decodeURIComponent(url.pathname)));
      if (!filePath.startsWith(root + sep) && filePath !== root) { res.writeHead(403).end(); return; }
      let info = await stat(filePath).catch(() => null);
      if (info?.isDirectory()) {
        const index = join(filePath, 'index.html');
        if (existsSync(index)) { filePath = index; info = await stat(index); }
      }
      if (!info) {
        const notFound = join(root, '404.html');
        const body = existsSync(notFound) ? await readFile(notFound) : Buffer.from('Not found');
        res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' }).end(body);
        return;
      }
      const body = await readFile(filePath);
      res.writeHead(200, { 'content-type': MIME[extname(filePath).toLowerCase()] || 'application/octet-stream' }).end(body);
    } catch (err) {
      res.writeHead(500).end(String(err));
    }
  });
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok({ server, port: server.address().port })));
}

async function settle(page) {
  // Trigger reveals + lazy images, then wait for every image and the reveal transition.
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; });
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += 600) {
    await page.evaluate((yy) => window.scrollTo(0, yy), y);
    await page.waitForTimeout(50);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.evaluate(() => document.querySelectorAll('img').forEach((i) => { i.loading = 'eager'; i.decoding = 'sync'; }));
  await page.evaluate(() => Promise.all([...document.images].map((img) => (img.complete ? null : new Promise((done) => {
    img.addEventListener('load', done, { once: true });
    img.addEventListener('error', done, { once: true });
    setTimeout(done, 4000);
  })))));
  await page.waitForTimeout(900);
}

const slug = (p) => (p === '/' ? 'home' : p.replace(/^\/|\/$/g, '').replace(/[^a-z0-9]+/gi, '-').toLowerCase());

async function main() {
  const t0 = Date.now();
  await mkdir(OUT, { recursive: true });
  let server; let base = process.env.BASE;
  if (!base) {
    const started = await startServer(DIST);
    server = started.server;
    base = `http://127.0.0.1:${started.port}`;
  }
  const pages = process.env.QA_PAGES
    ? process.env.QA_PAGES.split(',').map((p) => p.trim())
    : await discoverPages();
  if (!pages.length) { console.error('No pages to check.'); process.exit(2); }

  const browser = await chromium.launch();
  const report = { base, generatedAt: new Date().toISOString(), widths: WIDTHS, pages: [], shots: [], failures: [], warnings: [], consoleErrors: [], overflow: [], a11y: [] };

  for (const width of WIDTHS) {
    const height = width < 500 ? 844 : width < 900 ? 1024 : 900;
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
    for (const path of pages) {
      const page = await ctx.newPage();
      const pageErrors = [];
      page.on('pageerror', (e) => pageErrors.push(`pageerror: ${e.message}`));
      page.on('response', (r) => { if (r.status() >= 400) pageErrors.push(`http ${r.status()}: ${r.url().replace(base, '')}`); });
      page.on('console', (m) => {
        const text = m.text();
        if (m.type() !== 'error' || /favicon/.test(text) || /Failed to load resource/.test(text)) return;
        pageErrors.push(`console: ${text.slice(0, 200)}`);
      });
      const resp = await page.goto(base + path, { waitUntil: 'networkidle', timeout: 45000 }).catch((e) => ({ status: () => 0, err: e }));
      const status = typeof resp?.status === 'function' ? resp.status() : 0;
      if (status !== 200) report.failures.push(`${width} ${path}: HTTP ${status}${resp?.err ? ` (${resp.err.message})` : ''}`);
      await settle(page);

      const overflow = await page.evaluate(() => {
        const vw = window.innerWidth;
        const sw = document.documentElement.scrollWidth;
        if (sw <= vw) return null;
        const culprits = [];
        const clipped = (el) => {
          for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
            const o = getComputedStyle(a);
            if (/(hidden|clip|auto|scroll)/.test(o.overflowX)) return true;
          }
          return false;
        };
        for (const el of document.querySelectorAll('body *')) {
          const r = el.getBoundingClientRect();
          if (r.width > 0 && (r.right > vw + 1 || r.left < -1)) {
            const cs = getComputedStyle(el);
            if (cs.position === 'fixed' || cs.visibility === 'hidden' || cs.display === 'none') continue;
            if (clipped(el)) continue; // overflow-clipped by an ancestor: cannot widen the page
            culprits.push(`${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''} [${Math.round(r.left)}..${Math.round(r.right)}]`);
            if (culprits.length >= 5) break;
          }
        }
        return { vw, sw, culprits };
      });
      if (overflow) {
        report.overflow.push({ width, path, ...overflow });
        report.failures.push(`${width} ${path}: horizontal overflow, scrollWidth ${overflow.sw} > ${overflow.vw} (${overflow.culprits.join('; ') || 'no obvious culprit'})`);
      }

      if (pageErrors.length) {
        for (const e of pageErrors) report.consoleErrors.push({ width, path, error: e });
        report.failures.push(`${width} ${path}: ${pageErrors.length} console/page error(s): ${pageErrors[0]}`);
      }

      if (!AXE_DISABLED) {
        const { default: AxeBuilder } = await import('@axe-core/playwright');
        const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
        for (const v of results.violations) {
          const failing = IMPACT_ORDER.indexOf(v.impact || 'minor') >= IMPACT_ORDER.indexOf(FAIL_IMPACT);
          const entry = { width, path, id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length, targets: v.nodes.slice(0, 3).map((n) => n.target.join(' ')) };
          report.a11y.push(entry);
          if (failing) report.failures.push(`${width} ${path}: a11y ${v.impact} [${v.id}] ${v.help} (${v.nodes.length} node${v.nodes.length > 1 ? 's' : ''}, e.g. ${entry.targets[0] || ''})`);
          else report.warnings.push(`${width} ${path}: a11y ${v.impact} [${v.id}] ${v.help} (${v.nodes.length})`);
        }
      }

      const shot = `${width}-${slug(path)}.png`;
      await page.screenshot({ path: join(OUT, shot), fullPage: true });
      report.shots.push(shot);
      console.log(`  ${width} ${path} -> ${shot}${overflow ? '  [OVERFLOW]' : ''}${pageErrors.length ? '  [JS ERROR]' : ''}`);
      await page.close();
    }
    await ctx.close();
  }
  await browser.close();
  server?.close();

  // Contact sheet: rows = page, columns = width.
  const byPage = new Map(pages.map((p) => [p, {}]));
  for (const s of report.shots) {
    const m = s.match(/^(\d+)-(.+)\.png$/);
    if (!m) continue;
    const path = pages.find((p) => slug(p) === m[2]);
    if (path) byPage.get(path)[m[1]] = s;
  }
  const failSet = new Set(report.failures.map((f) => f.split(':')[0].replace(/\s+/g, ' ')));
  const rows = pages.map((p) => {
    const label = p === '/' ? 'home' : slug(p);
    const cells = WIDTHS.map((w) => {
      const s = byPage.get(p)?.[w];
      const bad = report.failures.some((f) => f.startsWith(`${w} ${p}:`));
      return `<figure class="${bad ? 'bad' : ''}"><figcaption>${w}px${bad ? ' · FAIL' : ''}</figcaption>${s ? `<a href="${s}" target="_blank"><img loading="lazy" src="${s}" alt="${label} at ${w}"></a>` : ''}</figure>`;
    }).join('');
    return `<section><h2>${p}</h2><div class="row">${cells}</div></section>`;
  }).join('\n');
  const summary = [
    `<p><strong>${report.failures.length} failure(s)</strong>, ${report.warnings.length} warning(s), ${report.shots.length} screenshots at ${WIDTHS.join(' / ')}px. ${new Date().toLocaleString()}</p>`,
    report.failures.length ? `<details open><summary>Failures</summary><ul>${report.failures.map((f) => `<li>${escapeHtml(f)}</li>`).join('')}</ul></details>` : '',
    report.warnings.length ? `<details><summary>Warnings</summary><ul>${report.warnings.map((f) => `<li>${escapeHtml(f)}</li>`).join('')}</ul></details>` : '',
  ].join('\n');
  await writeFile(join(OUT, 'index.html'), `<!doctype html><meta charset="utf-8"><title>QA · ${escapeHtml(base)}</title>
<style>
  body{font:14px/1.4 system-ui,sans-serif;margin:24px;background:#fff;color:#111}
  h1{font-size:20px;margin:0 0 12px} h2{font-size:15px;margin:28px 0 8px;font-family:ui-monospace,monospace}
  .row{display:flex;gap:12px;align-items:flex-start;overflow-x:auto;padding-bottom:8px}
  figure{margin:0;flex:0 0 auto;border:1px solid #ddd;border-radius:6px;overflow:hidden;background:#fafafa;max-width:${WIDTHS[WIDTHS.length - 1]}px}
  figure.bad{border-color:#d33;box-shadow:0 0 0 2px #d333} figcaption{font-size:11px;padding:4px 6px;color:#555;font-family:ui-monospace,monospace}
  img{display:block;max-width:100%;height:auto} li{margin:2px 0} ul{padding-left:20px}
</style>
<h1>QA contact sheet</h1>
${summary}
${rows}`);
  await writeFile(join(OUT, 'report.json'), JSON.stringify(report, null, 2));

  const secs = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(`\nQA: ${pages.length} page(s) x ${WIDTHS.length} width(s), ${report.shots.length} screenshots in ${secs}s -> ${OUT}/index.html`);
  if (report.failures.length) {
    console.log(`\nFAILURES (${report.failures.length}):`);
    for (const f of report.failures) console.log('  - ' + f);
  }
  if (report.warnings.length) console.log(`\n${report.warnings.length} warning(s) (below ${FAIL_IMPACT}): see qa/report.json`);
  console.log(report.failures.length ? '\nQA FAILED' : '\nQA PASSED');
  process.exit(report.failures.length ? 1 : 0);
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

main().catch((err) => { console.error(err); process.exit(2); });
