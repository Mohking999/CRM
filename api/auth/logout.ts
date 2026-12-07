import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  clearSessionCookie,
  deleteSessionFromRequest,
  sendJson,
} from '../../server/auth.ts';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  try {
    await deleteSessionFromRequest(req);
    clearSessionCookie(res);
    sendJson(res, 200, { ok: true });
  } catch (err) {
    sendJson(res, 500, {
      error: err instanceof Error ? err.message : 'Sign out failed.',
    });
  }
}
