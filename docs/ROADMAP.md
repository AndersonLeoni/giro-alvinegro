# Roadmap

Escopo organizado conforme o documento mestre. Cada fase tem critérios de saída; dependências externas não configuradas são registradas como pendências, não simuladas.

| Fase | Escopo | Saída verificável | Estado |
|---|---|---|---|
| 0 | Planejamento e arquitetura | Arquitetura, roadmap, modelo de dados, contratos, workflows, regras editoriais, segurança e plano de validação | Concluída |
| 1 | Infraestrutura | Aplicações esqueleto, configuração local, serviços e health checks | Concluída; builds, Compose e health checks executados |
| 2 | Banco | Schema Prisma, migrações e seed exclusivamente demonstrativo | Concluída; validação, geração, compilação, migration e seed executadas |
| 3 | Portal | Identidade, navegação e páginas públicas responsivas sem notícias falsas | Concluída; home, editorias, notícias, matéria e sobre com layout responsivo |
| 4 | Backend | API, autenticação e gestão de fontes/artigos | Concluída; API, RBAC, auditoria, concorrência e gates de publicação conectados ao PostgreSQL |
| 5 | Ingestão | Adaptadores permitidos, extração, normalização e persistência | Implementada; quatro feeds ativos tiveram 144 coletas cada nas últimas 24h: Gazeta retornou 17 itens, Central 50, GE/UOL zero; cinco erros temporários de redirecionamento da Gazeta foram seguidos por coletas bem-sucedidas. O feed do Sou Timão foi validado e cadastrado inativo, aguardando ativação auditada no painel. |
| 6 | Intelligence Engine | Deduplicação, clusters, evidências e avaliação factual | Parcial: deduplicação determinística e semântica validadas por teste integrado com Gemini/pgvector, busca exata, fallback e corte conservador; extração semântica de alegações e fact checking automático ainda pendem |
| 7 | Produção editorial | Geração estruturada, qualidade, quarentena e reprocessamento; matérias de resultado incluem ficha da partida com dados verificados | Geração inicia ao salvar revisão elegível; Gemini estruturado, rubrica ponderada, bloqueios factuais e padrão visual. Trechos RSS ainda não sustentam classificação factual totalmente automática |
| 8 | Publicação | Publicação, atualização, agendamento, idempotência e acompanhamento operacional | Parcialmente automática: artigos 85+ com duas fontes e evidências revisadas entram em publicação agendada, com revalidação de gates; aprovação factual inicial ainda exige revisão humana. WF01 ativo; WF13 ainda precisa de credencial, associação e teste |
| 9 | Share Cards | Templates e três formatos, metadados, UTMs e eventos | Geração dinâmica PNG verificada em OG 1200×630, feed 1080×1350 e story 1080×1920; SVGs locais são rasterizados sem duplicar manchetes. PNGs agora ficam no volume durável `share_cards_data`; hash, URL e versão são gravados idempotentemente em `share_cards`. Prévia, download, compartilhamento, UTMs e eventos estão implementados. WF15 ainda pende para pré-gerar os formatos no evento de publicação. |
| 10 | Newsletter | Consentimento, double opt-in, envio e descadastro | Implementada em código com confirmação, descadastro, campanhas idempotentes e envio em lotes via Resend; WF10 importado e inativo no n8n local; depende de chave, remetente verificado, DNS e credencial antes de enviar |
| 11 | SEO e analytics | Metadados, sitemaps, dados estruturados e integrações configuradas | SEO técnico implementado: metadados canônicos, Organization/NewsArticle/BreadcrumbList, robots, sitemap geral e news sitemap; Search Console/Analytics ainda dependem dos IDs e validação de propriedade |
| 12 | Dashboard | Operação editorial, fontes, execuções, compartilhamento e métricas | Visão geral, workflows, compartilhamentos e newsletter conectados a métricas disponíveis; visitas e telemetria de entrega/cliques exigem integrações externas e webhooks |
| 13 | Validação | Testes unitários, integração, E2E, carga, segurança e recuperação | Parcial: 10 testes unitários, teste integrado real de agrupamento Gemini/pgvector, validação Prisma, builds API/web, migração, Compose local/produção e smoke HTTP passaram. E2E abrangente, carga, auditoria de segurança e restauração de backup ainda pendem |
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
