import { useCallback, useEffect, useState } from 'react';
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
import { APP_CONFIG, type UserProfile } from './config/appConfig';
import { createEmptyState, DEFAULT_SETTINGS, INITIAL_CRM_STATE } from './data/initialData';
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
  ViewMode,
} from './types/crm';
import {
  applyCrmRulesOnSave,
  convertLeadToDeal,
  enrichRecordFields,
  formatTimestamp,
} from './utils/crmEngine';
import { createAssistantReply } from './utils/flowAssistant';
import { DashboardView } from './views/DashboardView';
import { EntityListView } from './views/EntityListView';
import { HomeView } from './views/HomeView';

function loadInitialState(): CrmState {
  try {
    const raw = localStorage.getItem(APP_CONFIG.storageKey);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CrmState>;
      const profile = parsed.profile ?? APP_CONFIG.defaultUser;
      return {
        ...INITIAL_CRM_STATE,
        ...parsed,
        profile,
        settings: {
          ...DEFAULT_SETTINGS,
          ...(parsed.settings ?? {}),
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
  } catch {
    // ignore storage errors
  }
  return INITIAL_CRM_STATE;
}

const DEFAULT_SORT: SortConfig = { field: 'lastModified', direction: 'asc' };

export function App() {
  const [crmState, setCrmState] = useState<CrmState>(loadInitialState);
  const [activePage, setActivePage] = useState<PageId>('home');
  const [viewModeByPage, setViewModeByPage] = useState<Partial<Record<PageId, ViewMode>>>({});
  const [filtersByEntity, setFiltersByEntity] = useState<
    Partial<Record<EntityPageId, Record<string, string>>>
  >({});
  const [sortByEntity, setSortByEntity] = useState<Partial<Record<EntityPageId, SortConfig>>>({});
  const [groupByEntity, setGroupByEntity] = useState<Partial<Record<EntityPageId, string>>>({});
  const [activeCustomViewId, setActiveCustomViewId] = useState<string | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [flowOpen, setFlowOpen] = useState(false);
  const [flowConsent, setFlowConsent] = useState<'pending' | 'accepted' | 'rejected'>('pending');
  const [flowMessages, setFlowMessages] = useState<FlowMessage[]>([]);

  const [recordModal, setRecordModal] = useState<{
    entity: EntityPageId;
    defaultStatus?: string;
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

  useEffect(() => {
    try {
      localStorage.setItem(APP_CONFIG.storageKey, JSON.stringify(crmState));
    } catch {
      // ignore storage errors
    }
  }, [crmState]);

  useEffect(() => {
    const applyThemeAndBrand = () => {
      const mode = crmState.settings.theme;
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const isDark = mode === 'dark' || (mode === 'system' && prefersDark);
      document.documentElement.classList.toggle('dark', isDark);
      document.documentElement.style.setProperty(
        '--crm-accent',
        crmState.settings.accentColor || '#171717'
      );
      const isRtl = crmState.settings.language === 'Arabic';
      document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
    };
    applyThemeAndBrand();
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', applyThemeAndBrand);
    return () => mq.removeEventListener('change', applyThemeAndBrand);
  }, [crmState.settings.theme, crmState.settings.accentColor, crmState.settings.language]);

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

  const handleSendFlowMessage = useCallback(
    (text: string) => {
      const now = formatTimestamp(crmState.settings.timezone);
      const userMsg: FlowMessage = {
        id: `msg-u-${Date.now()}`,
        role: 'user',
        content: text,
        timestamp: now,
      };
      const assistantMsg: FlowMessage = {
        id: `msg-a-${Date.now() + 1}`,
        role: 'assistant',
        content: createAssistantReply(text, crmState),
        timestamp: now,
      };
      setFlowMessages((prev) => [...prev, userMsg, assistantMsg]);
    },
    [crmState]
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
      let updatedFields: string[] = [];
      setCrmState((prev) => {
        const stamp = formatTimestamp(prev.settings.timezone);
        const list =
          entity === 'leads'
            ? prev.leads
            : entity === 'deals'
              ? prev.deals
              : prev.organizations;
        const target = list.find((r) => r.id === id);
        if (!target) return prev;
        const res = enrichRecordFields(entity, target, prev.settings);
        updatedFields = res.fieldsUpdated;
        if (updatedFields.length === 0) return prev;

        const nextRecord = { ...res.updated, lastModified: stamp };
        if (detailModal?.record.id === id) {
          setDetailModal({ entity, record: nextRecord });
        }
        return {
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
              description: `Updated ${updatedFields.join(', ')}.`,
              category: (entity === 'deals' ? 'Deals' : 'Leads') as 'Deals' | 'Leads',
              read: false,
              timestamp: stamp,
            },
            ...prev.notifications,
          ].slice(0, 60),
        };
      });
      return updatedFields;
    },
    [detailModal]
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
        fromNumber: '+1 415 555 0100',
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

  const handleUpdateProfile = useCallback((profile: UserProfile) => {
    setCrmState((prev) => ({ ...prev, profile }));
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

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-white text-[#171717]">
      <Sidebar
        activePage={activePage}
        brandName={crmState.settings.brandName}
        appMenu={crmState.settings.appMenu}
        profile={crmState.profile}
        collapsed={sidebarCollapsed}
        unreadNotifications={unreadCount}
        isNotificationsOpen={notificationsOpen}
        isFlowOpen={flowOpen}
        onNavigate={(page) => {
          setActivePage(page);
          setActiveCustomViewId(null);
          setNotificationsOpen(false);
        }}
        onToggleCollapse={() => setSidebarCollapsed((p) => !p)}
        onOpenSearch={() => setSearchOpen(true)}
        onToggleNotifications={() => setNotificationsOpen((p) => !p)}
        onToggleFlow={() => setFlowOpen((p) => !p)}
        onOpenSettings={(tab = 'preferences') => setSettingsModalTab(tab)}
        onOpenDocumentation={() => setInfoModal('documentation')}
        onOpenAbout={() => setInfoModal('about')}
        onOpenCloud={() => setInfoModal('cloud')}
      />

      <main className="flex min-w-0 flex-1 flex-col overflow-hidden bg-white">
        <TopHeader
          page={activePage}
          viewMode={currentViewMode}
          savedViews={entitySavedViews}
          activeCustomViewId={activeCustomViewId}
          editMode={activePage === 'home' ? homeEditMode : dashboardEditMode}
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
            editMode={homeEditMode}
            onAskFlow={(prompt) => {
              setFlowConsent('accepted');
              setFlowOpen(true);
              handleSendFlowMessage(prompt);
            }}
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
        onChangeConsent={setFlowConsent}
        onSendMessage={handleSendFlowMessage}
        onClearMessages={() => setFlowMessages([])}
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
          initialRecord={recordModal.initialRecord}
          onClose={() => setRecordModal(null)}
          onSave={handleSaveRecord}
        />
      )}

      <RecordDetailModal
        detail={detailModal}
        settings={crmState.settings}
        onClose={() => setDetailModal(null)}
        onEdit={(entity, record) =>
          setRecordModal({ entity, initialRecord: record })
        }
        onDelete={(entity, id) => handleDeleteRecords(entity, [id])}
        onConvertLead={handleConvertLead}
        onEnrichRecord={handleEnrichRecord}
        onQuickCall={handleQuickCall}
        onSendEmail={handleSendEmail}
        onToggleTaskDone={handleToggleTaskDone}
      />

      {settingsModalTab && (
        <SettingsModal
          key={settingsModalTab}
          initialTab={settingsModalTab}
          crmState={crmState}
          onClose={() => setSettingsModalTab(null)}
          onUpdateProfile={handleUpdateProfile}
          onUpdateSettings={handleUpdateSettings}
          onRestoreWorkspace={(nextState) => setCrmState(nextState)}
          onClearWorkspace={() =>
            setCrmState((prev) => createEmptyState(prev.profile, prev.settings))
          }
          onSyncLeadSource={handleSyncLeadSource}
          onSubmitWebForm={handleSubmitWebForm}
          onRunWorkflowTest={handleRunWorkflowTest}
          onSyncErpNext={handleSyncErpNext}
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
