import type { FastifyInstance } from 'fastify';
import { prisma } from '@giro-alvinegro/database';
import { z } from 'zod';
import { ApiError } from '../lib/errors.js';
import { parseInput } from '../lib/validation.js';
import { verifyPassword } from '../security/password.js';
import { authenticate, currentAdmin } from '../plugins/auth.js';

const loginSchema = z.object({
  email: z.string().trim().email().max(320),
  password: z.string().min(1).max(200),
}).strict();

export async function authRoutes(app: FastifyInstance) {
  app.post('/admin/auth/login', {
    config: { rateLimit: { max: 5, timeWindow: '15 minutes' } },
    schema: {
      tags: ['Administração · autenticação'],
      summary: 'Inicia uma sessão administrativa usando JSON ou HTTP Basic Auth',
      security: [{ adminLoginBasic: [] }, {}],
      body: {
        anyOf: [
          {
            type: 'object',
            required: ['email', 'password'],
            additionalProperties: false,
            properties: { email: { type: 'string', format: 'email' }, password: { type: 'string', format: 'password' } },
          },
          { type: 'object', maxProperties: 0 },
        ],
      },
      response: {
        200: {
          type: 'object',
          properties: {
            accessToken: { type: 'string' },
            tokenType: { type: 'string' },
            expiresIn: { type: 'integer' },
            user: { type: 'object', properties: { id: { type: 'string' }, email: { type: 'string' }, displayName: { type: 'string' }, roles: { type: 'array', items: { type: 'string' } } } },
          },
        },
      },
    },
  }, async (request) => {
    const authorization = request.headers.authorization;
    let credentials: unknown = request.body;
    if (authorization?.startsWith('Basic ')) {
      let decoded: string;
      try {
        decoded = Buffer.from(authorization.slice(6), 'base64').toString('utf8');
      } catch {
        throw new ApiError(400, 'INVALID_CREDENTIALS_FORMAT', 'Formato de autenticação inválido');
      }
      const separator = decoded.indexOf(':');
      if (separator < 1) throw new ApiError(400, 'INVALID_CREDENTIALS_FORMAT', 'Formato de autenticação inválido');
      credentials = { email: decoded.slice(0, separator), password: decoded.slice(separator + 1) };
    }
    const body = parseInput(loginSchema, credentials);
    const user = await prisma.user.findUnique({
      where: { email: body.email.toLowerCase() },
      include: { roles: { include: { role: true } } },
    });

    // Hashing a dummy value for unknown accounts keeps the response path similar.
    const dummyHash = 'scrypt$00000000000000000000000000000000$' + '0'.repeat(128);
    const validPassword = await verifyPassword(body.password, user?.passwordHash ?? dummyHash);
    if (!user?.isActive || !validPassword || user.roles.length === 0) {
      throw new ApiError(401, 'INVALID_CREDENTIALS', 'E-mail ou senha inválidos');
    }

    const accessToken = app.jwt.sign({ sub: user.id });
    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn: 900,
      user: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        roles: user.roles.map(({ role }) => role.name),
      },
    };
  });

  app.get('/admin/auth/me', {
    preHandler: [authenticate],
    schema: {
      tags: ['Administração · autenticação'],
      summary: 'Consulta a identidade e as permissões da sessão',
      security: [{ bearerAuth: [] }],
    },
  }, async (request) => {
    const user = currentAdmin(request);
    return {
      data: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        roles: user.roles,
        permissions: [...user.permissions].sort(),
      },
    };
  });
}
