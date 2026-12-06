import { createHash, randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import 'dotenv/config';
import express from 'express';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const app = express();
const port = Number(process.env.PORT || 3001);
const isProduction = process.env.NODE_ENV === 'production';
const cookieName = 'crm_session';
const sessionLifetimeMs = 1000 * 60 * 60 * 12;

app.disable('x-powered-by');
app.use(express.json({ limit: '2mb' }));

function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

function readCookie(request, name) {
  const cookies = request.headers.cookie?.split(';') ?? [];
  const cookie = cookies.map((part) => part.trim()).find((part) => part.startsWith(`${name}=`));
  return cookie ? decodeURIComponent(cookie.slice(name.length + 1)) : undefined;
}

function setSessionCookie(response, token) {
  const secure = isProduction ? '; Secure' : '';
  response.setHeader(
    'Set-Cookie',
    `${cookieName}=${encodeURIComponent(token)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${sessionLifetimeMs / 1000}${secure}`
  );
}

function clearSessionCookie(response) {
  const secure = isProduction ? '; Secure' : '';
  response.setHeader(
    'Set-Cookie',
    `${cookieName}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secure}`
  );
}

function publicUser(user) {
  const role = user.role === 'SUPER_ADMIN' ? 'Super Admin' : user.role === 'ADMIN' ? 'Admin' : 'Worker';
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role,
    shortName: user.shortName,
    status: 'Active',
    joinedAt: user.createdAt.toISOString().slice(0, 10),
  };
}

function databaseRole(role) {
  return role === 'Super Admin' ? 'SUPER_ADMIN' : role === 'Admin' ? 'ADMIN' : role === 'Worker' ? 'WORKER' : null;
}

async function authenticate(request, response, next) {
  try {
    const token = readCookie(request, cookieName);
    if (!token) return response.status(401).json({ error: 'Authentication required.' });
    const session = await prisma.session.findUnique({
      where: { tokenHash: hashToken(token) },
      include: { user: true },
    });
    if (!session || session.expiresAt <= new Date()) {
      if (session) await prisma.session.delete({ where: { id: session.id } });
      clearSessionCookie(response);
      return response.status(401).json({ error: 'Your session has expired. Sign in again.' });
    }
    request.user = session.user;
    return next();
  } catch (error) {
    return next(error);
  }
}

function canManageRole(actor, targetRole) {
  if (actor === 'SUPER_ADMIN') return targetRole !== 'SUPER_ADMIN';
  return actor === 'ADMIN' && targetRole === 'WORKER';
}

function isValidRole(role) {
  return role === 'SUPER_ADMIN' || role === 'ADMIN' || role === 'WORKER';
}

function normalizeStateData(data, user, users) {
  const state = data && typeof data === 'object' && !Array.isArray(data) ? data : {};
  const settings = state.settings && typeof state.settings === 'object' ? state.settings : {};
  return {
    ...state,
    profile: { name: user.name, shortName: user.shortName, initial: user.name[0]?.toLowerCase() || 'u', email: user.email },
    settings: {
      ...settings,
      users: users.map(publicUser),
      language: settings.language || 'English',
      timezone: 'Africa/Algiers',
      currency: 'DZD',
      numberFormat: '#.###,##',
      dateFormat: 'DD/MM/YYYY',
    },
    organizations: Array.isArray(state.organizations)
      ? state.organizations.map((organization) => ({ ...organization, territory: 'Algeria' }))
      : state.organizations,
  };
}

app.get('/api/health', (_request, response) => response.json({ status: 'ok' }));

app.post('/api/auth/login', async (request, response, next) => {
  try {
    const email = typeof request.body?.email === 'string' ? request.body.email.trim().toLowerCase() : '';
    const password = typeof request.body?.password === 'string' ? request.body.password : '';
    const user = email ? await prisma.user.findUnique({ where: { email } }) : null;
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return response.status(401).json({ error: 'Email or password is incorrect.' });
    }
    const token = randomBytes(32).toString('base64url');
    await prisma.session.create({
      data: {
        tokenHash: hashToken(token),
        userId: user.id,
        expiresAt: new Date(Date.now() + sessionLifetimeMs),
      },
    });
    setSessionCookie(response, token);
    return response.json({ user: publicUser(user) });
  } catch (error) {
    return next(error);
  }
});

app.get('/api/auth/session', authenticate, (request, response) => {
  response.json({ user: publicUser(request.user) });
});

app.post('/api/auth/logout', authenticate, async (request, response, next) => {
  try {
    const token = readCookie(request, cookieName);
    if (token) await prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } });
    clearSessionCookie(response);
    return response.json({ ok: true });
  } catch (error) {
    return next(error);
  }
});

app.get('/api/state', authenticate, async (request, response, next) => {
  try {
    const [workspace, users] = await Promise.all([
      prisma.crmWorkspace.findUnique({ where: { id: 'default' } }),
      prisma.user.findMany({ orderBy: { createdAt: 'asc' } }),
    ]);
    return response.json({
      state: workspace ? normalizeStateData(workspace.data, request.user, users) : null,
      users: users.map(publicUser),
    });
  } catch (error) {
    return next(error);
  }
});

app.put('/api/state', authenticate, async (request, response, next) => {
  try {
    if (!request.body?.state || typeof request.body.state !== 'object') {
      return response.status(400).json({ error: 'A CRM state object is required.' });
    }
    const incoming = { ...request.body.state };
    delete incoming.profile;
    if (incoming.settings && typeof incoming.settings === 'object') delete incoming.settings.users;
    const safeState = normalizeStateData(incoming, request.user, await prisma.user.findMany());
    await prisma.crmWorkspace.upsert({
      where: { id: 'default' },
      create: { id: 'default', data: safeState },
      update: { data: safeState },
    });
    return response.json({ ok: true });
  } catch (error) {
    return next(error);
  }
});

app.put('/api/profile', authenticate, async (request, response, next) => {
  try {
    const name = typeof request.body?.name === 'string' ? request.body.name.trim() : '';
    const shortName = typeof request.body?.shortName === 'string' ? request.body.shortName.trim() : '';
    const email = typeof request.body?.email === 'string' ? request.body.email.trim().toLowerCase() : '';
    if (!name || !shortName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return response.status(400).json({ error: 'Enter a name, short name, and valid email.' });
    }
    const updated = await prisma.user.update({
      where: { id: request.user.id },
      data: { name, shortName, email },
    });
    request.user = updated;
    return response.json({ user: publicUser(updated) });
  } catch (error) {
    if (error.code === 'P2002') return response.status(409).json({ error: 'That email is already in use.' });
    return next(error);
  }
});

app.get('/api/users', authenticate, async (request, response) => {
  if (request.user.role === 'WORKER') return response.status(403).json({ error: 'You cannot manage accounts.' });
  const users = await prisma.user.findMany({ orderBy: { createdAt: 'asc' } });
  return response.json({ users: users.map(publicUser) });
});

app.post('/api/users', authenticate, async (request, response, next) => {
  try {
    const { name, email, password } = request.body ?? {};
    const role = databaseRole(request.body?.role);
    if (typeof name !== 'string' || !name.trim() ||
      typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      typeof password !== 'string' || password.length < 12) {
      return response.status(400).json({ error: 'Provide a name, valid email, and password with at least 12 characters.' });
    }
    if (!isValidRole(role) || role === 'SUPER_ADMIN' || !canManageRole(request.user.role, role)) {
      return response.status(403).json({ error: 'You cannot assign that account role.' });
    }
    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        shortName: name.trim().split(/\s+/)[0],
        passwordHash: await bcrypt.hash(password, 12),
        role,
      },
    });
    return response.status(201).json({ user: publicUser(user) });
  } catch (error) {
    if (error.code === 'P2002') return response.status(409).json({ error: 'An account with that email already exists.' });
    return next(error);
  }
});

app.patch('/api/users/:id/role', authenticate, async (request, response, next) => {
  try {
    const role = databaseRole(request.body?.role);
    const target = await prisma.user.findUnique({ where: { id: request.params.id } });
    if (!target || target.id === request.user.id || !role || role === 'SUPER_ADMIN' ||
      !canManageRole(request.user.role, target.role) || !canManageRole(request.user.role, role)) {
      return response.status(403).json({ error: 'You cannot assign that account role.' });
    }
    const updated = await prisma.user.update({ where: { id: target.id }, data: { role } });
    return response.json({ user: publicUser(updated) });
  } catch (error) {
    return next(error);
  }
});

app.delete('/api/users/:id', authenticate, async (request, response, next) => {
  try {
    const target = await prisma.user.findUnique({ where: { id: request.params.id } });
    if (!target || target.id === request.user.id || !canManageRole(request.user.role, target.role)) {
      return response.status(403).json({ error: 'You cannot remove that account.' });
    }
    if (target.role === 'SUPER_ADMIN') {
      const count = await prisma.user.count({ where: { role: 'SUPER_ADMIN' } });
      if (count <= 1) return response.status(409).json({ error: 'The last Super Admin cannot be removed.' });
    }
    await prisma.user.delete({ where: { id: target.id } });
    return response.json({ ok: true });
  } catch (error) {
    return next(error);
  }
});

async function bootstrapSuperAdmin() {
  const email = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SUPER_ADMIN_PASSWORD;
  if (!email && !password) return;
  if (!email || !password || password.length < 12) {
    throw new Error('Set both SUPER_ADMIN_EMAIL and a SUPER_ADMIN_PASSWORD of at least 12 characters.');
  }
  const existing = await prisma.user.findFirst({ where: { role: 'SUPER_ADMIN' } });
  if (existing) return;
  await prisma.user.create({
    data: {
      name: process.env.SUPER_ADMIN_NAME?.trim() || 'Super Admin',
      shortName: (process.env.SUPER_ADMIN_NAME?.trim() || 'Super Admin').split(/\s+/)[0],
      email,
      passwordHash: await bcrypt.hash(password, 12),
      role: 'SUPER_ADMIN',
    },
  });
  console.info(`Bootstrapped the first Super Admin account for ${email}.`);
}

const frontendPath = fileURLToPath(new URL('../dist', import.meta.url));
if (isProduction) {
  app.use(express.static(frontendPath));
  app.get('*path', (_request, response) => response.sendFile(path.join(frontendPath, 'index.html')));
}

app.use((error, _request, response, _next) => {
  console.error('CRM API request failed:', error);
  const status = Number.isInteger(error.status) && error.status >= 400 && error.status < 500
    ? error.status
    : 500;
  const message = status === 413
    ? 'The request body is too large.'
    : status === 400
      ? 'The request body is invalid.'
      : 'The request could not be completed.';
  response.status(status).json({ error: message });
});

await bootstrapSuperAdmin();
if (!process.env.VERCEL && !process.env.NETLIFY) {
  app.listen(port, () => console.info(`CRM API listening on port ${port}.`));
}

export default app;

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}
