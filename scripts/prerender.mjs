// Writes one HTML file per known route, plus 404.html for every other URL.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { escapeHtml } from './escape-html.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, 'dist');
const serverEntry = new URL('../dist-ssr/entry-server.js', import.meta.url).href;
const { render, getPrerenderPaths, APP_NAME } = await import(serverEntry);

const template = await readFile(join(dist, 'index.html'), 'utf8');
const rootMarker = '<div id="root"><!--app-html--></div>';
const titlePattern = /<title>[^<]*<\/title>/;
if (!template.includes(rootMarker) || !titlePattern.test(template)) {
  throw new Error('dist/index.html is missing the root marker or the title');
}

/**
 * @param {string} title
 * @param {string} rootElement
 */
function fill(title, rootElement) {
  return template
    .replace(titlePattern, () => `<title>${escapeHtml(title)}</title>`)
    .replace(rootMarker, () => rootElement);
}

/**
 * @param {string} file
 * @param {string} contents
 */
async function write(file, contents) {
  const target = join(dist, file);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, contents);
  console.log(`pre-rendered dist/${file}`);
}

for (const path of getPrerenderPaths()) {
  const { html, title } = await render(path);
  if (html.includes('<script')) throw new Error(`Inline script rendered for ${path}`);
  await write(
    join(path.slice(1), 'index.html'),
    fill(title, `<div id="root" data-prerendered="${escapeHtml(path)}">${html}</div>`),
  );
}

// Empty on purpose: the URL is unknown here, so the browser renders the route.
await write(
  '404.html',
  fill(
    APP_NAME,
    '<div id="root"></div><noscript><h1>This page needs JavaScript</h1><p><a href="/">Go to the home page</a></p></noscript>',
  ),
);

await rm(join(root, 'dist-ssr'), { recursive: true, force: true });
