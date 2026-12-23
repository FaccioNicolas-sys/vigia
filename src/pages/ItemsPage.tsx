import { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  CalendarCheck2,
  Download,
  Eye,
  FileText,
  Link2,
  MessageCircle,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { CategoryId, ComplianceItem, ItemStatus } from '../types';
import {
  CATEGORIES,
  CATEGORY_MAP,
  exportItemsToCsv,
  formatCurrency,
  formatDateAR,
  formatRelativeDays,
  getAutoRenewalInfo,
  getDaysRemaining,
  getItemStatus,
  STATUS_META,
} from '../utils/compliance';
import { ItemFormModal } from '../components/ItemFormModal';
import { RenewItemModal } from '../components/RenewItemModal';
import { ItemDetailModal } from '../components/ItemDetailModal';
import { QuickAlertModal } from '../components/QuickAlertModal';
import { CreateUploadLinkModal } from '../components/CreateUploadLinkModal';

export function ItemsPage() {
  const { company, items, permissions, deleteItem, loadStarterTemplate, addToast } = useApp();

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ItemStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | CategoryId>('all');
  const [sortAsc, setSortAsc] = useState(true);

  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ComplianceItem | null>(null);
  const [renewTarget, setRenewTarget] = useState<ComplianceItem | null>(null);
  const [detailTarget, setDetailTarget] = useState<ComplianceItem | null>(null);
  const [alertTarget, setAlertTarget] = useState<ComplianceItem | null>(null);
  const [linkTarget, setLinkTarget] = useState<ComplianceItem | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const result = items.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && getItemStatus(item.dueDate) !== statusFilter) return false;
      if (q) {
        const hay = `${item.title} ${item.entityName} ${item.ownerName} ${item.ownerEmail} ${item.notes || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return result.sort((a, b) =>
      sortAsc ? a.dueDate.localeCompare(b.dueDate) : b.dueDate.localeCompare(a.dueDate),
    );
  }, [items, query, statusFilter, categoryFilter, sortAsc]);

  if (!company) return null;

  const handleExportCsv = () => {
    exportItemsToCsv(filtered, company);
    addToast('CSV descargado', `${filtered.length} registros exportados en UTF-8 (compatible con Excel).`, 'success');
  };

  const handleDelete = (item: ComplianceItem) => {
    if (!window.confirm(`¿Eliminar "${item.title}" (${item.entityName})?`)) return;
    const res = deleteItem(item.id);
    if (res.ok) addToast('Registro eliminado', item.title, 'info');
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Vencimientos y Legajos</h2>
          <p className="text-xs text-slate-500">
            {filtered.length} de {items.length} registros mostrados · {company.name}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-45 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar CSV
          </button>
          {permissions.canCreateEdit && (
            <button
              onClick={() => {
                setEditingItem(null);
                setFormOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Nuevo registro
            </button>
          )}
        </div>
      </div>

      {/* Filters toolbar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-xs flex flex-col md:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por documento, patente, proveedor o responsable..."
            className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          />
        </div>
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'all' | CategoryId)}
            className="flex-1 sm:flex-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          >
            <option value="all">Todas las áreas</option>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | ItemStatus)}
            className="flex-1 sm:flex-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          >
            <option value="all">Todos los estados</option>
            <option value="expired">Vencidos</option>
            <option value="critical">Críticos (≤7 días)</option>
            <option value="upcoming">Próximos (≤30 días)</option>
            <option value="ok">Al día</option>
          </select>
          <button
            onClick={() => setSortAsc((v) => !v)}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
            title="Ordenar por fecha de vencimiento"
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            {sortAsc ? 'Más próximos' : 'Más lejanos'}
          </button>
        </div>
      </div>

      {/* Empty state */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-800">
            {items.length === 0
              ? 'Todavía no hay registros en esta empresa'
              : 'No se encontraron resultados con los filtros aplicados'}
          </p>
          {items.length === 0 && permissions.canCreateEdit ? (
            <button
              onClick={() => {
                const res = loadStarterTemplate();
                if (res.ok) addToast('Plantilla cargada', 'Ya podés editar los registros.', 'success');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl btn-accent text-xs font-semibold cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              Cargar plantilla inicial sugerida
            </button>
          ) : (
            <button
              onClick={() => {
                setQuery('');
                setCategoryFilter('all');
                setStatusFilter('all');
              }}
              className="text-xs font-semibold accent-text hover:underline cursor-pointer"
            >
              Limpiar filtros
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
            <div className="overflow-x-auto scroll-subtle">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4">Documento / Entidad</th>
                    <th className="py-3 px-3">Área</th>
                    <th className="py-3 px-3">Estado</th>
                    <th className="py-3 px-3">Vencimiento</th>
                    <th className="py-3 px-3">Responsable</th>
                    <th className="py-3 px-3 text-right">Riesgo ({company.currency})</th>
                    <th className="py-3 px-4 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filtered.map((item) => {
                    const status = getItemStatus(item.dueDate);
                    const sMeta = STATUS_META[status];
                    const cMeta = CATEGORY_MAP[item.category];
                    const days = getDaysRemaining(item.dueDate);
                    const renewal = getAutoRenewalInfo(item);

                    return (
                      <tr
                        key={item.id}
                        className="hover:bg-slate-50/70 transition-colors group"
                      >
                        <td className="py-3 px-4 max-w-[290px]">
                          <button
                            onClick={() => setDetailTarget(item)}
                            className="text-left block w-full cursor-pointer"
                          >
                            <div className="flex items-center gap-1.5">
                              <span className="font-semibold text-slate-900 group-hover:text-blue-700 truncate">
                                {item.title}
                              </span>
                              {item.attachment && (
                                <FileText
                                  className="w-3.5 h-3.5 text-blue-500 shrink-0"
                                  aria-label="Tiene comprobante adjunto"
                                />
                              )}
                            </div>
                            <p className="text-xs text-slate-500 truncate mt-0.5">{item.entityName}</p>
                            {renewal && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-indigo-700 mt-0.5">
                                <RefreshCw className="w-2.5 h-2.5" />
                                Renov. auto · baja antes {formatDateAR(renewal.noticeDeadlineISO)}
                              </span>
                            )}
                          </button>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${cMeta.badgeClasses}`}>
                            {cMeta.shortLabel}
                          </span>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${sMeta.badgeClasses}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${sMeta.dotColor}`} />
                            {sMeta.shortLabel}
                          </span>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <p className="text-xs font-semibold text-slate-900">{formatDateAR(item.dueDate)}</p>
                          <p className={`text-[11px] ${sMeta.textColor}`}>{formatRelativeDays(days)}</p>
                        </td>
                        <td className="py-3 px-3">
                          <p className="text-xs font-medium text-slate-800 whitespace-nowrap">{item.ownerName}</p>
                          <p className="text-[11px] text-slate-400 truncate max-w-[160px]">{item.ownerEmail}</p>
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap text-xs font-semibold text-slate-800">
                          {formatCurrency(item.estimatedCost, company.currency)}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              onClick={() => setDetailTarget(item)}
                              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                              title="Ver detalle e historial"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            {permissions.canCreateEdit && (
                              <button
                                onClick={() => setRenewTarget(item)}
                                className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 cursor-pointer"
                                title="Renovar documento"
                              >
                                <CalendarCheck2 className="w-4 h-4" />
                              </button>
                            )}
                            {permissions.canSendAlerts && (
                              <button
                                onClick={() => setAlertTarget(item)}
                                className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 cursor-pointer"
                                title="Enviar aviso"
                              >
                                <MessageCircle className="w-4 h-4" />
                              </button>
                            )}
                            {permissions.canCreateEdit && (
                              <button
                                onClick={() => setLinkTarget(item)}
                                className="p-1.5 rounded-lg text-indigo-600 hover:bg-indigo-50 cursor-pointer"
                                title="Generar link de carga externa"
                              >
                                <Link2 className="w-4 h-4" />
                              </button>
                            )}
                            {permissions.canCreateEdit && (
                              <button
                                onClick={() => {
                                  setEditingItem(item);
                                  setFormOpen(true);
                                }}
                                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                                title="Editar"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {permissions.canDelete && (
                              <button
                                onClick={() => handleDelete(item)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                                title="Eliminar"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Compact Cards */}
          <div className="md:hidden space-y-2.5">
            {filtered.map((item) => {
              const status = getItemStatus(item.dueDate);
              const sMeta = STATUS_META[status];
              const cMeta = CATEGORY_MAP[item.category];
              const days = getDaysRemaining(item.dueDate);
              const renewal = getAutoRenewalInfo(item);

              return (
                <div
                  key={item.id}
                  className={`bg-white border border-slate-200 rounded-2xl p-3.5 shadow-xs border-l-4 ${sMeta.borderAccent} space-y-2.5`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      onClick={() => setDetailTarget(item)}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${sMeta.badgeClasses}`}>
                          {sMeta.shortLabel} · {formatRelativeDays(days)}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${cMeta.badgeClasses}`}>
                          {cMeta.shortLabel}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-slate-900 leading-snug">{item.title}</p>
                      <p className="text-xs text-slate-500 truncate mt-0.5">{item.entityName}</p>
                    </button>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-600 pt-1 border-t border-slate-100">
                    <span>
                      Vence: <strong className="text-slate-900">{formatDateAR(item.dueDate)}</strong>
                    </span>
                    <span className="font-semibold text-slate-800">
                      {formatCurrency(item.estimatedCost, company.currency)}
                    </span>
                  </div>

                  {renewal && (
                    <p className="text-[11px] text-indigo-700 font-medium flex items-center gap-1">
                      <RefreshCw className="w-3 h-3" />
                      Renovación automática · baja antes {formatDateAR(renewal.noticeDeadlineISO)}
                    </p>
                  )}

                  <div className="flex items-center gap-1.5 pt-1">
                    {permissions.canCreateEdit && (
                      <button
                        onClick={() => setRenewTarget(item)}
                        className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold cursor-pointer"
                      >
                        <CalendarCheck2 className="w-3.5 h-3.5" />
                        Renovar
                      </button>
                    )}
                    {permissions.canSendAlerts && (
                      <button
                        onClick={() => setAlertTarget(item)}
                        className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg border text-[11px] font-semibold accent-soft-surface accent-soft-hover cursor-pointer"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        Aviso
                      </button>
                    )}
                    <button
                      onClick={() => setDetailTarget(item)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-[11px] font-semibold cursor-pointer"
                    >
                      Detalle
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Modals */}
      <ItemFormModal
        open={formOpen}
        editingItem={editingItem}
        onClose={() => {
          setFormOpen(false);
          setEditingItem(null);
        }}
      />
      <RenewItemModal item={renewTarget} onClose={() => setRenewTarget(null)} />
      <ItemDetailModal
        item={detailTarget}
        onClose={() => setDetailTarget(null)}
        onEdit={(it) => {
          setEditingItem(it);
          setFormOpen(true);
        }}
        onRenew={(it) => setRenewTarget(it)}
        onAlert={(it) => setAlertTarget(it)}
        onCreateLink={(it) => setLinkTarget(it)}
      />
      <QuickAlertModal item={alertTarget} onClose={() => setAlertTarget(null)} />
      <CreateUploadLinkModal
        open={Boolean(linkTarget)}
        preselectedItem={linkTarget}
        onClose={() => setLinkTarget(null)}
      />
    </div>
  );
}
