# Execução local

## Requisitos

- Node.js 24 e npm 11.
- Docker Desktop com Docker Compose habilitado.

## Preparar

Na raiz do repositório, copie `.env.example` para `.env`. Troque `POSTGRES_PASSWORD` e `N8N_ENCRYPTION_KEY` por valores locais próprios. No PowerShell, gere a chave do n8n com:

```powershell
[Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
```

Instale as dependências e inicie os serviços:

```powershell
npm ci
docker compose up --build
```

Endereços locais:

- Portal: http://localhost:3000
- Saúde do portal: http://localhost:3000/api/health
- API: http://localhost:4000/health/live
- Prontidão inicial da API: http://localhost:4000/health/ready
- n8n: http://localhost:5678 (conclua a configuração de usuário na primeira abertura)
- PostgreSQL: localhost:5432; bancos `giro_app` e `n8n`

Os serviços web, API, n8n e PostgreSQL estão vinculados a `127.0.0.1`; esta configuração é só para desenvolvimento local. O endpoint de prontidão da API verifica somente o processo nesta fase. A conexão e a checagem do banco entram junto com o schema Prisma na Fase 2. O banco é provisionado vazio; não há dados de notícia.

Nesta máquina, Docker Desktop 4.101.0 foi instalado por usuário e WSL 2.6.3 está disponível. Portal, API, PostgreSQL e n8n foram iniciados e responderam aos health checks. A API verifica somente o processo neste estágio; a conexão e a checagem do banco entram junto com o schema Prisma na Fase 2. O banco foi provisionado vazio; não há dados de notícia. A aplicação está acessível apenas localmente, não publicada na internet.

Para encerrar, use `Ctrl+C` e `docker compose down`. Para apagar os bancos e os dados persistidos locais, `docker compose down -v` remove os volumes.
