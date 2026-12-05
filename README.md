# Giro Alvinegro

Portal independente de notícias do Sport Club Corinthians Paulista, planejado para reunir monitoramento de fontes, inteligência editorial, publicação, compartilhamento e newsletter.

> O Giro Alvinegro não é afiliado ao Sport Club Corinthians Paulista. A operação deve atribuir informações às fontes, respeitar direitos autorais e separar fatos confirmados de rumores.

## Estado do projeto

O projeto concluiu a **Fase 1 — Infraestrutura inicial**. Portal, API, PostgreSQL e n8n sobem localmente via Docker Compose. A prévia está disponível em http://localhost:3000 quando os serviços estiverem iniciados. O portal ainda não tem conteúdo editorial conectado e não serve notícias.

## Documentos

- [Documento mestre](docs/MASTER_REQUIREMENTS.md): requisitos fornecidos para o produto.
- [Arquitetura](docs/architecture/ARCHITECTURE.md)
- [Roadmap](docs/ROADMAP.md)
- [Banco de dados](docs/database/DATABASE.md)
- [Contratos de API](docs/API_CONTRACTS.md)
- [Workflows n8n](docs/workflows/WORKFLOWS.md)
- [Regras editoriais](docs/editorial/EDITORIAL_RULES.md)
- [Segurança](docs/SECURITY.md)
- [Plano de testes](docs/TEST_PLAN.md)
- [Execução local](docs/operations/LOCAL_DEVELOPMENT.md)

## Início local

Consulte [Execução local](docs/operations/LOCAL_DEVELOPMENT.md). Requer Node.js 24 e Docker Compose. O Docker precisa estar instalado e ativo para iniciar os serviços conteinerizados.
