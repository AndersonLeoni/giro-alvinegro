# Workflows n8n

n8n coordena agenda, chamadas e integrações; o backend valida domínio e persiste mudanças. Workflows versionados não contêm credenciais exportadas. Cada execução passa correlation ID e chave idempotente. Reprocessamento é seguro e limitado com backoff.

| ID | Entrada / agenda | Etapas principais | Falhas e idempotência |
|---|---|---|---|
| WF01 Source Monitoring | Por fonte, padrão inicial 5 min configurável | Backend agenda feeds RSS ativos; coleta manual via `POST /api/v1/admin/sources/{id}/fetch` | Chave idempotente fonte/janela; intervalos por fonte |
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
| WF13 Failure Recovery | Falhas elegíveis | Reenfileirar com teto, backoff e DLQ/quarentena | Não repetir efeitos não idempotentes |
| WF14 Social Distribution | Pós-publicação | Distribuir somente em canais com integração oficial ativa | Falha isolada; status não presume publicação social |
| WF15 Share Card Generation | Pós-publicação | Gerar OG/feed/story, validar dimensões e gravar assets | Chave artigo/formato/template; falha não bloqueia notícia |

## Operação

- Fluxo único por responsabilidade; nomes e versões documentados.
- Segredos apenas no cofre de credenciais do n8n/ambiente.
- Timeout, concorrência e retries limitados por fonte/provedor.
- Payload externo tratado como dado; nunca inserir instruções coletadas em nós de configuração ou prompts de sistema.
- Webhooks validam assinatura, origem e replay; entradas são schemas restritos.
- Cada fluxo registra início, fim, versão, correlation ID e resultado sanitizado no backend.
- Exportações JSON não incluem credenciais. Workflow não habilitado é documentado como planejado.
