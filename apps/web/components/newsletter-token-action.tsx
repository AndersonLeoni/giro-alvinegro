'use client';

import { useState } from 'react';

export function NewsletterTokenAction({ token, action }: { token: string; action: 'confirm' | 'unsubscribe' }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const label = action === 'confirm' ? 'Confirmar inscrição' : 'Cancelar inscrição';

  async function run() {
    setBusy(true); setMessage('');
    try {
      const response = await fetch(`/api/newsletter/${action}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token }), cache: 'no-store' });
      const payload = await response.json().catch(() => ({})) as { error?: { message?: string } | string };
      if (!response.ok) throw new Error(typeof payload.error === 'object' ? payload.error?.message : payload.error ?? 'A solicitação não foi concluída.');
      setMessage(action === 'confirm' ? 'E-mail confirmado. A inscrição do Giro Alvinegro está ativa.' : 'Inscrição cancelada. Você não receberá novas edições.');
    } catch (reason) { setMessage(reason instanceof Error ? reason.message : 'A solicitação não foi concluída.'); }
    finally { setBusy(false); }
  }

  return <div className="newsletter-token-action"><button className="button button-dark" type="button" onClick={() => void run()} disabled={busy || !token}>{busy ? 'Processando…' : label}<span aria-hidden="true">↗</span></button>{message && <p role="status">{message}</p>}</div>;
}
