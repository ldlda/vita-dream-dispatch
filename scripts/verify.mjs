#!/usr/bin/env node
/**
 * Post-build verification for `vita-dream-dispatch` (`dist/`).
 *
 * Checks every built HTML page for:
 *  1. Nested `<p>` tags (common MDX + raw HTML wrapper bug)
 *  2. Machine-local path leaks (`/home/opc/`, `/Users/`, `C:\Users\`)
 *  3. Broken internal `/vita-dream-dispatch/...` links
 *  4. Headless Chromium desktop (`1280x800`) + mobile (`390x844`) horizontal overflow & JS errors
 *
 * Usage:
 *   pnpm verify
 *   pnpm verify -- --static-only
 *   pnpm verify -- --page workflow-authoring
 */

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, relative, resolve } from 'node:path';
import { chromium } from 'playwright-core';

const DIST_DIR = resolve(process.cwd(), 'dist');
const BASE_PREFIX = '/vita-dream-dispatch';

const args = process.argv.slice(2);
const staticOnly = args.includes('--static-only');
const pageFilterIdx = args.indexOf('--page');
const pageFilter = pageFilterIdx !== -1 ? args[pageFilterIdx + 1]?.replace(/^\/+|\/+$/g, '') : null;

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium-browser',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);

function findChromeExecutable() {
  for (const candidate of CHROME_CANDIDATES) {
    if (existsSync(candidate)) return candidate;
  }
  throw new Error(`No Chromium/Chrome executable found. Checked: ${CHROME_CANDIDATES.join(', ')}`);
}

function collectHtmlFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      out.push(...collectHtmlFiles(full));
    } else if (entry.endsWith('.html')) {
      out.push(full);
    }
  }
  return out.sort();
}

function countNestedParagraphs(html) {
  // Strip <script>, <style>, <template>, and HTML comments before scanning <p> tag nesting.
  const cleaned = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|template)\b[^>]*>[\s\S]*?<\/\1>/gi, '');

  const tagRe = /<\/?p(?:\s[^>]*)?>/gi;
  let depth = 0;
  let nested = 0;
  let m;
  while ((m = tagRe.exec(cleaned)) !== null) {
    if (m[0].startsWith('</')) {
      if (depth > 0) depth -= 1;
    } else {
      if (depth > 0) nested += 1;
      depth += 1;
    }
  }
  return nested;
}

function findLocalPathLeaks(html) {
  const patterns = [
    /\/home\/[a-z0-9._-]+\//gi,
    /\/Users\/[a-z0-9._-]+\//g,
    /[A-Z]:\\Users\\[a-z0-9._-]+\\/gi,
  ];
  const hits = new Set();
  for (const re of patterns) {
    const matches = html.match(re);
    if (matches) {
      for (const hit of matches) hits.add(hit);
    }
  }
  return [...hits];
}

function findBrokenInternalLinks(html) {
  const hrefRe = /\bhref="(\/[^"]*)"/g;
  const broken = new Set();
  let m;
  while ((m = hrefRe.exec(html)) !== null) {
    const raw = m[1];
    if (raw.startsWith('//')) continue;
    if (raw !== BASE_PREFIX && !raw.startsWith(`${BASE_PREFIX}/`)) {
      broken.add(`${raw} (missing ${BASE_PREFIX} base prefix)`);
      continue;
    }
    const pathname = raw.split(/[?#]/, 1)[0];
    const rel = pathname.slice(BASE_PREFIX.length).replace(/^\/+/, '');
    if (!rel) {
      if (!existsSync(join(DIST_DIR, 'index.html'))) broken.add(raw);
      continue;
    }
    const direct = join(DIST_DIR, rel);
    const asIndex = join(DIST_DIR, rel, 'index.html');
    if (!existsSync(direct) && !existsSync(asIndex)) {
      broken.add(raw);
    }
  }
  return [...broken];
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
};

function startStaticServer() {
  return new Promise((resolveServer) => {
    const server = createServer((req, res) => {
      const urlPath = (req.url || '/').split('?', 1)[0];
      if (!urlPath.startsWith(BASE_PREFIX)) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const rel = decodeURIComponent(urlPath.slice(BASE_PREFIX.length)).replace(/^\/+/, '');
      let filePath = join(DIST_DIR, rel);
      if (!existsSync(filePath) || statSync(filePath).isDirectory()) {
        filePath = join(DIST_DIR, rel, 'index.html');
      }
      if (!existsSync(filePath)) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const mime = MIME_TYPES[extname(filePath)] || 'application/octet-stream';
      res.writeHead(200, { 'Content-Type': mime });
      res.end(readFileSync(filePath));
    });

    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolveServer({ server, port: addr.port });
    });
  });
}

async function main() {
  if (!existsSync(DIST_DIR)) {
    console.error(`[verify] dist/ not found at ${DIST_DIR}. Run \`pnpm build\` first.`);
    process.exit(1);
  }

  let htmlFiles = collectHtmlFiles(DIST_DIR);
  if (pageFilter) {
    htmlFiles = htmlFiles.filter((f) => {
      const rel = relative(DIST_DIR, f).replace(/\\/g, '/');
      return rel === `${pageFilter}/index.html` || rel === `${pageFilter}.html`;
    });
    if (htmlFiles.length === 0) {
      console.error(`[verify] No built HTML matched --page "${pageFilter}".`);
      process.exit(1);
    }
  }

  const errors = [];
  const warnings = [];
  const routesToCheck = [];

  for (const file of htmlFiles) {
    const rel = relative(DIST_DIR, file).replace(/\\/g, '/');
    const routePath =
      rel === 'index.html'
        ? `${BASE_PREFIX}/`
        : `${BASE_PREFIX}/${rel.replace(/\/index\.html$/, '/')}`;
    const html = readFileSync(file, 'utf8');

    const nestedP = countNestedParagraphs(html);
    if (nestedP > 0) {
      errors.push(`${routePath}: found ${nestedP} nested <p> tag(s)`);
    }

    const leaks = findLocalPathLeaks(html);
    if (leaks.length > 0) {
      errors.push(`${routePath}: machine-local path leak (${leaks.join(', ')})`);
    }

    const brokenLinks = findBrokenInternalLinks(html);
    if (brokenLinks.length > 0) {
      errors.push(`${routePath}: broken internal link(s): ${brokenLinks.join(', ')}`);
    }

    const isMetaRefresh = /<meta[^>]+http-equiv=["']refresh["']/i.test(html);
    if (!isMetaRefresh) {
      routesToCheck.push(routePath);
    }
  }

  console.log(`[verify] Static HTML checks scanned ${htmlFiles.length} file(s).`);

  if (!staticOnly && routesToCheck.length > 0) {
    const { server, port } = await startStaticServer();
    const browser = await chromium.launch({
      executablePath: findChromeExecutable(),
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
    });

    const viewports = [
      { label: 'desktop', width: 1280, height: 800 },
      { label: 'mobile', width: 390, height: 844 },
    ];

    try {
      for (const vp of viewports) {
        const context = await browser.newContext({
          viewport: { width: vp.width, height: vp.height },
          deviceScaleFactor: 1,
        });
        const page = await context.newPage();

        // Block external network requests so verification stays fast and deterministic offline.
        await page.route('**/*', (route) => {
          const url = route.request().url();
          if (url.startsWith(`http://127.0.0.1:${port}`) || url.startsWith('data:')) {
            route.continue();
          } else {
            route.abort();
          }
        });

        for (const routePath of routesToCheck) {
          const pageErrors = [];
          const onPageError = (err) => pageErrors.push(err.message);
          page.on('pageerror', onPageError);

          await page.goto(`http://127.0.0.1:${port}${routePath}`, {
            waitUntil: 'domcontentloaded',
          });
          await page.waitForTimeout(150);

          const { overflow, diagramIssues } = await page.evaluate(() => {
            const issues = [];
            document.querySelectorAll('.vdfn-diagram-wrap').forEach((wrap, idx) => {
              const titleEl = wrap.querySelector('.vdfn-diagram-title');
              const label = titleEl?.textContent?.trim() || `#${idx + 1}`;
              const svg = wrap.querySelector('.vdfn-diagram-svg svg');
              if (!svg) {
                issues.push(`diagram "${label}" has no rendered <svg>`);
                return;
              }
              const wrapRect = wrap.getBoundingClientRect();
              if (wrapRect.width > 0 && wrapRect.height > 0) {
                const svgRect = svg.getBoundingClientRect();
                const minHeight = window.innerWidth < 640 ? 20 : 40;
                if (svgRect.width <= 40 || svgRect.height <= minHeight) {
                  issues.push(
                    `diagram "${label}" rendered collapsed <svg> (${Math.round(svgRect.width)}x${Math.round(svgRect.height)})`,
                  );
                }
              }
            });
            return {
              overflow: {
                scrollWidth: document.documentElement.scrollWidth,
                innerWidth: window.innerWidth,
              },
              diagramIssues: issues,
            };
          });

          page.off('pageerror', onPageError);

          if (overflow.scrollWidth > overflow.innerWidth + 1) {
            errors.push(
              `${routePath} [${vp.label} ${vp.width}px]: horizontal overflow (${overflow.scrollWidth}px > ${overflow.innerWidth}px)`,
            );
          }
          if (diagramIssues.length > 0) {
            for (const issue of diagramIssues) {
              errors.push(`${routePath} [${vp.label}]: ${issue}`);
            }
          }
          if (pageErrors.length > 0) {
            errors.push(`${routePath} [${vp.label}]: uncaught JS error: ${pageErrors.join(' | ')}`);
          }
        }

        await context.close();
      }
      console.log(
        `[verify] Headless Chromium checked ${routesToCheck.length} page(s) at 1280px & 390px.`,
      );
    } finally {
      await browser.close();
      server.close();
    }
  }

  for (const w of warnings) {
    console.warn(`[verify] WARN: ${w}`);
  }

  if (errors.length > 0) {
    console.error(`\n[verify] FAILED with ${errors.length} issue(s):`);
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log('[verify] All checks passed.');
}

main().catch((err) => {
  console.error('[verify] Fatal error:', err);
  process.exit(1);
});
