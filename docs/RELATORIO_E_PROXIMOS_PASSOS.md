# Relatório de estado e passos para publicação

Data da verificação: 7 de dezembro de 2026.

## Correção do carregamento e validações

- A consulta às matérias públicas usa a API versionada com timeout de 5 segundos, até três tentativas para falhas temporárias, cache desativado e logs de resposta inválida/indisponibilidade.
- Categorias consultam a API filtrando pelo slug; sitemap geral e sitemap de notícias usam a listagem paginada de matérias publicadas.
- O código local passou por `npm run test:unit` (4/4), `npm run build:api` e `npm run build:web`.
- Após o rebuild, API readiness, `/api/health`, `/noticias`, `/categoria/resultados`, `/robots.txt`, `/sitemap.xml`, `/news-sitemap.xml`, matéria, imagem otimizada e imagens OG/feed/story responderam `200`; as artes com mídia local foram inspecionadas visualmente. Builds API/web e schema Prisma passaram.
- A auditoria editorial encontrou uma foto externa sem licença registrada na matéria da Copinha Feminina. Ela foi substituída por arte individual do projeto, registrada como mídia própria (1672 × 941), com versão e evento de auditoria; página, card da lista e otimizador Next.js foram verificados sem a URL externa anterior.

## Conteúdo e limite de publicação

- A leitura atual do banco registrou 2 matérias publicadas, 107 pautas abertas e 60 arquivadas. Pautas são oportunidades de apuração, não notícias completas.
- Apenas 4 pautas tinham duas fontes independentes e apenas 2 tinham alegações revisadas com evidência elegível; essas duas já têm artigos associados.
- As quatro fontes monitoradas estão ativas; houve 248 coletas nas últimas 24 horas e nenhuma falha de coleta nesse período.
- O site permanece com o conjunto atual de reportagens publicadas. Não foi seguro transformar a maioria das pautas em notícias: isso exigiria inventar detalhes, reaproveitar resumos de terceiros ou ignorar a revisão e o padrão editorial que o projeto exige.
- Para ampliar a capa, siga processando novas coletas e transforme cada pauta que atingir os requisitos em rascunho editorial; depois revise imagem/arte, conteúdo substancial e fontes e publique pelo painel.
- Todos os artigos públicos agora têm imagem individual registrada. A ilustração criada para a matéria feminina está em `apps/web/public/images/articles/corinthians-fluminense-copinha-2026.png`; ao migrar o conteúdo local, preservar também os registros de `media_assets` no banco.

## Funcionalidades entregues em código

- Rotas públicas de categoria, SEO canônico, dados estruturados NewsArticle/BreadcrumbList, robots, sitemap e news sitemap.
- Artes de compartilhamento OG, feed e story usam a imagem raster local da matéria quando disponível; prévia/baixar/compartilhar, UTMs e registro anônimo de eventos continuam conectados.
- Newsletter com consentimento, double opt-in, descadastro, campanhas idempotentes e envio em lote via Resend; API administrativa e aba no painel.
- Painel com indicadores editoriais, coleta, fontes, workflows, custos disponíveis, compartilhamentos e newsletter.
- WF01 é o monitoramento de fontes. O WF13 foi importado no n8n local como `WF13 · Recuperação e registro de falhas` e permanece inativo, sem credencial e sem associação como Error Workflow. O WF10 (newsletter) tem export versionado, mas a importação local não foi concluída; segue inativo até configurar Resend, remetente verificado e Basic Auth.

## Implantação: passo a passo

1. Provisionar VPS Linux com Docker Compose v2, domínio e DNS para `@` e `n8n`; liberar TCP 80/443 e SSH.
2. No servidor, clonar `https://github.com/AndersonLeoni/giro-alvinegro` e entrar na pasta do projeto.
3. Criar `.env.production` a partir dos campos de [DEPLOYMENT.md](DEPLOYMENT.md), gerar senhas/chaves inéditas no próprio host e nunca adicionar esse arquivo ao Git. Incluir os valores de produção de `SITE_DOMAIN`, `SITE_URL`, PostgreSQL, `JWT_SECRET`, `N8N_ENCRYPTION_KEY`, Gemini quando desejado, `RESEND_API_KEY`, `NEWSLETTER_FROM_EMAIL` e `SITE_PUBLIC_URL`.
4. Validar e iniciar: `docker compose --env-file .env.production -f docker-compose.production.yml config` e depois `docker compose --env-file .env.production -f docker-compose.production.yml up -d --build`.
5. Acompanhar `ps` e logs; criar admin com `docker compose --env-file .env.production -f docker-compose.production.yml exec api npm run admin:create`.
6. Validar HTTPS e páginas, registrar/verificar Search Console e analytics se desejado. Importar WF01 e WF10 conforme [WORKFLOWS.md](workflows/WORKFLOWS.md); revisar o WF13 já importado no n8n local. Configurar credenciais e ativar somente após teste, sem duplicar o agendamento da API.
7. Configurar backups criptografados externos do Postgres e n8n, executar um teste de restauração isolado e só então considerar o lançamento operacional.

## Dependências externas ainda necessárias

- O portal não está público: faltam domínio, VPS, DNS e execução do deploy.
- Newsletter exige chave Resend, remetente verificado, SPF/DKIM/DMARC e canal de contato editorial real na política de privacidade. Até isso, não divulgar o cadastro nem disparar campanhas.
- Search Console e Analytics exigem propriedade/IDs; visitas e telemetria de aberturas/cliques também dependem das integrações apropriadas.
- WF01 ainda requer importação/configuração no n8n se for substituir o agendamento embutido da API. WF13 está importado localmente, mas precisa de credencial `workflows:write`, associação ao WF01 e teste; não automatiza retry. WF10 ainda precisa ser importado e exige credencial administrativa, Resend e remetente autenticado.
- Suíte de integração/E2E/carga, auditoria de segurança, backup/restauração, licenças de imagens e validação final em domínio real seguem pendentes.
