import type { IncomingMessage, ServerResponse } from 'node:http';
import { ensureBootstrapAdmin, getSessionUser, sendJson } from '../../server/auth.ts';
import { prisma } from '../../server/prismaClient.ts';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  try {
    await ensureBootstrapAdmin();
    const [user, userCount] = await Promise.all([getSessionUser(req), prisma.user.count()]);
    sendJson(res, 200, {
      ok: true,
      authenticated: Boolean(user),
      needsSetup: userCount === 0,
      user,
    });
  } catch (err) {
    sendJson(res, 500, {
      error: err instanceof Error ? err.message : 'Failed to verify session.',
    });
  }
}
