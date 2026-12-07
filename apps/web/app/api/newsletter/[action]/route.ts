const apiBaseUrl = (process.env.INTERNAL_API_URL ?? 'http://localhost:4000').replace(/\/$/, '');
const allowedActions = new Set(['subscribe', 'confirm', 'unsubscribe']);

export async function POST(request: Request, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  if (!allowedActions.has(action)) return Response.json({ error: 'Ação inválida.' }, { status: 404 });
  const origin = request.headers.get('origin');
  const host = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim() ?? request.headers.get('host');
  try {
    if (!origin || !host || new URL(origin).host !== host.toLowerCase()) return Response.json({ error: 'Origem inválida.' }, { status: 403 });
  } catch {
    return Response.json({ error: 'Origem inválida.' }, { status: 403 });
  }
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') return Response.json({ error: 'Solicitação inválida.' }, { status: 400 });
  const upstream = await fetch(`${apiBaseUrl}/api/v1/newsletter/${action}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), cache: 'no-store', signal: AbortSignal.timeout(12_000),
  }).catch(() => null);
  if (!upstream) return Response.json({ error: 'Serviço de notícias indisponível.' }, { status: 503 });
  const payload = await upstream.json().catch(() => ({}));
  return Response.json(payload, { status: upstream.status, headers: { 'Cache-Control': 'no-store' } });
}
