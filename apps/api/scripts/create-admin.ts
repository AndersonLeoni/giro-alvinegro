import 'dotenv/config';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { prisma } from '@giro-alvinegro/database';
import { hashPassword } from '../src/security/password.js';

async function readHidden(prompt: string) {
  if (!stdin.isTTY || !stdin.setRawMode) throw new Error('Execute este comando em um terminal interativo para proteger a senha digitada.');

  stdout.write(prompt);
  stdin.setRawMode(true);
  stdin.resume();
  stdin.setEncoding('utf8');
  return await new Promise<string>((resolve, reject) => {
    let value = '';
    const cleanup = () => {
      stdin.off('data', onData);
      stdin.setRawMode(false);
      stdin.pause();
      stdout.write('\n');
    };
    const onData = (chunk: string) => {
      for (const character of chunk) {
        if (character === '\u0003') {
          cleanup();
          reject(new Error('Operação cancelada.'));
          return;
        }
        if (character === '\r' || character === '\n') {
          cleanup();
          resolve(value);
          return;
        }
        if (character === '\u007f' || character === '\b') {
          value = value.slice(0, -1);
          continue;
        }
        if (character >= ' ') value += character;
      }
    };
    stdin.on('data', onData);
  });
}

const rl = createInterface({ input: stdin, output: stdout });

try {
  const displayName = (await rl.question('Nome para exibição: ')).trim();
  const email = (await rl.question('E-mail administrativo: ')).trim().toLowerCase();
  rl.close();
  const password = await readHidden('Senha (mínimo 12 caracteres): ');

  if (displayName.length < 2 || displayName.length > 120) throw new Error('O nome deve ter entre 2 e 120 caracteres.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 320) throw new Error('Informe um e-mail válido.');
  if (password.length < 12 || password.length > 200) throw new Error('A senha deve ter entre 12 e 200 caracteres.');

  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) throw new Error('Já existe uma conta com esse e-mail.');
  const role = await prisma.role.findUnique({ where: { name: 'admin' }, select: { id: true } });
  if (!role) throw new Error('Papel admin ausente. Execute npm run db:seed antes de criar a conta.');

  const passwordHash = await hashPassword(password);
  const user = await prisma.$transaction(async (transaction) => {
    const created = await transaction.user.create({ data: { email, displayName, passwordHash } });
    await transaction.userRole.create({ data: { userId: created.id, roleId: role.id } });
    await transaction.auditLog.create({ data: { action: 'admin.bootstrap.created', targetType: 'user', targetId: created.id } });
    return created;
  });

  stdout.write(`Conta administrativa criada para ${user.email}.\n`);
} catch (error) {
  stdout.write(`${error instanceof Error ? error.message : 'Não foi possível criar a conta administrativa.'}\n`);
  process.exitCode = 1;
} finally {
  rl.close();
  await prisma.$disconnect();
}
