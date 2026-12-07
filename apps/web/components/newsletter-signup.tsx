'use client';

import { useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';

export function NewsletterSignup() {
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setMessage(''); setError('');
    try {
      const response = await fetch('/api/newsletter/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, consent }), cache: 'no-store' });
      const payload = await response.json().catch(() => ({})) as { error?: { message?: string } | string };
      if (!response.ok) throw new Error(typeof payload.error === 'object' ? payload.error?.message : payload.error ?? 'Não foi possível realizar a inscrição.');
      setEmail('');
      setMessage('Se o envio estiver configurado, você receberá um e-mail para confirmar a inscrição.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível realizar a inscrição.');
    } finally { setBusy(false); }
  }

  return (
    <section className="newsletter-signup" aria-labelledby="newsletter-heading">
      <div><p className="eyebrow eyebrow-red">GIRO ALVINEGRO · RESUMO DO TIMÃO</p><h2 id="newsletter-heading">O giro do Timão chega no seu e-mail.</h2><p>Resumo editorial com links para as matérias e fontes consultadas.</p></div>
      <form onSubmit={submit}>
        <label htmlFor="newsletter-email">Seu e-mail</label>
        <div className="newsletter-input-row"><input id="newsletter-email" type="email" autoComplete="email" maxLength={320} required value={email} onChange={(event) => setEmail(event.target.value)} /><button type="submit" disabled={busy || !consent}>{busy ? 'Enviando…' : 'Quero receber'}</button></div>
        <label className="newsletter-consent"><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} required /><span>Concordo em receber a newsletter do Giro Alvinegro e li a <Link href="/privacidade">política de privacidade</Link>. Posso cancelar a inscrição a qualquer momento.</span></label>
        {message && <p role="status" className="newsletter-feedback">{message}</p>}
        {error && <p role="alert" className="newsletter-feedback newsletter-feedback-error">{error}</p>}
      </form>
    </section>
  );
}
