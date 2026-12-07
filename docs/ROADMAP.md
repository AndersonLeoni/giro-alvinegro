# Roadmap

Escopo organizado conforme o documento mestre. Cada fase tem critérios de saída; dependências externas não configuradas são registradas como pendências, não simuladas.

| Fase | Escopo | Saída verificável | Estado |
|---|---|---|---|
| 0 | Planejamento e arquitetura | Arquitetura, roadmap, modelo de dados, contratos, workflows, regras editoriais, segurança e plano de validação | Concluída |
| 1 | Infraestrutura | Aplicações esqueleto, configuração local, serviços e health checks | Concluída; builds, Compose e health checks executados |
| 2 | Banco | Schema Prisma, migrações e seed exclusivamente demonstrativo | Concluída; validação, geração, compilação, migration e seed executadas |
| 3 | Portal | Identidade, navegação e páginas públicas responsivas sem notícias falsas | Concluída; home, editorias, notícias, matéria e sobre com layout responsivo |
| 4 | Backend | API, autenticação e gestão de fontes/artigos | Concluída; API, RBAC, auditoria, concorrência e gates de publicação conectados ao PostgreSQL |
| 5 | Ingestão | Adaptadores permitidos, extração, normalização e persistência | Concluída; feeds RSS de Gazeta Esportiva, Central do Timão, GE Corinthians e UOL Corinthians verificados e ativos no ambiente local, validação de rede, deduplicação por URL, agendamento e histórico de coleta |
| 6 | Intelligence Engine | Deduplicação, clusters, evidências e avaliação factual | Concluída; agrupamento determinístico, pautas, alegações revisáveis e evidências auditadas |
| 7 | Produção editorial | Geração estruturada, qualidade, quarentena e reprocessamento; matérias de resultado incluem ficha da partida com placar, gols, escalações e arbitragem quando verificados | Em implementação; Gemini estruturado, rubrica ponderada, bloqueios factuais, revisão auditada de alegações e evidências por fonte na central editorial, gate editorial e ficha completa de Remo 0 x 3 Corinthians publicada localmente após revisão |
| 8 | Publicação | Publicação, atualização, agendamento e idempotência; área editorial para acompanhar pautas, coleta, matérias, fontes e publicar com os gates do backend | Em implementação; painel `/admin` com agendamento de matérias qualificadas, publicação idempotente, correções versionadas e revalidação automática no horário marcado; WF01 publicado no n8n local, credencial no cofre e coleta validada; falta instrumentar execuções do n8n no painel e validar publicação agendada ponta a ponta |
| 9 | Share Cards | Templates e três formatos, metadados, UTMs e eventos | Em implementação; primeiro formato Open Graph dinâmico 1200×630 por matéria publicado localmente; pendentes formatos feed/story, UTMs e eventos |
| 10 | Newsletter | Consentimento, double opt-in, envio e descadastro | Não iniciada |
| 11 | SEO e analytics | Metadados, sitemaps, dados estruturados e integrações configuradas | Não iniciada |
| 12 | Dashboard | Operação editorial, fontes, execuções, compartilhamento e métricas | Não iniciada |
| 13 | Validação | Testes unitários, integração, E2E, carga, segurança e recuperação | Parcial; build web e imagem de produção aprovados, health checks local e smoke test de home/notícias/API aprovados; ainda sem suíte automatizada nem restauração de backup validada |
| 14 | Implantação | Domínio, HTTPS, backups, monitoração e deploy documentado | Configuração Docker de produção, proxy Caddy/TLS e procedimento documentados; aguarda domínio, VPS, segredos de produção, backup testado e execução do deploy |

## Dependências transversais

- Definição de domínio e ambiente de hospedagem para implantação.
- Credenciais e termos de provedores para IA, e-mail, analytics e object storage.
- Revisão de permissões/termos das fontes antes de ativar cada adaptador.
- Licença ou autorização de imagens antes de usá-las em conteúdo publicado.
- Capas originais do Giro são registradas como mídia própria; imagens externas exigem licença e URL pública registradas no ativo de mídia.

## Regra de avanço

Concluir e revisar uma fase antes de avançar para a seguinte. Mudanças de escopo atualizam este arquivo e os documentos afetados. O protocolo mestre exige autorização explícita antes da Fase 1.
