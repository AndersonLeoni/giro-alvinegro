# Giro Alvinegro

Portal independente de notícias do Sport Club Corinthians Paulista, planejado para reunir monitoramento de fontes, inteligência editorial, publicação, compartilhamento e newsletter.

> O Giro Alvinegro não é afiliado ao Sport Club Corinthians Paulista. A operação deve atribuir informações às fontes, respeitar direitos autorais e separar fatos confirmados de rumores.

## Estado do projeto

As Fases 0–5 estão concluídas e a Fase 6 (Intelligence Engine) está em implementação. A API coleta RSS/Atom de fontes ativadas, deduplica itens, agrupa pautas por similaridade de manchetes e guarda evidências para revisão. As alegações começam como não verificadas; nada é confirmado automaticamente por manchetes parecidas. As fontes da seed seguem inativas e ainda não há notícias reais no banco. Prévia: http://localhost:3000; API docs: http://localhost:4000/api/docs/openapi.json. Ambos são locais e não estão publicados na internet.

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
