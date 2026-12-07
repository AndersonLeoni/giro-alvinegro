'use client';

import { useState } from 'react';

type Format = 'og' | 'feed' | 'story';
type Channel = 'WHATSAPP' | 'INSTAGRAM' | 'TELEGRAM' | 'FACEBOOK' | 'X' | 'NATIVE' | 'COPY_LINK' | 'DOWNLOAD' | 'OTHER';
type ShareTargetChannel = 'WHATSAPP' | 'TELEGRAM' | 'FACEBOOK' | 'X';
const formatLabels: Record<Format, string> = { og: 'Horizontal', feed: 'Feed', story: 'Stories' };

export function ShareTools({ slug, title }: { slug: string; title: string }) {
  const [format, setFormat] = useState<Format>('og');
  const [notice, setNotice] = useState('');
  const articleUrl = typeof window === 'undefined' ? '' : `${window.location.origin}/noticia/${encodeURIComponent(slug)}`;
  const imageUrl = `/noticia/${encodeURIComponent(slug)}/share/${format}`;
  const track = (channel: Channel, eventType: 'BUTTON_CLICK' | 'PREVIEW' | 'IMAGE_DOWNLOAD' | 'NATIVE_SUCCESS' | 'LINK_COPY') => {
    void fetch('/api/share-event', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ articleSlug: slug, channel, eventType }), keepalive: true }).catch(() => undefined);
  };
  const trackedUrl = (channel: string) => {
    const url = new URL(articleUrl);
    url.searchParams.set('utm_source', channel);
    url.searchParams.set('utm_medium', 'social');
    url.searchParams.set('utm_campaign', 'share_card');
    url.searchParams.set('utm_content', `article_${slug}`);
    return url.toString();
  };

  async function selectFormat(next: Format) {
    setFormat(next);
    track('OTHER', 'PREVIEW');
  }

  async function share(channel: ShareTargetChannel) {
    track(channel, 'BUTTON_CLICK');
    const url = trackedUrl(channel.toLowerCase());
    const targets: Record<typeof channel, string> = {
      WHATSAPP: `https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`,
      TELEGRAM: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`,
      FACEBOOK: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
      X: `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`,
    };
    window.open(targets[channel], '_blank', 'noopener,noreferrer');
  }

  async function copyLink() {
    track('COPY_LINK', 'BUTTON_CLICK');
    try {
      await navigator.clipboard.writeText(trackedUrl('copy_link'));
      track('COPY_LINK', 'LINK_COPY');
      setNotice('Link da matéria copiado.');
    } catch {
      setNotice('O navegador bloqueou a cópia automática. Copie o endereço desta matéria pela barra do navegador.');
    }
  }

  async function nativeShare() {
    track('NATIVE', 'BUTTON_CLICK');
    if (!navigator.share) return copyLink();
    try {
      await navigator.share({ title, url: trackedUrl('native') });
      track('NATIVE', 'NATIVE_SUCCESS');
      setNotice('Compartilhamento iniciado no dispositivo.');
    } catch (error) {
      if (error instanceof Error && error.name !== 'AbortError') setNotice('Não foi possível abrir o compartilhamento nativo.');
    }
  }

  async function downloadImage() {
    track('DOWNLOAD', 'IMAGE_DOWNLOAD');
    const response = await fetch(imageUrl);
    if (!response.ok) { setNotice('Não foi possível gerar a arte.'); return; }
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = `giro-alvinegro-${slug}-${format}.png`;
    anchor.click();
    URL.revokeObjectURL(objectUrl);
    setNotice('Arte baixada. No Instagram, escolha a imagem e cole o link da matéria na legenda.');
  }

  return (
    <section className="share-tools" aria-labelledby="share-title">
      <div className="share-heading"><div><p className="eyebrow eyebrow-red">LEVE A NOTÍCIA ADIANTE</p><h2 id="share-title">Compartilhe esta matéria</h2></div><span aria-hidden="true">↗</span></div>
      <div className="share-format-tabs" role="group" aria-label="Formato da arte">
        {(Object.keys(formatLabels) as Format[]).map((item) => <button key={item} type="button" aria-pressed={format === item} onClick={() => void selectFormat(item)}>{formatLabels[item]}</button>)}
      </div>
      <div className={`share-preview share-preview-${format}`}><img src={imageUrl} alt={`Prévia da arte em formato ${formatLabels[format]} para ${title}`} /></div>
      <div className="share-actions">
        <button type="button" onClick={() => void share('WHATSAPP')}>WhatsApp</button>
        <button type="button" onClick={() => void share('TELEGRAM')}>Telegram</button>
        <button type="button" onClick={() => void share('FACEBOOK')}>Facebook</button>
        <button type="button" onClick={() => void share('X')}>X</button>
        <button type="button" onClick={() => void downloadImage()}>Baixar arte para Instagram</button>
        <button type="button" onClick={() => void copyLink()}>Copiar link</button>
        <button type="button" onClick={() => void nativeShare()}>Compartilhar pelo dispositivo</button>
      </div>
      {notice && <p className="share-notice" role="status">{notice}</p>}
    </section>
  );
}
