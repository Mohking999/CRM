import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  deriveShortName,
  getSessionUser,
  readJsonBody,
  sendJson,
  serializeUser,
} from '../server/auth.ts';
import { prisma } from '../server/prismaClient.ts';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'PUT') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  try {
    const current = await getSessionUser(req);
    if (!current) {
      sendJson(res, 401, { error: 'Authentication required.' });
      return;
    }

    const body = await readJsonBody(req);
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const shortNameInput = typeof body.shortName === 'string' ? body.shortName.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : undefined;

    if (!name || !email) {
      sendJson(res, 400, { error: 'Name and email are required.' });
      return;
    }

    const existingWithEmail = await prisma.user.findUnique({ where: { email } });
    if (existingWithEmail && existingWithEmail.id !== current.id) {
      sendJson(res, 409, { error: 'Another user already uses that email.' });
      return;
    }

    const updated = await prisma.user.update({
      where: { id: current.id },
      data: {
        name,
        shortName: shortNameInput || deriveShortName(name),
        email,
        ...(phone !== undefined ? { phone } : {}),
      },
    });

    sendJson(res, 200, { user: serializeUser(updated) });
  } catch (err) {
    sendJson(res, 500, {
      error: err instanceof Error ? err.message : 'Failed to update profile.',
    });
  }
}
