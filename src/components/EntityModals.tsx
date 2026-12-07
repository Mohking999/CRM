import { useState } from 'react';
import {
  ArrowRightLeft,
  Cloud,
  Mail,
  MessageCircle,
  Pencil,
  PhoneCall,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { UserProfile } from '../config/appConfig';
import {
  checkRemoteDbHealth,
  getApiBaseUrl,
  pushRemoteCrmState,
  setApiBaseUrl,
  type DbConnectionStatus,
} from '../utils/crmStorage';
import {
  buildWhatsAppUrl,
  formatTelHref,
  WHATSAPP_TEMPLATES,
} from '../utils/crmIntelligence';
import type {
  CallLog,
  Contact,
  CrmSettings,
  CrmState,
  CustomView,
  Deal,
  EntityPageId,
  Lead,
  Note,
  Organization,
  Task,
  ViewMode,
} from '../types/crm';
import { formatMoney, formatTimestamp } from '../utils/crmEngine';

export type AnyCrmRecord =
  | Lead
  | Deal
  | Contact
  | Organization
  | Note
  | Task
  | CallLog;

interface CreateRecordModalProps {
  entity: EntityPageId | null;
  profile: UserProfile;
  settings: CrmSettings;
  defaultStatus?: string;
  prefill?: Record<string, string>;
  initialRecord?: AnyCrmRecord | null;
  onClose: () => void;
  onSave: (entity: EntityPageId, record: AnyCrmRecord, isEdit: boolean) => void;
}

const ENTITY_SINGULAR: Record<EntityPageId, string> = {
  leads: 'Lead',
  deals: 'Deal',
  contacts: 'Contact',
  organizations: 'Organization',
  notes: 'Note',
  tasks: 'Task',
  'call-logs': 'Call Log',
};

function buildDefaultForm(
  entity: EntityPageId | null,
  profile: UserProfile,
  settings: CrmSettings,
  defaultStatus?: string,
  initialRecord?: AnyCrmRecord | null
): Record<string, string> {
  if (!entity) return {};
  if (initialRecord) {
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(initialRecord)) {
      out[k] = v === undefined || v === null ? '' : String(v);
    }
    return out;
  }
  const defaultMedium =
    settings.telephony.defaultMedium === 'Twilio' ||
    settings.telephony.defaultMedium === 'Exotel' ||
    settings.telephony.defaultMedium === 'Manual'
      ? settings.telephony.defaultMedium
      : 'Twilio';
  return {
    status:
      defaultStatus ||
      (entity === 'leads'
        ? 'New'
        : entity === 'deals'
          ? 'Qualification'
          : entity === 'contacts'
            ? 'Active'
            : entity === 'tasks'
              ? 'Todo'
              : entity === 'call-logs'
                ? 'Completed'
                : ''),
    source: 'Website',
    priority: 'Medium',
    telephonyMedium: defaultMedium,
    type: 'Outgoing',
    probability: '40',
    amount: '15000',
    dueDate: new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10),
    duration: '05m 00s',
    owner: profile.name,
    assignedTo: profile.name,
  };
}

export function CreateRecordModal({
  entity,
  profile,
  settings,
  defaultStatus,
  prefill,
  initialRecord = null,
  onClose,
  onSave,
}: CreateRecordModalProps) {
  const [form, setForm] = useState<Record<string, string>>(() => ({
    ...buildDefaultForm(entity, profile, settings, defaultStatus, initialRecord),
    ...(prefill ?? {}),
  }));

  if (!entity) return null;

  const isEdit = Boolean(initialRecord);
  const setField = (k: string, v: string) => setForm((p) => ({ ...p, [k]: v }));
  const teamOptions = Array.from(
    new Set([profile.name, ...settings.users.map((u) => u.name)].filter(Boolean))
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const id = initialRecord?.id ?? `${entity}-${Date.now()}`;
    const lastModified = formatTimestamp(settings.timezone);
    const createdAt =
      (initialRecord as { createdAt?: string } | null)?.createdAt ?? new Date().toISOString();

    if (entity === 'leads') {
      const rec: Lead = {
        id,
        fullName: form.fullName?.trim() || 'Untitled Lead',
        email: form.email?.trim() || '',
        organization: form.organization?.trim() || '',
        status: (form.status as Lead['status']) || 'New',
        source: (form.source as Lead['source']) || 'Website',
        phone: form.phone?.trim() || '',
        website: form.website?.trim() || '',
        wilaya: form.wilaya?.trim() || '',
        commune: form.commune?.trim() || '',
        transaction: form.transaction?.trim() || '',
        propertyType: form.propertyType?.trim() || '',
        budget: form.budget?.trim() || '',
        paymentMethod: form.paymentMethod?.trim() || '',
        potentialProperties: form.potentialProperties?.trim() || '',
        owner: form.owner?.trim() || profile.name,
        createdAt,
        lastModified,
      };
      onSave(entity, rec, isEdit);
    } else if (entity === 'deals') {
      const rec: Deal = {
        id,
        title: form.title?.trim() || 'Untitled Deal',
        organization: form.organization?.trim() || '',
        status: (form.status as Deal['status']) || 'Qualification',
        probability: Number(form.probability) || 40,
        amount: Number(form.amount) || 0,
        primaryEmail: form.primaryEmail?.trim() || '',
        owner: form.owner?.trim() || profile.name,
        createdAt,
        lastModified,
      };
      onSave(entity, rec, isEdit);
    } else if (entity === 'contacts') {
      const rec: Contact = {
        id,
        salutation: form.salutation?.trim() || '',
        name: form.name?.trim() || 'New Contact',
        email: form.email?.trim() || '',
        phone: form.phone?.trim() || '',
        gender: form.gender?.trim() || '',
        organization: form.organization?.trim() || '',
        designation: form.designation?.trim() || '',
        address: form.address?.trim() || '',
        status: (form.status as Contact['status']) || 'Active',
        createdAt,
        lastModified,
      };
      onSave(entity, rec, isEdit);
    } else if (entity === 'organizations') {
      const rec: Organization = {
        id,
        name: form.name?.trim() || 'New Organization',
        employees: form.employees?.trim() || '11-50',
        territory: form.territory?.trim() || 'Algeria',
        industry: form.industry?.trim() || 'Software',
        website: form.website?.trim() || '',
        createdAt,
        lastModified,
      };
      onSave(entity, rec, isEdit);
    } else if (entity === 'notes') {
      const rec: Note = {
        id,
        title: form.title?.trim() || 'Untitled Note',
        content: form.content?.trim() || '',
        relatedTo: form.relatedTo?.trim() || 'General',
        author: form.author?.trim() || profile.name,
        createdAt,
        lastModified,
      };
      onSave(entity, rec, isEdit);
    } else if (entity === 'tasks') {
      const rec: Task = {
        id,
        title: form.title?.trim() || 'New Task',
        priority: (form.priority as Task['priority']) || 'Medium',
        assignedTo: form.assignedTo?.trim() || profile.name,
        status: (form.status as Task['status']) || 'Todo',
        dueDate: form.dueDate || '2026-12-15',
        createdAt,
        lastModified,
      };
      onSave(entity, rec, isEdit);
    } else if (entity === 'call-logs') {
      const rec: CallLog = {
        id,
        subject: form.subject?.trim() || 'CRM Call',
        telephonyMedium: (form.telephonyMedium as CallLog['telephonyMedium']) || 'Twilio',
        type: (form.type as CallLog['type']) || 'Outgoing',
        status: (form.status as CallLog['status']) || 'Completed',
        duration: form.duration?.trim() || '05m 00s',
        fromNumber: form.fromNumber?.trim() || '+213 555 0100',
        toNumber: form.toNumber?.trim() || '+213 555 0199',
        note: form.note?.trim() || '',
        createdAt,
        lastModified,
      };
      onSave(entity, rec, isEdit);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(0,0,0,0.27)] p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="shadow-command-dialog w-full max-w-[460px] overflow-hidden rounded-[12px] bg-white">
        <div className="flex items-center justify-between border-b border-[#ededed] px-5 py-3.5">
          <h3 className="text-[15px] font-semibold text-[#0f0f0f]">
            {isEdit ? `Edit ${ENTITY_SINGULAR[entity]}` : `Create ${ENTITY_SINGULAR[entity]}`}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="flex size-7 items-center justify-center rounded-[8px] text-[#525252] hover:bg-[#f3f3f3]"
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5 p-5">
          {entity === 'leads' && (
            <>
              <FieldInput
                label="Full Name"
                required
                value={form.fullName ?? ''}
                onChange={(v) => setField('fullName', v)}
                placeholder="e.g. Amira Benali"
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FieldInput
                  label="Email"
                  type="email"
                  value={form.email ?? ''}
                  onChange={(v) => setField('email', v)}
                  placeholder="name@company.com"
                />
                <FieldInput
                  label="Organization"
                  value={form.organization ?? ''}
                  onChange={(v) => setField('organization', v)}
                  placeholder="Atlas Cloud"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FieldInput
                  label="Phone"
                  value={form.phone ?? ''}
                  onChange={(v) => setField('phone', v)}
                  placeholder="+213 555 0100"
                />
                <FieldInput
                  label="Website"
                  value={form.website ?? ''}
                  onChange={(v) => setField('website', v)}
                  placeholder="https://company.com"
                />
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <FieldSelect
                  label="Status"
                  value={form.status ?? 'New'}
                  options={['New', 'Contacted', 'Qualified', 'Nurture', 'Junk']}
                  onChange={(v) => setField('status', v)}
                />
                <FieldSelect
                  label="Source"
                  value={form.source ?? 'Website'}
                  options={['Website', 'Referral', 'LinkedIn', 'Cold Call', 'Campaign']}
                  onChange={(v) => setField('source', v)}
                />
                <FieldSelect
                  label="Owner"
                  value={form.owner ?? profile.name}
                  options={teamOptions}
                  onChange={(v) => setField('owner', v)}
                />
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <FieldInput
                  label="Wilaya"
                  value={form.wilaya ?? ''}
                  onChange={(v) => setField('wilaya', v)}
                  placeholder="e.g. Alger"
                />
                <FieldInput
                  label="Commune"
                  value={form.commune ?? ''}
                  onChange={(v) => setField('commune', v)}
                  placeholder="e.g. Dely Ibrahim"
                />
                <FieldSelect
                  label="Transaction"
                  value={form.transaction ?? ''}
                  options={['', 'achat', 'location']}
                  onChange={(v) => setField('transaction', v)}
                />
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <FieldInput
                  label="Property Type"
                  value={form.propertyType ?? ''}
                  onChange={(v) => setField('propertyType', v)}
                  placeholder="Villa, Appartements"
                />
                <FieldInput
                  label="Budget (DA)"
                  value={form.budget ?? ''}
                  onChange={(v) => setField('budget', v)}
                  placeholder="e.g. 0 à 4 Md"
                />
                <FieldInput
                  label="Payment"
                  value={form.paymentMethod ?? ''}
                  onChange={(v) => setField('paymentMethod', v)}
                  placeholder="normal / banque"
                />
              </div>
            </>
          )}

          {entity === 'deals' && (
            <>
              <FieldInput
                label="Deal Title"
                required
                value={form.title ?? ''}
                onChange={(v) => setField('title', v)}
                placeholder="e.g. Enterprise Annual License"
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FieldInput
                  label="Organization"
                  value={form.organization ?? ''}
                  onChange={(v) => setField('organization', v)}
                  placeholder="Atlas Cloud"
                />
                <FieldSelect
                  label="Status"
                  value={form.status ?? 'Qualification'}
                  options={['Qualification', 'Proposal', 'Negotiation', 'Won', 'Lost']}
                  onChange={(v) => setField('status', v)}
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FieldInput
                  label={`Amount (${settings.currency})`}
                  type="number"
                  value={form.amount ?? '15000'}
                  onChange={(v) => setField('amount', v)}
                />
                <FieldInput
                  label="Probability (%)"
                  type="number"
                  value={form.probability ?? '40'}
                  onChange={(v) => setField('probability', v)}
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FieldInput
                  label="Primary email"
                  type="email"
                  value={form.primaryEmail ?? ''}
                  onChange={(v) => setField('primaryEmail', v)}
                  placeholder="contact@company.com"
                />
                <FieldSelect
                  label="Owner"
                  value={form.owner ?? profile.name}
                  options={teamOptions}
                  onChange={(v) => setField('owner', v)}
                />
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <FieldInput
                  label="Wilaya"
                  value={form.wilaya ?? ''}
                  onChange={(v) => setField('wilaya', v)}
                  placeholder="e.g. Alger"
                />
                <FieldInput
                  label="Commune"
                  value={form.commune ?? ''}
                  onChange={(v) => setField('commune', v)}
                  placeholder="e.g. Dely Ibrahim"
                />
                <FieldSelect
                  label="Transaction"
                  value={form.transaction ?? ''}
                  options={['', 'achat', 'location']}
                  onChange={(v) => setField('transaction', v)}
                />
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <FieldInput
                  label="Property Type"
                  value={form.propertyType ?? ''}
                  onChange={(v) => setField('propertyType', v)}
                  placeholder="Villa, Appartements"
                />
                <FieldInput
                  label="Budget (DA)"
                  value={form.budget ?? ''}
                  onChange={(v) => setField('budget', v)}
                  placeholder="e.g. 0 à 4 Md"
                />
                <FieldInput
                  label="Payment"
                  value={form.paymentMethod ?? ''}
                  onChange={(v) => setField('paymentMethod', v)}
                  placeholder="normal / banque"
                />
              </div>
            </>
          )}

          {entity === 'contacts' && (
            <>
              <div className="grid grid-cols-[110px_1fr] gap-3">
                <FieldSelect
                  label="Salutation"
                  value={form.salutation ?? ''}
                  options={['', 'Mr', 'Ms', 'Mrs', 'Dr']}
                  onChange={(v) => setField('salutation', v)}
                />
                <FieldInput
                  label="Name"
                  required
                  value={form.name ?? ''}
                  onChange={(v) => setField('name', v)}
                  placeholder="Full name"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FieldInput
                  label="Email Address"
                  type="email"
                  value={form.email ?? ''}
                  onChange={(v) => setField('email', v)}
                  placeholder="email@domain.com"
                />
                <FieldInput
                  label="Mobile Number"
                  value={form.phone ?? ''}
                  onChange={(v) => setField('phone', v)}
                  placeholder="+213 555 0100"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FieldInput
                  label="Organization"
                  value={form.organization ?? ''}
                  onChange={(v) => setField('organization', v)}
                  placeholder="Company name"
                />
                <FieldInput
                  label="Designation"
                  value={form.designation ?? ''}
                  onChange={(v) => setField('designation', v)}
                  placeholder="Job title"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FieldSelect
                  label="Status"
                  value={form.status ?? 'Active'}
                  options={['Active', 'Lead', 'Inactive']}
                  onChange={(v) => setField('status', v)}
                />
                <FieldInput
                  label="Address"
                  value={form.address ?? ''}
                  onChange={(v) => setField('address', v)}
                  placeholder="City, Country"
                />
              </div>
            </>
          )}

          {entity === 'organizations' && (
            <>
              <FieldInput
                label="Organization Name"
                required
                value={form.name ?? ''}
                onChange={(v) => setField('name', v)}
                placeholder="e.g. Atlas Cloud"
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FieldSelect
                  label="No. of Employees"
                  value={form.employees ?? '11-50'}
                  options={['1-10', '11-50', '51-200', '201-500', '500+']}
                  onChange={(v) => setField('employees', v)}
                />
                <FieldSelect
                  label="Territory"
                  value={form.territory ?? 'Algeria'}
                  options={['Algeria', 'North America', 'Europe', 'MENA', 'APAC', 'LATAM']}
                  onChange={(v) => setField('territory', v)}
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FieldInput
                  label="Industry"
                  value={form.industry ?? ''}
                  onChange={(v) => setField('industry', v)}
                  placeholder="SaaS & Cloud"
                />
                <FieldInput
                  label="Website"
                  value={form.website ?? ''}
                  onChange={(v) => setField('website', v)}
                  placeholder="https://example.com"
                />
              </div>
            </>
          )}

          {entity === 'notes' && (
            <>
              <FieldInput
                label="Title"
                required
                value={form.title ?? ''}
                onChange={(v) => setField('title', v)}
                placeholder="Meeting summary"
              />
              <label className="flex flex-col gap-1 text-[12px] font-medium text-[#525252]">
                Content
                <textarea
                  rows={4}
                  value={form.content ?? ''}
                  onChange={(e) => setField('content', e.target.value)}
                  placeholder="Write call or meeting notes..."
                  className="rounded-[8px] border border-[#e2e2e2] bg-[#fafafa] p-2.5 text-[13px] text-[#171717] focus:border-[#171717] focus:bg-white focus:outline-none"
                />
              </label>
              <FieldInput
                label="Related To"
                value={form.relatedTo ?? ''}
                onChange={(v) => setField('relatedTo', v)}
                placeholder="Lead or Deal name"
              />
            </>
          )}

          {entity === 'tasks' && (
            <>
              <FieldInput
                label="Title"
                required
                value={form.title ?? ''}
                onChange={(v) => setField('title', v)}
                placeholder="e.g. Follow-up call"
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FieldSelect
                  label="Priority"
                  value={form.priority ?? 'Medium'}
                  options={['Low', 'Medium', 'High']}
                  onChange={(v) => setField('priority', v)}
                />
                <FieldSelect
                  label="Status"
                  value={form.status ?? 'Todo'}
                  options={['Todo', 'In Progress', 'Done']}
                  onChange={(v) => setField('status', v)}
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FieldSelect
                  label="Assigned To"
                  value={form.assignedTo ?? profile.name}
                  options={teamOptions}
                  onChange={(v) => setField('assignedTo', v)}
                />
                <FieldInput
                  label="Due Date"
                  type="date"
                  value={form.dueDate ?? '2026-12-15'}
                  onChange={(v) => setField('dueDate', v)}
                />
              </div>
            </>
          )}

          {entity === 'call-logs' && (
            <>
              <FieldInput
                label="Subject"
                required
                value={form.subject ?? ''}
                onChange={(v) => setField('subject', v)}
                placeholder="e.g. Discovery call"
              />
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <FieldSelect
                  label="Telephony Medium"
                  value={form.telephonyMedium ?? 'Twilio'}
                  options={['Twilio', 'Exotel', 'Manual']}
                  onChange={(v) => setField('telephonyMedium', v)}
                />
                <FieldSelect
                  label="Type"
                  value={form.type ?? 'Outgoing'}
                  options={['Outgoing', 'Incoming']}
                  onChange={(v) => setField('type', v)}
                />
                <FieldSelect
                  label="Status"
                  value={form.status ?? 'Completed'}
                  options={['Completed', 'Missed', 'No Answer', 'In Progress']}
                  onChange={(v) => setField('status', v)}
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FieldInput
                  label="From Number"
                  value={form.fromNumber ?? ''}
                  onChange={(v) => setField('fromNumber', v)}
                  placeholder="+213 555 0100"
                />
                <FieldInput
                  label="To Number"
                  value={form.toNumber ?? ''}
                  onChange={(v) => setField('toNumber', v)}
                  placeholder="+213 555 0142"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FieldInput
                  label="Duration"
                  value={form.duration ?? '05m 00s'}
                  onChange={(v) => setField('duration', v)}
                />
                <FieldInput
                  label="Note"
                  value={form.note ?? ''}
                  onChange={(v) => setField('note', v)}
                  placeholder="Call outcome..."
                />
              </div>
            </>
          )}

          <div className="mt-2 flex items-center justify-end gap-2 border-t border-[#ededed] pt-3">
            <button
              type="button"
              onClick={onClose}
              className="h-[30px] rounded-[8px] bg-[#f3f3f3] px-3 text-[13px] font-medium text-[#171717] hover:bg-[#e8e8e8]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-accent h-[30px] rounded-[8px] px-3.5 text-[13px] font-medium text-white"
            >
              {isEdit ? 'Save Changes' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function FieldInput({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  required = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="flex flex-col gap-1 text-[12px] font-medium text-[#525252]">
      {label}
      <input
        type={type}
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-[32px] rounded-[8px] border border-[#e2e2e2] bg-[#fafafa] px-2.5 text-[13px] font-normal text-[#171717] placeholder:text-[#999999] focus:border-[#171717] focus:bg-white focus:outline-none"
      />
    </label>
  );
}

function FieldSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
}) {
  return (
    <label className="flex flex-col gap-1 text-[12px] font-medium text-[#525252]">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-[32px] rounded-[8px] border border-[#e2e2e2] bg-[#fafafa] px-2 text-[13px] font-normal text-[#171717] focus:border-[#171717] focus:bg-white focus:outline-none"
      >
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
    </label>
  );
}

interface RecordDetailModalProps {
  detail: { entity: EntityPageId; record: AnyCrmRecord } | null;
  crmState: CrmState;
  dbStatus?: DbConnectionStatus;
  onClose: () => void;
  onEdit: (entity: EntityPageId, record: AnyCrmRecord) => void;
  onInlineUpdate?: (entity: EntityPageId, record: AnyCrmRecord) => void;
  onCreateDealForRecord?: (opts: { organization: string; primaryEmail: string; title: string }) => void;
  onDelete: (entity: EntityPageId, id: string) => void;
  onConvertLead: (lead: Lead) => void;
  onEnrichRecord: (entity: 'leads' | 'deals' | 'organizations', id: string) => string[];
  onQuickCall: (targetName: string, phoneNumber: string) => void;
  onWhatsAppFollowUp?: (payload: {
    recordName: string;
    phone: string;
    message: string;
    entity: EntityPageId;
  }) => void;
  onSendEmail: (payload: { to: string; subject: string; body: string; entity: EntityPageId; recordId: string; recordName: string }) => void;
  onToggleTaskDone: (task: Task) => void;
}

export function RecordDetailModal({
  detail,
  crmState,
  onClose,
  onEdit,
  onInlineUpdate,
  onCreateDealForRecord,
  onDelete,
  onConvertLead,
  onEnrichRecord,
  onQuickCall,
  onWhatsAppFollowUp,
  onSendEmail,
  onToggleTaskDone,
}: RecordDetailModalProps) {
  const [emailComposerOpen, setEmailComposerOpen] = useState(false);
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [whatsappOpen, setWhatsappOpen] = useState(false);
  const [whatsappMessage, setWhatsappMessage] = useState('');
  const [feedback, setFeedback] = useState('');
  const [rightTab, setRightTab] = useState<'deals' | 'notes'>('deals');

  if (!detail) return null;
  const { settings } = crmState;
  const rec = detail.record as unknown as Record<string, unknown>;
  const entries = Object.entries(detail.record).filter(
    ([k]) => k !== 'id' && k !== 'createdAt'
  );

  const canEnrich =
    settings.enrichment.enabled &&
    (detail.entity === 'leads' || detail.entity === 'deals' || detail.entity === 'organizations');

  const contactEmail = String(rec.email || rec.primaryEmail || '');
  const contactPhone = String(rec.phone || rec.toNumber || '');
  const recordName = String(rec.fullName || rec.title || rec.name || rec.subject || 'Record');
  const recordOrg = String(rec.organization || (detail.entity === 'organizations' ? recordName : ''));

  const relatedDeals = crmState.deals.filter(
    (d) =>
      (contactEmail && d.primaryEmail.toLowerCase() === contactEmail.toLowerCase()) ||
      (recordOrg && d.organization.toLowerCase() === recordOrg.toLowerCase()) ||
      d.title.toLowerCase().includes(recordName.toLowerCase())
  );
  const relatedNotes = crmState.notes.filter(
    (n) =>
      n.relatedTo.toLowerCase().includes(recordName.toLowerCase()) ||
      (recordOrg && n.relatedTo.toLowerCase().includes(recordOrg.toLowerCase()))
  );

  const openComposer = () => {
    const firstTemplate = settings.emailTemplates.find((t) => t.enabled) ?? settings.emailTemplates[0];
    setEmailSubject(
      firstTemplate?.subject || firstTemplate?.detail || `Following up — ${recordName}`
    );
    setEmailBody(
      (firstTemplate?.body || `Hi ${recordName},\n\nFollowing up regarding our discussion.`)
        .replace(/\{\{name\}\}/gi, recordName)
        .replace(/\{\{organization\}\}/gi, recordOrg)
    );
    setEmailComposerOpen((p) => !p);
  };

  const openWhatsAppComposer = () => {
    setEmailComposerOpen(false);
    setWhatsappMessage(
      WHATSAPP_TEMPLATES[0].buildText(recordName, crmState.profile.name, recordOrg)
    );
    setWhatsappOpen((p) => !p);
  };

  const inlineEditableKeys = new Set([
    'fullName',
    'title',
    'name',
    'email',
    'primaryEmail',
    'phone',
    'organization',
    'website',
    'designation',
    'address',
    'industry',
    'wilaya',
    'commune',
    'transaction',
    'propertyType',
    'budget',
    'paymentMethod',
    'potentialProperties',
  ]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(0,0,0,0.27)] p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="shadow-command-dialog flex max-h-[90vh] w-full max-w-[820px] flex-col overflow-hidden rounded-[12px] bg-white">
        {/* Top Breadcrumb Header matching Frappe Record Detail */}
        <div className="flex items-center justify-between border-b border-[#ededed] px-5 py-3">
          <div className="flex items-center gap-1.5 text-[13px]">
            <span className="text-[#7c7c7c]">{ENTITY_SINGULAR[detail.entity]}s</span>
            <span className="text-[#999999]">/</span>
            <span className="text-[#7c7c7c]">List</span>
            <span className="text-[#999999]">/</span>
            <span className="font-semibold text-[#0f0f0f]">{recordName}</span>
          </div>
          <div className="flex items-center gap-2">
            {onCreateDealForRecord && detail.entity !== 'deals' && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onCreateDealForRecord({
                    title: `${recordOrg || recordName} Deal`,
                    organization: recordOrg,
                    primaryEmail: contactEmail,
                  });
                }}
                className="flex h-[28px] items-center gap-1 rounded-[8px] border border-[#e2e2e2] bg-white px-2.5 text-[12px] font-medium text-[#171717] hover:bg-[#f3f3f3]"
              >
                <span>+ New Deal</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="flex size-7 items-center justify-center rounded-[8px] text-[#525252] hover:bg-[#f3f3f3]"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {/* Contextual Action Bar */}
        <div className="flex flex-wrap items-center gap-2 border-b border-[#ededed] bg-[#fafafa] px-5 py-2.5">
          {detail.entity === 'leads' && (detail.record as Lead).status !== 'Qualified' && (
            <button
              type="button"
              onClick={() => {
                onConvertLead(detail.record as Lead);
                onClose();
              }}
              className="btn-accent flex h-[28px] items-center gap-1.5 rounded-[8px] px-2.5 text-[12px] font-medium text-white"
            >
              <ArrowRightLeft className="size-3.5" />
              <span>Convert to Deal</span>
            </button>
          )}
          {canEnrich && (
            <button
              type="button"
              onClick={() => {
                const updated = onEnrichRecord(
                  detail.entity as 'leads' | 'deals' | 'organizations',
                  detail.record.id
                );
                setFeedback(
                  updated.length > 0
                    ? `Enriched: ${updated.join(', ')}`
                    : 'No missing company fields found for domain.'
                );
              }}
              className="flex h-[28px] items-center gap-1.5 rounded-[8px] border border-[#e2e2e2] bg-white px-2.5 text-[12px] font-medium text-[#171717] hover:bg-[#f3f3f3]"
            >
              <Sparkles className="size-3.5" />
              <span>Enrich</span>
            </button>
          )}
          {(detail.entity === 'leads' || detail.entity === 'deals' || detail.entity === 'contacts') && (
            <button
              type="button"
              onClick={openComposer}
              className="flex h-[28px] items-center gap-1.5 rounded-[8px] border border-[#e2e2e2] bg-white px-2.5 text-[12px] font-medium text-[#171717] hover:bg-[#f3f3f3]"
            >
              <Mail className="size-3.5" />
              <span>Send Email</span>
            </button>
          )}
          {(detail.entity === 'leads' || detail.entity === 'contacts') && (
            <>
              <button
                type="button"
                onClick={openWhatsAppComposer}
                className="flex h-[28px] items-center gap-1.5 rounded-[8px] bg-[#16a34a] px-2.5 text-[12px] font-medium text-white hover:bg-[#15803d]"
              >
                <MessageCircle className="size-3.5" />
                <span>WhatsApp</span>
              </button>
              <a
                href={formatTelHref(contactPhone || '+213 555 0199') || undefined}
                onClick={() => {
                  onQuickCall(recordName, contactPhone || '+213 555 0199');
                  setFeedback(
                    `Logged outgoing call to ${contactPhone || '+213 555 0199'}.`
                  );
                }}
                className="flex h-[28px] items-center gap-1.5 rounded-[8px] border border-[#e2e2e2] bg-white px-2.5 text-[12px] font-medium text-[#171717] hover:bg-[#f3f3f3]"
              >
                <PhoneCall className="size-3.5" />
                <span>Call</span>
              </a>
            </>
          )}
          {detail.entity === 'tasks' && (
            <button
              type="button"
              onClick={() => {
                onToggleTaskDone(detail.record as Task);
                onClose();
              }}
              className="flex h-[28px] items-center gap-1.5 rounded-[8px] border border-[#e2e2e2] bg-white px-2.5 text-[12px] font-medium text-[#171717] hover:bg-[#f3f3f3]"
            >
              <span>
                {(detail.record as Task).status === 'Done' ? 'Reopen Task' : 'Mark Done'}
              </span>
            </button>
          )}
        </div>

        {feedback && (
          <div className="mx-5 mt-3 rounded-[8px] bg-[#f3f3f3] px-3 py-1.5 text-[12px] font-medium text-[#171717]">
            {feedback}
          </div>
        )}

        {whatsappOpen && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const targetPhone = contactPhone || '';
              const url = buildWhatsAppUrl(targetPhone, whatsappMessage);
              window.open(url, '_blank', 'noopener,noreferrer');
              onWhatsAppFollowUp?.({
                recordName,
                phone: targetPhone,
                message: whatsappMessage,
                entity: detail.entity,
              });
              setWhatsappOpen(false);
              setFeedback(`Opened WhatsApp & logged follow-up for ${recordName}.`);
            }}
            className="mx-5 mt-3 flex flex-col gap-2 rounded-[10px] border border-[#bbf7d0] bg-[#f0fdf4] p-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#166534]">
              <span className="font-medium">
                WhatsApp to: {contactPhone || 'No phone saved (opens WhatsApp share)'}
              </span>
              <div className="flex flex-wrap gap-1">
                {WHATSAPP_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() =>
                      setWhatsappMessage(
                        tpl.buildText(recordName, crmState.profile.name, recordOrg)
                      )
                    }
                    className="rounded-[6px] border border-[#bbf7d0] bg-white px-2 py-0.5 text-[11px] font-medium text-[#166534] hover:bg-[#dcfce7]"
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>
            </div>
            <textarea
              rows={3}
              required
              value={whatsappMessage}
              onChange={(e) => setWhatsappMessage(e.target.value)}
              className="rounded-[8px] border border-[#bbf7d0] bg-white p-2 text-[12px] text-[#171717] focus:border-[#16a34a] focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setWhatsappOpen(false)}
                className="h-[28px] rounded-[8px] border border-[#e2e2e2] bg-white px-3 text-[12px] text-[#171717]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex h-[28px] items-center gap-1.5 rounded-[8px] bg-[#16a34a] px-3 text-[12px] font-medium text-white hover:bg-[#15803d]"
              >
                <MessageCircle className="size-3.5" />
                <span>Open WhatsApp &amp; Log</span>
              </button>
            </div>
          </form>
        )}

        {emailComposerOpen && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSendEmail({
                to: contactEmail || recordName,
                subject: emailSubject,
                body: emailBody,
                entity: detail.entity,
                recordId: detail.record.id,
                recordName,
              });
              setEmailComposerOpen(false);
              setFeedback(`Email sent & logged to ${contactEmail || recordName}.`);
            }}
            className="mx-5 mt-3 flex flex-col gap-2 rounded-[10px] border border-[#e2e2e2] bg-[#fafafa] p-3"
          >
            <div className="flex items-center justify-between text-[12px] text-[#525252]">
              <span>To: {contactEmail || 'No email saved (will log as Note)'}</span>
              <span>
                From: {settings.emailAccounts.find((a) => a.isDefault)?.name || settings.emailAccounts[0]?.name || 'Workspace Mailer'}
              </span>
            </div>
            {settings.emailTemplates.length > 0 && (
              <select
                defaultValue=""
                onChange={(e) => {
                  const tpl = settings.emailTemplates.find((t) => t.id === e.target.value);
                  if (tpl) {
                    setEmailSubject(tpl.subject || tpl.detail);
                    setEmailBody(
                      (tpl.body || tpl.detail)
                        .replace(/\{\{name\}\}/gi, recordName)
                        .replace(/\{\{organization\}\}/gi, recordOrg)
                    );
                  }
                }}
                className="h-[28px] rounded-[6px] border border-[#e2e2e2] bg-white px-2 text-[12px] text-[#171717]"
              >
                <option value="">Insert template...</option>
                {settings.emailTemplates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            )}
            <input
              type="text"
              required
              value={emailSubject}
              onChange={(e) => setEmailSubject(e.target.value)}
              placeholder="Subject"
              className="h-[30px] rounded-[6px] border border-[#e2e2e2] bg-white px-2.5 text-[12px] text-[#171717]"
            />
            <textarea
              rows={3}
              required
              value={emailBody}
              onChange={(e) => setEmailBody(e.target.value)}
              className="rounded-[6px] border border-[#e2e2e2] bg-white p-2 text-[12px] text-[#171717]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEmailComposerOpen(false)}
                className="h-[26px] rounded-[6px] bg-[#ededed] px-2.5 text-[12px] text-[#171717]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-accent h-[26px] rounded-[6px] px-3 text-[12px] font-medium text-white"
              >
                Send Email
              </button>
            </div>
          </form>
        )}

        {/* Split-Pane Body: Details on left, Related Deals/Notes tabs on right */}
        <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto md:grid-cols-[1.15fr_0.85fr]">
          <div className="border-b border-[#ededed] p-5 md:border-b-0 md:border-r">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex size-[36px] items-center justify-center rounded-full bg-[#f3f3f3] text-[15px] font-semibold uppercase text-[#7c7c7c]">
                  {recordName.charAt(0)}
                </span>
                <div>
                  <h4 className="text-[15px] font-semibold text-[#0f0f0f]">{recordName}</h4>
                  {recordOrg && <p className="text-[12px] text-[#7c7c7c]">{recordOrg}</p>}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onDelete(detail.entity, detail.record.id);
                  onClose();
                }}
                className="flex h-[28px] items-center gap-1 rounded-[8px] border border-[#f8d7da] bg-[#fff5f5] px-2.5 text-[12px] font-medium text-[#b42318] hover:bg-[#fee4e2]"
              >
                <Trash2 className="size-3.5" />
                <span>Delete</span>
              </button>
            </div>

            <p className="mb-2.5 text-[12px] font-semibold uppercase tracking-wide text-[#7c7c7c]">
              Details
            </p>
            <div className="flex flex-col gap-2">
              {entries.map(([key, value]) => {
                const display =
                  key === 'amount' && typeof value === 'number'
                    ? formatMoney(
                        value,
                        settings.currency,
                        settings.currencyPrecision,
                        settings.numberFormat
                      )
                    : String(value || '');
                const canInlineEdit = inlineEditableKeys.has(key) && Boolean(onInlineUpdate);
                return (
                  <div
                    key={key}
                    className="grid grid-cols-[120px_1fr] items-center gap-3 border-b border-[#f3f3f3] pb-1.5 text-[13px]"
                  >
                    <span className="capitalize text-[#7c7c7c]">
                      {key.replace(/([A-Z])/g, ' $1')}
                    </span>
                    {canInlineEdit ? (
                      <input
                        key={`${key}-${display}`}
                        type="text"
                        defaultValue={display}
                        onBlur={(e) => {
                          const nextVal = e.target.value.trim();
                          if (nextVal !== display) {
                            const updated = {
                              ...detail.record,
                              [key]: nextVal,
                            } as AnyCrmRecord;
                            onInlineUpdate?.(detail.entity, updated);
                            setFeedback(`Saved ${key}.`);
                          }
                        }}
                        placeholder={`Add ${key}...`}
                        className="h-[26px] rounded-[6px] bg-transparent px-1.5 text-[13px] font-medium text-[#171717] placeholder:text-[#999999] hover:bg-[#fafafa] focus:bg-[#f3f3f3] focus:outline-none"
                      />
                    ) : (
                      <span className="truncate font-medium text-[#171717]">
                        {display || '—'}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Pane: Related Deals / Notes */}
          <div className="flex flex-col bg-[#fafafa]">
            <div className="flex gap-4 border-b border-[#ededed] bg-white px-4 pt-3 text-[13px]">
              <button
                type="button"
                onClick={() => setRightTab('deals')}
                className={`border-b-2 pb-2 font-medium ${
                  rightTab === 'deals'
                    ? 'border-[#171717] text-[#171717]'
                    : 'border-transparent text-[#7c7c7c]'
                }`}
              >
                Deals ({relatedDeals.length})
              </button>
              <button
                type="button"
                onClick={() => setRightTab('notes')}
                className={`border-b-2 pb-2 font-medium ${
                  rightTab === 'notes'
                    ? 'border-[#171717] text-[#171717]'
                    : 'border-transparent text-[#7c7c7c]'
                }`}
              >
                Notes ({relatedNotes.length})
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {rightTab === 'deals' ? (
                relatedDeals.length === 0 ? (
                  <div className="flex h-full min-h-[160px] flex-col items-center justify-center text-center">
                    <p className="text-[13px] font-medium text-[#171717]">No Deals Found</p>
                    <p className="mt-1 max-w-[200px] text-[12px] text-[#7c7c7c]">
                      Use + New Deal to create a deal linked to {recordName}.
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {relatedDeals.map((d) => (
                      <div
                        key={d.id}
                        className="rounded-[8px] border border-[#ededed] bg-white p-2.5 text-[12px]"
                      >
                        <p className="font-medium text-[#171717]">{d.title}</p>
                        <p className="mt-0.5 text-[#7c7c7c]">
                          {d.status} ·{' '}
                          {formatMoney(
                            d.amount,
                            settings.currency,
                            settings.currencyPrecision,
                            settings.numberFormat
                          )}
                        </p>
                      </div>
                    ))}
                  </div>
                )
              ) : relatedNotes.length === 0 ? (
                <div className="flex h-full min-h-[160px] flex-col items-center justify-center text-center">
                  <p className="text-[13px] font-medium text-[#171717]">No Notes Found</p>
                  <p className="mt-1 max-w-[200px] text-[12px] text-[#7c7c7c]">
                    Emails and notes related to {recordName} appear here.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {relatedNotes.map((n) => (
                    <div
                      key={n.id}
                      className="rounded-[8px] border border-[#ededed] bg-white p-2.5 text-[12px]"
                    >
                      <p className="font-medium text-[#171717]">{n.title}</p>
                      <p className="mt-0.5 line-clamp-3 whitespace-pre-wrap text-[#525252]">
                        {n.content}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[#ededed] px-5 py-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              onEdit(detail.entity, detail.record);
            }}
            className="flex h-[30px] items-center gap-1.5 rounded-[8px] bg-[#f3f3f3] px-3 text-[13px] font-medium text-[#171717] hover:bg-[#e8e8e8]"
          >
            <Pencil className="size-3.5" />
            <span>Edit Form</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="btn-accent h-[30px] rounded-[8px] px-3.5 text-[13px] font-medium text-white"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

export type ActiveInfoModal =
  | null
  | 'import'
  | 'documentation'
  | 'create-view'
  | 'about'
  | 'cloud';

interface InfoModalProps {
  modal: ActiveInfoModal;
  activeEntity: EntityPageId | null;
  currentViewState?: {
    viewMode: ViewMode;
    filters: Record<string, string>;
    sortField: string;
    sortDirection: 'asc' | 'desc';
    groupField: string;
  };
  crmState: CrmState;
  dbStatus?: DbConnectionStatus;
  onClose: () => void;
  onImportRecords: (entity: EntityPageId, records: AnyCrmRecord[]) => void;
  onRestoreWorkspace: (state: CrmState) => void;
  onSaveCustomView?: (view: CustomView) => void;
  onDeleteCustomView?: (id: string) => void;
  onUpdateCloud?: (cloud: CrmSettings['cloudAccount']) => void;
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"' && line[i + 1] === '"') {
      cur += '"';
      i += 1;
    } else if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      result.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  result.push(cur.trim());
  return result;
}

export function InfoModal({
  modal,
  activeEntity,
  currentViewState,
  crmState,
  dbStatus = 'local',
  onClose,
  onImportRecords,
  onRestoreWorkspace,
  onSaveCustomView,
  onDeleteCustomView,
  onUpdateCloud,
}: InfoModalProps) {
  const [importStatus, setImportStatus] = useState<string>('');
  const [pastedImportText, setPastedImportText] = useState('');
  const [viewName, setViewName] = useState('');
  const [cloudEmail, setCloudEmail] = useState(
    crmState.settings.cloudAccount.email || crmState.profile.email
  );
  const [cloudApiUrl, setCloudApiUrl] = useState(() => getApiBaseUrl());
  const [cloudSyncing, setCloudSyncing] = useState(false);
  const [cloudFeedback, setCloudFeedback] = useState('');

  if (!modal) return null;

  const importRawText = (rawText: string, fileName = '') => {
    try {
      const text = rawText.replace(/^\uFEFF/, '');
      if (fileName.toLowerCase().endsWith('.json') || text.trim().startsWith('{')) {
        const parsed = JSON.parse(text) as Partial<CrmState>;
        if (parsed && (Array.isArray(parsed.leads) || Array.isArray(parsed.contacts))) {
          onRestoreWorkspace({
            ...crmState,
            ...parsed,
            profile: parsed.profile ?? crmState.profile,
            settings: parsed.settings ?? crmState.settings,
          });
          setImportStatus('Workspace JSON restored.');
          setTimeout(onClose, 500);
          return;
        }
      }

      const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
      if (lines.length < 2) {
        setImportStatus('CSV must include headers and at least one row.');
        return;
      }

      const headers = parseCsvLine(lines[0]).map((h) => h.replace(/^\uFEFF/, '').trim().toLowerCase());
      const targetEntity: EntityPageId = activeEntity ?? 'leads';
      const nowIso = new Date().toISOString();
      const stamp = formatTimestamp(crmState.settings.timezone);

      const records: AnyCrmRecord[] = lines.slice(1).map((line, idx) => {
        const cols = parseCsvLine(line);
        const row: Record<string, string> = {};
        headers.forEach((h, i) => {
          row[h] = cols[i] ?? '';
        });

        const id = `${targetEntity}-imp-${Date.now()}-${idx}`;
        const phone = row.phone || row['téléphone'] || row.telephone || row.tel || '';
        const locationSummary = [row.wilayas, row.commune].filter(Boolean).join(' - ');
        const realEstateDetails = [
          row.transaction,
          row.types,
          locationSummary,
          row['budget (da)'],
          row.paiement,
          row['biens potentiels'],
        ]
          .filter(Boolean)
          .join(' · ');

        if (targetEntity === 'leads') {
          return {
            id,
            fullName:
              row.fullname || row['full name'] || row.name || row.nom || `Lead ${idx + 1}`,
            email: row.email || '',
            organization: row.organization || row.company || realEstateDetails,
            status: (row.status as Lead['status']) || 'New',
            source: (row.source as Lead['source']) || 'Website',
            phone,
            website: row.website || '',
            wilaya: row.wilayas || row.wilaya || '',
            commune: row.commune || '',
            transaction: row.transaction || '',
            propertyType: row.types || row.propertytype || '',
            budget: row['budget (da)'] || row.budget || '',
            paymentMethod: row.paiement || row.paymentmethod || '',
            potentialProperties: row['biens potentiels'] || '',
            owner: crmState.profile.name,
            createdAt: nowIso,
            lastModified: row['date création'] || row['date creation'] || stamp,
          } satisfies Lead;
        }
        if (targetEntity === 'deals') {
          return {
            id,
            title: row.title || row.name || row.nom || `Deal ${idx + 1}`,
            organization: row.organization || realEstateDetails,
            status: (row.status as Deal['status']) || 'Qualification',
            probability: Number(row.probability) || 40,
            amount: Number(row.amount) || 0,
            primaryEmail: row.primaryemail || row['primary email'] || row.email || '',
            owner: crmState.profile.name,
            createdAt: nowIso,
            lastModified: row['date création'] || row['date creation'] || stamp,
          } satisfies Deal;
        }
        if (targetEntity === 'organizations') {
          return {
            id,
            name:
              row.name ||
              row['organization name'] ||
              row.nom ||
              locationSummary ||
              `Organization ${idx + 1}`,
            employees: row.employees || '11-50',
            territory: row.territory || row.wilayas || 'Algeria',
            industry: row.industry || row.types || 'Real Estate',
            website: row.website || '',
            createdAt: nowIso,
            lastModified: row['date création'] || row['date creation'] || stamp,
          } satisfies Organization;
        }
        return {
          id,
          name: row.name || row['full name'] || row.nom || `Contact ${idx + 1}`,
          email: row.email || row['email address'] || '',
          phone,
          organization: row.organization || realEstateDetails,
          status: (row.status as Contact['status']) || 'Active',
          createdAt: nowIso,
          lastModified: row['date création'] || row['date creation'] || stamp,
        } satisfies Contact;
      });

      onImportRecords(targetEntity, records);
      setImportStatus(`Imported ${records.length} record(s).`);
      setPastedImportText('');
      setTimeout(onClose, 500);
    } catch {
      setImportStatus('Could not parse input. Please check CSV or JSON format.');
    }
  };

  const handleFileImport = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    importRawText(text, file.name);
  };

  const entitySavedViews = activeEntity
    ? crmState.settings.customViews.filter((v) => v.entity === activeEntity)
    : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(0,0,0,0.27)] p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="shadow-command-dialog w-full max-w-[460px] overflow-hidden rounded-[12px] bg-white">
        <div className="flex items-center justify-between border-b border-[#ededed] px-5 py-3.5">
          <h3 className="text-[15px] font-semibold text-[#0f0f0f]">
            {modal === 'import' && 'Import CRM Records'}
            {modal === 'documentation' && 'CRM Documentation'}
            {modal === 'create-view' && 'Save Custom View'}
            {modal === 'about' && `About ${crmState.settings.brandName}`}
            {modal === 'cloud' && 'Cloud Workspace Sync'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="flex size-7 items-center justify-center rounded-[8px] text-[#525252] hover:bg-[#f3f3f3]"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="p-5 text-[13px] leading-[20px] text-[#525252]">
          {modal === 'import' && (
            <div className="flex flex-col gap-3">
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-[10px] border border-dashed border-[#d4d4d4] bg-[#fafafa] p-6 text-center transition-colors hover:border-[#999999]">
                <Upload className="mb-2 size-6 text-[#7c7c7c]" />
                <p className="font-medium text-[#171717]">Upload CSV or Workspace JSON</p>
                <p className="mt-1 text-[12px] text-[#7c7c7c]">
                  Import records into{' '}
                  {activeEntity ? ENTITY_SINGULAR[activeEntity] + 's' : 'your workspace'} from a
                  `.csv` spreadsheet or restore a `.json` backup.
                </p>
                <input
                  type="file"
                  accept=".csv,.json"
                  onChange={(e) => void handleFileImport(e.target.files?.[0])}
                  className="sr-only"
                />
                <span className="btn-accent mt-4 inline-flex h-[30px] items-center rounded-[8px] px-4 text-[13px] font-medium text-white">
                  Choose File
                </span>
              </label>
              <div className="flex flex-col gap-2">
                <p className="text-[12px] font-medium text-[#171717]">Or Paste CSV / JSON</p>
                <textarea
                  rows={4}
                  value={pastedImportText}
                  onChange={(e) => setPastedImportText(e.target.value)}
                  placeholder='Paste CSV rows (e.g. "NOM","TÉLÉPHONE","TRANSACTION",...) or JSON here'
                  className="w-full rounded-[8px] border border-[#e2e2e2] bg-white p-2.5 text-[12px] text-[#171717] placeholder:text-[#999999] focus:border-[#171717] focus:outline-none"
                />
                <button
                  type="button"
                  disabled={!pastedImportText.trim()}
                  onClick={() => importRawText(pastedImportText)}
                  className="btn-accent h-[30px] w-full rounded-[8px] text-[13px] font-medium text-white disabled:opacity-50"
                >
                  Import Pasted Data
                </button>
              </div>
              {importStatus && (
                <p className="text-center text-[12px] font-medium text-[#171717]">
                  {importStatus}
                </p>
              )}
            </div>
          )}

          {modal === 'documentation' && (
            <div className="flex flex-col gap-2.5">
              <p className="font-medium text-[#171717]">Quick Guide</p>
              <p>
                • Use <strong>Ctrl + K</strong> anywhere to search records, run commands, or jump
                between views.
              </p>
              <p>
                • Use <strong>Ctrl + I</strong> to open the AI Assistant drawer.
              </p>
              <p>
                • Click any row or card to <strong>Convert</strong>, <strong>Enrich</strong>,{' '}
                <strong>Email</strong>, <strong>Call</strong>, <strong>Edit</strong>, or{' '}
                <strong>Delete</strong>.
              </p>
              <p>
                • Configure <strong>Workflows, Assignment Rules, SLA, Forms, and App Menu</strong>{' '}
                from Settings.
              </p>
            </div>
          )}

          {modal === 'create-view' && activeEntity && currentViewState && (
            <div className="flex flex-col gap-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!viewName.trim() || !onSaveCustomView) return;
                  onSaveCustomView({
                    id: `view-${Date.now()}`,
                    name: viewName.trim(),
                    entity: activeEntity,
                    viewMode: currentViewState.viewMode,
                    filters: currentViewState.filters,
                    sortField: currentViewState.sortField,
                    sortDirection: currentViewState.sortDirection,
                    groupField: currentViewState.groupField,
                  });
                  setViewName('');
                  onClose();
                }}
                className="flex flex-col gap-3"
              >
                <p>
                  Save the active <strong>{currentViewState.viewMode}</strong> layout, filters, and
                  sort order as a reusable view for <strong>{activeEntity}</strong>.
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={viewName}
                    onChange={(e) => setViewName(e.target.value)}
                    placeholder="e.g. Qualified Website Leads"
                    className="h-[32px] flex-1 rounded-[8px] border border-[#e2e2e2] px-3 text-[13px] text-[#171717] focus:border-[#171717] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="btn-accent h-[32px] rounded-[8px] px-3.5 text-[13px] font-medium text-white"
                  >
                    Save View
                  </button>
                </div>
              </form>

              {entitySavedViews.length > 0 && (
                <div className="border-t border-[#ededed] pt-3">
                  <p className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-[#7c7c7c]">
                    Saved Views
                  </p>
                  <div className="flex flex-col gap-1.5">
                    {entitySavedViews.map((v) => (
                      <div
                        key={v.id}
                        className="flex items-center justify-between rounded-[8px] border border-[#ededed] px-3 py-1.5"
                      >
                        <span className="font-medium text-[#171717]">
                          {v.name}{' '}
                          <span className="font-normal text-[#7c7c7c]">({v.viewMode})</span>
                        </span>
                        {onDeleteCustomView && (
                          <button
                            type="button"
                            onClick={() => onDeleteCustomView(v.id)}
                            className="rounded p-1 text-[#7c7c7c] hover:bg-[#f3f3f3] hover:text-[#171717]"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {modal === 'create-view' && (!activeEntity || !currentViewState) && (
            <p>Open any CRM module (Leads, Deals, Contacts, Tasks, etc.) to save a custom view.</p>
          )}

          {modal === 'about' && (
            <div className="flex flex-col gap-2.5">
              <div className="rounded-[10px] border border-[#ededed] bg-[#fafafa] p-3.5">
                <p className="text-[14px] font-semibold text-[#171717]">
                  {crmState.settings.brandName} Workspace
                </p>
                <p className="mt-1 text-[12px] text-[#7c7c7c]">
                  Version 2.0 ·{' '}
                  {dbStatus === 'connected'
                    ? 'Prisma DB Connected'
                    : dbStatus === 'checking'
                      ? 'Checking Prisma DB...'
                      : 'Local Storage Fallback'}{' '}
                  · Currency: {crmState.settings.currency} · Timezone: {crmState.settings.timezone}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[12px]">
                <div className="rounded-[8px] border border-[#ededed] px-3 py-2">
                  Leads: <strong className="text-[#171717]">{crmState.leads.length}</strong>
                </div>
                <div className="rounded-[8px] border border-[#ededed] px-3 py-2">
                  Deals: <strong className="text-[#171717]">{crmState.deals.length}</strong>
                </div>
                <div className="rounded-[8px] border border-[#ededed] px-3 py-2">
                  Contacts: <strong className="text-[#171717]">{crmState.contacts.length}</strong>
                </div>
                <div className="rounded-[8px] border border-[#ededed] px-3 py-2">
                  Tasks: <strong className="text-[#171717]">{crmState.tasks.length}</strong>
                </div>
              </div>
            </div>
          )}

          {modal === 'cloud' && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2.5 rounded-[10px] border border-[#ededed] bg-[#fafafa] p-3">
                <Cloud
                  className={`size-5 shrink-0 ${
                    dbStatus === 'connected' ? 'text-[#16a34a]' : 'text-[#7c7c7c]'
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-[#171717]">
                    {dbStatus === 'connected'
                      ? `Connected to Prisma DB (${crmState.profile.email || cloudEmail})`
                      : dbStatus === 'checking'
                        ? 'Checking Prisma DB connection…'
                        : 'Local Storage Mode (No Cloud API connected)'}
                  </p>
                  <p className="text-[12px] text-[#7c7c7c]">
                    Workspace ID: {crmState.settings.cloudAccount.workspaceId || 'ws-local-01'}
                    {crmState.settings.cloudAccount.lastSynced
                      ? ` · Last sync ${crmState.settings.cloudAccount.lastSynced}`
                      : ''}
                  </p>
                </div>
              </div>

              {onUpdateCloud && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setCloudSyncing(true);
                    setCloudFeedback('');
                    const targetApi = cloudApiUrl.trim();
                    setApiBaseUrl(targetApi);
                    void (async () => {
                      const healthy = await checkRemoteDbHealth(targetApi);
                      if (!healthy) {
                        setCloudSyncing(false);
                        setCloudFeedback(
                          targetApi
                            ? `Could not reach ${targetApi}/api/health. Check the URL and CORS.`
                            : 'No Prisma API server detected on this origin. Enter a deployed API URL above.'
                        );
                        return;
                      }
                      const pushed = await pushRemoteCrmState(crmState, targetApi);
                      setCloudSyncing(false);
                      if (!pushed) {
                        setCloudFeedback('API reachable, but sync requires an authenticated session.');
                        return;
                      }
                      const stamp = formatTimestamp(crmState.settings.timezone);
                      onUpdateCloud({
                        signedIn: true,
                        email: cloudEmail.trim() || crmState.profile.email || 'user@company.com',
                        workspaceId: crmState.settings.cloudAccount.workspaceId || 'ws-local-01',
                        lastSynced: stamp,
                      });
                      setCloudFeedback(`Synced to Prisma DB at ${stamp}.`);
                    })();
                  }}
                  className="flex flex-col gap-2.5"
                >
                  <label className="flex flex-col gap-1 text-[12px] font-medium text-[#525252]">
                    Sync Email
                    <input
                      type="email"
                      required
                      value={cloudEmail}
                      onChange={(e) => setCloudEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="h-[32px] rounded-[8px] border border-[#e2e2e2] px-3 text-[13px] text-[#171717] focus:border-[#171717] focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-[12px] font-medium text-[#525252]">
                    Cloud / Prisma API URL (leave empty for same-origin /api)
                    <input
                      type="text"
                      value={cloudApiUrl}
                      onChange={(e) => setCloudApiUrl(e.target.value)}
                      placeholder="https://your-crm.vercel.app"
                      className="h-[32px] rounded-[8px] border border-[#e2e2e2] px-3 text-[13px] text-[#171717] focus:border-[#171717] focus:outline-none"
                    />
                  </label>
                  <div className="flex items-center justify-between">
                    {cloudApiUrl ? (
                      <button
                        type="button"
                        onClick={() => {
                          setCloudApiUrl('');
                          setApiBaseUrl('');
                          setCloudFeedback('Reset API URL to same-origin /api.');
                        }}
                        className="h-[28px] rounded-[8px] border border-[#e2e2e2] px-3 text-[12px] text-[#171717] hover:bg-[#f5f5f5]"
                      >
                        Use Same Origin
                      </button>
                    ) : (
                      <span />
                    )}
                    <button
                      type="submit"
                      disabled={cloudSyncing}
                      className="btn-accent h-[30px] rounded-[8px] px-3.5 text-[12px] font-medium text-white disabled:opacity-60"
                    >
                      {cloudSyncing
                        ? 'Syncing…'
                        : dbStatus === 'connected'
                          ? 'Sync Now'
                          : 'Connect & Sync'}
                    </button>
                  </div>
                </form>
              )}
              {cloudFeedback && (
                <p className="text-[12px] font-medium text-[#43ac79]">{cloudFeedback}</p>
              )}
            </div>
          )}
        </div>

        <div className="flex justify-end border-t border-[#ededed] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="h-[30px] rounded-[8px] bg-[#f3f3f3] px-3.5 text-[13px] font-medium text-[#171717] hover:bg-[#e8e8e8]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
