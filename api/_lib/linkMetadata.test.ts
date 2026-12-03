import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { gzipSync } from 'node:zlib';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { fetchPageMetadata, isBlockedAddress, parseMetadata, parsePublicUrl } from './linkMetadata';

let server: http.Server;
let base = '';
const HTML = '<html><head><title>Judul &amp; lain</title><meta property="og:description" content="Isi &#39;singkat&#39;">'
  + '<meta content="/cover.png" property="og:image"></head><body></body></html>';

beforeAll(async () => {
  server = http.createServer((req, res) => {
    if (req.url === '/redirect-internal') return res.writeHead(302, { location: 'http://169.254.169.254/latest' }).end();
    if (req.url === '/json') return res.writeHead(200, { 'content-type': 'application/json' }).end('{}');
    if (req.url === '/missing') return res.writeHead(404).end();
    if (req.url === '/slow') return;
    res.writeHead(200, { 'content-type': 'text/html', 'content-encoding': 'gzip' }).end(gzipSync(HTML));
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => { server.closeAllConnections(); server.close(); });

// Lets the test reach its own server; every other internal range stays blocked.
const local = { isBlocked: (a: string) => a !== '127.0.0.1' && isBlockedAddress(a), allowAnyPort: true };

describe('address guard', () => {
  it('blocks internal and special ranges, including IPv6 forms', () => {
    for (const a of ['127.0.0.1', '10.1.2.3', '172.16.0.1', '192.168.1.1', '169.254.169.254', '100.64.0.1', '0.0.0.0',
      '::1', '::', '::ffff:127.0.0.1', 'fd00::1', 'fe80::1', '64:ff9b::7f00:1', 'not-an-ip']) {
      expect(isBlockedAddress(a), a).toBe(true);
    }
    for (const a of ['8.8.8.8', '93.184.215.14', '2606:4700:4700::1111']) expect(isBlockedAddress(a), a).toBe(false);
  });

  it('rejects non-public URLs before any request', () => {
    for (const url of ['file:///etc/passwd', 'http://localhost/', 'http://2130706433/', 'http://[::1]/',
      'http://user:pass@example.com/', 'http://example.com:8080/', 'http://db.internal/', 'bukan url']) {
      expect(() => parsePublicUrl(url), url).toThrow('blocked');
    }
    expect(parsePublicUrl('https://example.com/a').hostname).toBe('example.com');
  });
});

describe('fetchPageMetadata', () => {
  it('reads title, description and thumbnail from a compressed page', async () => {
    const meta = await fetchPageMetadata(`${base}/page`, local);
    expect(meta).toEqual({ title: 'Judul & lain', description: "Isi 'singkat'", thumbnail: `${base}/cover.png`, source: '127.0.0.1' });
  });

  it('refuses a hostname that resolves to an internal address', async () => {
    // "localhost." slips past the literal checks, so only the lookup guard can stop it.
    await expect(fetchPageMetadata(`${base.replace('127.0.0.1', 'localhost.')}/page`, { allowAnyPort: true })).rejects.toMatchObject({ code: 'blocked' });
  });

  it('re-checks every redirect', async () => {
    await expect(fetchPageMetadata(`${base}/redirect-internal`, local)).rejects.toMatchObject({ code: 'blocked' });
  });

  it('reports non-HTML, HTTP errors and timeouts', async () => {
    await expect(fetchPageMetadata(`${base}/json`, local)).rejects.toMatchObject({ code: 'not_html' });
    await expect(fetchPageMetadata(`${base}/missing`, local)).rejects.toMatchObject({ code: 'http', status: 404 });
    await expect(fetchPageMetadata(`${base}/slow`, { ...local, timeoutMs: 200 })).rejects.toMatchObject({ code: 'timeout' });
  });

  it('ignores a non-http thumbnail', () => {
    expect(parseMetadata('<meta property="og:image" content="javascript:alert(1)">', new URL('https://example.com')).thumbnail).toBeUndefined();
  });
});
