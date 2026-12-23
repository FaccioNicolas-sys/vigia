import {
  CalendarCheck2,
  Download,
  FileText,
  History,
  Link2,
  Mail,
  MessageCircle,
  Pencil,
  RefreshCw,
  Trash2,
  User,
  X,
} from 'lucide-react';
import type { ComplianceItem } from '../types';
import { useApp } from '../context/AppContext';
import {
  CATEGORY_MAP,
  formatCurrency,
  formatDateAR,
  formatDateTimeAR,
  formatFileSize,
  formatRelativeDays,
  getAutoRenewalInfo,
  getDaysRemaining,
  getItemStatus,
  STATUS_META,
} from '../utils/compliance';

interface ItemDetailModalProps {
  item: ComplianceItem | null;
  onClose: () => void;
  onEdit: (item: ComplianceItem) => void;
  onRenew: (item: ComplianceItem) => void;
  onAlert: (item: ComplianceItem) => void;
  onCreateLink: (item: ComplianceItem) => void;
}

export function ItemDetailModal({
  item,
  onClose,
  onEdit,
  onRenew,
  onAlert,
  onCreateLink,
}: ItemDetailModalProps) {
  const { company, permissions, deleteItem, addToast } = useApp();
  if (!item || !company) return null;

  const status = getItemStatus(item.dueDate);
  const statusMeta = STATUS_META[status];
  const catMeta = CATEGORY_MAP[item.category];
  const days = getDaysRemaining(item.dueDate);
  const renewal = getAutoRenewalInfo(item);

  const handleDelete = () => {
    if (!window.confirm(`¿Eliminar "${item.title}"? Esta acción quitará el registro y su historial.`)) {
      return;
    }
    const res = deleteItem(item.id);
    if (res.ok) {
      addToast('Registro eliminado', item.title, 'info');
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-0 sm:p-4 no-print"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[92vh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 shadow-2xl animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${statusMeta.badgeClasses}`}>
                {statusMeta.label} · {formatRelativeDays(days)}
              </span>
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${catMeta.badgeClasses}`}>
                {catMeta.label}
              </span>
            </div>
            <h2 className="text-lg font-bold text-slate-900 leading-snug">{item.title}</h2>
            <p className="text-xs text-slate-500 mt-0.5">{item.entityName}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer shrink-0"
            aria-label="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto scroll-subtle px-5 py-4 space-y-5">
          {/* Quick action bar */}
          <div className="flex flex-wrap gap-2">
            {permissions.canCreateEdit && (
              <button
                onClick={() => {
                  onClose();
                  onRenew(item);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 cursor-pointer"
              >
                <CalendarCheck2 className="w-3.5 h-3.5" />
                Renovar / Actualizar
              </button>
            )}
            {permissions.canSendAlerts && (
              <button
                onClick={() => {
                  onClose();
                  onAlert(item);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl btn-accent text-xs font-semibold cursor-pointer"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                Enviar aviso
              </button>
            )}
            {permissions.canCreateEdit && (
              <button
                onClick={() => {
                  onClose();
                  onCreateLink(item);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
              >
                <Link2 className="w-3.5 h-3.5" />
                Solicitar carga externa
              </button>
            )}
            {permissions.canCreateEdit && (
              <button
                onClick={() => {
                  onClose();
                  onEdit(item);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50 cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                Editar
              </button>
            )}
            {permissions.canDelete && (
              <button
                onClick={handleDelete}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-red-200 bg-red-50/50 text-red-700 text-xs font-medium hover:bg-red-50 cursor-pointer ml-auto"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Eliminar
              </button>
            )}
          </div>

          {/* Core data grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
              <p className="text-[11px] text-slate-500">Emisión</p>
              <p className="text-sm font-semibold text-slate-900 mt-0.5">{formatDateAR(item.issueDate)}</p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
              <p className="text-[11px] text-slate-500">Vencimiento</p>
              <p className={`text-sm font-bold mt-0.5 ${statusMeta.textColor}`}>
                {formatDateAR(item.dueDate)}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 col-span-2">
              <p className="text-[11px] text-slate-500">Costo / Multa estimada</p>
              <p className="text-sm font-semibold text-slate-900 mt-0.5">
                {formatCurrency(item.estimatedCost, company.currency)}
              </p>
            </div>
          </div>

          {/* Auto renewal alert */}
          {renewal && (
            <div
              className={`rounded-xl border p-3.5 flex items-start gap-2.5 ${
                renewal.isCancellationUrgent || renewal.isPastNoticeWindow
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              <RefreshCw className="w-4 h-4 mt-0.5 shrink-0" />
              <div className="text-xs leading-relaxed">
                <p className="font-semibold">
                  Cláusula de renovación automática ({item.autoRenewalNoticeDays} días previos)
                </p>
                <p className="mt-0.5">
                  Fecha límite para notificar baja o renegociar:{' '}
                  <strong>{formatDateAR(renewal.noticeDeadlineISO)}</strong> (
                  {renewal.isPastNoticeWindow
                    ? `venció hace ${Math.abs(renewal.daysUntilDeadline)} días`
                    : `faltan ${renewal.daysUntilDeadline} días`}
                  ).
                </p>
              </div>
            </div>
          )}

          {/* Responsible */}
          <div className="rounded-xl border border-slate-200 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                <User className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-900">{item.ownerName}</p>
                <p className="text-[11px] text-slate-500 flex items-center gap-1">
                  <Mail className="w-3 h-3" /> {item.ownerEmail}
                </p>
              </div>
            </div>
            {item.ownerPhone && (
              <span className="text-xs text-slate-600 font-medium">{item.ownerPhone}</span>
            )}
          </div>

          {item.notes && (
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Notas operativas
              </h4>
              <p className="text-sm text-slate-700 bg-slate-50 border border-slate-200/80 rounded-xl p-3 leading-relaxed">
                {item.notes}
              </p>
            </div>
          )}

          {/* Attachment */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Documento adjunto
            </h4>
            {item.attachment ? (
              <div className="rounded-xl border border-slate-200 p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileText className="w-5 h-5 text-blue-600 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 truncate">
                        {item.attachment.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {formatFileSize(item.attachment.size)} · Subido el {formatDateTimeAR(item.attachment.uploadedAt)}
                      </p>
                    </div>
                  </div>
                  {item.attachment.dataUrl && (
                    <a
                      href={item.attachment.dataUrl}
                      download={item.attachment.name}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700 shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Descargar
                    </a>
                  )}
                </div>
                {item.attachment.dataUrl && item.attachment.type.startsWith('image/') && (
                  <img
                    src={item.attachment.dataUrl}
                    alt={item.attachment.name}
                    className="max-h-56 rounded-lg border border-slate-200 object-contain bg-slate-50"
                  />
                )}
                {item.attachment.previewOmitted && (
                  <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                    Archivo registrado solo con referencia (supera 300 KB en modo demostración). En la versión en la nube se almacena el archivo completo.
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-500 italic bg-slate-50 border border-dashed border-slate-200 rounded-xl p-3">
                Sin comprobante adjunto todavía.
              </p>
            )}
          </div>

          {/* History */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
              <History className="w-3.5 h-3.5" />
              Historial de versiones ({item.history.length})
            </h4>
            {item.history.length === 0 ? (
              <p className="text-xs text-slate-500">
                Aún no hay renovaciones archivadas. Cada renovación o aprobación externa guarda automáticamente la versión anterior.
              </p>
            ) : (
              <div className="space-y-2 border-l-2 border-slate-200 pl-3.5 ml-1.5">
                {item.history.map((h) => (
                  <div key={h.id} className="relative rounded-xl bg-slate-50 border border-slate-200/80 p-3">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-400 ring-2 ring-white absolute -left-[20px] top-4" />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-800">
                        Vigencia archivada: {formatDateAR(h.issueDate)} → {formatDateAR(h.dueDate)}
                      </p>
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">
                        {h.source === 'external_portal' ? 'Portal externo' : 'Renovación manual'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Archivado por {h.archivedBy} el {formatDateTimeAR(h.archivedAt)}
                    </p>
                    {h.attachment && (
                      <p className="text-[11px] text-blue-700 mt-1 flex items-center gap-1">
                        <FileText className="w-3 h-3" /> {h.attachment.name}
                      </p>
                    )}
                    {h.notes && <p className="text-[11px] text-slate-600 mt-1">{h.notes}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
