import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  deriveShortName,
  getSessionUser,
  hashPassword,
  isValidRole,
  listPublicUsers,
  readJsonBody,
  sendJson,
  serializeUser,
} from '../server/auth.ts';
import { prisma } from '../server/prismaClient.ts';

function extractUserIdFromReq(req: IncomingMessage, body: Record<string, unknown>): string {
  if (typeof body.id === 'string' && body.id.trim()) return body.id.trim();
  const url = new URL(req.url ?? '/api/users', 'http://localhost');
  const qId = url.searchParams.get('id');
  if (qId) return qId.trim();
  const match = url.pathname.match(/\/api\/users\/([^/]+)/);
  return match ? decodeURIComponent(match[1]) : '';
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    const actor = await getSessionUser(req);
    if (!actor) {
      sendJson(res, 401, { error: 'Authentication required.' });
      return;
    }

    if (req.method === 'GET') {
      const users = await listPublicUsers();
      sendJson(res, 200, { users });
      return;
    }

    if (actor.role === 'Worker') {
      sendJson(res, 403, { error: 'Only Admins and Super Admins can manage users.' });
      return;
    }

    if (req.method === 'POST') {
      const body = await readJsonBody(req);
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
      const password = typeof body.password === 'string' ? body.password : '';
      const requestedRole = typeof body.role === 'string' ? body.role : 'Worker';
      const role = isValidRole(requestedRole) ? requestedRole : 'Worker';

      if (role === 'Super Admin' && actor.role !== 'Super Admin') {
        sendJson(res, 403, { error: 'Only a Super Admin can create another Super Admin.' });
        return;
      }

      if (!name || !email || password.length < 6) {
        sendJson(res, 400, {
          error: 'Name, email, and password (at least 6 characters) are required.',
        });
        return;
      }

      const duplicate = await prisma.user.findUnique({ where: { email } });
      if (duplicate) {
        sendJson(res, 409, { error: 'A user with this email already exists.' });
        return;
      }

      const created = await prisma.user.create({
        data: {
          name,
          email,
          phone,
          passwordHash: hashPassword(password),
          role,
          shortName: deriveShortName(name),
        },
      });
      sendJson(res, 201, { user: serializeUser(created) });
      return;
    }

    if (req.method === 'PATCH') {
      const body = await readJsonBody(req);
      const id = extractUserIdFromReq(req, body);
      const hasRole = typeof body.role === 'string' && body.role.trim().length > 0;
      const hasPhone = typeof body.phone === 'string';
      const role = hasRole ? String(body.role) : '';
      if (!id || (!hasRole && !hasPhone) || (hasRole && !isValidRole(role))) {
        sendJson(res, 400, { error: 'Valid user id and role or phone are required.' });
        return;
      }

      const target = await prisma.user.findUnique({ where: { id } });
      if (!target) {
        sendJson(res, 404, { error: 'User not found.' });
        return;
      }

      if (hasRole) {
        if (
          (target.role === 'Super Admin' || role === 'Super Admin') &&
          actor.role !== 'Super Admin'
        ) {
          sendJson(res, 403, { error: 'Only a Super Admin can modify Super Admin roles.' });
          return;
        }

        if (target.role === 'Super Admin' && role !== 'Super Admin') {
          const superAdmins = await prisma.user.count({ where: { role: 'Super Admin' } });
          if (superAdmins <= 1) {
            sendJson(res, 400, { error: 'Cannot demote the last Super Admin.' });
            return;
          }
        }
      }

      const updated = await prisma.user.update({
        where: { id },
        data: {
          ...(hasRole ? { role } : {}),
          ...(hasPhone ? { phone: String(body.phone).trim() } : {}),
        },
      });
      sendJson(res, 200, { user: serializeUser(updated) });
      return;
    }

    if (req.method === 'DELETE') {
      const body = await readJsonBody(req).catch(() => ({}));
      const id = extractUserIdFromReq(req, body);
      if (!id) {
        sendJson(res, 400, { error: 'User id is required.' });
        return;
      }
      if (id === actor.id) {
        sendJson(res, 400, { error: 'You cannot delete your own active account.' });
        return;
      }

      const target = await prisma.user.findUnique({ where: { id } });
      if (!target) {
        sendJson(res, 404, { error: 'User not found.' });
        return;
      }
      if (target.role === 'Super Admin' && actor.role !== 'Super Admin') {
        sendJson(res, 403, { error: 'Only a Super Admin can remove a Super Admin.' });
        return;
      }
      if (target.role === 'Super Admin') {
        const superAdmins = await prisma.user.count({ where: { role: 'Super Admin' } });
        if (superAdmins <= 1) {
          sendJson(res, 400, { error: 'Cannot delete the last Super Admin.' });
          return;
        }
      }

      await prisma.user.delete({ where: { id } });
      sendJson(res, 200, { ok: true });
      return;
    }

    sendJson(res, 405, { error: 'Method not allowed' });
  } catch (err) {
    sendJson(res, 500, {
      error: err instanceof Error ? err.message : 'User management failed.',
    });
  }
}
