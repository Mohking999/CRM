import { APP_CONFIG, type UserProfile } from '../config/appConfig';
import type { CrmSettings, CrmState } from '../types/crm';

export const DEFAULT_SETTINGS: CrmSettings = {
  theme: 'light',
  userPresence: 'Active',
  language: 'English',
  timezone: 'Africa/Algiers',
  brandName: APP_CONFIG.appName,
  brandLogoDataUrl: '',
  faviconDataUrl: '',
  accentColor: '#171717',
  currency: 'DZD',
  currencyPrecision: 0,
  numberFormat: '#.###,##',
  floatPrecision: 2,
  dateFormat: 'DD/MM/YYYY',
  timeFormat: '24 Hour',
  defaultView: 'list',
  general: {
    updateTimestampOnComm: true,
    markRepliedOnResponse: true,
    reopenOnNewComm: false,
    morningDigestEmail: false,
    timelineFormat: 'Relative',
    timelineSortOrder: 'Oldest First',
  },
  dashboardConfig: {
    enableForecasting: false,
    autoUpdateExpectedDealValue: true,
    exchangeRateProvider: 'Frankfurter',
    dashboards: [{ id: 'dash-default', name: 'CRM', isDefault: true }],
  },
  insightsInstalled: false,
  defaultDateRange: 'Last 30 Days',
  salesHierarchyEnabled: false,
  showHomeWidgets: {
    brief: true,
    workload: true,
    won: true,
    forecast: true,
  },
  users: [
    {
      id: 'user-owner',
      name: APP_CONFIG.defaultUser.name,
      email: APP_CONFIG.defaultUser.email,
      phone: '',
      role: 'Super Admin',
      status: 'Active',
      joinedAt: 'Workspace creator',
    },
  ],
  customViews: [],
  cloudAccount: {
    signedIn: false,
    email: '',
    workspaceId: 'ws-local-01',
  },
  emailAccounts: [],
  emailTemplates: [],
  workflows: [],
  assignmentRules: [],
  slaPolicies: [],
  forms: [],
  leadSources: [],
  enrichment: {
    enabled: true,
    maxPages: 10,
    autoEnrich: false,
    rules: {
      companyName: true,
      industry: true,
      employees: true,
      territory: true,
      website: true,
    },
  },
  appMenu: [
    { id: 'menu-apps', label: 'Apps', kind: 'link', builtIn: true, hidden: false, iconKey: 'apps' },
    { id: 'menu-settings', label: 'Settings', kind: 'link', builtIn: true, hidden: false, iconKey: 'settings' },
    { id: 'menu-cloud', label: 'Login to Cloud', kind: 'link', builtIn: true, hidden: false, iconKey: 'cloud' },
    {
      id: 'menu-help',
      label: 'Help',
      kind: 'submenu',
      builtIn: true,
      hidden: false,
      iconKey: 'help',
      children: [
        { id: 'menu-docs', label: 'Documentation', kind: 'link', builtIn: true, hidden: false, iconKey: 'docs' },
        { id: 'menu-about', label: 'About', kind: 'link', builtIn: true, hidden: false, iconKey: 'about' },
      ],
    },
    { id: 'menu-div-1', label: 'Divider', kind: 'divider', builtIn: false, hidden: false },
  ],
  telephony: {
    defaultMedium: '',
    twilioConfigured: false,
    twilioSid: '',
    exotelConfigured: false,
    exotelKey: '',
  },
  erpnext: {
    siteUrl: '',
    apiKey: '',
    apiSecret: '',
    verified: false,
  },
};

export function createEmptyState(
  profile: UserProfile = APP_CONFIG.defaultUser,
  settings: CrmSettings = DEFAULT_SETTINGS
): CrmState {
  return {
    profile,
    settings,
    leads: [],
    deals: [],
    contacts: [],
    organizations: [],
    notes: [],
    tasks: [],
    callLogs: [],
    notifications: [],
  };
}

export const INITIAL_CRM_STATE: CrmState = createEmptyState(
  APP_CONFIG.defaultUser,
  DEFAULT_SETTINGS
);
