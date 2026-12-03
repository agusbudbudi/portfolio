// Fetches a user-supplied URL and reads its <head> meta tags. Shared by the
// portfolio article card and the community link preview.
//
// SSRF guard: the address is checked in the socket's own DNS lookup, so the
// address that passes the check is the one connected to (a hostname that
// resolves to an internal IP, or re-resolves between check and connect, can't
// slip through). Every redirect hop goes through the same path.
import { lookup as dnsLookup, type LookupAddress } from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import { BlockList, isIP, type LookupFunction } from 'node:net';
import type { Readable } from 'node:stream';
import { createBrotliDecompress, createGunzip, createInflate } from 'node:zlib';

const TIMEOUT_MS = 8000;
const MAX_HEAD_BYTES = 1024 * 1024; // reading stops at </head>; this caps a huge or endless response
const MAX_REDIRECTS = 5;

// Two lists on purpose: BlockList treats IPv4 as IPv4-mapped IPv6, so mixing
// ::ffff:0:0/96 with the IPv4 rules would block every IPv4 address.
const blockedV4 = new BlockList();
for (const [net, prefix] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12],
  ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15],
  ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4],
] as const) blockedV4.addSubnet(net, prefix, 'ipv4');

const blockedV6 = new BlockList();
for (const [net, prefix] of [
  ['::', 96], ['::ffff:0:0', 96], ['64:ff9b::', 96], ['64:ff9b:1::', 48], ['100::', 64], ['2001::', 32],
  ['2001:db8::', 32], ['2002::', 16], ['fc00::', 7], ['fe80::', 10], ['fec0::', 10], ['ff00::', 8],
] as const) blockedV6.addSubnet(net, prefix, 'ipv6');

export function isBlockedAddress(address: string): boolean {
  const family = isIP(address);
  if (family === 4) return blockedV4.check(address, 'ipv4');
  if (family === 6) return blockedV6.check(address, 'ipv6');
  return true; // not an address we understand
}

export type LinkErrorCode = 'blocked' | 'timeout' | 'http' | 'not_html' | 'failed';

export class LinkError extends Error {
  code: LinkErrorCode;
  status?: number;
  constructor(code: LinkErrorCode, status?: number) {
    super(code);
    this.name = 'LinkError';
    this.code = code;
    this.status = status;
  }
}

export interface FetchOptions {
  /** Replaced in tests only, to reach a local server. */
  isBlocked?: (address: string) => boolean;
  allowAnyPort?: boolean;
  timeoutMs?: number;
}

/** Syntax-level checks: http(s), no credentials, default port, no internal literal. */
export function parsePublicUrl(raw: string, options: FetchOptions = {}): URL {
  const isBlocked = options.isBlocked ?? isBlockedAddress;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new LinkError('blocked');
  }
  const host = url.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (
    (url.protocol !== 'http:' && url.protocol !== 'https:') ||
    url.username || url.password ||
    (url.port && !options.allowAnyPort) ||
    (isIP(host) ? isBlocked(host) : host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal'))
  ) {
    throw new LinkError('blocked');
  }
  return url;
}

function guardedLookup(isBlocked: (address: string) => boolean): LookupFunction {
  return (hostname, options, callback) => {
    dnsLookup(hostname, { ...options, all: true }, (err, result) => {
      const addresses = result as LookupAddress[];
      if (err) return callback(err, '', 4);
      if (!addresses.length || addresses.some((a) => isBlocked(a.address))) return callback(new LinkError('blocked'), '', 4);
      if (options.all) return (callback as unknown as (e: null, a: LookupAddress[]) => void)(null, addresses);
      callback(null, addresses[0].address, addresses[0].family);
    });
  };
}

function request(url: URL, signal: AbortSignal, options: FetchOptions): Promise<http.IncomingMessage> {
  return new Promise((resolve, reject) => {
    const transport = url.protocol === 'https:' ? https : http;
    const req = transport.get(
      url,
      {
        signal,
        // YouTube's response headers exceed Node's 16 KB default.
        maxHeaderSize: 64 * 1024,
        lookup: guardedLookup(options.isBlocked ?? isBlockedAddress),
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; MentorQABot/1.0; +https://www.mentorqa.com)',
          Accept: 'text/html,application/xhtml+xml',
          'Accept-Encoding': 'gzip, deflate, br',
        },
      },
      resolve,
    );
    req.on('error', reject);
  });
}

function decoded(res: http.IncomingMessage): Readable {
  const encoding = res.headers['content-encoding'];
  const unzip = encoding === 'gzip' ? createGunzip() : encoding === 'br' ? createBrotliDecompress() : encoding === 'deflate' ? createInflate() : null;
  if (!unzip) return res;
  res.on('error', (err) => unzip.destroy(err));
  return res.pipe(unzip);
}

async function readHead(res: http.IncomingMessage): Promise<string> {
  const decoder = new TextDecoder();
  let html = '';
  let received = 0;
  try {
    for await (const chunk of decoded(res)) {
      received += (chunk as Buffer).byteLength;
      html += decoder.decode(chunk as Buffer, { stream: true });
      if (received >= MAX_HEAD_BYTES || /<\/head>/i.test(html)) break;
    }
  } finally {
    res.destroy();
  }
  return html;
}

function decodeEntities(s: string): string {
  const named: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, entity: string) => {
    if (entity[0] !== '#') return named[entity.toLowerCase()] ?? whole;
    const code = entity[1].toLowerCase() === 'x' ? parseInt(entity.slice(2), 16) : Number(entity.slice(1));
    return code <= 0x10ffff ? String.fromCodePoint(code) : whole;
  });
}

function firstMatch(html: string, re: RegExp): string | undefined {
  const m = html.match(re);
  return m?.[1] ? decodeEntities(m[1].trim()) : undefined;
}

// <meta> attributes can appear in either order (property/name before or after content).
function metaContent(html: string, attr: 'property' | 'name', key: string): string | undefined {
  const re1 = new RegExp(`<meta[^>]+${attr}=["']${key}["'][^>]+content=(?:"([^"]*)"|'([^']*)')`, 'i');
  const re2 = new RegExp(`<meta[^>]+content=(?:"([^"]*)"|'([^']*)')[^>]+${attr}=["']${key}["']`, 'i');
  const m = html.match(re1) ?? html.match(re2);
  const value = m?.[1] ?? m?.[2];
  return value ? decodeEntities(value.trim()) : undefined;
}

export interface PageMetadata {
  title?: string;
  description?: string;
  thumbnail?: string;
  source: string;
}

export function parseMetadata(html: string, url: URL): PageMetadata {
  const title = metaContent(html, 'property', 'og:title') ?? firstMatch(html, /<title[^>]*>([^<]*)<\/title>/i);
  const description = metaContent(html, 'property', 'og:description') ?? metaContent(html, 'name', 'description');
  let thumbnail = metaContent(html, 'property', 'og:image');
  if (thumbnail) {
    try {
      const resolved = new URL(thumbnail, url);
      thumbnail = resolved.protocol === 'http:' || resolved.protocol === 'https:' ? resolved.toString() : undefined;
    } catch {
      thumbnail = undefined;
    }
  }
  const source = metaContent(html, 'property', 'og:site_name') ?? url.hostname.replace(/^www\./, '');
  return { title, description, thumbnail, source };
}

export async function fetchPageMetadata(raw: string, options: FetchOptions = {}): Promise<PageMetadata> {
  let url = parsePublicUrl(raw, options);
  const signal = AbortSignal.timeout(options.timeoutMs ?? TIMEOUT_MS);
  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const res = await request(url, signal, options);
      const status = res.statusCode ?? 0;
      if (status >= 300 && status < 400 && res.headers.location) {
        res.destroy();
        url = parsePublicUrl(new URL(res.headers.location, url).toString(), options);
        continue;
      }
      if (status < 200 || status >= 300) {
        res.destroy();
        throw new LinkError('http', status);
      }
      if (!/html/i.test(res.headers['content-type'] ?? '')) {
        res.destroy();
        throw new LinkError('not_html');
      }
      return parseMetadata(await readHead(res), url);
    }
    throw new LinkError('blocked'); // too many redirects
  } catch (err) {
    if (err instanceof LinkError) throw err;
    if (signal.aborted) throw new LinkError('timeout');
    throw new LinkError('failed');
  }
}
