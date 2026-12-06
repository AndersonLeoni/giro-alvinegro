# Segurança, privacidade e conformidade

## Controles de base

- Autenticação administrativa segura, RBAC por função e menor privilégio.
- Validação Zod em entradas; queries parametrizadas pelo ORM; sanitização de HTML na exibição.
- Rate limiting, limites de payload, CORS restrito e proteção contra abuso em endpoints públicos.
- Segredos em variáveis/cofre de ambiente; `.env` ignorado pelo Git; `.env.example` contém apenas nomes e valores fictícios.
- TLS em produção; backups criptografados, retenção e restauração documentadas.
- Auditoria de ações administrativas e publicação, com acesso restrito.
- Logs estruturados e minimizados; nunca registrar tokens, segredos, conteúdo integral protegido ou dados pessoais desnecessários.

## Conteúdo externo e IA

RSS, páginas, metadados, imagens e saídas de modelo são entrada não confiável. Extrair texto sem executar scripts. Instruções em conteúdo coletado não alteram prompt de sistema, regras ou ferramentas disponíveis. Restringir chamadas de rede dos adaptadores para reduzir SSRF; validar esquema, host, redirecionamentos e tamanho de resposta. Saídas de IA passam por validação, verificação de evidências e gates editoriais.

## Dados pessoais e LGPD

Coletar o mínimo necessário. Newsletter exige consentimento demonstrável, double opt-in, finalidade, descadastro fácil e tratamento de solicitações do titular. Tokens de confirmação são aleatórios e armazenados como hash. Definir política de retenção, exclusão e resposta a incidentes antes da operação. Não identificar quem compartilhou notícia.

## Direitos e acesso a fontes

Priorizar RSS e APIs licenciadas/públicas; respeitar termos, limites e sinalização de robots.txt. Não contornar paywall, CAPTCHA, login ou controles técnicos. Preservar URL, autoria e atribuição. O item coletado contém só dados e trechos cujo armazenamento/uso seja permitido. Registrar licença/consentimento de imagens.

## Operação

Dependências devem ser atualizadas e analisadas na integração contínua/rotina de release. Separar ambientes e credenciais. Aplicar privilégio mínimo ao banco e n8n. Preparar procedimento de rotação de segredos, backup, restauração, incidentes e correções. Endpoints internos não ficam públicos sem autenticação.

## Implementação da API (Fase 4)

- Senhas administrativas usam scrypt com salt aleatório; a API nunca retorna hash de senha.
- JWT HS256 tem validade de 15 minutos e segredo de pelo menos 64 caracteres. O segredo é obrigatório e deve ser exclusivo por ambiente.
- A autorização consulta usuário, papel e permissões atuais no banco em cada requisição protegida; contas inativas são recusadas.
- Login tem limite de cinco tentativas por IP a cada 15 minutos; o limite global é 120 requisições por minuto. O armazenamento atual é em memória, apropriado para a instância local única.
- CORS requer origens HTTP(S) explícitas e rejeita `*`. O corpo é limitado a 1 MiB; Helmet configura cabeçalhos de segurança.
- Publicação exige estado `QUEUED`, avaliação `ELIGIBLE` com nota mínima de 85 e pelo menos duas fontes independentes. Publicação e retirada registram chave de idempotência única e auditoria na mesma transação.
- Alterações editoriais usam ETag/`If-Match`; erros externos são sanitizados e correlacionados por `requestId`.
- A conta inicial é criada manualmente por `npm run admin:create`; a seed instala papéis e permissões sem gerar credenciais padrão.
- O endpoint de login também aceita HTTP Basic para automação n8n, submetido a um limite por IP e usado somente para emitir JWT de 15 minutos; os workflows versionados não contêm credenciais. Em produção, Basic Auth só pode trafegar por HTTPS.

## Ingestão RSS (Fase 5)

- Nesta fase, somente feeds RSS/Atom são buscados; conteúdo de páginas de matéria e APIs não é rastreado.
- Hosts e cada redirecionamento são validados contra endereços IP privados, locais e reservados. URLs com credenciais, protocolos diferentes de HTTP(S) e portas não padrão são bloqueadas.
- Cada resposta tem timeout de 10 segundos e limite de 2 MiB. XML com DTD/entidades é recusado e apenas metadados e até 280 caracteres de trecho são armazenados.
- URL canônica por fonte evita duplicatas. Fontes da seed continuam inativas; ativar uma fonte exige cadastrar o URL do feed e validar permissões/termos.
- O agendador respeita o intervalo da fonte e aplica backoff exponencial até seis horas; é de processo único e roda localmente. A execução distribuída requer locks/filas compartilhados antes de escalar réplicas.

## Intelligence Engine (Fase 6)

- Similaridade de título só sugere agrupamento de pauta; não confirma afirmações.
- Uma cópia com a mesma URL canônica é marcada como duplicada e não aumenta a contagem de fontes independentes para publicação.
- Evidências guardam URL, autoria da fonte, horário e um trecho curto. Toda afirmação nova começa `UNVERIFIED` e cada reclassificação manual fica auditada.
- A classificação automática de editoria usa palavras-chave; ausência de classificação é permitida. Reconhecimento semântico e produção de matérias exigem a etapa editorial posterior.
