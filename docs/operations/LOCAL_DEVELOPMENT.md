# Execução local

## Requisitos

- Node.js 24 e npm 11.
- Docker Desktop com Docker Compose habilitado.

## Preparar

Na raiz do repositório, copie `.env.example` para `.env`. Troque `POSTGRES_PASSWORD`, `APP_DB_PASSWORD` e `N8N_ENCRYPTION_KEY` por valores locais próprios. Use a mesma senha de `APP_DB_PASSWORD` nas URLs `DATABASE_URL` e `SHADOW_DATABASE_URL`; ambas devem usar `localhost` quando os comandos Prisma forem executados no host. No PowerShell, gere uma chave com:

```powershell
[Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
```

Instale as dependências, inicie o banco e o n8n, valide o schema, gere o cliente, aplique a migration e cadastre a seed:

```powershell
npm ci
docker compose up -d postgres n8n
npm run db:validate
npm run db:generate
npm run db:migrate -- --name initial_schema
npm run db:seed
docker compose up --build -d
```

Endereços locais:

- Portal: http://localhost:3000
- Saúde do portal: http://localhost:3000/api/health
- API: http://localhost:4000/health/live
- Prontidão inicial da API: http://localhost:4000/health/ready
- n8n: http://localhost:5678 (conclua a configuração de usuário na primeira abertura)
- PostgreSQL: localhost:5432; bancos `giro_app` e `n8n`

Os serviços web, API, n8n e PostgreSQL estão vinculados a `127.0.0.1`; esta configuração é só para desenvolvimento local. O endpoint de prontidão da API verifica somente o processo nesta fase; a conexão da API com o banco entra na Fase 4. A seed da Fase 2 cria categorias e fontes inativas; não há notícias de demonstração.

Nesta máquina, Docker Desktop 4.101.0 foi instalado por usuário e WSL 2.6.3 está disponível. Portal, API, PostgreSQL e n8n responderam aos health checks; schema e seed Prisma da Fase 2 foram aplicados. A aplicação está acessível apenas localmente, não publicada na internet.

Para encerrar, use `Ctrl+C` e `docker compose down`. Para apagar os bancos e os dados persistidos locais, `docker compose down -v` remove os volumes.
