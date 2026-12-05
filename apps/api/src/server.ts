import Fastify from 'fastify';
import { z } from 'zod';

const environment = z
  .object({
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    HOST: z.string().default('127.0.0.1'),
  })
  .parse(process.env);

const app = Fastify({
  logger: {
    redact: ['req.headers.authorization', 'req.headers.cookie'],
  },
});

app.get('/health/live', async () => ({ status: 'ok', service: 'giro-api' }));

app.get('/health/ready', async () => ({
  status: 'ready',
  checks: { process: 'ok' },
  note: 'As dependências de dados serão verificadas na Fase 2.',
}));

try {
  await app.listen({ host: environment.HOST, port: environment.PORT });
} catch (error) {
  app.log.error(error, 'Não foi possível iniciar a API');
  process.exitCode = 1;
}
