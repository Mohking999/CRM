import type {
  CallLog,
  Contact,
  CrmSettings,
  CrmState,
  DashboardDateRange,
  Deal,
  EntityPageId,
  Lead,
  Note,
  NotificationItem,
  Organization,
  Task,
} from '../types/crm';

export const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  DZD: 'DZD ',
  INR: '₹',
};

export function formatMoney(
  amount: number,
  currency = 'USD',
  precision = 0,
  numberFormat: CrmSettings['numberFormat'] = '#,###.##'
): string {
  const symbol = CURRENCY_SYMBOLS[currency] ?? '$';
  const locale =
    numberFormat === '#.###,##'
      ? 'de-DE'
      : numberFormat === '#,##,###.##'
        ? 'en-IN'
        : 'en-US';
  const formatted = new Intl.NumberFormat(locale, {
    minimumFractionDigits: precision,
    maximumFractionDigits: precision,
  }).format(amount);
  return `${symbol}${formatted}`;
}

export function formatTimestamp(
  timezone = 'UTC',
  date = new Date(),
  timeFormat: CrmSettings['timeFormat'] = '12 Hour'
): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      timeZone: timezone || 'UTC',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: timeFormat === '12 Hour',
    }).format(date);
  } catch {
    return date.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      hour12: timeFormat === '12 Hour',
    });
  }
}

export function isWithinDateRange(createdAt: string | undefined, range: DashboardDateRange | string): boolean {
  if (!createdAt) return true;
  const ts = Date.parse(createdAt);
  if (Number.isNaN(ts)) return true;
  const now = Date.now();
  const dayMs = 86_400_000;
  if (range === 'Last 7 Days') return now - ts <= 7 * dayMs;
  if (range === 'Last 30 Days' || range === 'Last month') return now - ts <= 30 * dayMs;
  if (range === 'Last 90 Days' || range === 'This quarter') return now - ts <= 90 * dayMs;
  if (range === 'This Year') {
    return new Date(ts).getFullYear() === new Date(now).getFullYear();
  }
  return true;
}

const DOMAIN_INDUSTRIES: Array<[RegExp, string]> = [
  [/cloud|aws|azure|host|infra|saas|app|io$/, 'SaaS & Cloud'],
  [/bank|fin|pay|cap|fund|invest/, 'Finance'],
  [/health|med|bio|care|clinic/, 'Healthcare'],
  [/shop|store|mart|retail|commerce/, 'Retail'],
  [/ai|ml|data|tech|soft|dev/, 'Software'],
];

function inferCompanyFromDomain(domainOrEmail: string) {
  const cleaned = domainOrEmail
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0];
  const host = cleaned.includes('@') ? cleaned.split('@')[1] ?? '' : cleaned;
  const base = host.split('.')[0] ?? '';
  if (!host || ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com'].includes(host)) {
    return null;
  }
  const companyName = base
    .split(/[-_]/g)
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(' ');
  const matchedIndustry = DOMAIN_INDUSTRIES.find(([re]) => re.test(host))?.[1] ?? 'Software';
  const website = `https://${host}`;
  return {
    companyName: companyName || host,
    industry: matchedIndustry,
    employees: '11-50',
    territory: host.endsWith('.eu') || host.endsWith('.fr') || host.endsWith('.de') ? 'Europe' : 'North America',
    website,
  };
}

export function enrichRecordFields<T extends Lead | Deal | Organization>(
  entity: 'leads' | 'deals' | 'organizations',
  record: T,
  settings: CrmSettings
): { updated: T; fieldsUpdated: string[] } {
  if (!settings.enrichment.enabled) {
    return { updated: record, fieldsUpdated: [] };
  }
  const rules = settings.enrichment.rules;
  const fieldsUpdated: string[] = [];

  if (entity === 'leads') {
    const lead = { ...(record as Lead) };
    const source = lead.website || lead.email;
    const inferred = inferCompanyFromDomain(source);
    if (inferred) {
      if (rules.companyName && !lead.organization) {
        lead.organization = inferred.companyName;
        fieldsUpdated.push('Organization');
      }
      if (rules.website && !lead.website) {
        lead.website = inferred.website;
        fieldsUpdated.push('Website');
      }
    }
    return { updated: lead as T, fieldsUpdated };
  }

  if (entity === 'deals') {
    const deal = { ...(record as Deal) };
    const inferred = inferCompanyFromDomain(deal.primaryEmail);
    if (inferred && rules.companyName && !deal.organization) {
      deal.organization = inferred.companyName;
      fieldsUpdated.push('Organization');
    }
    return { updated: deal as T, fieldsUpdated };
  }

  const org = { ...(record as Organization) };
  const inferred = inferCompanyFromDomain(org.website || `${org.name.toLowerCase().replace(/\s+/g, '')}.com`);
  if (inferred) {
    if (rules.website && !org.website) {
      org.website = inferred.website;
      fieldsUpdated.push('Website');
    }
    if (rules.industry && (!org.industry || org.industry === 'Software')) {
      org.industry = inferred.industry;
      fieldsUpdated.push('Industry');
    }
    if (rules.employees && !org.employees) {
      org.employees = inferred.employees;
      fieldsUpdated.push('Employees');
    }
    if (rules.territory && (!org.territory || org.territory === 'Global')) {
      org.territory = inferred.territory;
      fieldsUpdated.push('Territory');
    }
  }
  return { updated: org as T, fieldsUpdated };
}

function makeNotification(
  title: string,
  description: string,
  category: NotificationItem['category'],
  timezone: string
): NotificationItem {
  return {
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title,
    description,
    category,
    read: false,
    timestamp: formatTimestamp(timezone),
  };
}

/**
 * Applies active Assignment Rules, SLA Policies, Enrichment, and Workflow Automations
 * whenever a record is created or edited.
 */
export function applyCrmRulesOnSave(
  prevState: CrmState,
  entity: EntityPageId,
  rawRecord: Lead | Deal | Contact | Organization | Note | Task | CallLog,
  isEdit: boolean
): CrmState {
  const { settings, profile } = prevState;
  const nowIso = new Date().toISOString();
  const stamp = formatTimestamp(settings.timezone);
  const newNotifications: NotificationItem[] = [];
  const generatedTasks: Task[] = [];
  const generatedNotes: Note[] = [];
  const updatedSettings = { ...settings };

  let record: Lead | Deal | Contact | Organization | Note | Task | CallLog = {
    ...rawRecord,
    createdAt: (rawRecord as { createdAt?: string }).createdAt ?? nowIso,
    lastModified: stamp,
  };

  // 1. Auto-Enrichment on new records
  if (
    !isEdit &&
    settings.enrichment.enabled &&
    settings.enrichment.autoEnrich &&
    (entity === 'leads' || entity === 'deals' || entity === 'organizations')
  ) {
    const res = enrichRecordFields(entity, record as Lead | Deal | Organization, settings);
    record = res.updated;
    if (res.fieldsUpdated.length > 0) {
      newNotifications.push(
        makeNotification(
          'Auto-enrichment completed',
          `Populated ${res.fieldsUpdated.join(', ')} using up to ${settings.enrichment.maxPages} pages.`,
          entity === 'deals' ? 'Deals' : 'Leads',
          settings.timezone
        )
      );
    }
  }

  // 2. Assignment Rules (for new Leads, Deals, Tasks)
  if (!isEdit && (entity === 'leads' || entity === 'deals' || entity === 'tasks')) {
    const activeRule = settings.assignmentRules.find((r) => {
      if (!r.enabled) return false;
      if (!r.conditionField || r.conditionField === 'all') return true;
      const val = String(
        (record as unknown as Record<string, unknown>)[r.conditionField] ?? ''
      ).toLowerCase();
      return !r.conditionValue || val.includes(r.conditionValue.toLowerCase());
    });
    if (activeRule) {
      const pool = settings.users.length > 0 ? settings.users.map((u) => u.name) : [profile.name];
      let targetOwner = activeRule.assignTo || pool[0];
      if (targetOwner === 'Round Robin') {
        const count = prevState.leads.length + prevState.deals.length + prevState.tasks.length;
        targetOwner = pool[count % pool.length];
      }
      if (entity === 'tasks') {
        (record as Task).assignedTo = targetOwner;
      } else {
        (record as Lead | Deal).owner = targetOwner;
      }
      updatedSettings.assignmentRules = settings.assignmentRules.map((r) =>
        r.id === activeRule.id ? { ...r, lastRun: stamp } : r
      );
      newNotifications.push(
        makeNotification(
          `Assigned via "${activeRule.name}"`,
          `Assigned to ${targetOwner}.`,
          entity === 'leads' ? 'Leads' : entity === 'deals' ? 'Deals' : 'Tasks',
          settings.timezone
        )
      );
    }
  }

  // 3. SLA Policies
  if (!isEdit && (entity === 'leads' || entity === 'deals' || entity === 'tasks')) {
    const activeSla = settings.slaPolicies.find((s) => s.enabled);
    if (activeSla) {
      (record as Lead | Deal | Task).slaPolicyName = activeSla.name;
      (record as Lead | Deal | Task).slaStatus = 'On Track';
      updatedSettings.slaPolicies = settings.slaPolicies.map((s) =>
        s.id === activeSla.id ? { ...s, lastRun: stamp } : s
      );
    }
  }

  // 4. Workflow Automations
  const activeWorkflows = settings.workflows.filter((w) => {
    if (!w.enabled) return false;
    const trigger = w.trigger ?? (entity === 'leads' ? 'lead-created' : entity === 'deals' ? 'deal-created' : 'task-created');
    if (trigger === 'lead-created' && entity === 'leads' && !isEdit) return true;
    if (trigger === 'deal-created' && entity === 'deals' && !isEdit) return true;
    if (trigger === 'deal-won' && entity === 'deals' && (record as Deal).status === 'Won') return true;
    if (trigger === 'task-created' && entity === 'tasks' && !isEdit) return true;
    return false;
  });

  if (activeWorkflows.length > 0) {
    const wfIds = new Set(activeWorkflows.map((w) => w.id));
    updatedSettings.workflows = settings.workflows.map((w) =>
      wfIds.has(w.id) ? { ...w, lastRun: stamp } : w
    );
    const label =
      (record as Lead).fullName ||
      (record as Deal).title ||
      (record as Task).title ||
      entity;

    for (const wf of activeWorkflows) {
      const action = wf.action ?? 'notify';
      if (action === 'create-task' && entity !== 'tasks') {
        const due = new Date(Date.now() + 2 * 86_400_000).toISOString().slice(0, 10);
        generatedTasks.push({
          id: `tasks-wf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: `Follow up: ${label}`,
          priority: 'High',
          assignedTo: (record as Lead | Deal).owner || profile.name,
          status: 'Todo',
          dueDate: due,
          createdAt: nowIso,
          lastModified: stamp,
        });
      } else if (action === 'qualify-lead' && entity === 'leads') {
        (record as Lead).status = 'Qualified';
      } else if (action === 'log-note') {
        generatedNotes.push({
          id: `notes-wf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: `Workflow: ${wf.name}`,
          content: `Automated workflow "${wf.name}" ran for ${label}.`,
          relatedTo: label,
          author: profile.name,
          createdAt: nowIso,
          lastModified: stamp,
        });
      }
      newNotifications.push(
        makeNotification(
          `Workflow ran: ${wf.name}`,
          `Executed "${action}" on ${label}.`,
          entity === 'deals' ? 'Deals' : entity === 'tasks' ? 'Tasks' : 'Leads',
          settings.timezone
        )
      );
    }
  }

  const upsert = <T extends { id: string }>(list: T[], item: T) =>
    isEdit ? list.map((r) => (r.id === item.id ? item : r)) : [item, ...list];

  return {
    ...prevState,
    settings: updatedSettings,
    leads: entity === 'leads' ? upsert(prevState.leads, record as Lead) : prevState.leads,
    deals: entity === 'deals' ? upsert(prevState.deals, record as Deal) : prevState.deals,
    contacts: entity === 'contacts' ? upsert(prevState.contacts, record as Contact) : prevState.contacts,
    organizations:
      entity === 'organizations'
        ? upsert(prevState.organizations, record as Organization)
        : prevState.organizations,
    notes:
      entity === 'notes'
        ? upsert([...generatedNotes, ...prevState.notes], record as Note)
        : [...generatedNotes, ...prevState.notes],
    tasks:
      entity === 'tasks'
        ? upsert([...generatedTasks, ...prevState.tasks], record as Task)
        : [...generatedTasks, ...prevState.tasks],
    callLogs:
      entity === 'call-logs' ? upsert(prevState.callLogs, record as CallLog) : prevState.callLogs,
    notifications: [...newNotifications, ...prevState.notifications].slice(0, 60),
  };
}

export function convertLeadToDeal(prevState: CrmState, lead: Lead): { nextState: CrmState; deal: Deal } {
  const nowIso = new Date().toISOString();
  const stamp = formatTimestamp(prevState.settings.timezone);

  const deal: Deal = {
    id: `deals-${Date.now()}`,
    title: `${lead.organization || lead.fullName} Deal`,
    organization: lead.organization || '',
    status: 'Qualification',
    probability: 50,
    amount: 10000,
    primaryEmail: lead.email,
    owner: lead.owner || prevState.profile.name,
    slaPolicyName: lead.slaPolicyName,
    slaStatus: lead.slaStatus,
    createdAt: nowIso,
    lastModified: stamp,
  };

  const hasContact = prevState.contacts.some(
    (c) => (lead.email && c.email.toLowerCase() === lead.email.toLowerCase()) || c.name === lead.fullName
  );
  const newContact: Contact[] = hasContact
    ? []
    : [
        {
          id: `contacts-${Date.now() + 1}`,
          name: lead.fullName,
          email: lead.email,
          phone: lead.phone || '',
          organization: lead.organization,
          status: 'Active',
          createdAt: nowIso,
          lastModified: stamp,
        },
      ];

  const hasOrg =
    !lead.organization ||
    prevState.organizations.some((o) => o.name.toLowerCase() === lead.organization.toLowerCase());
  const newOrg: Organization[] = hasOrg
    ? []
    : [
        {
          id: `organizations-${Date.now() + 2}`,
          name: lead.organization,
          employees: '11-50',
          territory: 'North America',
          industry: 'Software',
          website: lead.website || '',
          createdAt: nowIso,
          lastModified: stamp,
        },
      ];

  const updatedLead: Lead = {
    ...lead,
    status: 'Qualified',
    lastModified: stamp,
  };

  const notif = makeNotification(
    'Lead converted to Deal',
    `${lead.fullName} converted into "${deal.title}".`,
    'Deals',
    prevState.settings.timezone
  );

  const stateWithRecords: CrmState = {
    ...prevState,
    leads: prevState.leads.map((l) => (l.id === lead.id ? updatedLead : l)),
    contacts: [...newContact, ...prevState.contacts],
    organizations: [...newOrg, ...prevState.organizations],
    notifications: [notif, ...prevState.notifications].slice(0, 60),
  };

  const nextState = applyCrmRulesOnSave(stateWithRecords, 'deals', deal, false);
  return { nextState, deal };
}
