import type { IncomingMessage, ServerResponse } from 'node:http';
import { getSessionUser, listPublicUsers, readJsonBody, sendJson } from '../server/auth.ts';
import { loadCrmFromDb, saveCrmToDb, type PersistedCrmPayload } from '../server/crmDb.ts';
import { prisma } from '../server/prismaClient.ts';

function setCors(res: ServerResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, PUT, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  setCors(res);
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  try {
    const userCount = await prisma.user.count();
    if (userCount > 0) {
      const sessionUser = await getSessionUser(req);
      if (!sessionUser) {
        sendJson(res, 401, { error: 'Authentication required.' });
        return;
      }
    }

    if (req.method === 'GET') {
      const [data, users] = await Promise.all([loadCrmFromDb(), listPublicUsers()]);
      sendJson(res, 200, { ...data, users });
      return;
    }

    if (req.method === 'PUT' || req.method === 'POST') {
      const body = (await readJsonBody(req)) as unknown as PersistedCrmPayload;
      await saveCrmToDb(body);
      sendJson(res, 200, { ok: true });
      return;
    }

    sendJson(res, 405, { error: 'Method not allowed' });
  } catch (err) {
    sendJson(res, 500, {
      ok: false,
      error: err instanceof Error ? err.message : 'Database error',
    });
  }
}
