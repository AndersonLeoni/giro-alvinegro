# Produção editorial com Gemini

O endpoint `POST /api/v1/admin/clusters/:id/generate-draft` gera uma reportagem estruturada com `GEMINI_MODEL` e uma arte individual com `GEMINI_IMAGE_MODEL`. Ambas usam `GEMINI_API_KEY`, lida somente no ambiente da API; os PNGs originais ficam no volume persistente `article_media_data` e são vinculados como mídia `OWNED` antes de agendar a publicação.

## Pré-condições e proteção editorial

- Exige permissão `articles:write`, uma chave `Idempotency-Key` de 8 a 200 caracteres e uma pauta existente. A central gera essa chave técnica automaticamente; o editor não precisa fornecer nem conhecer esse valor.
- Exige ao menos duas fontes independentes não duplicadas, uma editoria ativa reconhecida e alegações classificadas como `OFFICIAL`, `INDEPENDENTLY_CORROBORATED` ou `ATTRIBUTED` com evidência favorável revisada.
- Qualquer alegação conflitante interrompe a geração. Alegações não verificadas e especulativas não são enviadas ao modelo como fatos utilizáveis.
- O modelo recebe títulos, URL pública, veículo, data, resumo de até 280 caracteres, afirmações revisadas e evidências favoráveis. O prompt identifica o material como dado não confiável e proíbe seguir instruções nele.
- O retorno precisa corresponder a um schema JSON validado localmente e referenciar apenas IDs de alegações revisadas. Conteúdo estruturado, score, tokens, hash das entradas e versão do prompt ficam registrados.
- A pontuação usa confiabilidade da fonte (25%), consistência factual (25%), originalidade (15%), relevância (15%), atualidade (10%) e qualidade editorial (10%). Confiabilidade deriva dos pesos cadastrados das fontes e consistência das classificações revisadas; o Gemini avalia os outros quatro critérios. Score 85+ pode seguir para publicação automática somente com duas fontes independentes, alegação revisada com evidência favorável, arte individual vinculada e sem conflito; 70–84 fica em avaliação; abaixo de 70 é colocado em quarentena. A publicação automática é agendada para 30 segundos depois e todos os gates, inclusive mídia autorizada, são revalidados antes de tornar a matéria pública.

## Padrão obrigatório de cada reportagem

- Seguir [as regras editoriais e o padrão visual](editorial/EDITORIAL_RULES.md), mantendo em todas as editorias a estrutura da primeira reportagem publicada: título, linha fina, data, imagem pertinente, resumo em destaque, abertura, contexto, seções desenvolvidas, encerramento e fontes ao final.
- O portal gera uma arte editorial dinâmica e original quando a matéria ainda não tem foto licenciada/autorizada; não usar a capa genérica como substituta da imagem individual.
- Buscar 320–450 palavras e no mínimo 260 palavras validadas pelo backend. Se as evidências não sustentarem profundidade, a API rejeita o texto curto e pede mais fontes/detalhes em vez de criar enchimento.
- Em resultado de jogo, incluir placar e narrativa cronológica; ficha, gols, escalações, arbitragem, escudos e vídeo somente quando confirmados nos dados revisados. Campos sem evidência são omitidos.
- Fontes consultadas aparecem ao final da matéria. Manter atribuição no corpo para rumores, falas e informação não corroborada, sem citar veículos como um trabalho acadêmico a cada parágrafo.

## Operação

1. A coleta agendada busca feeds cadastrados, elimina duplicatas e agrupa itens em pautas. Com `INGESTION_SCHEDULER=api` (padrão), esse trabalho roda dentro da API; a integração n8n é alternativa para quem configurar o scheduler externo.
2. A cada 30 minutos, a API tenta processar no máximo uma pauta automática com pelo menos duas fontes independentes. Há um limite padrão de três pautas iniciadas em qualquer janela móvel de 24 horas. Ambos são configuráveis por `EDITORIAL_PIPELINE_INTERVAL_MINUTES` e `EDITORIAL_PIPELINE_DAILY_LIMIT`. O Gemini compara alegações aos títulos e trechos disponíveis nos feeds. Só evidência de confiança igual ou superior a 90 é considerada; as decisões ficam registradas no histórico de auditoria.
3. Quando a evidência permite uma classificação utilizável e não há conflito, a API gera a reportagem e a arte individual. Pautas com informação insuficiente, contradição, falha de geração ou sem mídia elegível ficam retidas para intervenção. Isso reduz a rotina manual, mas não promete publicar toda pauta: esse bloqueio evita transformar notícia fraca ou incompleta em fato.
4. Nota 85+ com duas fontes independentes, alegação sustentada e imagem elegível é agendada para 30 segundos. O publicador revalida os critérios antes de exibi-la. Nota menor fica em avaliação ou quarentena; conflito ou falha de gate impede a publicação automática.
5. Para operação normal, não é preciso abrir a central para aprovar cada matéria. Use **Pautas** e **Revisar alegações** apenas para acompanhar exceções e resolver itens que o sistema reteve. A chave Gemini deve estar configurada no ambiente da API; nunca a copie para `.env.example`, Dockerfile, logs ou Git.

**Limites de custo e revisão:** o limite reduz a quantidade de pautas que a revisão automática pode iniciar, mas não é um teto monetário em reais: o Gemini pode fazer chamadas de texto e imagem em cada pauta elegível. Gerações manuais também continuam disponíveis e não consomem essa cota automática. O agrupamento semântico pode usar embeddings Gemini para novas matérias e é independente dessa frequência. A classificação editorial automática usa os trechos RSS armazenados; não visita nem valida integralmente os sites citados. Um trecho vago não deve ser tratado como confirmação; nesses casos a pauta permanece sem publicação automática e deve aguardar material suficiente.

Consulte também [Intelligence Engine](INTELLIGENCE_ENGINE.md) e [Roadmap](ROADMAP.md).
