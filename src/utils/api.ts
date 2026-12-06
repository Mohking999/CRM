import type { CrmState, TeamUser } from '../types/crm';

export interface AuthUser extends TeamUser {
  shortName: string;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  });
  const result = (await response.json()) as T & { error?: string };
  if (!response.ok) throw new Error(result.error || `Request failed (${response.status}).`);
  return result;
}

export const crmApi = {
  session: () => request<{ user: AuthUser }>('/api/auth/session'),
  login: (email: string, password: string) =>
    request<{ user: AuthUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  logout: () => request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),
  loadState: () => request<{ state: CrmState | null; users: AuthUser[] }>('/api/state'),
  saveState: (state: CrmState) =>
    request<{ ok: boolean }>('/api/state', { method: 'PUT', body: JSON.stringify({ state }) }),
  updateProfile: (profile: Pick<CrmState['profile'], 'name' | 'shortName' | 'email'>) =>
    request<{ user: AuthUser }>('/api/profile', { method: 'PUT', body: JSON.stringify(profile) }),
  createUser: (input: { name: string; email: string; password: string; role: TeamUser['role'] }) =>
    request<{ user: AuthUser }>('/api/users', { method: 'POST', body: JSON.stringify(input) }),
  updateUserRole: (id: string, role: TeamUser['role']) =>
    request<{ user: AuthUser }>(`/api/users/${encodeURIComponent(id)}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),
  deleteUser: (id: string) =>
    request<{ ok: boolean }>(`/api/users/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};
