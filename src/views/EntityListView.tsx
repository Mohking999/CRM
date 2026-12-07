import { useState, useMemo } from 'react';
import { BookOpen, Plus, Upload } from 'lucide-react';
import { figmaAssets } from '../assets/figma';
import { DataTable, type TableColumn } from '../components/DataTable';
import { FilterToolbar, type FilterFieldConfig, type SortConfig } from '../components/FilterToolbar';
import { KanbanView, type KanbanColumn } from '../components/KanbanView';
import type { AnyCrmRecord } from '../components/EntityModals';
import { formatMoney } from '../utils/crmEngine';
import type {
  CallLog,
  Contact,
  CrmState,
  Deal,
  EntityPageId,
  Lead,
  Note,
  Organization,
  Task,
  ViewMode,
} from '../types/crm';

interface EntityListViewProps {
  entity: EntityPageId;
  crmState: CrmState;
  viewMode: ViewMode;
  filters: Record<string, string>;
  sortConfig: SortConfig;
  groupField: string;
  onChangeFilters: (next: Record<string, string>) => void;
  onChangeSort: (cfg: SortConfig) => void;
  onChangeGroupField: (field: string) => void;
  onCreateClick: (defaultStatus?: string) => void;
  onImportClick: () => void;
  onDocumentationClick: () => void;
  onSelectRecord: (entity: EntityPageId, record: AnyCrmRecord) => void;
  onDeleteRecords: (entity: EntityPageId, ids: string[]) => void;
  onMoveRecordStage: (entity: EntityPageId, id: string, nextStatus: string) => void;
}

const FILTER_CONFIGS: Record<EntityPageId, FilterFieldConfig[]> = {
  leads: [
    { key: 'fullName', label: 'Full Name', kind: 'text', widthClass: 'w-[204px]' },
    { key: 'email', label: 'Email', kind: 'text', widthClass: 'w-[204px]' },
    { key: 'organization', label: 'Organization', kind: 'text', widthClass: 'w-[204px]' },
    {
      key: 'status',
      label: 'Status',
      kind: 'select',
      options: ['New', 'Contacted', 'Qualified', 'Nurture', 'Junk'],
    },
    {
      key: 'source',
      label: 'Source',
      kind: 'select',
      options: ['Website', 'Referral', 'LinkedIn', 'Cold Call', 'Campaign'],
    },
  ],
  deals: [
    { key: 'organization', label: 'Organization', kind: 'text', widthClass: 'w-[144px]' },
    {
      key: 'status',
      label: 'Status',
      kind: 'select',
      options: ['Qualification', 'Proposal', 'Negotiation', 'Won', 'Lost'],
    },
    { key: 'probability', label: 'Probability', kind: 'text', widthClass: 'w-[204px]' },
    { key: 'primaryEmail', label: 'Primary email', kind: 'text', widthClass: 'w-[204px]' },
  ],
  contacts: [
    {
      key: 'status',
      label: 'Status',
      kind: 'select',
      options: ['Active', 'Lead', 'Inactive'],
    },
    { key: 'email', label: 'Email Address', kind: 'text', widthClass: 'w-[204px]' },
    { key: 'phone', label: 'Phone', kind: 'text', widthClass: 'w-[204px]' },
  ],
  organizations: [
    { key: 'name', label: 'Organization Name', kind: 'text', widthClass: 'w-[204px]' },
    {
      key: 'employees',
      label: 'No. of Employees',
      kind: 'select',
      options: ['1-10', '11-50', '51-200', '201-500', '500+'],
    },
    {
      key: 'territory',
      label: 'Territory',
      kind: 'select',
      options: ['Algeria', 'North America', 'Europe', 'MENA', 'APAC', 'LATAM'],
    },
    {
      key: 'industry',
      label: 'Industry',
      kind: 'select',
      options: ['SaaS & Cloud', 'Software', 'Finance', 'Healthcare', 'Retail'],
    },
  ],
  notes: [
    { key: 'title', label: 'Title', kind: 'text', widthClass: 'w-[204px]' },
    { key: 'content', label: 'Content', kind: 'text', widthClass: 'w-[204px]' },
  ],
  tasks: [
    { key: 'title', label: 'Title', kind: 'text', widthClass: 'w-[204px]' },
    {
      key: 'priority',
      label: 'Priority',
      kind: 'select',
      options: ['High', 'Medium', 'Low'],
    },
    { key: 'assignedTo', label: 'Assigned To', kind: 'text', widthClass: 'w-[144px]' },
    {
      key: 'status',
      label: 'Status',
      kind: 'select',
      options: ['Todo', 'In Progress', 'Done'],
    },
    { key: 'dueDate', label: 'Due Date', kind: 'date' },
  ],
  'call-logs': [
    {
      key: 'telephonyMedium',
      label: 'Telephony Medium',
      kind: 'select',
      options: ['Twilio', 'Exotel', 'Manual'],
    },
    {
      key: 'type',
      label: 'Type',
      kind: 'select',
      options: ['Incoming', 'Outgoing'],
    },
    {
      key: 'status',
      label: 'Status',
      kind: 'select',
      options: ['Completed', 'Missed', 'No Answer', 'In Progress'],
    },
    { key: 'fromNumber', label: 'From Number', kind: 'text', widthClass: 'w-[144px]' },
    { key: 'toNumber', label: 'To Number', kind: 'text', widthClass: 'w-[144px]' },
  ],
};

const EMPTY_STATES: Record<
  EntityPageId,
  { icon: string; title: string; description: string; showImport: boolean }
> = {
  leads: {
    icon: figmaAssets.empty.leads,
    title: 'No leads yet',
    description:
      'A lead is someone who might buy from you. Add one yourself, import a list, or capture them from a web form.',
    showImport: true,
  },
  deals: {
    icon: figmaAssets.empty.deals,
    title: 'No deals yet',
    description:
      'A deal is a sale you are working on. Create one, or convert a lead into a deal once it looks promising.',
    showImport: true,
  },
  contacts: {
    icon: figmaAssets.empty.leads,
    title: 'No contacts yet',
    description: 'Add your contacts to keep track of every customer and stakeholder.',
    showImport: true,
  },
  organizations: {
    icon: figmaAssets.empty.organizations,
    title: 'No organizations yet',
    description: 'Organizations are the companies your contacts and deals belong to.',
    showImport: true,
  },
  notes: {
    icon: figmaAssets.empty.notes,
    title: 'No notes yet',
    description:
      'Notes keep what you learned on a call or in a meeting next to the lead or deal it belongs to.',
    showImport: false,
  },
  tasks: {
    icon: figmaAssets.empty.tasks,
    title: 'No tasks yet',
    description:
      'Tasks are to-dos for you and your team, like a follow-up call or sending a quote. Add them here or from a lead or deal.',
    showImport: false,
  },
  'call-logs': {
    icon: figmaAssets.empty.callLogs,
    title: 'No call logs yet',
    description:
      'Calls made through Twilio or Exotel are logged here, along with calls you log by hand on a lead or deal.',
    showImport: false,
  },
};

function StatusPill({ text }: { text: string }) {
  return (
    <span className="inline-flex items-center rounded-[6px] bg-[#f3f3f3] px-[8px] py-[2px] text-[12px] font-medium text-[#383838]">
      {text}
    </span>
  );
}

export function EntityListView({
  entity,
  crmState,
  viewMode,
  filters,
  sortConfig,
  groupField,
  onChangeFilters,
  onChangeSort,
  onChangeGroupField,
  onCreateClick,
  onImportClick,
  onDocumentationClick,
  onSelectRecord,
  onDeleteRecords,
  onMoveRecordStage,
}: EntityListViewProps) {
  const [hiddenCols, setHiddenCols] = useState<Record<string, boolean>>({});
  const [pageSize, setPageSize] = useState<20 | 50 | 100>(20);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const rawRows: AnyCrmRecord[] = useMemo(() => {
    switch (entity) {
      case 'leads':
        return crmState.leads;
      case 'deals':
        return crmState.deals;
      case 'contacts':
        return crmState.contacts;
      case 'organizations':
        return crmState.organizations;
      case 'notes':
        return crmState.notes;
      case 'tasks':
        return crmState.tasks;
      case 'call-logs':
        return crmState.callLogs;
    }
  }, [entity, crmState]);

  const filteredRows = useMemo(() => {
    const entries = Object.entries(filters).filter(([, v]) => v.trim() !== '');
    const matching = rawRows.filter((row) =>
      entries.every(([k, val]) => {
        const recordVal = String((row as unknown as Record<string, unknown>)[k] ?? '').toLowerCase();
        return recordVal.includes(val.trim().toLowerCase());
      })
    );

    return [...matching].sort((a, b) => {
      const av = String((a as unknown as Record<string, unknown>)[sortConfig.field] ?? '');
      const bv = String((b as unknown as Record<string, unknown>)[sortConfig.field] ?? '');
      const cmp = av.localeCompare(bv, undefined, { numeric: true });
      return sortConfig.direction === 'asc' ? cmp : -cmp;
    });
  }, [rawRows, filters, sortConfig]);

  const baseColumns: TableColumn<AnyCrmRecord>[] = useMemo(() => {
    if (entity === 'leads') {
      return [
        {
          key: 'fullName',
          label: 'Full Name',
          widthClass: 'w-[230px] shrink-0',
          visible: !hiddenCols.fullName,
          render: (r) => {
            const lead = r as Lead;
            return (
              <div className="flex items-center gap-[8px]">
                <span className="flex size-[20px] shrink-0 items-center justify-center rounded-full bg-[#f3f3f3] text-[12px] font-medium uppercase text-[#7c7c7c]">
                  {lead.fullName.charAt(0)}
                </span>
                <span className="truncate text-[#0f0f0f]">{lead.fullName}</span>
              </div>
            );
          },
        },
        {
          key: 'email',
          label: 'Email',
          widthClass: 'w-[210px] shrink-0',
          visible: !hiddenCols.email,
          render: (r) => (r as Lead).email || '—',
        },
        {
          key: 'organization',
          label: 'Organization',
          widthClass: 'w-[170px] shrink-0',
          visible: !hiddenCols.organization,
          render: (r) => (r as Lead).organization || '—',
        },
        {
          key: 'status',
          label: 'Status',
          widthClass: 'w-[120px] shrink-0',
          visible: !hiddenCols.status,
          render: (r) => <StatusPill text={(r as Lead).status} />,
        },
        {
          key: 'source',
          label: 'Source',
          widthClass: 'w-[120px] shrink-0',
          visible: !hiddenCols.source,
          render: (r) => (r as Lead).source,
        },
        {
          key: 'lastModified',
          label: 'Last Modified',
          align: 'right',
          widthClass: 'flex-1',
          visible: !hiddenCols.lastModified,
          render: (r) => r.lastModified,
        },
      ];
    }

    if (entity === 'deals') {
      return [
        {
          key: 'title',
          label: 'Title',
          widthClass: 'w-[240px] shrink-0',
          visible: !hiddenCols.title,
          render: (r) => <span className="font-medium text-[#0f0f0f]">{(r as Deal).title}</span>,
        },
        {
          key: 'organization',
          label: 'Organization',
          widthClass: 'w-[160px] shrink-0',
          visible: !hiddenCols.organization,
          render: (r) => (r as Deal).organization || '—',
        },
        {
          key: 'status',
          label: 'Status',
          widthClass: 'w-[120px] shrink-0',
          visible: !hiddenCols.status,
          render: (r) => <StatusPill text={(r as Deal).status} />,
        },
        {
          key: 'amount',
          label: 'Amount',
          widthClass: 'w-[110px] shrink-0',
          visible: !hiddenCols.amount,
          render: (r) => formatMoney((r as Deal).amount, crmState.settings.currency),
        },
        {
          key: 'probability',
          label: 'Probability',
          widthClass: 'w-[100px] shrink-0',
          visible: !hiddenCols.probability,
          render: (r) => `${(r as Deal).probability}%`,
        },
        {
          key: 'primaryEmail',
          label: 'Primary email',
          widthClass: 'w-[190px] shrink-0',
          visible: !hiddenCols.primaryEmail,
          render: (r) => (r as Deal).primaryEmail || '—',
        },
        {
          key: 'lastModified',
          label: 'Last Modified',
          align: 'right',
          widthClass: 'flex-1',
          visible: !hiddenCols.lastModified,
          render: (r) => r.lastModified,
        },
      ];
    }

    if (entity === 'contacts') {
      return [
        {
          key: 'name',
          label: 'Name',
          widthClass: 'w-[272px] shrink-0',
          visible: !hiddenCols.name,
          render: (r) => {
            const c = r as Contact;
            return (
              <div className="flex items-center gap-[8px]">
                <span className="flex size-[20px] shrink-0 items-center justify-center rounded-full bg-[#f3f3f3] text-[13px] font-medium uppercase leading-[17.55px] text-[#7c7c7c]">
                  {c.name.charAt(0)}
                </span>
                <span className="truncate text-[#0f0f0f]">{c.name}</span>
              </div>
            );
          },
        },
        {
          key: 'email',
          label: 'Email',
          widthClass: 'w-[210px] shrink-0',
          visible: !hiddenCols.email,
          render: (r) => (r as Contact).email,
        },
        {
          key: 'phone',
          label: 'Phone',
          widthClass: 'w-[180px] shrink-0',
          visible: !hiddenCols.phone,
          render: (r) => (r as Contact).phone,
        },
        {
          key: 'organization',
          label: 'Organization',
          widthClass: 'w-[180px] shrink-0',
          visible: !hiddenCols.organization,
          render: (r) => (r as Contact).organization,
        },
        {
          key: 'lastModified',
          label: 'Last Modified',
          align: 'right',
          widthClass: 'flex-1',
          visible: !hiddenCols.lastModified,
          render: (r) => r.lastModified,
        },
      ];
    }

    if (entity === 'organizations') {
      return [
        {
          key: 'name',
          label: 'Organization Name',
          widthClass: 'w-[240px] shrink-0',
          visible: !hiddenCols.name,
          render: (r) => <span className="font-medium text-[#0f0f0f]">{(r as Organization).name}</span>,
        },
        {
          key: 'employees',
          label: 'No. of Employees',
          widthClass: 'w-[150px] shrink-0',
          visible: !hiddenCols.employees,
          render: (r) => (r as Organization).employees,
        },
        {
          key: 'territory',
          label: 'Territory',
          widthClass: 'w-[150px] shrink-0',
          visible: !hiddenCols.territory,
          render: (r) => (r as Organization).territory,
        },
        {
          key: 'industry',
          label: 'Industry',
          widthClass: 'w-[160px] shrink-0',
          visible: !hiddenCols.industry,
          render: (r) => <StatusPill text={(r as Organization).industry} />,
        },
        {
          key: 'lastModified',
          label: 'Last Modified',
          align: 'right',
          widthClass: 'flex-1',
          visible: !hiddenCols.lastModified,
          render: (r) => r.lastModified,
        },
      ];
    }

    if (entity === 'notes') {
      return [
        {
          key: 'title',
          label: 'Title',
          widthClass: 'w-[260px] shrink-0',
          visible: !hiddenCols.title,
          render: (r) => <span className="font-medium text-[#0f0f0f]">{(r as Note).title}</span>,
        },
        {
          key: 'content',
          label: 'Content',
          widthClass: 'w-[340px] shrink-0',
          visible: !hiddenCols.content,
          render: (r) => (r as Note).content,
        },
        {
          key: 'relatedTo',
          label: 'Related To',
          widthClass: 'w-[180px] shrink-0',
          visible: !hiddenCols.relatedTo,
          render: (r) => (r as Note).relatedTo || '—',
        },
        {
          key: 'lastModified',
          label: 'Last Modified',
          align: 'right',
          widthClass: 'flex-1',
          visible: !hiddenCols.lastModified,
          render: (r) => r.lastModified,
        },
      ];
    }

    if (entity === 'tasks') {
      return [
        {
          key: 'title',
          label: 'Title',
          widthClass: 'w-[260px] shrink-0',
          visible: !hiddenCols.title,
          render: (r) => <span className="font-medium text-[#0f0f0f]">{(r as Task).title}</span>,
        },
        {
          key: 'priority',
          label: 'Priority',
          widthClass: 'w-[110px] shrink-0',
          visible: !hiddenCols.priority,
          render: (r) => <StatusPill text={(r as Task).priority} />,
        },
        {
          key: 'assignedTo',
          label: 'Assigned To',
          widthClass: 'w-[190px] shrink-0',
          visible: !hiddenCols.assignedTo,
          render: (r) => (r as Task).assignedTo,
        },
        {
          key: 'status',
          label: 'Status',
          widthClass: 'w-[120px] shrink-0',
          visible: !hiddenCols.status,
          render: (r) => <StatusPill text={(r as Task).status} />,
        },
        {
          key: 'dueDate',
          label: 'Due Date',
          widthClass: 'w-[130px] shrink-0',
          visible: !hiddenCols.dueDate,
          render: (r) => (r as Task).dueDate,
        },
        {
          key: 'lastModified',
          label: 'Last Modified',
          align: 'right',
          widthClass: 'flex-1',
          visible: !hiddenCols.lastModified,
          render: (r) => r.lastModified,
        },
      ];
    }

    return [
      {
        key: 'subject',
        label: 'Subject',
        widthClass: 'w-[210px] shrink-0',
        visible: !hiddenCols.subject,
        render: (r) => <span className="font-medium text-[#0f0f0f]">{(r as CallLog).subject}</span>,
      },
      {
        key: 'telephonyMedium',
        label: 'Medium',
        widthClass: 'w-[100px] shrink-0',
        visible: !hiddenCols.telephonyMedium,
        render: (r) => (r as CallLog).telephonyMedium,
      },
      {
        key: 'type',
        label: 'Type',
        widthClass: 'w-[100px] shrink-0',
        visible: !hiddenCols.type,
        render: (r) => (r as CallLog).type,
      },
      {
        key: 'status',
        label: 'Status',
        widthClass: 'w-[120px] shrink-0',
        visible: !hiddenCols.status,
        render: (r) => <StatusPill text={(r as CallLog).status} />,
      },
      {
        key: 'duration',
        label: 'Duration',
        widthClass: 'w-[90px] shrink-0',
        visible: !hiddenCols.duration,
        render: (r) => (r as CallLog).duration,
      },
      {
        key: 'fromNumber',
        label: 'From Number',
        widthClass: 'w-[140px] shrink-0',
        visible: !hiddenCols.fromNumber,
        render: (r) => (r as CallLog).fromNumber,
      },
      {
        key: 'toNumber',
        label: 'To Number',
        widthClass: 'w-[140px] shrink-0',
        visible: !hiddenCols.toNumber,
        render: (r) => (r as CallLog).toNumber,
      },
      {
        key: 'lastModified',
        label: 'Last Modified',
        align: 'right',
        widthClass: 'flex-1',
        visible: !hiddenCols.lastModified,
        render: (r) => r.lastModified,
      },
    ];
  }, [entity, hiddenCols, crmState.settings.currency]);

  const kanbanColumns: KanbanColumn[] = useMemo(() => {
    const stages =
      entity === 'leads'
        ? ['New', 'Contacted', 'Qualified', 'Nurture', 'Junk']
        : entity === 'deals'
          ? ['Qualification', 'Proposal', 'Negotiation', 'Won', 'Lost']
          : entity === 'tasks'
            ? ['Todo', 'In Progress', 'Done']
            : entity === 'contacts'
              ? ['Active', 'Lead', 'Inactive']
              : entity === 'call-logs'
                ? ['Completed', 'Missed', 'No Answer', 'In Progress']
                : ['All'];

    return stages.map((stage) => {
      const stageRows =
        stage === 'All'
          ? filteredRows
          : filteredRows.filter(
              (r) => String((r as unknown as Record<string, unknown>).status ?? '') === stage
            );
      return {
        key: stage,
        label: stage,
        items: stageRows.map((r) => {
          const rec = r as unknown as Record<string, unknown>;
          return {
            id: r.id,
            title: String(rec.fullName || rec.title || rec.name || rec.subject || 'Item'),
            subtitle: String(
              rec.organization || rec.email || rec.industry || rec.content || rec.toNumber || ''
            ),
            badge: rec.amount
              ? formatMoney(Number(rec.amount), crmState.settings.currency)
              : rec.priority
                ? String(rec.priority)
                : rec.source
                  ? String(rec.source)
                  : undefined,
            meta: r.lastModified,
          };
        }),
      };
    });
  }, [entity, filteredRows, crmState.settings.currency]);

  const groupedSections = useMemo(() => {
    const effectiveGroup =
      groupField || (viewMode === 'group-by' ? (entity === 'organizations' ? 'industry' : 'status') : '');
    if (!effectiveGroup) return null;
    const map = new Map<string, AnyCrmRecord[]>();
    filteredRows.forEach((row) => {
      const val = String((row as unknown as Record<string, unknown>)[effectiveGroup] || 'Uncategorized');
      const existing = map.get(val) ?? [];
      existing.push(row);
      map.set(val, existing);
    });
    return Array.from(map.entries());
  }, [filteredRows, groupField, viewMode, entity]);

  const emptyState = EMPTY_STATES[entity];

  const handleExportCsv = (onlyIds?: string[]) => {
    const idFilter = onlyIds ? new Set(onlyIds) : null;
    const rowsToExport = idFilter
      ? filteredRows.filter((r) => idFilter.has(r.id))
      : filteredRows;
    const keys =
      rowsToExport.length > 0
        ? Object.keys(rowsToExport[0])
        : baseColumns.map((c) => c.key);
    const csv = [
      keys.join(','),
      ...rowsToExport.map((r) =>
        keys
          .map((k) => `"${String((r as unknown as Record<string, unknown>)[k] ?? '').replace(/"/g, '""')}"`)
          .join(',')
      ),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${entity}${rowsToExport.length === 0 ? '-template' : ''}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const statusOptions =
    entity === 'leads'
      ? ['New', 'Contacted', 'Qualified', 'Nurture', 'Junk']
      : entity === 'deals'
        ? ['Qualification', 'Proposal', 'Negotiation', 'Won', 'Lost']
        : entity === 'contacts'
          ? ['Active', 'Lead', 'Inactive']
          : entity === 'tasks'
            ? ['Todo', 'In Progress', 'Done']
            : entity === 'call-logs'
              ? ['Completed', 'Missed', 'No Answer', 'In Progress']
              : [];

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <FilterToolbar
        entity={entity}
        fields={FILTER_CONFIGS[entity]}
        values={filters}
        onChangeValue={(key, val) => onChangeFilters({ ...filters, [key]: val })}
        onClearAll={() => onChangeFilters({})}
        showGroupButton={entity === 'leads' || entity === 'deals'}
        groupField={groupField}
        groupOptions={
          entity === 'leads'
            ? [
                { key: 'status', label: 'Status' },
                { key: 'source', label: 'Source' },
              ]
            : [
                { key: 'status', label: 'Status' },
                { key: 'organization', label: 'Organization' },
              ]
        }
        onChangeGroupField={onChangeGroupField}
        showColumnsButton={entity !== 'notes'}
        columns={baseColumns.map((c) => ({ key: c.key, label: c.label, visible: c.visible }))}
        onToggleColumn={(key) =>
          setHiddenCols((prev) => ({ ...prev, [key]: !prev[key] }))
        }
        sortConfig={sortConfig}
        sortOptions={baseColumns.map((c) => ({ key: c.key, label: c.label }))}
        onChangeSort={onChangeSort}
        isRefreshing={isRefreshing}
        onRefresh={() => {
          setIsRefreshing(true);
          setTimeout(() => setIsRefreshing(false), 350);
        }}
        onImportClick={onImportClick}
        onExportCsv={handleExportCsv}
      />

      {viewMode === 'kanban' ? (
        <KanbanView
          columns={kanbanColumns}
          onCardClick={(id) => {
            const found = filteredRows.find((r) => r.id === id);
            if (found) onSelectRecord(entity, found);
          }}
          onAddInColumn={(stage) => onCreateClick(stage === 'All' ? undefined : stage)}
          onMoveCard={(id, nextStage) => onMoveRecordStage(entity, id, nextStage)}
        />
      ) : filteredRows.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center px-6 pb-16 text-center">
          <img alt="" src={emptyState.icon} className="mb-[12px] size-[30px]" />
          <p className="text-[16px] font-medium leading-[21.6px] tracking-[0.24px] text-[#171717]">
            {rawRows.length > 0 ? `No matching ${entity.replace('-', ' ')}` : emptyState.title}
          </p>
          <p className="mt-[4px] max-w-[489px] text-[14px] leading-[21px] tracking-[0.28px] text-[#525252]">
            {rawRows.length > 0
              ? 'Try clearing or adjusting your active filters.'
              : emptyState.description}
          </p>
          <div className="mt-[16px] flex flex-wrap items-center justify-center gap-[8px]">
            <button
              type="button"
              onClick={() => onCreateClick()}
              className="flex h-[28px] items-center gap-[6px] rounded-[8px] bg-[#171717] px-[10px] text-[14px] tracking-[0.28px] text-white transition-colors hover:bg-[#2c2c2c]"
            >
              <Plus className="size-[15px]" strokeWidth={2} />
              <span>Create</span>
            </button>
            {emptyState.showImport && (
              <button
                type="button"
                onClick={onImportClick}
                className="flex h-[28px] items-center gap-[6px] rounded-[8px] bg-[#f3f3f3] px-[10px] text-[14px] tracking-[0.28px] text-[#171717] transition-colors hover:bg-[#e8e8e8]"
              >
                <Upload className="size-[14px]" strokeWidth={1.75} />
                <span>Import</span>
              </button>
            )}
            <button
              type="button"
              onClick={onDocumentationClick}
              className="flex h-[28px] items-center gap-[6px] rounded-[8px] border border-[#e2e2e2] bg-white px-[10px] text-[14px] tracking-[0.28px] text-[#171717] transition-colors hover:bg-[#fafafa]"
            >
              <BookOpen className="size-[14px]" strokeWidth={1.75} />
              <span>Documentation</span>
            </button>
          </div>
        </div>
      ) : groupedSections ? (
        <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-[20px] pb-[20px]">
          {groupedSections.map(([groupName, groupRows]) => (
            <div key={groupName} className="overflow-hidden rounded-[10px] border border-[#ededed] bg-white">
              <div className="flex items-center justify-between border-b border-[#ededed] bg-[#f8f8f8] px-3 py-2">
                <span className="text-[13px] font-medium text-[#171717]">{groupName}</span>
                <span className="text-[12px] text-[#7c7c7c]">{groupRows.length}</span>
              </div>
              <div className="divide-y divide-[#f3f3f3]">
                {groupRows.map((row) => (
                  <button
                    key={row.id}
                    type="button"
                    onClick={() => onSelectRecord(entity, row)}
                    className="flex w-full items-center justify-between px-3 py-2.5 text-left text-[13px] hover:bg-[#fafafa]"
                  >
                    <span className="font-medium text-[#0f0f0f]">
                      {String(
                        (row as unknown as Record<string, unknown>).fullName ||
                          (row as unknown as Record<string, unknown>).title ||
                          (row as unknown as Record<string, unknown>).name ||
                          (row as unknown as Record<string, unknown>).subject
                      )}
                    </span>
                    <span className="text-[#7c7c7c]">{row.lastModified}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <DataTable
          rows={filteredRows}
          columns={baseColumns}
          pageSize={pageSize}
          statusOptions={statusOptions}
          onChangePageSize={setPageSize}
          onRowClick={(row) => onSelectRecord(entity, row)}
          onDeleteSelected={(ids) => onDeleteRecords(entity, ids)}
          onBulkStatusChange={(ids, nextStatus) => {
            ids.forEach((id) => onMoveRecordStage(entity, id, nextStatus));
          }}
          onExportSelected={(ids) => handleExportCsv(ids)}
        />
      )}
    </div>
  );
}
