# Arquitetura — Giro Alvinegro

## Objetivo e limites

Esta arquitetura organiza o produto em módulos independentes e entrega o portal em fases. O início é um **monólito modular** TypeScript: menos serviços para operar, com limites de domínio explícitos que permitem extração posterior de workers. O n8n orquestra integrações e agendas; regras editoriais, integridade, autorização e publicação permanecem em código versionado e testável.

## Stack proposta

- `apps/web`: Next.js, React, TypeScript, Tailwind CSS; páginas públicas renderizadas no servidor.
- `apps/api`: Node.js, TypeScript, REST, validação Zod, autenticação administrativa.
- `apps/editorial-worker`: processos assíncronos para ingestão, avaliação e geração.
- `packages/database`: Prisma, PostgreSQL e extensões necessárias (pgvector quando a busca semântica entrar na Fase 6).
- `packages/shared`: tipos, schemas e utilitários sem regras de domínio duplicadas.
- `packages/editorial-engine`: deduplicação, clusters, avaliação e políticas editoriais.
- `packages/source-adapters`: interfaces e adaptadores de RSS/APIs autorizadas.
- `packages/seo`, `packages/share-card-engine`: metadados e geração determinística de imagens.
- Docker Compose para desenvolvimento e implantação inicial; n8n como serviço separado. Redis só será introduzido quando filas/concorrência justificarem sua operação.

Versões concretas de dependências e ferramentas serão fixadas na Fase 1, após verificar compatibilidade e manutenção vigentes.

### Base da Fase 1

O monorepo usa npm workspaces e Node.js 24. O portal usa Next.js 16.5, React 19.3 e Tailwind CSS 4; a API usa Fastify 5, TypeScript, Zod e `tsx` no desenvolvimento. O compose fixa n8n 2.50.7 e PostgreSQL 17 (tag Alpine). Serviços publicados apenas em loopback para uso local. Versões e tags devem ser atualizadas de forma deliberada; deploy público não faz parte desta fase.

## Domínios e fluxo

1. **Fontes e ingestão**: agenda solicita coleta; adaptador obtém itens permitidos e registra tentativa, URL, metadados e conteúdo acessível mínimo.
2. **Normalização e deduplicação**: URL canônica, hash e sinais textuais tornam ingestões idempotentes.
3. **Inteligência editorial**: entidades, cluster, linha do tempo, evidências e avaliação. Saída da IA é dado não confiável e passa por schema e validação.
4. **Conteúdo e publicação**: artigo guarda versões e fontes; publicação é transacional/idempotente e tem status explícito.
5. **Distribuição**: share cards, newsletter e canais são efeitos posteriores à publicação; sua falha não reverte a matéria.
6. **Observabilidade**: cada execução tem correlation ID, status, duração e erro sanitizado; métricas não expõem dados pessoais ou segredos.

## Estados principais

- Item de fonte: `discovered → normalized → assigned | duplicate | rejected`.
- Cluster: `open → monitoring → resolved | archived`.
- Artigo: `draft → evaluating → queued | quarantined → published → updated | retracted`.
- Falhas e transições são registradas; transições inválidas são rejeitadas no domínio.

## Fronteiras de confiança

Conteúdo externo, HTML, URLs, mídia e respostas de modelo são não confiáveis. Adaptadores não executam instruções contidas nas fontes. Só o serviço de publicação pode alterar status público, após validar critérios e permissões. Credenciais ficam fora do Git. O portal público não expõe endpoints administrativos.

## Decisões e pendências

- Começar como monólito modular; separar worker quando carga/isolamento operacional pedir.
- API REST versionada em `/api/v1`; contratos detalhados em `../API_CONTRACTS.md`.
- PostgreSQL é a fonte de verdade; Redis não é requisito do primeiro deploy.
- Armazenamento de mídia deve ser compatível com object storage e URLs públicas estáveis; fornecedor fica configurável.
- Provedor de IA, e-mail, analytics, domínio, hospedagem e estratégia de autenticação precisam ser configurados antes das respectivas integrações. Nenhuma integração é considerada existente só por estar descrita.
- O portal nunca deve exibir dados fictícios como notícia real.
