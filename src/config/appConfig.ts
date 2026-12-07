export interface UserProfile {
  name: string;
  shortName: string;
  initial: string;
  email: string;
  phone?: string;
}

const defaultName = import.meta.env.VITE_USER_NAME || 'Workspace Admin';
const defaultShortName =
  import.meta.env.VITE_USER_SHORT_NAME ||
  (defaultName === 'Workspace Admin' ? 'there' : defaultName.split(' ')[0] || 'there');

export const APP_CONFIG = {
  appName: import.meta.env.VITE_APP_NAME || 'CRM',
  storageKey: 'crm_workspace_state_v2',
  defaultUser: {
    name: defaultName,
    shortName: defaultShortName,
    initial: defaultName.charAt(0).toLowerCase() || 'a',
    email: import.meta.env.VITE_USER_EMAIL || 'admin@example.com',
    phone: '',
  } satisfies UserProfile,
};
