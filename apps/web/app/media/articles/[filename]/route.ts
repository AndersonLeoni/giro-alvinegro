const apiBaseUrl = (process.env.INTERNAL_API_URL ?? 'http://localhost:4000').replace(/\/$/, '');

export async function GET(_request: Request, context: { params: Promise<{ filename: string }> }) {
  const { filename } = await context.params;
  if (!/^[a-f0-9-]{36}\.png$/.test(filename)) return new Response('Imagem não encontrada.', { status: 404 });
  try {
    const upstream = await fetch(`${apiBaseUrl}/api/v1/media/articles/${encodeURIComponent(filename)}`, {
      cache: 'force-cache',
      signal: AbortSignal.timeout(10_000),
    });
    if (!upstream.ok || !upstream.body) return new Response('Imagem não encontrada.', { status: upstream.status === 404 ? 404 : 503 });
    return new Response(upstream.body, {
      status: 200,
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': upstream.headers.get('Cache-Control') ?? 'public, max-age=86400, immutable',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return new Response('Imagem temporariamente indisponível.', { status: 503 });
  }
}
