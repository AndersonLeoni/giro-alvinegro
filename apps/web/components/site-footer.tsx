import Link from 'next/link';
import { NewsletterSignup } from './newsletter-signup';

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-container footer-newsletter"><NewsletterSignup /></div>
      <div className="site-container footer-main">
        <Link className="brand footer-brand" href="/" aria-label="Giro Alvinegro — início">
          <span className="brand-symbol" aria-hidden="true"><span>G</span><i /></span>
          <span className="brand-wordmark"><strong>GIRO</strong><span>ALVINEGRO</span></span>
        </Link>
        <p className="footer-promise">Tudo sobre o Timão.<br /><span>Em um só lugar.</span></p>
        <p className="footer-disclaimer">
          O Giro Alvinegro é um projeto editorial independente e não possui vínculo oficial com o Sport Club Corinthians Paulista.
        </p>
      </div>
      <div className="footer-bottom">
        <div className="site-container footer-bottom-inner">
          <span>© {new Date().getFullYear()} Giro Alvinegro</span>
          <span>Feito para quem vive o Timão.</span>
          <Link href="/admin">Área editorial <span aria-hidden="true">↗</span></Link>
          <Link href="/sobre">Sobre o projeto <span aria-hidden="true">↗</span></Link>
          <Link href="/politica-editorial">Política editorial <span aria-hidden="true">↗</span></Link>
          <Link href="/privacidade">Privacidade <span aria-hidden="true">↗</span></Link>
        </div>
      </div>
    </footer>
  );
}
