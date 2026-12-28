import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { chromium, type Browser, type Page } from 'playwright-core';

export interface PreRenderedDiagram {
  svg: string;
  source: string;
}


const require = createRequire(import.meta.url);
const MERMAID_BUNDLE_PATH = require.resolve('mermaid/dist/mermaid.min.js');

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium-browser',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter((p): p is string => Boolean(p));

export function findChromeExecutable(): string {
  for (const candidate of CHROME_CANDIDATES) {
    if (existsSync(candidate)) {
      return candidate;
    }
  }
  throw new Error(
    `No Chromium/Chrome executable found for build-time Mermaid SSR. Checked: ${CHROME_CANDIDATES.join(', ')}`,
  );
}


export interface RenderJob {
  id: string;
  source: string;
  themeVariables: Record<string, string>;
}

interface SharedMermaidSession {
  browser: Browser;
  page: Page;
}

const GLOBAL_CLOSE_KEY = '__vdfnCloseMermaidBrowser';
let sharedSessionPromise: Promise<SharedMermaidSession> | null = null;
let renderQueue: Promise<unknown> = Promise.resolve();

async function getSharedSession(): Promise<SharedMermaidSession> {
  if (!sharedSessionPromise) {
    sharedSessionPromise = (async () => {
      const executablePath = findChromeExecutable();
      const browser = await chromium.launch({
        executablePath,
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
      });

      const page = await browser.newPage({
        viewport: { width: 1600, height: 1200 },
        deviceScaleFactor: 2,
      });
      await page.setContent(
        '<!doctype html><html><head><meta charset="utf-8" /></head><body style="margin:0;background:#ffffff"></body></html>',
      );
      await page.addScriptTag({ path: MERMAID_BUNDLE_PATH });

      return { browser, page };
    })().catch((err) => {
      sharedSessionPromise = null;
      throw err;
    });

    (globalThis as Record<string, unknown>)[GLOBAL_CLOSE_KEY] = closeDiagramBrowser;
  }

  return sharedSessionPromise;
}

export async function closeDiagramBrowser(): Promise<void> {
  const pending = sharedSessionPromise;
  sharedSessionPromise = null;
  if (!pending) return;
  try {
    const { browser } = await pending;
    await browser.close();
  } catch {
    // Ignore close errors if launch failed or browser already exited.
  }
}


export async function renderBatchWithMermaid(jobs: RenderJob[]): Promise<Record<string, string>> {
  const task = renderQueue.then(async () => {
    const { page } = await getSharedSession();
    const results: Record<string, string> = {};

    for (const job of jobs) {
      const svg = await page.evaluate(
        async ({ id, source, themeVariables }) => {
          const m = (window as unknown as {
            mermaid: {
              initialize: (cfg: Record<string, unknown>) => void;
              render: (id: string, text: string) => Promise<{ svg: string }>;
            };
          }).mermaid;

          m.initialize({
            startOnLoad: false,
            securityLevel: 'strict',
            theme: 'base',
            flowchart: {
              curve: 'basis',
              padding: 16,
              htmlLabels: true,
              useMaxWidth: false,
            },
            sequence: {
              mirrorActors: false,
              actorMargin: 44,
              boxMargin: 10,
              messageMargin: 30,
              useMaxWidth: false,
            },
            themeVariables,
          });

          const { svg: rendered } = await m.render(id, source.trim());
          return rendered;
        },
        job,
      );
      results[job.id] = svg;

      // Warn on extreme SVG aspect ratios so skinny/giant Mermaid graphs are caught at build time.
      const vbMatch = svg.match(/viewBox="[\d.-]+\s+[\d.-]+\s+([\d.]+)\s+([\d.]+)"/);
      if (vbMatch) {
        const w = Number.parseFloat(vbMatch[1]);
        const h = Number.parseFloat(vbMatch[2]);
        if (w > 0 && h > 0) {
          if (w / h > 4) {
            console.warn(
              `[diagrams] "${job.id}" rendered ultra-wide (${Math.round(w)}x${Math.round(h)}, ratio ${(w / h).toFixed(1)}:1) — consider flowchart TB with direction LR subgraphs.`,
            );
          } else if (h > 900) {
            console.warn(
              `[diagrams] "${job.id}" rendered very tall (${Math.round(w)}x${Math.round(h)}) — consider flowchart LR or fewer vertical ranks.`,
            );
          }
        }
      }
    }

    return results;
  });

  renderQueue = task.catch(() => {});
  return task;
}
