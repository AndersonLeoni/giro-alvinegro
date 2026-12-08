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
  { slug: 'gazeta-corinthians-rss', name: 'Gazeta Esportiva · Corinthians (RSS)', baseUrl: 'https://www.gazetaesportiva.com/times/corinthians/feed/', type: 'RSS' as const },
  { slug: 'central-do-timao-rss', name: 'Central do Timão (RSS)', baseUrl: 'https://centraldotimao.com.br/feed/', type: 'RSS' as const },
  { slug: 'sou-timao-rss', name: 'Sou Timão (RSS)', baseUrl: 'https://soutimao.com.br/feed/', type: 'RSS' as const },
  { slug: 'ge-corinthians-rss', name: 'GE · Corinthians (RSS)', baseUrl: 'https://globoesporte.globo.com/ESP/Noticia/Rss/0,,AS0-4402,00.xml', type: 'RSS' as const },
  { slug: 'uol-corinthians-rss', name: 'UOL Esporte · Corinthians (RSS)', baseUrl: 'https://rss.esporte.uol.com.br/futebol/clubes/corinthians.xml', type: 'RSS' as const },
  { slug: 'espn-brasil', name: 'ESPN Brasil', baseUrl: 'https://www.espn.com.br/futebol/time/_/id/874/corinthians', type: 'WEBSITE' as const },
  { slug: 'lance', name: 'Lance!', baseUrl: 'https://www.lance.com.br/corinthians/', type: 'WEBSITE' as const },
  { slug: 'cnn-brasil', name: 'CNN Brasil', baseUrl: 'https://www.cnnbrasil.com.br', type: 'WEBSITE' as const },
  { slug: 'cbf-oficial', name: 'Confederação Brasileira de Futebol (CBF)', baseUrl: 'https://www.cbf.com.br', type: 'OFFICIAL' as const },
  { slug: 'corinthians-oficial', name: 'Sport Club Corinthians Paulista (oficial)', baseUrl: 'https://www.corinthians.com.br', type: 'OFFICIAL' as const },
];

const permissions = [
  { key: 'sources:read', description: 'Consultar fontes cadastradas.' },
  { key: 'sources:write', description: 'Criar, alterar e desativar fontes.' },
  { key: 'sources:fetch', description: 'Solicitar e acompanhar coleta de fontes RSS.' },
  { key: 'articles:read', description: 'Consultar rascunhos e matérias.' },
  { key: 'articles:write', description: 'Criar e editar rascunhos.' },
  { key: 'articles:publish', description: 'Publicar ou retirar matérias aprovadas.' },
  { key: 'raw-articles:read', description: 'Consultar itens coletados.' },
  { key: 'raw-articles:process', description: 'Normalizar, deduplicar e agrupar itens coletados.' },
  { key: 'clusters:read', description: 'Consultar pautas, fontes e evidências.' },
  { key: 'claims:review', description: 'Classificar evidências após revisão editorial.' },
  { key: 'workflows:read', description: 'Consultar execuções de workflow.' },
  { key: 'workflows:write', description: 'Registrar início e resultado de execuções de workflow.' },
  { key: 'newsletter:manage', description: 'Consultar inscritos e iniciar edições de newsletter.' },
  { key: 'users:manage', description: 'Gerenciar contas administrativas.' },
];

const roles = [
  { name: 'admin', description: 'Acesso administrativo completo.', permissions: permissions.map(({ key }) => key) },
  { name: 'editor', description: 'Gestão editorial de rascunhos e consulta de fontes.', permissions: ['sources:read', 'sources:fetch', 'articles:read', 'articles:write', 'raw-articles:read', 'raw-articles:process', 'clusters:read', 'claims:review'] },
  { name: 'analyst', description: 'Consulta de fontes, matérias, itens e workflows.', permissions: ['sources:read', 'articles:read', 'raw-articles:read', 'clusters:read', 'workflows:read'] },
];

const rssTrustWeights: Record<string, number> = {
  'gazeta-corinthians-rss': 85,
  'central-do-timao-rss': 75,
  'ge-corinthians-rss': 85,
  'uol-corinthians-rss': 85,
};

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
      update: { name: source.name, ...(source.type === 'RSS' ? { baseUrl: source.baseUrl, trustWeight: rssTrustWeights[source.slug] ?? 50 } : {}) },
      create: { ...source, isActive: false, fetchIntervalMinutes: 5, trustWeight: source.type === 'RSS' ? rssTrustWeights[source.slug] ?? 50 : 50 },
    });
  }

  const permissionIds = new Map<string, string>();
  for (const permission of permissions) {
    const saved = await prisma.permission.upsert({
      where: { key: permission.key },
      update: { description: permission.description },
      create: permission,
    });
    permissionIds.set(permission.key, saved.id);
  }

  for (const role of roles) {
    const savedRole = await prisma.role.upsert({
      where: { name: role.name },
      update: { description: role.description },
      create: { name: role.name, description: role.description },
    });

    for (const permissionKey of role.permissions) {
      const permissionId = permissionIds.get(permissionKey);
      if (!permissionId) throw new Error(`Permissão não cadastrada: ${permissionKey}`);
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: savedRole.id, permissionId } },
        update: {},
        create: { roleId: savedRole.id, permissionId },
      });
    }
  }
} finally {
  await prisma.$disconnect();
}
