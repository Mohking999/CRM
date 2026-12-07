import { prisma } from './prismaClient.ts';

export interface PersistedCrmPayload {
  profile: Record<string, unknown>;
  settings: Record<string, unknown>;
  leads: Array<Record<string, unknown>>;
  deals: Array<Record<string, unknown>>;
  contacts: Array<Record<string, unknown>>;
  organizations: Array<Record<string, unknown>>;
  notes: Array<Record<string, unknown>>;
  tasks: Array<Record<string, unknown>>;
  callLogs: Array<Record<string, unknown>>;
  notifications: Array<Record<string, unknown>>;
}

export async function loadCrmFromDb(): Promise<{
  initialized: boolean;
  state: PersistedCrmPayload | null;
}> {
  const [
    workspace,
    leads,
    deals,
    contacts,
    organizations,
    notes,
    tasks,
    callLogs,
    notifications,
  ] = await Promise.all([
    prisma.workspace.findUnique({ where: { id: 'default' } }),
    prisma.lead.findMany(),
    prisma.deal.findMany(),
    prisma.contact.findMany(),
    prisma.organization.findMany(),
    prisma.note.findMany(),
    prisma.task.findMany(),
    prisma.callLog.findMany(),
    prisma.notification.findMany(),
  ]);

  if (!workspace) {
    return { initialized: false, state: null };
  }

  return {
    initialized: true,
    state: {
      profile: JSON.parse(workspace.profileJson) as Record<string, unknown>,
      settings: JSON.parse(workspace.settingsJson) as Record<string, unknown>,
      leads,
      deals,
      contacts,
      organizations,
      notes,
      tasks,
      callLogs,
      notifications,
    },
  };
}

export async function saveCrmToDb(payload: PersistedCrmPayload): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await tx.workspace.upsert({
      where: { id: 'default' },
      create: {
        id: 'default',
        profileJson: JSON.stringify(payload.profile ?? {}),
        settingsJson: JSON.stringify(payload.settings ?? {}),
      },
      update: {
        profileJson: JSON.stringify(payload.profile ?? {}),
        settingsJson: JSON.stringify(payload.settings ?? {}),
      },
    });

    await tx.lead.deleteMany();
    if (payload.leads?.length) {
      await tx.lead.createMany({
        data: payload.leads.map((l) => ({
          id: String(l.id),
          fullName: String(l.fullName ?? ''),
          email: String(l.email ?? ''),
          organization: String(l.organization ?? ''),
          status: String(l.status ?? 'New'),
          source: String(l.source ?? 'Website'),
          phone: l.phone ? String(l.phone) : null,
          website: l.website ? String(l.website) : null,
          wilaya: l.wilaya ? String(l.wilaya) : null,
          commune: l.commune ? String(l.commune) : null,
          transaction: l.transaction ? String(l.transaction) : null,
          propertyType: l.propertyType ? String(l.propertyType) : null,
          budget: l.budget ? String(l.budget) : null,
          paymentMethod: l.paymentMethod ? String(l.paymentMethod) : null,
          potentialProperties: l.potentialProperties ? String(l.potentialProperties) : null,
          owner: String(l.owner ?? ''),
          slaPolicyName: l.slaPolicyName ? String(l.slaPolicyName) : null,
          slaStatus: l.slaStatus ? String(l.slaStatus) : null,
          createdAt: l.createdAt ? String(l.createdAt) : null,
          lastModified: String(l.lastModified ?? ''),
        })),
      });
    }

    await tx.deal.deleteMany();
    if (payload.deals?.length) {
      await tx.deal.createMany({
        data: payload.deals.map((d) => ({
          id: String(d.id),
          title: String(d.title ?? ''),
          organization: String(d.organization ?? ''),
          status: String(d.status ?? 'Qualification'),
          probability: Number(d.probability ?? 40),
          amount: Number(d.amount ?? 0),
          primaryEmail: String(d.primaryEmail ?? ''),
          owner: String(d.owner ?? ''),
          slaPolicyName: d.slaPolicyName ? String(d.slaPolicyName) : null,
          slaStatus: d.slaStatus ? String(d.slaStatus) : null,
          createdAt: d.createdAt ? String(d.createdAt) : null,
          lastModified: String(d.lastModified ?? ''),
        })),
      });
    }

    await tx.contact.deleteMany();
    if (payload.contacts?.length) {
      await tx.contact.createMany({
        data: payload.contacts.map((c) => ({
          id: String(c.id),
          salutation: c.salutation ? String(c.salutation) : null,
          name: String(c.name ?? ''),
          email: String(c.email ?? ''),
          phone: String(c.phone ?? ''),
          gender: c.gender ? String(c.gender) : null,
          organization: String(c.organization ?? ''),
          designation: c.designation ? String(c.designation) : null,
          address: c.address ? String(c.address) : null,
          status: String(c.status ?? 'Active'),
          createdAt: c.createdAt ? String(c.createdAt) : null,
          lastModified: String(c.lastModified ?? ''),
        })),
      });
    }

    await tx.organization.deleteMany();
    if (payload.organizations?.length) {
      await tx.organization.createMany({
        data: payload.organizations.map((o) => ({
          id: String(o.id),
          name: String(o.name ?? ''),
          employees: String(o.employees ?? '11-50'),
          territory: String(o.territory ?? 'North America'),
          industry: String(o.industry ?? 'Software'),
          website: o.website ? String(o.website) : null,
          createdAt: o.createdAt ? String(o.createdAt) : null,
          lastModified: String(o.lastModified ?? ''),
        })),
      });
    }

    await tx.note.deleteMany();
    if (payload.notes?.length) {
      await tx.note.createMany({
        data: payload.notes.map((n) => ({
          id: String(n.id),
          title: String(n.title ?? ''),
          content: String(n.content ?? ''),
          relatedTo: String(n.relatedTo ?? 'General'),
          author: String(n.author ?? ''),
          createdAt: n.createdAt ? String(n.createdAt) : null,
          lastModified: String(n.lastModified ?? ''),
        })),
      });
    }

    await tx.task.deleteMany();
    if (payload.tasks?.length) {
      await tx.task.createMany({
        data: payload.tasks.map((t) => ({
          id: String(t.id),
          title: String(t.title ?? ''),
          priority: String(t.priority ?? 'Medium'),
          assignedTo: String(t.assignedTo ?? ''),
          status: String(t.status ?? 'Todo'),
          dueDate: String(t.dueDate ?? ''),
          slaPolicyName: t.slaPolicyName ? String(t.slaPolicyName) : null,
          slaStatus: t.slaStatus ? String(t.slaStatus) : null,
          createdAt: t.createdAt ? String(t.createdAt) : null,
          lastModified: String(t.lastModified ?? ''),
        })),
      });
    }

    await tx.callLog.deleteMany();
    if (payload.callLogs?.length) {
      await tx.callLog.createMany({
        data: payload.callLogs.map((c) => ({
          id: String(c.id),
          subject: String(c.subject ?? ''),
          telephonyMedium: String(c.telephonyMedium ?? 'Twilio'),
          type: String(c.type ?? 'Outgoing'),
          status: String(c.status ?? 'Completed'),
          duration: String(c.duration ?? ''),
          fromNumber: String(c.fromNumber ?? ''),
          toNumber: String(c.toNumber ?? ''),
          note: String(c.note ?? ''),
          createdAt: c.createdAt ? String(c.createdAt) : null,
          lastModified: String(c.lastModified ?? ''),
        })),
      });
    }

    await tx.notification.deleteMany();
    if (payload.notifications?.length) {
      await tx.notification.createMany({
        data: payload.notifications.map((n) => ({
          id: String(n.id),
          title: String(n.title ?? ''),
          description: String(n.description ?? ''),
          category: String(n.category ?? 'System'),
          read: Boolean(n.read),
          timestamp: String(n.timestamp ?? ''),
        })),
      });
    }
  });
}

export async function checkDbHealth(): Promise<{ ok: boolean; error?: string }> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}
