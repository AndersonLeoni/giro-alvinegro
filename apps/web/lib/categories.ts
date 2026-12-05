export const categories = [
  {
    slug: 'clube',
    name: 'Clube',
    eyebrow: '01 / INSTITUCIONAL',
    description: 'O dia a dia, as decisões e os bastidores do Corinthians.',
    symbol: 'C',
  },
  {
    slug: 'mercado-da-bola',
    name: 'Mercado da bola',
    eyebrow: '02 / CONTRATAÇÕES',
    description: 'Movimentações, negociações e informações com contexto.',
    symbol: 'M',
  },
  {
    slug: 'jogos',
    name: 'Jogos',
    eyebrow: '03 / ACOMPANHAMENTO',
    description: 'Pré-jogo, cobertura e análise de cada partida.',
    symbol: 'J',
  },
  {
    slug: 'resultados',
    name: 'Resultados',
    eyebrow: '04 / PLACARES',
    description: 'Resultados e repercussões, sempre com a data em destaque.',
    symbol: 'R',
  },
  {
    slug: 'bastidores',
    name: 'Bastidores',
    eyebrow: '05 / POR DENTRO',
    description: 'O que acontece além das quatro linhas, sem perder a fonte.',
    symbol: 'B',
  },
  {
    slug: 'futebol-feminino',
    name: 'Futebol feminino',
    eyebrow: '06 / AS BRABAS',
    description: 'Cobertura dedicada às equipes femininas do Timão.',
    symbol: 'F',
  },
  {
    slug: 'categorias-de-base',
    name: 'Categorias de base',
    eyebrow: '07 / FORMAÇÃO',
    description: 'Acompanhamento de quem está construindo o futuro do clube.',
    symbol: 'B',
  },
  {
    slug: 'historia',
    name: 'História do Corinthians',
    eyebrow: '08 / MEMÓRIA',
    description: 'Personagens, partidas e momentos que formam o Corinthians.',
    symbol: 'H',
  },
] as const;

export function getCategory(slug: string) {
  return categories.find((category) => category.slug === slug);
}
