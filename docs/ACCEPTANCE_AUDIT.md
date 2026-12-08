# Auditoria dos critérios de aceite do documento mestre

Verificação local em 08/12/2026. “Concluído localmente” não significa operação pública em produção.

| # | Critério do documento mestre | Estado verificado | Evidência / pendência |
|---:|---|---|---|
| 1 | Portal publicado e responsivo | Parcial | Home e `/noticias` respondem `200` localmente. Ainda falta domínio, VPS, DNS e HTTPS público. |
| 2 | Banco operacional | Concluído localmente | PostgreSQL saudável no Compose; prontidão da API consulta o banco. |
| 3 | n8n integrado | Parcial | Instância local saudável. WF01 monitora fontes; WF10 e WF13 estão importados, mas inativos e sem credenciais. |
| 4 | Fontes monitoradas | Parcial | Quatro feeds ativos tiveram 144 coletas cada; Gazeta/Central retornaram itens, GE/UOL não. Cinco erros temporários de redirecionamento da Gazeta foram seguidos por oito coletas bem-sucedidas. Sou Timão foi validado e cadastrado inativo, aguardando ativação auditada. |
| 5 | Coleta funcionando | Concluído localmente, com falhas pontuais | 576 tentativas nas últimas 24 horas; 67 itens retornados pela Gazeta e Central. Cinco redirecionamentos da Gazeta falharam temporariamente; a sequência recente voltou a responder. |
| 6 | Deduplicação funcionando | Concluído localmente | Deduplicação determinística e semântica; integração real com Gemini/pgvector registrada no plano de testes. |
| 7 | Story Clusters funcionando | Concluído localmente | Banco contém pautas abertas e arquivadas; agrupamento lexical e semântico implementado. |
| 8 | Verificação factual funcionando | Parcial | Alegações/evidências e revisão auditada existem. Fact-check automático completo não está implementado; classificação depende de revisão editorial. |
| 9 | IA produz matérias originais | Parcial | Geração estruturada Gemini e padrão editorial implementados; duas matérias estão publicadas. Expandir exige revisar evidências e pautas no painel. |
| 10 | Avaliação editorial funcionando | Concluído localmente | Rubrica ponderada, bloqueios, estados e gates de publicação cobertos pelo código e testes unitários. |
| 11 | Publicação automática funcionando | Parcial, gates automáticos implementados | Ao salvar uma revisão factual válida, a geração cria matéria e arte individual. Score 85+, duas fontes independentes e evidência favorável seguem para publicação automática após revalidação de evidências e imagem; a classificação factual ainda exige revisão humana porque os trechos RSS não garantem fact-check automático confiável. |
| 12 | Atualizações de matérias funcionando | Implementado; falta E2E | API e painel têm edição/correção com versões e auditoria; falta validar o fluxo completo em navegador autenticado. |
| 13 | SEO técnico implementado | Concluído localmente | Metadados canônicos, schema, `robots.txt`, sitemap geral e news sitemap respondem `200`. Search Console e Analytics ainda não configurados. |
| 14 | Newsletter enviando | Implementado; aguardando serviço externo | Consentimento, confirmação, descadastro e envio Resend estão no código. Faltam chave, domínio/remetente verificado e teste controlado. |
| 15 | Share Cards gerados | Parcial | Os seis PNG OG/feed/story das matérias publicadas estão no volume durável `share_cards_data`, com hashes/URLs/versões em `share_cards`. WF15 ainda falta para pré-geração no evento de publicação. |
| 16 | Compartilhamento móvel funcionando | Implementado; falta E2E móvel | Web Share API, links por canal, cópia e download têm fallback. Falta teste em dispositivo/navegador móvel real. |
| 17 | UTMs funcionando | Implementado | Links de compartilhamento montam `utm_source`, `utm_medium`, `utm_campaign` e `utm_content`; falta validar atribuição em Analytics real. |
| 18 | Dashboard operacional | Parcial | Indicadores locais de matérias, coleta, fontes, workflows, custos disponíveis, compartilhamentos e newsletter. Visitas e cliques dependem de integrações externas. |
| 19 | Logs disponíveis | Implementado localmente | API, Compose e painel registram eventos; falta validar retenção/alertas de produção. |
| 20 | Recuperação de falhas testada | Não concluído | WF13 registra falhas, mas está inativo, sem credencial e sem retry automático; falta associar ao WF01 e fazer teste controlado. |
| 21 | Backups configurados | Não concluído | Procedimento está documentado, mas não há backup externo recorrente nem restauração isolada validada. |

## Próximas ações para fechar os critérios

1. Autenticar na central editorial, revisar as quatro pautas novas com múltiplas fontes e publicar somente as que cumprirem as regras editoriais.
2. Ativar pelo painel o feed Sou Timão já validado; confirmar ou substituir GE/UOL sem itens recentes. Manter ativa somente fonte com feed atual e uso permitido.
3. Definir domínio/VPS, e-mail de correções e segredos de produção; executar deploy e validar HTTPS.
4. Configurar Resend, Search Console, Analytics, alertas e backup externo; testar newsletter e restauração antes de lançamento.
5. Concluir WF15 para pré-gerar Share Cards na publicação; configurar credenciais n8n e validar WF01/WF10/WF13 sem duplicar agendadores.
6. Executar E2E público/admin, mobile, carga e auditoria de segurança em ambiente de homologação.

O passo a passo de produção está em [DEPLOYMENT.md](DEPLOYMENT.md); o estado das fases está em [ROADMAP.md](ROADMAP.md) e a execução de validação em [TEST_PLAN.md](TEST_PLAN.md).
