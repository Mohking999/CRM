import { useState } from 'react';
import {
  AlertTriangle,
  ArrowUp,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  Flame,
  History,
  MapPin,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { figmaAssets } from '../assets/figma';
import type { AnyCrmRecord } from '../components/EntityModals';
import type { CrmSettings, CrmState, EntityPageId, FlowMessage } from '../types/crm';
import { formatMoney, isWithinDateRange } from '../utils/crmEngine';
import { computeWorkspaceIntelligence } from '../utils/crmIntelligence';

interface HomeViewProps {
  crmState: CrmState;
  flowMessages: FlowMessage[];
  editMode: boolean;
  onAskFlow: (prompt: string) => void;
  onOpenFlowDrawer: () => void;
  onClearFlowChats?: () => void;
  onSelectRecord: (entity: EntityPageId, record: AnyCrmRecord) => void;
  onToggleWidget: (widget: keyof CrmSettings['showHomeWidgets']) => void;
}

const BRIEF_SCOPES = ['Leads & Deals', 'Tasks', 'All Activity'] as const;
const PERIODS = ['Last month', 'Last 7 days', 'Last 30 days', 'This quarter'] as const;

export function HomeView({
  crmState,
  flowMessages,
  editMode,
  onAskFlow,
  onOpenFlowDrawer,
  onClearFlowChats,
  onSelectRecord,
  onToggleWidget,
}: HomeViewProps) {
  const [flowQuery, setFlowQuery] = useState('');
  const [chatsOpen, setChatsOpen] = useState(false);
  const [chatFilter, setChatFilter] = useState('');
  const [briefMode, setBriefMode] = useState<'team' | 'for-you'>('for-you');
  const [briefScope, setBriefScope] = useState<(typeof BRIEF_SCOPES)[number]>('Leads & Deals');
  const [scopeOpen, setScopeOpen] = useState(false);

  const [workloadPeriod, setWorkloadPeriod] = useState<(typeof PERIODS)[number]>('Last month');
  const [workloadPeriodOpen, setWorkloadPeriodOpen] = useState(false);
  const [workloadFilter, setWorkloadFilter] = useState<'all' | 'leads' | 'deals'>('all');
  const [workloadFilterOpen, setWorkloadFilterOpen] = useState(false);

  const [wonPeriod, setWonPeriod] = useState<(typeof PERIODS)[number]>('Last month');
  const [wonPeriodOpen, setWonPeriodOpen] = useState(false);
  const [forecastingEnabled, setForecastingEnabled] = useState(
    crmState.settings.dashboardConfig.enableForecasting
  );

  const { settings, profile } = crmState;
  const currency = settings.currency;
  const widgets = settings.showHomeWidgets;

  const scopedLeads =
    briefMode === 'for-you'
      ? crmState.leads.filter((l) => !l.owner || l.owner === profile.name)
      : crmState.leads;
  const scopedDeals =
    briefMode === 'for-you'
      ? crmState.deals.filter((d) => !d.owner || d.owner === profile.name)
      : crmState.deals;
  const scopedTasks =
    briefMode === 'for-you'
      ? crmState.tasks.filter((t) => !t.assignedTo || t.assignedTo === profile.name)
      : crmState.tasks;

  const briefLeads = briefScope === 'Tasks' ? [] : scopedLeads.slice(0, 3);
  const briefDeals = briefScope === 'Tasks' ? [] : scopedDeals.slice(0, 3);
  const briefTasks = briefScope === 'Leads & Deals' ? [] : scopedTasks.slice(0, 3);
  const briefCount = briefLeads.length + briefDeals.length + briefTasks.length;

  const periodRangeMap: Record<(typeof PERIODS)[number], string> = {
    'Last 7 days': 'Last 7 Days',
    'Last 30 days': 'Last 30 Days',
    'Last month': 'Last 30 Days',
    'This quarter': 'Last 90 Days',
  };

  const periodLeads = crmState.leads.filter((l) =>
    isWithinDateRange(l.createdAt, periodRangeMap[workloadPeriod])
  );
  const periodDeals = crmState.deals.filter((d) =>
    isWithinDateRange(d.createdAt, periodRangeMap[workloadPeriod])
  );

  const wonDeals = crmState.deals.filter(
    (d) => d.status === 'Won' && isWithinDateRange(d.createdAt, periodRangeMap[wonPeriod])
  );
  const wonRevenue = wonDeals.reduce((sum, d) => sum + d.amount, 0);
  const expectedRevenue = crmState.deals
    .filter((d) => d.status !== 'Lost')
    .reduce((sum, d) => sum + Math.round((d.amount * d.probability) / 100), 0);

  const intelligence = computeWorkspaceIntelligence(crmState);

  const workloadTotal =
    (workloadFilter === 'deals' ? 0 : periodLeads.length) +
    (workloadFilter === 'leads' ? 0 : periodDeals.length);

  const handlePromptSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!flowQuery.trim()) return;
    onAskFlow(flowQuery.trim());
    setFlowQuery('');
  };

  const greetingMap: Record<string, string> = {
    French: 'Bonsoir',
    Spanish: 'Buenas tardes',
    German: 'Guten Abend',
    Arabic: 'مساء الخير',
  };
  const greetingPrefix = greetingMap[settings.language] ?? 'Good evening';

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-6 px-4 pb-10 pt-5 sm:gap-[40px] sm:px-[24px] sm:pb-[48px] sm:pt-[36px]">
        {/* Greeting */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col gap-[8px]">
            <h1 className="text-[18px] font-semibold leading-[18px] tracking-[0.18px] text-[#0f0f0f]">
              {greetingPrefix}, {profile.shortName}
            </h1>
            <p className="text-[14px] leading-[21px] tracking-[0.28px] text-[#525252]">
              {crmState.tasks.length === 0 && crmState.leads.length === 0
                ? 'Nothing needs you today'
                : `${crmState.leads.length} lead(s), ${crmState.deals.length} deal(s), and ${crmState.tasks.length} task(s) in your workspace`}
            </p>
          </div>

          {editMode && (
            <div className="flex flex-wrap items-center gap-2 rounded-[10px] border border-dashed border-[#171717] bg-[#fafafa] px-3 py-2 text-[12px]">
              <span className="font-medium text-[#171717]">Widgets:</span>
              {(
                [
                  ['brief', 'Brief'],
                  ['workload', 'Workload'],
                  ['won', 'Won'],
                  ['forecast', 'Forecast'],
                ] as const
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => onToggleWidget(k)}
                  className={`rounded-[6px] px-2 py-1 text-[12px] font-medium ${
                    widgets[k]
                      ? 'btn-accent text-white'
                      : 'bg-[#ededed] text-[#7c7c7c]'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Form - Ask Flow */}
        <form
          onSubmit={handlePromptSubmit}
          className="flex w-full flex-col gap-[10px] rounded-[8px] border border-[#e2e2e2] bg-white p-[12px]"
        >
          <textarea
            rows={3}
            value={flowQuery}
            onChange={(e) => setFlowQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                if (flowQuery.trim()) {
                  onAskFlow(flowQuery.trim());
                  setFlowQuery('');
                }
              }
            }}
            placeholder="What do you want to get done? For example: who on my team needs help this week"
            className="h-[71px] w-full resize-none bg-transparent p-[4px] text-[14px] leading-[21px] tracking-[0.28px] text-[#171717] placeholder:text-[#999999] focus:outline-none"
          />
          <div className="flex flex-wrap items-end justify-between gap-[10px]">
            <div className="flex flex-wrap items-center gap-[8px]">
              {[
                'Who on my team is behind on replies?',
                "Summarise this week's pipeline",
                'Which deals have stalled?',
              ].map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => onAskFlow(chip)}
                  className="flex h-[28px] items-center gap-[8px] rounded-[8px] bg-[#f3f3f3] px-[8px] text-[14px] tracking-[0.28px] text-[#171717] transition-colors hover:bg-[#e8e8e8]"
                >
                  <Sparkles className="size-[14px] text-[#171717]" strokeWidth={1.75} />
                  <span>{chip}</span>
                </button>
              ))}
            </div>
            <div className="relative flex items-center gap-[6px]">
              <button
                type="button"
                title="Chats"
                onClick={() => setChatsOpen((prev) => !prev)}
                className="flex size-[28px] shrink-0 items-center justify-center rounded-[8px] text-[#525252] transition-colors hover:bg-[#f3f3f3] hover:text-[#171717]"
              >
                <History className="size-[15px]" strokeWidth={1.75} />
              </button>
              <button
                type="submit"
                title="Send to AI Assistant"
                className={`flex size-[28px] shrink-0 items-center justify-center rounded-[8px] transition-colors ${
                  flowQuery.trim()
                    ? 'btn-accent text-white'
                    : 'bg-[#f3f3f3] text-[#999999]'
                }`}
              >
                <ArrowUp className="size-[15px]" strokeWidth={2} />
              </button>
              {chatsOpen && (
                <div className="shadow-menu-popover absolute right-0 top-[34px] z-30 w-[260px] rounded-[12px] bg-white p-[8px]">
                  <input
                    type="text"
                    value={chatFilter}
                    onChange={(e) => setChatFilter(e.target.value)}
                    placeholder="Search chats..."
                    className="mb-2 h-[28px] w-full rounded-[6px] border border-[#e2e2e2] px-2 text-[12px] text-[#171717] focus:outline-none"
                  />
                  <div className="max-h-[160px] overflow-y-auto">
                    {flowMessages.filter(
                      (m) =>
                        m.role === 'user' &&
                        m.content.toLowerCase().includes(chatFilter.toLowerCase())
                    ).length === 0 ? (
                      <p className="py-3 text-center text-[12px] text-[#7c7c7c]">
                        No previous AI chats yet.
                      </p>
                    ) : (
                      flowMessages
                        .filter(
                          (m) =>
                            m.role === 'user' &&
                            m.content.toLowerCase().includes(chatFilter.toLowerCase())
                        )
                        .slice(-8)
                        .reverse()
                        .map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              setChatsOpen(false);
                              onOpenFlowDrawer();
                            }}
                            className="flex w-full flex-col rounded-[6px] px-2 py-1.5 text-left hover:bg-[#f3f3f3]"
                          >
                            <span className="truncate text-[12px] font-medium text-[#171717]">
                              {m.content}
                            </span>
                            <span className="text-[10px] text-[#999999]">{m.timestamp}</span>
                          </button>
                        ))
                    )}
                  </div>
                  {flowMessages.length > 0 && onClearFlowChats && (
                    <button
                      type="button"
                      onClick={() => {
                        onClearFlowChats();
                        setChatsOpen(false);
                      }}
                      className="mt-2 w-full rounded-[6px] border border-[#ededed] px-2 py-1 text-center text-[12px] font-medium text-[#525252] hover:bg-[#f5f5f5] hover:text-[#171717]"
                    >
                      Clear all chats
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </form>

        {/* Section - Today's brief */}
        {widgets.brief && (
          <section className="flex flex-col gap-[12px]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="relative flex items-center gap-2">
                <h2 className="text-[17px] font-semibold leading-[22.95px] tracking-[0.255px] text-[#0f0f0f]">
                  Today's brief
                </h2>
                <span className="text-[14px] leading-[18.9px] tracking-[0.28px] text-[#7c7c7c]">
                  on
                </span>
                <button
                  type="button"
                  onClick={() => setScopeOpen((prev) => !prev)}
                  className="flex items-center gap-[2px] rounded-[6px] px-1 py-0.5 text-[14px] leading-[18.9px] tracking-[0.28px] text-[#383838] hover:bg-[#f3f3f3]"
                >
                  <span>{briefScope}</span>
                  <ChevronDown className="size-[12px] text-[#383838]" />
                </button>
                {scopeOpen && (
                  <div className="shadow-menu-popover absolute left-[128px] top-[28px] z-20 w-[160px] rounded-[12px] bg-white p-[6px]">
                    {BRIEF_SCOPES.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => {
                          setBriefScope(s);
                          setScopeOpen(false);
                        }}
                        className={`flex w-full items-center rounded-[8px] px-2 py-1.5 text-left text-[13px] ${
                          briefScope === s
                            ? 'bg-[#ededed] text-[#171717]'
                            : 'text-[#525252] hover:bg-[#f5f5f5]'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex h-[28px] items-center rounded-[8px] bg-[#f3f3f3] p-[1px]">
                <button
                  type="button"
                  onClick={() => setBriefMode('team')}
                  className={`h-[26px] rounded-[7px] px-[8px] text-[13px] tracking-[0.26px] transition-all ${
                    briefMode === 'team'
                      ? 'bg-white text-[#171717] shadow-segmented-thumb'
                      : 'text-[#7c7c7c] hover:text-[#171717]'
                  }`}
                >
                  Team
                </button>
                <button
                  type="button"
                  onClick={() => setBriefMode('for-you')}
                  className={`h-[26px] rounded-[7px] px-[8px] text-[13px] tracking-[0.26px] transition-all ${
                    briefMode === 'for-you'
                      ? 'bg-white text-[#171717] shadow-segmented-thumb'
                      : 'text-[#7c7c7c] hover:text-[#171717]'
                  }`}
                >
                  For you
                </button>
              </div>
            </div>

            <div
              className={`flex min-h-[180px] w-full flex-col rounded-[8px] border bg-white p-[24px] ${
                editMode ? 'border-dashed border-[#171717]' : 'border-[#e2e2e2]'
              }`}
            >
              {briefCount === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-[12px] text-center">
                  <div className="flex size-[32px] items-center justify-center rounded-full bg-[#f3f3f3]">
                    <CheckCircle2 className="size-[16px] text-[#383838]" strokeWidth={1.75} />
                  </div>
                  <div className="flex flex-col gap-[4px]">
                    <p className="text-[14px] font-medium leading-[18.9px] tracking-[0.21px] text-[#0f0f0f]">
                      You're all caught up
                    </p>
                    <p className="text-[13px] leading-[19.5px] tracking-[0.195px] text-[#525252]">
                      New replies and follow-ups for {briefMode === 'for-you' ? profile.shortName : 'your team'} will show up here.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  {briefLeads.map((lead) => (
                    <button
                      key={lead.id}
                      type="button"
                      onClick={() => onSelectRecord('leads', lead)}
                      className="flex flex-col gap-1 rounded-[8px] border border-[#ededed] bg-[#fafafa] p-3 text-left hover:bg-[#f3f3f3]"
                    >
                      <span className="text-[11px] font-medium uppercase text-[#7c7c7c]">
                        Lead · {lead.status}
                      </span>
                      <span className="text-[14px] font-medium text-[#0f0f0f]">
                        {lead.fullName}
                      </span>
                      <span className="text-[12px] text-[#525252]">
                        {lead.organization || lead.email || lead.owner}
                      </span>
                    </button>
                  ))}
                  {briefDeals.map((deal) => (
                    <button
                      key={deal.id}
                      type="button"
                      onClick={() => onSelectRecord('deals', deal)}
                      className="flex flex-col gap-1 rounded-[8px] border border-[#ededed] bg-[#fafafa] p-3 text-left hover:bg-[#f3f3f3]"
                    >
                      <span className="text-[11px] font-medium uppercase text-[#7c7c7c]">
                        Deal · {deal.status}
                      </span>
                      <span className="text-[14px] font-medium text-[#0f0f0f]">{deal.title}</span>
                      <span className="text-[12px] text-[#525252]">
                        {formatMoney(deal.amount, currency)} · {deal.probability}%
                      </span>
                    </button>
                  ))}
                  {briefTasks.map((task) => (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => onSelectRecord('tasks', task)}
                      className="flex flex-col gap-1 rounded-[8px] border border-[#ededed] bg-[#fafafa] p-3 text-left hover:bg-[#f3f3f3]"
                    >
                      <span className="text-[11px] font-medium uppercase text-[#7c7c7c]">
                        Task · {task.priority}
                      </span>
                      <span className="text-[14px] font-medium text-[#0f0f0f]">{task.title}</span>
                      <span className="text-[12px] text-[#525252]">
                        Due {task.dueDate} · {task.assignedTo}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* Bottom 2-column metrics area */}
        <div className="grid grid-cols-1 gap-[16px] lg:grid-cols-[1fr_256px]">
          {/* Team workload */}
          {widgets.workload && (
            <section
              className={`flex min-h-[404px] flex-col overflow-hidden rounded-[8px] border bg-white ${
                editMode ? 'border-dashed border-[#171717]' : 'border-[#ededed]'
              }`}
            >
              <div className="flex items-start justify-between gap-[8px] p-[16px] pb-[12px]">
                <div className="flex flex-col gap-[4px]">
                  <h3 className="text-[17px] font-semibold leading-[22.95px] tracking-[0.255px] text-[#0f0f0f]">
                    Team workload
                  </h3>
                  <div className="relative flex items-center gap-[4px]">
                    <span className="text-[14px] leading-[18.9px] tracking-[0.28px] text-[#7c7c7c]">
                      Leads and deals created in
                    </span>
                    <button
                      type="button"
                      onClick={() => setWorkloadPeriodOpen((prev) => !prev)}
                      className="flex items-center gap-[2px] rounded-[6px] px-1 py-0.5 text-[14px] leading-[18.9px] tracking-[0.28px] text-[#383838] hover:bg-[#f3f3f3]"
                    >
                      <span>{workloadPeriod}</span>
                      <ChevronDown className="size-[12px] text-[#383838]" />
                    </button>
                    {workloadPeriodOpen && (
                      <div className="shadow-menu-popover absolute left-[172px] top-[24px] z-20 w-[150px] rounded-[12px] bg-white p-[6px]">
                        {PERIODS.map((p) => (
                          <button
                            key={p}
                            type="button"
                            onClick={() => {
                              setWorkloadPeriod(p);
                              setWorkloadPeriodOpen(false);
                            }}
                            className={`flex w-full rounded-[8px] px-2 py-1.5 text-left text-[13px] ${
                              workloadPeriod === p
                                ? 'bg-[#ededed] text-[#171717]'
                                : 'text-[#525252] hover:bg-[#f5f5f5]'
                            }`}
                          >
                            {p}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setWorkloadFilterOpen((prev) => !prev)}
                    className="flex h-[28px] items-center gap-[8px] rounded-[8px] border border-[#e2e2e2] bg-white px-[8px] text-[14px] tracking-[0.28px] text-[#171717] hover:bg-[#f8f8f8]"
                  >
                    <img alt="" src={figmaAssets.toolbar.filter} className="size-[16px]" />
                    <span>Filter</span>
                  </button>
                  {workloadFilterOpen && (
                    <div className="shadow-menu-popover absolute right-0 top-[34px] z-20 w-[140px] rounded-[12px] bg-white p-[6px]">
                      {[
                        { k: 'all', l: 'All activity' },
                        { k: 'leads', l: 'Leads only' },
                        { k: 'deals', l: 'Deals only' },
                      ].map((opt) => (
                        <button
                          key={opt.k}
                          type="button"
                          onClick={() => {
                            setWorkloadFilter(opt.k as typeof workloadFilter);
                            setWorkloadFilterOpen(false);
                          }}
                          className={`flex w-full rounded-[8px] px-2 py-1.5 text-left text-[13px] ${
                            workloadFilter === opt.k
                              ? 'bg-[#ededed] text-[#171717]'
                              : 'text-[#525252] hover:bg-[#f5f5f5]'
                          }`}
                        >
                          {opt.l}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {workloadTotal === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-[12px] px-[16px] pb-[40px] text-center">
                  <BarChart3 className="size-[30px] text-[#7c7c7c]" strokeWidth={1.5} />
                  <p className="text-[14px] leading-[21px] tracking-[0.28px] text-[#525252]">
                    No team activity in this period.
                  </p>
                </div>
              ) : (
                <div className="flex flex-1 flex-col justify-center gap-4 px-5 pb-6">
                  {settings.users.map((member) => {
                    const userLeads =
                      workloadFilter === 'deals'
                        ? 0
                        : periodLeads.filter((l) => l.owner === member.name).length;
                    const userDeals =
                      workloadFilter === 'leads'
                        ? 0
                        : periodDeals.filter((d) => d.owner === member.name).length;
                    const userTotal = userLeads + userDeals;
                    return (
                      <div key={member.id} className="flex flex-col gap-2">
                        <div className="flex items-center justify-between text-[13px] text-[#525252]">
                          <span>{member.name}</span>
                          <span className="font-medium text-[#0f0f0f]">
                            {userTotal} items ({userLeads}L / {userDeals}D)
                          </span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#f3f3f3]">
                          <div
                            className="btn-accent h-full rounded-full"
                            style={{
                              width: `${workloadTotal ? Math.round((userTotal / workloadTotal) * 100) : 0}%`,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* Right stacked cards */}
          <div className="flex flex-col gap-[16px]">
            {widgets.won && (
              <section
                className={`flex h-[194px] flex-col justify-between rounded-[8px] border bg-white px-[16px] py-[12px] ${
                  editMode ? 'border-dashed border-[#171717]' : 'border-[#ededed]'
                }`}
              >
                <div className="flex flex-col gap-[6px]">
                  <span className="text-[13px] leading-[17.55px] tracking-[0.26px] text-[#7c7c7c]">
                    Won by your team
                  </span>
                  <span className="text-[20px] font-semibold leading-[27px] tracking-[0.2px] text-[#0f0f0f]">
                    {formatMoney(wonRevenue, currency)}
                  </span>
                  <div className="relative flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setWonPeriodOpen((prev) => !prev)}
                      className="flex items-center gap-[2px] rounded-[6px] px-1 py-0.5 text-[13px] leading-[17.55px] tracking-[0.26px] text-[#383838] hover:bg-[#f3f3f3]"
                    >
                      <span>{wonPeriod}</span>
                      <ChevronDown className="size-[12px] text-[#383838]" />
                    </button>
                    {wonPeriodOpen && (
                      <div className="shadow-menu-popover absolute left-0 top-[26px] z-20 w-[140px] rounded-[12px] bg-white p-[6px]">
                        {PERIODS.map((p) => (
                          <button
                            key={p}
                            type="button"
                            onClick={() => {
                              setWonPeriod(p);
                              setWonPeriodOpen(false);
                            }}
                            className={`flex w-full rounded-[8px] px-2 py-1.5 text-left text-[13px] ${
                              wonPeriod === p
                                ? 'bg-[#ededed] text-[#171717]'
                                : 'text-[#525252] hover:bg-[#f5f5f5]'
                            }`}
                          >
                            {p}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                {wonDeals.length > 0 && (
                  <p className="text-[12px] text-[#525252]">
                    {wonDeals.length} won deal{wonDeals.length > 1 ? 's' : ''}
                  </p>
                )}
              </section>
            )}

            {widgets.forecast && (
              <section
                className={`flex h-[194px] flex-col items-center justify-center gap-[12px] rounded-[8px] border bg-white p-[16px] text-center ${
                  editMode ? 'border-dashed border-[#171717]' : 'border-[#ededed]'
                }`}
              >
                {!forecastingEnabled ? (
                  <>
                    <TrendingUp className="size-[30px] text-[#7c7c7c]" strokeWidth={1.5} />
                    <p className="max-w-[222px] text-[14px] leading-[21px] tracking-[0.28px] text-[#525252]">
                      <button
                        type="button"
                        onClick={() => setForecastingEnabled(true)}
                        className="text-[#171717] underline underline-offset-2"
                      >
                        Turn on forecasting
                      </button>{' '}
                      to see expected revenue.
                    </p>
                  </>
                ) : (
                  <div className="flex w-full flex-1 flex-col justify-between text-left">
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] text-[#7c7c7c]">Weighted forecast</span>
                      <button
                        type="button"
                        onClick={() => setForecastingEnabled(false)}
                        className="text-[12px] text-[#7c7c7c] underline"
                      >
                        Disable
                      </button>
                    </div>
                    <div>
                      <p className="text-[22px] font-semibold text-[#0f0f0f]">
                        {formatMoney(expectedRevenue, currency)}
                      </p>
                      <p className="mt-1 text-[12px] text-[#525252]">
                        Across {crmState.deals.filter((d) => d.status !== 'Lost').length} active deals
                      </p>
                    </div>
                  </div>
                )}
              </section>
            )}
          </div>
        </div>

        {/* Section - Smart Insights: Opportunities, Risks & Market Demand */}
        <section className="flex flex-col gap-[12px]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[17px] font-semibold leading-[22.95px] tracking-[0.255px] text-[#0f0f0f]">
              Smart Insights
            </h2>
            <span className="text-[12px] text-[#7c7c7c]">
              Opportunity ranking, follow-up risk &amp; regional demand
            </span>
          </div>

          <div className="grid grid-cols-1 gap-[16px] lg:grid-cols-3">
            {/* Top Opportunities */}
            <div className="flex flex-col gap-3 rounded-[8px] border border-[#ededed] bg-white p-[16px]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Flame className="size-4 text-[#ea580c]" />
                  <span className="text-[14px] font-medium text-[#171717]">Top Opportunities</span>
                </div>
                <span className="text-[11px] text-[#7c7c7c]">
                  {intelligence.topOpportunities.length} ranked
                </span>
              </div>
              {intelligence.topOpportunities.length === 0 ? (
                <p className="py-6 text-center text-[13px] text-[#7c7c7c]">
                  Add or import leads and deals to rank opportunities.
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {intelligence.topOpportunities.map((opp) => (
                    <button
                      key={opp.id}
                      type="button"
                      onClick={() => onSelectRecord(opp.entity, opp.record)}
                      className="flex items-start justify-between gap-2 rounded-[8px] border border-[#ededed] bg-[#fafafa] px-2.5 py-2 text-left transition-colors hover:bg-[#f3f3f3]"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-medium text-[#171717]">
                          {opp.title}
                        </p>
                        <p className="truncate text-[11px] text-[#7c7c7c]">{opp.subtitle}</p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                          opp.tier === 'Hot'
                            ? 'bg-[#fff7ed] text-[#c2410c]'
                            : opp.tier === 'Warm'
                              ? 'bg-[#fefce8] text-[#a16207]'
                              : 'bg-[#f3f3f3] text-[#525252]'
                        }`}
                      >
                        {opp.tier} · {opp.score}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* At-Risk / Needs Follow-Up */}
            <div className="flex flex-col gap-3 rounded-[8px] border border-[#ededed] bg-white p-[16px]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <AlertTriangle className="size-4 text-[#dc2626]" />
                  <span className="text-[14px] font-medium text-[#171717]">
                    Follow-Up Risk
                  </span>
                </div>
                <span className="text-[11px] text-[#7c7c7c]">
                  {intelligence.atRiskItems.length} alert(s)
                </span>
              </div>
              {intelligence.atRiskItems.length === 0 ? (
                <p className="py-6 text-center text-[13px] text-[#7c7c7c]">
                  All active leads &amp; deals have recent outreach.
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {intelligence.atRiskItems.map((risk) => (
                    <button
                      key={risk.id}
                      type="button"
                      onClick={() => onSelectRecord(risk.entity, risk.record)}
                      className="flex items-start justify-between gap-2 rounded-[8px] border border-[#fee2e2] bg-[#fef2f2]/50 px-2.5 py-2 text-left transition-colors hover:bg-[#fee2e2]/60"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-medium text-[#171717]">
                          {risk.title}
                        </p>
                        <p className="truncate text-[11px] text-[#991b1b]">{risk.reason}</p>
                      </div>
                      <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-[#dc2626]">
                        {risk.phone ? 'WhatsApp / Call' : risk.severity}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Market Demand by Wilaya */}
            <div className="flex flex-col gap-3 rounded-[8px] border border-[#ededed] bg-white p-[16px]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <MapPin className="size-4 text-[#2563eb]" />
                  <span className="text-[14px] font-medium text-[#171717]">
                    Market Trends
                  </span>
                </div>
                {intelligence.transactionSplit.length > 0 && (
                  <span className="text-[11px] text-[#7c7c7c]">
                    {intelligence.transactionSplit.map((t) => `${t.label}: ${t.count}`).join(' · ')}
                  </span>
                )}
              </div>
              {intelligence.wilayaDemand.length === 0 ? (
                <p className="py-6 text-center text-[13px] text-[#7c7c7c]">
                  Import regional leads to see demand by Wilaya.
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {intelligence.wilayaDemand.map((seg) => {
                    const max = intelligence.wilayaDemand[0]?.count || 1;
                    const pct = Math.max(12, Math.round((seg.count / max) * 100));
                    return (
                      <div key={seg.label} className="flex flex-col gap-1">
                        <div className="flex items-center justify-between text-[12px]">
                          <span className="font-medium text-[#171717]">{seg.label}</span>
                          <span className="text-[#7c7c7c]">{seg.count} lead(s)</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-[#f3f3f3]">
                          <div
                            className="h-full rounded-full bg-[#2563eb]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
