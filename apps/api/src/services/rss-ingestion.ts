import { lookup } from 'node:dns/promises';
import { createHash } from 'node:crypto';
import { request as httpRequest } from 'node:http';
import { request as httpsRequest } from 'node:https';
import { isIP } from 'node:net';
import { prisma } from '@giro-alvinegro/database';
import { ApiError } from '../lib/errors.js';

const MAX_FEED_BYTES = 2 * 1024 * 1024;
const MAX_FEED_ITEMS = 200;
const activeFetches = new Set<string>();

type FeedItem = { title: string; url: string; publishedAt: Date | null; author: string | null; excerpt: string | null };

function isPublicAddress(address: string) {
  const family = isIP(address);
  if (family === 4) {
    const octets = address.split('.').map(Number);
    const [a, b, c] = octets;
    return !(
      a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && (b === 0 || b === 168) ) ||
      (a === 192 && b === 0 && c === 2) ||
      (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) ||
      (a === 203 && b === 0 && c === 113)
    );
  }
  return false;
}

function isPublicIpv6(address: string) {
  const normalized = address.toLowerCase();
  const groups = normalized.split(':');
  const first = Number.parseInt(groups[0] || '0', 16);
  const second = Number.parseInt(groups[1] || '0', 16);
  const reserved = (first === 0x2001 && [0, 0x0db8].includes(second)) || first === 0x2002 || first === 0x3fff;
  return first >= 0x2000 && first <= 0x3fff && !reserved;
}

async function assertPublicHttpUrl(value: string) {
  let url: URL;
  try { url = new URL(value); } catch { throw new Error('INVALID_FEED_URL'); }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.port && !['80', '443'].includes(url.port)) {
    throw new Error('BLOCKED_FEED_URL');
  }

  const host = url.hostname.replace(/^\[|\]$/g, '');
  const literalFamily = isIP(host);
  const addresses = literalFamily ? [{ address: host, family: literalFamily }] : await lookup(host, { all: true, verbatim: true });
  if (!addresses.length || addresses.some(({ address }) => {
    const family = isIP(address);
    return family === 4 ? !isPublicAddress(address) : family !== 6 || !isPublicIpv6(address);
  })) throw new Error('BLOCKED_FEED_HOST');

  return { url, addresses };
}

function decodeXml(value: string) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#x([\da-f]+);/gi, (_match, hex: string) => String.fromCodePoint(Number.parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_match, decimal: string) => String.fromCodePoint(Number.parseInt(decimal, 10)))
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"').replace(/&apos;/gi, "'")
    .replace(/\s+/g, ' ').trim();
}

function tagValue(xml: string, name: string) {
  const escaped = name.replace(':', '(?::|:)');
  const match = new RegExp(`<(?:(?:[\\w.-]+):)?${escaped}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/(?:[\\w.-]+:)?${name.split(':').at(-1)}\\s*>`, 'i').exec(xml);
  return match ? decodeXml(match[1]) : '';
}

function canonicalize(value: string, baseUrl: string) {
  try {
    const url = new URL(value, baseUrl);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return null;
    url.hash = '';
    for (const key of [...url.searchParams.keys()]) {
      if (/^(utm_.+|fbclid|gclid|mc_cid|mc_eid)$/i.test(key)) url.searchParams.delete(key);
    }
    return url.toString();
  } catch { return null; }
}

function parseFeed(xml: string, feedUrl: string): FeedItem[] {
  if (/<!DOCTYPE|<!ENTITY/i.test(xml)) throw new Error('UNSAFE_XML');
  const blocks = [...xml.matchAll(/<(item|entry)(?:\s[^>]*)?>([\s\S]*?)<\/\1\s*>/gi)].slice(0, MAX_FEED_ITEMS);
  const items: FeedItem[] = [];
  for (const [, kind, block] of blocks) {
    const title = tagValue(block, 'title').slice(0, 500);
    const rawLink = kind.toLowerCase() === 'entry'
      ? ([...block.matchAll(/<link\b([^>]*)\/?\s*>/gi)].map(([, attributes]) => ({
        attributes,
        href: /\bhref\s*=\s*["']([^"']+)["']/i.exec(attributes)?.[1] ?? '',
      })).find(({ attributes }) => !/\brel\s*=\s*["'](self|enclosure|related)["']/i.test(attributes))?.href ?? tagValue(block, 'link'))
      : tagValue(block, 'link');
    const url = canonicalize(rawLink, feedUrl);
    if (!title || !url) continue;

    const dateText = tagValue(block, 'pubDate') || tagValue(block, 'published') || tagValue(block, 'updated') || tagValue(block, 'date');
    const timestamp = dateText ? Date.parse(dateText) : NaN;
    const author = (tagValue(block, 'author') || tagValue(block, 'creator') || tagValue(block, 'name')).slice(0, 200) || null;
    const excerpt = (tagValue(block, 'description') || tagValue(block, 'summary') || tagValue(block, 'content:encoded')).slice(0, 280) || null;
    items.push({ title, url, publishedAt: Number.isFinite(timestamp) ? new Date(timestamp) : null, author, excerpt });
  }
  return items;
}

async function downloadFeed(feedUrl: string) {
  let currentUrl = feedUrl;
  for (let redirect = 0; redirect <= 3; redirect += 1) {
    const { url: parsed, addresses } = await assertPublicHttpUrl(currentUrl);
    const requester = parsed.protocol === 'https:' ? httpsRequest : httpRequest;
    try {
      const response = await new Promise<{ status: number; contentType: string; location: string | null; xml: string }>((resolve, reject) => {
        const timeout = setTimeout(() => request.destroy(new Error('UPSTREAM_TIMEOUT')), 10_000);
        const request = requester(parsed, {
          headers: {
            accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9',
            'accept-encoding': 'identity',
            'user-agent': 'GiroAlvinegroBot/1.0 (+https://github.com/AndersonLeoni/giro-alvinegro; RSS reader)',
          },
          lookup: ((_hostname: string, options: import('node:dns').LookupOptions, callback: (error: NodeJS.ErrnoException | null, address: string | import('node:dns').LookupAddress[], family?: number) => void) => {
            if (options.all) callback(null, addresses);
            else callback(null, addresses[0].address, addresses[0].family);
          }),
        }, (incoming) => {
          const status = incoming.statusCode ?? 502;
          const location = incoming.headers.location ?? null;
          const contentType = incoming.headers['content-type'] ?? '';
          if ([301, 302, 303, 307, 308].includes(status)) {
            incoming.resume();
            resolve({ status, contentType: '', location, xml: '' });
            return;
          }
          if (status < 200 || status >= 300) {
            incoming.resume();
            resolve({ status, contentType: '', location: null, xml: '' });
            return;
          }
          const declared = Number(incoming.headers['content-length'] ?? '0');
          if (declared > MAX_FEED_BYTES) {
            request.destroy(new Error('FEED_TOO_LARGE'));
            return;
          }
          const chunks: Buffer[] = [];
          let size = 0;
          incoming.on('data', (chunk: Buffer) => {
            size += chunk.byteLength;
            if (size > MAX_FEED_BYTES) { request.destroy(new Error('FEED_TOO_LARGE')); return; }
            chunks.push(chunk);
          });
          incoming.on('end', () => resolve({ status, contentType: Array.isArray(contentType) ? contentType[0] : contentType, location: null, xml: Buffer.concat(chunks).toString('utf8') }));
          incoming.on('error', reject);
        });
        request.on('error', reject);
        request.on('close', () => clearTimeout(timeout));
        request.end();
      });

      if ([301, 302, 303, 307, 308].includes(response.status)) {
        if (redirect === 3) throw new Error('TOO_MANY_REDIRECTS');
        if (!response.location) throw new Error('INVALID_REDIRECT');
        currentUrl = new URL(response.location, parsed).toString();
        continue;
      }
      if (response.status < 200 || response.status >= 300) throw new Error(response.status === 429 ? 'UPSTREAM_RATE_LIMITED' : 'UPSTREAM_HTTP_ERROR');
      const type = response.contentType.toLowerCase();
      if (!/(xml|rss|atom|text\/plain)/.test(type)) throw new Error('UNSUPPORTED_FEED_TYPE');
      return { xml: response.xml, finalUrl: parsed.toString() };
    } catch (error) { throw error; }
  }
  throw new Error('TOO_MANY_REDIRECTS');
}

function errorCode(error: unknown) {
  if (error instanceof Error && /^[A-Z_]+$/.test(error.message)) return error.message;
  if (error instanceof Error && error.name === 'AbortError') return 'UPSTREAM_TIMEOUT';
  return 'UPSTREAM_UNAVAILABLE';
}

export async function ingestRssSource(sourceId: string, idempotencyKey: string) {
  const previous = await prisma.sourceFetch.findUnique({ where: { idempotencyKey } });
  if (previous) {
    if (previous.sourceId !== sourceId) throw new ApiError(409, 'IDEMPOTENCY_KEY_REUSED', 'A chave já foi usada para outra fonte');
    return { fetchId: previous.id, status: previous.status, found: previous.recordsFound, repeated: true, errorCode: previous.errorCode };
  }
  if (activeFetches.has(sourceId)) throw new ApiError(409, 'FETCH_IN_PROGRESS', 'Já existe uma coleta em andamento para esta fonte');

  const source = await prisma.source.findUnique({ where: { id: sourceId } });
  if (!source) throw new ApiError(404, 'NOT_FOUND', 'Fonte não encontrada');
  if (!source.isActive) throw new ApiError(409, 'SOURCE_INACTIVE', 'Ative a fonte antes de solicitar uma coleta');
  if (source.type !== 'RSS') throw new ApiError(409, 'UNSUPPORTED_SOURCE_TYPE', 'Nesta fase, somente fontes RSS são coletadas');

  const fetchRecord = await prisma.sourceFetch.create({ data: { sourceId, idempotencyKey, status: 'RUNNING' } });
  activeFetches.add(sourceId);
  try {
    const { xml, finalUrl } = await downloadFeed(source.baseUrl);
    const items = parseFeed(xml, finalUrl);
    const fetchedAt = new Date();
    const result = await prisma.rawArticle.createMany({
      data: items.map((item) => ({
        sourceId,
        sourceUrl: item.url,
        canonicalUrl: item.url,
        title: item.title,
        author: item.author,
        publishedAt: item.publishedAt,
        fetchedAt,
        contentExcerpt: item.excerpt,
        contentHash: createHash('sha256').update(`${item.url}\n${item.title.toLocaleLowerCase('pt-BR')}`).digest('hex'),
        status: 'DISCOVERED' as const,
      })),
      skipDuplicates: true,
    });
    const updated = await prisma.$transaction(async (transaction) => {
      await transaction.source.update({ where: { id: sourceId }, data: { lastFetchedAt: fetchedAt } });
      return transaction.sourceFetch.update({ where: { id: fetchRecord.id }, data: { status: 'SUCCEEDED', finishedAt: fetchedAt, recordsFound: result.count } });
    });
    return { fetchId: updated.id, status: updated.status, found: updated.recordsFound, repeated: false, errorCode: null };
  } catch (error) {
    const failedAt = new Date();
    const code = errorCode(error);
    await prisma.$transaction([
      prisma.source.update({ where: { id: sourceId }, data: { lastFetchedAt: failedAt } }),
      prisma.sourceFetch.update({ where: { id: fetchRecord.id }, data: { status: 'FAILED', finishedAt: failedAt, errorCode: code, errorSummary: 'A coleta RSS falhou; verifique o endereço e a disponibilidade do provedor.' } }),
    ]);
    return { fetchId: fetchRecord.id, status: 'FAILED' as const, found: 0, repeated: false, errorCode: code };
  } finally {
    activeFetches.delete(sourceId);
  }
}

export async function pollDueRssSources() {
  const sources = await prisma.source.findMany({
    where: { isActive: true, type: 'RSS', OR: [{ lastFetchedAt: null }, { lastFetchedAt: { lte: new Date(Date.now() - 60_000) } }] },
    orderBy: { lastFetchedAt: 'asc' }, take: 5, select: { id: true, fetchIntervalMinutes: true, lastFetchedAt: true },
  });
  const now = Date.now();
  for (const source of sources) {
    if (activeFetches.has(source.id)) continue;
    const recentAttempts = await prisma.sourceFetch.findMany({ where: { sourceId: source.id }, orderBy: { startedAt: 'desc' }, take: 4, select: { status: true } });
    const consecutiveFailures = recentAttempts.findIndex(({ status }) => status !== 'FAILED');
    const failureCount = consecutiveFailures === -1 ? recentAttempts.length : consecutiveFailures;
    const backoff = Math.min(source.fetchIntervalMinutes * 60_000 * 2 ** Math.max(0, failureCount - 1), 6 * 60 * 60_000);
    if (source.lastFetchedAt && now - source.lastFetchedAt.getTime() < backoff) continue;
    const bucket = Math.floor(now / (source.fetchIntervalMinutes * 60_000));
    try { await ingestRssSource(source.id, `schedule:${source.id}:${bucket}`); } catch { /* a later tick will retry */ }
  }
}
