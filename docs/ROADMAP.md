# Roadmap

Escopo organizado conforme o documento mestre. Cada fase tem critérios de saída; dependências externas não configuradas são registradas como pendências, não simuladas.

| Fase | Escopo | Saída verificável | Estado |
|---|---|---|---|
| 0 | Planejamento e arquitetura | Arquitetura, roadmap, modelo de dados, contratos, workflows, regras editoriais, segurança e plano de validação | Concluída |
| 1 | Infraestrutura | Aplicações esqueleto, configuração local, serviços e health checks | Concluída; builds, Compose e health checks executados |
| 2 | Banco | Schema Prisma, migrações e seed exclusivamente demonstrativo | Concluída; validação, geração, compilação, migration e seed executadas |
| 3 | Portal | Identidade, navegação e páginas públicas responsivas sem notícias falsas | Concluída; home, editorias, notícias, matéria e sobre com layout responsivo |
| 4 | Backend | API, autenticação e gestão de fontes/artigos | Concluída; API, RBAC, auditoria, concorrência e gates de publicação conectados ao PostgreSQL |
| 5 | Ingestão | Adaptadores permitidos, extração, normalização e persistência | Implementada; quatro feeds estão ativos. Na leitura de 07/12/2026, Gazeta Esportiva e Central do Timão retornaram itens recentes; GE e UOL tiveram 62 coletas cada, sem itens. O feed do Sou Timão foi validado (RSS anunciado no próprio site, publicações recentes e sem bloqueio no `robots.txt`) e está cadastrado inativo, aguardando ativação auditada pelo painel. Validação de rede, deduplicação por URL, agendamento e histórico de coleta estão implementados. |
| 6 | Intelligence Engine | Deduplicação, clusters, evidências e avaliação factual | Parcial: deduplicação determinística e semântica validadas por teste integrado com Gemini/pgvector, busca exata, fallback e corte conservador; extração semântica de alegações e fact checking automático ainda pendem |
| 7 | Produção editorial | Geração estruturada, qualidade, quarentena e reprocessamento; matérias de resultado incluem ficha da partida com dados verificados | Implementada com Gemini estruturado, rubrica ponderada, bloqueios factuais, revisão auditada e padrão editorial obrigatório; a revisão e publicação continuam humanas |
| 8 | Publicação | Publicação, atualização, agendamento, idempotência e acompanhamento operacional | Implementada no backend/painel; WF01 registra início e sucesso e segue como único fluxo publicado no n8n local; WF13 foi importado, mas precisa de credencial, associação ao WF01 e teste |
| 9 | Share Cards | Templates e três formatos, metadados, UTMs e eventos | Geração dinâmica PNG verificada em OG 1200×630, feed 1080×1350 e story 1080×1920; prévia, download, compartilhamento, UTMs e eventos anonimizados implementados. SVGs locais são rasterizados para as artes e têm textos embutidos removidos para evitar duplicação de manchete. Persistência dos arquivos e registros `share_cards`, armazenamento durável e workflow WF15 ainda pendem. |
| 10 | Newsletter | Consentimento, double opt-in, envio e descadastro | Implementada em código com confirmação, descadastro, campanhas idempotentes e envio em lotes via Resend; WF10 importado e inativo no n8n local; depende de chave, remetente verificado, DNS e credencial antes de enviar |
| 11 | SEO e analytics | Metadados, sitemaps, dados estruturados e integrações configuradas | SEO técnico implementado: metadados canônicos, Organization/NewsArticle/BreadcrumbList, robots, sitemap geral e news sitemap; Search Console/Analytics ainda dependem dos IDs e validação de propriedade |
| 12 | Dashboard | Operação editorial, fontes, execuções, compartilhamento e métricas | Visão geral, workflows, compartilhamentos e newsletter conectados a métricas disponíveis; visitas e telemetria de entrega/cliques exigem integrações externas e webhooks |
| 13 | Validação | Testes unitários, integração, E2E, carga, segurança e recuperação | Parcial: 8 testes unitários, teste integrado real de agrupamento Gemini/pgvector, validação Prisma, builds API/web, migração, Compose local/produção e smoke HTTP passaram. E2E abrangente, carga, auditoria de segurança e restauração de backup ainda pendem |
| 14 | Implantação | Domínio, HTTPS, backups, monitoração e deploy documentado | Compose de produção, Caddy/TLS e guia documentados; site permanece local. Domínio/VPS, segredos de produção, backup/restauração e execução do deploy dependem do operador |

## Dependências transversais

- Definição de domínio e ambiente de hospedagem para implantação.
- Credenciais e termos de provedores para IA, e-mail, analytics e object storage.
- Revisão de permissões/termos das fontes antes de ativar cada adaptador.
- Licença ou autorização de imagens antes de usá-las em conteúdo publicado.
- Newsletter requer chave Resend e remetente/domínio verificados; o cadastro não deve ser anunciado até essa configuração e o canal de contato editorial da política de privacidade estarem definidos.
- A política editorial está publicada; `EDITORIAL_CONTACT_EMAIL` precisa apontar para uma caixa monitorada antes do lançamento para receber correções e contatos.
- Não gerar/publicar notícias em massa a partir de pautas: cada matéria deve cumprir evidências, revisão e padrão editorial.
- Capas originais do Giro são registradas como mídia própria; imagens externas exigem licença e URL pública registradas no ativo de mídia.

## Regra de avanço

Concluir e revisar uma fase antes de avançar para a seguinte. Mudanças de escopo atualizam este arquivo e os documentos afetados. O protocolo mestre exige autorização explícita antes da Fase 1.
