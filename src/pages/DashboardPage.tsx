import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CalendarCheck2,
  CalendarClock,
  DollarSign,
  Eye,
  Inbox,
  MessageCircle,
  Plus,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { CategoryId, ComplianceItem } from '../types';
import {
  CATEGORIES,
  CATEGORY_MAP,
  computeDashboardStats,
  formatCurrency,
  formatDateAR,
  formatRelativeDays,
  getAutoRenewalInfo,
  getDaysRemaining,
  getItemStatus,
  plural,
  STATUS_META,
} from '../utils/compliance';
import { ItemFormModal } from '../components/ItemFormModal';
import { RenewItemModal } from '../components/RenewItemModal';
import { ItemDetailModal } from '../components/ItemDetailModal';
import { QuickAlertModal } from '../components/QuickAlertModal';
import { CreateUploadLinkModal } from '../components/CreateUploadLinkModal';

export function DashboardPage() {
  const { company, items, permissions, pendingReviewCount, loadStarterTemplate, addToast } = useApp();
  const [selectedCategory, setSelectedCategory] = useState<'all' | CategoryId>('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ComplianceItem | null>(null);
  const [renewItemTarget, setRenewItemTarget] = useState<ComplianceItem | null>(null);
  const [detailItem, setDetailItem] = useState<ComplianceItem | null>(null);
  const [alertItem, setAlertItem] = useState<ComplianceItem | null>(null);
  const [linkItem, setLinkItem] = useState<ComplianceItem | null>(null);

  const stats = useMemo(() => computeDashboardStats(items), [items]);

  const filteredItems = useMemo(() => {
    const base =
      selectedCategory === 'all' ? items : items.filter((i) => i.category === selectedCategory);
    return [...base].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [items, selectedCategory]);

  const urgentList = useMemo(() => {
    return filteredItems
      .filter((item) => {
        const status = getItemStatus(item.dueDate);
        const renewal = getAutoRenewalInfo(item);
        return (
          status !== 'ok' ||
          Boolean(renewal && (renewal.isCancellationUrgent || renewal.isPastNoticeWindow))
        );
      })
      .slice(0, 7);
  }, [filteredItems]);

  if (!company) return null;

  const handleLoadTemplate = () => {
    const res = loadStarterTemplate();
    if (res.ok && res.data) {
      addToast(
        'Plantilla inicial cargada',
        `Se agregaron ${res.data.length} vencimientos de ejemplo adaptados a tus áreas.`,
        'success',
      );
    }
  };

  // SVG Donut math
  const ringRadius = 42;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - stats.compliancePct / 100);
  const ringColor =
    stats.compliancePct >= 85 ? '#059669' : stats.compliancePct >= 65 ? '#D97706' : '#DC2626';

  return (
    <div className="space-y-6">
      {/* Page Greeting & Primary CTA */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider accent-text">
            {company.name} · {company.industry}
          </p>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight mt-0.5">
            Resumen ejecutivo de vencimientos
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/report"
            className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            Informe PDF
          </Link>
          {permissions.canCreateEdit && (
            <button
              onClick={() => {
                setEditingItem(null);
                setCreateOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer shadow-xs"
            >
              <Plus className="w-4 h-4" />
              Nuevo vencimiento
            </button>
          )}
        </div>
      </div>

      {/* Empty State for brand new companies */}
      {items.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-12 text-center shadow-xs">
          <div className="w-14 h-14 rounded-2xl border flex items-center justify-center mx-auto mb-4 accent-soft-surface">
            <Sparkles className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">
            Tu espacio de {company.name} está listo
          </h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto mt-1.5 leading-relaxed">
            Todavía no registraste vencimientos ni contratos. Podés empezar cargando una plantilla sugerida con documentos típicos de PyME o crear el primero manualmente.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-6">
            {permissions.canCreateEdit && (
              <>
                <button
                  onClick={handleLoadTemplate}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl btn-accent text-sm font-semibold transition-colors cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  Cargar plantilla inicial sugerida
                </button>
                <button
                  onClick={() => {
                    setEditingItem(null);
                    setCreateOpen(true);
                  }}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Crear primer vencimiento
                </button>
              </>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Pending external submissions banner */}
          {pendingReviewCount > 0 && (
            <Link
              to="/portal"
              className="flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 accent-soft-surface accent-soft-hover transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 accent-icon-badge">
                  <Inbox className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-slate-900">
                    {pendingReviewCount}{' '}
                    {pendingReviewCount === 1
                      ? 'documento recibido desde el portal externo pendiente de revisión'
                      : 'documentos recibidos desde el portal externo pendientes de revisión'}
                  </p>
                  <p className="text-[11px] accent-text">
                    Revisá y aprobá en 1 clic para actualizar fechas e historial automáticamente.
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 accent-text shrink-0" />
            </Link>
          )}

          {/* KPI Cards */}
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs border-l-4 border-l-red-600">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Vencidos</span>
                <span className="w-8 h-8 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
                  <AlertCircle className="w-4 h-4" />
                </span>
              </div>
              <p className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2">{stats.expired}</p>
              <p className="text-[11px] text-red-700 font-medium mt-1">Requiere acción hoy</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs border-l-4 border-l-amber-500">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Críticos</span>
                <span className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <AlertTriangle className="w-4 h-4" />
                </span>
              </div>
              <p className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2">{stats.critical}</p>
              <p className="text-[11px] text-amber-700 font-medium mt-1">Próximos 7 días</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs border-l-4 border-l-sky-500">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Próximos</span>
                <span className="w-8 h-8 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
                  <CalendarClock className="w-4 h-4" />
                </span>
              </div>
              <p className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2">{stats.upcoming}</p>
              <p className="text-[11px] text-sky-700 font-medium mt-1">Próximos 30 días</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs border-l-4 border-l-slate-900">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Exposición</span>
                <span className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
                  <DollarSign className="w-4 h-4" />
                </span>
              </div>
              <p className="text-lg sm:text-2xl font-bold text-slate-900 mt-2 tracking-tight truncate">
                {formatCurrency(stats.economicExposure, company.currency)}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                Riesgo / renovaciones evitables
              </p>
            </div>
          </div>

          {/* Quick Category Filter */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scroll-subtle">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border whitespace-nowrap transition-colors cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              Todos ({items.length})
            </button>
            {CATEGORIES.map((cat) => {
              const count = items.filter((i) => i.category === cat.id).length;
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {cat.label} ({count})
                </button>
              );
            })}
          </div>

          {/* Main 2-column grid */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
            {/* Priority Attention List */}
            <section className="xl:col-span-2 bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Atención inmediata</h3>
                  <p className="text-xs text-slate-500">
                    Ordenado por urgencia de vencimiento y ventanas de renovación automática.
                  </p>
                </div>
                <Link
                  to="/items"
                  className="text-xs font-semibold accent-text hover:underline inline-flex items-center gap-1 shrink-0"
                >
                  Ver todos
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {urgentList.length === 0 ? (
                <div className="p-8 text-center">
                  <p className="text-sm font-semibold text-emerald-700">
                    Sin vencimientos urgentes en esta área
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Todos los registros seleccionados superan los 30 días de vigencia.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {urgentList.map((item) => {
                    const status = getItemStatus(item.dueDate);
                    const statusMeta = STATUS_META[status];
                    const days = getDaysRemaining(item.dueDate);
                    const renewal = getAutoRenewalInfo(item);
                    const catMeta = CATEGORY_MAP[item.category];

                    return (
                      <div
                        key={item.id}
                        className="p-4 hover:bg-slate-50/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusMeta.badgeClasses}`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotColor}`} />
                              {formatRelativeDays(days)}
                            </span>
                            <span className="text-[11px] font-medium text-slate-500">
                              {catMeta.shortLabel}
                            </span>
                            {renewal && (renewal.isCancellationUrgent || renewal.isPastNoticeWindow) && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                                <RefreshCw className="w-2.5 h-2.5" />
                                Baja antes {formatDateAR(renewal.noticeDeadlineISO)}
                              </span>
                            )}
                          </div>
                          <p className="text-sm font-semibold text-slate-900 truncate">{item.title}</p>
                          <p className="text-xs text-slate-500 truncate">
                            {item.entityName} · Resp: {item.ownerName} · Vence{' '}
                            <strong className="text-slate-700">{formatDateAR(item.dueDate)}</strong>
                          </p>
                        </div>

                        {/* 1-click quick actions */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          {permissions.canCreateEdit && (
                            <button
                              onClick={() => setRenewItemTarget(item)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold hover:bg-emerald-700 transition-colors cursor-pointer"
                            >
                              <CalendarCheck2 className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Renovar</span>
                            </button>
                          )}
                          {permissions.canSendAlerts && (
                            <button
                              onClick={() => setAlertItem(item)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold accent-soft-surface accent-soft-hover transition-colors cursor-pointer"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Enviar aviso</span>
                            </button>
                          )}
                          <button
                            onClick={() => setDetailItem(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-[11px] font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Ver detalle</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Compact Compliance by Area Chart (Pure SVG + CSS) */}
            <section className="bg-white border border-slate-200 rounded-2xl shadow-xs p-5 flex flex-col gap-5">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Cumplimiento por área</h3>
                <p className="text-xs text-slate-500">Porcentaje de documentos sin vencer ni en riesgo crítico.</p>
              </div>

              {/* Overall SVG Donut */}
              <div className="flex items-center gap-4 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="relative w-24 h-24 shrink-0">
                  <svg viewBox="0 0 100 100" className="w-24 h-24 -rotate-90">
                    <circle
                      cx="50"
                      cy="50"
                      r={ringRadius}
                      fill="none"
                      stroke="currentColor"
                      style={{ stroke: 'var(--border-subtle)' }}
                      strokeWidth="10"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r={ringRadius}
                      fill="none"
                      stroke={ringColor}
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                      className="transition-all duration-500"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-xl font-bold text-slate-900 leading-none">
                      {stats.compliancePct}%
                    </span>
                    <span className="text-[9px] font-semibold text-slate-500 uppercase mt-0.5">
                      En regla
                    </span>
                  </div>
                </div>
                <div className="space-y-1 text-xs">
                  <div className="flex items-center gap-2 text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    <span>{stats.ok} Al día</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-sky-500" />
                    <span>{stats.upcoming} {plural(stats.upcoming, 'Próximo', 'Próximos')} (≤30d)</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                    <span>{stats.critical} {plural(stats.critical, 'Crítico', 'Críticos')} (≤7d)</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-600" />
                    <span>{stats.expired} {plural(stats.expired, 'Vencido', 'Vencidos')}</span>
                  </div>
                </div>
              </div>

              {/* Per-category bars */}
              <div className="space-y-3.5">
                {stats.byCategory.map((b) => {
                  const meta = CATEGORY_MAP[b.category];
                  const barTint =
                    b.compliancePct >= 85
                      ? 'bg-emerald-500'
                      : b.compliancePct >= 65
                        ? 'bg-amber-500'
                        : 'bg-red-500';
                  return (
                    <div key={b.category} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800">{meta.label}</span>
                        <span className="font-bold text-slate-700">
                          {b.total === 0 ? '—' : `${b.compliancePct}%`}
                          <span className="text-[11px] font-normal text-slate-400 ml-1">
                            ({b.total})
                          </span>
                        </span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${b.total === 0 ? 'bg-slate-200' : barTint}`}
                          style={{ width: `${b.total === 0 ? 0 : b.compliancePct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {stats.autoRenewUrgentCount > 0 && (
                <div className="rounded-xl bg-indigo-50 border border-indigo-200 p-3 text-xs text-indigo-900 flex items-start gap-2 mt-auto">
                  <RefreshCw className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>{stats.autoRenewUrgentCount}</strong>{' '}
                    {stats.autoRenewUrgentCount === 1
                      ? 'contrato con renovación automática requiere'
                      : 'contratos con renovación automática requieren'}{' '}
                    decisión de continuidad pronto.
                  </span>
                </div>
              )}
            </section>
          </div>
        </>
      )}

      {/* Modals */}
      <ItemFormModal
        open={createOpen}
        editingItem={editingItem}
        onClose={() => {
          setCreateOpen(false);
          setEditingItem(null);
        }}
      />
      <RenewItemModal item={renewItemTarget} onClose={() => setRenewItemTarget(null)} />
      <ItemDetailModal
        item={detailItem}
        onClose={() => setDetailItem(null)}
        onEdit={(it) => {
          setEditingItem(it);
          setCreateOpen(true);
        }}
        onRenew={(it) => setRenewItemTarget(it)}
        onAlert={(it) => setAlertItem(it)}
        onCreateLink={(it) => setLinkItem(it)}
      />
      <QuickAlertModal item={alertItem} onClose={() => setAlertItem(null)} />
      <CreateUploadLinkModal
        open={Boolean(linkItem)}
        preselectedItem={linkItem}
        onClose={() => setLinkItem(null)}
      />
    </div>
  );
}
