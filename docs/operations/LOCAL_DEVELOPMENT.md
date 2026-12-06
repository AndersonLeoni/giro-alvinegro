# Execução local

## Requisitos

- Node.js 24 e npm 11.
- Docker Desktop com Docker Compose habilitado.

## Preparar

Na raiz do repositório, copie `.env.example` para `.env`. Troque `POSTGRES_PASSWORD`, `APP_DB_PASSWORD`, `JWT_SECRET` e `N8N_ENCRYPTION_KEY` por valores locais próprios. Use a mesma senha de `APP_DB_PASSWORD` nas URLs `DATABASE_URL` e `SHADOW_DATABASE_URL`; ambas devem usar `localhost` quando os comandos Prisma forem executados no host. Gere `JWT_SECRET` com:

```powershell
[Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(64))
```

Instale as dependências, inicie o banco e o n8n, valide o schema, gere o cliente, aplique a migration e cadastre a seed:

```powershell
npm ci
docker compose up -d postgres n8n
npm run db:validate
npm run db:generate
npm run db:migrate -- --name initial_schema
npm run db:seed
npm run admin:create
docker compose up --build -d
```

Endereços locais:

- Portal: http://localhost:3000
- Saúde do portal: http://localhost:3000/api/health
- API: http://localhost:4000/health/live
- Prontidão da API e do PostgreSQL: http://localhost:4000/health/ready
- OpenAPI em JSON: http://localhost:4000/api/docs/openapi.json
- n8n: http://localhost:5678 (conclua a configuração de usuário na primeira abertura)
- PostgreSQL: localhost:5432; bancos `giro_app` e `n8n`

Os serviços web, API, n8n e PostgreSQL estão vinculados a `127.0.0.1`; esta configuração é só para desenvolvimento local. A seed cria categorias, fontes inativas e papéis/permissões, nunca usuários ou notícias de exemplo. `npm run admin:create` cria a primeira conta administrativa com senha digitada sem eco no terminal. Use bearer token obtido em `POST /api/v1/admin/auth/login`.

O script `admin:create` carrega explicitamente o `.env` da raiz do repositório, mesmo sendo executado pelo workspace `apps/api`. Nesta máquina, Docker Desktop 4.101.0 foi instalado por usuário e WSL 2.6.3 está disponível. Portal, API, PostgreSQL e n8n estão disponíveis localmente. A API exige `JWT_SECRET`; a verificação de prontidão também consulta PostgreSQL. A aplicação não está publicada na internet.

Para configurar a automação depois do primeiro acesso ao n8n, siga [Workflows n8n](../workflows/WORKFLOWS.md). O agendador da API permanece ativo enquanto `INGESTION_SCHEDULER=api`; transfira para n8n somente depois de importar WF01, associar a credencial administrativa e estar pronto para ativá-lo.

Para encerrar, use `Ctrl+C` e `docker compose down`. Para apagar os bancos e os dados persistidos locais, `docker compose down -v` remove os volumes.
