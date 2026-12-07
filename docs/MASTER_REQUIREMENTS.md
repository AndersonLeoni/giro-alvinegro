# GIRO ALVINEGRO 2.0
## DOCUMENTO MESTRE DE REQUISITOS, ARQUITETURA E DESENVOLVIMENTO

**Versão:** 2.0  
**Tipo:** Especificação técnica oficial do produto  
**Destino:** OpenAI Codex  
**Produto:** Portal automatizado de notícias do Corinthians  
**Marca:** Giro Alvinegro  
**Idioma:** Português brasileiro  
**Modelo operacional:** Automação editorial integral  
**Orquestração:** n8n  
**Arquitetura:** Aplicação modular e escalável

---

# 1. VISÃO GERAL DO PROJETO

## 1.1. Conceito

O Giro Alvinegro será um portal digital independente, especializado na cobertura de notícias do Sport Club Corinthians Paulista.

O produto deverá operar como uma plataforma editorial automatizada, utilizando inteligência artificial, mecanismos de coleta de informações, processamento de dados e distribuição de conteúdo.

A plataforma deverá funcionar continuamente, sem depender de um operador humano para executar as atividades editoriais rotineiras.

O sistema deverá:

1. Monitorar fontes de notícias.
2. Coletar informações automaticamente.
3. Identificar acontecimentos relevantes.
4. Agrupar notícias sobre o mesmo assunto.
5. Eliminar duplicidades.
6. Verificar informações por meio de fontes independentes.
7. Produzir matérias originais com IA.
8. Gerar títulos, subtítulos, resumos e metadados.
9. Selecionar imagens com direitos de utilização adequados.
10. Publicar notícias automaticamente.
11. Atualizar matérias quando houver novidades relevantes.
12. Gerar artes de compartilhamento.
13. Distribuir conteúdo nas plataformas integradas.
14. Criar e enviar newsletters.
15. Monitorar SEO e desempenho.
16. Preparar o portal para monetização.

**Diretriz fundamental:** automatizar integralmente a operação editorial, utilizando critérios automáticos de confiabilidade e qualidade. Conteúdos que não atingirem os critérios estabelecidos deverão ser colocados em quarentena, sem interromper o processamento das demais notícias.

## 1.2. Objetivos de negócio

- Construir uma audiência recorrente de torcedores corinthianos.
- Desenvolver tráfego orgânico por meio de mecanismos de busca.
- Criar um canal próprio de relacionamento por newsletter.
- Estimular compartilhamentos espontâneos.
- Construir uma marca esportiva independente.
- Monetizar por publicidade, patrocínios e afiliados.
- Reduzir a necessidade de operação manual.
- Criar uma arquitetura que possa futuramente ser comercializada como produto tecnológico.

## 1.3. Posicionamento

**GIRO ALVINEGRO**

Tudo sobre o Timão. Em um só lugar.

Identidade editorial:
- Informativa.
- Ágil.
- Independente.
- Próxima da torcida.
- Responsável com a informação.
- Moderna e objetiva.

O Giro Alvinegro não deverá sugerir vínculo oficial com o Sport Club Corinthians Paulista.

---

# 2. ARQUITETURA TECNOLÓGICA

## 2.1. Stack recomendada

### Frontend
- Next.js.
- React.
- TypeScript.
- Tailwind CSS.
- Componentes responsivos.
- Server-Side Rendering.
- Geração estática quando apropriado.

### Backend
- Node.js.
- TypeScript.
- API REST.
- Serviços independentes por domínio.
- Validação com Zod.
- Autenticação administrativa.

### Banco de dados
- PostgreSQL.
- Prisma ORM.
- pgvector.
- Redis para filas, cache e controle de processamento, quando necessário.

### Automação
- n8n self-hosted.
- Workflows independentes.
- Webhooks.
- Agendamentos.
- Integração com APIs.
- Recuperação automática de falhas.

### Inteligência artificial
- Provedor de modelos de linguagem configurável.
- Prompts editoriais versionados.
- Saídas estruturadas.
- Embeddings.
- Similaridade semântica.
- Validação factual.
- Classificação editorial.

### Infraestrutura
- Docker.
- Docker Compose.
- Nginx ou proxy reverso equivalente.
- HTTPS.
- Volumes persistentes.
- Backups.
- Monitoramento.
- Logs centralizados.

## 2.2. Princípios arquiteturais

1. Separação de responsabilidades.
2. Baixo acoplamento entre módulos.
3. APIs documentadas.
4. Processamento assíncrono.
5. Idempotência.
6. Observabilidade.
7. Segurança por padrão.
8. Escalabilidade horizontal quando necessário.
9. Configurações externas ao código.
10. Testabilidade de cada componente.

O n8n deverá orquestrar os processos, mas não deverá concentrar regras críticas de negócio que precisam ser testadas e mantidas no backend.

O backend será responsável pela integridade dos dados, regras editoriais, publicação e consistência dos processos.

---

# 3. MÓDULO DE SCRAPING E MONITORAMENTO

## 3.1. Objetivo

Construir um sistema de monitoramento contínuo de notícias relacionadas ao Corinthians.

O sistema deverá identificar novas publicações e alterações relevantes nas fontes monitoradas.

## 3.2. Fontes iniciais

- Meu Timão.
- GE.
- UOL Esporte.
- ESPN Brasil.
- Lance!
- Site oficial do Corinthians.
- Outras fontes esportivas configuráveis.

As fontes deverão ser cadastradas em um painel administrativo.

## 3.3. Métodos de coleta

Ordem de prioridade:

1. RSS.
2. APIs públicas ou licenciadas.
3. Dados estruturados disponibilizados pelas fontes.
4. Scraping de páginas públicas, quando permitido.

Respeitar:
- Termos de utilização.
- Direitos autorais.
- Limites de requisição.
- Políticas de acesso.
- Robots.txt como sinal de política de rastreamento.

Não implementar bypass de paywall, CAPTCHA, autenticação ou controles de acesso.

## 3.4. Frequência

- Verificação padrão a cada cinco minutos.
- Frequência configurável por fonte.
- Controle de concorrência.
- Retry com backoff exponencial.
- Detecção de indisponibilidade.
- Identificação de fontes inativas.

## 3.5. Dados coletados

- URL original.
- Nome da fonte.
- Título.
- Subtítulo.
- Data de publicação.
- Data da coleta.
- Autor, quando disponível.
- Extrato ou conteúdo acessível permitido.
- Imagens e origem.
- Categorias.
- Entidades identificadas.
- Informações factuais extraídas.

Preservar a origem e a atribuição jornalística.

Não republicar integralmente matérias de terceiros.

---

# 4. GIRO INTELLIGENCE ENGINE

## 4.1. Conceito

O Giro Intelligence Engine será o núcleo de inteligência editorial do projeto.

Sua função será interpretar acontecimentos, e não apenas reescrever manchetes.

O motor deverá transformar diversas publicações sobre o mesmo acontecimento em uma pauta única, contextualizada e acompanhada ao longo do tempo.

## 4.2. Classificação temática

Identificar automaticamente:

- Contratações.
- Mercado da bola.
- Negociações.
- Saídas de jogadores.
- Lesões.
- Suspensões.
- Jogos.
- Resultados.
- Treinamentos.
- Diretoria.
- Finanças.
- Bastidores.
- Categorias de base.
- Futebol feminino.
- História do clube.
- Torcida.
- Competições.

## 4.3. Story Clusters

Implementar mecanismo de agrupamento de notícias.

Exemplo:

Fonte A: Corinthians negocia com jogador X.

Fonte B: Clube avança nas conversas com jogador X.

Fonte C: Jogador X pode reforçar o Corinthians.

O sistema deverá identificar que as três publicações tratam do mesmo acontecimento.

Criar um único Story Cluster, relacionando todas as fontes.

### Técnicas

- Embeddings.
- Similaridade semântica.
- Similaridade textual.
- Entidades.
- Jogadores.
- Datas.
- Contexto.
- Histórico de publicação.

Cada cluster deverá possuir:

- Identificador.
- Assunto.
- Entidades relacionadas.
- Fontes.
- Linha do tempo.
- Grau de confiança.
- Última atualização.
- Status editorial.
- Artigo relacionado.

## 4.4. Acompanhamento de acontecimentos

Uma pauta não deverá ser considerada encerrada simplesmente porque uma matéria foi publicada.

O sistema deverá acompanhar novas informações.

Exemplo:

1. Interesse do Corinthians.
2. Primeira negociação.
3. Proposta apresentada.
4. Negociação avançada.
5. Contratação confirmada.

O sistema deverá identificar a evolução e decidir se deve atualizar uma matéria existente ou criar uma nova matéria quando houver um acontecimento editorialmente distinto.

Evitar páginas duplicadas.

## 4.5. Verificação factual

Classificar as informações:

- Confirmação oficial.
- Confirmação por fontes independentes.
- Informação atribuída a uma fonte específica.
- Especulação.
- Informação conflitante.
- Informação não verificada.

Regras obrigatórias:

- Nunca transformar rumor em confirmação.
- Nunca inventar declarações.
- Nunca inventar citações.
- Nunca inventar valores.
- Nunca inventar estatísticas.
- Nunca inventar datas.
- Identificar a origem das informações.
- Preservar divergências entre fontes.
- Diferenciar fatos e opiniões.

Informações sensíveis ou potencialmente prejudiciais deverão ser bloqueadas quando não houver sustentação suficiente.

## 4.6. Produção de notícias originais

A IA deverá criar matérias com:

- Título.
- Subtítulo.
- Imagem editorial própria e pertinente, ou imagem com autorização/licença e crédito; a capa genérica do portal não substitui a imagem da matéria.
- Introdução.
- Desenvolvimento.
- Contextualização.
- Informações relevantes.
- Encerramento.
- Fontes consultadas.
- Categoria.
- Tags.
- Metadados SEO.

O conteúdo deverá ser original em estrutura, redação e organização.

Não utilizar paráfrases superficiais de matérias encontradas.

Não copiar trechos extensos de fontes externas.

A matéria deverá acrescentar contexto, organização e informação de valor para o leitor.

Todas as matérias, de qualquer editoria, deverão seguir a estrutura visual da primeira reportagem publicada: título, linha fina, data, imagem pertinente, resumo em destaque, abertura forte, contexto, desenvolvimento substancial em seções, encerramento e fontes ao final. O assunto define os módulos informativos: em jogos, placar, ficha e cronologia; nas demais pautas, os dados e o contexto relevantes. Gols, escalações, arbitragem, escudos, foto externa e vídeo só entram quando houver evidência e autorização de uso verificáveis. Preservar atribuição no texto para rumores e declarações. Buscar 320–450 palavras quando a cobertura permitir; nunca preencher lacunas nem alongar com repetição.

## 4.7. Avaliação automática

Criar sistema de pontuação de 0 a 100.

Critérios:

| Critério | Peso |
|---|---:|
| Confiabilidade das fontes | 25 |
| Consistência factual | 25 |
| Originalidade | 15 |
| Relevância | 15 |
| Atualidade | 10 |
| Qualidade editorial | 10 |

Regras:

- 85–100: publicação automática.
- 70–84: reprocessamento e nova validação.
- Abaixo de 70: quarentena.
- Conflito factual relevante: bloqueio.
- Ausência de informações suficientes: bloqueio.

A quarentena deverá ser uma exceção operacional, não uma dependência de aprovação humana.

---

# 5. MOTOR DE PUBLICAÇÃO

Desenvolver serviço próprio de publicação.

Funcionalidades:

- Criar matéria.
- Editar matéria.
- Publicar.
- Atualizar.
- Despublicar.
- Agendar.
- Gerenciar categorias.
- Gerenciar tags.
- Gerenciar imagens.
- Gerenciar versões.
- Registrar fontes.

Cada artigo deverá possuir:

- ID único.
- Slug.
- Título.
- Conteúdo.
- Resumo.
- Imagem principal.
- Categoria.
- Tags.
- Fontes.
- Status.
- Data de publicação.
- Data de atualização.
- Pontuação editorial.
- Cluster relacionado.

Implementar idempotência para impedir publicações duplicadas.

---

# 6. PORTAL GIRO ALVINEGRO

## 6.1. Identidade visual

Paleta:
- Preto.
- Branco.
- Vermelho.
- Cinza secundário.

Estilo:
- Portal esportivo contemporâneo.
- Design editorial.
- Mobile-first.
- Navegação simples.
- Tipografia forte.
- Imagens em destaque.
- Excelente legibilidade.

## 6.2. Páginas

1. Home.
2. Últimas notícias.
3. Mercado da bola.
4. Jogos.
5. Resultados.
6. Classificação.
7. Bastidores.
8. Futebol feminino.
9. Categorias de base.
10. História do Corinthians.
11. Notícia individual.
12. Newsletter.
13. Sobre.
14. Política editorial.
15. Política de privacidade.
16. Política de cookies.
17. Contato.

## 6.3. Home

Exibir dinamicamente:

- Manchete principal.
- Últimas notícias.
- Mercado da bola.
- Bastidores.
- Jogos e resultados.
- Notícias mais acessadas.
- Notícias mais compartilhadas.
- Conteúdo histórico.
- Cadastro da newsletter.

Não utilizar dados simulados apresentados como informações reais.

## 6.4. Página da notícia

Cada notícia deverá conter:

- Manchete.
- Subtítulo.
- Imagem principal.
- Categoria.
- Autor editorial.
- Data de publicação.
- Data de atualização.
- Corpo da matéria.
- Fontes e referências.
- Notícias relacionadas.
- Botões de compartilhamento.
- Cadastro de newsletter.

---

# 7. GIRO SHARE CARDS

## 7.1. Conceito

Criar um sistema de compartilhamento visual inspirado na experiência do Strava após a conclusão de uma atividade.

Cada notícia deverá possuir uma arte visual própria, pronta para ser compartilhada.

O objetivo é transformar o leitor em um distribuidor espontâneo do conteúdo.

A arte deverá divulgar simultaneamente:

- A notícia.
- A marca Giro Alvinegro.
- O endereço do portal.
- O acesso à matéria completa.

## 7.2. Share Card Engine

Criar serviço independente de geração de imagens.

Tecnologias sugeridas:

- Satori.
- Resvg.
- TypeScript.
- SVG.
- Object Storage.

Não depender de geração de imagem por IA para cada compartilhamento.

Utilizar templates programáticos para manter consistência visual e reduzir custos.

## 7.3. Formatos obrigatórios

| Formato | Dimensões |
|---|---|
| Instagram Stories | 1080 × 1920 |
| Instagram Feed | 1080 × 1350 |
| Horizontal / Open Graph | 1200 × 630 |

## 7.4. Elementos das artes

- Logotipo Giro Alvinegro.
- Manchete.
- Imagem principal.
- Categoria.
- Identificação do portal.
- Endereço do site.
- Chamada para leitura completa.

Criar templates específicos para:

- Notícias gerais.
- Mercado da bola.
- Jogos.
- Resultados.
- Bastidores.
- História do Corinthians.

Implementar ajuste automático de tipografia e quebra de linhas.

Não cortar títulos de maneira inadequada.

Utilizar imagens licenciadas, próprias ou com autorização de uso.

## 7.5. Experiência do usuário

Na página da notícia, adicionar botão destacado:

COMPARTILHAR NOTÍCIA

Ao clicar, abrir interface contendo:

- Prévia da arte.
- Seleção de formato.
- WhatsApp.
- Instagram.
- Telegram.
- Facebook.
- X.
- Download da imagem.
- Copiar link.
- Compartilhamento nativo.

Utilizar Web Share API quando disponível.

Implementar alternativas para navegadores incompatíveis.

Para Instagram, oferecer download da imagem e compartilhamento pelo mecanismo disponível no dispositivo. Não presumir que o navegador pode publicar diretamente em Stories sem a integração apropriada.

## 7.6. Open Graph

Implementar:

- og:title.
- og:description.
- og:image.
- og:image:width.
- og:image:height.
- og:url.
- twitter:card.
- twitter:title.
- twitter:description.
- twitter:image.

Utilizar a arte horizontal como imagem preferencial de pré-visualização de links.

As imagens deverão ser públicas, acessíveis e estáveis.

## 7.7. Rastreamento de tráfego

Adicionar parâmetros UTM:

- utm_source.
- utm_medium.
- utm_campaign.
- utm_content.

Exemplo:

utm_source=whatsapp  
utm_medium=social  
utm_campaign=share_card  
utm_content=article_123

Registrar eventos:

- share_button_click.
- share_card_preview.
- share_image_download.
- share_native_success.
- share_link_copy.

Não afirmar que uma publicação foi efetivamente concluída quando a plataforma não fornecer confirmação.

Não identificar pessoalmente quem compartilhou.

## 7.8. Banco de dados

Criar entidades:

share_cards:
- id
- article_id
- format
- image_url
- image_hash
- template_version
- created_at
- updated_at

share_events:
- id
- article_id
- channel
- event_type
- campaign
- created_at

## 7.9. Integração com n8n

Workflow WF15 — Share Card Generation.

Etapas:

1. Receber evento de publicação.
2. Consultar notícia.
3. Selecionar imagem autorizada.
4. Gerar três formatos.
5. Validar dimensões.
6. Armazenar arquivos.
7. Atualizar metadados.
8. Registrar conclusão.
9. Reprocessar em caso de falha.

A geração deverá ser idempotente.

A falha no Share Card Engine não poderá bloquear a publicação da notícia.

---

# 8. NEWSLETTER AUTOMATIZADA

## 8.1. Produto

Nome:

GIRO ALVINEGRO — RESUMO DO TIMÃO

## 8.2. Funcionamento

Criar edição diária automática.

Horário inicial: 07h30.

Conteúdo:

- Cinco principais notícias.
- Destaque do dia.
- Mercado da bola.
- Agenda de jogos.
- Curiosidade histórica.
- Links para matérias completas.
- Notícias mais compartilhadas.

## 8.3. Funcionalidades

- Cadastro de assinantes.
- Double opt-in.
- Confirmação de e-mail.
- Descadastro.
- Histórico de envios.
- Controle de consentimento.
- Métricas de abertura, quando disponíveis.
- Métricas de cliques.
- Tratamento de bounces.

Utilizar provedor especializado de e-mail.

Configurar SPF, DKIM e DMARC.

Respeitar LGPD e boas práticas de comunicação.

---

# 9. SEO E INDEXAÇÃO

## 9.1. SEO técnico

Implementar:

- URLs amigáveis.
- Meta title.
- Meta description.
- Canonical.
- Open Graph.
- Twitter Cards.
- Sitemap XML.
- Sitemap de notícias.
- Robots.txt.
- Schema.org NewsArticle.
- Schema.org Organization.
- BreadcrumbList.
- Otimização de imagens.
- Links internos.
- SSR.
- Performance mobile.

## 9.2. Google

Integrar:

- Google Search Console.
- Google Analytics 4.
- Relatórios de desempenho.
- Monitoramento de indexação.

Acompanhar:

- Impressões.
- Cliques.
- CTR.
- Posição média.
- Páginas indexadas.
- Erros de rastreamento.

Não implementar geração artificial de páginas para manipular posicionamento.

Não prometer indexação ou primeira posição no Google.

Priorizar conteúdo original, relevante e confiável.

---

# 10. DASHBOARD ADMINISTRATIVO

Desenvolver painel próprio para acompanhamento da operação.

## 10.1. Visão geral

Exibir:

- Notícias coletadas hoje.
- Notícias processadas.
- Notícias publicadas.
- Notícias em quarentena.
- Fontes ativas.
- Erros.
- Custo de IA.
- Assinantes.
- Visitas.
- Compartilhamentos.
- Desempenho da newsletter.

## 10.2. Gerenciamento de notícias

- Listagem.
- Pesquisa.
- Filtros.
- Histórico.
- Fontes relacionadas.
- Status.
- Pontuação.
- Versões.

## 10.3. Gerenciamento de fontes

- Cadastro.
- Edição.
- Ativação.
- Desativação.
- Frequência.
- Última coleta.
- Status.
- Erros.

## 10.4. Inteligência editorial

- Story Clusters.
- Similaridade.
- Linha do tempo.
- Verificação factual.
- Pontuação.
- Histórico de geração.
- Versões dos prompts.

## 10.5. Gerenciamento de automações

- Workflows.
- Execuções.
- Falhas.
- Duração.
- Última execução.
- Próxima execução.
- Reprocessamento.

## 10.6. Share Cards

- Cards gerados.
- Downloads.
- Compartilhamentos iniciados.
- Tráfego por canal.
- Notícias mais compartilhadas.
- Conversão em visitas.

## 10.7. Configurações

- Provedores de IA.
- Credenciais.
- Frequência.
- Critérios editoriais.
- Prompts.
- SEO.
- Newsletter.
- Identidade visual.
- Templates.

---

# 11. AUTOMAÇÕES N8N

Criar workflows independentes, documentados e versionados.

| ID | Workflow | Responsabilidade |
|---|---|---|
| WF01 | Source Monitoring | Monitoramento |
| WF02 | Content Extraction | Coleta e extração |
| WF03 | Deduplication | Eliminação de duplicidades |
| WF04 | Story Clustering | Agrupamento de pautas |
| WF05 | Fact Checking | Verificação factual |
| WF06 | Editorial Generation | Produção de matérias |
| WF07 | Quality Control | Avaliação editorial |
| WF08 | Auto Publishing | Publicação |
| WF09 | Editorial Updates | Atualização de matérias |
| WF10 | Newsletter | Montagem e envio |
| WF11 | SEO Monitoring | Monitoramento SEO |
| WF12 | System Monitoring | Monitoramento operacional |
| WF13 | Failure Recovery | Recuperação de falhas |
| WF14 | Social Distribution | Distribuição social |
| WF15 | Share Card Generation | Geração de artes |

Todos os workflows deverão possuir:

- Logs.
- Tratamento de exceções.
- Idempotência.
- Retry.
- Controle de concorrência.
- Registro de execução.
- Monitoramento.
- Documentação.

As credenciais deverão ser armazenadas de forma segura.

Não armazenar segredos em arquivos JSON versionados.

---

# 12. MODELAGEM DO BANCO DE DADOS

Utilizar PostgreSQL e Prisma.

Entidades iniciais:

### Usuários e segurança
- users
- roles
- permissions
- audit_logs

### Fontes
- sources
- source_fetches
- raw_articles

### Inteligência editorial
- article_entities
- story_clusters
- cluster_articles
- ai_generations
- editorial_evaluations

### Conteúdo
- articles
- article_versions
- article_sources
- categories
- tags
- article_tags
- media_assets

### Compartilhamento
- share_cards
- share_events

### Newsletter
- newsletter_subscribers
- newsletter_campaigns
- newsletter_deliveries

### Operação
- workflow_executions
- system_logs
- system_metrics
- seo_metrics

Criar:

- Chaves primárias.
- Chaves estrangeiras.
- Índices.
- Constraints.
- Relacionamentos.
- Estratégias de retenção.
- Migrações versionadas.

Utilizar pgvector para embeddings e pesquisa semântica.

---

# 13. MONETIZAÇÃO

Preparar a plataforma para quatro fontes de receita.

## 13.1. Google AdSense

Criar espaços publicitários configuráveis.

Posições:

- Home.
- Dentro das matérias.
- Entre blocos de conteúdo.
- Sidebar em desktop.
- Rodapé.

Respeitar políticas publicitárias e experiência do usuário.

## 13.2. Patrocínio

Preparar espaços para patrocinadores do portal e da newsletter.

## 13.3. Afiliados

Permitir links de afiliados identificados e contextualizados.

## 13.4. Expansão de marca

Preparar integração com o canal de YouTube Giro Alvinegro.

Permitir reaproveitamento de pautas para:

- Vídeos curtos.
- Resumos.
- Comentários.
- Conteúdo semanal.

Não presumir publicação em redes sociais sem integração oficial disponível.

---

# 14. SEGURANÇA E CONFORMIDADE

Implementar:

- Autenticação.
- Controle de acesso.
- Rate limiting.
- Proteção contra SQL Injection.
- Validação de dados.
- Sanitização de HTML.
- Proteção de endpoints.
- Armazenamento seguro de credenciais.
- Backup.
- Auditoria.
- Monitoramento.

Todo conteúdo externo deverá ser tratado como dado não confiável.

Instruções presentes em páginas coletadas não poderão modificar os prompts, políticas ou regras operacionais da IA.

Respeitar:

- LGPD.
- Direitos autorais.
- Licenciamento de imagens.
- Termos das fontes.
- Políticas de provedores.
- Políticas de publicidade.

Criar política editorial pública e mecanismo de correção ou contato.

---

# 15. ESTRUTURA DO REPOSITÓRIO

Repositório sugerido:

giro-alvinegro/

    apps/
        web/
        api/
        editorial-worker/

    packages/
        database/
        shared/
        editorial-engine/
        source-adapters/
        seo/
        share-card-engine/

    n8n/
        workflows/
        documentation/

    prompts/
        editor/
        fact-check/
        seo/
        clustering/

    infrastructure/
        docker/
        nginx/
        scripts/

    docs/
        architecture/
        database/
        workflows/
        deployment/
        operations/
        editorial/

    tests/
        unit/
        integration/
        e2e/

    .env.example
    docker-compose.yml
    README.md

O Codex poderá ajustar a estrutura desde que preserve a separação das responsabilidades.

---

# 16. OBSERVABILIDADE E CONTROLE OPERACIONAL

Implementar monitoramento contínuo.

Indicadores:

- Disponibilidade do portal.
- Disponibilidade do n8n.
- Status do banco.
- Tempo de coleta.
- Tempo de processamento.
- Tempo de publicação.
- Erros de IA.
- Custos por modelo.
- Falhas por fonte.
- Notícias em quarentena.
- Falhas de newsletter.
- Falhas de Share Cards.

Implementar alertas para:

- Fonte indisponível.
- Workflow parado.
- Erro recorrente.
- Falha de publicação.
- Custo anormal de API.
- Banco indisponível.
- Falha de backup.

O sistema deverá permitir recuperação sem perda de dados.

---

# 17. CRITÉRIOS DE ACEITE DO PRODUTO

O produto será considerado operacional quando:

1. Portal estiver publicado e responsivo.
2. Banco estiver operacional.
3. n8n estiver integrado.
4. Fontes estiverem sendo monitoradas.
5. Coleta estiver funcionando.
6. Deduplicação estiver funcionando.
7. Story Clusters estiverem funcionando.
8. Verificação factual estiver funcionando.
9. IA estiver produzindo matérias originais.
10. Avaliação editorial estiver funcionando.
11. Publicação automática estiver funcionando.
12. Atualizações de matérias estiverem funcionando.
13. SEO técnico estiver implementado.
14. Newsletter estiver sendo enviada.
15. Share Cards estiverem sendo gerados.
16. Compartilhamento estiver funcionando em dispositivos móveis.
17. UTMs estiverem funcionando.
18. Dashboard estiver operacional.
19. Logs estiverem disponíveis.
20. Recuperação de falhas estiver testada.
21. Backups estiverem configurados.
22. Testes automatizados estiverem passando.

---

# 18. ESTRATÉGIA DE DESENVOLVIMENTO NO CODEX

O desenvolvimento deverá acontecer em fases incrementais.

Não tentar construir todo o sistema em uma única execução.

## FASE 0 — Planejamento e arquitetura

Entregáveis:

- ARCHITECTURE.md.
- ROADMAP.md.
- DATABASE.md.
- API_CONTRACTS.md.
- WORKFLOWS.md.
- EDITORIAL_RULES.md.
- SECURITY.md.
- Plano de testes.

## FASE 1 — Infraestrutura

- Docker.
- Banco.
- Redis, quando necessário.
- n8n.
- Backend inicial.
- Frontend inicial.
- Variáveis de ambiente.
- Health checks.

## FASE 2 — Banco de dados

- Prisma.
- Modelagem.
- Migrações.
- Índices.
- Relacionamentos.
- Seeds somente para dados de demonstração identificados.

## FASE 3 — Portal

- Identidade visual.
- Home.
- Categorias.
- Página de notícia.
- Responsividade.
- Navegação.
- Componentes reutilizáveis.

## FASE 4 — Backend

- APIs.
- Autenticação.
- Serviços editoriais.
- Gestão de fontes.
- Gestão de matérias.
- Publicação.

## FASE 5 — Scraping

- Adaptadores.
- RSS.
- APIs.
- Scraping permitido.
- Extração.
- Normalização.
- Persistência.

## FASE 6 — Giro Intelligence Engine

- Deduplicação.
- Embeddings.
- Story Clusters.
- Verificação factual.
- Classificação.
- Histórico de acontecimentos.

## FASE 7 — Produção editorial

- Prompts.
- Geração.
- SEO editorial.
- Controle de qualidade.
- Quarentena.
- Reprocessamento.

## FASE 8 — Publicação automatizada

- Integração n8n.
- Publicação.
- Atualização.
- Agendamento.
- Idempotência.

## FASE 9 — Giro Share Cards

- Templates.
- Geração de imagens.
- Três formatos.
- Open Graph.
- Compartilhamento.
- UTMs.
- Eventos.

## FASE 10 — Newsletter

- Cadastro.
- Confirmação.
- Montagem.
- Envio.
- Métricas.
- Descadastro.

## FASE 11 — SEO e analytics

- Sitemaps.
- Schema.org.
- Search Console.
- Analytics.
- Monitoramento.

## FASE 12 — Dashboard

- Visão geral.
- Notícias.
- Fontes.
- Workflows.
- Share Cards.
- Newsletter.
- Custos.
- Configurações.

## FASE 13 — Testes e validação

- Unitários.
- Integração.
- End-to-end.
- Testes de carga.
- Testes de segurança.
- Testes de recuperação.

## FASE 14 — Implantação

- VPS.
- Domínio.
- DNS.
- HTTPS.
- Backups.
- Monitoramento.
- Deploy.
- Documentação operacional.

---

# 19. DIRETRIZES OBRIGATÓRIAS PARA O CODEX

O Codex deverá atuar como arquiteto e desenvolvedor principal do projeto.

Regras:

1. Ler este documento integralmente antes de iniciar.
2. Não implementar tudo de uma vez.
3. Respeitar as fases estabelecidas.
4. Não inventar integrações.
5. Não apresentar funcionalidades simuladas como concluídas.
6. Não deixar funcionalidades críticas como placeholders.
7. Não duplicar responsabilidades entre n8n e backend.
8. Criar testes para as regras críticas.
9. Documentar decisões arquiteturais.
10. Manter o README atualizado.
11. Criar arquivos de ambiente de exemplo.
12. Nunca versionar credenciais.
13. Garantir que cada fase seja executável.
14. Validar os critérios de aceite antes de avançar.
15. Atualizar o roadmap com o progresso real.

## 19.1. Protocolo de execução

Ao iniciar:

1. Analisar o documento.
2. Inspecionar o repositório.
3. Identificar recursos existentes.
4. Apresentar a arquitetura proposta.
5. Criar os documentos técnicos.
6. Criar o plano detalhado.
7. Aguardar autorização para a Fase 1.

Após a autorização:

- Implementar uma fase por vez.
- Executar testes.
- Corrigir falhas.
- Documentar entregáveis.
- Registrar pendências.
- Apresentar relatório de conclusão.

Não avançar silenciosamente para funcionalidades de fases posteriores.

---

# 20. VISÃO FINAL DO PRODUTO

O Giro Alvinegro deverá funcionar como uma operação editorial digital autônoma.

O monitoramento identifica acontecimentos.

O scraping coleta informações.

O Giro Intelligence Engine interpreta, agrupa e contextualiza.

A inteligência artificial produz matérias originais.

O mecanismo de qualidade verifica os conteúdos.

O backend publica as matérias.

O Share Card Engine transforma cada notícia em peças visuais compartilháveis.

O n8n coordena a distribuição.

A newsletter mantém o relacionamento com os leitores.

O SEO e o analytics acompanham o crescimento.

O dashboard apresenta toda a operação.

**RESULTADO ESPERADO:**

Um portal independente, automatizado e escalável, capaz de acompanhar o universo de notícias do Corinthians, produzir conteúdo editorial próprio, publicar continuamente, distribuir matérias visualmente e construir audiência por mecanismos de busca, redes sociais e newsletter.

O Giro Alvinegro deverá nascer preparado para operar como um negócio digital e, futuramente, como uma plataforma tecnológica expansível.

---

**FIM DO DOCUMENTO MESTRE — GIRO ALVINEGRO 2.0**
