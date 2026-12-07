import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  createSession,
  ensureBootstrapAdmin,
  readJsonBody,
  sendJson,
  serializeUser,
  setSessionCookie,
  verifyPassword,
} from '../../server/auth.ts';
import { prisma } from '../../server/prismaClient.ts';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  try {
    await ensureBootstrapAdmin();
    const body = await readJsonBody(req);
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!email || !password) {
      sendJson(res, 400, { error: 'Email and password are required.' });
      return;
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !verifyPassword(password, user.passwordHash)) {
      sendJson(res, 401, { error: 'Invalid email or password.' });
      return;
    }

    const session = await createSession(user.id);
    setSessionCookie(res, session.token, session.expiresAt);
    sendJson(res, 200, { user: serializeUser(user) });
  } catch (err) {
    sendJson(res, 500, {
      error: err instanceof Error ? err.message : 'Sign in failed.',
    });
  }
}
