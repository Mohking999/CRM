import { formatMoney } from '../utils/crmEngine';
import type { CrmState } from '../types/crm';

export function createAssistantReply(prompt: string, state: CrmState): string {
  const lower = prompt.toLowerCase();
  const currency = state.settings.currency;
  const totalDealsValue = state.deals.reduce((sum, d) => sum + d.amount, 0);
  const wonValue = state.deals
    .filter((d) => d.status === 'Won')
    .reduce((sum, d) => sum + d.amount, 0);
  const openTasks = state.tasks.filter((t) => t.status !== 'Done');

  if (lower.includes('pipeline') || lower.includes('deal') || lower.includes('stalled')) {
    if (state.deals.length === 0) {
      return `Your pipeline currently has 0 deals (${formatMoney(0, currency)} total). Create a deal from the Deals page to track active pipeline stages.`;
    }
    return `Pipeline summary: ${state.deals.length} deals totaling ${formatMoney(totalDealsValue, currency)} (${formatMoney(wonValue, currency)} closed won). ${
      state.deals.filter((d) => d.status === 'Qualification' || d.status === 'Proposal').length
    } deals are in early/mid stages and may need follow-up.`;
  }

  if (lower.includes('behind') || lower.includes('replies') || lower.includes('task')) {
    return `Workspace currently has ${openTasks.length} open task(s), ${state.leads.length} lead(s), and ${state.callLogs.length} logged call(s). ${
      openTasks.length > 0
        ? `Top priority: "${openTasks[0].title}" (due ${openTasks[0].dueDate}, assigned to ${openTasks[0].assignedTo}).`
        : 'Everything is caught up — no overdue follow-ups.'
    }`;
  }

  if (lower.includes('setting') || lower.includes('workflow') || lower.includes('automation')) {
    const activeWfs = state.settings.workflows.filter((w) => w.enabled).length;
    const activeRules = state.settings.assignmentRules.filter((r) => r.enabled).length;
    const activeSlas = state.settings.slaPolicies.filter((s) => s.enabled).length;
    return `Active automation setup: ${activeWfs} workflow(s), ${activeRules} assignment rule(s), ${activeSlas} SLA policy(ies), and enrichment is ${
      state.settings.enrichment.enabled ? 'enabled' : 'disabled'
    }.`;
  }

  return `CRM snapshot (${state.settings.brandName}): ${state.leads.length} leads, ${state.deals.length} deals (${formatMoney(totalDealsValue, currency)}), ${state.contacts.length} contacts, ${state.organizations.length} organizations, ${state.tasks.length} tasks, and ${state.callLogs.length} call logs.`;
}
