# Giro Alvinegro

Portal independente de notícias do Sport Club Corinthians Paulista, planejado para reunir monitoramento de fontes, inteligência editorial, publicação, compartilhamento e newsletter.

> O Giro Alvinegro não é afiliado ao Sport Club Corinthians Paulista. A operação deve atribuir informações às fontes, respeitar direitos autorais e separar fatos confirmados de rumores.

## Estado do projeto

As Fases 0–6 estão concluídas e as Fases 7–8 estão em implementação. O portal tem uma central editorial em `http://localhost:3000/admin`; a API coleta RSS/Atom de fontes ativadas, deduplica itens, agrupa pautas e guarda evidências para revisão. O WF01 de monitoramento/coleta está versionado em `infrastructure/n8n/workflows/`, mas depende do primeiro acesso ao n8n e da configuração protegida da credencial antes de ativar. Até lá, o agendador local da API segue ativo. As alegações começam como não verificadas e a publicação exige os gates editoriais. Serviços em `localhost` são locais e não estão publicados na internet.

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
