# Publicação em produção

Este repositório agora inclui uma configuração de produção Docker Compose, com build otimizado do portal/API, PostgreSQL 17 com pgvector, migrações executadas antes da API, volumes persistentes e HTTPS automático pelo Caddy. Ela ainda precisa ser executada em um servidor e domínio reais; o endereço local não é público.

## Antes de começar

- Um servidor Linux com Docker Engine e Compose v2, acesso SSH e portas TCP 80/443 liberadas.
- Um domínio apontando os registros DNS `A` (e `AAAA`, se usado) para o IP do servidor: `@` e `n8n`.
- Os segredos abaixo guardados no host em `.env.production`, sem enviá-los ao Git.
- Uma cópia de segurança do banco atual, se a instalação local contiver conteúdo que deva ser levado para o servidor.

## Configurar o servidor

1. Clone o repositório no servidor e entre na pasta do projeto.
2. Crie `.env.production` na raiz. Exemplo dos campos necessários:

```dotenv
SITE_DOMAIN=seudominio.com.br
SITE_URL=https://seudominio.com.br
POSTGRES_USER=giro
POSTGRES_PASSWORD=SEGREDO_ALEATORIO_FORTE
APP_DB_USER=giro_app
APP_DB_PASSWORD=OUTRO_SEGREDO_ALEATORIO_FORTE
JWT_SECRET=128_CARACTERES_HEXADECIMAIS_ALEATORIOS
N8N_ENCRYPTION_KEY=CHAVE_BASE64_ALEATORIA_DE_32_BYTES
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.8-flash
GEMINI_IMAGE_MODEL=gemini-3.1-flash-image
INGESTION_SCHEDULER=api
RESEND_API_KEY=
NEWSLETTER_FROM_EMAIL=Giro Alvinegro <noticias@seudominio.com.br>
SITE_PUBLIC_URL=https://seudominio.com.br
EDITORIAL_CONTACT_EMAIL=redacao@seudominio.com.br
```

Gere segredos novos no próprio servidor; não reutilize senhas locais, tokens compartilhados em conversas ou valores deste exemplo. A chave Gemini pode ficar vazia até ser adicionada em canal seguro. Defina também um endereço real em `EDITORIAL_CONTACT_EMAIL` para pedidos públicos de correção. Para gerar os segredos, use `openssl rand -hex 64` para `JWT_SECRET`, `openssl rand -hex 32` para senhas e `openssl rand -base64 32` para `N8N_ENCRYPTION_KEY`.

## Levar as matérias locais para produção

Se quiser publicar as matérias atuais junto com o site, exporte o banco **antes** de iniciar a API de produção. O comando usa `docker cp` para preservar o arquivo binário no PowerShell:

```powershell
docker compose exec -T postgres pg_dump -U giro_app -d giro_app -Fc -f /tmp/giro-alvinegro.dump
docker compose cp postgres:/tmp/giro-alvinegro.dump .\giro-alvinegro.dump
docker compose exec -T postgres rm -f /tmp/giro-alvinegro.dump
```

O dump contém dados editoriais e hashes de contas. Guarde-o fora do Git, criptografe-o antes de transferir para o servidor e apague a cópia temporária depois da migração. A mídia versionada em `apps/web/public/images` acompanha o checkout; os registros de `media_assets` ficam no banco.

Com `age` instalado nos dois ambientes, criptografe com uma senha que não será enviada junto com o arquivo e transfira o `.age` por SSH:

```powershell
age -p -o giro-alvinegro.dump.age giro-alvinegro.dump
scp .\giro-alvinegro.dump.age usuario@servidor:/caminho/seguro/giro-alvinegro.dump.age
```

No servidor, descriptografe o arquivo em uma pasta restrita. Depois de configurar `.env.production`, inicialize somente o Postgres, envie o dump e restaure no banco recém-criado antes de iniciar API/web:

```bash
age -d -o ./giro-alvinegro.dump /caminho/seguro/giro-alvinegro.dump.age
docker compose --env-file .env.production -f docker-compose.production.yml up -d postgres
docker compose --env-file .env.production -f docker-compose.production.yml cp ./giro-alvinegro.dump postgres:/tmp/giro-alvinegro.dump
docker compose --env-file .env.production -f docker-compose.production.yml exec -T postgres pg_restore -U giro_app -d giro_app --no-owner --no-acl --single-transaction --exit-on-error /tmp/giro-alvinegro.dump
docker compose --env-file .env.production -f docker-compose.production.yml exec -T postgres rm -f /tmp/giro-alvinegro.dump
```

Depois inicie o restante com o comando de produção abaixo. O histórico de migrações segue no dump; a API aplica apenas as migrações ainda pendentes. Se optar por não importar o banco, inicie os serviços normalmente e crie a primeira conta admin. Ao importar, use a conta já existente e não rode `admin:create` novamente. As credenciais n8n devem ser recriadas no cofre da instância de produção; o banco do app não contém o banco do n8n.

3. Valide a configuração e inicie os serviços:

```bash
docker compose --env-file .env.production -f docker-compose.production.yml config
docker compose --env-file .env.production -f docker-compose.production.yml up -d --build
```

4. Acompanhe `docker compose ... ps` e `logs -f api web caddy`. A primeira execução cria os bancos e aplica as migrações. Depois, crie o primeiro usuário administrativo de forma interativa:

```bash
docker compose --env-file .env.production -f docker-compose.production.yml exec api npm run admin:create
```

5. Acesse `https://seudominio.com.br` e `https://n8n.seudominio.com.br`. Faça login no n8n, configure a credencial de API e só então importe/ative WF01 se a operação for migrada de `INGESTION_SCHEDULER=api` para `n8n`. Não deixe os dois agendadores ativos para a mesma coleta.

## Newsletter e automações

Para habilitar a newsletter, configure `RESEND_API_KEY` fora do Git, valide o domínio/remetente no Resend e publique os registros SPF, DKIM e DMARC indicados pelo provedor. `NEWSLETTER_FROM_EMAIL` deve usar esse remetente e `SITE_PUBLIC_URL` deve ser a URL HTTPS final. Defina também um canal editorial válido de contato na política de privacidade antes de divulgar o cadastro. Reinicie a API e faça primeiro um teste de confirmação/descadastro controlado. Importe WF10 somente se o disparo agendado for operar pelo n8n; o código também pode agendar pelo backend, então mantenha apenas um agendador ativo.

Importe WF13 e conecte-o como fluxo de erro no n8n depois de configurar uma credencial com `workflows:write`. Os arquivos em `infrastructure/n8n/workflows` não incluem segredos. Configure Search Console/Analytics somente após o site HTTPS estar acessível e a propriedade verificada.

## Atualizações e recuperação

Atualização: faça backup, atualize o checkout para uma versão revisada e rode `docker compose --env-file .env.production -f docker-compose.production.yml up -d --build`. A API aplica migrations pendentes antes de iniciar. Para verificar a saúde, use `docker compose ... ps` e `curl -fsS https://seudominio.com.br/api/health`.

Antes de qualquer lançamento, configure backups criptografados e externos para `postgres_data`, `share_cards_data` e `article_media_data` e teste a restauração em um ambiente isolado. Preserve `n8n_data`, `caddy_data`, `caddy_config` e `.env.production` em recuperação. Nunca remova volumes com `down -v` em produção. Restrinja SSH, atualize o sistema operacional e mantenha Docker e imagens atualizados.

## O que ainda depende do operador

Este procedimento prepara o deploy, mas não cria DNS, compra domínio, provisiona VPS, configura e-mail, analytics, Search Console ou permissões de imagem. A newsletter e seus fluxos de consentimento não podem ser ativados antes da chave Resend, remetente verificado, configuração SPF/DKIM/DMARC e canal de contato editorial. O site não está publicado até o procedimento ser executado e validado no domínio real. Conteúdo de pauta não é publicado em massa: somente reportagens que passem pelos gates editoriais podem compor o site.
