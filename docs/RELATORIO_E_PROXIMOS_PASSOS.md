# Relatório de estado e próximos passos

Data da verificação: 7 de dezembro de 2026.

## Carregamento das notícias

- O frontend consulta a API interna com timeout de 5 segundos, três tentativas para falhas transitórias e mensagens diagnósticas nos logs quando a API falha ou retorna dados inválidos.
- O serviço web local foi recriado durante a validação; a falha observada deixou de se reproduzir.
- Smoke test local: home `200`, `/noticias` `200`, API pronta com PostgreSQL e duas matérias recebidas pela lista pública.
- Build de produção do Next.js e da imagem Docker finalizado sem erros.

## Conteúdo público e central editorial

- O banco contém 2 matérias publicadas, visíveis no site.
- Há 100 pautas abertas; elas são agrupamentos de cobertura/fontes, não cem reportagens prontas.
- Verificação read-only da evidência: 4 pautas têm duas fontes independentes; 2 têm afirmações revisadas com evidência elegível. As duas pautas que satisfazem os requisitos já estão associadas a artigos.
- Não foi feita publicação em lote. Pautas sem apuração, afirmações revisadas ou profundidade suficiente não podem virar reportagem pública sem contrariar os critérios editoriais. A interface deve transformar novas pautas aptas em rascunhos para revisão; os gates continuam controlando a publicação.
- Os cards da listagem agora usam a arte original individual da matéria quando não existe mídia própria licenciada, em vez da capa genérica do portal.

## Implantação

Foram adicionados `Dockerfile.production`, `docker-compose.production.yml` e `Caddyfile`. A configuração Compose foi validada e a imagem de produção compilada. Os serviços, porém, ainda rodam apenas localmente; não há domínio/VPS configurado e o portal ainda não está acessível na internet.

Para publicar, siga [o guia de implantação](DEPLOYMENT.md): provisionar servidor e DNS, criar segredos inéditos em `.env.production`, validar a configuração, subir os serviços, criar o usuário admin, validar HTTPS e configurar backups. O Caddy solicita certificados TLS quando as DNS e portas públicas estiverem prontas.

## Fases ainda abertas

- Newsletter: requer provedor de e-mail, templates, consentimento e DNS SPF/DKIM/DMARC.
- SEO e analytics: estrutura de metadados já existe em parte; falta validar sitemap/dados estruturados e receber IDs de Search Console/Analytics.
- Dashboard: existe central editorial; falta instrumentar execuções n8n e métricas de compartilhamento/SEO.
- Compartilhamento: OG dinâmico por matéria existe; feed/story, UTMs e eventos ainda não estão concluídos.
- Testes: faltam testes automatizados unitários, integração, E2E e recuperação de backup.
- Lançamento: depende da execução em domínio real, gestão de segredos, backups e validação externa de imagens/licenças e feeds.
