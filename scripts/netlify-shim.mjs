/* Local stand-in for Netlify: serves netlify-build and sends /api and /media
   through the real function handler, so the whole thing can be tested before
   it is deployed. Not shipped to the host. */
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';

const root = process.cwd();
const pub = join(root, 'netlify-build');
const { handler } = await import('../netlify/functions/api.ts');

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
};

function serveStatic(req, res) {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  if (p === '/story') p = '/index.html';
  let file = join(pub, p);
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!existsSync(file)) {
    if (p.startsWith('/app/')) file = join(pub, 'app', 'index.html');
    else if (!extname(p)) file = join(pub, 'index.html');
    else file = join(pub, '404.html');
  }
  const body = readFileSync(file);
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'content-length': body.length });
  res.end(body);
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (!url.pathname.startsWith('/api/') && !url.pathname.startsWith('/media/')) return serveStatic(req, res);

  const chunks = [];
  for await (const c of req) chunks.push(c);
  const body = Buffer.concat(chunks);
  const path = url.pathname.startsWith('/media/')
    ? url.pathname.replace('/media/', '/media/')
    : url.pathname;

  const event = {
    httpMethod: req.method,
    path,
    rawQuery: url.search.slice(1),
    queryStringParameters: Object.fromEntries(url.searchParams),
    headers: Object.fromEntries(Object.entries(req.headers).map(([k, v]) => [k, String(v)])),
    multiValueHeaders: {},
    body: body.length ? body.toString('base64') : null,
    isBase64Encoded: Boolean(body.length),
    requestContext: { path },
  };

  try {
    const out = await handler(event, {});
    const buf = out.isBase64Encoded ? Buffer.from(out.body ?? '', 'base64') : Buffer.from(out.body ?? '');
    res.writeHead(out.statusCode ?? 200, out.headers ?? out.multiValueHeaders ?? {});
    res.end(buf);
  } catch (err) {
    console.error('function failed:', err);
    res.writeHead(500, { 'content-type': 'text/plain' });
    res.end('function failed: ' + err.message);
  }
});

const PORT = Number(process.env.SHIM_PORT ?? 8890);
server.listen(PORT, '0.0.0.0', () => console.log(`netlify shim on http://0.0.0.0:${PORT}`));
