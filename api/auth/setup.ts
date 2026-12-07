import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  createSession,
  deriveShortName,
  ensureBootstrapAdmin,
  hashPassword,
  readJsonBody,
  sendJson,
  serializeUser,
  setSessionCookie,
} from '../../server/auth.ts';
import { prisma } from '../../server/prismaClient.ts';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  try {
    await ensureBootstrapAdmin();
    const existingCount = await prisma.user.count();
    if (existingCount > 0) {
      sendJson(res, 409, { error: 'Workspace already initialized. Please sign in.' });
      return;
    }

    const body = await readJsonBody(req);
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!name || !email || password.length < 6) {
      sendJson(res, 400, {
        error: 'Name, valid email, and a password of at least 6 characters are required.',
      });
      return;
    }

    const created = await prisma.user.create({
      data: {
        name,
        email,
        phone,
        passwordHash: hashPassword(password),
        role: 'Super Admin',
        shortName: deriveShortName(name),
      },
    });

    const session = await createSession(created.id);
    setSessionCookie(res, session.token, session.expiresAt);
    sendJson(res, 201, { user: serializeUser(created) });
  } catch (err) {
    sendJson(res, 500, {
      error: err instanceof Error ? err.message : 'Failed to create Super Admin.',
    });
  }
}
