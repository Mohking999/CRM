import type { CrmState, Deal, Lead } from '../types/crm';

export interface WhatsAppTemplate {
  id: string;
  label: string;
  buildText: (recipientName: string, senderName: string, context?: string) => string;
}

export const WHATSAPP_TEMPLATES: WhatsAppTemplate[] = [
  {
    id: 'intro',
    label: 'Premier contact (FR)',
    buildText: (recipientName, senderName, context) =>
      `Bonjour ${recipientName}, c'est ${senderName}. Suite à votre demande${
        context ? ` (${context})` : ''
      }, je suis disponible pour échanger par WhatsApp ou téléphone.`,
  },
  {
    id: 'visit',
    label: 'Proposition de visite (FR)',
    buildText: (recipientName, senderName, context) =>
      `Bonjour ${recipientName}, ici ${senderName}. Nous avons des biens correspondants à votre recherche${
        context ? ` (${context})` : ''
      }. Quand seriez-vous disponible pour une visite ?`,
  },
  {
    id: 'followup',
    label: 'Relance rapide (FR)',
    buildText: (recipientName, senderName) =>
      `Bonjour ${recipientName}, ${senderName} à l'appareil. Avez-vous eu le temps de consulter notre proposition ? Je reste à votre disposition.`,
  },
  {
    id: 'arabic',
    label: 'تواصل أولي (AR)',
    buildText: (recipientName, senderName) =>
      `السلام عليكم ${recipientName}، معك ${senderName}. بخصوص طلبكم، نحن في الخدمة للتواصل عبر الواتساب أو الهاتف.`,
  },
];

export function normalizeAlgerianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('00213')) return digits.slice(2);
  if (digits.startsWith('213')) return digits;
  if (digits.startsWith('0') && digits.length >= 9) return `213${digits.slice(1)}`;
  return digits;
}

export function formatTelHref(raw: string): string {
  const normalized = normalizeAlgerianPhone(raw);
  if (!normalized) return '';
  return `tel:+${normalized}`;
}

export function buildWhatsAppUrl(rawPhone: string, message: string): string {
  const normalized = normalizeAlgerianPhone(rawPhone);
  const text = encodeURIComponent(message);
  return normalized ? `https://wa.me/${normalized}?text=${text}` : `https://wa.me/?text=${text}`;
}

export interface OpportunityInsight {
  entity: 'leads' | 'deals';
  id: string;
  title: string;
  subtitle: string;
  phone?: string;
  score: number;
  tier: 'Hot' | 'Warm' | 'Cold';
  reasons: string[];
  record: Lead | Deal;
}

export interface RiskInsight {
  entity: 'leads' | 'deals';
  id: string;
  title: string;
  reason: string;
  severity: 'High' | 'Medium';
  phone?: string;
  record: Lead | Deal;
}

export interface MarketSegment {
  label: string;
  count: number;
}

export interface WorkspaceIntelligence {
  topOpportunities: OpportunityInsight[];
  atRiskItems: RiskInsight[];
  wilayaDemand: MarketSegment[];
  transactionSplit: MarketSegment[];
}

const KNOWN_WILAYAS = [
  'Alger',
  'Boumerdès',
  'Boumerdes',
  'Blida',
  'Tipaza',
  'Constantine',
  'Béjaïa',
  'Bejaia',
  'Oran',
  'Sétif',
  'Setif',
  'Tizi Ouzou',
  'Annaba',
];

function hoursSince(isoDate?: string): number | null {
  if (!isoDate) return null;
  const parsed = Date.parse(isoDate);
  if (Number.isNaN(parsed)) return null;
  return Math.max(0, (Date.now() - parsed) / 3_600_000);
}

function hasRecentOutreach(name: string, phone: string | undefined, state: CrmState): boolean {
  const lowerName = name.toLowerCase();
  const normPhone = phone ? normalizeAlgerianPhone(phone) : '';
  const hasCall = state.callLogs.some((c) => {
    const matchesTarget =
      c.subject.toLowerCase().includes(lowerName) ||
      (normPhone && normalizeAlgerianPhone(c.toNumber) === normPhone);
    if (!matchesTarget) return false;
    const h = hoursSince(c.createdAt);
    return h === null || h <= 72;
  });
  const hasNote = state.notes.some((n) => {
    const matches =
      n.relatedTo?.toLowerCase().includes(lowerName) ||
      n.title.toLowerCase().includes(lowerName);
    if (!matches) return false;
    const h = hoursSince(n.createdAt);
    return h === null || h <= 72;
  });
  return hasCall || hasNote;
}

export function scoreLeadOpportunity(lead: Lead): {
  score: number;
  tier: 'Hot' | 'Warm' | 'Cold';
  reasons: string[];
} {
  let score = 20;
  const reasons: string[] = [];
  const org = (lead.organization ?? '').toLowerCase();
  const budgetText = (lead.budget ?? org).toLowerCase();
  const txText = (lead.transaction ?? org).toLowerCase();
  const biensText = (lead.potentialProperties ?? org).toLowerCase();

  if (lead.phone?.trim()) {
    score += 20;
    reasons.push('Phone / WhatsApp reachable');
  }
  if (budgetText.includes('md')) {
    score += 25;
    reasons.push('High budget (Md DA)');
  } else if (/\b\d+\s*m\b/i.test(budgetText)) {
    score += 15;
    reasons.push('Mid budget (M DA)');
  }
  if (txText.includes('achat')) {
    score += 10;
    reasons.push('Purchase intent (Achat)');
  }
  if (biensText.includes('biens') && !biensText.includes('aucun bien')) {
    score += 15;
    reasons.push('Matching properties available');
  }
  if (lead.status === 'Qualified') {
    score += 15;
    reasons.push('Qualified lead');
  } else if (lead.status === 'Contacted' || lead.status === 'Nurture') {
    score += 10;
    reasons.push('Active follow-up');
  } else if (lead.status === 'Junk') {
    score -= 25;
  }

  const clamped = Math.max(5, Math.min(100, score));
  const tier: 'Hot' | 'Warm' | 'Cold' =
    clamped >= 70 ? 'Hot' : clamped >= 45 ? 'Warm' : 'Cold';
  return { score: clamped, tier, reasons };
}

export function computeWorkspaceIntelligence(state: CrmState): WorkspaceIntelligence {
  const leadOpps: OpportunityInsight[] = state.leads
    .filter((l) => l.status !== 'Junk')
    .map((lead) => {
      const { score, tier, reasons } = scoreLeadOpportunity(lead);
      return {
        entity: 'leads',
        id: lead.id,
        title: lead.fullName,
        subtitle: lead.organization || lead.email || lead.phone || lead.status,
        phone: lead.phone,
        score,
        tier,
        reasons,
        record: lead,
      };
    });

  const dealOpps: OpportunityInsight[] = state.deals
    .filter((d) => d.status !== 'Lost' && d.status !== 'Won')
    .map((deal) => {
      const score = Math.min(100, Math.round(deal.probability * 0.8 + (deal.amount > 0 ? 20 : 0)));
      const tier: 'Hot' | 'Warm' | 'Cold' =
        score >= 70 ? 'Hot' : score >= 45 ? 'Warm' : 'Cold';
      return {
        entity: 'deals',
        id: deal.id,
        title: deal.title,
        subtitle: `${deal.organization || 'Direct'} · ${deal.probability}%`,
        score,
        tier,
        reasons: [`Stage: ${deal.status}`, `Win probability: ${deal.probability}%`],
        record: deal,
      };
    });

  const topOpportunities = [...leadOpps, ...dealOpps]
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  const atRiskItems: RiskInsight[] = [];
  for (const lead of state.leads) {
    if (lead.status === 'Junk') continue;
    const touched = hasRecentOutreach(lead.fullName, lead.phone, state);
    const ageHours = hoursSince(lead.createdAt);
    if (lead.slaStatus === 'Breached') {
      atRiskItems.push({
        entity: 'leads',
        id: lead.id,
        title: lead.fullName,
        reason: `SLA ${lead.slaStatus}`,
        severity: 'High',
        phone: lead.phone,
        record: lead,
      });
    } else if (!touched && (ageHours === null || ageHours >= 24)) {
      atRiskItems.push({
        entity: 'leads',
        id: lead.id,
        title: lead.fullName,
        reason: 'No WhatsApp or phone follow-up logged yet',
        severity: lead.phone ? 'High' : 'Medium',
        phone: lead.phone,
        record: lead,
      });
    }
  }

  for (const deal of state.deals) {
    if (deal.status === 'Won' || deal.status === 'Lost') continue;
    const touched = hasRecentOutreach(deal.title, undefined, state);
    if (!touched && (deal.status === 'Proposal' || deal.status === 'Negotiation')) {
      atRiskItems.push({
        entity: 'deals',
        id: deal.id,
        title: deal.title,
        reason: `Stalled in ${deal.status} with no recent call/note`,
        severity: 'High',
        record: deal,
      });
    }
  }

  const wilayaCounts = new Map<string, number>();
  const txCounts = new Map<string, number>();

  for (const lead of state.leads) {
    const text = `${lead.wilaya ?? ''} ${lead.transaction ?? ''} ${lead.organization ?? ''} ${lead.website ?? ''}`;
    for (const w of KNOWN_WILAYAS) {
      if (text.toLowerCase().includes(w.toLowerCase())) {
        const canonical = w === 'Boumerdes' ? 'Boumerdès' : w === 'Bejaia' ? 'Béjaïa' : w === 'Setif' ? 'Sétif' : w;
        wilayaCounts.set(canonical, (wilayaCounts.get(canonical) ?? 0) + 1);
      }
    }
    if (/\bachat\b/i.test(text)) {
      txCounts.set('Achat', (txCounts.get('Achat') ?? 0) + 1);
    }
    if (/\blocation\b/i.test(text)) {
      txCounts.set('Location', (txCounts.get('Location') ?? 0) + 1);
    }
  }

  const wilayaDemand: MarketSegment[] = Array.from(wilayaCounts.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const transactionSplit: MarketSegment[] = Array.from(txCounts.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);

  return {
    topOpportunities,
    atRiskItems: atRiskItems.slice(0, 5),
    wilayaDemand,
    transactionSplit,
  };
}
