import { useEffect, useMemo, useRef, useState } from 'react';
import { figmaAssets } from '../assets/figma';
import type { CrmState, EntityPageId, PageId } from '../types/crm';

import type { AnyCrmRecord } from './EntityModals';
import { formatMoney } from '../utils/crmEngine';

interface SearchCommandModalProps {
  open: boolean;
  activePage: PageId;
  crmState: CrmState;
  onClose: () => void;
  onNavigate: (page: PageId) => void;
  onSelectRecord?: (entity: EntityPageId, record: AnyCrmRecord) => void;
  onCreateEntity: (entity: EntityPageId) => void;
  onSwitchViewAction: () => void;
  onFilterListAction: () => void;
  onRefreshListAction: () => void;
  onOpenSettings: () => void;
}

interface CommandItem {
  id: string;
  group: 'Records' | 'List' | 'Create' | 'Navigate' | 'Account';
  label: string;
  subtitle?: string;
  icon: string;
  hasChevron?: boolean;
  onSelect: () => void;
}

export function SearchCommandModal({
  open,
  activePage,
  crmState,
  onClose,
  onNavigate,
  onSelectRecord,
  onCreateEntity,
  onSwitchViewAction,
  onFilterListAction,
  onRefreshListAction,
  onOpenSettings,
}: SearchCommandModalProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  const items = useMemo<CommandItem[]>(() => {
    const q = query.trim().toLowerCase();
    const recordMatches: CommandItem[] = [];

    if (q.length > 0) {
      crmState.leads.forEach((l) => {
        if (
          l.fullName.toLowerCase().includes(q) ||
          l.email.toLowerCase().includes(q) ||
          l.organization.toLowerCase().includes(q)
        ) {
          recordMatches.push({
            id: `rec-lead-${l.id}`,
            group: 'Records',
            label: l.fullName,
            subtitle: `Lead · ${l.organization || l.email}`,
            icon: figmaAssets.command.leads,
            onSelect: () => {
              onNavigate('leads');
              onSelectRecord?.('leads', l);
              onClose();
            },
          });
        }
      });
      crmState.deals.forEach((d) => {
        if (
          d.title.toLowerCase().includes(q) ||
          d.organization.toLowerCase().includes(q)
        ) {
          recordMatches.push({
            id: `rec-deal-${d.id}`,
            group: 'Records',
            label: d.title,
            subtitle: `Deal · ${formatMoney(d.amount, crmState.settings.currency)} · ${d.status}`,
            icon: figmaAssets.command.deals,
            onSelect: () => {
              onNavigate('deals');
              onSelectRecord?.('deals', d);
              onClose();
            },
          });
        }
      });
      crmState.contacts.forEach((c) => {
        if (
          c.name.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q)
        ) {
          recordMatches.push({
            id: `rec-contact-${c.id}`,
            group: 'Records',
            label: c.name,
            subtitle: `Contact · ${c.email}`,
            icon: figmaAssets.command.contacts,
            onSelect: () => {
              onNavigate('contacts');
              onSelectRecord?.('contacts', c);
              onClose();
            },
          });
        }
      });
      crmState.organizations.forEach((o) => {
        if (o.name.toLowerCase().includes(q)) {
          recordMatches.push({
            id: `rec-org-${o.id}`,
            group: 'Records',
            label: o.name,
            subtitle: `Organization · ${o.industry}`,
            icon: figmaAssets.command.organizations,
            onSelect: () => {
              onNavigate('organizations');
              onSelectRecord?.('organizations', o);
              onClose();
            },
          });
        }
      });
      crmState.tasks.forEach((t) => {
        if (t.title.toLowerCase().includes(q)) {
          recordMatches.push({
            id: `rec-task-${t.id}`,
            group: 'Records',
            label: t.title,
            subtitle: `Task · ${t.status}`,
            icon: figmaAssets.command.tasks,
            onSelect: () => {
              onNavigate('tasks');
              onSelectRecord?.('tasks', t);
              onClose();
            },
          });
        }
      });
      crmState.callLogs.forEach((c) => {
        if (
          c.subject.toLowerCase().includes(q) ||
          c.fromNumber.includes(q) ||
          c.toNumber.includes(q)
        ) {
          recordMatches.push({
            id: `rec-call-${c.id}`,
            group: 'Records',
            label: c.subject,
            subtitle: `Call Log · ${c.telephonyMedium} · ${c.status}`,
            icon: figmaAssets.command.callLogs,
            onSelect: () => {
              onNavigate('call-logs');
              onSelectRecord?.('call-logs', c);
              onClose();
            },
          });
        }
      });
    }

    const listItems: CommandItem[] =
      activePage !== 'home' && activePage !== 'dashboard'
        ? [
            {
              id: 'list-switch',
              group: 'List',
              label: 'Switch view',
              icon: figmaAssets.command.switchView,
              hasChevron: true,
              onSelect: () => {
                onSwitchViewAction();
                onClose();
              },
            },
            {
              id: 'list-filter',
              group: 'List',
              label: 'Filter list',
              icon: figmaAssets.command.filter,
              hasChevron: true,
              onSelect: () => {
                onFilterListAction();
                onClose();
              },
            },
            {
              id: 'list-refresh',
              group: 'List',
              label: 'Refresh list',
              icon: figmaAssets.command.refresh,
              onSelect: () => {
                onRefreshListAction();
                onClose();
              },
            },
          ]
        : [
            {
              id: 'list-switch',
              group: 'List',
              label: 'Switch view',
              icon: figmaAssets.command.switchView,
              hasChevron: true,
              onSelect: () => {
                onNavigate('leads');
                onClose();
              },
            },
            {
              id: 'list-filter',
              group: 'List',
              label: 'Filter list',
              icon: figmaAssets.command.filter,
              hasChevron: true,
              onSelect: () => {
                onNavigate('leads');
                onClose();
              },
            },
            {
              id: 'list-refresh',
              group: 'List',
              label: 'Refresh list',
              icon: figmaAssets.command.refresh,
              onSelect: () => {
                onRefreshListAction();
                onClose();
              },
            },
          ];

    const createItems: CommandItem[] = [
      {
        id: 'create-lead',
        group: 'Create',
        label: 'Create Lead',
        icon: figmaAssets.command.plus,
        onSelect: () => {
          onCreateEntity('leads');
          onClose();
        },
      },
      {
        id: 'create-deal',
        group: 'Create',
        label: 'Create Deal',
        icon: figmaAssets.command.plus,
        onSelect: () => {
          onCreateEntity('deals');
          onClose();
        },
      },
      {
        id: 'create-contact',
        group: 'Create',
        label: 'Create Contact',
        icon: figmaAssets.command.plus,
        onSelect: () => {
          onCreateEntity('contacts');
          onClose();
        },
      },
      {
        id: 'create-org',
        group: 'Create',
        label: 'Create Organization',
        icon: figmaAssets.command.plus,
        onSelect: () => {
          onCreateEntity('organizations');
          onClose();
        },
      },
      {
        id: 'create-note',
        group: 'Create',
        label: 'Create Note',
        icon: figmaAssets.command.plus,
        onSelect: () => {
          onCreateEntity('notes');
          onClose();
        },
      },
      {
        id: 'create-task',
        group: 'Create',
        label: 'Create Task',
        icon: figmaAssets.command.plus,
        onSelect: () => {
          onCreateEntity('tasks');
          onClose();
        },
      },
      {
        id: 'create-call',
        group: 'Create',
        label: 'Create Call Log',
        icon: figmaAssets.command.plus,
        onSelect: () => {
          onCreateEntity('call-logs');
          onClose();
        },
      },
    ];

    const navigateItems: CommandItem[] = [
      { id: 'nav-home', group: 'Navigate', label: 'Home', icon: figmaAssets.command.home, onSelect: () => { onNavigate('home'); onClose(); } },
      { id: 'nav-dashboard', group: 'Navigate', label: 'Dashboard', icon: figmaAssets.command.dashboard, onSelect: () => { onNavigate('dashboard'); onClose(); } },
      { id: 'nav-leads', group: 'Navigate', label: 'Leads', icon: figmaAssets.command.leads, onSelect: () => { onNavigate('leads'); onClose(); } },
      { id: 'nav-deals', group: 'Navigate', label: 'Deals', icon: figmaAssets.command.deals, onSelect: () => { onNavigate('deals'); onClose(); } },
      { id: 'nav-contacts', group: 'Navigate', label: 'Contacts', icon: figmaAssets.command.contacts, onSelect: () => { onNavigate('contacts'); onClose(); } },
      { id: 'nav-orgs', group: 'Navigate', label: 'Organizations', icon: figmaAssets.command.organizations, onSelect: () => { onNavigate('organizations'); onClose(); } },
      { id: 'nav-notes', group: 'Navigate', label: 'Notes', icon: figmaAssets.command.notes, onSelect: () => { onNavigate('notes'); onClose(); } },
      { id: 'nav-tasks', group: 'Navigate', label: 'Tasks', icon: figmaAssets.command.tasks, onSelect: () => { onNavigate('tasks'); onClose(); } },
      { id: 'nav-calls', group: 'Navigate', label: 'Call Logs', icon: figmaAssets.command.callLogs, onSelect: () => { onNavigate('call-logs'); onClose(); } },
    ];

    const accountItems: CommandItem[] = [
      {
        id: 'acc-settings',
        group: 'Account',
        label: 'Settings',
        icon: figmaAssets.command.settings,
        hasChevron: true,
        onSelect: () => {
          onOpenSettings();
          onClose();
        },
      },
    ];

    const staticCommands = [...listItems, ...createItems, ...navigateItems, ...accountItems].filter(
      (item) => !q || item.label.toLowerCase().includes(q) || item.group.toLowerCase().includes(q)
    );

    return [...recordMatches, ...staticCommands];
  }, [
    query,
    activePage,
    crmState,
    onNavigate,
    onSelectRecord,
    onClose,
    onCreateEntity,
    onSwitchViewAction,
    onFilterListAction,
    onRefreshListAction,
    onOpenSettings,
  ]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (items.length ? (prev + 1) % items.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          items.length ? (prev - 1 + items.length) % items.length : 0
        );
      } else if (e.key === 'Enter' && items[activeIndex]) {
        e.preventDefault();
        items[activeIndex].onSelect();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, items, activeIndex, onClose]);

  if (!open) return null;

  const groups: CommandItem['group'][] = ['Records', 'List', 'Create', 'Navigate', 'Account'];
  let runningIdx = -1;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center bg-[rgba(0,0,0,0.27)] px-[16px] pt-[78px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="shadow-command-dialog flex w-full max-w-[672px] flex-col overflow-hidden rounded-[8.8px] bg-white">
        {/* Search Input */}
        <div className="flex items-center border-b border-[#ededed] px-[4px]">
          <div className="pl-[12px]">
            <img alt="" src={figmaAssets.command.search} className="size-[16px]" />
          </div>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder="Search records or type a command..."
            className="h-[47px] w-full bg-transparent px-[12px] text-[14px] tracking-[0.28px] text-[#171717] placeholder:text-[#999999] focus:outline-none"
          />
        </div>

        {/* Command List */}
        <div className="max-h-[380px] min-h-[112px] overflow-y-auto py-[8px]">
          {items.length === 0 ? (
            <div className="flex h-[100px] items-center justify-center text-[13px] text-[#7c7c7c]">
              No matching records or commands.
            </div>
          ) : (
            groups.map((groupName) => {
              const groupItems = items.filter((item) => item.group === groupName);
              if (groupItems.length === 0) return null;
              return (
                <div key={groupName} className="flex flex-col">
                  <div className="px-[16px] pb-[4px] pt-[8px]">
                    <span className="text-[12px] font-medium leading-[16.2px] tracking-[0.24px] text-[#999999]">
                      {groupName}
                    </span>
                  </div>
                  {groupItems.map((item) => {
                    runningIdx += 1;
                    const idx = runningIdx;
                    const selected = idx === activeIndex;
                    return (
                      <div key={item.id} className="px-[8px]">
                        <button
                          type="button"
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={item.onSelect}
                          className={`flex h-[36px] w-full items-center rounded-[8px] px-[8px] text-left transition-colors ${
                            selected ? 'bg-[#f3f3f3]' : 'hover:bg-[#f8f8f8]'
                          }`}
                        >
                          <span className="pr-[10px]">
                            <img alt="" src={item.icon} className="size-[14px]" />
                          </span>
                          <span className="flex-1 truncate text-[13px] leading-[17.55px] tracking-[0.26px] text-[#525252]">
                            {item.label}
                          </span>
                          {item.subtitle && (
                            <span className="mr-2 truncate text-[12px] text-[#999999]">
                              {item.subtitle}
                            </span>
                          )}
                          {item.hasChevron && (
                            <span className="pl-[8px]">
                              <img
                                alt=""
                                src={figmaAssets.command.chevronRight}
                                className="size-[14px]"
                              />
                            </span>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              );
            })
          )}
        </div>

        {/* Footer hints */}
        <div className="flex items-center gap-[16px] border-t border-[#ededed] px-[16px] py-[10px]">
          <div className="flex items-center gap-[6px]">
            <kbd className="rounded-[4px] bg-[#f3f3f3] px-[4px] py-[2px] text-[12px] leading-[16.2px] text-[#7c7c7c]">
              ↑
            </kbd>
            <kbd className="rounded-[4px] bg-[#f3f3f3] px-[4px] py-[2px] text-[12px] leading-[16.2px] text-[#7c7c7c]">
              ↓
            </kbd>
            <span className="text-[12px] leading-[16.2px] tracking-[0.24px] text-[#999999]">
              Navigate
            </span>
          </div>
          <div className="flex items-center gap-[6px]">
            <kbd className="rounded-[4px] bg-[#f3f3f3] px-[4px] py-[2px] text-[12px] leading-[16.2px] text-[#7c7c7c]">
              ↵
            </kbd>
            <span className="text-[12px] leading-[16.2px] tracking-[0.24px] text-[#999999]">
              Select
            </span>
          </div>
          <div className="ml-auto flex items-center gap-[6px]">
            <kbd className="rounded-[4px] bg-[#f3f3f3] px-[4px] py-[2px] text-[12px] leading-[16.2px] text-[#7c7c7c]">
              esc
            </kbd>
            <span className="text-[12px] leading-[16.2px] tracking-[0.24px] text-[#999999]">
              Close
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
