#!/usr/bin/env node
// Float Lighthouse gate: mobile Lighthouse run against the built dist/.
//   npm run build && npm run lighthouse
// Uses the Chromium that Playwright already installed (no second browser download).
//
// Env:
//   BASE=http://host:port     run against an already-running server instead of ./dist
//   LH_PAGES=/a/,/b/          pages to score (default "/")
//   LH_MIN_PERF=0.85 LH_MIN_A11Y=0.95 LH_MIN_BP=0.90 LH_MIN_SEO=0.95
//   LH_OUT=qa/lighthouse      where the JSON reports go

import { createServer } from 'node:http';
import { readFile, stat, mkdir, writeFile, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { createServer as createNetServer } from 'node:net';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, join, resolve, normalize, sep } from 'node:path';
import { chromium } from 'playwright';
import lighthouse from 'lighthouse';

const DIST = resolve('dist');
const OUT = resolve(process.env.LH_OUT || 'qa/lighthouse');
const PAGES = (process.env.LH_PAGES || '/').split(',').map((p) => p.trim());
const THRESHOLDS = {
  performance: parseFloat(process.env.LH_MIN_PERF || '0.85'),
  accessibility: parseFloat(process.env.LH_MIN_A11Y || '0.95'),
  'best-practices': parseFloat(process.env.LH_MIN_BP || '0.90'),
  seo: parseFloat(process.env.LH_MIN_SEO || '0.95'),
};
const HARD = new Set(['accessibility', 'seo']); // these fail the gate; performance and best-practices are reported as warnings below threshold

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.gif': 'image/gif', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml',
};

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
      if (!info) { res.writeHead(404).end('Not found'); return; }
      res.writeHead(200, { 'content-type': MIME[extname(filePath).toLowerCase()] || 'application/octet-stream' }).end(await readFile(filePath));
    } catch (err) { res.writeHead(500).end(String(err)); }
  });
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok({ server, port: server.address().port })));
}

const freePort = () => new Promise((ok, fail) => {
  const srv = createNetServer();
  srv.once('error', fail);
  srv.listen(0, '127.0.0.1', () => { const { port } = srv.address(); srv.close(() => ok(port)); });
});

// Launch the Chromium that Playwright already installed and hand Lighthouse its debug port.
// (Avoids chrome-launcher, which insists on a separate Chrome download.)
async function launchChrome() {
  const executable = chromium.executablePath();
  const port = await freePort();
  const userDataDir = await mkdtemp(join(tmpdir(), 'float-lighthouse-'));
  const proc = spawn(executable, [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
    '--hide-scrollbars', '--mute-audio', '--no-first-run',
    `--remote-debugging-port=${port}`, `--user-data-dir=${userDataDir}`, 'about:blank',
  ], { stdio: 'ignore' });
  const deadline = Date.now() + 20000;
  for (;;) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (res.ok) return { port, proc, userDataDir };
    } catch { /* not up yet */ }
    if (Date.now() > deadline) { proc.kill('SIGKILL'); throw new Error('Chromium did not expose a debugging port in 20s. Run `npm run qa:setup` first.'); }
    await new Promise((r) => setTimeout(r, 250));
  }
}

async function main() {
  let server; let base = process.env.BASE;
  if (!base) {
    if (!existsSync(DIST)) { console.error('No dist/ found. Run `npm run build` first.'); process.exit(2); }
    const started = await startServer(DIST);
    server = started.server;
    base = `http://127.0.0.1:${started.port}`;
  }
  await mkdir(OUT, { recursive: true });
  const { port, proc, userDataDir } = await launchChrome();

  let failed = false;
  for (const path of PAGES) {
    const url = base + path;
    const result = await lighthouse(url, {
      port,
      output: 'json',
      logLevel: 'error',
      onlyCategories: Object.keys(THRESHOLDS),
      formFactor: 'mobile',
      screenEmulation: { mobile: true, width: 390, height: 844, deviceScaleFactor: 2, disabled: false },
      throttlingMethod: 'simulate',
    });
    if (!result?.lhr) { console.error(`Lighthouse produced no report for ${url}`); process.exit(2); }
    const { lhr } = result;
    const name = path === '/' ? 'home' : path.replace(/^\/|\/$/g, '').replace(/[^a-z0-9]+/gi, '-');
    await writeFile(join(OUT, `${name}.json`), JSON.stringify(lhr, null, 2));

    const score = (key) => Math.round((lhr.categories[key]?.score ?? 0) * 100);
    console.log(`\nLighthouse mobile · ${path}`);
    for (const key of Object.keys(THRESHOLDS)) {
      const s = score(key);
      const min = THRESHOLDS[key];
      const ok = s >= min * 100;
      const kind = ok ? 'ok' : HARD.has(key) ? 'FAIL' : 'warn';
      if (!ok && HARD.has(key)) failed = true;
      console.log(`  ${key.padEnd(16)} ${String(s).padStart(3)}  (min ${Math.round(min * 100)})  ${kind}`);
    }
    const metrics = lhr.audits;
    console.log(`  LCP ${metrics['largest-contentful-paint']?.displayValue ?? '?'}  CLS ${metrics['cumulative-layout-shift']?.displayValue ?? '?'}  TBT ${metrics['total-blocking-time']?.displayValue ?? '?'}`);
    for (const key of ['accessibility', 'seo', 'best-practices']) {
      const failing = (lhr.categories[key]?.auditRefs ?? [])
        .map((r) => lhr.audits[r.id])
        .filter((a) => a && a.score !== null && a.score < 0.9 && a.scoreDisplayMode === 'binary')
        .map((a) => a.id);
      if (failing.length) console.log(`  ${key} failing audits: ${failing.join(', ')}`);
    }
  }
  server?.close();
  proc.kill('SIGKILL');
  await rm(userDataDir, { recursive: true, force: true }).catch(() => {});
  console.log(failed ? '\nLIGHTHOUSE GATE FAILED' : '\nLIGHTHOUSE GATE PASSED');
  process.exit(failed ? 1 : 0);
}

main().catch((err) => { console.error(err); process.exit(2); });
