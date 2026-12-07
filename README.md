# Giro Alvinegro

Portal independente de notícias do Sport Club Corinthians Paulista, planejado para reunir monitoramento de fontes, inteligência editorial, publicação, compartilhamento e newsletter.

> O Giro Alvinegro não é afiliado ao Sport Club Corinthians Paulista. A operação deve atribuir informações às fontes, respeitar direitos autorais e separar fatos confirmados de rumores.

## Estado do projeto

As Fases 0–8 estão implementadas com pendências operacionais descritas em [Roadmap](docs/ROADMAP.md). O portal tem central editorial em `http://localhost:3000/admin`, página de categoria que consulta matérias publicadas, share cards em três formatos, eventos anônimos, SEO técnico inicial e cadastro de newsletter com double opt-in. As telas de newsletter e integrações externas ficam indisponíveis até configurar o provedor e os registros DNS. A geração de artigos continua editorialmente protegida: pautas abertas são leads, não reportagens prontas. Os serviços `localhost` continuam sendo locais; para publicar, siga o [guia de implantação](docs/DEPLOYMENT.md). O status de cada fase e os testes executados estão em [Relatório e próximos passos](docs/RELATORIO_E_PROXIMOS_PASSOS.md).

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
- [Implantação em produção](docs/DEPLOYMENT.md)
- [Relatório e próximos passos](docs/RELATORIO_E_PROXIMOS_PASSOS.md)

## Início local

Consulte [Execução local](docs/operations/LOCAL_DEVELOPMENT.md). Requer Node.js 24 e Docker Compose. O Docker precisa estar instalado e ativo para iniciar os serviços conteinerizados.
