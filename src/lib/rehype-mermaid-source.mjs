import { existsSync } from 'node:fs';
import rehypeMermaid from 'rehype-mermaid';

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium-browser',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);

function findChrome() {
  for (const candidate of CHROME_CANDIDATES) {
    if (existsSync(candidate)) return candidate;
  }
  return undefined;
}

/**
 * Astro 7 Sätteri `hastPlugin` that delegates ```` ```mermaid ```` rendering to
 * `rehype-mermaid` (`inline-svg`) and stamps `data-mermaid-source` on the
 * resulting `<svg>` so `<DiagramViewer>` gets both pan/zoom and Source toggle.
 */
export function createSatteriMermaidPlugin(options = {}) {
  const executablePath = findChrome();
  const transform = rehypeMermaid({
    strategy: 'inline-svg',
    launchOptions: {
      ...(executablePath ? { executablePath } : {}),
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
      ...(options.launchOptions || {}),
    },
    ...options,
  });

  return {
    name: 'satteri-mermaid',
    element: {
      filter: ['pre'],
      async visit(node, ctx) {
        const codeChild = node.children?.find(
          (child) => child.type === 'element' && child.tagName === 'code',
        );
        if (!codeChild) return;

        const classes = codeChild.properties?.className;
        const lang =
          codeChild.data?.lang ??
          (Array.isArray(classes)
            ? classes.find((c) => typeof c === 'string' && c.startsWith('language-'))?.slice('language-'.length)
            : undefined);
        if (lang !== 'mermaid') return;

        const source = ctx.textContent(codeChild).replace(/\n$/, '').trim();
        const syntheticRoot = {
          type: 'root',
          children: [
            {
              type: 'element',
              tagName: 'pre',
              properties: {},
              children: [
                {
                  type: 'element',
                  tagName: 'code',
                  properties: { className: ['language-mermaid'] },
                  children: [{ type: 'text', value: source }],
                },
              ],
            },
          ],
        };

        await transform(syntheticRoot, {});
        const rendered = syntheticRoot.children[0];
        if (rendered?.type === 'element' && rendered.tagName === 'svg') {
          rendered.properties ||= {};
          rendered.properties['data-mermaid-source'] = source;
          return rendered;
        }
      },
    },
  };
}
