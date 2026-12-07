import { useEffect, useRef, useState } from 'react';
import { Calendar, ChevronDown, X } from 'lucide-react';
import type { CrmState, DashboardDateRange, PageId } from '../types/crm';
import { formatMoney, isWithinDateRange } from '../utils/crmEngine';
import { computeWorkspaceIntelligence } from '../utils/crmIntelligence';

interface DashboardViewProps {
  crmState: CrmState;
  insightsInstalled: boolean;
  editMode: boolean;
  refreshTick: number;
  onNavigate: (page: PageId) => void;
  onInstallInsights: () => void;
}

const DATE_RANGES: DashboardDateRange[] = ['Last 7 Days', 'Last 30 Days', 'Last 90 Days', 'This Year'];

export function DashboardView({
  crmState,
  insightsInstalled,
  editMode,
  refreshTick,
  onNavigate,
  onInstallInsights,
}: DashboardViewProps) {
  const [dateRange, setDateRange] = useState<DashboardDateRange>(
    crmState.settings.defaultDateRange ?? 'Last 30 Days'
  );
  const [dateMenuOpen, setDateMenuOpen] = useState(false);

  const [selectedUser, setSelectedUser] = useState<string>('');
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [userSearch, setUserSearch] = useState('');

  const dateRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (dateRef.current && !dateRef.current.contains(e.target as Node)) {
        setDateMenuOpen(false);
      }
      if (userRef.current && !userRef.current.contains(e.target as Node)) {
        setUserDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const filteredLeads = crmState.leads.filter(
    (l) =>
      isWithinDateRange(l.createdAt, dateRange) &&
      (!selectedUser || l.owner === selectedUser)
  );
  const filteredDeals = crmState.deals.filter(
    (d) =>
      isWithinDateRange(d.createdAt, dateRange) &&
      (!selectedUser || d.owner === selectedUser)
  );
  const filteredTasks = crmState.tasks.filter(
    (t) =>
      isWithinDateRange(t.createdAt, dateRange) &&
      (!selectedUser || t.assignedTo === selectedUser)
  );
  const filteredCalls = crmState.callLogs.filter((c) =>
    isWithinDateRange(c.createdAt, dateRange)
  );

  const currency = crmState.settings.currency;
  const totalPipeline = filteredDeals.reduce((sum, d) => sum + d.amount, 0);
  const wonRevenue = filteredDeals
    .filter((d) => d.status === 'Won')
    .reduce((sum, d) => sum + d.amount, 0);
  const hasRecords =
    filteredLeads.length > 0 ||
    filteredDeals.length > 0 ||
    filteredTasks.length > 0 ||
    filteredCalls.length > 0;

  const userCandidates = crmState.settings.users.filter((u) =>
    u.name.toLowerCase().includes(userSearch.toLowerCase())
  );

  const intelligence = computeWorkspaceIntelligence(crmState);

  return (
    <div className="flex flex-1 flex-col overflow-y-auto">
      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-3 px-3 pb-[8px] pt-4 sm:gap-[16px] sm:px-[20px] sm:pt-[20px]">
        <div className="relative" ref={dateRef}>
          <button
            type="button"
            onClick={() => setDateMenuOpen((prev) => !prev)}
            className="flex h-[28px] items-center gap-[8px] rounded-[8px] border border-[#e2e2e2] bg-white px-[8px] text-[14px] tracking-[0.28px] text-[#171717] transition-colors hover:bg-[#fafafa]"
          >
            <Calendar className="size-[15px] text-[#171717]" strokeWidth={1.75} />
            <span>{dateRange}</span>
            <ChevronDown className="size-[14px] text-[#171717]" strokeWidth={1.75} />
          </button>

          {dateMenuOpen && (
            <div className="shadow-menu-popover absolute left-0 top-[34px] z-30 w-[160px] rounded-[12px] bg-white p-[6px]">
              {DATE_RANGES.map((range) => (
                <button
                  key={range}
                  type="button"
                  onClick={() => {
                    setDateRange(range);
                    setDateMenuOpen(false);
                  }}
                  className={`flex w-full items-center rounded-[8px] px-2 py-1.5 text-left text-[13px] ${
                    dateRange === range
                      ? 'bg-[#ededed] text-[#171717]'
                      : 'text-[#383838] hover:bg-[#f5f5f5]'
                  }`}
                >
                  {range}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Sales User dropdown */}
        <div className="relative" ref={userRef}>
          <button
            type="button"
            onClick={() => setUserDropdownOpen((prev) => !prev)}
            className="flex h-[28px] w-[188px] items-center justify-between rounded-[8px] border border-[#e2e2e2] bg-white px-[8px] text-[14px] tracking-[0.28px] hover:bg-[#fafafa]"
          >
            <span className={`truncate ${selectedUser ? 'text-[#171717]' : 'text-[#999999]'}`}>
              {selectedUser || 'All users'}
            </span>
            <ChevronDown className="size-[14px] shrink-0 text-[#7c7c7c]" strokeWidth={1.75} />
          </button>

          {userDropdownOpen && (
            <div className="shadow-menu-popover absolute left-0 top-[34px] z-30 w-[235px] overflow-hidden rounded-[12px] bg-white">
              <div className="p-[6px]">
                <div className="relative flex h-[28px] items-center rounded-[8px] border border-[#999999] bg-[#ededed] px-[8px]">
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search"
                    className="w-full bg-transparent pr-5 text-[14px] tracking-[0.28px] text-[#171717] placeholder:text-[#999999] focus:outline-none"
                  />
                  {userSearch && (
                    <button
                      type="button"
                      onClick={() => setUserSearch('')}
                      className="absolute right-[6px] text-[#171717]"
                    >
                      <X className="size-[14px]" />
                    </button>
                  )}
                </div>
              </div>

              <div className="max-h-[192px] overflow-y-auto px-[6px] pb-[6px]">
                {userCandidates.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => {
                      setSelectedUser(u.name);
                      setUserDropdownOpen(false);
                    }}
                    className={`flex w-full items-center gap-[8px] rounded-[8px] px-[10px] py-[6px] text-left transition-colors ${
                      selectedUser === u.name ? 'bg-[#f3f3f3]' : 'hover:bg-[#f8f8f8]'
                    }`}
                  >
                    <div className="relative flex size-[20px] shrink-0 items-center justify-center rounded-full bg-[#f3f3f3]">
                      <span className="text-[13px] font-medium uppercase text-[#7c7c7c]">
                        {u.name.charAt(0)}
                      </span>
                      <span className="absolute left-[12px] top-[12px] size-[8px] rounded-full bg-[#43ac79] shadow-[0px_0px_0px_2px_white]" />
                    </div>
                    <span className="truncate text-[14px] tracking-[0.28px] text-[#0f0f0f]">
                      {u.name}
                    </span>
                  </button>
                ))}
              </div>

              <div className="border-t border-[#ededed] p-[6px]">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedUser('');
                    setUserSearch('');
                    setUserDropdownOpen(false);
                  }}
                  className="flex h-[28px] w-full items-center gap-[8px] rounded-[8px] px-[8px] text-[14px] tracking-[0.28px] text-[#171717] hover:bg-[#f5f5f5]"
                >
                  <X className="size-[15px] text-[#171717]" strokeWidth={1.75} />
                  <span>Clear</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {refreshTick > 0 && (
          <span className="text-[12px] text-[#999999]">Synced just now</span>
        )}
      </div>

      {/* Dashboard content area */}
      <div className="flex flex-1 flex-col gap-[16px] p-[20px]">
        {(hasRecords || insightsInstalled || editMode) && (
          <>
            <div className="grid grid-cols-1 gap-[16px] sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  label: 'Total Leads',
                  value: String(filteredLeads.length),
                  sub: dateRange,
                  target: 'leads' as PageId,
                },
                {
                  label: 'Open Pipeline',
                  value: formatMoney(totalPipeline, currency),
                  sub: `${filteredDeals.length} deals`,
                  target: 'deals' as PageId,
                },
                {
                  label: 'Closed Won',
                  value: formatMoney(wonRevenue, currency),
                  sub: `${filteredDeals.filter((d) => d.status === 'Won').length} won`,
                  target: 'deals' as PageId,
                },
                {
                  label: 'Call Logs',
                  value: String(filteredCalls.length),
                  sub: `${filteredTasks.length} tasks tracked`,
                  target: 'call-logs' as PageId,
                },
              ].map((card) => (
                <button
                  key={card.label}
                  type="button"
                  onClick={() => onNavigate(card.target)}
                  className={`flex flex-col gap-1.5 rounded-[8px] border bg-white p-[16px] text-left transition-colors hover:bg-[#fafafa] ${
                    editMode ? 'border-dashed border-[#171717]' : 'border-[#ededed]'
                  }`}
                >
                  <span className="text-[13px] text-[#7c7c7c]">{card.label}</span>
                  <span className="text-[22px] font-semibold tracking-tight text-[#0f0f0f]">
                    {card.value}
                  </span>
                  <span className="text-[12px] text-[#999999]">{card.sub}</span>
                </button>
              ))}
            </div>

            {insightsInstalled && (
              <div className="grid grid-cols-1 gap-[16px] lg:grid-cols-2">
                <div className="rounded-[8px] border border-[#ededed] bg-white p-[16px]">
                  <h3 className="text-[15px] font-semibold text-[#0f0f0f]">
                    Pipeline by Stage
                  </h3>
                  <div className="mt-4 flex flex-col gap-3">
                    {(['Qualification', 'Proposal', 'Negotiation', 'Won', 'Lost'] as const).map(
                      (stage) => {
                        const stageDeals = filteredDeals.filter((d) => d.status === stage);
                        const stageAmount = stageDeals.reduce((s, d) => s + d.amount, 0);
                        const pct = totalPipeline
                          ? Math.round((stageAmount / totalPipeline) * 100)
                          : 0;
                        return (
                          <div key={stage} className="flex flex-col gap-1">
                            <div className="flex justify-between text-[13px]">
                              <span className="text-[#383838]">{stage}</span>
                              <span className="text-[#7c7c7c]">
                                {formatMoney(stageAmount, currency)} ({stageDeals.length})
                              </span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-[#f3f3f3]">
                              <div
                                className="btn-accent h-full rounded-full"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      }
                    )}
                  </div>
                </div>

                <div className="rounded-[8px] border border-[#ededed] bg-white p-[16px]">
                  <h3 className="text-[15px] font-semibold text-[#0f0f0f]">
                    Lead Sources Breakdown
                  </h3>
                  <div className="mt-4 flex flex-col gap-3">
                    {(['Website', 'Referral', 'LinkedIn', 'Cold Call', 'Campaign'] as const).map(
                      (source) => {
                        const count = filteredLeads.filter((l) => l.source === source).length;
                        const pct = filteredLeads.length
                          ? Math.round((count / filteredLeads.length) * 100)
                          : 0;
                        return (
                          <div key={source} className="flex flex-col gap-1">
                            <div className="flex justify-between text-[13px]">
                              <span className="text-[#383838]">{source}</span>
                              <span className="text-[#7c7c7c]">{count}</span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-[#f3f3f3]">
                              <div
                                className="h-full rounded-full bg-[#525252]"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      }
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-[16px] lg:grid-cols-3">
              <div className="rounded-[8px] border border-[#ededed] bg-white p-4">
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-[14px] font-semibold text-[#171717]">Top Opportunities</h3>
                  <button
                    type="button"
                    onClick={() => onNavigate('leads')}
                    className="text-[12px] text-[#7c7c7c] hover:text-[#171717]"
                  >
                    View leads
                  </button>
                </div>
                {intelligence.topOpportunities.length === 0 ? (
                  <p className="text-[12px] text-[#7c7c7c]">No active opportunities ranked yet.</p>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    {intelligence.topOpportunities.slice(0, 4).map((opp) => (
                      <div key={opp.id} className="flex items-center justify-between text-[12px]">
                        <span className="truncate pr-2 font-medium text-[#171717]">
                          {opp.title}
                        </span>
                        <span className="shrink-0 text-[#525252]">
                          {opp.tier} · {opp.score}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-[8px] border border-[#ededed] bg-white p-4">
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-[14px] font-semibold text-[#171717]">Follow-Up Risks</h3>
                  <span className="text-[12px] text-[#dc2626]">
                    {intelligence.atRiskItems.length} alert(s)
                  </span>
                </div>
                {intelligence.atRiskItems.length === 0 ? (
                  <p className="text-[12px] text-[#7c7c7c]">No stale or at-risk leads.</p>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    {intelligence.atRiskItems.slice(0, 4).map((r) => (
                      <div key={r.id} className="flex items-center justify-between text-[12px]">
                        <span className="truncate pr-2 font-medium text-[#171717]">{r.title}</span>
                        <span className="shrink-0 text-[#991b1b]">{r.severity}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-[8px] border border-[#ededed] bg-white p-4">
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-[14px] font-semibold text-[#171717]">Wilaya Demand</h3>
                  <span className="text-[12px] text-[#7c7c7c]">
                    {intelligence.transactionSplit.map((t) => `${t.label}: ${t.count}`).join(' · ')}
                  </span>
                </div>
                {intelligence.wilayaDemand.length === 0 ? (
                  <p className="text-[12px] text-[#7c7c7c]">No regional data yet.</p>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    {intelligence.wilayaDemand.slice(0, 4).map((w) => (
                      <div key={w.label} className="flex items-center justify-between text-[12px]">
                        <span className="font-medium text-[#171717]">{w.label}</span>
                        <span className="text-[#525252]">{w.count} lead(s)</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {!insightsInstalled && (
              <div className="flex items-center justify-between rounded-[8px] border border-[#ededed] bg-[#fafafa] px-4 py-3 text-[13px]">
                <span className="text-[#525252]">
                  Install Insights to unlock stage conversion and lead source charts.
                </span>
                <button
                  type="button"
                  onClick={onInstallInsights}
                  className="btn-accent h-[28px] rounded-[8px] px-3 text-[12px] font-medium text-white"
                >
                  Install Insights
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
