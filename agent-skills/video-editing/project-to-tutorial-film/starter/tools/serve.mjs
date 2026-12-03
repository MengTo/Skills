#!/usr/bin/env node
// Runs a project that needs a dev server, so it can be captured, without writing anything in its folder.
//   node tools/serve.mjs ../project [--port 5391]              today's version → http://127.0.0.1:5391/
//   node tools/serve.mjs ../project --at a1b2c3d --port 5392     the project as it was at that commit (an export in old/<commit>)
//   --page play.html   --stub @supabase/supabase-js,other-package   (packages that are missing or must not run: replaced by an empty one)
// A Vite project is served by its own Vite, with no config file, no .env and its cache in this folder. Anything else is served as files.
// Leave it running in another terminal (or in the background) and point takes at the address. Never captures the live site.
import http from 'node:http';
import { pathToFileURL } from 'node:url';
import { args, p, sh, fs, path } from './lib.mjs';
const o = args(),
  src = path.resolve(o._[0] || '.'),
  port = +(o.port || 5391);
let root = src;
if (o.at) {
  root = p('old', o.at);
  if (!fs.existsSync(root)) {
    fs.mkdirSync(root, { recursive: true });
    const top = sh('git', ['-C', src, 'rev-parse', '--show-toplevel']).trim(),
      sub = path.relative(fs.realpathSync(top), fs.realpathSync(src)),
      tar = p('old', o.at + '.tar');
    sh('git', ['-C', top, 'archive', '--format=tar', '-o', tar, sub ? `${o.at}:${sub}` : o.at]);
    sh('tar', ['-xf', tar, '-C', root]);
    fs.rmSync(tar);
    const nm = path.join(src, 'node_modules');
    if (fs.existsSync(nm) && !fs.existsSync(path.join(root, 'node_modules'))) fs.symlinkSync(nm, path.join(root, 'node_modules'));
  }
  console.log(`the project at ${o.at} is in ${root}`);
}
const vite = [
  path.join(root, 'node_modules/vite/dist/node/index.js'),
  path.join(src, 'node_modules/vite/dist/node/index.js'),
].find((f) => fs.existsSync(f));
const url = `http://127.0.0.1:${port}/${o.page || ''}`;
if (vite) {
  const cache = p('build/serve-' + port);
  fs.mkdirSync(cache, { recursive: true });
  const stub = path.join(cache, 'stub.js');
  fs.writeFileSync(
    stub,
    'const f = new Proxy(function () {}, { get: (t, k) => (k === "then" ? undefined : f), apply: () => f, construct: () => f });\nexport default f;\nexport const createClient = f;\n',
  );
  const { createServer } = await import(pathToFileURL(vite).href);
  const s = await createServer({
    configFile: false,
    envFile: false,
    envDir: cache,
    root,
    cacheDir: path.join(cache, 'vite'),
    clearScreen: false,
    logLevel: 'warn',
    server: { host: '127.0.0.1', port, strictPort: true, hmr: false, watch: null, fs: { strict: false } },
    resolve: {
      alias: Object.fromEntries(
        (o.stub || '')
          .split(',')
          .filter(Boolean)
          .map((n) => [n, stub]),
      ),
    },
  });
  await s.listen();
  console.log(`ready: ${url} (Vite, read-only)`);
} else {
  const T = {
    html: 'text/html; charset=utf-8',
    js: 'text/javascript',
    mjs: 'text/javascript',
    css: 'text/css',
    json: 'application/json',
    svg: 'image/svg+xml',
    png: 'image/png',
    jpg: 'image/jpeg',
    webp: 'image/webp',
    avif: 'image/avif',
    mp4: 'video/mp4',
    webm: 'video/webm',
    mp3: 'audio/mpeg',
    m4a: 'audio/mp4',
    ogg: 'audio/ogg',
    wav: 'audio/wav',
    wasm: 'application/wasm',
    glb: 'model/gltf-binary',
    hdr: 'application/octet-stream',
    woff2: 'font/woff2',
  };
  http
    .createServer((q, r) => {
      let f = path.join(root, decodeURIComponent(q.url.split('?')[0]));
      if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
      if (!f.startsWith(root) || !fs.existsSync(f)) {
        r.writeHead(404);
        return r.end();
      }
      r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(r);
    })
    .listen(port, '127.0.0.1', () => console.log(`ready: ${url} (files, read-only)`));
}
