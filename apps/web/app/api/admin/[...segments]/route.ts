import { cookies } from 'next/headers';

const sessionCookie = 'ga_admin_session';
const apiBaseUrl = (process.env.INTERNAL_API_URL ?? 'http://localhost:4000').replace(/\/$/, '');
const allowedMethods = new Set(['GET', 'POST', 'PATCH', 'DELETE']);

function sameOrigin(request: Request) {
  const origin = request.headers.get('origin');
  if (!origin) return false;

  try {
    const originUrl = new URL(origin);
    const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
    const requestHost = request.headers.get('host') || forwardedHost || new URL(request.url).host;
    const forwardedProto = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim();
    const requestProtocol = forwardedProto ? `${forwardedProto}:` : new URL(request.url).protocol;
    return originUrl.host === requestHost.toLowerCase() && originUrl.protocol === requestProtocol;
  } catch {
    return false;
  }
}

function jsonError(status: number, message: string) {
  return Response.json({ error: { message } }, { status, headers: { 'Cache-Control': 'no-store' } });
}

async function handle(request: Request, segments: string[]) {
  if (!allowedMethods.has(request.method)) return jsonError(405, 'Método não permitido');
  if (request.method !== 'GET' && !sameOrigin(request)) return jsonError(403, 'Origem inválida');
  if (!segments.length || segments.some((segment) => !/^[a-zA-Z0-9_-]+$/.test(segment))) return jsonError(404, 'Rota administrativa não encontrada');

  const path = segments.join('/');
  const cookieStore = await cookies();

  if (path === 'auth/login' && request.method === 'POST') {
    let body: unknown;
    try { body = await request.json(); } catch { return jsonError(400, 'Informe e-mail e senha'); }
    let upstream: Response;
    try {
      upstream = await fetch(`${apiBaseUrl}/api/v1/admin/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        cache: 'no-store',
        signal: AbortSignal.timeout(15_000),
      });
    } catch {
      return jsonError(503, 'Não foi possível conectar à API. Confira se ela está em execução.');
    }
    const payload = await upstream.json().catch(() => null) as { accessToken?: string; tokenType?: string; expiresIn?: number; user?: unknown; error?: { message?: string } } | null;
    if (!upstream.ok || !payload?.accessToken) return jsonError(upstream.status, payload?.error?.message ?? 'Não foi possível iniciar a sessão.');

    cookieStore.set(sessionCookie, payload.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/api/admin',
      maxAge: Math.min(payload.expiresIn ?? 900, 900),
    });
    return Response.json({ user: payload.user, expiresIn: payload.expiresIn ?? 900 }, { headers: { 'Cache-Control': 'no-store' } });
  }

  if (path === 'auth/logout' && request.method === 'POST') {
    cookieStore.set(sessionCookie, '', { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/api/admin', maxAge: 0 });
    return Response.json({ data: { ok: true } }, { headers: { 'Cache-Control': 'no-store' } });
  }

  const token = cookieStore.get(sessionCookie)?.value;
  if (!token) return jsonError(401, 'Sua sessão encerrou. Entre novamente.');

  const requestUrl = new URL(request.url);
  const target = `${apiBaseUrl}/api/v1/admin/${path}${requestUrl.search}`;
  const headers = new Headers({ Authorization: `Bearer ${token}`, Accept: 'application/json' });
  for (const name of ['Content-Type', 'If-Match', 'Idempotency-Key']) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  let upstream: Response;
  try {
    upstream = await fetch(target, {
      method: request.method,
      headers,
      ...(request.method === 'GET' ? {} : { body: await request.text() }),
      cache: 'no-store',
      signal: AbortSignal.timeout(10 * 60_000),
    });
  } catch {
    return jsonError(503, 'A API não respondeu. Tente novamente em instantes.');
  }

  const responseHeaders = new Headers({ 'Cache-Control': 'no-store' });
  for (const name of ['Content-Type', 'ETag']) {
    const value = upstream.headers.get(name);
    if (value) responseHeaders.set(name, value);
  }
  if (upstream.status === 401) cookieStore.set(sessionCookie, '', { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/api/admin', maxAge: 0 });
  if (!upstream.ok) {
    const payload = await upstream.json().catch(() => null) as { error?: { code?: string; message?: string; requestId?: string; details?: unknown } | string; message?: string; code?: string } | null;
    const upstreamError = typeof payload?.error === 'object' && payload.error !== null ? payload.error : null;
    const message = upstreamError?.message
      ?? payload?.message
      ?? (typeof payload?.error === 'string' ? payload.error : null)
      ?? `A solicitação falhou (${upstream.status}).`;
    return Response.json({ error: { code: upstreamError?.code ?? payload?.code, message, requestId: upstreamError?.requestId, details: upstreamError?.details } }, { status: upstream.status, headers: responseHeaders });
  }
  return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
}

type RouteContext = { params: Promise<{ segments: string[] }> };

export async function GET(request: Request, context: RouteContext) {
  return handle(request, (await context.params).segments);
}

export async function POST(request: Request, context: RouteContext) {
  return handle(request, (await context.params).segments);
}

export async function PATCH(request: Request, context: RouteContext) {
  return handle(request, (await context.params).segments);
}

export async function DELETE(request: Request, context: RouteContext) {
  return handle(request, (await context.params).segments);
}
