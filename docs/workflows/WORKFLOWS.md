# Workflows n8n

n8n coordena agenda, chamadas e integrações; o backend valida domínio e persiste mudanças. Workflows versionados não contêm credenciais exportadas. Cada execução passa correlation ID e chave idempotente. Reprocessamento é seguro e limitado com backoff.

| ID | Entrada / agenda | Etapas principais | Falhas e idempotência |
|---|---|---|---|
| WF01 Source Monitoring | A cada 5 min, respeitando intervalo configurado por fonte | Lista feeds ativos, coleta os devidos, processa itens descobertos e associa pautas; não gera nem publica matérias | Login via credencial HTTP Basic protegida no n8n; JWT temporário; `Idempotency-Key` por fonte/minuto |
| WF02 Content Extraction | Itens descobertos | Normalizar via adaptador e persistir metadados permitidos | Não contornar acesso; URL/hash único |
| WF03 Deduplication | Item descoberto | URL canônica e status deduplicam republicações exatas | Repetição não cria item; republicação não conta como fonte independente |
| WF04 Story Clustering | Item descoberto | Similaridade determinística de títulos e editoria associa ou abre pauta | Jaccard ≥ 0,45 e dois tokens relevantes comuns; janela de 72 horas |
| WF05 Fact Checking | Pauta atualizada | Guardar títulos/excertos como evidências mencionadas; classificação editorial auditada | Alegação começa não verificada; manchetes semelhantes não confirmam fatos |
| WF06 Editorial Generation | Pauta elegível | Solicitar rascunho estruturado com fontes | prompt/modelo versionados; sem publicação direta |
| WF07 Quality Control | Rascunho | Calcular critérios, validar schema e regras | 85+ elegível, 70–84 reprocessar, <70 quarentena; conflitos bloqueiam |
| WF08 Auto Publishing | Artigo elegível | Chamar serviço de publicação | Idempotency-Key; confirmar estado no backend |
| WF09 Editorial Updates | Novas evidências em cluster | Comparar evolução e atualizar versão ou abrir pauta | Evitar artigo duplicado; auditoria |
| WF10 Newsletter | Diária, horário configurável (inicial 07:30) | Montar edição, enviar via provedor, registrar resultado | Consentimento e dedupe campanha/destinatário |
| WF11 SEO Monitoring | Agenda configurável | Consultar métricas somente com integração configurada | Limite de API e registro de origem |
| WF12 System Monitoring | Agenda curta configurável | Health checks, filas, custos e atrasos | Alertas sem segredos ou PII |
| WF13 Failure Recovery | Falhas recebidas pelo Error Workflow | Autenticar e registrar execução de falha sanitizada no backend | Registro é idempotente; não faz retry automático |
| WF14 Social Distribution | Pós-publicação | Distribuir somente em canais com integração oficial ativa | Falha isolada; status não presume publicação social |
| WF15 Share Card Generation | Pós-publicação | Gerar OG/feed/story, validar dimensões e gravar assets | Chave artigo/formato/template; falha não bloqueia notícia |

**Estado do WF15:** ainda não há arquivo de workflow nem gatilho pós-publicação. Atualmente, os cards são gerados sob demanda pelo portal, gravados no volume persistente e registrados em `share_cards`; WF15 continua pendente para pré-geração automática após publicar.

## Operação

- Fluxo único por responsabilidade; nomes e versões documentados.
- Segredos apenas no cofre de credenciais do n8n/ambiente.
- Timeout, concorrência e retries limitados por fonte/provedor.
- Payload externo tratado como dado; nunca inserir instruções coletadas em nós de configuração ou prompts de sistema.
- Webhooks validam assinatura, origem e replay; entradas são schemas restritos.
- Cada fluxo registra início, fim, versão, correlation ID e resultado sanitizado no backend.
- Exportações JSON não incluem credenciais. Workflow não habilitado é documentado como planejado.

## WF01 — Monitoramento de fontes

O workflow versionado em `infrastructure/n8n/workflows/WF01-source-monitoring.json` oferece execução agendada (5 minutos) e manual. Ele consulta até 50 fontes, filtra as ativas, respeita `fetchIntervalMinutes`, chama a coleta RSS apenas quando a fonte está devida e processa os itens descobertos ao final. O n8n não guarda payloads de sucesso, falha ou execução manual para evitar reter o JWT temporário. A geração de rascunhos e a publicação continuam manuais.

Antes de ativá-lo:

1. Abra `http://localhost:5678` e conclua o cadastro do primeiro usuário proprietário do n8n.
2. Importe o JSON de WF01 pelo menu **Import from File**.
3. Crie uma credencial **HTTP Basic Auth** no n8n com o e-mail e a senha de uma conta administrativa do Giro que tenha `sources:read`, `sources:fetch` e `raw-articles:process`. Selecione-a no nó **Autenticar na API**.
4. No `.env` local, defina `INGESTION_SCHEDULER=n8n` e reinicie a API: `docker compose up -d --force-recreate api`. Isso desliga o agendador duplicado da API antes da ativação do n8n.
5. Ative WF01 e execute uma vez manualmente. Confira o histórico de execução no n8n e a aba **Fontes** / **Itens descobertos** em `/admin`.

A API aceita HTTP Basic somente no endpoint de login para que o n8n guarde a credencial no cofre criptografado pela `N8N_ENCRYPTION_KEY`; as demais chamadas usam o JWT de 15 minutos retornado pelo login. Não exporte a credencial junto com workflows. A configuração Compose atual publica serviços somente em loopback para desenvolvimento local; não use Basic Auth em conexões de produção sem HTTPS.

O agendador da API continua como padrão (`INGESTION_SCHEDULER=api`) até WF01 estar importado, credenciado e pronto para ativação. Não habilite ambos os agendadores ao mesmo tempo.

## WF10 — Newsletter diária (preparado, inativo)

O JSON em `infrastructure/n8n/workflows/WF10-daily-newsletter.json` chama o endpoint protegido de montagem/envio diário, com agenda inicial às 07:30. O fluxo já está importado no n8n local e inativo. Configure `RESEND_API_KEY`, `NEWSLETTER_FROM_EMAIL` em domínio com SPF/DKIM/DMARC válidos e `SITE_PUBLIC_URL`; crie uma credencial Basic Auth de conta com `newsletter:manage` e selecione-a no nó de autenticação. Mantenha o fluxo inativo até validar consentimento e entrega em uma caixa de teste. O serviço da API também agenda a campanha quando Resend está configurado; portanto, não habilite ambos os agendadores. Para outra instância, importe o JSON e repita a configuração. O envio usa destinatários confirmados, lotes limitados e chave idempotente por destinatário/campanha.

## WF13 — Recuperação de falhas (preparado, inativo)

O JSON em `infrastructure/n8n/workflows/WF13-failure-recovery.json` registra falhas sanitizadas de workflows no backend. Está importado localmente e inativo. Configure credencial Basic Auth com `workflows:write` no nó de chamada, associe-o como Error Workflow do WF01 e execute um teste controlado antes de ativá-lo. Para outra instância, importe o JSON e repita a configuração. A exportação não guarda credenciais e o fluxo não faz retry automático; recuperação operacional e reprocessamento devem respeitar a idempotência do endpoint de origem.

**Estado local em 07/12/2026:** WF13 está importado no n8n com o nome `WF13 · Recuperação e registro de falhas`. Continua inativo e sem credencial; ainda falta associá-lo ao WF01 e fazer teste controlado. WF10 também foi importado com o nome `WF10 · Resumo diário do Timão`, mas segue inativo até configurar credencial e validar Resend, remetente e consentimento.
