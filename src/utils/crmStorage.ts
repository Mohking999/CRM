import { APP_CONFIG } from '../config/appConfig';
import { DEFAULT_SETTINGS, INITIAL_CRM_STATE } from '../data/initialData';
import type { CrmState, TeamUser } from '../types/crm';

export type DbConnectionStatus = 'checking' | 'connected' | 'local';

export const API_BASE_OVERRIDE_KEY = 'crm_api_base_url';

export function normalizeCrmState(parsed: Partial<CrmState>): CrmState {
  const profile = parsed.profile ?? APP_CONFIG.defaultUser;
  return {
    ...INITIAL_CRM_STATE,
    ...parsed,
    profile,
    leads: Array.isArray(parsed.leads) ? parsed.leads : INITIAL_CRM_STATE.leads,
    deals: Array.isArray(parsed.deals) ? parsed.deals : INITIAL_CRM_STATE.deals,
    contacts: Array.isArray(parsed.contacts) ? parsed.contacts : INITIAL_CRM_STATE.contacts,
    organizations: Array.isArray(parsed.organizations)
      ? parsed.organizations
      : INITIAL_CRM_STATE.organizations,
    notes: Array.isArray(parsed.notes) ? parsed.notes : INITIAL_CRM_STATE.notes,
    tasks: Array.isArray(parsed.tasks) ? parsed.tasks : INITIAL_CRM_STATE.tasks,
    callLogs: Array.isArray(parsed.callLogs) ? parsed.callLogs : INITIAL_CRM_STATE.callLogs,
    notifications: Array.isArray(parsed.notifications)
      ? parsed.notifications
      : INITIAL_CRM_STATE.notifications,
    settings: {
      ...DEFAULT_SETTINGS,
      ...(parsed.settings ?? {}),
      general: {
        ...DEFAULT_SETTINGS.general,
        ...(parsed.settings?.general ?? {}),
      },
      dashboardConfig: {
        ...DEFAULT_SETTINGS.dashboardConfig,
        ...(parsed.settings?.dashboardConfig ?? {}),
      },
      showHomeWidgets: {
        ...DEFAULT_SETTINGS.showHomeWidgets,
        ...(parsed.settings?.showHomeWidgets ?? {}),
      },
      users:
        parsed.settings?.users && parsed.settings.users.length > 0
          ? parsed.settings.users
          : [
              {
                id: 'user-owner',
                name: profile.name,
                email: profile.email,
                role: 'Admin',
                status: 'Active',
                joinedAt: 'Workspace creator',
              },
            ],
      customViews: parsed.settings?.customViews ?? [],
      cloudAccount: {
        ...DEFAULT_SETTINGS.cloudAccount,
        ...(parsed.settings?.cloudAccount ?? {}),
      },
      enrichment: {
        ...DEFAULT_SETTINGS.enrichment,
        ...(parsed.settings?.enrichment ?? {}),
        rules: {
          ...DEFAULT_SETTINGS.enrichment.rules,
          ...(parsed.settings?.enrichment?.rules ?? {}),
        },
      },
      telephony: {
        ...DEFAULT_SETTINGS.telephony,
        ...(parsed.settings?.telephony ?? {}),
      },
      erpnext: {
        ...DEFAULT_SETTINGS.erpnext,
        ...(parsed.settings?.erpnext ?? {}),
      },
    },
  };
}

export function loadLocalCrmState(): { state: CrmState; hasSavedState: boolean } {
  try {
    const raw = localStorage.getItem(APP_CONFIG.storageKey);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CrmState>;
      return { state: normalizeCrmState(parsed), hasSavedState: true };
    }
  } catch {
    // ignore storage errors
  }
  return { state: INITIAL_CRM_STATE, hasSavedState: false };
}

export function saveLocalCrmState(state: CrmState): void {
  try {
    localStorage.setItem(APP_CONFIG.storageKey, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export function getApiBaseUrl(): string {
  const envBase =
    (import.meta as unknown as { env?: Record<string, string | undefined> }).env
      ?.VITE_API_BASE_URL ?? '';
  let storedBase = '';
  try {
    storedBase = localStorage.getItem(API_BASE_OVERRIDE_KEY) ?? '';
  } catch {
    storedBase = '';
  }
  return (storedBase || envBase).trim().replace(/\/+$/, '');
}

export function setApiBaseUrl(url: string): void {
  const cleaned = url.trim().replace(/\/+$/, '');
  try {
    if (cleaned) {
      localStorage.setItem(API_BASE_OVERRIDE_KEY, cleaned);
    } else {
      localStorage.removeItem(API_BASE_OVERRIDE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

function buildApiUrl(path: string, apiBase = getApiBaseUrl()): string {
  return apiBase ? `${apiBase}${path}` : path;
}

export async function checkRemoteDbHealth(apiBase = getApiBaseUrl()): Promise<boolean> {
  try {
    const res = await fetch(buildApiUrl('/api/health', apiBase), {
      method: 'GET',
      cache: 'no-store',
    });
    const contentType = res.headers.get('content-type') ?? '';
    if (!res.ok || !contentType.includes('application/json')) return false;
    const data = (await res.json()) as { ok?: boolean };
    return Boolean(data.ok);
  } catch {
    return false;
  }
}

export async function fetchRemoteCrmState(apiBase = getApiBaseUrl()): Promise<{
  reachable: boolean;
  initialized: boolean;
  state: CrmState | null;
  users?: TeamUser[];
}> {
  try {
    const res = await fetch(buildApiUrl('/api/crm', apiBase), {
      method: 'GET',
      cache: 'no-store',
      credentials: 'same-origin',
    });
    const contentType = res.headers.get('content-type') ?? '';
    if (!res.ok || !contentType.includes('application/json')) {
      return { reachable: false, initialized: false, state: null };
    }
    const data = (await res.json()) as {
      initialized?: boolean;
      state?: Partial<CrmState> | null;
      users?: TeamUser[];
    };
    return {
      reachable: true,
      initialized: Boolean(data.initialized && data.state),
      state: data.state ? normalizeCrmState(data.state) : null,
      users: Array.isArray(data.users) ? data.users : undefined,
    };
  } catch {
    return { reachable: false, initialized: false, state: null };
  }
}

export async function pushRemoteCrmState(
  state: CrmState,
  apiBase = getApiBaseUrl()
): Promise<boolean> {
  try {
    const res = await fetch(buildApiUrl('/api/crm', apiBase), {
      method: 'PUT',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state),
    });
    const contentType = res.headers.get('content-type') ?? '';
    if (!res.ok || !contentType.includes('application/json')) return false;
    const data = (await res.json()) as { ok?: boolean };
    return Boolean(data.ok);
  } catch {
    return false;
  }
}

async function apiJsonRequest<T>(
  path: string,
  init?: RequestInit,
  apiBase = getApiBaseUrl()
): Promise<T> {
  const res = await fetch(buildApiUrl(path, apiBase), {
    ...init,
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  });
  const contentType = res.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    throw new Error(`API unreachable (${res.status}).`);
  }
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status}).`);
  }
  return data;
}

export async function fetchAuthSession(apiBase = getApiBaseUrl()): Promise<{
  reachable: boolean;
  authenticated: boolean;
  needsSetup: boolean;
  user: TeamUser | null;
}> {
  try {
    const res = await fetch(buildApiUrl('/api/auth/session', apiBase), {
      method: 'GET',
      cache: 'no-store',
      credentials: 'same-origin',
    });
    const contentType = res.headers.get('content-type') ?? '';
    if (!res.ok || !contentType.includes('application/json')) {
      return { reachable: false, authenticated: false, needsSetup: false, user: null };
    }
    const data = (await res.json()) as {
      authenticated?: boolean;
      needsSetup?: boolean;
      user?: TeamUser | null;
    };
    return {
      reachable: true,
      authenticated: Boolean(data.authenticated && data.user),
      needsSetup: Boolean(data.needsSetup),
      user: data.user ?? null,
    };
  } catch {
    return { reachable: false, authenticated: false, needsSetup: false, user: null };
  }
}

export async function setupSuperAdmin(
  input: { name: string; email: string; password: string; phone?: string },
  apiBase = getApiBaseUrl()
): Promise<TeamUser> {
  const data = await apiJsonRequest<{ user: TeamUser }>(
    '/api/auth/setup',
    { method: 'POST', body: JSON.stringify(input) },
    apiBase
  );
  return data.user;
}

export async function loginWithPassword(
  email: string,
  password: string,
  apiBase = getApiBaseUrl()
): Promise<TeamUser> {
  const data = await apiJsonRequest<{ user: TeamUser }>(
    '/api/auth/login',
    { method: 'POST', body: JSON.stringify({ email, password }) },
    apiBase
  );
  return data.user;
}

export async function logoutSession(apiBase = getApiBaseUrl()): Promise<void> {
  await apiJsonRequest<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }, apiBase);
}

export async function updateUserProfileApi(
  profile: { name: string; shortName: string; email: string; phone?: string },
  apiBase = getApiBaseUrl()
): Promise<TeamUser> {
  const data = await apiJsonRequest<{ user: TeamUser }>(
    '/api/profile',
    { method: 'PUT', body: JSON.stringify(profile) },
    apiBase
  );
  return data.user;
}

export async function createUserApi(
  input: { name: string; email: string; password: string; role: TeamUser['role']; phone?: string },
  apiBase = getApiBaseUrl()
): Promise<TeamUser> {
  const data = await apiJsonRequest<{ user: TeamUser }>(
    '/api/users',
    { method: 'POST', body: JSON.stringify(input) },
    apiBase
  );
  return data.user;
}

export async function updateUserRoleApi(
  id: string,
  role: TeamUser['role'],
  apiBase = getApiBaseUrl()
): Promise<TeamUser> {
  const data = await apiJsonRequest<{ user: TeamUser }>(
    '/api/users',
    { method: 'PATCH', body: JSON.stringify({ id, role }) },
    apiBase
  );
  return data.user;
}

export async function updateUserPhoneApi(
  id: string,
  phone: string,
  apiBase = getApiBaseUrl()
): Promise<TeamUser> {
  const data = await apiJsonRequest<{ user: TeamUser }>(
    '/api/users',
    { method: 'PATCH', body: JSON.stringify({ id, phone }) },
    apiBase
  );
  return data.user;
}

export async function deleteUserApi(id: string, apiBase = getApiBaseUrl()): Promise<void> {
  await apiJsonRequest<{ ok: boolean }>(
    `/api/users?id=${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    apiBase
  );
}
