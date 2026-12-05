// Shared bits for the kit's Node scripts: Playwright (the bundled Chromium only, never real Chrome) and a static server.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';

// Playwright from the first place that has it: PW_FROM (a package.json whose node_modules has playwright), the
// project folder, scripts/local.json {"playwright": "/path/to/package.json"} on this machine, or the kit's own folder.
export function playwright(dir) {
  const kit = path.dirname(new URL(import.meta.url).pathname), local = path.join(kit, 'local.json');
  const mine = fs.existsSync(local) ? JSON.parse(fs.readFileSync(local, 'utf8')).playwright : null;
  const tries = [process.env.PW_FROM, dir && path.join(dir, 'package.json'), mine, path.join(kit, 'package.json')];
  for (const p of tries) { if (!p) continue; try { return createRequire(p)('playwright'); } catch (e) {} }
  throw new Error('Playwright not found: npm i playwright somewhere and set PW_FROM to that package.json');
}
export const launch = (pw, args = []) => pw.chromium.launch({ channel: 'chromium', headless: true, args });

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.gif': 'image/gif', '.mp4': 'video/mp4', '.webm': 'video/webm',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json',
  '.hdr': 'application/octet-stream', '.ktx2': 'application/octet-stream', '.bin': 'application/octet-stream', '.css': 'text/css' };

// serve({ '/': dir, '/kit/': dir2 }, { patch: { '/page.html': (html) => html } }) : files with Range support (video seeking needs 206)
export function serve(roots, { patch = {} } = {}) {
  const cache = {};
  const server = http.createServer((req, res) => {
    const u = decodeURIComponent(req.url.split('?')[0]);
    const pre = Object.keys(roots).filter((p) => u.startsWith(p)).sort((a, b) => b.length - a.length)[0];
    if (!pre) { res.writeHead(404); return res.end(); }
    const root = path.resolve(roots[pre]), rest = u.slice(pre.length); let file = rest ? path.join(root, rest) : root;
    if (!file.startsWith(root) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
    if (fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
    if (patch[u]) {
      cache[u] ??= Buffer.from(patch[u](fs.readFileSync(file, 'utf8')));
      res.writeHead(200, { 'content-type': type, 'content-length': cache[u].length, 'cache-control': 'no-store' }); return res.end(cache[u]);
    }
    const size = fs.statSync(file).size, range = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
    if (range) {
      const a = range[1] ? +range[1] : 0, b = range[2] ? +range[2] : size - 1;
      res.writeHead(206, { 'content-type': type, 'content-range': `bytes ${a}-${b}/${size}`, 'accept-ranges': 'bytes', 'content-length': b - a + 1 });
      return fs.createReadStream(file, { start: a, end: b }).pipe(res);
    }
    res.writeHead(200, { 'content-type': type, 'content-length': size, 'accept-ranges': 'bytes', 'cache-control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((r) => server.listen(0, '127.0.0.1', () => r(server)));
}
