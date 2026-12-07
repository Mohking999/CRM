import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, type Plugin } from 'vite';

const repoName = process.env.GITHUB_REPOSITORY?.split('/')[1];
const isUserSite = repoName?.toLowerCase().endsWith('.github.io');
const githubPagesBase = repoName && !isUserSite ? `/${repoName}/` : '/';

const API_ROUTES: Array<{ prefix: string; modulePath: string }> = [
  { prefix: '/api/health', modulePath: '/api/health.ts' },
  { prefix: '/api/auth/session', modulePath: '/api/auth/session.ts' },
  { prefix: '/api/auth/setup', modulePath: '/api/auth/setup.ts' },
  { prefix: '/api/auth/login', modulePath: '/api/auth/login.ts' },
  { prefix: '/api/auth/logout', modulePath: '/api/auth/logout.ts' },
  { prefix: '/api/profile', modulePath: '/api/profile.ts' },
  { prefix: '/api/users', modulePath: '/api/users.ts' },
  { prefix: '/api/crm', modulePath: '/api/crm.ts' },
];

function prismaApiDevPlugin(): Plugin {
  return {
    name: 'prisma-api-dev-middleware',
    configureServer(server) {
      for (const route of API_ROUTES) {
        server.middlewares.use(route.prefix, async (req, res) => {
          try {
            const mod = (await server.ssrLoadModule(route.modulePath)) as {
              default: (req: unknown, res: unknown) => Promise<void>;
            };
            await mod.default(req, res);
          } catch (err) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(
              JSON.stringify({
                ok: false,
                error: err instanceof Error ? err.message : 'Prisma API error',
              })
            );
          }
        });
      }
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  base: process.env.VITE_BASE_PATH ?? githubPagesBase,
  plugins: [react(), tailwindcss(), prismaApiDevPlugin()],
});
