import type {
  AttachmentMeta,
  AutomationLog,
  AutomationRule,
  CategoryId,
  Company,
  ComplianceItem,
  CurrencyCode,
  DatabaseState,
  DocumentHistoryEntry,
  NotificationChannel,
  Role,
  ServiceResult,
  SessionState,
  TeamMember,
  UploadRequest,
} from '../types';
import {
  addDaysISO,
  buildAlertMessage,
  CATEGORY_MAP,
  computeDashboardStats,
  formatDateAR,
  formatLocalISO,
  getAutoRenewalInfo,
  getDaysRemaining,
  isDueDateAfterIssueDate,
  todayISO,
} from '../utils/compliance';
import {
  buildDefaultRules,
  buildStarterTemplateItems,
  createSeedData,
  CURRENT_SEED_VERSION,
  DEMO_COMPANIES,
} from './seedData';

const DB_KEY = 'vigia_db_v1';
const SESSION_KEY = 'vigia_session_v1';
export const MAX_INLINE_ATTACHMENT_BYTES = 300 * 1024; // 300 KB

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function generateToken(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36).slice(-4);
  return `vg-${ts}${rand}`;
}

function loadDb(): DatabaseState {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) {
      const seed = createSeedData();
      saveDb(seed);
      return seed;
    }
    const parsed = JSON.parse(raw) as DatabaseState;
    if (!parsed || !Array.isArray(parsed.companies) || parsed.companies.length === 0) {
      const seed = createSeedData();
      saveDb(seed);
      return seed;
    }

    // Automatic non-destructive migration for older localStorage versions
    if ((parsed.seedVersion ?? 1) < CURRENT_SEED_VERSION) {
      const seed = createSeedData();
      const demoIds = new Set<string>([DEMO_COMPANIES.LOGISTICA, DEMO_COMPANIES.CONSTRUCTORA]);

      // Ensure demo flag is set on demo companies so "Restaurar datos demo" is available
      parsed.companies = parsed.companies.map((c) =>
        demoIds.has(c.id) && !c.isDemo ? { ...c, isDemo: true } : c,
      );

      if (!Array.isArray(parsed.uploadRequests)) {
        parsed.uploadRequests = [];
      }

      // Ensure each existing demo company has at least its simulated pending review submission
      for (const seedReq of seed.uploadRequests.filter((r) => r.status === 'pendiente_revision')) {
        const companyExists = parsed.companies.some((c) => c.id === seedReq.company_id);
        const alreadyHasReq = parsed.uploadRequests.some((r) => r.id === seedReq.id);
        const companyHasPending = parsed.uploadRequests.some(
          (r) => r.company_id === seedReq.company_id && r.status === 'pendiente_revision',
        );
        if (companyExists && !alreadyHasReq && !companyHasPending) {
          const targetItem =
            parsed.items.find((i) => i.id === seedReq.itemId && i.company_id === seedReq.company_id) ||
            parsed.items.find((i) => i.company_id === seedReq.company_id);
          if (targetItem) {
            parsed.uploadRequests.unshift({
              ...seedReq,
              itemId: targetItem.id,
              itemTitle: targetItem.title,
              entityName: targetItem.entityName,
              category: targetItem.category,
              currentDueDate: targetItem.dueDate,
            });
          }
        }
      }

      parsed.seedVersion = CURRENT_SEED_VERSION;
      saveDb(parsed);
    }

    return parsed;
  } catch {
    return createSeedData();
  }
}

function saveDb(db: DatabaseState): ServiceResult<void> {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
    return { ok: true };
  } catch (err) {
    const isQuota =
      err instanceof DOMException &&
      (err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED');
    return {
      ok: false,
      error: isQuota
        ? 'Almacenamiento local lleno. Eliminá adjuntos pesados o usá archivos más chicos (el archivo actual no pudo guardarse).'
        : 'No se pudo guardar la información en el navegador.',
    };
  }
}

/**
 * Helper to read attachments without blowing up localStorage quota.
 * Files <= 300 KB store a base64 preview; larger files store metadata only.
 */
export function prepareAttachment(file: File): Promise<AttachmentMeta> {
  return new Promise((resolve, reject) => {
    const base: AttachmentMeta = {
      name: file.name,
      size: file.size,
      type: file.type || 'application/octet-stream',
      uploadedAt: new Date().toISOString(),
    };

    if (file.size > MAX_INLINE_ATTACHMENT_BYTES) {
      resolve({
        ...base,
        previewOmitted: true,
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      resolve({
        ...base,
        dataUrl: typeof reader.result === 'string' ? reader.result : undefined,
        previewOmitted: false,
      });
    };
    reader.onerror = () => reject(new Error('No se pudo leer el archivo seleccionado.'));
    reader.readAsDataURL(file);
  });
}

// ── Session ──────────────────────────────────────────────────

export function getSession(): SessionState | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw) as SessionState;
    if (!session?.companyId) return null;
    const company = getCompany(session.companyId);
    if (!company) return null;
    return session;
  } catch {
    return null;
  }
}

export function setSession(session: SessionState): void {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // ignore storage failures for session
  }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}

export function setActiveRole(role: Role): SessionState | null {
  const current = getSession();
  if (!current) return null;
  const updated: SessionState = { ...current, activeRole: role };
  setSession(updated);
  return updated;
}

// ── Companies & Auth ─────────────────────────────────────────

export function listCompanies(): Company[] {
  return loadDb().companies;
}

export function getCompany(companyId: string): Company | null {
  return loadDb().companies.find((c) => c.id === companyId) || null;
}

export function getCompanyItemCount(companyId: string): number {
  return loadDb().items.filter((i) => i.company_id === companyId).length;
}

export function loginWithCredentials(email: string, password: string): ServiceResult<SessionState> {
  const normEmail = email.trim().toLowerCase();
  const db = loadDb();
  const company = db.companies.find(
    (c) => c.adminEmail.toLowerCase() === normEmail && c.adminPassword === password,
  );

  if (company) {
    const session: SessionState = {
      companyId: company.id,
      activeRole: 'admin',
      userEmail: company.adminEmail,
      userName: company.responsibleName,
    };
    setSession(session);
    return { ok: true, data: session };
  }

  // Also check team members (using demo password)
  const member = db.teamMembers.find((m) => m.email.toLowerCase() === normEmail && m.active);
  if (member) {
    const memberCompany = db.companies.find((c) => c.id === member.company_id);
    if (memberCompany && memberCompany.adminPassword === password) {
      const session: SessionState = {
        companyId: memberCompany.id,
        activeRole: member.role,
        userEmail: member.email,
        userName: member.name,
      };
      setSession(session);
      return { ok: true, data: session };
    }
  }

  return {
    ok: false,
    error: 'Credenciales inválidas. Revisá el email y la contraseña o ingresá con una empresa demo.',
  };
}

export function loginDemoCompany(companyId: string): ServiceResult<SessionState> {
  const company = getCompany(companyId);
  if (!company) {
    return { ok: false, error: 'Empresa demo no encontrada.' };
  }
  const session: SessionState = {
    companyId: company.id,
    activeRole: 'admin',
    userEmail: company.adminEmail,
    userName: company.responsibleName,
  };
  setSession(session);
  return { ok: true, data: session };
}

export interface RegisterCompanyPayload {
  name: string;
  industry: string;
  cuit?: string;
  responsibleName: string;
  adminEmail: string;
  adminPassword: string;
  currency: CurrencyCode;
  enabledCategories: CategoryId[];
}

export function registerCompany(payload: RegisterCompanyPayload): ServiceResult<SessionState> {
  const db = loadDb();
  const normEmail = payload.adminEmail.trim().toLowerCase();
  if (db.companies.some((c) => c.adminEmail.toLowerCase() === normEmail)) {
    return { ok: false, error: 'Ya existe una empresa registrada con ese email corporativo.' };
  }

  const companyId = generateId('comp');
  const nowISO = new Date().toISOString();
  const words = payload.name.trim().split(/\s+/).filter(Boolean);
  const initials = (words.length >= 2 ? words[0][0] + words[1][0] : payload.name.slice(0, 2)).toUpperCase();

  const colors = ['#2563EB', '#0F766E', '#4F46E5', '#0F172A', '#0369A1'];
  const logoColor = colors[db.companies.length % colors.length];

  const company: Company = {
    id: companyId,
    name: payload.name.trim(),
    industry: payload.industry.trim(),
    cuit: payload.cuit?.trim() || undefined,
    currency: payload.currency,
    initials,
    logoColor,
    notificationsEnabled: true,
    webhookUrl: '',
    adminEmail: normEmail,
    adminPassword: payload.adminPassword || 'vigia2026',
    responsibleName: payload.responsibleName.trim(),
    enabledCategories:
      payload.enabledCategories.length > 0
        ? payload.enabledCategories
        : ['rrhh', 'flota', 'habilitaciones', 'contratos'],
    createdAt: nowISO,
  };

  const adminMember: TeamMember = {
    id: generateId('tm'),
    company_id: companyId,
    name: company.responsibleName,
    email: company.adminEmail,
    role: 'admin',
    department: 'Dirección / Administración',
    active: true,
    createdAt: nowISO,
  };

  const rules = buildDefaultRules(companyId, company.adminEmail, nowISO);

  db.companies.push(company);
  db.teamMembers.push(adminMember);
  db.automationRules.push(...rules);

  const saved = saveDb(db);
  if (!saved.ok) return { ok: false, error: saved.error };

  const session: SessionState = {
    companyId,
    activeRole: 'admin',
    userEmail: company.adminEmail,
    userName: company.responsibleName,
  };
  setSession(session);
  return { ok: true, data: session };
}

export function updateCompany(
  companyId: string,
  patch: Partial<Omit<Company, 'id' | 'createdAt'>>,
): ServiceResult<Company> {
  const db = loadDb();
  const idx = db.companies.findIndex((c) => c.id === companyId);
  if (idx === -1) return { ok: false, error: 'Empresa no encontrada.' };

  const updated: Company = { ...db.companies[idx], ...patch };
  db.companies[idx] = updated;
  const saved = saveDb(db);
  if (!saved.ok) return { ok: false, error: saved.error };
  return { ok: true, data: updated };
}

export function resetDemoCompany(companyId: string): ServiceResult<void> {
  if (companyId !== DEMO_COMPANIES.LOGISTICA && companyId !== DEMO_COMPANIES.CONSTRUCTORA) {
    return { ok: false, error: 'Solo las empresas demo pueden restaurarse.' };
  }
  const db = loadDb();
  const seed = createSeedData();

  db.companies = [
    ...db.companies.filter((c) => c.id !== companyId),
    ...seed.companies.filter((c) => c.id === companyId),
  ];
  db.teamMembers = [
    ...db.teamMembers.filter((t) => t.company_id !== companyId),
    ...seed.teamMembers.filter((t) => t.company_id === companyId),
  ];
  db.items = [
    ...db.items.filter((i) => i.company_id !== companyId),
    ...seed.items.filter((i) => i.company_id === companyId),
  ];
  db.automationRules = [
    ...db.automationRules.filter((r) => r.company_id !== companyId),
    ...seed.automationRules.filter((r) => r.company_id === companyId),
  ];
  db.automationLogs = [
    ...db.automationLogs.filter((l) => l.company_id !== companyId),
    ...seed.automationLogs.filter((l) => l.company_id === companyId),
  ];
  db.uploadRequests = [
    ...db.uploadRequests.filter((u) => u.company_id !== companyId),
    ...seed.uploadRequests.filter((u) => u.company_id === companyId),
  ];
  db.seedVersion = CURRENT_SEED_VERSION;

  return saveDb(db);
}

// ── Compliance Items ─────────────────────────────────────────

export function getItems(companyId: string): ComplianceItem[] {
  return loadDb()
    .items.filter((i) => i.company_id === companyId)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

export function createItem(
  companyId: string,
  payload: Omit<ComplianceItem, 'id' | 'company_id' | 'history' | 'createdAt' | 'updatedAt'>,
): ServiceResult<ComplianceItem> {
  if (!isDueDateAfterIssueDate(payload.issueDate, payload.dueDate)) {
    return { ok: false, error: 'La fecha de vencimiento debe ser posterior a la fecha de emisión.' };
  }
  const db = loadDb();
  const nowISO = new Date().toISOString();
  const item: ComplianceItem = {
    ...payload,
    id: generateId('item'),
    company_id: companyId,
    history: [],
    createdAt: nowISO,
    updatedAt: nowISO,
  };
  db.items.push(item);
  const saved = saveDb(db);
  if (!saved.ok) return { ok: false, error: saved.error };
  return { ok: true, data: item };
}

export function updateItem(
  companyId: string,
  itemId: string,
  patch: Partial<Omit<ComplianceItem, 'id' | 'company_id' | 'createdAt'>>,
): ServiceResult<ComplianceItem> {
  const db = loadDb();
  const idx = db.items.findIndex((i) => i.id === itemId && i.company_id === companyId);
  if (idx === -1) return { ok: false, error: 'Registro no encontrado en esta empresa.' };

  const updated: ComplianceItem = {
    ...db.items[idx],
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  if (!isDueDateAfterIssueDate(updated.issueDate, updated.dueDate)) {
    return { ok: false, error: 'La fecha de vencimiento debe ser posterior a la fecha de emisión.' };
  }
  db.items[idx] = updated;
  const saved = saveDb(db);
  if (!saved.ok) return { ok: false, error: saved.error };
  return { ok: true, data: updated };
}

export function deleteItem(companyId: string, itemId: string): ServiceResult<void> {
  const db = loadDb();
  db.items = db.items.filter((i) => !(i.id === itemId && i.company_id === companyId));
  db.uploadRequests = db.uploadRequests.filter(
    (r) => !(r.itemId === itemId && r.company_id === companyId),
  );
  return saveDb(db);
}

export interface RenewItemPayload {
  newIssueDate: string;
  newDueDate: string;
  notes?: string;
  attachment?: AttachmentMeta;
  renewedBy: string;
  source?: 'manual_renewal' | 'external_portal';
}

export function renewItem(
  companyId: string,
  itemId: string,
  payload: RenewItemPayload,
): ServiceResult<ComplianceItem> {
  if (!isDueDateAfterIssueDate(payload.newIssueDate, payload.newDueDate)) {
    return { ok: false, error: 'La fecha de vencimiento debe ser posterior a la fecha de emisión.' };
  }
  const db = loadDb();
  const idx = db.items.findIndex((i) => i.id === itemId && i.company_id === companyId);
  if (idx === -1) return { ok: false, error: 'Registro no encontrado.' };

  const current = db.items[idx];
  const historyEntry: DocumentHistoryEntry = {
    id: generateId('hist'),
    archivedAt: new Date().toISOString(),
    archivedBy: payload.renewedBy,
    issueDate: current.issueDate,
    dueDate: current.dueDate,
    notes: current.notes,
    attachment: current.attachment,
    source: payload.source || 'manual_renewal',
  };

  const updated: ComplianceItem = {
    ...current,
    issueDate: payload.newIssueDate,
    dueDate: payload.newDueDate,
    notes: payload.notes !== undefined ? payload.notes : current.notes,
    attachment: payload.attachment !== undefined ? payload.attachment : current.attachment,
    history: [historyEntry, ...current.history],
    updatedAt: new Date().toISOString(),
  };

  db.items[idx] = updated;
  const saved = saveDb(db);
  if (!saved.ok) return { ok: false, error: saved.error };
  return { ok: true, data: updated };
}

export function loadStarterTemplate(companyId: string): ServiceResult<ComplianceItem[]> {
  const db = loadDb();
  const company = db.companies.find((c) => c.id === companyId);
  if (!company) return { ok: false, error: 'Empresa no encontrada.' };

  const items = buildStarterTemplateItems(
    company.id,
    company.enabledCategories,
    company.responsibleName,
    company.adminEmail,
  );
  db.items.push(...items);
  const saved = saveDb(db);
  if (!saved.ok) return { ok: false, error: saved.error };
  return { ok: true, data: items };
}

// ── Automation Rules & Logs ──────────────────────────────────

export function getAutomationRules(companyId: string): AutomationRule[] {
  return loadDb().automationRules.filter((r) => r.company_id === companyId);
}

export function saveAutomationRule(
  companyId: string,
  rule: AutomationRule,
): ServiceResult<AutomationRule> {
  const db = loadDb();
  const idx = db.automationRules.findIndex(
    (r) => r.company_id === companyId && r.category === rule.category,
  );
  const next: AutomationRule = {
    ...rule,
    company_id: companyId,
    updatedAt: new Date().toISOString(),
  };
  if (idx === -1) db.automationRules.push(next);
  else db.automationRules[idx] = next;

  const saved = saveDb(db);
  if (!saved.ok) return { ok: false, error: saved.error };
  return { ok: true, data: next };
}

export function getAutomationLogs(companyId: string): AutomationLog[] {
  return loadDb()
    .automationLogs.filter((l) => l.company_id === companyId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function addAutomationLog(
  companyId: string,
  log: Omit<AutomationLog, 'id' | 'company_id' | 'createdAt'>,
): ServiceResult<AutomationLog> {
  const db = loadDb();
  const entry: AutomationLog = {
    ...log,
    id: generateId('log'),
    company_id: companyId,
    createdAt: new Date().toISOString(),
  };
  db.automationLogs.unshift(entry);
  const saved = saveDb(db);
  if (!saved.ok) return { ok: false, error: saved.error };
  return { ok: true, data: entry };
}

export function buildWebhookTestPayload(companyId: string): Record<string, unknown> {
  const db = loadDb();
  const company = db.companies.find((c) => c.id === companyId);
  const items = db.items.filter((i) => i.company_id === companyId);
  const stats = computeDashboardStats(items);
  const atRisk = items
    .map((item) => ({ item, days: getDaysRemaining(item.dueDate) }))
    .filter((x) => x.days <= 30)
    .sort((a, b) => a.days - b.days)
    .slice(0, 5);

  return {
    event: 'vigia.daily_digest.test',
    timestamp: new Date().toISOString(),
    company: {
      id: companyId,
      name: company?.name || '',
      cuit: company?.cuit || null,
      currency: company?.currency || 'ARS',
    },
    summary: {
      total_items: stats.total,
      expired: stats.expired,
      critical_7d: stats.critical,
      upcoming_30d: stats.upcoming,
      economic_exposure: stats.economicExposure,
      compliance_pct: stats.compliancePct,
    },
    priority_items: atRisk.map(({ item, days }) => ({
      id: item.id,
      title: item.title,
      category: CATEGORY_MAP[item.category].label,
      entity: item.entityName,
      due_date: item.dueDate,
      days_remaining: days,
      auto_renewal: item.autoRenewal,
      estimated_cost: item.estimatedCost,
      owner_email: item.ownerEmail,
      owner_phone: item.ownerPhone || null,
    })),
  };
}

export function simulateDailyRun(
  companyId: string,
): ServiceResult<{ generated: number; skipped: number; logs: AutomationLog[] }> {
  const db = loadDb();
  const company = db.companies.find((c) => c.id === companyId);
  if (!company) return { ok: false, error: 'Empresa no encontrada.' };

  const items = db.items.filter((i) => i.company_id === companyId);
  const rules = db.automationRules.filter((r) => r.company_id === companyId);
  const nowISO = new Date().toISOString();
  const created: AutomationLog[] = [];

  // Deduplicación: alertas ya registradas HOY para el mismo vencimiento, tipo/umbral y canal
  const today = todayISO();
  const alreadyToday = new Set(
    db.automationLogs
      .filter((l) => l.company_id === companyId && formatLocalISO(new Date(l.createdAt)) === today)
      .map((l) => `${l.itemId}|${l.channel}|${l.triggerLabel}`),
  );
  let skipped = 0;

  for (const item of items) {
    const rule = rules.find((r) => r.category === item.category);
    if (!rule || !rule.enabled) continue;

    const days = getDaysRemaining(item.dueDate);
    const renewal = getAutoRenewalInfo(item);
    let triggerLabel: string | null = null;

    if (days < 0 && Math.abs(days) >= rule.postDueEscalationDays) {
      triggerLabel = `Escalamiento +${Math.abs(days)}d vencido`;
    } else if (days < 0) {
      triggerLabel = `Vencido hoy (${Math.abs(days)}d)`;
    } else if (renewal && renewal.isCancellationUrgent) {
      triggerLabel = `Ventana baja renovación (${renewal.daysUntilDeadline}d)`;
    } else if (days <= 7) {
      triggerLabel = `Alerta crítica (${days}d restantes)`;
    } else if (days <= 30 && rule.daysBefore.some((d) => d >= days)) {
      triggerLabel = `Recordatorio preventivo (${days}d)`;
    }

    if (!triggerLabel) continue;

    const channels: NotificationChannel[] = rule.channels.length > 0 ? rule.channels : ['email'];
    const msg = buildAlertMessage(item, company);

    for (const channel of channels) {
      if (channel === 'webhook' && !company.webhookUrl.trim()) continue;
      const dedupeKey = `${item.id}|${channel}|${triggerLabel}`;
      if (alreadyToday.has(dedupeKey)) {
        skipped += 1;
        continue;
      }
      alreadyToday.add(dedupeKey);
      const recipient =
        channel === 'whatsapp'
          ? `${item.ownerName}${item.ownerPhone ? ` (${item.ownerPhone})` : ''}`
          : channel === 'webhook'
            ? company.webhookUrl
            : `${item.ownerEmail}${rule.ccManagement && days <= 7 ? ` (CC: ${rule.managementEmail})` : ''}`;

      const log: AutomationLog = {
        id: generateId('log'),
        company_id: companyId,
        itemId: item.id,
        itemTitle: item.title,
        category: item.category,
        channel,
        triggerLabel,
        recipient,
        subject:
          days < 0
            ? `[URGENTE] ${item.title} vencido`
            : `[Vigía] ${item.title} — ${formatDateAR(item.dueDate)}`,
        messagePreview: msg,
        whatsappPhone: channel === 'whatsapp' ? item.ownerPhone : undefined,
        webhookPayload:
          channel === 'webhook'
            ? JSON.stringify(
                {
                  event: 'vigia.scheduled_alert',
                  company_id: companyId,
                  item_id: item.id,
                  title: item.title,
                  entity: item.entityName,
                  due_date: item.dueDate,
                  days_remaining: days,
                  trigger: triggerLabel,
                },
                null,
                2,
              )
            : undefined,
        status: 'simulada',
        createdAt: nowISO,
      };
      created.push(log);
    }
  }

  if (created.length > 0) {
    db.automationLogs.unshift(...created);
    const saved = saveDb(db);
    if (!saved.ok) return { ok: false, error: saved.error };
  }

  return { ok: true, data: { generated: created.length, skipped, logs: created } };
}

// ── External Upload Requests ─────────────────────────────────

export function getUploadRequests(companyId: string): UploadRequest[] {
  return loadDb()
    .uploadRequests.filter((r) => r.company_id === companyId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export interface PublicUploadContext {
  request: Pick<
    UploadRequest,
    | 'id'
    | 'token'
    | 'itemTitle'
    | 'entityName'
    | 'category'
    | 'currentDueDate'
    | 'recipientName'
    | 'instructions'
    | 'status'
    | 'expiresAt'
    | 'submission'
  >;
  company: Pick<Company, 'name' | 'initials' | 'logoColor' | 'industry'>;
}

/** Public scoped read (mirrors Supabase SECURITY DEFINER RPC) */
export function getUploadRequestByToken(token: string): PublicUploadContext | null {
  const db = loadDb();
  const req = db.uploadRequests.find((r) => r.token === token);
  if (!req) return null;
  const company = db.companies.find((c) => c.id === req.company_id);
  if (!company) return null;

  return {
    request: {
      id: req.id,
      token: req.token,
      itemTitle: req.itemTitle,
      entityName: req.entityName,
      category: req.category,
      currentDueDate: req.currentDueDate,
      recipientName: req.recipientName,
      instructions: req.instructions,
      status: req.status,
      expiresAt: req.expiresAt,
      submission: req.submission,
    },
    company: {
      name: company.name,
      initials: company.initials,
      logoColor: company.logoColor,
      industry: company.industry,
    },
  };
}

export interface CreateUploadRequestPayload {
  itemId: string;
  recipientName: string;
  recipientEmail?: string;
  recipientPhone?: string;
  instructions?: string;
  createdBy: string;
  expiresInDays?: number;
}

export function createUploadRequest(
  companyId: string,
  payload: CreateUploadRequestPayload,
): ServiceResult<UploadRequest> {
  const db = loadDb();
  const item = db.items.find((i) => i.id === payload.itemId && i.company_id === companyId);
  if (!item) return { ok: false, error: 'Documento no encontrado en esta empresa.' };

  const req: UploadRequest = {
    id: generateId('req'),
    company_id: companyId,
    token: generateToken(),
    itemId: item.id,
    itemTitle: item.title,
    entityName: item.entityName,
    category: item.category,
    currentDueDate: item.dueDate,
    recipientName: payload.recipientName.trim(),
    recipientEmail: payload.recipientEmail?.trim() || undefined,
    recipientPhone: payload.recipientPhone?.trim() || undefined,
    instructions: payload.instructions?.trim() || undefined,
    status: 'pendiente_envio',
    createdBy: payload.createdBy,
    createdAt: new Date().toISOString(),
    expiresAt: addDaysISO(todayISO(), payload.expiresInDays || 15),
  };

  db.uploadRequests.unshift(req);
  const saved = saveDb(db);
  if (!saved.ok) return { ok: false, error: saved.error };
  return { ok: true, data: req };
}

export interface SubmitExternalUploadPayload {
  submittedByName: string;
  submittedByContact?: string;
  newIssueDate?: string;
  newDueDate: string;
  notes?: string;
  attachment: AttachmentMeta;
}

export function submitExternalUpload(
  token: string,
  payload: SubmitExternalUploadPayload,
): ServiceResult<UploadRequest> {
  const db = loadDb();
  const idx = db.uploadRequests.findIndex((r) => r.token === token);
  if (idx === -1) return { ok: false, error: 'El enlace solicitado no existe o fue revocado.' };

  const req = db.uploadRequests[idx];
  if (req.status === 'aprobado') {
    return { ok: false, error: 'Esta solicitud ya fue aprobada previamente.' };
  }
  if (payload.newIssueDate && !isDueDateAfterIssueDate(payload.newIssueDate, payload.newDueDate)) {
    return { ok: false, error: 'La fecha de vencimiento debe ser posterior a la fecha de emisión.' };
  }

  const updated: UploadRequest = {
    ...req,
    status: 'pendiente_revision',
    rejectionReason: undefined,
    submission: {
      ...payload,
      submittedAt: new Date().toISOString(),
    },
  };

  db.uploadRequests[idx] = updated;
  const saved = saveDb(db);
  if (!saved.ok) return { ok: false, error: saved.error };
  return { ok: true, data: updated };
}

export function approveUploadRequest(
  companyId: string,
  requestId: string,
  reviewerName: string,
): ServiceResult<UploadRequest> {
  const db = loadDb();
  const reqIdx = db.uploadRequests.findIndex(
    (r) => r.id === requestId && r.company_id === companyId,
  );
  if (reqIdx === -1) return { ok: false, error: 'Solicitud no encontrada.' };

  const req = db.uploadRequests[reqIdx];
  if (!req.submission) {
    return { ok: false, error: 'Todavía no hay archivo enviado para aprobar.' };
  }

  const itemIdx = db.items.findIndex(
    (i) => i.id === req.itemId && i.company_id === companyId,
  );
  if (itemIdx !== -1) {
    const current = db.items[itemIdx];
    const historyEntry: DocumentHistoryEntry = {
      id: generateId('hist'),
      archivedAt: new Date().toISOString(),
      archivedBy: `${reviewerName} (Portal externo)`,
      issueDate: current.issueDate,
      dueDate: current.dueDate,
      notes: current.notes,
      attachment: current.attachment,
      source: 'external_portal',
    };
    db.items[itemIdx] = {
      ...current,
      issueDate: req.submission.newIssueDate || todayISO(),
      dueDate: req.submission.newDueDate,
      notes: req.submission.notes
        ? `${req.submission.notes} (Enviado por ${req.submission.submittedByName})`
        : current.notes,
      attachment: req.submission.attachment,
      history: [historyEntry, ...current.history],
      updatedAt: new Date().toISOString(),
    };
  }

  const updated: UploadRequest = {
    ...req,
    status: 'aprobado',
    reviewedBy: reviewerName,
    reviewedAt: new Date().toISOString(),
  };
  db.uploadRequests[reqIdx] = updated;

  const saved = saveDb(db);
  if (!saved.ok) return { ok: false, error: saved.error };
  return { ok: true, data: updated };
}

export function rejectUploadRequest(
  companyId: string,
  requestId: string,
  reviewerName: string,
  reason: string,
): ServiceResult<UploadRequest> {
  const db = loadDb();
  const reqIdx = db.uploadRequests.findIndex(
    (r) => r.id === requestId && r.company_id === companyId,
  );
  if (reqIdx === -1) return { ok: false, error: 'Solicitud no encontrada.' };

  const updated: UploadRequest = {
    ...db.uploadRequests[reqIdx],
    status: 'rechazado',
    reviewedBy: reviewerName,
    reviewedAt: new Date().toISOString(),
    rejectionReason: reason.trim() || 'Documentación ilegible o incompleta.',
  };
  db.uploadRequests[reqIdx] = updated;
  const saved = saveDb(db);
  if (!saved.ok) return { ok: false, error: saved.error };
  return { ok: true, data: updated };
}

// ── Team Members ─────────────────────────────────────────────

export function getTeamMembers(companyId: string): TeamMember[] {
  return loadDb().teamMembers.filter((m) => m.company_id === companyId);
}

export function saveTeamMember(
  companyId: string,
  member: Omit<TeamMember, 'id' | 'company_id' | 'createdAt'> & { id?: string },
): ServiceResult<TeamMember> {
  const db = loadDb();
  const nowISO = new Date().toISOString();

  if (member.id) {
    const idx = db.teamMembers.findIndex(
      (m) => m.id === member.id && m.company_id === companyId,
    );
    if (idx === -1) return { ok: false, error: 'Miembro no encontrado.' };
    const updated: TeamMember = { ...db.teamMembers[idx], ...member };
    db.teamMembers[idx] = updated;
    const saved = saveDb(db);
    if (!saved.ok) return { ok: false, error: saved.error };
    return { ok: true, data: updated };
  }

  const created: TeamMember = {
    ...member,
    id: generateId('tm'),
    company_id: companyId,
    createdAt: nowISO,
  };
  db.teamMembers.push(created);
  const saved = saveDb(db);
  if (!saved.ok) return { ok: false, error: saved.error };
  return { ok: true, data: created };
}

export function deleteTeamMember(companyId: string, memberId: string): ServiceResult<void> {
  const db = loadDb();
  db.teamMembers = db.teamMembers.filter(
    (m) => !(m.id === memberId && m.company_id === companyId),
  );
  return saveDb(db);
}
