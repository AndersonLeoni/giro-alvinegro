import type { FastifyReply, FastifyRequest, preHandlerHookHandler } from 'fastify';
import { prisma } from '@giro-alvinegro/database';
import { ApiError } from '../lib/errors.js';

export type AdminIdentity = {
  id: string;
  email: string;
  displayName: string;
  roles: string[];
  permissions: Set<string>;
};

declare module 'fastify' {
  interface FastifyRequest {
    adminIdentity: AdminIdentity | null;
  }
}

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: { sub: string };
    user: { sub: string };
  }
}

export async function authenticate(request: FastifyRequest, _reply: FastifyReply) {
  let claims: { sub: string };
  try {
    claims = await request.jwtVerify<{ sub: string }>();
  } catch {
    throw new ApiError(401, 'UNAUTHORIZED', 'Autenticação necessária');
  }

  const user = await prisma.user.findUnique({
    where: { id: claims.sub },
    include: { roles: { include: { role: { include: { permissions: { include: { permission: true } } } } } } },
  });

  if (!user?.isActive) throw new ApiError(401, 'UNAUTHORIZED', 'Autenticação necessária');

  request.adminIdentity = {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    roles: user.roles.map(({ role }) => role.name),
    permissions: new Set(user.roles.flatMap(({ role }) => role.permissions.map(({ permission }) => permission.key))),
  };
}

export function requirePermission(permission: string): preHandlerHookHandler {
  return async (request) => {
    if (!request.adminIdentity) throw new ApiError(401, 'UNAUTHORIZED', 'Autenticação necessária');
    if (!request.adminIdentity.permissions.has(permission)) {
      throw new ApiError(403, 'FORBIDDEN', 'A conta não possui permissão para esta ação');
    }
  };
}

export function currentAdmin(request: FastifyRequest): AdminIdentity {
  if (!request.adminIdentity) throw new ApiError(401, 'UNAUTHORIZED', 'Autenticação necessária');
  return request.adminIdentity;
}
