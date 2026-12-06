import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

test('local launcher serves the app and handles ordinary HTTP requests', async t => {
  t.mock.method(console, 'log', () => {});
  process.env.HOST = '127.0.0.1';
  process.env.PORT = '0';
  const { server } = await import('../../../server.mjs');
  t.after(async () => {
    const done = new Promise((resolve, reject) => {
      server.close(error => error ? reject(error) : resolve());
    });
    server.closeAllConnections();
    await done;
  });
  if (!server.listening) await once(server, 'listening');
  const { address, port } = server.address();
  assert.equal(address, '127.0.0.1');
  const request = (route, init = {}) => fetch(
    `http://${address}:${port}${route}`,
    { ...init, signal: AbortSignal.timeout(5000) },
  );

  const page = await request('/');
  assert.equal(page.status, 200);
  assert.equal(page.headers.get('content-type'), 'text/html; charset=utf-8');
  assert.equal(page.headers.get('cache-control'), 'no-store');
  assert.equal(page.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(await page.text(), await readFile(new URL('../../../index.html', import.meta.url), 'utf8'));

  const head = await request('/src/app.js', { method: 'HEAD' });
  assert.equal(head.status, 200);
  assert.equal(head.headers.get('content-type'), 'text/javascript; charset=utf-8');
  assert.equal(await head.text(), '');

  const license = await request('/LICENSE');
  assert.equal(license.status, 200);
  assert.equal(license.headers.get('content-type'), 'application/octet-stream');
  assert.equal(await license.text(), await readFile(new URL('../../../LICENSE', import.meta.url), 'utf8'));

  const post = await request('/', { method: 'POST' });
  assert.equal(post.status, 405);
  assert.equal(post.headers.get('allow'), 'GET, HEAD');
  assert.equal(await post.text(), '');

  const missing = await request('/missing-page.html');
  assert.equal(missing.status, 404);
  assert.equal(await missing.text(), 'Not found');
});
