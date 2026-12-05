import Link from 'next/link';

const navigation = [
  { label: 'Últimas', href: '/noticias' },
  { label: 'Mercado', href: '/categoria/mercado-da-bola' },
  { label: 'Jogos', href: '/categoria/jogos' },
  { label: 'Bastidores', href: '/categoria/bastidores' },
  { label: 'Feminino', href: '/categoria/futebol-feminino' },
];

export function SiteHeader() {
  return (
    <>
      <a className="skip-link" href="#conteudo">
        Pular para o conteúdo
      </a>
      <div className="topline">
        <div className="site-container topline-inner">
          <span>INFORMAÇÃO ALVINEGRA, COM CONTEXTO</span>
          <span className="topline-note">Projeto independente · Sem vínculo oficial</span>
        </div>
      </div>
      <header className="site-header">
        <div className="site-container header-main">
          <Link className="brand" href="/" aria-label="Giro Alvinegro — início">
            <span className="brand-symbol" aria-hidden="true">
              <span>G</span>
              <i />
            </span>
            <span className="brand-wordmark">
              <strong>GIRO</strong>
              <span>ALVINEGRO</span>
            </span>
          </Link>
          <p className="brand-tagline">Tudo sobre o Timão.<br />Em um só lugar.</p>
          <Link className="header-cta" href="/noticias">
            <span>Explorar o portal</span>
            <span aria-hidden="true">↗</span>
          </Link>
        </div>
        <nav className="navigation" aria-label="Navegação principal">
          <div className="site-container navigation-inner">
            <Link className="nav-home" href="/" aria-label="Página inicial">GA<span>.</span></Link>
            {navigation.map((item) => (
              <Link className="nav-link" href={item.href} key={item.href}>
                {item.label}
              </Link>
            ))}
            <Link className="nav-all" href="/#editorias">
              Todas as editorias <span aria-hidden="true">＋</span>
            </Link>
          </div>
        </nav>
      </header>
    </>
  );
}
