import { formatMoney, formatTimestamp } from '../utils/crmEngine';
import { computeWorkspaceIntelligence } from '../utils/crmIntelligence';
import type { CrmState, Lead, Task } from '../types/crm';

export interface FlowActionResult {
  reply: string;
  subAgentSteps: string[];
  mutateState?: (prev: CrmState) => CrmState;
}

export function runFlowPrompt(prompt: string, state: CrmState): FlowActionResult {
  const trimmed = prompt.trim();
  const lower = trimmed.toLowerCase();
  const currency = state.settings.currency;
  const totalDealsValue = state.deals.reduce((sum, d) => sum + d.amount, 0);
  const wonValue = state.deals
    .filter((d) => d.status === 'Won')
    .reduce((sum, d) => sum + d.amount, 0);
  const openTasks = state.tasks.filter((t) => t.status !== 'Done');

  // Actionable command: create task <title>
  const taskMatch = trimmed.match(/^(?:create|add)\s+task[:\s]+(.+)$/i);
  if (taskMatch?.[1]) {
    const title = taskMatch[1].trim();
    const stamp = formatTimestamp(state.settings.timezone);
    const due = new Date(Date.now() + 2 * 86_400_000).toISOString().slice(0, 10);
    const newTask: Task = {
      id: `tasks-flow-${Date.now()}`,
      title,
      priority: 'Medium',
      assignedTo: state.profile.name,
      status: 'Todo',
      dueDate: due,
      createdAt: new Date().toISOString(),
      lastModified: stamp,
    };
    return {
      reply: `Created task "${title}" assigned to ${state.profile.name} (due ${due}).`,
      subAgentSteps: [
        `Parsed intent: CREATE_TASK ("${title}")`,
        `Assigned owner: ${state.profile.name}`,
        `Inserted into Tasks & persisted to local storage`,
      ],
      mutateState: (prev) => ({
        ...prev,
        tasks: [newTask, ...prev.tasks],
      }),
    };
  }

  // Actionable command: create/add lead <name>
  const leadMatch = trimmed.match(/^(?:create|add)\s+lead[:\s]+(.+)$/i);
  if (leadMatch?.[1]) {
    const fullName = leadMatch[1].trim();
    const stamp = formatTimestamp(state.settings.timezone);
    const newLead: Lead = {
      id: `leads-flow-${Date.now()}`,
      fullName,
      email: '',
      organization: '',
      status: 'New',
      source: 'Website',
      owner: state.profile.name,
      createdAt: new Date().toISOString(),
      lastModified: stamp,
    };
    return {
      reply: `Created lead "${fullName}" (Status: New, Owner: ${state.profile.name}).`,
      subAgentSteps: [
        `Parsed intent: CREATE_LEAD ("${fullName}")`,
        `Initialized status=New, source=Website`,
        `Added to Leads pipeline`,
      ],
      mutateState: (prev) => ({
        ...prev,
        leads: [newLead, ...prev.leads],
      }),
    };
  }

  if (
    lower.includes('opportunit') ||
    lower.includes('best') ||
    lower.includes('top lead') ||
    lower.includes('priorit') ||
    lower.includes('hot')
  ) {
    const intel = computeWorkspaceIntelligence(state);
    if (intel.topOpportunities.length === 0) {
      return {
        reply: 'No active opportunities yet. Import or create leads and deals to rank opportunities.',
        subAgentSteps: ['Ran opportunity scoring across 0 active records'],
      };
    }
    const summary = intel.topOpportunities
      .slice(0, 3)
      .map((o, i) => `${i + 1}. ${o.title} (${o.tier} · ${o.score}/100 — ${o.reasons.slice(0, 2).join(', ')})`)
      .join(' | ');
    return {
      reply: `Top opportunities right now: ${summary}`,
      subAgentSteps: [
        `Scored ${state.leads.length} leads and ${state.deals.length} deals`,
        `Ranked top ${intel.topOpportunities.length} opportunities by budget, intent & reachability`,
      ],
    };
  }

  if (
    lower.includes('risk') ||
    lower.includes('risque') ||
    lower.includes('relance') ||
    lower.includes('follow') ||
    lower.includes('cold')
  ) {
    const intel = computeWorkspaceIntelligence(state);
    if (intel.atRiskItems.length === 0) {
      return {
        reply: 'No follow-up risk detected — all active leads and deals have recent outreach.',
        subAgentSteps: ['Checked call logs, notes, and SLA status across active records'],
      };
    }
    const summary = intel.atRiskItems
      .slice(0, 3)
      .map((r) => `• ${r.title}: ${r.reason}`)
      .join(' ');
    return {
      reply: `${intel.atRiskItems.length} item(s) need follow-up: ${summary}`,
      subAgentSteps: [
        `Scanned outreach history (calls & WhatsApp notes) for ${state.leads.length} leads`,
        `Flagged ${intel.atRiskItems.length} at-risk record(s)`,
      ],
    };
  }

  if (
    lower.includes('market') ||
    lower.includes('marché') ||
    lower.includes('marche') ||
    lower.includes('wilaya') ||
    lower.includes('trend') ||
    lower.includes('achat') ||
    lower.includes('location')
  ) {
    const intel = computeWorkspaceIntelligence(state);
    const wilayas =
      intel.wilayaDemand.map((w) => `${w.label} (${w.count})`).join(', ') || 'No regional data yet';
    const tx =
      intel.transactionSplit.map((t) => `${t.label}: ${t.count}`).join(' · ') || 'No transaction tags';
    return {
      reply: `Market demand — Wilayas: ${wilayas}. Transactions: ${tx}.`,
      subAgentSteps: [
        `Aggregated Wilaya and transaction demand across ${state.leads.length} leads`,
      ],
    };
  }

  if (lower.includes('pipeline') || lower.includes('deal') || lower.includes('stalled')) {
    const earlyDeals = state.deals.filter(
      (d) => d.status === 'Qualification' || d.status === 'Proposal'
    );
    if (state.deals.length === 0) {
      return {
        reply: `Your pipeline currently has 0 deals (${formatMoney(0, currency)} total). Try "create task Follow up with prospects" or add a deal from Deals.`,
        subAgentSteps: [
          'Queried deals collection (0 rows)',
          'Calculated total pipeline value: 0',
        ],
      };
    }
    return {
      reply: `Pipeline summary: ${state.deals.length} deal(s) totaling ${formatMoney(totalDealsValue, currency)} (${formatMoney(wonValue, currency)} closed won). ${earlyDeals.length} deal(s) are in Qualification/Proposal and may need follow-up.`,
      subAgentSteps: [
        `Scanned ${state.deals.length} deals across all stages`,
        `Summed open & won values in ${currency}`,
        `Identified ${earlyDeals.length} early/mid stage deals`,
      ],
    };
  }

  if (lower.includes('behind') || lower.includes('replies') || lower.includes('task')) {
    return {
      reply: `Workspace currently has ${openTasks.length} open task(s), ${state.leads.length} lead(s), and ${state.callLogs.length} logged call(s). ${
        openTasks.length > 0
          ? `Top priority: "${openTasks[0].title}" (due ${openTasks[0].dueDate}, assigned to ${openTasks[0].assignedTo}).`
          : 'Everything is caught up — no overdue follow-ups.'
      }`,
      subAgentSteps: [
        `Checked ${state.tasks.length} tasks (${openTasks.length} open)`,
        `Checked ${state.leads.length} leads & ${state.callLogs.length} call logs`,
      ],
    };
  }

  if (lower.includes('setting') || lower.includes('workflow') || lower.includes('automation')) {
    const activeWfs = state.settings.workflows.filter((w) => w.enabled).length;
    const activeRules = state.settings.assignmentRules.filter((r) => r.enabled).length;
    const activeSlas = state.settings.slaPolicies.filter((s) => s.enabled).length;
    return {
      reply: `Active automation setup: ${activeWfs} workflow(s), ${activeRules} assignment rule(s), ${activeSlas} SLA policy(ies), and enrichment is ${
        state.settings.enrichment.enabled ? 'enabled' : 'disabled'
      }.`,
      subAgentSteps: [
        'Inspected workflow, assignment, SLA & enrichment configs',
        'Verified active toggles and rule bindings',
      ],
    };
  }

  return {
    reply: `CRM snapshot (${state.settings.brandName}): ${state.leads.length} leads, ${state.deals.length} deals (${formatMoney(totalDealsValue, currency)}), ${state.contacts.length} contacts, ${state.organizations.length} organizations, ${state.tasks.length} tasks, and ${state.callLogs.length} call logs. Tip: type "create task <title>" or "create lead <name>" to run an action.`,
    subAgentSteps: [
      `Aggregated workspace counts for ${state.settings.brandName}`,
      `Read currency=${currency}, timezone=${state.settings.timezone}`,
    ],
  };
}

export function createAssistantReply(prompt: string, state: CrmState): string {
  return runFlowPrompt(prompt, state).reply;
}
