export default function HomePage() {
  return (
    <main className="min-h-screen bg-zinc-950 text-white">
      <header className="border-b border-white/10">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <a href="/" className="text-xl font-black tracking-tight" aria-label="Giro Alvinegro, início">
            GIRO <span className="text-red-500">ALVINEGRO</span>
          </a>
          <span className="rounded-full border border-white/15 px-3 py-1 text-xs text-zinc-300">
            PORTAL INDEPENDENTE
          </span>
        </div>
      </header>

      <section className="mx-auto flex max-w-6xl flex-col px-6 py-24 sm:py-36">
        <p className="mb-5 text-sm font-semibold uppercase tracking-[0.24em] text-red-400">
          Tudo sobre o Timão. Em um só lugar.
        </p>
        <h1 className="max-w-3xl text-4xl font-black leading-tight tracking-tight sm:text-6xl">
          O Giro Alvinegro está sendo preparado.
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-8 text-zinc-300">
          Estamos construindo um portal independente dedicado ao Corinthians, com compromisso com a origem e a qualidade da informação.
        </p>
        <div className="mt-10 flex items-center gap-3 text-sm text-zinc-400">
          <span className="h-2 w-2 rounded-full bg-amber-400" aria-hidden="true" />
          Base inicial preparada; conteúdo editorial ainda não conectado.
        </div>
      </section>

      <footer className="border-t border-white/10">
        <div className="mx-auto max-w-6xl px-6 py-6 text-xs leading-5 text-zinc-500">
          O Giro Alvinegro é um projeto independente e não possui vínculo oficial com o Sport Club Corinthians Paulista.
        </div>
      </footer>
    </main>
  );
}
