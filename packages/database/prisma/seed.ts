import 'dotenv/config';
import { prisma } from '../src/client.js';

const categories = [
  { slug: 'clube', name: 'Clube', sortOrder: 10 },
  { slug: 'mercado-da-bola', name: 'Mercado da bola', sortOrder: 20 },
  { slug: 'jogos', name: 'Jogos', sortOrder: 30 },
  { slug: 'resultados', name: 'Resultados', sortOrder: 40 },
  { slug: 'bastidores', name: 'Bastidores', sortOrder: 50 },
  { slug: 'futebol-feminino', name: 'Futebol feminino', sortOrder: 60 },
  { slug: 'categorias-de-base', name: 'Categorias de base', sortOrder: 70 },
  { slug: 'historia', name: 'História do Corinthians', sortOrder: 80 },
];

const sources = [
  { slug: 'meu-timao', name: 'Meu Timão', baseUrl: 'https://www.meutimao.com.br', type: 'WEBSITE' as const },
  { slug: 'ge', name: 'GE', baseUrl: 'https://ge.globo.com/futebol/times/corinthians/', type: 'WEBSITE' as const },
  { slug: 'uol-esporte', name: 'UOL Esporte', baseUrl: 'https://www.uol.com.br/esporte/futebol/times/corinthians/', type: 'WEBSITE' as const },
  { slug: 'espn-brasil', name: 'ESPN Brasil', baseUrl: 'https://www.espn.com.br/futebol/time/_/id/874/corinthians', type: 'WEBSITE' as const },
  { slug: 'lance', name: 'Lance!', baseUrl: 'https://www.lance.com.br/corinthians/', type: 'WEBSITE' as const },
  { slug: 'corinthians-oficial', name: 'Sport Club Corinthians Paulista (oficial)', baseUrl: 'https://www.corinthians.com.br', type: 'OFFICIAL' as const },
];

try {
  for (const category of categories) {
    await prisma.category.upsert({
      where: { slug: category.slug },
      update: { name: category.name, sortOrder: category.sortOrder },
      create: category,
    });
  }

  for (const source of sources) {
    await prisma.source.upsert({
      where: { slug: source.slug },
      update: { name: source.name, baseUrl: source.baseUrl, type: source.type },
      create: { ...source, isActive: false, fetchIntervalMinutes: 5, trustWeight: 50 },
    });
  }
} finally {
  await prisma.$disconnect();
}
