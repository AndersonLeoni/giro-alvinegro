# Relatório de estado e passos para publicação

Data da verificação: 8 de dezembro de 2026.

Os 21 critérios do documento mestre estão discriminados em [ACCEPTANCE_AUDIT.md](ACCEPTANCE_AUDIT.md), com evidência atual e pendências de produção.

## Correção do carregamento e validações

- A consulta às matérias públicas usa a API versionada com timeout de 5 segundos, até três tentativas para falhas temporárias, cache desativado e logs de resposta inválida/indisponibilidade.
- Categorias consultam a API filtrando pelo slug; sitemap geral e sitemap de notícias usam a listagem paginada de matérias publicadas.
- O código local passou por `npm run test:unit` (10/10), `npm run db:validate`, `npm run build:api` e `npm run build:web`.
- Na revalidação local, `http://localhost:4000/health/live`, `/health/ready` (com PostgreSQL `ok`) e `http://localhost:3000/api/health` responderam `200`. `/noticias`, as duas matérias publicadas, sitemaps geral e de notícias também responderam `200`; builds API/web e schema Prisma passaram.
- A auditoria editorial encontrou uma foto externa sem licença registrada na matéria da Copinha Feminina. Ela foi substituída por arte individual do projeto, registrada como mídia própria (1672 × 941), com versão e evento de auditoria; página, card da lista e otimizador Next.js foram verificados sem a URL externa anterior.
- A geração editorial agora cria uma arte individual com Gemini Image, grava o PNG em volume persistente e vincula mídia própria à matéria. Agendamento e publicação recusam matérias sem imagem autorizada/individual; a matéria recém-gerada de Diego Cerri recebeu uma arte original e a página confirmou o arquivo carregando. Há três reportagens publicadas no banco após esse fluxo.
- A rota `/media/articles/:filename` entrega as artes do volume compartilhado; backups de produção precisam preservar também `article_media_data`.

## Revisão e publicação automáticas

- Corrigido o salvamento de revisão: evidências agora são mantidas mesmo quando não sustentam a classificação solicitada; nesse caso, o sistema deixa a alegação como não verificada e explica o que falta, em vez de falhar sem preservar a revisão.
- Ao salvar uma classificação elegível, a central inicia a geração do rascunho automaticamente e evita duplicar geração já concluída para a mesma pauta.
- Matérias com nota 85+, duas fontes independentes e evidência favorável seguem para publicação automática após 30 segundos; o worker revalida nota, fontes e afirmações antes de publicar, enviando conteúdo que perdeu elegibilidade para quarentena.
- A geração e a publicação automáticas foram compiladas e o Compose local recebeu os novos serviços. O fact-checking das evidências RSS continua com revisão humana; os resumos curtos não sustentam julgamento factual automático confiável.

## Conteúdo e limite de publicação

- A leitura atual do banco registrou 2 matérias publicadas, 131 pautas abertas e 60 arquivadas. Pautas são oportunidades de apuração, não notícias completas.
- Dezessete pautas abertas têm pelo menos duas fontes; duas têm alegações revisadas com evidência elegível e ambas já têm artigos associados. As outras quinze ainda não cumprem o gate de evidência para gerar novas matérias.
- Quatro feeds estão ativos; cada um teve 144 coletas nas últimas 24 horas. Gazeta Esportiva retornou 17 itens, Central do Timão 50, GE e UOL zero. Cinco coletas da Gazeta falharam temporariamente por redirecionamentos em um intervalo; as oito coletas mais recentes tiveram sucesso. O ambiente tem duas fontes produtivas nesse período.
- O feed oficial do Sou Timão (`https://soutimao.com.br/feed/`) foi descoberto no próprio site e validado como RSS público permitido; foi cadastrado no seed e no banco, mas permanece inativo até a ativação auditada no painel.
- O site permanece com o conjunto atual de reportagens publicadas. Não foi seguro transformar a maioria das pautas em notícias: isso exigiria inventar detalhes, reaproveitar resumos de terceiros ou ignorar a revisão e o padrão editorial que o projeto exige.
- Para ampliar a capa, siga processando novas coletas e transforme cada pauta que atingir os requisitos em rascunho editorial; depois revise imagem/arte, conteúdo substancial e fontes e publique pelo painel.
- Todos os artigos públicos agora têm imagem individual registrada. A ilustração criada para a matéria feminina está em `apps/web/public/images/articles/corinthians-fluminense-copinha-2026.png`; ao migrar o conteúdo local, preservar também os registros de `media_assets` no banco.

## Funcionalidades entregues em código

- Rotas públicas de categoria, SEO canônico, dados estruturados Organization/NewsArticle/BreadcrumbList, robots, sitemap e news sitemap.
- A política editorial está acessível em `/politica-editorial`; a página “Sobre” foi atualizada. O canal de correções aparece como pendência pública até que o operador defina `EDITORIAL_CONTACT_EMAIL`.
- Schema Organization global confirmado no layout; a página pública de política editorial foi publicada e a página “Sobre” deixou de informar incorretamente que o portal ainda não publica matérias. O endereço de correções está previsto em `EDITORIAL_CONTACT_EMAIL` e precisa ser preenchido antes do lançamento.
- Artes de compartilhamento são PNG nos formatos OG/feed/story; capas raster locais são incorporadas e SVGs do projeto são rasterizados sem duplicar a manchete. Prévia, download, compartilhamento, UTMs e registro anônimo de eventos funcionam. Os seis cards das duas matérias atuais foram pré-gerados; PNGs ficam no volume persistente e hashes/URLs/versões em `share_cards`. WF15 ainda falta para automatizar essa pré-geração no evento de publicação.
- Newsletter com consentimento, double opt-in, descadastro, campanhas idempotentes e envio em lote via Resend; API administrativa e aba no painel.
- Painel com indicadores editoriais, coleta, fontes, workflows, custos disponíveis, compartilhamentos e newsletter.
- WF01 é o monitoramento de fontes e segue como único fluxo publicado. WF10 (`WF10 · Resumo diário do Timão`) e WF13 (`WF13 · Recuperação e registro de falhas`) estão importados no n8n local, mas inativos e sem credenciais. WF13 ainda precisa ser associado como Error Workflow do WF01; WF10 depende de Resend/remetente verificado e credencial Basic Auth.
- O Intelligence Engine agora pode gerar embeddings Gemini de 768 dimensões, armazená-los em pgvector e consultar os vizinhos semânticos mais próximos por distância cosseno exata, com corte conservador; sem chave ou em falha, mantém o agrupamento lexical. Migração local, extensão e conexão do provedor foram verificadas; não foi executada indexação em massa dos clusters existentes.
- Um teste integrado com dois títulos de paráfrase confirmou embeddings persistidos e agrupamento semântico entre editorias diferentes (score 0,968); os dados fictícios foram apagados ao final. A busca foi corrigida para considerar pautas recentes de outras editorias quando o embedding está disponível.
- O portal local foi validado com os serviços saudáveis; as rotas de prontidão da API e saúde do site retornaram `200`. Os testes automatizados seguem registrados em [TEST_PLAN.md](TEST_PLAN.md).
- A rasterização da capa SVG do Remo foi validada visualmente; os quatro endpoints de imagem da matéria (OG, feed, story e Open Graph) retornaram PNG `200` com dimensões de 1200×630, 1080×1350, 1080×1920 e 1200×630.
- Em 08/12, a primeira chamada dos cards criou arquivos no volume Docker e registros no PostgreSQL; a segunda chamada reutilizou o mesmo PNG/hash. Os seis formatos das duas matérias retornaram `200`; Compose local e de produção validado com valores temporários.
- Corrigida a validação de `NEWSLETTER_FROM_EMAIL`: agora aceita endereço simples ou nome de exibição, como `Giro Alvinegro <noticias@dominio>`. Testes unitários cobrem os formatos; a configuração da API aceitou o exemplo de produção e `docker compose -f docker-compose.production.yml config --quiet` passou com valores temporários.

## Implantação: passo a passo

1. Provisionar VPS Linux com Docker Compose v2, domínio e DNS para `@` e `n8n`; liberar TCP 80/443 e SSH.
2. No servidor, clonar `https://github.com/AndersonLeoni/giro-alvinegro` e entrar na pasta do projeto.
3. Criar `.env.production` a partir dos campos de [DEPLOYMENT.md](DEPLOYMENT.md), gerar senhas/chaves inéditas no próprio host e nunca adicionar esse arquivo ao Git. Incluir os valores de produção de `SITE_DOMAIN`, `SITE_URL`, PostgreSQL, `JWT_SECRET`, `N8N_ENCRYPTION_KEY`, `EDITORIAL_CONTACT_EMAIL`, Gemini quando desejado, `RESEND_API_KEY`, `NEWSLETTER_FROM_EMAIL` e `SITE_PUBLIC_URL`.
4. Validar e iniciar: `docker compose --env-file .env.production -f docker-compose.production.yml config` e depois `docker compose --env-file .env.production -f docker-compose.production.yml up -d --build`.
5. Acompanhar `ps` e logs; criar admin com `docker compose --env-file .env.production -f docker-compose.production.yml exec api npm run admin:create`.
6. Validar HTTPS e páginas, registrar/verificar Search Console e analytics se desejado. Conferir os WF10 e WF13 já importados no n8n; importar WF01 conforme [WORKFLOWS.md](workflows/WORKFLOWS.md) apenas se for substituir o agendamento da API. Configurar credenciais e ativar somente após teste, sem duplicar agendamentos.
7. Configurar backups criptografados externos do Postgres e n8n, executar um teste de restauração isolado e só então considerar o lançamento operacional.

## Dependências externas ainda necessárias

- O portal não está público: faltam domínio, VPS, DNS e execução do deploy.
- Newsletter exige chave Resend, remetente verificado, SPF/DKIM/DMARC e canal de contato editorial real na política de privacidade. Até isso, não divulgar o cadastro nem disparar campanhas.
- Definir e verificar `EDITORIAL_CONTACT_EMAIL`; sem ele, a política editorial informa que o canal de correções ainda não foi configurado.
- Search Console e Analytics exigem propriedade/IDs; visitas e telemetria de aberturas/cliques também dependem das integrações apropriadas.
- WF10 e WF13 estão importados localmente, mas precisam de credenciais e testes antes de qualquer ativação; WF10 depende de Resend/remetente autenticado, e WF13 precisa de `workflows:write` e associação ao WF01. WF13 ainda registra falhas, mas não automatiza retry. WF01 só deve ser importado/ativado se substituir o agendamento da API.
- Suíte de integração/E2E/carga, auditoria de segurança, backup/restauração, licenças de imagens e validação final em domínio real seguem pendentes.
