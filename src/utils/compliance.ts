import type {
  CategoryId,
  Company,
  ComplianceItem,
  CurrencyCode,
  ItemStatus,
  Role,
} from '../types';

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  shortLabel: string;
  description: string;
  dotColor: string;
  barColor: string;
  badgeClasses: string;
  iconBg: string;
}

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'rrhh',
    label: 'Personal & RRHH',
    shortLabel: 'RRHH',
    description: 'ART, libretas sanitarias, licencias profesionales y capacitación.',
    dotColor: 'bg-indigo-500',
    barColor: 'bg-indigo-600',
    badgeClasses: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    iconBg: 'bg-indigo-50 text-indigo-600',
  },
  {
    id: 'flota',
    label: 'Flota & Equipos',
    shortLabel: 'Flota',
    description: 'VTV, seguros RC, tacógrafos, grúas y maquinaria pesada.',
    dotColor: 'bg-sky-500',
    barColor: 'bg-sky-600',
    badgeClasses: 'bg-sky-50 text-sky-700 border-sky-200',
    iconBg: 'bg-sky-50 text-sky-600',
  },
  {
    id: 'habilitaciones',
    label: 'Habilitaciones & Local',
    shortLabel: 'Habilitaciones',
    description: 'Permisos municipales, SENASA, matafuegos, SRT y seguridad.',
    dotColor: 'bg-teal-500',
    barColor: 'bg-teal-600',
    badgeClasses: 'bg-teal-50 text-teal-700 border-teal-200',
    iconBg: 'bg-teal-50 text-teal-600',
  },
  {
    id: 'contratos',
    label: 'Contratos & Proveedores',
    shortLabel: 'Contratos',
    description: 'Alquileres, licencias SaaS, renovaciones automáticas y pólizas.',
    dotColor: 'bg-slate-600',
    barColor: 'bg-slate-700',
    badgeClasses: 'bg-slate-100 text-slate-700 border-slate-200',
    iconBg: 'bg-slate-100 text-slate-700',
  },
];

export const CATEGORY_MAP: Record<CategoryId, CategoryMeta> = CATEGORIES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<CategoryId, CategoryMeta>,
);

export interface RolePermissions {
  label: string;
  shortLabel: string;
  description: string;
  badgeClasses: string;
  canCreateEdit: boolean;
  canDelete: boolean;
  canManageAutomations: boolean;
  canApproveUploads: boolean;
  canManageCompany: boolean;
  canSendAlerts: boolean;
}

export const ROLE_PERMISSIONS: Record<Role, RolePermissions> = {
  admin: {
    label: 'Administrador',
    shortLabel: 'Admin',
    description: 'Control total de vencimientos, reglas, equipo y aprobaciones.',
    badgeClasses: 'bg-blue-50 text-blue-700 border-blue-200',
    canCreateEdit: true,
    canDelete: true,
    canManageAutomations: true,
    canApproveUploads: true,
    canManageCompany: true,
    canSendAlerts: true,
  },
  operativo: {
    label: 'Operativo',
    shortLabel: 'Operativo',
    description: 'Carga, edita y renueva documentos. Puede enviar avisos.',
    badgeClasses: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    canCreateEdit: true,
    canDelete: false,
    canManageAutomations: false,
    canApproveUploads: false,
    canManageCompany: false,
    canSendAlerts: true,
  },
  auditoria: {
    label: 'Auditoría - Solo lectura',
    shortLabel: 'Auditoría',
    description: 'Visualización, reportes e impresión sin permisos de modificación.',
    badgeClasses: 'bg-slate-100 text-slate-600 border-slate-200',
    canCreateEdit: false,
    canDelete: false,
    canManageAutomations: false,
    canApproveUploads: false,
    canManageCompany: false,
    canSendAlerts: false,
  },
};

export interface StatusMeta {
  id: ItemStatus;
  label: string;
  shortLabel: string;
  badgeClasses: string;
  dotColor: string;
  borderAccent: string;
  textColor: string;
  bgSoft: string;
  ringColor: string;
}

export const STATUS_META: Record<ItemStatus, StatusMeta> = {
  expired: {
    id: 'expired',
    label: 'Vencido',
    shortLabel: 'Vencido',
    badgeClasses: 'bg-red-50 text-red-700 border-red-200',
    dotColor: 'bg-red-600',
    borderAccent: 'border-l-red-600',
    textColor: 'text-red-700',
    bgSoft: 'bg-red-50',
    ringColor: '#DC2626',
  },
  critical: {
    id: 'critical',
    label: 'Crítico (≤7 días)',
    shortLabel: 'Crítico',
    badgeClasses: 'bg-amber-50 text-amber-800 border-amber-200',
    dotColor: 'bg-amber-500',
    borderAccent: 'border-l-amber-500',
    textColor: 'text-amber-700',
    bgSoft: 'bg-amber-50',
    ringColor: '#D97706',
  },
  upcoming: {
    id: 'upcoming',
    label: 'Próximo (≤30 días)',
    shortLabel: 'Próximo',
    badgeClasses: 'bg-sky-50 text-sky-700 border-sky-200',
    dotColor: 'bg-sky-500',
    borderAccent: 'border-l-sky-500',
    textColor: 'text-sky-700',
    bgSoft: 'bg-sky-50',
    ringColor: '#0284C7',
  },
  ok: {
    id: 'ok',
    label: 'Al día',
    shortLabel: 'Al día',
    badgeClasses: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dotColor: 'bg-emerald-500',
    borderAccent: 'border-l-emerald-500',
    textColor: 'text-emerald-700',
    bgSoft: 'bg-emerald-50',
    ringColor: '#059669',
  },
};

const MS_PER_DAY = 1000 * 60 * 60 * 24;

/** Parse YYYY-MM-DD strictly in local midnight to avoid UTC-3 drift */
export function parseLocalDate(iso: string): Date {
  const clean = iso.slice(0, 10);
  const parts = clean.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

export function formatLocalISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function todayISO(): string {
  const now = new Date();
  return formatLocalISO(new Date(now.getFullYear(), now.getMonth(), now.getDate()));
}

export function addDaysISO(baseISO: string, days: number): string {
  const dt = parseLocalDate(baseISO);
  dt.setDate(dt.getDate() + days);
  return formatLocalISO(dt);
}

export function getDaysRemaining(dueDateISO: string): number {
  const today = parseLocalDate(todayISO());
  const due = parseLocalDate(dueDateISO);
  return Math.round((due.getTime() - today.getTime()) / MS_PER_DAY);
}

/** Validates that dueDate is strictly after issueDate when both are valid ISO dates */
export function isDueDateAfterIssueDate(issueDateISO: string, dueDateISO: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(issueDateISO) || !/^\d{4}-\d{2}-\d{2}$/.test(dueDateISO)) {
    return true;
  }
  return parseLocalDate(dueDateISO).getTime() > parseLocalDate(issueDateISO).getTime();
}

export function getItemStatus(dueDateISO: string): ItemStatus {
  const days = getDaysRemaining(dueDateISO);
  if (days < 0) return 'expired';
  if (days <= 7) return 'critical';
  if (days <= 30) return 'upcoming';
  return 'ok';
}

export function formatDateAR(iso: string): string {
  if (!iso) return '—';
  const dt = parseLocalDate(iso);
  return dt.toLocaleDateString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatDateTimeAR(iso: string): string {
  if (!iso) return '—';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatRelativeDays(days: number): string {
  if (days === 0) return 'Vence hoy';
  if (days === 1) return 'Vence mañana';
  if (days === -1) return 'Venció ayer';
  if (days < -1) return `Venció hace ${Math.abs(days)} días`;
  return `En ${days} días`;
}

export interface AutoRenewalInfo {
  noticeDeadlineISO: string;
  daysUntilDeadline: number;
  isCancellationUrgent: boolean;
  isPastNoticeWindow: boolean;
}

export function getAutoRenewalInfo(item: ComplianceItem): AutoRenewalInfo | null {
  if (!item.autoRenewal) return null;
  const noticeDays = Math.max(0, item.autoRenewalNoticeDays || 0);
  const noticeDeadlineISO = addDaysISO(item.dueDate, -noticeDays);
  const daysUntilDeadline = getDaysRemaining(noticeDeadlineISO);
  return {
    noticeDeadlineISO,
    daysUntilDeadline,
    isPastNoticeWindow: daysUntilDeadline < 0,
    isCancellationUrgent: daysUntilDeadline >= 0 && daysUntilDeadline <= 15,
  };
}

export interface CategoryComplianceStat {
  category: CategoryId;
  total: number;
  expired: number;
  critical: number;
  upcoming: number;
  ok: number;
  compliancePct: number;
}

export interface DashboardStats {
  total: number;
  expired: number;
  critical: number;
  upcoming: number;
  ok: number;
  atRiskCount: number;
  economicExposure: number;
  compliancePct: number;
  autoRenewUrgentCount: number;
  byCategory: CategoryComplianceStat[];
}

export function computeDashboardStats(items: ComplianceItem[]): DashboardStats {
  let expired = 0;
  let critical = 0;
  let upcoming = 0;
  let ok = 0;
  let economicExposure = 0;
  let autoRenewUrgentCount = 0;

  const catBuckets: Record<CategoryId, CategoryComplianceStat> = {
    rrhh: { category: 'rrhh', total: 0, expired: 0, critical: 0, upcoming: 0, ok: 0, compliancePct: 100 },
    flota: { category: 'flota', total: 0, expired: 0, critical: 0, upcoming: 0, ok: 0, compliancePct: 100 },
    habilitaciones: {
      category: 'habilitaciones',
      total: 0,
      expired: 0,
      critical: 0,
      upcoming: 0,
      ok: 0,
      compliancePct: 100,
    },
    contratos: { category: 'contratos', total: 0, expired: 0, critical: 0, upcoming: 0, ok: 0, compliancePct: 100 },
  };

  for (const item of items) {
    const status = getItemStatus(item.dueDate);
    const renewal = getAutoRenewalInfo(item);
    const bucket = catBuckets[item.category];

    bucket.total += 1;
    bucket[status] += 1;

    if (status === 'expired') expired += 1;
    else if (status === 'critical') critical += 1;
    else if (status === 'upcoming') upcoming += 1;
    else ok += 1;

    const isAutoUrgent = Boolean(renewal && (renewal.isCancellationUrgent || renewal.isPastNoticeWindow));
    if (isAutoUrgent) autoRenewUrgentCount += 1;

    if (status !== 'ok' || isAutoUrgent) {
      economicExposure += Number(item.estimatedCost || 0);
    }
  }

  const total = items.length;
  const compliantTotal = ok + upcoming;
  const compliancePct = total === 0 ? 100 : Math.round((compliantTotal / total) * 100);

  const byCategory = CATEGORIES.map((c) => {
    const b = catBuckets[c.id];
    b.compliancePct = b.total === 0 ? 100 : Math.round(((b.ok + b.upcoming) / b.total) * 100);
    return b;
  });

  return {
    total,
    expired,
    critical,
    upcoming,
    ok,
    atRiskCount: expired + critical,
    economicExposure,
    compliancePct,
    autoRenewUrgentCount,
    byCategory,
  };
}

export function formatCurrency(amount: number, currency: CurrencyCode = 'ARS'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(safe);
  } catch {
    return `${currency === 'USD' ? 'US$' : '$'} ${Math.round(safe).toLocaleString('es-AR')}`;
  }
}

export function plural(count: number, singular: string, pluralForm: string): string {
  return count === 1 ? singular : pluralForm;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function buildWhatsAppUrl(phone: string | undefined, message: string): string {
  const digits = (phone || '').replace(/[^\d]/g, '');
  const encoded = encodeURIComponent(message);
  if (!digits) {
    return `https://wa.me/?text=${encoded}`;
  }
  return `https://wa.me/${digits}?text=${encoded}`;
}

export function buildAlertMessage(item: ComplianceItem, company: Company): string {
  const days = getDaysRemaining(item.dueDate);
  const due = formatDateAR(item.dueDate);
  const rel = formatRelativeDays(days);
  const renewal = getAutoRenewalInfo(item);
  const autoNote = renewal
    ? `\n• Renovación automática: requiere baja antes del ${formatDateAR(renewal.noticeDeadlineISO)} (${item.autoRenewalNoticeDays} días previos).`
    : '';
  return [
    `Hola ${item.ownerName}, te escribimos desde ${company.name} (vía Vigía).`,
    ``,
    `Seguimiento de vencimiento:`,
    `• Documento: ${item.title}`,
    `• Entidad / Legajo: ${item.entityName}`,
    `• Área: ${CATEGORY_MAP[item.category].label}`,
    `• Vencimiento: ${due} (${rel})${autoNote}`,
    ``,
    `Por favor confirmarnos el estado de la gestión o enviarnos el comprobante actualizado.`,
  ].join('\n');
}

function escapeCsvCell(value: string | number | boolean): string {
  const str = String(value ?? '');
  if (/[",\n\r;]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportItemsToCsv(items: ComplianceItem[], company: Company): void {
  const headers = [
    'Título',
    'Categoría',
    'Entidad / Legajo',
    'Estado',
    'Días restantes',
    'Fecha emisión',
    'Fecha vencimiento',
    'Renovación automática',
    'Días aviso baja',
    `Costo / Multa (${company.currency})`,
    'Responsable',
    'Email responsable',
    'WhatsApp responsable',
    'Notas',
  ];

  const rows = items.map((item) => {
    const status = getItemStatus(item.dueDate);
    const days = getDaysRemaining(item.dueDate);
    return [
      item.title,
      CATEGORY_MAP[item.category].label,
      item.entityName,
      STATUS_META[status].label,
      days,
      formatDateAR(item.issueDate),
      formatDateAR(item.dueDate),
      item.autoRenewal ? 'Sí' : 'No',
      item.autoRenewal ? item.autoRenewalNoticeDays : '',
      item.estimatedCost,
      item.ownerName,
      item.ownerEmail,
      item.ownerPhone || '',
      item.notes || '',
    ]
      .map(escapeCsvCell)
      .join(';');
  });

  const csvContent = `\uFEFF${headers.map(escapeCsvCell).join(';')}\r\n${rows.join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const slug = company.name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  a.href = url;
  a.download = `vigia-${slug || 'empresa'}-${todayISO()}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function buildExternalPortalUrl(token: string): string {
  const base = window.location.href.split('#')[0];
  return `${base}#/upload/${encodeURIComponent(token)}`;
}
