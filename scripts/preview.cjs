'use strict';

// Keep this launcher fixed. UI checks run inside Chrome in preview-checks.js.
const { execFile } = require('node:child_process');
const { once } = require('node:events');
const { mkdtempSync, readFileSync, realpathSync, rmSync } = require('node:fs');
const http = require('node:http');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { promisify } = require('node:util');

const root = realpathSync(path.resolve(__dirname, '..'));
const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const types = {
  '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp',
  '.woff2': 'font/woff2'
};
const allowed = /^\/(?:index\.html|scripts\/preview-checks\.js|assets\/fonts\/PretendardVariable\.woff2|(?:assets\/(?:css|images|js)|data)\/[\w.-]+)$/;

function serve(req, res) {
  const origin = '127.0.0.1:' + req.socket.localPort;
  if (req.method !== 'GET' || req.headers.host !== origin) {
    res.writeHead(403).end();
    return;
  }
  res.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'");
  const url = req.url.split('?')[0];
  if (url === '/__preview__') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<!doctype html><link rel="icon" href="data:,"><pre id="result">WAIT</pre><script src="/scripts/preview-checks.js"></script>');
    return;
  }
  const file = url === '/' ? '/index.html' : url;
  const type = types[path.extname(file)];
  const filename = path.join(root, file);
  try {
    if (type && allowed.test(file) && realpathSync(filename) === filename) {
      const content = readFileSync(filename);
      res.writeHead(200, { 'Content-Type': type }).end(content);
      return;
    }
  } catch (error) {
    if (error.code !== 'ENOENT') console.error(error.message);
  }
  res.writeHead(404).end();
}

async function preview() {
  if (process.argv.length !== 2) throw new Error('이 명령은 실행 인수를 받지 않습니다.');
  const profile = mkdtempSync(path.join(tmpdir(), 'wordbank-chrome-'));
  const server = http.createServer(serve);
  const controller = new AbortController();
  const stop = () => controller.abort();
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const { stdout } = await promisify(execFile)(chrome, [
      '--headless', '--no-first-run', '--no-default-browser-check', '--disable-extensions',
      '--disable-sync', '--disable-background-networking', '--disable-component-update',
      '--user-data-dir=' + profile, '--virtual-time-budget=15000', '--dump-dom',
      'http://127.0.0.1:' + server.address().port + '/__preview__'
    ], { timeout: 30000, signal: controller.signal });
    const result = stdout.match(/<pre id="result">([^<]*)<\/pre>/)?.[1];
    if (!result?.startsWith('PASS ')) throw new Error(result || 'Chrome 검사 결과가 없습니다.');
    console.log(result);
  } finally {
    process.removeListener('SIGINT', stop);
    process.removeListener('SIGTERM', stop);
    server.close();
    server.closeAllConnections();
    rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
  }
}

preview().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
