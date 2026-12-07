import { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  GripVertical,
  Link2,
  Pencil,
  PhoneCall,
  Play,
  Plus,
  RefreshCw,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { figmaAssets } from '../assets/figma';
import type { UserProfile } from '../config/appConfig';
import type {
  AppMenuItem,
  CrmSettings,
  CrmState,
  DashboardDateRange,
  EnrichmentRules,
  SettingsTabId,
  SimpleSettingEntry,
  TeamUser,
  ThemeMode,
  ViewMode,
} from '../types/crm';

interface SettingsModalProps {
  initialTab?: SettingsTabId;
  crmState: CrmState;
  currentUser?: TeamUser | null;
  onClose: () => void;
  onUpdateProfile: (profile: UserProfile) => void;
  onUpdateSettings: (updater: (prev: CrmSettings) => CrmSettings) => void;
  onRestoreWorkspace: (state: CrmState) => void;
  onClearWorkspace: () => void;
  onCreateUser?: (input: {
    name: string;
    email: string;
    password: string;
    role: TeamUser['role'];
    phone?: string;
  }) => Promise<TeamUser>;
  onUpdateUserRole?: (id: string, role: TeamUser['role']) => Promise<void>;
  onUpdateUserPhone?: (id: string, phone: string) => Promise<void>;
  onDeleteUser?: (id: string) => Promise<void>;
  onSyncLeadSource: (source: SimpleSettingEntry) => void;
  onSubmitWebForm: (
    form: SimpleSettingEntry,
    submission: { name: string; email: string; organization: string }
  ) => void;
  onRunWorkflowTest: (workflow: SimpleSettingEntry) => void;
  onSyncErpNext: () => void;
  onTestCall: (provider: 'Twilio' | 'Exotel' | 'Manual') => void;
}

interface NavGroup {
  title: string;
  items: { id: SettingsTabId; label: string; icon?: string; isProfile?: boolean }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: 'User Configuration',
    items: [
      { id: 'profile', label: 'Profile', isProfile: true },
      { id: 'preferences', label: 'Preferences', icon: figmaAssets.settings.nav.preferences },
    ],
  },
  {
    title: 'System Configuration',
    items: [
      { id: 'general', label: 'General', icon: figmaAssets.settings.nav.general },
      { id: 'dashboard', label: 'Dashboard', icon: figmaAssets.settings.nav.dashboard },
      { id: 'defaults', label: 'Defaults', icon: figmaAssets.settings.nav.defaults },
      { id: 'brand', label: 'Brand', icon: figmaAssets.settings.nav.brand },
    ],
  },
  {
    title: 'User Management',
    items: [
      { id: 'users', label: 'Users', icon: figmaAssets.settings.nav.users },
      { id: 'invite-user', label: 'Invite User', icon: figmaAssets.settings.nav.inviteUser },
      { id: 'sales-hierarchy', label: 'Sales Hierarchy', icon: figmaAssets.settings.nav.salesHierarchy },
    ],
  },
  {
    title: 'Email',
    items: [
      { id: 'email-accounts', label: 'Accounts', icon: figmaAssets.settings.nav.emailAccounts },
      { id: 'email-templates', label: 'Templates', icon: figmaAssets.settings.nav.emailTemplates },
    ],
  },
  {
    title: 'Automation & Rules',
    items: [
      { id: 'workflows', label: 'Workflow Automations', icon: figmaAssets.settings.nav.workflows },
      { id: 'assignment-rules', label: 'Assignment Rules', icon: figmaAssets.settings.nav.assignmentRules },
      { id: 'sla-policies', label: 'SLA Policies', icon: figmaAssets.settings.nav.slaPolicies },
      { id: 'forms', label: 'Forms', icon: figmaAssets.settings.nav.forms },
      { id: 'enrichment', label: 'Enrichment', icon: figmaAssets.settings.nav.enrichment },
    ],
  },
  {
    title: 'Customization',
    items: [{ id: 'app-menu', label: 'App menu', icon: figmaAssets.settings.nav.appMenu }],
  },
  {
    title: 'Integrations',
    items: [
      { id: 'telephony', label: 'Telephony', icon: figmaAssets.settings.nav.telephony },
      { id: 'erpnext', label: 'ERPNext', icon: figmaAssets.settings.nav.erpnext },
      { id: 'lead-syncing', label: 'Lead Syncing', icon: figmaAssets.settings.nav.leadSyncing },
    ],
  },
];

const ACCENT_COLORS = ['#171717', '#2563eb', '#059669', '#7c3aed', '#ea580c'];

function getMenuIcon(iconKey?: AppMenuItem['iconKey'], preview = false) {
  if (iconKey === 'apps') return figmaAssets.settings.appMenu.apps;
  if (iconKey === 'settings')
    return preview ? figmaAssets.settings.appMenu.previewSettings : figmaAssets.settings.appMenu.settings;
  if (iconKey === 'cloud') return figmaAssets.settings.appMenu.cloud;
  if (iconKey === 'help')
    return preview ? figmaAssets.settings.appMenu.previewHelp : figmaAssets.settings.appMenu.help;
  if (iconKey === 'docs') return figmaAssets.settings.appMenu.docs;
  if (iconKey === 'about') return figmaAssets.settings.appMenu.about;
  return null;
}

type CollectionKey =
  | 'emailAccounts'
  | 'emailTemplates'
  | 'workflows'
  | 'assignmentRules'
  | 'slaPolicies'
  | 'forms'
  | 'leadSources';

export function SettingsModal({
  initialTab = 'preferences',
  crmState,
  currentUser = null,
  onClose,
  onUpdateProfile,
  onUpdateSettings,
  onRestoreWorkspace,
  onClearWorkspace,
  onCreateUser,
  onUpdateUserRole,
  onUpdateUserPhone,
  onDeleteUser,
  onSyncLeadSource,
  onSubmitWebForm,
  onRunWorkflowTest,
  onSyncErpNext,
  onTestCall,
}: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<SettingsTabId>(initialTab);
  const { profile, settings } = crmState;

  const [nameDraft, setNameDraft] = useState(profile.name);
  const [shortNameDraft, setShortNameDraft] = useState(profile.shortName);
  const [emailDraft, setEmailDraft] = useState(profile.email);
  const [phoneDraft, setPhoneDraft] = useState(profile.phone ?? '');
  const [statusBanner, setStatusBanner] = useState('');

  // Enrichment
  const [enrichmentTab, setEnrichmentTab] = useState<'general' | 'rules'>('general');

  // Telephony
  const [configTelephony, setConfigTelephony] = useState<null | 'Twilio' | 'Exotel'>(null);
  const [telephonyDraft, setTelephonyDraft] = useState('');

  // App Menu
  const [addingMenuKind, setAddingMenuKind] = useState<null | 'link' | 'submenu'>(null);
  const [addingChildParentId, setAddingChildParentId] = useState<string | null>(null);
  const [newMenuLabel, setNewMenuLabel] = useState('');
  const [newMenuUrl, setNewMenuUrl] = useState('');
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  // Team / Invite User & Dashboard drafts
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [invitePhone, setInvitePhone] = useState('');
  const [invitePassword, setInvitePassword] = useState('');
  const [inviteRole, setInviteRole] = useState<TeamUser['role']>('Worker');
  const [userPhoneDrafts, setUserPhoneDrafts] = useState<Record<string, string>>({});
  const [newDashName, setNewDashName] = useState('');

  // Generic collection creation / editing state + structured fields
  const [creatingListKey, setCreatingListKey] = useState<CollectionKey | null>(null);
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [entryName, setEntryName] = useState('');
  const [entryDetail, setEntryDetail] = useState('');
  const [entrySubject, setEntrySubject] = useState('');
  const [entryBody, setEntryBody] = useState('');
  const [entryTrigger, setEntryTrigger] = useState<NonNullable<SimpleSettingEntry['trigger']>>('lead-created');
  const [entryAction, setEntryAction] = useState<NonNullable<SimpleSettingEntry['action']>>('create-task');
  const [entryAssignTo, setEntryAssignTo] = useState('Round Robin');
  const [entryTargetEntity, setEntryTargetEntity] = useState<'leads' | 'deals'>('leads');
  const [entryMinutes, setEntryMinutes] = useState('60');

  // Active web form runner
  const [runningForm, setRunningForm] = useState<SimpleSettingEntry | null>(null);
  const [formSubName, setFormSubName] = useState('');
  const [formSubEmail, setFormSubEmail] = useState('');
  const [formSubOrg, setFormSubOrg] = useState('');

  const flashBanner = (msg: string) => {
    setStatusBanner(msg);
    setTimeout(() => setStatusBanner(''), 2400);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(crmState, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'crm-workspace-backup.json';
    a.click();
    URL.revokeObjectURL(url);
    flashBanner('Workspace exported as JSON.');
  };

  const handleRestoreJson = async (file: File | undefined) => {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as Partial<CrmState>;
      if (parsed && (Array.isArray(parsed.leads) || Array.isArray(parsed.contacts))) {
        onRestoreWorkspace({
          ...crmState,
          ...parsed,
          profile: parsed.profile ?? crmState.profile,
          settings: parsed.settings ?? crmState.settings,
        });
        flashBanner('Workspace backup restored.');
      }
    } catch {
      flashBanner('Invalid JSON backup file.');
    }
  };

  const saveSimpleEntry = (listKey: CollectionKey) => {
    if (!entryName.trim()) return;
    let detail = entryDetail.trim() || 'Active configuration';
    const existing = editingEntryId
      ? settings[listKey].find((x) => x.id === editingEntryId)
      : undefined;
    const base: SimpleSettingEntry = {
      ...(existing ?? {}),
      id: editingEntryId ?? `${listKey}-${Date.now()}`,
      name: entryName.trim(),
      detail,
      enabled: existing?.enabled ?? true,
    };

    if (listKey === 'emailAccounts') {
      base.isDefault = existing?.isDefault ?? settings.emailAccounts.length === 0;
    } else if (listKey === 'emailTemplates') {
      base.subject = entrySubject.trim() || entryDetail.trim() || `Hello {{name}}`;
      base.body =
        entryBody.trim() ||
        `Hi {{name}},\n\nThanks for connecting with us regarding {{organization}}.`;
      base.detail = `Subject: ${base.subject}`;
    } else if (listKey === 'workflows') {
      base.trigger = entryTrigger;
      base.action = entryAction;
      base.detail = `When ${entryTrigger.replace('-', ' ')} -> ${entryAction.replace('-', ' ')}`;
    } else if (listKey === 'assignmentRules') {
      base.assignTo = entryAssignTo;
      base.conditionField = 'all';
      base.detail = `Assign to ${entryAssignTo}`;
    } else if (listKey === 'slaPolicies') {
      const mins = Math.max(5, Number(entryMinutes) || 60);
      base.responseMinutes = mins;
      base.detail = `Target response within ${mins} min`;
    } else if (listKey === 'forms') {
      base.targetEntity = entryTargetEntity;
      base.detail = `Captures into ${entryTargetEntity === 'deals' ? 'Deals' : 'Leads'}`;
    } else if (listKey === 'leadSources') {
      base.syncedCount = existing?.syncedCount ?? 0;
    }

    onUpdateSettings((prev) => ({
      ...prev,
      [listKey]: editingEntryId
        ? prev[listKey].map((item) => (item.id === editingEntryId ? base : item))
        : [base, ...prev[listKey]],
    }));
    setEntryName('');
    setEntryDetail('');
    setEntrySubject('');
    setEntryBody('');
    setEditingEntryId(null);
    setCreatingListKey(null);
    flashBanner(editingEntryId ? `Updated "${base.name}".` : `Saved "${base.name}".`);
  };

  const startEditEntry = (listKey: CollectionKey, item: SimpleSettingEntry) => {
    setCreatingListKey(listKey);
    setEditingEntryId(item.id);
    setEntryName(item.name);
    setEntryDetail(item.detail);
    setEntrySubject(item.subject ?? '');
    setEntryBody(item.body ?? '');
    if (item.trigger) setEntryTrigger(item.trigger);
    if (item.action) setEntryAction(item.action);
    if (item.assignTo) setEntryAssignTo(item.assignTo);
    if (item.targetEntity) setEntryTargetEntity(item.targetEntity);
    if (item.responseMinutes) setEntryMinutes(String(item.responseMinutes));
  };

  const toggleSimpleEntry = (listKey: CollectionKey, id: string) => {
    onUpdateSettings((prev) => ({
      ...prev,
      [listKey]: prev[listKey].map((item) =>
        item.id === id ? { ...item, enabled: !item.enabled } : item
      ),
    }));
  };

  const deleteSimpleEntry = (listKey: CollectionKey, id: string) => {
    onUpdateSettings((prev) => ({
      ...prev,
      [listKey]: prev[listKey].filter((item) => item.id !== id),
    }));
  };

  const teamAssignees = [
    'Round Robin',
    ...Array.from(new Set([profile.name, ...settings.users.map((u) => u.name)].filter(Boolean))),
  ];

  const renderEmptyCollectionTab = (opts: {
    listKey: CollectionKey;
    title: string;
    badge?: string;
    showHelpIcon?: boolean;
    subtitle: string;
    ctaLabel: string;
    emptyIcon: string;
    emptyTitle: string;
    emptySubtitle: string;
    namePlaceholder: string;
    detailPlaceholder: string;
  }) => {
    const items = settings[opts.listKey];
    const isCreating = creatingListKey === opts.listKey;

    return (
      <div className="flex h-full flex-col">
        <div className="flex items-start justify-between p-[32px] pb-[16px]">
          <div className="flex flex-col gap-[4px]">
            <div className="flex items-center gap-[8px]">
              <h2 className="text-[18px] font-semibold leading-[18px] tracking-[0.18px] text-[#171717]">
                {opts.title}
              </h2>
              {opts.badge && (
                <span className="rounded-[4px] bg-[#fff4d6] px-[6px] py-[2px] text-[11px] font-medium text-[#9a6700]">
                  {opts.badge}
                </span>
              )}
              {opts.showHelpIcon && (
                <img alt="" src={figmaAssets.settings.helpInfo} className="size-[16px]" />
              )}
            </div>
            <p className="text-[14px] leading-[21px] tracking-[0.28px] text-[#525252]">
              {opts.subtitle}
            </p>
          </div>
          <div className="flex items-center gap-2 pr-8">
            <button
              type="button"
              onClick={() => {
                setCreatingListKey(isCreating && !editingEntryId ? null : opts.listKey);
                setEditingEntryId(null);
                setEntryName('');
                setEntryDetail('');
                setEntrySubject('');
                setEntryBody('');
              }}
              className="btn-accent flex h-[28px] items-center gap-[6px] rounded-[8px] px-[10px] text-[13px] font-medium text-white"
            >
              <Plus className="size-[14px]" />
              <span>{opts.ctaLabel}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-1 flex-col overflow-y-auto px-[32px] pb-[32px]">
          {isCreating && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveSimpleEntry(opts.listKey);
              }}
              className="mb-4 flex flex-col gap-3 rounded-[10px] border border-[#e2e2e2] bg-[#fafafa] p-4"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={entryName}
                  onChange={(e) => setEntryName(e.target.value)}
                  placeholder={opts.namePlaceholder}
                  className="h-[32px] rounded-[8px] border border-[#e2e2e2] bg-white px-2.5 text-[13px] text-[#171717] focus:border-[#171717] focus:outline-none"
                />

                {opts.listKey === 'workflows' ? (
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={entryTrigger}
                      onChange={(e) =>
                        setEntryTrigger(e.target.value as NonNullable<SimpleSettingEntry['trigger']>)
                      }
                      className="h-[32px] rounded-[8px] border border-[#e2e2e2] bg-white px-2 text-[12px] text-[#171717]"
                    >
                      <option value="lead-created">Trigger: Lead Created</option>
                      <option value="deal-created">Trigger: Deal Created</option>
                      <option value="deal-won">Trigger: Deal Won</option>
                      <option value="task-created">Trigger: Task Created</option>
                    </select>
                    <select
                      value={entryAction}
                      onChange={(e) =>
                        setEntryAction(e.target.value as NonNullable<SimpleSettingEntry['action']>)
                      }
                      className="h-[32px] rounded-[8px] border border-[#e2e2e2] bg-white px-2 text-[12px] text-[#171717]"
                    >
                      <option value="create-task">Action: Create Task</option>
                      <option value="notify">Action: Send Notification</option>
                      <option value="qualify-lead">Action: Qualify Lead</option>
                      <option value="log-note">Action: Log Note</option>
                    </select>
                  </div>
                ) : opts.listKey === 'assignmentRules' ? (
                  <select
                    value={entryAssignTo}
                    onChange={(e) => setEntryAssignTo(e.target.value)}
                    className="h-[32px] rounded-[8px] border border-[#e2e2e2] bg-white px-2.5 text-[13px] text-[#171717]"
                  >
                    {teamAssignees.map((u) => (
                      <option key={u} value={u}>
                        Assign to: {u}
                      </option>
                    ))}
                  </select>
                ) : opts.listKey === 'slaPolicies' ? (
                  <input
                    type="number"
                    min={5}
                    value={entryMinutes}
                    onChange={(e) => setEntryMinutes(e.target.value)}
                    placeholder="Response time (minutes)"
                    className="h-[32px] rounded-[8px] border border-[#e2e2e2] bg-white px-2.5 text-[13px] text-[#171717]"
                  />
                ) : opts.listKey === 'forms' ? (
                  <select
                    value={entryTargetEntity}
                    onChange={(e) => setEntryTargetEntity(e.target.value as 'leads' | 'deals')}
                    className="h-[32px] rounded-[8px] border border-[#e2e2e2] bg-white px-2.5 text-[13px] text-[#171717]"
                  >
                    <option value="leads">Capture as: Lead</option>
                    <option value="deals">Capture as: Deal</option>
                  </select>
                ) : opts.listKey === 'emailTemplates' ? (
                  <input
                    type="text"
                    value={entrySubject}
                    onChange={(e) => setEntrySubject(e.target.value)}
                    placeholder="Email subject (e.g. Quick intro, {{name}})"
                    className="h-[32px] rounded-[8px] border border-[#e2e2e2] bg-white px-2.5 text-[13px] text-[#171717]"
                  />
                ) : (
                  <input
                    type="text"
                    value={entryDetail}
                    onChange={(e) => setEntryDetail(e.target.value)}
                    placeholder={opts.detailPlaceholder}
                    className="h-[32px] rounded-[8px] border border-[#e2e2e2] bg-white px-2.5 text-[13px] text-[#171717] focus:border-[#171717] focus:outline-none"
                  />
                )}
              </div>

              {opts.listKey === 'emailTemplates' && (
                <textarea
                  rows={3}
                  value={entryBody}
                  onChange={(e) => setEntryBody(e.target.value)}
                  placeholder="Template body (supports {{name}} and {{organization}})"
                  className="rounded-[8px] border border-[#e2e2e2] bg-white p-2.5 text-[13px] text-[#171717]"
                />
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCreatingListKey(null)}
                  className="h-[28px] rounded-[8px] bg-[#f3f3f3] px-3 text-[12px] font-medium text-[#171717]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-accent h-[28px] rounded-[8px] px-3 text-[12px] font-medium text-white"
                >
                  Save
                </button>
              </div>
            </form>
          )}

          {runningForm && opts.listKey === 'forms' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSubmitWebForm(runningForm, {
                  name: formSubName.trim() || 'Web Form Prospect',
                  email: formSubEmail.trim(),
                  organization: formSubOrg.trim(),
                });
                setFormSubName('');
                setFormSubEmail('');
                setFormSubOrg('');
                setRunningForm(null);
                flashBanner(`Captured submission from "${runningForm.name}".`);
              }}
              className="mb-4 flex flex-col gap-3 rounded-[10px] border border-[#171717] bg-white p-4 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="text-[14px] font-semibold text-[#171717]">
                  Live Form Preview: {runningForm.name}
                </p>
                <button
                  type="button"
                  onClick={() => setRunningForm(null)}
                  className="text-[12px] text-[#7c7c7c] hover:text-[#171717]"
                >
                  Close
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <input
                  type="text"
                  required
                  value={formSubName}
                  onChange={(e) => setFormSubName(e.target.value)}
                  placeholder="Contact / Lead name"
                  className="h-[30px] rounded-[6px] border border-[#e2e2e2] px-2.5 text-[12px] text-[#171717]"
                />
                <input
                  type="email"
                  required
                  value={formSubEmail}
                  onChange={(e) => setFormSubEmail(e.target.value)}
                  placeholder="Email address"
                  className="h-[30px] rounded-[6px] border border-[#e2e2e2] px-2.5 text-[12px] text-[#171717]"
                />
                <input
                  type="text"
                  value={formSubOrg}
                  onChange={(e) => setFormSubOrg(e.target.value)}
                  placeholder="Company name"
                  className="h-[30px] rounded-[6px] border border-[#e2e2e2] px-2.5 text-[12px] text-[#171717]"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="btn-accent h-[28px] rounded-[8px] px-3 text-[12px] font-medium text-white"
                >
                  Submit into CRM ({runningForm.targetEntity === 'deals' ? 'Deal' : 'Lead'})
                </button>
              </div>
            </form>
          )}

          {items.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center pb-12 text-center">
              <img alt="" src={opts.emptyIcon} className="mb-[12px] size-[28px]" />
              <p className="text-[15px] font-medium text-[#171717]">{opts.emptyTitle}</p>
              <p className="mt-[4px] max-w-[280px] text-[13px] leading-[19px] text-[#525252]">
                {opts.emptySubtitle}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#ededed] rounded-[10px] border border-[#ededed]">
              {items.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-[14px] font-medium text-[#171717]">{item.name}</p>
                      {item.isDefault && (
                        <span className="rounded-[4px] bg-[#ededed] px-1.5 py-0.5 text-[11px] font-medium text-[#171717]">
                          Default
                        </span>
                      )}
                      {item.lastRun && (
                        <span className="text-[11px] text-[#7c7c7c]">Last run: {item.lastRun}</span>
                      )}
                    </div>
                    <p className="truncate text-[12px] text-[#7c7c7c]">
                      {item.detail}
                      {typeof item.syncedCount === 'number' && ` · ${item.syncedCount} synced`}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2.5">
                    {opts.listKey === 'emailAccounts' && !item.isDefault && (
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateSettings((prev) => ({
                            ...prev,
                            emailAccounts: prev.emailAccounts.map((a) => ({
                              ...a,
                              isDefault: a.id === item.id,
                            })),
                          }));
                          flashBanner(`Set ${item.name} as default sender.`);
                        }}
                        title="Set as default"
                        className="flex h-[26px] items-center gap-1 rounded-[6px] border border-[#e2e2e2] px-2 text-[11px] text-[#171717] hover:bg-[#f3f3f3]"
                      >
                        <Star className="size-3" />
                        <span>Set Default</span>
                      </button>
                    )}

                    {opts.listKey === 'workflows' && (
                      <button
                        type="button"
                        onClick={() => {
                          onRunWorkflowTest(item);
                          flashBanner(`Executed workflow "${item.name}".`);
                        }}
                        className="flex h-[26px] items-center gap-1 rounded-[6px] border border-[#e2e2e2] px-2 text-[11px] text-[#171717] hover:bg-[#f3f3f3]"
                      >
                        <Play className="size-3" />
                        <span>Test Run</span>
                      </button>
                    )}

                    {opts.listKey === 'forms' && (
                      <button
                        type="button"
                        onClick={() => setRunningForm(item)}
                        className="flex h-[26px] items-center gap-1 rounded-[6px] border border-[#e2e2e2] px-2 text-[11px] text-[#171717] hover:bg-[#f3f3f3]"
                      >
                        <Play className="size-3" />
                        <span>Open Form</span>
                      </button>
                    )}

                    {opts.listKey === 'leadSources' && (
                      <button
                        type="button"
                        onClick={() => {
                          onSyncLeadSource(item);
                          flashBanner(`Synced lead from "${item.name}".`);
                        }}
                        className="flex h-[26px] items-center gap-1 rounded-[6px] border border-[#e2e2e2] px-2 text-[11px] text-[#171717] hover:bg-[#f3f3f3]"
                      >
                        <RefreshCw className="size-3" />
                        <span>Sync Now</span>
                      </button>
                    )}

                    <ToggleSwitch
                      checked={item.enabled}
                      onChange={() => toggleSimpleEntry(opts.listKey, item.id)}
                    />
                    <button
                      type="button"
                      title="Edit"
                      onClick={() => startEditEntry(opts.listKey, item)}
                      className="rounded-[6px] p-1 text-[#7c7c7c] hover:bg-[#f3f3f3] hover:text-[#171717]"
                    >
                      <Pencil className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Delete"
                      onClick={() => deleteSimpleEntry(opts.listKey, item.id)}
                      className="rounded-[6px] p-1 text-[#7c7c7c] hover:bg-[#f3f3f3] hover:text-[#171717]"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(0,0,0,0.27)] p-2 sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="shadow-command-dialog relative flex h-[min(92vh,760px)] w-full max-w-[1024px] flex-col overflow-hidden rounded-[16px] bg-white md:flex-row">
        {/* Left Settings Sidebar */}
        <aside className="flex w-full shrink-0 flex-row gap-2 overflow-x-auto border-b border-[#ededed] bg-[#f8f8f8] p-[8px] select-none md:h-full md:w-[232px] md:flex-col md:gap-0 md:overflow-y-auto md:border-b-0 md:border-r md:p-[4px]">
          {NAV_GROUPS.filter(
            (group) => currentUser?.role !== 'Worker' || group.title !== 'User Management'
          ).map((group, gIdx) => (
            <div
              key={group.title}
              className={`${gIdx > 0 ? 'md:mt-[7px]' : ''} flex shrink-0 items-center gap-1 md:block`}
            >
              <div className="hidden px-[8px] py-[7px] md:block">
                <span className="text-[12px] font-medium leading-[16.2px] tracking-[0.24px] text-[#7c7c7c]">
                  {group.title}
                </span>
              </div>
              <div className="flex flex-row gap-[4px] px-[2px] md:flex-col md:gap-[3px] md:px-[4px]">
                {group.items.map((item) => {
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id);
                        setCreatingListKey(null);
                        setRunningForm(null);
                      }}
                      className={`flex h-[28px] shrink-0 items-center gap-[8px] whitespace-nowrap rounded-[8px] pl-[8px] pr-[10px] text-left transition-colors md:w-full md:pr-[8px] ${
                        active
                          ? 'bg-white text-[#171717] shadow-nav-active'
                          : 'text-[#525252] hover:bg-[#efefef]'
                      }`}
                    >
                      {item.isProfile ? (
                        <span className="flex size-[16px] shrink-0 items-center justify-center rounded-full bg-[#f3f3f3] text-[11px] font-medium uppercase text-[#7c7c7c]">
                          {profile.initial}
                        </span>
                      ) : (
                        <img alt="" src={item.icon} className="size-[16px] shrink-0" />
                      )}
                      <span className="truncate text-[13px] leading-[14.95px] tracking-[0.26px]">
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </aside>

        {/* Right Panel */}
        <div className="relative flex min-w-0 flex-1 flex-col bg-white">
          <button
            type="button"
            onClick={onClose}
            title="Close Settings"
            className="absolute right-[16px] top-[16px] z-10 flex size-[28px] items-center justify-center rounded-[8px] text-[#7c7c7c] transition-colors hover:bg-[#f3f3f3] hover:text-[#171717]"
          >
            <X className="size-[16px]" />
          </button>

          {statusBanner && (
            <div className="mx-[32px] mt-[12px] flex items-center gap-2 rounded-[8px] bg-[#f3f3f3] px-3 py-1.5 text-[12px] font-medium text-[#171717]">
              <CheckCircle2 className="size-3.5 text-[#43ac79]" />
              <span>{statusBanner}</span>
            </div>
          )}

          {/* Preferences */}
          {activeTab === 'preferences' && (
            <div className="flex-1 overflow-y-auto p-[32px]">
              <h2 className="text-[18px] font-semibold leading-[18px] tracking-[0.18px] text-[#171717]">
                Preferences
              </h2>
              <p className="mt-[4px] text-[14px] leading-[21px] tracking-[0.28px] text-[#525252]">
                Choose how you want to use the application by setting your preferences.
              </p>

              <div className="mt-[28px]">
                <h3 className="text-[14px] font-semibold leading-[18.9px] tracking-[0.21px] text-[#0f0f0f]">
                  Appearance
                </h3>
                <div className="mt-[18px]">
                  <p className="text-[14px] font-medium leading-[18.9px] tracking-[0.21px] text-[#171717]">
                    Theme
                  </p>
                  <p className="mt-[4px] text-[13px] leading-[19.5px] tracking-[0.195px] text-[#525252]">
                    Switch between light, dark, or system theme
                  </p>

                  <div className="mt-[16px] grid grid-cols-1 gap-[12px] sm:grid-cols-3">
                    {(['light', 'dark', 'system'] as ThemeMode[]).map((mode) => {
                      const selected = settings.theme === mode;
                      return (
                        <button
                          key={mode}
                          type="button"
                          onClick={() =>
                            onUpdateSettings((prev) => ({ ...prev, theme: mode }))
                          }
                          className={`flex flex-col overflow-hidden rounded-[12px] border text-left transition-all ${
                            selected ? 'border-[#383838]' : 'border-[#ededed] hover:border-[#d4d4d4]'
                          }`}
                        >
                          {mode === 'system' ? (
                            <div className="flex h-[69px] w-full">
                              <div className="flex flex-1 bg-[#f3f3f3] pl-[16px] pt-[14px]">
                                <div className="flex w-full flex-col rounded-tl-[4px] bg-white">
                                  <div className="flex gap-[3px] border-b border-[#f3f3f3] px-[4px] py-[3px]">
                                    <span className="size-[6px] rounded-full bg-[#ff5f57]" />
                                    <span className="size-[6px] rounded-full bg-[#febc2d]" />
                                    <span className="size-[6px] rounded-full bg-[#28c840]" />
                                  </div>
                                  <div className="flex items-center gap-[4px] pl-[10px] pt-[10px]">
                                    <img alt="" src={figmaAssets.settings.miniCrm} className="size-[20px]" />
                                    <span className="text-[12px] font-semibold text-[#7c7c7c]">
                                      {settings.brandName}
                                    </span>
                                  </div>
                                </div>
                              </div>
                              <div className="flex flex-1 bg-[#ededed] pl-[16px] pt-[14px]">
                                <div className="flex w-full flex-col rounded-tl-[4px] bg-[#171717]">
                                  <div className="flex gap-[3px] border-b border-[#383838] px-[4px] py-[3px]">
                                    <span className="size-[6px] rounded-full bg-[#ff5f57]" />
                                    <span className="size-[6px] rounded-full bg-[#febc2d]" />
                                    <span className="size-[6px] rounded-full bg-[#28c840]" />
                                  </div>
                                  <div className="flex items-center gap-[4px] pl-[10px] pt-[10px]">
                                    <img alt="" src={figmaAssets.settings.miniCrm} className="size-[20px]" />
                                    <span className="text-[12px] font-semibold text-[#7c7c7c]">
                                      {settings.brandName}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="flex h-[69px] w-full bg-[#f3f3f3] pl-[20px] pt-[14px]">
                              <div
                                className={`flex w-full flex-col rounded-tl-[4px] ${
                                  mode === 'dark' ? 'bg-[#171717]' : 'bg-white'
                                }`}
                              >
                                <div
                                  className={`flex gap-[3px] border-b px-[4px] py-[3px] ${
                                    mode === 'dark' ? 'border-[#383838]' : 'border-[#f3f3f3]'
                                  }`}
                                >
                                  <span className="size-[6px] rounded-full bg-[#ff5f57]" />
                                  <span className="size-[6px] rounded-full bg-[#febc2d]" />
                                  <span className="size-[6px] rounded-full bg-[#28c840]" />
                                </div>
                                <div className="flex items-center justify-between px-[10px] pt-[10px]">
                                  <div className="flex items-center gap-[4px]">
                                    <img alt="" src={figmaAssets.settings.miniCrm} className="size-[20px]" />
                                    <span className="text-[12px] font-semibold text-[#7c7c7c]">
                                      {settings.brandName}
                                    </span>
                                  </div>
                                  <div className="flex flex-col gap-[5px] pr-2">
                                    <span className={`h-[6px] w-[72px] ${mode === 'dark' ? 'bg-[#383838]' : 'bg-[#f3f3f3]'}`} />
                                    <span className={`h-[6px] w-[72px] ${mode === 'dark' ? 'bg-[#383838]' : 'bg-[#f3f3f3]'}`} />
                                    <span className={`h-[6px] w-[72px] ${mode === 'dark' ? 'bg-[#383838]' : 'bg-[#f3f3f3]'}`} />
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}

                          <div className="flex items-center justify-between border-t border-[#ededed] px-[12px] py-[8px]">
                            <span className="text-[14px] capitalize text-[#383838]">{mode}</span>
                            <span
                              className={`size-[14px] rounded-full ${
                                selected
                                  ? 'border-[4px] border-[#383838]'
                                  : 'border border-[#999999]'
                              }`}
                            />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="mt-[28px]">
                <h3 className="text-[14px] font-semibold leading-[18.9px] tracking-[0.21px] text-[#0f0f0f]">
                  Language &amp; Time
                </h3>
                <div className="mt-[16px] flex flex-col gap-[20px]">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-[14px] font-medium text-[#171717]">Language</p>
                      <p className="text-[13px] text-[#525252]">
                        Change language and text direction of the application.
                      </p>
                    </div>
                    <select
                      value={settings.language}
                      onChange={(e) => {
                        onUpdateSettings((prev) => ({ ...prev, language: e.target.value }));
                        flashBanner(`Language switched to ${e.target.value}.`);
                      }}
                      className="h-[28px] w-[160px] rounded-[8px] border border-[#f3f3f3] bg-[#f3f3f3] px-2.5 text-[13px] text-[#171717] focus:outline-none"
                    >
                      {['English', 'French', 'Spanish', 'German', 'Arabic'].map((lang) => (
                        <option key={lang} value={lang}>
                          {lang}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-[14px] font-medium text-[#171717]">Timezone</p>
                      <p className="text-[13px] text-[#525252]">
                        Change timezone used for timestamps and logs.
                      </p>
                    </div>
                    <select
                      value={settings.timezone}
                      onChange={(e) => {
                        onUpdateSettings((prev) => ({ ...prev, timezone: e.target.value }));
                        flashBanner(`Timezone updated to ${e.target.value}.`);
                      }}
                      className="h-[28px] w-[160px] rounded-[8px] border border-[#f3f3f3] bg-[#f3f3f3] px-2.5 text-[13px] text-[#171717] focus:outline-none"
                    >
                      {[
                        'Africa/Algiers',
                        'UTC',
                        'America/New_York',
                        'Europe/London',
                        'Europe/Paris',
                        'Asia/Dubai',
                        'Asia/Kolkata',
                      ].map((tz) => (
                        <option key={tz} value={tz}>
                          {tz}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Profile */}
          {activeTab === 'profile' && (
            <div className="flex-1 overflow-y-auto p-[32px]">
              <h2 className="text-[18px] font-semibold text-[#171717]">Profile</h2>
              <p className="mt-[4px] text-[14px] text-[#525252]">
                Manage your personal account details and workspace data backups.
              </p>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const cleanName = nameDraft.trim() || profile.name;
                  const cleanShort =
                    shortNameDraft.trim() || cleanName.split(' ')[0] || 'there';
                  const cleanEmail = emailDraft.trim() || profile.email;
                  const cleanPhone = phoneDraft.trim();
                  onUpdateProfile({
                    name: cleanName,
                    shortName: cleanShort,
                    initial: cleanName.charAt(0).toLowerCase() || 'a',
                    email: cleanEmail,
                    phone: cleanPhone,
                  });
                  onUpdateSettings((prev) => ({
                    ...prev,
                    users: prev.users.map((u) =>
                      u.id === (currentUser?.id ?? 'user-owner')
                        ? { ...u, name: cleanName, email: cleanEmail, phone: cleanPhone }
                        : u
                    ),
                  }));
                  flashBanner('Profile updated.');
                }}
                className="mt-6 flex max-w-[520px] flex-col gap-4"
              >
                <SettingInput label="Full Name" value={nameDraft} onChange={setNameDraft} />
                <SettingInput
                  label="Greeting Name"
                  value={shortNameDraft}
                  onChange={setShortNameDraft}
                />
                <SettingInput
                  label="Email"
                  type="email"
                  value={emailDraft}
                  onChange={setEmailDraft}
                />
                <SettingInput
                  label="Phone Number"
                  value={phoneDraft}
                  onChange={setPhoneDraft}
                  placeholder="+213 555 0100"
                />
                <div>
                  <button
                    type="submit"
                    className="btn-accent h-[30px] rounded-[8px] px-3.5 text-[13px] font-medium text-white"
                  >
                    Save Profile
                  </button>
                </div>
              </form>

              <div className="mt-8 max-w-[520px] border-t border-[#ededed] pt-6">
                <h3 className="text-[14px] font-semibold text-[#0f0f0f]">
                  Workspace Backup &amp; Reset
                </h3>
                <p className="mt-1 text-[13px] text-[#525252]">
                  Export your CRM data as JSON, restore from a backup, or reset to an empty workspace.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="flex h-[30px] items-center gap-1.5 rounded-[8px] border border-[#e2e2e2] bg-white px-3 text-[13px] font-medium text-[#171717] hover:bg-[#fafafa]"
                  >
                    <Download className="size-3.5" />
                    <span>Export JSON</span>
                  </button>
                  {currentUser?.role !== 'Worker' && (
                    <>
                      <label className="flex h-[30px] cursor-pointer items-center gap-1.5 rounded-[8px] bg-[#f3f3f3] px-3 text-[13px] font-medium text-[#171717] hover:bg-[#e8e8e8]">
                        <Upload className="size-3.5" />
                        <span>Restore JSON</span>
                        <input
                          type="file"
                          accept=".json"
                          onChange={(e) => void handleRestoreJson(e.target.files?.[0])}
                          className="sr-only"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          onClearWorkspace();
                          flashBanner('Workspace cleared to empty state.');
                        }}
                        className="btn-accent h-[30px] rounded-[8px] px-3 text-[13px] font-medium text-white"
                      >
                        Clear All Data
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Enrichment Settings */}
          {activeTab === 'enrichment' && (
            <div className="flex-1 overflow-y-auto p-[32px]">
              <div className="flex items-start justify-between pr-8">
                <div>
                  <h2 className="text-[18px] font-semibold text-[#171717]">
                    Enrichment Settings
                  </h2>
                  <p className="mt-[4px] text-[14px] text-[#525252]">
                    Set up enrichment availability and match website data to CRM fields.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => flashBanner('Enrichment settings saved and active.')}
                  className="h-[28px] rounded-[8px] bg-[#f3f3f3] px-3 text-[13px] font-medium text-[#171717] hover:bg-[#e8e8e8]"
                >
                  Update
                </button>
              </div>

              <div className="mt-5 flex gap-5 border-b border-[#ededed] text-[13px]">
                <button
                  type="button"
                  onClick={() => setEnrichmentTab('general')}
                  className={`border-b-2 pb-2 font-medium ${
                    enrichmentTab === 'general'
                      ? 'border-[#171717] text-[#171717]'
                      : 'border-transparent text-[#7c7c7c]'
                  }`}
                >
                  General
                </button>
                <button
                  type="button"
                  onClick={() => setEnrichmentTab('rules')}
                  className={`border-b-2 pb-2 font-medium ${
                    enrichmentTab === 'rules'
                      ? 'border-[#171717] text-[#171717]'
                      : 'border-transparent text-[#7c7c7c]'
                  }`}
                >
                  Rules
                </button>
              </div>

              {enrichmentTab === 'general' ? (
                <div className="mt-6 flex flex-col gap-6">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-[14px] font-medium text-[#171717]">Enable enrichment</p>
                      <p className="text-[13px] text-[#525252]">
                        Fill in company details on Leads, Deals and Organizations from their website or email domain.
                      </p>
                    </div>
                    <ToggleSwitch
                      checked={settings.enrichment.enabled}
                      onChange={(checked) =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          enrichment: { ...prev.enrichment, enabled: checked },
                        }))
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-[14px] font-medium text-[#171717]">Maximum pages</p>
                      <p className="text-[13px] text-[#525252]">
                        Maximum number of pages that can be crawled during a single enrichment run.
                      </p>
                    </div>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={settings.enrichment.maxPages}
                      onChange={(e) =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          enrichment: {
                            ...prev.enrichment,
                            maxPages: Number(e.target.value) || 10,
                          },
                        }))
                      }
                      className="h-[28px] w-[84px] rounded-[8px] border border-[#e2e2e2] bg-[#f3f3f3] px-2.5 text-[13px] text-[#171717] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-[14px] font-medium text-[#171717]">
                        Auto-enrich new records
                      </p>
                      <p className="text-[13px] text-[#525252]">
                        Automatically enrich new Leads, Deals and Organizations when created. When off, use the Enrich button on the record.
                      </p>
                    </div>
                    <ToggleSwitch
                      checked={settings.enrichment.autoEnrich}
                      onChange={(checked) =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          enrichment: { ...prev.enrichment, autoEnrich: checked },
                        }))
                      }
                    />
                  </div>
                </div>
              ) : (
                <div className="mt-6 flex flex-col gap-3 rounded-[10px] border border-[#ededed] p-4">
                  <p className="text-[13px] font-medium text-[#171717]">
                    Active Field Mapping Rules
                  </p>
                  {(
                    [
                      ['companyName', 'Map domain name to Company / Organization'],
                      ['industry', 'Infer Industry from website / domain keywords'],
                      ['employees', 'Populate Employee Size estimate'],
                      ['territory', 'Infer Territory from TLD / region'],
                      ['website', 'Normalize & populate Organization Website URL'],
                    ] as Array<[keyof EnrichmentRules, string]>
                  ).map(([key, label]) => (
                    <div key={key} className="flex items-center justify-between py-1">
                      <span className="text-[13px] text-[#525252]">{label}</span>
                      <ToggleSwitch
                        checked={settings.enrichment.rules[key]}
                        onChange={(checked) =>
                          onUpdateSettings((prev) => ({
                            ...prev,
                            enrichment: {
                              ...prev.enrichment,
                              rules: { ...prev.enrichment.rules, [key]: checked },
                            },
                          }))
                        }
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* App Menu */}
          {activeTab === 'app-menu' && (
            <div className="flex flex-1 flex-col overflow-hidden p-[32px]">
              <h2 className="text-[18px] font-semibold text-[#171717]">App menu</h2>
              <p className="mt-[4px] text-[14px] text-[#525252]">
                Choose what shows in the menu under the CRM logo. Drag rows to reorder.
              </p>

              <div className="mt-[24px] flex min-h-0 flex-1 flex-col gap-[32px] lg:flex-row">
                <div className="flex flex-1 flex-col gap-[12px]">
                  <div className="overflow-y-auto rounded-[12px] border border-[#e2e2e2] p-[4px]">
                    {settings.appMenu.map((item, idx) => {
                      const icon = getMenuIcon(item.iconKey, false);
                      return (
                        <div key={item.id}>
                          <div
                            draggable
                            onDragStart={() => setDragIdx(idx)}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={() => {
                              if (dragIdx === null || dragIdx === idx) return;
                              onUpdateSettings((prev) => {
                                const next = [...prev.appMenu];
                                const [moved] = next.splice(dragIdx, 1);
                                next.splice(idx, 0, moved);
                                return { ...prev, appMenu: next };
                              });
                              setDragIdx(null);
                            }}
                            className={`flex h-[40px] items-center gap-[4px] rounded-[8px] pl-[4px] pr-[8px] hover:bg-[#fafafa] ${
                              item.hidden ? 'opacity-50' : ''
                            }`}
                          >
                            <span className="flex size-[24px] cursor-grab items-center justify-center text-[#999999]">
                              <GripVertical className="size-4" />
                            </span>
                            <span className="flex w-[28px] items-center">
                              {item.kind === 'divider' ? (
                                <span className="h-[14px] w-[14px] rounded-[3px] bg-[#999999]" />
                              ) : icon ? (
                                <img alt="" src={icon} className="size-[16px]" />
                              ) : (
                                <Link2 className="size-[15px] text-[#525252]" />
                              )}
                            </span>
                            <span className="flex-1 truncate text-[14px] text-[#0f0f0f]">
                              {item.label}
                              {item.url && (
                                <span className="ml-1.5 text-[11px] text-[#7c7c7c]">
                                  ({item.url})
                                </span>
                              )}
                            </span>
                            {item.kind !== 'divider' && (
                              <span className="w-[62px] text-[12px] text-[#525252]">
                                {item.builtIn ? 'Built-in' : 'Custom'}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateSettings((prev) => ({
                                  ...prev,
                                  appMenu: prev.appMenu.map((m) =>
                                    m.id === item.id ? { ...m, hidden: !m.hidden } : m
                                  ),
                                }))
                              }
                              title={item.hidden ? 'Show item' : 'Hide item'}
                              className="flex size-[28px] items-center justify-center rounded-[8px] text-[#171717] hover:bg-[#f3f3f3]"
                            >
                              {item.hidden ? (
                                <EyeOff className="size-4" />
                              ) : (
                                <Eye className="size-4" />
                              )}
                            </button>
                            {item.kind === 'submenu' && (
                              <button
                                type="button"
                                title="Add link inside submenu"
                                onClick={() => {
                                  setAddingChildParentId(item.id);
                                  setAddingMenuKind('link');
                                  setNewMenuLabel('');
                                  setNewMenuUrl('');
                                }}
                                className="flex h-[24px] items-center gap-1 rounded-[6px] bg-[#f3f3f3] px-2 text-[11px] font-medium text-[#171717] hover:bg-[#e5e5e5]"
                              >
                                <Plus className="size-3" />
                                <span>Child</span>
                              </button>
                            )}
                            {!item.builtIn && (
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateSettings((prev) => ({
                                    ...prev,
                                    appMenu: prev.appMenu.filter((m) => m.id !== item.id),
                                  }))
                                }
                                title="Remove custom item"
                                className="flex size-[28px] items-center justify-center rounded-[8px] text-[#7c7c7c] hover:bg-[#f3f3f3] hover:text-[#171717]"
                              >
                                <Trash2 className="size-3.5" />
                              </button>
                            )}
                          </div>

                          {item.children?.map((child) => {
                            const childIcon = getMenuIcon(child.iconKey, false);
                            return (
                              <div
                                key={child.id}
                                className={`flex h-[40px] items-center gap-[4px] rounded-[8px] pl-[4px] pr-[8px] ${
                                  child.hidden ? 'opacity-50' : ''
                                }`}
                              >
                                <span className="flex size-[24px] items-center justify-center text-[#999999]">
                                  <GripVertical className="size-4" />
                                </span>
                                <span className="flex h-full w-[28px] items-center pl-[7px]">
                                  <span className="h-full w-[1px] bg-[#e2e2e2]" />
                                </span>
                                <span className="flex w-[28px] items-center">
                                  {childIcon ? (
                                    <img alt="" src={childIcon} className="size-[16px]" />
                                  ) : (
                                    <Link2 className="size-[14px] text-[#525252]" />
                                  )}
                                </span>
                                <span className="flex-1 truncate text-[14px] text-[#0f0f0f]">
                                  {child.label}
                                  {child.url && (
                                    <span className="ml-1.5 text-[11px] text-[#7c7c7c]">
                                      ({child.url})
                                    </span>
                                  )}
                                </span>
                                <span className="w-[62px] text-[12px] text-[#525252]">
                                  {child.builtIn ? 'Built-in' : 'Custom'}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateSettings((prev) => ({
                                      ...prev,
                                      appMenu: prev.appMenu.map((m) =>
                                        m.id === item.id && m.children
                                          ? {
                                              ...m,
                                              children: m.children.map((c) =>
                                                c.id === child.id ? { ...c, hidden: !c.hidden } : c
                                              ),
                                            }
                                          : m
                                      ),
                                    }))
                                  }
                                  className="flex size-[28px] items-center justify-center rounded-[8px] text-[#171717] hover:bg-[#f3f3f3]"
                                >
                                  {child.hidden ? (
                                    <EyeOff className="size-4" />
                                  ) : (
                                    <Eye className="size-4" />
                                  )}
                                </button>
                                {!child.builtIn && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onUpdateSettings((prev) => ({
                                        ...prev,
                                        appMenu: prev.appMenu.map((m) =>
                                          m.id === item.id && m.children
                                            ? {
                                                ...m,
                                                children: m.children.filter(
                                                  (c) => c.id !== child.id
                                                ),
                                              }
                                            : m
                                        ),
                                      }))
                                    }
                                    title="Remove child link"
                                    className="flex size-[28px] items-center justify-center rounded-[8px] text-[#7c7c7c] hover:bg-[#f3f3f3] hover:text-[#171717]"
                                  >
                                    <Trash2 className="size-3.5" />
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>

                  {addingMenuKind && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!newMenuLabel.trim()) return;
                        const newItem: AppMenuItem = {
                          id: `menu-${Date.now()}`,
                          label: newMenuLabel.trim(),
                          kind: addingMenuKind,
                          builtIn: false,
                          hidden: false,
                          url: addingMenuKind === 'link' ? newMenuUrl.trim() || '#leads' : undefined,
                          iconKey: 'link',
                          children: addingMenuKind === 'submenu' ? [] : undefined,
                        };
                        onUpdateSettings((prev) => ({
                          ...prev,
                          appMenu: addingChildParentId
                            ? prev.appMenu.map((m) =>
                                m.id === addingChildParentId
                                  ? { ...m, children: [...(m.children ?? []), newItem] }
                                  : m
                              )
                            : [...prev.appMenu, newItem],
                        }));
                        setNewMenuLabel('');
                        setNewMenuUrl('');
                        setAddingMenuKind(null);
                        setAddingChildParentId(null);
                      }}
                      className="flex flex-wrap items-center gap-2"
                    >
                      <input
                        type="text"
                        required
                        value={newMenuLabel}
                        onChange={(e) => setNewMenuLabel(e.target.value)}
                        placeholder={addingMenuKind === 'link' ? 'Link label...' : 'Submenu label...'}
                        className="h-[28px] flex-1 rounded-[8px] border border-[#e2e2e2] px-2.5 text-[13px] focus:outline-none"
                      />
                      {addingMenuKind === 'link' && (
                        <input
                          type="text"
                          value={newMenuUrl}
                          onChange={(e) => setNewMenuUrl(e.target.value)}
                          placeholder="#leads or https://..."
                          className="h-[28px] w-[160px] rounded-[8px] border border-[#e2e2e2] px-2.5 text-[13px] focus:outline-none"
                        />
                      )}
                      <button
                        type="submit"
                        className="btn-accent h-[28px] rounded-[8px] px-3 text-[12px] text-white"
                      >
                        Add
                      </button>
                    </form>
                  )}

                  <div className="flex items-center gap-[8px]">
                    <button
                      type="button"
                      onClick={() => setAddingMenuKind('link')}
                      className="flex h-[28px] items-center gap-[6px] rounded-[8px] bg-[#f3f3f3] px-[10px] text-[13px] font-medium text-[#171717] hover:bg-[#e8e8e8]"
                    >
                      <Plus className="size-3.5" />
                      <span>Add link</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setAddingMenuKind('submenu')}
                      className="h-[28px] rounded-[8px] px-[10px] text-[13px] font-medium text-[#171717] hover:bg-[#f3f3f3]"
                    >
                      Add submenu
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          appMenu: [
                            ...prev.appMenu,
                            {
                              id: `menu-div-${Date.now()}`,
                              label: 'Divider',
                              kind: 'divider',
                              builtIn: false,
                              hidden: false,
                            },
                          ],
                        }))
                      }
                      className="h-[28px] rounded-[8px] px-[10px] text-[13px] font-medium text-[#171717] hover:bg-[#f3f3f3]"
                    >
                      Add divider
                    </button>
                  </div>
                </div>

                {/* Right Live Preview */}
                <div className="w-[240px] shrink-0">
                  <p className="mb-[10px] text-[12px] font-medium text-[#7c7c7c]">Preview</p>
                  <div className="rounded-[12px] border border-[#ededed] bg-[#f8f8f8] p-[8px]">
                    <div className="flex items-center gap-[8px] rounded-[8px] border border-[#ededed] bg-white px-[10px] py-[8px]">
                      <div className="relative size-[20px] shrink-0 overflow-hidden rounded-[6px]">
                        <img alt="" src={figmaAssets.logoBg} className="absolute inset-0 size-full" />
                        <div className="absolute inset-[30.1%_21.4%_23.08%_21.4%]">
                          <img alt="" src={figmaAssets.logoMark} className="size-full" />
                        </div>
                      </div>
                      <span className="text-[13px] font-medium text-[#171717]">
                        {settings.brandName}
                      </span>
                    </div>

                    <div className="mt-[6px] flex flex-col gap-[2px] rounded-[10px] border border-[#ededed] bg-white p-[6px] shadow-sm">
                      {settings.appMenu
                        .filter((m) => !m.hidden)
                        .map((item) => {
                          if (item.kind === 'divider') {
                            return <div key={item.id} className="my-1 h-[1px] bg-[#ededed]" />;
                          }
                          const pIcon = getMenuIcon(item.iconKey, true);
                          return (
                            <div
                              key={item.id}
                              className="flex items-center justify-between rounded-[6px] px-[8px] py-[6px] text-[13px] text-[#171717]"
                            >
                              <div className="flex items-center gap-[8px]">
                                {pIcon ? (
                                  <img alt="" src={pIcon} className="size-[14px]" />
                                ) : (
                                  <Link2 className="size-[14px] text-[#525252]" />
                                )}
                                <span className="truncate">{item.label}</span>
                              </div>
                              {(item.iconKey === 'apps' || item.kind === 'submenu') && (
                                <ChevronRight className="size-3.5 text-[#7c7c7c]" />
                              )}
                            </div>
                          );
                        })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Telephony */}
          {activeTab === 'telephony' && (
            <div className="flex-1 overflow-y-auto p-[32px]">
              <h2 className="text-[18px] font-semibold text-[#171717]">Telephony Settings</h2>
              <p className="mt-[4px] text-[14px] text-[#525252]">
                Configure telephony settings and default calling provider for your CRM.
              </p>

              <div className="mt-7 flex items-center justify-between gap-4 border-b border-[#ededed] pb-6">
                <div>
                  <p className="text-[14px] font-medium text-[#171717]">Default Medium</p>
                  <p className="text-[13px] text-[#525252]">
                    Default calling medium pre-selected for logged-in user calls
                  </p>
                </div>
                <div className="relative">
                  <select
                    value={settings.telephony.defaultMedium}
                    onChange={(e) => {
                      onUpdateSettings((prev) => ({
                        ...prev,
                        telephony: { ...prev.telephony, defaultMedium: e.target.value },
                      }));
                      flashBanner(`Default medium set to ${e.target.value || 'None'}.`);
                    }}
                    className="h-[28px] w-[150px] appearance-none rounded-[8px] border border-[#e2e2e2] bg-[#f3f3f3] pl-3 pr-7 text-[13px] text-[#171717] focus:outline-none"
                  >
                    <option value="">Select Medium</option>
                    <option value="Twilio">Twilio</option>
                    <option value="Exotel">Exotel</option>
                    <option value="Manual">Manual</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2 top-1.5 size-4 text-[#7c7c7c]" />
                </div>
              </div>

              <div className="mt-6">
                <h3 className="text-[14px] font-semibold text-[#0f0f0f]">Integrations</h3>
                <div className="mt-4 flex flex-col gap-5">
                  {(['Twilio', 'Exotel'] as const).map((provider) => {
                    const configured =
                      provider === 'Twilio'
                        ? settings.telephony.twilioConfigured
                        : settings.telephony.exotelConfigured;
                    const savedKey =
                      provider === 'Twilio'
                        ? settings.telephony.twilioSid
                        : settings.telephony.exotelKey;
                    const expanded = configTelephony === provider;
                    return (
                      <div key={provider} className="flex flex-col gap-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-[14px] font-medium text-[#171717]">{provider}</p>
                            <p className="text-[13px] text-[#525252]">
                              {configured && savedKey
                                ? `Connected (${savedKey.slice(0, 6)}...)`
                                : `Configure your ${provider} telephony integration settings here`}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            {configured && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    onTestCall(provider);
                                    flashBanner(`Logged test ${provider} call.`);
                                  }}
                                  className="flex h-[28px] items-center gap-1 rounded-[8px] border border-[#e2e2e2] px-2.5 text-[12px] text-[#171717] hover:bg-[#f3f3f3]"
                                >
                                  <PhoneCall className="size-3" />
                                  <span>Test Call</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    onUpdateSettings((prev) => ({
                                      ...prev,
                                      telephony: {
                                        ...prev.telephony,
                                        twilioConfigured:
                                          provider === 'Twilio'
                                            ? false
                                            : prev.telephony.twilioConfigured,
                                        twilioSid:
                                          provider === 'Twilio' ? '' : prev.telephony.twilioSid,
                                        exotelConfigured:
                                          provider === 'Exotel'
                                            ? false
                                            : prev.telephony.exotelConfigured,
                                        exotelKey:
                                          provider === 'Exotel' ? '' : prev.telephony.exotelKey,
                                      },
                                    }));
                                    flashBanner(`${provider} disconnected.`);
                                  }}
                                  className="h-[28px] rounded-[8px] px-2.5 text-[12px] text-[#7c7c7c] hover:bg-[#f3f3f3] hover:text-[#171717]"
                                >
                                  Disconnect
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setConfigTelephony(expanded ? null : provider);
                                setTelephonyDraft(savedKey);
                              }}
                              className="h-[28px] rounded-[8px] border border-[#e2e2e2] bg-white px-3 text-[13px] font-medium text-[#171717] hover:bg-[#fafafa]"
                            >
                              {configured ? 'Configured' : 'Configure'}
                            </button>
                          </div>
                        </div>
                        {expanded && (
                          <div className="flex items-center gap-2 rounded-[8px] border border-[#ededed] bg-[#fafafa] p-3">
                            <input
                              type="text"
                              value={telephonyDraft}
                              onChange={(e) => setTelephonyDraft(e.target.value)}
                              placeholder={`${provider} Account SID / API Key`}
                              className="h-[30px] flex-1 rounded-[6px] border border-[#e2e2e2] bg-white px-2.5 text-[13px]"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const trimmed = telephonyDraft.trim() || `${provider.toUpperCase()}-LIVE`;
                                onUpdateSettings((prev) => ({
                                  ...prev,
                                  telephony: {
                                    ...prev.telephony,
                                    defaultMedium: prev.telephony.defaultMedium || provider,
                                    twilioConfigured:
                                      provider === 'Twilio'
                                        ? true
                                        : prev.telephony.twilioConfigured,
                                    twilioSid:
                                      provider === 'Twilio' ? trimmed : prev.telephony.twilioSid,
                                    exotelConfigured:
                                      provider === 'Exotel'
                                        ? true
                                        : prev.telephony.exotelConfigured,
                                    exotelKey:
                                      provider === 'Exotel' ? trimmed : prev.telephony.exotelKey,
                                  },
                                }));
                                setConfigTelephony(null);
                                flashBanner(`${provider} credentials saved.`);
                              }}
                              className="btn-accent h-[30px] rounded-[6px] px-3 text-[12px] font-medium text-white"
                            >
                              Save
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ERPNext */}
          {activeTab === 'erpnext' && (
            <div className="flex-1 overflow-y-auto p-[32px]">
              <div className="flex items-center gap-[8px]">
                <h2 className="text-[18px] font-semibold text-[#171717]">ERPNext Settings</h2>
                <img alt="" src={figmaAssets.settings.helpInfo} className="size-[16px]" />
              </div>
              <p className="mt-[4px] text-[14px] text-[#525252]">
                Manage ERPNext integration and trigger bidirectional record sync.
              </p>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const ok = Boolean(
                    settings.erpnext.siteUrl.trim() &&
                      settings.erpnext.apiKey.trim() &&
                      settings.erpnext.apiSecret.trim()
                  );
                  onUpdateSettings((prev) => ({
                    ...prev,
                    erpnext: { ...prev.erpnext, verified: ok },
                  }));
                  flashBanner(
                    ok
                      ? 'ERPNext connection verified.'
                      : 'Enter Site URL, API Key, and API Secret to verify.'
                  );
                }}
                className="mt-6 flex max-w-[660px] flex-col gap-4"
              >
                <div>
                  <label className="mb-1.5 block text-[13px] font-medium text-[#171717]">
                    Site URL <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={settings.erpnext.siteUrl}
                    onChange={(e) =>
                      onUpdateSettings((prev) => ({
                        ...prev,
                        erpnext: { ...prev.erpnext, siteUrl: e.target.value, verified: false },
                      }))
                    }
                    placeholder="https://erpnext.example.com"
                    className="h-[32px] w-full rounded-[8px] border border-[#f3f3f3] bg-[#f3f3f3] px-3 text-[13px] text-[#171717] placeholder:text-[#999999] focus:border-[#d4d4d4] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-[13px] font-medium text-[#171717]">
                      API Key <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={settings.erpnext.apiKey}
                      onChange={(e) =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          erpnext: { ...prev.erpnext, apiKey: e.target.value, verified: false },
                        }))
                      }
                      placeholder="Enter API Key"
                      className="h-[32px] w-full rounded-[8px] border border-[#f3f3f3] bg-[#f3f3f3] px-3 text-[13px] text-[#171717] placeholder:text-[#999999] focus:border-[#d4d4d4] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[13px] font-medium text-[#171717]">
                      API Secret <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="password"
                      value={settings.erpnext.apiSecret}
                      onChange={(e) =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          erpnext: { ...prev.erpnext, apiSecret: e.target.value, verified: false },
                        }))
                      }
                      placeholder="Enter API Secret"
                      className="h-[32px] w-full rounded-[8px] border border-[#f3f3f3] bg-[#f3f3f3] px-3 text-[13px] text-[#171717] placeholder:text-[#999999] focus:border-[#d4d4d4] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="submit"
                    className="h-[30px] rounded-[8px] bg-[#f3f3f3] px-3 text-[13px] font-medium text-[#171717] hover:bg-[#e8e8e8]"
                  >
                    Verify Connection
                  </button>
                  {settings.erpnext.verified && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          onSyncErpNext();
                          flashBanner('CRM records synced to ERPNext.');
                        }}
                        className="btn-accent flex h-[30px] items-center gap-1.5 rounded-[8px] px-3 text-[13px] font-medium text-white"
                      >
                        <RefreshCw className="size-3.5" />
                        <span>Push Records Now</span>
                      </button>
                      <span className="text-[12px] font-medium text-[#43ac79]">
                        Connected
                        {settings.erpnext.lastSynced
                          ? ` · Synced ${settings.erpnext.lastSynced}`
                          : ''}
                      </span>
                    </>
                  )}
                </div>
              </form>
            </div>
          )}

          {/* Collection Tabs */}
          {activeTab === 'lead-syncing' &&
            renderEmptyCollectionTab({
              listKey: 'leadSources',
              title: 'Lead Sources',
              badge: 'Beta',
              subtitle: 'Add, edit, and manage sources for automatic lead syncing to your CRM.',
              ctaLabel: 'New',
              emptyIcon: figmaAssets.settings.empty.leadSources,
              emptyTitle: 'No Lead Sources Found',
              emptySubtitle: 'Add and manage your lead sources here.',
              namePlaceholder: 'Source name (e.g. Facebook Ads)',
              detailPlaceholder: 'Webhook or campaign ID',
            })}

          {activeTab === 'forms' &&
            renderEmptyCollectionTab({
              listKey: 'forms',
              title: 'Forms',
              showHelpIcon: true,
              subtitle: 'Capture leads and deals from public forms you embed on your website.',
              ctaLabel: 'New',
              emptyIcon: figmaAssets.settings.empty.forms,
              emptyTitle: 'No web forms yet',
              emptySubtitle: 'Create one to start capturing leads.',
              namePlaceholder: 'Form name (e.g. Contact Sales)',
              detailPlaceholder: 'Target entity',
            })}

          {activeTab === 'sla-policies' &&
            renderEmptyCollectionTab({
              listKey: 'slaPolicies',
              title: 'SLA Policies',
              showHelpIcon: true,
              subtitle: 'Manage your service level agreement policies.',
              ctaLabel: 'New',
              emptyIcon: figmaAssets.settings.empty.sla,
              emptyTitle: 'No SLA Policies Found',
              emptySubtitle: 'Add one to get started.',
              namePlaceholder: 'Policy name (e.g. Enterprise 1h Response)',
              detailPlaceholder: 'Target response minutes',
            })}

          {activeTab === 'assignment-rules' &&
            renderEmptyCollectionTab({
              listKey: 'assignmentRules',
              title: 'Assignment Rules',
              showHelpIcon: true,
              subtitle: 'Auto-assign leads/deals to the right sales user based on predefined rules.',
              ctaLabel: 'New',
              emptyIcon: figmaAssets.settings.empty.assignment,
              emptyTitle: 'No Assignment Rules Found',
              emptySubtitle: 'Add one to get started.',
              namePlaceholder: 'Rule name (e.g. Inbound Round Robin)',
              detailPlaceholder: 'Condition',
            })}

          {activeTab === 'workflows' &&
            renderEmptyCollectionTab({
              listKey: 'workflows',
              title: 'Workflow Automations',
              showHelpIcon: true,
              subtitle: 'Create workflow automations for CRM documents.',
              ctaLabel: 'New',
              emptyIcon: figmaAssets.settings.empty.workflows,
              emptyTitle: 'No workflow automations yet',
              emptySubtitle: 'Add one to get started.',
              namePlaceholder: 'Workflow name (e.g. Follow-up on Lead Created)',
              detailPlaceholder: 'Trigger event',
            })}

          {activeTab === 'email-templates' &&
            renderEmptyCollectionTab({
              listKey: 'emailTemplates',
              title: 'Email Templates',
              subtitle: 'Add, edit, and manage email templates for various CRM communications.',
              ctaLabel: 'New',
              emptyIcon: figmaAssets.settings.empty.templates,
              emptyTitle: 'No Email Templates Found',
              emptySubtitle: 'Add one to get started.',
              namePlaceholder: 'Template name (e.g. Intro Follow-up)',
              detailPlaceholder: 'Subject line',
            })}

          {activeTab === 'email-accounts' &&
            renderEmptyCollectionTab({
              listKey: 'emailAccounts',
              title: 'Email Accounts',
              subtitle:
                'Connect email accounts to send and receive emails from CRM. Set one as the default for outgoing emails.',
              ctaLabel: 'Add Account',
              emptyIcon: figmaAssets.settings.empty.emailAccounts,
              emptyTitle: 'No Email Accounts Found',
              emptySubtitle: 'Add one to get started.',
              namePlaceholder: 'Email address (e.g. sales@company.com)',
              detailPlaceholder: 'IMAP / SMTP provider',
            })}

          {/* Remaining System & User Management tabs matching live Frappe CRM */}
          {(activeTab === 'general' ||
            activeTab === 'brand' ||
            activeTab === 'defaults' ||
            activeTab === 'dashboard' ||
            activeTab === 'users' ||
            activeTab === 'invite-user' ||
            activeTab === 'sales-hierarchy') && (
            <div className="flex-1 overflow-y-auto p-[32px]">
              <h2 className="text-[18px] font-semibold capitalize text-[#171717]">
                {activeTab === 'general'
                  ? 'General Settings'
                  : activeTab === 'defaults'
                    ? 'System Defaults'
                    : activeTab === 'brand'
                      ? 'Brand Settings'
                      : activeTab === 'invite-user'
                        ? 'Send Invites To'
                        : activeTab.replace('-', ' ')}
              </h2>
              <p className="mt-[4px] text-[14px] text-[#525252]">
                {activeTab === 'general' && 'Configure general settings for your application.'}
                {activeTab === 'dashboard' && 'Choose how the dashboard forecasts deals and shows currency.'}
                {activeTab === 'defaults' && 'Set the currency, number, date and time formats used across your CRM.'}
                {activeTab === 'brand' && 'Configure your brand name, logo and favicon.'}
                {activeTab === 'users' && 'Add or invite users and choose their role to control what they can see and do.'}
                {activeTab === 'invite-user' && 'Invite users to access CRM. Specify their roles to control access and permissions.'}
                {activeTab === 'sales-hierarchy' && 'Restrict visibility of Leads and Deals based on a reporting tree.'}
              </p>

              <div className="mt-6 flex max-w-[600px] flex-col gap-5">
                {activeTab === 'general' && (
                  <>
                    {(
                      [
                        [
                          'updateTimestampOnComm',
                          'Update timestamp on new communication',
                          'Update the modified timestamp on new email communication & comments for leads & deals',
                        ],
                        [
                          'markRepliedOnResponse',
                          'Mark lead/deal as replied on response',
                          'Automatically sets communication status to "Replied" when a response is received.',
                        ],
                        [
                          'reopenOnNewComm',
                          'Reopen lead/deal on new communication',
                          'Automatically sets communication status to "Open" when a new communication is created.',
                        ],
                        [
                          'morningDigestEmail',
                          'Morning digest email',
                          'Email each sales user their follow-ups, replies, new assignments and tasks at 8 AM.',
                        ],
                      ] as const
                    ).map(([key, title, desc]) => (
                      <div key={key} className="flex items-start justify-between gap-4 border-b border-[#f3f3f3] pb-4">
                        <div>
                          <p className="text-[14px] font-medium text-[#171717]">{title}</p>
                          <p className="mt-0.5 text-[12px] text-[#7c7c7c]">{desc}</p>
                        </div>
                        <ToggleSwitch
                          checked={settings.general[key]}
                          onChange={(checked) =>
                            onUpdateSettings((prev) => ({
                              ...prev,
                              general: { ...prev.general, [key]: checked },
                            }))
                          }
                        />
                      </div>
                    ))}

                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="text-[14px] font-medium text-[#171717]">Timeline timestamp format</p>
                        <p className="text-[12px] text-[#7c7c7c]">Show timestamps as relative time or exact date &amp; time</p>
                      </div>
                      <select
                        value={settings.general.timelineFormat}
                        onChange={(e) =>
                          onUpdateSettings((prev) => ({
                            ...prev,
                            general: {
                              ...prev.general,
                              timelineFormat: e.target.value as 'Relative' | 'Exact',
                            },
                          }))
                        }
                        className="h-[30px] w-[160px] rounded-[8px] border border-[#e2e2e2] bg-[#fafafa] px-2.5 text-[13px] text-[#171717]"
                      >
                        <option value="Relative">Relative</option>
                        <option value="Exact">Exact Date &amp; Time</option>
                      </select>
                    </div>

                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="text-[14px] font-medium text-[#171717]">Timeline sort order</p>
                        <p className="text-[12px] text-[#7c7c7c]">Order of activities, emails, comments and calls</p>
                      </div>
                      <select
                        value={settings.general.timelineSortOrder}
                        onChange={(e) =>
                          onUpdateSettings((prev) => ({
                            ...prev,
                            general: {
                              ...prev.general,
                              timelineSortOrder: e.target.value as 'Oldest First' | 'Newest First',
                            },
                          }))
                        }
                        className="h-[30px] w-[160px] rounded-[8px] border border-[#e2e2e2] bg-[#fafafa] px-2.5 text-[13px] text-[#171717]"
                      >
                        <option value="Oldest First">Oldest First</option>
                        <option value="Newest First">Newest First</option>
                      </select>
                    </div>
                  </>
                )}

                {activeTab === 'brand' && (
                  <>
                    <SettingInput
                      label="Brand Name"
                      value={settings.brandName}
                      onChange={(val) =>
                        onUpdateSettings((prev) => ({ ...prev, brandName: val || 'CRM' }))
                      }
                    />

                    <div className="flex items-center justify-between gap-4 rounded-[10px] border border-[#ededed] p-3.5">
                      <div>
                        <p className="text-[13px] font-medium text-[#171717]">Brand Logo</p>
                        <p className="text-[12px] text-[#7c7c7c]">
                          Appears in the left sidebar. Recommended 32x32 px PNG or SVG.
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {settings.brandLogoDataUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateSettings((prev) => ({ ...prev, brandLogoDataUrl: '' }))
                            }
                            className="h-[28px] rounded-[8px] px-2.5 text-[12px] text-[#7c7c7c] hover:bg-[#f3f3f3]"
                          >
                            Reset
                          </button>
                        )}
                        <label className="flex h-[28px] cursor-pointer items-center gap-1.5 rounded-[8px] border border-[#e2e2e2] bg-white px-3 text-[12px] font-medium text-[#171717] hover:bg-[#fafafa]">
                          <Upload className="size-3.5" />
                          <span>Upload</span>
                          <input
                            type="file"
                            accept="image/png,image/svg+xml,image/jpeg"
                            className="sr-only"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              const reader = new FileReader();
                              reader.onload = () => {
                                if (typeof reader.result === 'string') {
                                  onUpdateSettings((prev) => ({
                                    ...prev,
                                    brandLogoDataUrl: reader.result as string,
                                  }));
                                  flashBanner('Brand logo uploaded.');
                                }
                              };
                              reader.readAsDataURL(file);
                            }}
                          />
                        </label>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 rounded-[10px] border border-[#ededed] p-3.5">
                      <div>
                        <p className="text-[13px] font-medium text-[#171717]">Favicon</p>
                        <p className="text-[12px] text-[#7c7c7c]">
                          Appears next to the title in your browser tab.
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {settings.faviconDataUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateSettings((prev) => ({ ...prev, faviconDataUrl: '' }))
                            }
                            className="h-[28px] rounded-[8px] px-2.5 text-[12px] text-[#7c7c7c] hover:bg-[#f3f3f3]"
                          >
                            Reset
                          </button>
                        )}
                        <label className="flex h-[28px] cursor-pointer items-center gap-1.5 rounded-[8px] border border-[#e2e2e2] bg-white px-3 text-[12px] font-medium text-[#171717] hover:bg-[#fafafa]">
                          <Upload className="size-3.5" />
                          <span>Upload</span>
                          <input
                            type="file"
                            accept="image/png,image/svg+xml,image/x-icon"
                            className="sr-only"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              const reader = new FileReader();
                              reader.onload = () => {
                                if (typeof reader.result === 'string') {
                                  onUpdateSettings((prev) => ({
                                    ...prev,
                                    faviconDataUrl: reader.result as string,
                                  }));
                                  flashBanner('Favicon updated.');
                                }
                              };
                              reader.readAsDataURL(file);
                            }}
                          />
                        </label>
                      </div>
                    </div>

                    <div>
                      <p className="mb-2 text-[13px] font-medium text-[#171717]">
                        Primary Accent Color
                      </p>
                      <div className="flex items-center gap-2.5">
                        {ACCENT_COLORS.map((color) => {
                          const selected = settings.accentColor === color;
                          return (
                            <button
                              key={color}
                              type="button"
                              onClick={() => {
                                onUpdateSettings((prev) => ({ ...prev, accentColor: color }));
                                flashBanner('Brand accent color applied.');
                              }}
                              style={{ backgroundColor: color }}
                              className={`size-[28px] rounded-full transition-transform ${
                                selected ? 'scale-110 ring-2 ring-[#171717] ring-offset-2' : ''
                              }`}
                            />
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}

                {activeTab === 'defaults' && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <label className="flex flex-col gap-1 text-[13px] font-medium text-[#171717]">
                      Currency
                      <select
                        value={settings.currency}
                        onChange={(e) => {
                          onUpdateSettings((prev) => ({ ...prev, currency: e.target.value }));
                          flashBanner(`Currency updated to ${e.target.value}.`);
                        }}
                        className="h-[32px] rounded-[8px] border border-[#e2e2e2] bg-[#fafafa] px-2.5 text-[13px] font-normal text-[#171717]"
                      >
                        {['USD', 'EUR', 'GBP', 'DZD', 'INR'].map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="flex flex-col gap-1 text-[13px] font-medium text-[#171717]">
                      Currency Precision
                      <select
                        value={String(settings.currencyPrecision)}
                        onChange={(e) =>
                          onUpdateSettings((prev) => ({
                            ...prev,
                            currencyPrecision: Number(e.target.value),
                          }))
                        }
                        className="h-[32px] rounded-[8px] border border-[#e2e2e2] bg-[#fafafa] px-2.5 text-[13px] font-normal text-[#171717]"
                      >
                        {['0', '1', '2', '3'].map((p) => (
                          <option key={p} value={p}>
                            {p} decimal places
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="flex flex-col gap-1 text-[13px] font-medium text-[#171717]">
                      Number Format
                      <select
                        value={settings.numberFormat}
                        onChange={(e) =>
                          onUpdateSettings((prev) => ({
                            ...prev,
                            numberFormat: e.target.value as CrmSettings['numberFormat'],
                          }))
                        }
                        className="h-[32px] rounded-[8px] border border-[#e2e2e2] bg-[#fafafa] px-2.5 text-[13px] font-normal text-[#171717]"
                      >
                        <option value="#,###.##">#,###.##</option>
                        <option value="#.###,##">#.###,##</option>
                        <option value="#,##,###.##">#,##,###.##</option>
                      </select>
                    </label>
                    <label className="flex flex-col gap-1 text-[13px] font-medium text-[#171717]">
                      Float Precision
                      <select
                        value={String(settings.floatPrecision)}
                        onChange={(e) =>
                          onUpdateSettings((prev) => ({
                            ...prev,
                            floatPrecision: Number(e.target.value),
                          }))
                        }
                        className="h-[32px] rounded-[8px] border border-[#e2e2e2] bg-[#fafafa] px-2.5 text-[13px] font-normal text-[#171717]"
                      >
                        {['1', '2', '3'].map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="flex flex-col gap-1 text-[13px] font-medium text-[#171717]">
                      Date Format
                      <select
                        value={settings.dateFormat}
                        onChange={(e) =>
                          onUpdateSettings((prev) => ({
                            ...prev,
                            dateFormat: e.target.value as CrmSettings['dateFormat'],
                          }))
                        }
                        className="h-[32px] rounded-[8px] border border-[#e2e2e2] bg-[#fafafa] px-2.5 text-[13px] font-normal text-[#171717]"
                      >
                        <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                        <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                        <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                      </select>
                    </label>
                    <label className="flex flex-col gap-1 text-[13px] font-medium text-[#171717]">
                      Time Format
                      <select
                        value={settings.timeFormat}
                        onChange={(e) =>
                          onUpdateSettings((prev) => ({
                            ...prev,
                            timeFormat: e.target.value as CrmSettings['timeFormat'],
                          }))
                        }
                        className="h-[32px] rounded-[8px] border border-[#e2e2e2] bg-[#fafafa] px-2.5 text-[13px] font-normal text-[#171717]"
                      >
                        <option value="12 Hour">12 Hour</option>
                        <option value="24 Hour">24 Hour</option>
                      </select>
                    </label>
                    <label className="flex flex-col gap-1 text-[13px] font-medium text-[#171717] sm:col-span-2">
                      Default List Layout
                      <select
                        value={settings.defaultView}
                        onChange={(e) => {
                          onUpdateSettings((prev) => ({
                            ...prev,
                            defaultView: e.target.value as ViewMode,
                          }));
                          flashBanner(`Default layout set to ${e.target.value}.`);
                        }}
                        className="h-[32px] rounded-[8px] border border-[#e2e2e2] bg-[#fafafa] px-2.5 text-[13px] font-normal text-[#171717]"
                      >
                        <option value="list">List</option>
                        <option value="kanban">Kanban</option>
                        <option value="group-by">Group By</option>
                      </select>
                    </label>
                  </div>
                )}

                {activeTab === 'dashboard' && (
                  <div className="flex flex-col gap-4">
                    <div className="flex items-start justify-between gap-4 border-b border-[#f3f3f3] pb-3">
                      <div>
                        <p className="text-[13px] font-medium text-[#171717]">Enable Forecasting</p>
                        <p className="text-[12px] text-[#7c7c7c]">
                          Turn on deal value forecasting on Home &amp; Dashboard by default
                        </p>
                      </div>
                      <ToggleSwitch
                        checked={settings.dashboardConfig.enableForecasting}
                        onChange={(checked) =>
                          onUpdateSettings((prev) => ({
                            ...prev,
                            dashboardConfig: {
                              ...prev.dashboardConfig,
                              enableForecasting: checked,
                            },
                          }))
                        }
                      />
                    </div>

                    <div className="flex items-start justify-between gap-4 border-b border-[#f3f3f3] pb-3">
                      <div>
                        <p className="text-[13px] font-medium text-[#171717]">
                          Auto Update Expected Deal Value
                        </p>
                        <p className="text-[12px] text-[#7c7c7c]">
                          Automatically compute weighted revenue from probability and pipeline value
                        </p>
                      </div>
                      <ToggleSwitch
                        checked={settings.dashboardConfig.autoUpdateExpectedDealValue}
                        onChange={(checked) =>
                          onUpdateSettings((prev) => ({
                            ...prev,
                            dashboardConfig: {
                              ...prev.dashboardConfig,
                              autoUpdateExpectedDealValue: checked,
                            },
                          }))
                        }
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <label className="flex flex-col gap-1 text-[13px] font-medium text-[#171717]">
                        Exchange Rate Provider
                        <select
                          value={settings.dashboardConfig.exchangeRateProvider}
                          onChange={(e) =>
                            onUpdateSettings((prev) => ({
                              ...prev,
                              dashboardConfig: {
                                ...prev.dashboardConfig,
                                exchangeRateProvider: e.target.value as
                                  | 'Frankfurter'
                                  | 'OpenExchangeRates'
                                  | 'ECB',
                              },
                            }))
                          }
                          className="h-[32px] rounded-[8px] border border-[#e2e2e2] bg-[#fafafa] px-2.5 text-[13px] font-normal text-[#171717]"
                        >
                          <option value="Frankfurter">Frankfurter</option>
                          <option value="OpenExchangeRates">OpenExchangeRates</option>
                          <option value="ECB">ECB</option>
                        </select>
                      </label>

                      <label className="flex flex-col gap-1 text-[13px] font-medium text-[#171717]">
                        Default Date Range
                        <select
                          value={settings.defaultDateRange}
                          onChange={(e) =>
                            onUpdateSettings((prev) => ({
                              ...prev,
                              defaultDateRange: e.target.value as DashboardDateRange,
                            }))
                          }
                          className="h-[32px] rounded-[8px] border border-[#e2e2e2] bg-[#fafafa] px-2.5 text-[13px] font-normal text-[#171717]"
                        >
                          {(['Last 7 Days', 'Last 30 Days', 'Last 90 Days', 'This Year'] as const).map(
                            (r) => (
                              <option key={r} value={r}>
                                {r}
                              </option>
                            )
                          )}
                        </select>
                      </label>
                    </div>

                    <div className="flex items-center justify-between rounded-[10px] border border-[#ededed] p-3.5">
                      <div>
                        <p className="text-[13px] font-medium text-[#171717]">
                          Enable Dashboard Insights Charts
                        </p>
                        <p className="text-[12px] text-[#7c7c7c]">
                          Show Pipeline by Stage &amp; Lead Sources Breakdown on Dashboard
                        </p>
                      </div>
                      <ToggleSwitch
                        checked={settings.insightsInstalled}
                        onChange={(checked) =>
                          onUpdateSettings((prev) => ({ ...prev, insightsInstalled: checked }))
                        }
                      />
                    </div>

                    {/* Insights Dashboards list */}
                    <div className="rounded-[10px] border border-[#ededed] p-3.5">
                      <p className="mb-2 text-[13px] font-medium text-[#171717]">
                        Insights Dashboards
                      </p>
                      <div className="flex flex-col gap-2">
                        {settings.dashboardConfig.dashboards.map((dash) => (
                          <div
                            key={dash.id}
                            className="flex items-center justify-between rounded-[8px] border border-[#ededed] bg-[#fafafa] px-3 py-2 text-[13px]"
                          >
                            <span className="font-medium text-[#171717]">{dash.name}</span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateSettings((prev) => ({
                                    ...prev,
                                    dashboardConfig: {
                                      ...prev.dashboardConfig,
                                      dashboards: prev.dashboardConfig.dashboards.map((d) => ({
                                        ...d,
                                        isDefault: d.id === dash.id,
                                      })),
                                    },
                                  }))
                                }
                                className={`rounded px-2 py-0.5 text-[11px] ${
                                  dash.isDefault
                                    ? 'btn-accent text-white'
                                    : 'bg-[#ededed] text-[#525252]'
                                }`}
                              >
                                {dash.isDefault ? 'Default' : 'Set Default'}
                              </button>
                              {settings.dashboardConfig.dashboards.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateSettings((prev) => ({
                                      ...prev,
                                      dashboardConfig: {
                                        ...prev.dashboardConfig,
                                        dashboards: prev.dashboardConfig.dashboards.filter(
                                          (d) => d.id !== dash.id
                                        ),
                                      },
                                    }))
                                  }
                                  className="text-[#7c7c7c] hover:text-[#171717]"
                                >
                                  <Trash2 className="size-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (!newDashName.trim()) return;
                            onUpdateSettings((prev) => ({
                              ...prev,
                              dashboardConfig: {
                                ...prev.dashboardConfig,
                                dashboards: [
                                  ...prev.dashboardConfig.dashboards,
                                  {
                                    id: `dash-${Date.now()}`,
                                    name: newDashName.trim(),
                                    isDefault: false,
                                  },
                                ],
                              },
                            }));
                            setNewDashName('');
                          }}
                          className="mt-1 flex gap-2"
                        >
                          <input
                            type="text"
                            value={newDashName}
                            onChange={(e) => setNewDashName(e.target.value)}
                            placeholder="New dashboard name..."
                            className="h-[28px] flex-1 rounded-[6px] border border-[#e2e2e2] bg-white px-2.5 text-[12px]"
                          />
                          <button
                            type="submit"
                            className="h-[28px] rounded-[6px] bg-[#f3f3f3] px-3 text-[12px] font-medium text-[#171717] hover:bg-[#e8e8e8]"
                          >
                            Add dashboard
                          </button>
                        </form>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2.5 rounded-[10px] border border-[#ededed] p-3.5">
                      <p className="text-[12px] font-semibold uppercase text-[#7c7c7c]">
                        Home Screen Widgets
                      </p>
                      {(
                        [
                          ['brief', "Today's brief"],
                          ['workload', 'Team workload'],
                          ['won', 'Won by your team'],
                          ['forecast', 'Revenue forecasting'],
                        ] as const
                      ).map(([k, lbl]) => (
                        <div key={k} className="flex items-center justify-between">
                          <span className="text-[13px] text-[#171717]">{lbl}</span>
                          <ToggleSwitch
                            checked={settings.showHomeWidgets[k]}
                            onChange={(checked) =>
                              onUpdateSettings((prev) => ({
                                ...prev,
                                showHomeWidgets: { ...prev.showHomeWidgets, [k]: checked },
                              }))
                            }
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeTab === 'users' && (
                  <div className="divide-y divide-[#ededed] rounded-[10px] border border-[#ededed]">
                    {settings.users.map((u) => (
                      <div key={u.id} className="flex items-center justify-between gap-3 p-3.5">
                        <div className="min-w-0 flex-1">
                          <p className="text-[14px] font-medium text-[#171717]">
                            {u.name}{' '}
                            {u.status === 'Invited' && (
                              <span className="ml-1 rounded bg-[#f3f3f3] px-1.5 py-0.5 text-[11px] text-[#7c7c7c]">
                                Invited
                              </span>
                            )}
                          </p>
                          <p className="text-[12px] text-[#7c7c7c]">
                            {u.email}
                            {u.phone ? ` · ${u.phone}` : ''}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="tel"
                            value={userPhoneDrafts[u.id] ?? u.phone ?? ''}
                            onChange={(e) =>
                              setUserPhoneDrafts((prev) => ({ ...prev, [u.id]: e.target.value }))
                            }
                            placeholder="+213 555 0100"
                            className="h-[28px] w-[136px] rounded-[6px] border border-[#e2e2e2] bg-white px-2 text-[12px] text-[#171717] focus:border-[#171717] focus:outline-none"
                          />
                          {(userPhoneDrafts[u.id] ?? u.phone ?? '') !== (u.phone ?? '') && (
                            <button
                              type="button"
                              onClick={() => {
                                const nextPhone = (userPhoneDrafts[u.id] ?? '').trim();
                                if (onUpdateUserPhone) {
                                  void onUpdateUserPhone(u.id, nextPhone).then(
                                    () => flashBanner(`Saved phone for ${u.name}.`),
                                    (err) =>
                                      flashBanner(
                                        err instanceof Error ? err.message : 'Failed to save phone.'
                                      )
                                  );
                                } else {
                                  onUpdateSettings((prev) => ({
                                    ...prev,
                                    users: prev.users.map((x) =>
                                      x.id === u.id ? { ...x, phone: nextPhone } : x
                                    ),
                                  }));
                                  flashBanner(`Saved phone for ${u.name}.`);
                                }
                              }}
                              className="h-[28px] rounded-[6px] bg-[#171717] px-2.5 text-[11px] font-medium text-white hover:bg-[#333333]"
                            >
                              Save
                            </button>
                          )}
                          <select
                            value={u.role}
                            disabled={u.id === currentUser?.id}
                            onChange={(e) => {
                              const nextRole = e.target.value as TeamUser['role'];
                              if (onUpdateUserRole) {
                                void onUpdateUserRole(u.id, nextRole).then(
                                  () => flashBanner(`Updated ${u.name}'s role to ${nextRole}.`),
                                  (err) =>
                                    flashBanner(
                                      err instanceof Error ? err.message : 'Failed to update role.'
                                    )
                                );
                              } else {
                                onUpdateSettings((prev) => ({
                                  ...prev,
                                  users: prev.users.map((x) =>
                                    x.id === u.id ? { ...x, role: nextRole } : x
                                  ),
                                }));
                              }
                            }}
                            className="h-[28px] rounded-[6px] border border-[#e2e2e2] bg-[#fafafa] px-2 text-[12px] text-[#171717] disabled:opacity-60"
                          >
                            <option value="Worker">Worker</option>
                            <option value="Admin">Admin</option>
                            <option value="Super Admin">Super Admin</option>
                          </select>
                          {u.id !== (currentUser?.id ?? 'user-owner') && (
                            <button
                              type="button"
                              onClick={() => {
                                if (onDeleteUser) {
                                  void onDeleteUser(u.id).then(
                                    () => flashBanner(`Removed ${u.name}.`),
                                    (err) =>
                                      flashBanner(
                                        err instanceof Error ? err.message : 'Failed to remove user.'
                                      )
                                  );
                                } else {
                                  onUpdateSettings((prev) => ({
                                    ...prev,
                                    users: prev.users.filter((x) => x.id !== u.id),
                                  }));
                                }
                              }}
                              className="rounded p-1 text-[#7c7c7c] hover:bg-[#f3f3f3] hover:text-[#171717]"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === 'invite-user' && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (onCreateUser) {
                        const cleanEmail = inviteEmail.trim();
                        const cleanName = inviteName.trim() || cleanEmail.split('@')[0] || 'Teammate';
                        if (!cleanEmail || invitePassword.length < 6) {
                          flashBanner('Email and a password (6+ characters) are required.');
                          return;
                        }
                        void onCreateUser({
                          name: cleanName,
                          email: cleanEmail,
                          password: invitePassword,
                          role: inviteRole,
                          phone: invitePhone.trim(),
                        }).then(
                          () => {
                            setInviteName('');
                            setInviteEmail('');
                            setInvitePhone('');
                            setInvitePassword('');
                            flashBanner(`Created user ${cleanName} as ${inviteRole}.`);
                          },
                          (err) =>
                            flashBanner(
                              err instanceof Error ? err.message : 'Failed to create user.'
                            )
                        );
                        return;
                      }
                      const emails = inviteEmail
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean);
                      if (emails.length === 0) return;
                      const added: TeamUser[] = emails.map((email, idx) => ({
                        id: `user-${Date.now()}-${idx}`,
                        name:
                          (emails.length === 1 && inviteName.trim()) ||
                          email.split('@')[0] ||
                          'Teammate',
                        email,
                        phone: emails.length === 1 ? invitePhone.trim() : '',
                        role: inviteRole,
                        status: 'Invited',
                        joinedAt: 'Just now',
                      }));
                      onUpdateSettings((prev) => ({
                        ...prev,
                        users: [...prev.users, ...added],
                      }));
                      setInviteName('');
                      setInviteEmail('');
                      setInvitePhone('');
                      flashBanner(`Invited ${added.length} user(s) as ${inviteRole}.`);
                    }}
                    className="flex flex-col gap-3 rounded-[10px] border border-[#ededed] bg-[#fafafa] p-4"
                  >
                    <label className="flex flex-col gap-1 text-[13px] font-medium text-[#171717]">
                      {onCreateUser ? 'User Email' : 'Invite By Email'}
                      <input
                        type={onCreateUser ? 'email' : 'text'}
                        required
                        value={inviteEmail}
                        onChange={(e) => setInviteEmail(e.target.value)}
                        placeholder={onCreateUser ? 'user@company.dz' : 'user1@company.com, user2@company.com'}
                        className="h-[32px] rounded-[8px] border border-[#e2e2e2] bg-white px-3 text-[13px] font-normal"
                      />
                    </label>
                    <input
                      type="text"
                      value={inviteName}
                      onChange={(e) => setInviteName(e.target.value)}
                      placeholder={onCreateUser ? 'Full name' : 'Optional display name (single invite)'}
                      className="h-[32px] rounded-[8px] border border-[#e2e2e2] bg-white px-3 text-[13px]"
                    />
                    <input
                      type="tel"
                      value={invitePhone}
                      onChange={(e) => setInvitePhone(e.target.value)}
                      placeholder="Phone number (e.g. +213 555 0100)"
                      className="h-[32px] rounded-[8px] border border-[#e2e2e2] bg-white px-3 text-[13px]"
                    />
                    {onCreateUser && (
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={invitePassword}
                        onChange={(e) => setInvitePassword(e.target.value)}
                        placeholder="Password (min 6 characters)"
                        className="h-[32px] rounded-[8px] border border-[#e2e2e2] bg-white px-3 text-[13px]"
                      />
                    )}
                    <div className="flex items-center justify-between gap-2">
                      <label className="flex items-center gap-2 text-[13px] text-[#171717]">
                        <span>Role</span>
                        <select
                          value={inviteRole}
                          onChange={(e) => setInviteRole(e.target.value as TeamUser['role'])}
                          className="h-[32px] rounded-[8px] border border-[#e2e2e2] bg-white px-2.5 text-[13px]"
                        >
                          <option value="Worker">Worker</option>
                          <option value="Admin">Admin</option>
                          {currentUser?.role === 'Super Admin' && (
                            <option value="Super Admin">Super Admin</option>
                          )}
                        </select>
                      </label>
                      <button
                        type="submit"
                        disabled={!inviteEmail.trim()}
                        className="btn-accent h-[32px] rounded-[8px] px-3.5 text-[13px] font-medium text-white disabled:opacity-50"
                      >
                        {onCreateUser ? 'Create User' : 'Send Invites'}
                      </button>
                    </div>
                  </form>
                )}

                {activeTab === 'sales-hierarchy' && (
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between rounded-[10px] border border-[#ededed] bg-[#fafafa] p-3.5">
                      <div>
                        <p className="text-[13px] font-medium text-[#171717]">
                          Sales Hierarchy Tree
                        </p>
                        <p className="text-[12px] text-[#7c7c7c]">
                          {settings.salesHierarchyEnabled ? 'Enabled' : 'Disabled'} · Control reporting visibility
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateSettings((prev) => ({
                              ...prev,
                              salesHierarchyEnabled: !prev.salesHierarchyEnabled,
                            }))
                          }
                          className="h-[28px] rounded-[8px] border border-[#e2e2e2] bg-white px-3 text-[12px] font-medium text-[#171717] hover:bg-[#f3f3f3]"
                        >
                          {settings.salesHierarchyEnabled ? 'Disable' : 'Enable'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab('invite-user')}
                          className="btn-accent h-[28px] rounded-[8px] px-3 text-[12px] font-medium text-white"
                        >
                          Add User
                        </button>
                      </div>
                    </div>

                    {settings.users.map((u) => (
                      <div
                        key={u.id}
                        className="flex items-center justify-between gap-3 rounded-[10px] border border-[#ededed] px-4 py-3"
                      >
                        <div>
                          <p className="text-[14px] font-medium text-[#171717]">{u.name}</p>
                          <p className="text-[12px] text-[#7c7c7c]">{u.role}</p>
                        </div>
                        <div className="flex items-center gap-2 text-[12px] text-[#525252]">
                          <span>Reports to:</span>
                          <select
                            value={u.reportsTo || ''}
                            onChange={(e) =>
                              onUpdateSettings((prev) => ({
                                ...prev,
                                users: prev.users.map((x) =>
                                  x.id === u.id ? { ...x, reportsTo: e.target.value } : x
                                ),
                              }))
                            }
                            className="h-[28px] rounded-[6px] border border-[#e2e2e2] bg-[#fafafa] px-2 text-[12px] text-[#171717]"
                          >
                            <option value="">Top Level</option>
                            {settings.users
                              .filter((m) => m.id !== u.id)
                              .map((m) => (
                                <option key={m.id} value={m.name}>
                                  {m.name}
                                </option>
                              ))}
                          </select>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function SettingInput({
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  type?: string;
  placeholder?: string;
}) {
  return (
    <label className="flex flex-col gap-1.5 text-[13px] font-medium text-[#171717]">
      {label}
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-[32px] rounded-[8px] border border-[#e2e2e2] bg-[#fafafa] px-3 text-[13px] font-normal text-[#171717] focus:border-[#171717] focus:bg-white focus:outline-none"
      />
    </label>
  );
}

function ToggleSwitch({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-[20px] w-[36px] shrink-0 items-center rounded-full transition-colors ${
        checked ? 'btn-accent' : 'bg-[#e2e2e2]'
      }`}
    >
      <span
        className={`inline-block size-[16px] transform rounded-full bg-white transition-transform ${
          checked ? 'translate-x-[18px]' : 'translate-x-[2px]'
        }`}
      />
    </button>
  );
}
