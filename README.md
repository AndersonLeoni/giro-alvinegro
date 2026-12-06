# Giro Alvinegro

Portal independente de notícias do Sport Club Corinthians Paulista, planejado para reunir monitoramento de fontes, inteligência editorial, publicação, compartilhamento e newsletter.

> O Giro Alvinegro não é afiliado ao Sport Club Corinthians Paulista. A operação deve atribuir informações às fontes, respeitar direitos autorais e separar fatos confirmados de rumores.

## Estado do projeto

As Fases 0–6 estão concluídas e as Fases 7–8 estão em implementação. O portal tem uma central editorial em `http://localhost:3000/admin`; nela, matérias elegíveis podem ser publicadas ou agendadas, com revalidação dos critérios no horário escolhido. A API coleta RSS/Atom de fontes ativadas, deduplica itens, agrupa pautas e guarda evidências para revisão. O WF01 de monitoramento/coleta está versionado e publicado no n8n local, com execução validada e credencial mantida no cofre do n8n. No ambiente local, `INGESTION_SCHEDULER=n8n` deixa o n8n responsável pelo agendamento das coletas e evita duplicidade pela API. As alegações começam como não verificadas e a publicação exige os gates editoriais. Serviços em `localhost` são locais e não estão publicados na internet.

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
