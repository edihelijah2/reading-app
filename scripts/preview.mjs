// Serves dist/ like a plain static host: exact files, then a folder's
// index.html, then 404.html with status 404. There is no SPA rewrite.
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = resolve(fileURLToPath(new URL('../dist', import.meta.url)));
const port = Number(process.env.PORT ?? 4173);

/** @type {Record<string, string>} */
const types = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
};

/** @param {string} file */
async function readIfFile(file) {
  try {
    return await readFile(file);
  } catch {
    return undefined;
  }
}

/** @param {string} url */
async function find(url) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(url, 'http://localhost').pathname);
  } catch {
    return undefined;
  }
  const target = join(dist, pathname);
  if (target !== dist && !target.startsWith(dist + sep)) return undefined;
  for (const file of [target, join(target, 'index.html')]) {
    const body = await readIfFile(file);
    if (body) return { file, body };
  }
  return undefined;
}

createServer((request, response) => {
  void (async () => {
    const found = await find(request.url ?? '/');
    const body = found?.body ?? (await readIfFile(join(dist, '404.html')));
    if (!body) {
      response.writeHead(500).end('Run "npm run build" first.');
      return;
    }
    const type = types[extname(found?.file ?? '404.html')];
    response.writeHead(found ? 200 : 404, {
      'content-type': type ?? 'application/octet-stream',
    });
    response.end(body);
  })();
}).listen(port, '127.0.0.1', () => {
  console.log(`Preview: http://127.0.0.1:${port}`);
});
