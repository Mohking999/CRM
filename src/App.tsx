import { useCallback, useEffect, useRef, useState } from 'react';
import { AuthGate } from './components/AuthGate';
import {
  CreateRecordModal,
  InfoModal,
  RecordDetailModal,
  type ActiveInfoModal,
  type AnyCrmRecord,
} from './components/EntityModals';
import type { SortConfig } from './components/FilterToolbar';
import { FlowDrawer } from './components/FlowDrawer';
import { NotificationsDrawer } from './components/NotificationsDrawer';
import { SearchCommandModal } from './components/SearchCommandModal';
import { SettingsModal } from './components/SettingsModal';
import { Sidebar } from './components/Sidebar';
import { TopHeader } from './components/TopHeader';
import type { UserProfile } from './config/appConfig';
import { createEmptyState } from './data/initialData';
import type {
  CallLog,
  CrmSettings,
  CrmState,
  CustomView,
  Deal,
  EntityPageId,
  FlowMessage,
  Lead,
  Note,
  Organization,
  PageId,
  SettingsTabId,
  SimpleSettingEntry,
  Task,
  TeamUser,
  ViewMode,
} from './types/crm';
import {
  clearAiChatConfig,
  isAiConfigReady,
  loadAiChatConfig,
  saveAiChatConfig,
  sendAiChatRequest,
  type AiChatConfig,
} from './utils/aiChatClient';
import {
  applyCrmRulesOnSave,
  convertLeadToDeal,
  enrichRecordFields,
  formatTimestamp,
} from './utils/crmEngine';
import {
  createUserApi,
  deleteUserApi,
  fetchAuthSession,
  fetchRemoteCrmState,
  loadLocalCrmState,
  logoutSession,
  pushRemoteCrmState,
  saveLocalCrmState,
  updateUserPhoneApi,
  updateUserProfileApi,
  updateUserRoleApi,
  type DbConnectionStatus,
} from './utils/crmStorage';
import { runFlowPrompt } from './utils/flowAssistant';
import { DashboardView } from './views/DashboardView';
import { EntityListView } from './views/EntityListView';
import { HomeView } from './views/HomeView';

const DEFAULT_SORT: SortConfig = { field: 'lastModified', direction: 'asc' };

export function App() {
  const [crmState, setCrmState] = useState<CrmState>(() => loadLocalCrmState().state);
  const [dbStatus, setDbStatus] = useState<DbConnectionStatus>('checking');
  const [authState, setAuthState] = useState<
    'checking' | 'local' | 'unauthenticated' | 'authenticated'
  >('checking');
  const [needsSetup, setNeedsSetup] = useState(false);
  const [currentUser, setCurrentUser] = useState<TeamUser | null>(null);
  const hydrationDoneRef = useRef(false);
  const remoteAvailableRef = useRef(false);
  const dirtyBeforeHydrationRef = useRef(false);
  const isFirstPersistEffectRef = useRef(true);
  const latestStateRef = useRef(crmState);
  const [activePage, setActivePage] = useState<PageId>('home');
  const [viewModeByPage, setViewModeByPage] = useState<Partial<Record<PageId, ViewMode>>>({});
  const [filtersByEntity, setFiltersByEntity] = useState<
    Partial<Record<EntityPageId, Record<string, string>>>
  >({});
  const [sortByEntity, setSortByEntity] = useState<Partial<Record<EntityPageId, SortConfig>>>({});
  const [groupByEntity, setGroupByEntity] = useState<Partial<Record<EntityPageId, string>>>({});
  const [activeCustomViewId, setActiveCustomViewId] = useState<string | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [flowOpen, setFlowOpen] = useState(false);
  const [flowConsent, setFlowConsent] = useState<'pending' | 'accepted' | 'rejected'>('pending');
  const [flowMessages, setFlowMessages] = useState<FlowMessage[]>([]);
  const [subAgentLogs, setSubAgentLogs] = useState<string[]>([]);
  const [aiConfig, setAiConfig] = useState<AiChatConfig>(() => loadAiChatConfig());

  const [recordModal, setRecordModal] = useState<{
    entity: EntityPageId;
    defaultStatus?: string;
    prefill?: Record<string, string>;
    initialRecord?: AnyCrmRecord | null;
  } | null>(null);
  const [detailModal, setDetailModal] = useState<{
    entity: EntityPageId;
    record: AnyCrmRecord;
  } | null>(null);
  const [infoModal, setInfoModal] = useState<ActiveInfoModal>(null);
  const [settingsModalTab, setSettingsModalTab] = useState<SettingsTabId | null>(null);

  const [homeEditMode, setHomeEditMode] = useState(false);
  const [dashboardEditMode, setDashboardEditMode] = useState(false);
  const [dashboardRefreshTick, setDashboardRefreshTick] = useState(0);

  const hydrateWorkspaceFromRemote = useCallback(async (signedInUser?: TeamUser | null) => {
    const remote = await fetchRemoteCrmState();
    if (!remote.reachable) {
      remoteAvailableRef.current = false;
      hydrationDoneRef.current = true;
      setDbStatus('local');
      return;
    }

    remoteAvailableRef.current = true;
    setDbStatus('connected');

    const applySignedInContext = (base: CrmState): CrmState => {
      const nextUsers =
        remote.users && remote.users.length > 0 ? remote.users : base.settings.users;
      const nextProfile: UserProfile = signedInUser
        ? {
            name: signedInUser.name,
            shortName: signedInUser.shortName || signedInUser.name.split(' ')[0] || 'User',
            initial: signedInUser.name.charAt(0).toLowerCase() || 'u',
            email: signedInUser.email,
            phone: signedInUser.phone ?? base.profile.phone ?? '',
          }
        : base.profile;
      return {
        ...base,
        profile: nextProfile,
        settings: {
          ...base.settings,
          users: nextUsers,
        },
      };
    };

    if (remote.initialized && remote.state && !dirtyBeforeHydrationRef.current) {
      const hydrated = applySignedInContext(remote.state);
      setCrmState(hydrated);
      saveLocalCrmState(hydrated);
    } else {
      const seeded = applySignedInContext(latestStateRef.current);
      setCrmState(seeded);
      saveLocalCrmState(seeded);
      await pushRemoteCrmState(seeded);
    }
    hydrationDoneRef.current = true;
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const session = await fetchAuthSession();
      if (cancelled) return;
      if (!session.reachable) {
        remoteAvailableRef.current = false;
        hydrationDoneRef.current = true;
        setAuthState('local');
        setDbStatus('local');
        return;
      }

      setDbStatus('connected');
      if (!session.authenticated || !session.user) {
        setNeedsSetup(session.needsSetup);
        setCurrentUser(null);
        setAuthState('unauthenticated');
        return;
      }

      setCurrentUser(session.user);
      setNeedsSetup(false);
      setAuthState('authenticated');
      await hydrateWorkspaceFromRemote(session.user);
    })();

    return () => {
      cancelled = true;
    };
  }, [hydrateWorkspaceFromRemote]);

  useEffect(() => {
    latestStateRef.current = crmState;
    saveLocalCrmState(crmState);
    if (isFirstPersistEffectRef.current) {
      isFirstPersistEffectRef.current = false;
      return;
    }
    if (!hydrationDoneRef.current) {
      dirtyBeforeHydrationRef.current = true;
      return;
    }
    if (!remoteAvailableRef.current) {
      return;
    }
    const timer = window.setTimeout(() => {
      void pushRemoteCrmState(crmState);
    }, 350);
    return () => {
      window.clearTimeout(timer);
    };
  }, [crmState]);

  useEffect(() => {
    const applyThemeAndBrand = () => {
      const mode = crmState.settings.theme;
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const isDark = mode === 'dark' || (mode === 'system' && prefersDark);
      document.documentElement.classList.toggle('dark', isDark);
      const chosenAccent = crmState.settings.accentColor || '#171717';
      document.documentElement.style.setProperty('--crm-accent', chosenAccent);
      document.documentElement.style.setProperty(
        '--crm-accent-dark',
        chosenAccent === '#171717' ? '#3f3f46' : chosenAccent
      );
      const isRtl = crmState.settings.language === 'Arabic';
      document.documentElement.dir = isRtl ? 'rtl' : 'ltr';

      if (crmState.settings.faviconDataUrl) {
        let iconEl = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
        if (!iconEl) {
          iconEl = document.createElement('link');
          iconEl.rel = 'icon';
          document.head.appendChild(iconEl);
        }
        iconEl.href = crmState.settings.faviconDataUrl;
      }
    };
    applyThemeAndBrand();
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', applyThemeAndBrand);
    return () => mq.removeEventListener('change', applyThemeAndBrand);
  }, [
    crmState.settings.theme,
    crmState.settings.accentColor,
    crmState.settings.language,
    crmState.settings.faviconDataUrl,
  ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'i') {
        e.preventDefault();
        setFlowOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const currentViewMode: ViewMode =
    viewModeByPage[activePage] ?? crmState.settings.defaultView ?? 'list';

  const handleChangeViewMode = useCallback(
    (mode: ViewMode) => {
      setActiveCustomViewId(null);
      setViewModeByPage((prev) => ({ ...prev, [activePage]: mode }));
    },
    [activePage]
  );

  const handleClearFlowChat = useCallback(() => {
    setFlowMessages([]);
    setSubAgentLogs([]);
  }, []);

  const handleChangeAiConfig = useCallback((next: AiChatConfig) => {
    setAiConfig(next);
    saveAiChatConfig(next);
  }, []);

  const handleClearAiConfig = useCallback(() => {
    const reset = clearAiChatConfig();
    setAiConfig(reset);
  }, []);

  const handleSendFlowMessage = useCallback(
    (text: string) => {
      const now = formatTimestamp(crmState.settings.timezone);
      const result = runFlowPrompt(text, crmState);
      if (result.mutateState) {
        setCrmState((prev) => result.mutateState!(prev));
      }
      setSubAgentLogs((prev) => [
        `[${now}] > ${text}`,
        ...result.subAgentSteps,
        ...prev,
      ].slice(0, 40));

      const userMsg: FlowMessage = {
        id: `msg-u-${Date.now()}`,
        role: 'user',
        content: text,
        timestamp: now,
      };
      const assistantId = `msg-a-${Date.now() + 1}`;
      const usingRemoteAi = isAiConfigReady(aiConfig);
      const assistantMsg: FlowMessage = {
        id: assistantId,
        role: 'assistant',
        content: usingRemoteAi ? `Thinking with ${aiConfig.model}…` : result.reply,
        timestamp: now,
      };
      const priorHistory = flowMessages;
      setFlowMessages((prev) => [...prev, userMsg, assistantMsg]);

      if (usingRemoteAi) {
        void sendAiChatRequest(aiConfig, priorHistory, text, crmState)
          .then((remoteText) => {
            setFlowMessages((prev) =>
              prev.map((m) => (m.id === assistantId ? { ...m, content: remoteText } : m))
            );
            setSubAgentLogs((prev) => [
              `[${now}] AI (${aiConfig.provider}:${aiConfig.model}) responded`,
              ...prev,
            ].slice(0, 40));
          })
          .catch((err) => {
            const reason = err instanceof Error ? err.message : 'Request failed';
            setFlowMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? { ...m, content: `${result.reply}\n\n[AI API Error: ${reason}]` }
                  : m
              )
            );
          });
      }
    },
    [aiConfig, crmState, flowMessages]
  );

  const handleSaveRecord = useCallback(
    (entity: EntityPageId, record: AnyCrmRecord, isEdit: boolean) => {
      setCrmState((prev) => applyCrmRulesOnSave(prev, entity, record, isEdit));
    },
    []
  );

  const handleImportRecords = useCallback(
    (entity: EntityPageId, records: AnyCrmRecord[]) => {
      setCrmState((prev) => {
        let next = prev;
        for (const rec of records) {
          next = applyCrmRulesOnSave(next, entity, rec, false);
        }
        return next;
      });
    },
    []
  );

  const handleDeleteRecords = useCallback((entity: EntityPageId, ids: string[]) => {
    const idSet = new Set(ids);
    setCrmState((prev) => ({
      ...prev,
      leads: entity === 'leads' ? prev.leads.filter((r) => !idSet.has(r.id)) : prev.leads,
      deals: entity === 'deals' ? prev.deals.filter((r) => !idSet.has(r.id)) : prev.deals,
      contacts:
        entity === 'contacts' ? prev.contacts.filter((r) => !idSet.has(r.id)) : prev.contacts,
      organizations:
        entity === 'organizations'
          ? prev.organizations.filter((r) => !idSet.has(r.id))
          : prev.organizations,
      notes: entity === 'notes' ? prev.notes.filter((r) => !idSet.has(r.id)) : prev.notes,
      tasks: entity === 'tasks' ? prev.tasks.filter((r) => !idSet.has(r.id)) : prev.tasks,
      callLogs:
        entity === 'call-logs' ? prev.callLogs.filter((r) => !idSet.has(r.id)) : prev.callLogs,
    }));
  }, []);

  const handleMoveRecordStage = useCallback(
    (entity: EntityPageId, id: string, nextStatus: string) => {
      setCrmState((prev) => {
        const list =
          entity === 'leads'
            ? prev.leads
            : entity === 'deals'
              ? prev.deals
              : entity === 'contacts'
                ? prev.contacts
                : entity === 'tasks'
                  ? prev.tasks
                  : entity === 'call-logs'
                    ? prev.callLogs
                    : [];
        const existing = list.find((r) => r.id === id);
        if (!existing) return prev;
        const updated = { ...existing, status: nextStatus } as AnyCrmRecord;
        return applyCrmRulesOnSave(prev, entity, updated, true);
      });
    },
    []
  );

  const handleConvertLead = useCallback((lead: Lead) => {
    setCrmState((prev) => convertLeadToDeal(prev, lead).nextState);
    setActivePage('deals');
  }, []);

  const handleEnrichRecord = useCallback(
    (entity: 'leads' | 'deals' | 'organizations', id: string): string[] => {
      const stamp = formatTimestamp(crmState.settings.timezone, new Date(), crmState.settings.timeFormat);
      const list =
        entity === 'leads'
          ? crmState.leads
          : entity === 'deals'
            ? crmState.deals
            : crmState.organizations;
      const target = list.find((r) => r.id === id);
      if (!target) return [];
      const res = enrichRecordFields(entity, target, crmState.settings);
      if (res.fieldsUpdated.length === 0) return [];

      const nextRecord = { ...res.updated, lastModified: stamp };
      setCrmState((prev) => ({
        ...prev,
        leads:
          entity === 'leads'
            ? prev.leads.map((r) => (r.id === id ? (nextRecord as Lead) : r))
            : prev.leads,
        deals:
          entity === 'deals'
            ? prev.deals.map((r) => (r.id === id ? (nextRecord as Deal) : r))
            : prev.deals,
        organizations:
          entity === 'organizations'
            ? prev.organizations.map((r) => (r.id === id ? (nextRecord as Organization) : r))
            : prev.organizations,
        notifications: [
          {
            id: `notif-enr-${Date.now()}`,
            title: 'Record enriched',
            description: `Updated ${res.fieldsUpdated.join(', ')}.`,
            category: (entity === 'deals' ? 'Deals' : 'Leads') as 'Deals' | 'Leads',
            read: false,
            timestamp: stamp,
          },
          ...prev.notifications,
        ].slice(0, 60),
      }));
      if (detailModal?.record.id === id) {
        setDetailModal({ entity, record: nextRecord });
      }
      return res.fieldsUpdated;
    },
    [crmState.deals, crmState.leads, crmState.organizations, crmState.settings, detailModal]
  );

  const handleWhatsAppFollowUp = useCallback(
    (payload: {
      recordName: string;
      phone: string;
      message: string;
      entity: EntityPageId;
    }) => {
      setCrmState((prev) => {
        const stamp = formatTimestamp(prev.settings.timezone);
        const note: Note = {
          id: `notes-wa-${Date.now()}`,
          title: `WhatsApp follow-up: ${payload.recordName}`,
          relatedTo: payload.recordName,
          content: `${payload.phone ? `[${payload.phone}] ` : ''}${payload.message}`,
          author: prev.profile.name,
          createdAt: new Date().toISOString(),
          lastModified: stamp,
        };
        return {
          ...prev,
          notes: [note, ...prev.notes],
          notifications: [
            {
              id: `notif-wa-${Date.now()}`,
              title: `WhatsApp follow-up logged`,
              description: `${payload.recordName} (${payload.phone || 'WhatsApp'})`,
              category: payload.entity === 'deals' ? 'Deals' : 'Leads',
              read: false,
              timestamp: stamp,
            },
            ...prev.notifications,
          ],
        };
      });
    },
    []
  );

  const handleQuickCall = useCallback((targetName: string, phoneNumber: string) => {
    setCrmState((prev) => {
      const medium =
        prev.settings.telephony.defaultMedium === 'Exotel' ||
        prev.settings.telephony.defaultMedium === 'Manual'
          ? prev.settings.telephony.defaultMedium
          : 'Twilio';
      const call: CallLog = {
        id: `call-logs-${Date.now()}`,
        subject: `Call with ${targetName}`,
        telephonyMedium: medium,
        type: 'Outgoing',
        status: 'Completed',
        duration: '04m 15s',
        fromNumber: prev.profile.phone?.trim() || '+213 555 0100',
        toNumber: phoneNumber,
        note: `Initiated via ${medium}`,
        createdAt: new Date().toISOString(),
        lastModified: formatTimestamp(prev.settings.timezone),
      };
      return {
        ...applyCrmRulesOnSave(prev, 'call-logs', call, false),
        notifications: [
          {
            id: `notif-call-${Date.now()}`,
            title: `Call logged (${medium})`,
            description: `Outgoing call to ${targetName} (${phoneNumber}).`,
            category: 'Calls' as const,
            read: false,
            timestamp: formatTimestamp(prev.settings.timezone),
          },
          ...prev.notifications,
        ].slice(0, 60),
      };
    });
  }, []);

  const handleSendEmail = useCallback(
    (payload: {
      to: string;
      subject: string;
      body: string;
      entity: EntityPageId;
      recordId: string;
      recordName: string;
    }) => {
      setCrmState((prev) => {
        const stamp = formatTimestamp(prev.settings.timezone);
        const sender =
          prev.settings.emailAccounts.find((a) => a.isDefault)?.name ||
          prev.settings.emailAccounts[0]?.name ||
          prev.profile.email ||
          'crm@workspace.local';
        const note: Note = {
          id: `notes-mail-${Date.now()}`,
          title: `Email: ${payload.subject}`,
          content: `From: ${sender}\nTo: ${payload.to}\n\n${payload.body}`,
          relatedTo: payload.recordName,
          author: prev.profile.name,
          createdAt: new Date().toISOString(),
          lastModified: stamp,
        };
        const updatedLeads =
          payload.entity === 'leads'
            ? prev.leads.map((l) =>
                l.id === payload.recordId && l.status === 'New'
                  ? { ...l, status: 'Contacted' as const, lastModified: stamp }
                  : l
              )
            : prev.leads;
        return {
          ...prev,
          leads: updatedLeads,
          notes: [note, ...prev.notes],
          notifications: [
            {
              id: `notif-mail-${Date.now()}`,
              title: `Email sent to ${payload.recordName}`,
              description: payload.subject,
              category: (payload.entity === 'deals' ? 'Deals' : 'Leads') as 'Deals' | 'Leads',
              read: false,
              timestamp: stamp,
            },
            ...prev.notifications,
          ].slice(0, 60),
        };
      });
    },
    []
  );

  const handleToggleTaskDone = useCallback((task: Task) => {
    setCrmState((prev) => {
      const nextStatus: Task['status'] = task.status === 'Done' ? 'Todo' : 'Done';
      return applyCrmRulesOnSave(prev, 'tasks', { ...task, status: nextStatus }, true);
    });
  }, []);

  const handleSyncLeadSource = useCallback((source: SimpleSettingEntry) => {
    setCrmState((prev) => {
      const stamp = formatTimestamp(prev.settings.timezone);
      const num = (source.syncedCount ?? 0) + 1;
      const slug = source.name.toLowerCase().replace(/[^a-z0-9]/g, '') || 'source';
      const lead: Lead = {
        id: `leads-sync-${Date.now()}`,
        fullName: `${source.name} Lead #${num}`,
        email: `prospect${num}@${slug}.com`,
        organization: `${source.name} Prospect`,
        status: 'New',
        source: 'Campaign',
        owner: prev.profile.name,
        createdAt: new Date().toISOString(),
        lastModified: stamp,
      };
      const withLead = applyCrmRulesOnSave(prev, 'leads', lead, false);
      return {
        ...withLead,
        settings: {
          ...withLead.settings,
          leadSources: withLead.settings.leadSources.map((s) =>
            s.id === source.id ? { ...s, syncedCount: num, lastRun: stamp } : s
          ),
        },
      };
    });
  }, []);

  const handleSubmitWebForm = useCallback(
    (
      form: SimpleSettingEntry,
      submission: { name: string; email: string; organization: string }
    ) => {
      setCrmState((prev) => {
        const stamp = formatTimestamp(prev.settings.timezone);
        if (form.targetEntity === 'deals') {
          const deal: Deal = {
            id: `deals-form-${Date.now()}`,
            title: `${submission.organization || submission.name} Inbound`,
            organization: submission.organization,
            status: 'Qualification',
            probability: 40,
            amount: 12000,
            primaryEmail: submission.email,
            owner: prev.profile.name,
            createdAt: new Date().toISOString(),
            lastModified: stamp,
          };
          return applyCrmRulesOnSave(prev, 'deals', deal, false);
        }
        const lead: Lead = {
          id: `leads-form-${Date.now()}`,
          fullName: submission.name,
          email: submission.email,
          organization: submission.organization,
          status: 'New',
          source: 'Website',
          owner: prev.profile.name,
          createdAt: new Date().toISOString(),
          lastModified: stamp,
        };
        return applyCrmRulesOnSave(prev, 'leads', lead, false);
      });
    },
    []
  );

  const handleRunWorkflowTest = useCallback((workflow: SimpleSettingEntry) => {
    setCrmState((prev) => {
      const stamp = formatTimestamp(prev.settings.timezone);
      const nextTasks =
        workflow.action === 'create-task'
          ? [
              {
                id: `tasks-test-${Date.now()}`,
                title: `Test task from "${workflow.name}"`,
                priority: 'Medium' as const,
                assignedTo: prev.profile.name,
                status: 'Todo' as const,
                dueDate: new Date(Date.now() + 86_400_000).toISOString().slice(0, 10),
                createdAt: new Date().toISOString(),
                lastModified: stamp,
              },
              ...prev.tasks,
            ]
          : prev.tasks;
      return {
        ...prev,
        tasks: nextTasks,
        settings: {
          ...prev.settings,
          workflows: prev.settings.workflows.map((w) =>
            w.id === workflow.id ? { ...w, lastRun: stamp } : w
          ),
        },
        notifications: [
          {
            id: `notif-wf-${Date.now()}`,
            title: `Workflow test executed: ${workflow.name}`,
            description: `Trigger: ${workflow.trigger ?? 'manual'} · Action: ${workflow.action ?? 'notify'}`,
            category: 'System' as const,
            read: false,
            timestamp: stamp,
          },
          ...prev.notifications,
        ].slice(0, 60),
      };
    });
  }, []);

  const handleSyncErpNext = useCallback(() => {
    setCrmState((prev) => {
      const stamp = formatTimestamp(prev.settings.timezone);
      return {
        ...prev,
        settings: {
          ...prev.settings,
          erpnext: { ...prev.settings.erpnext, lastSynced: stamp },
        },
        notifications: [
          {
            id: `notif-erp-${Date.now()}`,
            title: 'ERPNext Sync Completed',
            description: `Synced ${prev.leads.length} lead(s), ${prev.deals.length} deal(s), and ${prev.organizations.length} organization(s).`,
            category: 'System' as const,
            read: false,
            timestamp: stamp,
          },
          ...prev.notifications,
        ].slice(0, 60),
      };
    });
  }, []);

  const handleUpdateProfile = useCallback(
    (profile: UserProfile) => {
      setCrmState((prev) => ({ ...prev, profile }));
      if (authState === 'authenticated') {
        void updateUserProfileApi({
          name: profile.name,
          shortName: profile.shortName,
          email: profile.email,
          phone: profile.phone ?? '',
        }).then((updatedUser) => {
          setCurrentUser(updatedUser);
        });
      }
    },
    [authState]
  );

  const handleAuthenticated = useCallback(
    (user: TeamUser) => {
      setCurrentUser(user);
      setNeedsSetup(false);
      setAuthState('authenticated');
      void hydrateWorkspaceFromRemote(user);
    },
    [hydrateWorkspaceFromRemote]
  );

  const handleSignOut = useCallback(() => {
    void logoutSession().catch(() => undefined);
    hydrationDoneRef.current = false;
    setCurrentUser(null);
    setFlowMessages([]);
    setSubAgentLogs([]);
    setAuthState('unauthenticated');
  }, []);

  const handleCreateUser = useCallback(
    async (input: {
      name: string;
      email: string;
      password: string;
      role: TeamUser['role'];
      phone?: string;
    }): Promise<TeamUser> => {
      const created = await createUserApi(input);
      setCrmState((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          users: [...prev.settings.users, created],
        },
      }));
      return created;
    },
    []
  );

  const handleUpdateUserRole = useCallback(
    async (id: string, role: TeamUser['role']): Promise<void> => {
      const updated = await updateUserRoleApi(id, role);
      setCrmState((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          users: prev.settings.users.map((u) => (u.id === id ? updated : u)),
        },
      }));
    },
    []
  );

  const handleUpdateUserPhone = useCallback(async (id: string, phone: string): Promise<void> => {
    const updated = await updateUserPhoneApi(id, phone);
    setCurrentUser((prev) => (prev && prev.id === id ? updated : prev));
    setCrmState((prev) => ({
      ...prev,
      profile:
        currentUser?.id === id
          ? { ...prev.profile, phone: updated.phone ?? '' }
          : prev.profile,
      settings: {
        ...prev.settings,
        users: prev.settings.users.map((u) => (u.id === id ? updated : u)),
      },
    }));
  }, [currentUser?.id]);

  const handleDeleteUser = useCallback(async (id: string): Promise<void> => {
    await deleteUserApi(id);
    setCrmState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        users: prev.settings.users.filter((u) => u.id !== id),
      },
    }));
  }, []);

  const handleUpdateSettings = useCallback(
    (updater: (prev: CrmSettings) => CrmSettings) => {
      setCrmState((prev) => ({ ...prev, settings: updater(prev.settings) }));
    },
    []
  );

  const activeEntity: EntityPageId | null =
    activePage !== 'home' && activePage !== 'dashboard' ? activePage : null;

  const activeFilters = activeEntity ? filtersByEntity[activeEntity] ?? {} : {};
  const activeSort = activeEntity ? sortByEntity[activeEntity] ?? DEFAULT_SORT : DEFAULT_SORT;
  const activeGroup = activeEntity ? groupByEntity[activeEntity] ?? '' : '';

  const entitySavedViews = activeEntity
    ? crmState.settings.customViews.filter((v) => v.entity === activeEntity)
    : [];

  const unreadCount = crmState.notifications.filter((n) => !n.read).length;

  if (authState === 'checking') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#fafafa] text-[14px] text-[#737373]">
        Loading CRM workspace…
      </main>
    );
  }

  if (authState === 'unauthenticated') {
    return <AuthGate needsSetup={needsSetup} onAuthenticated={handleAuthenticated} />;
  }

  return (
    <div
      data-db-status={dbStatus}
      className="flex h-dvh w-full overflow-hidden bg-white text-[#171717]"
    >
      <Sidebar
        activePage={activePage}
        brandName={crmState.settings.brandName}
        brandLogoDataUrl={crmState.settings.brandLogoDataUrl}
        appMenu={crmState.settings.appMenu}
        profile={crmState.profile}
        theme={crmState.settings.theme}
        presence={crmState.settings.userPresence}
        canResetWorkspace={currentUser?.role !== 'Worker'}
        collapsed={sidebarCollapsed}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
        unreadNotifications={unreadCount}
        isNotificationsOpen={notificationsOpen}
        isFlowOpen={flowOpen}
        onNavigate={(page) => {
          setActivePage(page);
          setActiveCustomViewId(null);
          setNotificationsOpen(false);
          setMobileNavOpen(false);
        }}
        onToggleCollapse={() => setSidebarCollapsed((p) => !p)}
        onOpenSearch={() => {
          setSearchOpen(true);
          setMobileNavOpen(false);
        }}
        onToggleNotifications={() => {
          setNotificationsOpen((p) => !p);
          setMobileNavOpen(false);
        }}
        onToggleFlow={() => {
          setFlowOpen((p) => !p);
          setMobileNavOpen(false);
        }}
        onOpenSettings={(tab = 'preferences') => {
          setSettingsModalTab(tab);
          setMobileNavOpen(false);
        }}
        onChangeTheme={(theme) => handleUpdateSettings((prev) => ({ ...prev, theme }))}
        onChangePresence={(userPresence) =>
          handleUpdateSettings((prev) => ({ ...prev, userPresence }))
        }
        onResetWorkspace={() => {
          setCrmState((prev) => createEmptyState(prev.profile, prev.settings));
          handleClearFlowChat();
          setMobileNavOpen(false);
        }}
        onSignOut={authState === 'authenticated' ? handleSignOut : undefined}
        onOpenDocumentation={() => {
          setInfoModal('documentation');
          setMobileNavOpen(false);
        }}
        onOpenAbout={() => {
          setInfoModal('about');
          setMobileNavOpen(false);
        }}
        onOpenCloud={() => {
          setInfoModal('cloud');
          setMobileNavOpen(false);
        }}
      />

      <main className="flex min-w-0 flex-1 flex-col overflow-hidden bg-white">
        <TopHeader
          page={activePage}
          viewMode={currentViewMode}
          savedViews={entitySavedViews}
          activeCustomViewId={activeCustomViewId}
          editMode={activePage === 'home' ? homeEditMode : dashboardEditMode}
          onOpenMobileMenu={() => setMobileNavOpen(true)}
          onChangeViewMode={handleChangeViewMode}
          onApplyCustomView={(view: CustomView) => {
            setActiveCustomViewId(view.id);
            setViewModeByPage((prev) => ({ ...prev, [view.entity]: view.viewMode }));
            setFiltersByEntity((prev) => ({ ...prev, [view.entity]: view.filters }));
            setSortByEntity((prev) => ({
              ...prev,
              [view.entity]: { field: view.sortField, direction: view.sortDirection },
            }));
            setGroupByEntity((prev) => ({ ...prev, [view.entity]: view.groupField }));
          }}
          onCreateClick={() => {
            if (activeEntity) {
              setRecordModal({ entity: activeEntity });
            }
          }}
          onCreateViewClick={() => setInfoModal('create-view')}
          onRefreshDashboard={() => setDashboardRefreshTick((t) => t + 1)}
          onEditLayoutClick={() => {
            if (activePage === 'home') setHomeEditMode((p) => !p);
            if (activePage === 'dashboard') setDashboardEditMode((p) => !p);
          }}
          onInstallInsightsClick={() =>
            handleUpdateSettings((prev) => ({ ...prev, insightsInstalled: true }))
          }
          onOpenDashboardSettings={() => setSettingsModalTab('dashboard')}
        />

        {activePage === 'home' && (
          <HomeView
            crmState={crmState}
            flowMessages={flowMessages}
            editMode={homeEditMode}
            onAskFlow={(prompt) => {
              setFlowConsent('accepted');
              setFlowOpen(true);
              handleSendFlowMessage(prompt);
            }}
            onOpenFlowDrawer={() => setFlowOpen(true)}
            onClearFlowChats={handleClearFlowChat}
            onSelectRecord={(entity, record) => setDetailModal({ entity, record })}
            onToggleWidget={(widget) =>
              handleUpdateSettings((prev) => ({
                ...prev,
                showHomeWidgets: {
                  ...prev.showHomeWidgets,
                  [widget]: !prev.showHomeWidgets[widget],
                },
              }))
            }
          />
        )}

        {activePage === 'dashboard' && (
          <DashboardView
            crmState={crmState}
            insightsInstalled={crmState.settings.insightsInstalled}
            editMode={dashboardEditMode}
            refreshTick={dashboardRefreshTick}
            onNavigate={setActivePage}
            onInstallInsights={() =>
              handleUpdateSettings((prev) => ({ ...prev, insightsInstalled: true }))
            }
          />
        )}

        {activeEntity && (
          <EntityListView
            key={activeEntity}
            entity={activeEntity}
            crmState={crmState}
            viewMode={currentViewMode}
            filters={activeFilters}
            sortConfig={activeSort}
            groupField={activeGroup}
            onChangeFilters={(next) =>
              setFiltersByEntity((prev) => ({ ...prev, [activeEntity]: next }))
            }
            onChangeSort={(cfg) =>
              setSortByEntity((prev) => ({ ...prev, [activeEntity]: cfg }))
            }
            onChangeGroupField={(field) =>
              setGroupByEntity((prev) => ({ ...prev, [activeEntity]: field }))
            }
            onCreateClick={(defaultStatus) =>
              setRecordModal({ entity: activeEntity, defaultStatus })
            }
            onImportClick={() => setInfoModal('import')}
            onDocumentationClick={() => setInfoModal('documentation')}
            onSelectRecord={(entity, record) => setDetailModal({ entity, record })}
            onDeleteRecords={handleDeleteRecords}
            onMoveRecordStage={handleMoveRecordStage}
          />
        )}
      </main>

      <FlowDrawer
        open={flowOpen}
        profile={crmState.profile}
        consentStatus={flowConsent}
        messages={flowMessages}
        subAgentLogs={subAgentLogs}
        aiConfig={aiConfig}
        onChangeConsent={setFlowConsent}
        onChangeAiConfig={handleChangeAiConfig}
        onClearAiConfig={handleClearAiConfig}
        onSendMessage={handleSendFlowMessage}
        onClearMessages={handleClearFlowChat}
        onClose={() => setFlowOpen(false)}
      />

      <NotificationsDrawer
        open={notificationsOpen}
        sidebarCollapsed={sidebarCollapsed}
        notifications={crmState.notifications}
        onClose={() => setNotificationsOpen(false)}
        onMarkAllRead={() =>
          setCrmState((prev) => ({
            ...prev,
            notifications: prev.notifications.map((n) => ({ ...n, read: true })),
          }))
        }
        onMarkRead={(id) =>
          setCrmState((prev) => ({
            ...prev,
            notifications: prev.notifications.map((n) =>
              n.id === id ? { ...n, read: true } : n
            ),
          }))
        }
      />

      {searchOpen && (
        <SearchCommandModal
          open={searchOpen}
          activePage={activePage}
          crmState={crmState}
          onClose={() => setSearchOpen(false)}
          onNavigate={(page) => setActivePage(page)}
          onSelectRecord={(entity, record) => setDetailModal({ entity, record })}
          onCreateEntity={(entity) => {
            setActivePage(entity);
            setRecordModal({ entity });
          }}
          onSwitchViewAction={() => {
            if (activeEntity && activeEntity !== 'notes') {
              handleChangeViewMode(currentViewMode === 'list' ? 'kanban' : 'list');
            }
          }}
          onFilterListAction={() => {
            if (!activeEntity) {
              setActivePage('leads');
            }
            setTimeout(() => {
              const input = document.querySelector<HTMLInputElement>('[data-crm-filter-input]');
              input?.focus();
            }, 40);
          }}
          onRefreshListAction={() => setDashboardRefreshTick((t) => t + 1)}
          onOpenSettings={() => setSettingsModalTab('preferences')}
        />
      )}

      {recordModal && (
        <CreateRecordModal
          key={`${recordModal.entity}-${recordModal.initialRecord?.id ?? 'new'}-${recordModal.defaultStatus ?? ''}`}
          entity={recordModal.entity}
          profile={crmState.profile}
          settings={crmState.settings}
          defaultStatus={recordModal.defaultStatus}
          prefill={recordModal.prefill}
          initialRecord={recordModal.initialRecord}
          onClose={() => setRecordModal(null)}
          onSave={handleSaveRecord}
        />
      )}

      <RecordDetailModal
        detail={detailModal}
        crmState={crmState}
        onClose={() => setDetailModal(null)}
        onEdit={(entity, record) =>
          setRecordModal({ entity, initialRecord: record })
        }
        onInlineUpdate={(entity, updated) => {
          handleSaveRecord(entity, updated, true);
          setDetailModal({ entity, record: updated });
        }}
        onCreateDealForRecord={(opts) =>
          setRecordModal({
            entity: 'deals',
            prefill: {
              title: opts.title,
              organization: opts.organization,
              primaryEmail: opts.primaryEmail,
            },
          })
        }
        onDelete={(entity, id) => handleDeleteRecords(entity, [id])}
        onConvertLead={handleConvertLead}
        onEnrichRecord={handleEnrichRecord}
        onQuickCall={handleQuickCall}
        onWhatsAppFollowUp={handleWhatsAppFollowUp}
        onSendEmail={handleSendEmail}
        onToggleTaskDone={handleToggleTaskDone}
      />

      {settingsModalTab && (
        <SettingsModal
          key={settingsModalTab}
          initialTab={settingsModalTab}
          crmState={crmState}
          currentUser={currentUser}
          onClose={() => setSettingsModalTab(null)}
          onUpdateProfile={handleUpdateProfile}
          onUpdateSettings={handleUpdateSettings}
          onRestoreWorkspace={(nextState) => setCrmState(nextState)}
          onClearWorkspace={() => {
            setCrmState((prev) => createEmptyState(prev.profile, prev.settings));
            handleClearFlowChat();
          }}
          onCreateUser={authState === 'authenticated' ? handleCreateUser : undefined}
          onUpdateUserRole={authState === 'authenticated' ? handleUpdateUserRole : undefined}
          onUpdateUserPhone={authState === 'authenticated' ? handleUpdateUserPhone : undefined}
          onDeleteUser={authState === 'authenticated' ? handleDeleteUser : undefined}
          onSyncLeadSource={handleSyncLeadSource}
          onSubmitWebForm={handleSubmitWebForm}
          onRunWorkflowTest={handleRunWorkflowTest}
          onSyncErpNext={handleSyncErpNext}
          onTestCall={(provider) =>
            handleSaveRecord(
              'call-logs',
              {
                id: `call-logs-test-${Date.now()}`,
                subject: `Test call (${provider})`,
                telephonyMedium: provider,
                type: 'Outgoing',
                status: 'Completed',
                duration: '01m 00s',
                fromNumber: '+213 555 0100',
                toNumber: '+213 555 0199',
                note: `Verified ${provider} connection`,
                lastModified: formatTimestamp(crmState.settings.timezone),
              },
              false
            )
          }
        />
      )}

      {infoModal && (
        <InfoModal
          key={infoModal}
          modal={infoModal}
          activeEntity={activeEntity}
          currentViewState={
            activeEntity
              ? {
                  viewMode: currentViewMode,
                  filters: activeFilters,
                  sortField: activeSort.field,
                  sortDirection: activeSort.direction,
                  groupField: activeGroup,
                }
              : undefined
          }
          crmState={crmState}
          dbStatus={dbStatus}
          onClose={() => setInfoModal(null)}
          onImportRecords={handleImportRecords}
          onRestoreWorkspace={(nextState) => setCrmState(nextState)}
          onSaveCustomView={(view) => {
            handleUpdateSettings((prev) => ({
              ...prev,
              customViews: [...prev.customViews, view],
            }));
            setActiveCustomViewId(view.id);
          }}
          onDeleteCustomView={(id) =>
            handleUpdateSettings((prev) => ({
              ...prev,
              customViews: prev.customViews.filter((v) => v.id !== id),
            }))
          }
          onUpdateCloud={(cloud) =>
            handleUpdateSettings((prev) => ({ ...prev, cloudAccount: cloud }))
          }
        />
      )}
    </div>
  );
}

export default App;
