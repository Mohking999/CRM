import type { UserProfile } from '../config/appConfig';

export type PageId =
  | 'home'
  | 'dashboard'
  | 'leads'
  | 'deals'
  | 'contacts'
  | 'organizations'
  | 'notes'
  | 'tasks'
  | 'call-logs';

export type EntityPageId = Exclude<PageId, 'home' | 'dashboard'>;

export type ViewMode = 'list' | 'kanban' | 'group-by';

export type SettingsTabId =
  | 'profile'
  | 'preferences'
  | 'general'
  | 'dashboard'
  | 'defaults'
  | 'brand'
  | 'users'
  | 'invite-user'
  | 'sales-hierarchy'
  | 'email-accounts'
  | 'email-templates'
  | 'workflows'
  | 'assignment-rules'
  | 'sla-policies'
  | 'forms'
  | 'enrichment'
  | 'app-menu'
  | 'telephony'
  | 'erpnext'
  | 'lead-syncing';

export type ThemeMode = 'light' | 'dark' | 'system';

export type UserPresence = 'Active' | 'Away' | 'Busy';

export type DashboardDateRange = 'Last 7 Days' | 'Last 30 Days' | 'Last 90 Days' | 'This Year';

export interface AppMenuItem {
  id: string;
  label: string;
  kind: 'link' | 'submenu' | 'divider';
  builtIn: boolean;
  hidden: boolean;
  url?: string;
  iconKey?: 'apps' | 'settings' | 'cloud' | 'help' | 'docs' | 'about' | 'link';
  children?: AppMenuItem[];
}

export interface SimpleSettingEntry {
  id: string;
  name: string;
  detail: string;
  enabled: boolean;
  isDefault?: boolean;
  subject?: string;
  body?: string;
  trigger?: 'lead-created' | 'deal-created' | 'deal-won' | 'task-created';
  action?: 'create-task' | 'notify' | 'qualify-lead' | 'log-note';
  assignTo?: string;
  conditionField?: 'source' | 'status' | 'all';
  conditionValue?: string;
  responseMinutes?: number;
  targetEntity?: 'leads' | 'deals';
  syncedCount?: number;
  lastRun?: string;
}

export interface TeamUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: 'Super Admin' | 'Admin' | 'Worker';
  shortName?: string;
  reportsTo?: string;
  status: 'Active' | 'Invited';
  joinedAt: string;
}

export interface InsightsDashboardItem {
  id: string;
  name: string;
  isDefault: boolean;
}

export interface CustomView {
  id: string;
  name: string;
  entity: EntityPageId;
  viewMode: ViewMode;
  filters: Record<string, string>;
  sortField: string;
  sortDirection: 'asc' | 'desc';
  groupField: string;
}

export interface EnrichmentRules {
  companyName: boolean;
  industry: boolean;
  employees: boolean;
  territory: boolean;
  website: boolean;
}

export interface CrmSettings {
  theme: ThemeMode;
  userPresence: UserPresence;
  language: string;
  timezone: string;
  brandName: string;
  brandLogoDataUrl: string;
  faviconDataUrl: string;
  accentColor: string;
  currency: string;
  currencyPrecision: number;
  numberFormat: '#,###.##' | '#.###,##' | '#,##,###.##';
  floatPrecision: number;
  dateFormat: 'YYYY-MM-DD' | 'DD/MM/YYYY' | 'MM/DD/YYYY';
  timeFormat: '12 Hour' | '24 Hour';
  defaultView: ViewMode;
  general: {
    updateTimestampOnComm: boolean;
    markRepliedOnResponse: boolean;
    reopenOnNewComm: boolean;
    morningDigestEmail: boolean;
    timelineFormat: 'Relative' | 'Exact';
    timelineSortOrder: 'Oldest First' | 'Newest First';
  };
  dashboardConfig: {
    enableForecasting: boolean;
    autoUpdateExpectedDealValue: boolean;
    exchangeRateProvider: 'Frankfurter' | 'OpenExchangeRates' | 'ECB';
    dashboards: InsightsDashboardItem[];
  };
  insightsInstalled: boolean;
  defaultDateRange: DashboardDateRange;
  salesHierarchyEnabled: boolean;
  showHomeWidgets: {
    brief: boolean;
    workload: boolean;
    won: boolean;
    forecast: boolean;
  };
  users: TeamUser[];
  customViews: CustomView[];
  cloudAccount: {
    signedIn: boolean;
    email: string;
    workspaceId: string;
    lastSynced?: string;
  };
  emailAccounts: SimpleSettingEntry[];
  emailTemplates: SimpleSettingEntry[];
  workflows: SimpleSettingEntry[];
  assignmentRules: SimpleSettingEntry[];
  slaPolicies: SimpleSettingEntry[];
  forms: SimpleSettingEntry[];
  leadSources: SimpleSettingEntry[];
  enrichment: {
    enabled: boolean;
    maxPages: number;
    autoEnrich: boolean;
    rules: EnrichmentRules;
  };
  appMenu: AppMenuItem[];
  telephony: {
    defaultMedium: string;
    twilioConfigured: boolean;
    twilioSid: string;
    exotelConfigured: boolean;
    exotelKey: string;
  };
  erpnext: {
    siteUrl: string;
    apiKey: string;
    apiSecret: string;
    verified: boolean;
    lastSynced?: string;
  };
}

export interface Lead {
  id: string;
  fullName: string;
  email: string;
  organization: string;
  status: 'New' | 'Contacted' | 'Qualified' | 'Nurture' | 'Junk';
  source: 'Website' | 'Referral' | 'LinkedIn' | 'Cold Call' | 'Campaign';
  phone?: string;
  website?: string;
  wilaya?: string;
  commune?: string;
  transaction?: string;
  propertyType?: string;
  budget?: string;
  paymentMethod?: string;
  potentialProperties?: string;
  owner: string;
  slaPolicyName?: string;
  slaStatus?: 'On Track' | 'Breached';
  createdAt?: string;
  lastModified: string;
}

export interface Deal {
  id: string;
  title: string;
  organization: string;
  status: 'Qualification' | 'Proposal' | 'Negotiation' | 'Won' | 'Lost';
  probability: number;
  amount: number;
  primaryEmail: string;
  owner: string;
  slaPolicyName?: string;
  slaStatus?: 'On Track' | 'Breached';
  createdAt?: string;
  lastModified: string;
}

export interface Contact {
  id: string;
  salutation?: string;
  name: string;
  email: string;
  phone: string;
  gender?: string;
  organization: string;
  designation?: string;
  address?: string;
  status: 'Active' | 'Inactive' | 'Lead';
  createdAt?: string;
  lastModified: string;
}

export interface Organization {
  id: string;
  name: string;
  employees: string;
  territory: string;
  industry: string;
  website?: string;
  createdAt?: string;
  lastModified: string;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  relatedTo: string;
  author: string;
  createdAt?: string;
  lastModified: string;
}

export interface Task {
  id: string;
  title: string;
  priority: 'Low' | 'Medium' | 'High';
  assignedTo: string;
  status: 'Todo' | 'In Progress' | 'Done';
  dueDate: string;
  slaPolicyName?: string;
  slaStatus?: 'On Track' | 'Breached';
  createdAt?: string;
  lastModified: string;
}

export interface CallLog {
  id: string;
  subject: string;
  telephonyMedium: 'Twilio' | 'Exotel' | 'Manual';
  type: 'Incoming' | 'Outgoing';
  status: 'Completed' | 'Missed' | 'No Answer' | 'In Progress';
  duration: string;
  fromNumber: string;
  toNumber: string;
  note: string;
  createdAt?: string;
  lastModified: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  category: 'Leads' | 'Deals' | 'Tasks' | 'Calls' | 'System';
  read: boolean;
  timestamp: string;
}

export interface FlowMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface CrmState {
  profile: UserProfile;
  settings: CrmSettings;
  leads: Lead[];
  deals: Deal[];
  contacts: Contact[];
  organizations: Organization[];
  notes: Note[];
  tasks: Task[];
  callLogs: CallLog[];
  notifications: NotificationItem[];
}
