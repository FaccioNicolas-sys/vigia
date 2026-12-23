import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileText,
  Inbox,
  Link2,
  MessageCircle,
  Plus,
  X,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { UploadRequest, UploadRequestStatus } from '../types';
import {
  buildExternalPortalUrl,
  buildWhatsAppUrl,
  CATEGORY_MAP,
  formatDateAR,
  formatDateTimeAR,
  formatFileSize,
} from '../utils/compliance';
import { CreateUploadLinkModal } from '../components/CreateUploadLinkModal';

const STATUS_BADGE: Record<UploadRequestStatus, { label: string; classes: string }> = {
  pendiente_envio: {
    label: 'Esperando carga',
    classes: 'bg-slate-100 text-slate-600 border-slate-200',
  },
  pendiente_revision: {
    label: 'Pendiente de revisión',
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  aprobado: {
    label: 'Aprobado',
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  rechazado: {
    label: 'Rechazado',
    classes: 'bg-red-50 text-red-700 border-red-200',
  },
};

export function PortalPage() {
  const {
    company,
    uploadRequests,
    permissions,
    approveUploadRequest,
    rejectUploadRequest,
    addToast,
  } = useApp();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'review' | 'links'>('review');
  const [createOpen, setCreateOpen] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<UploadRequest | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!company) return null;

  const pendingReview = uploadRequests.filter((r) => r.status === 'pendiente_revision');

  const handleCopy = async (req: UploadRequest) => {
    const url = buildExternalPortalUrl(req.token);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(req.id);
      setTimeout(() => setCopiedId(null), 1800);
      addToast('Enlace copiado', 'Listo para compartir con el proveedor o chofer.', 'success');
    } catch {
      addToast('Enlace generado', url, 'info');
    }
  };

  const handleWhatsApp = (req: UploadRequest) => {
    const url = buildExternalPortalUrl(req.token);
    const msg = `Hola ${req.recipientName}, desde ${company.name} te compartimos el acceso seguro para subir "${req.itemTitle}" (${req.entityName}) sin necesidad de usuario ni contraseña:\n\n${url}`;
    window.open(buildWhatsAppUrl(req.recipientPhone, msg), '_blank', 'noopener,noreferrer');
  };

  const handleApprove = (req: UploadRequest) => {
    const res = approveUploadRequest(req.id);
    if (!res.ok) {
      addToast('Error al aprobar', res.error, 'error');
      return;
    }
    addToast(
      'Documento aprobado y actualizado',
      `Se actualizó "${req.itemTitle}" y se archivó la versión previa en su historial.`,
      'success',
    );
  };

  const handleConfirmReject = () => {
    if (!rejectTarget) return;
    const res = rejectUploadRequest(rejectTarget.id, rejectReason);
    if (res.ok) {
      addToast('Envío rechazado', `Se marcó "${rejectTarget.itemTitle}" para nueva revisión.`, 'info');
      setRejectTarget(null);
      setRejectReason('');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Portal de Carga Externa</h2>
          <p className="text-xs text-slate-500">
            Solicitá renovaciones a proveedores o choferes sin login. Cada envío pasa por aprobación interna.
          </p>
        </div>
        {permissions.canCreateEdit && (
          <button
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Generar link de solicitud
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200">
        <button
          onClick={() => setTab('review')}
          className={`inline-flex items-center gap-2 px-3 sm:px-4 py-2.5 text-sm font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
            tab === 'review'
              ? 'accent-tab-active'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Inbox className="w-4 h-4" />
          <span className="whitespace-nowrap">
            Pendientes<span className="hidden sm:inline"> de revisión</span>
          </span>
          {pendingReview.length > 0 && (
            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-white leading-none">
              {pendingReview.length}
            </span>
          )}
        </button>
        <button
          onClick={() => setTab('links')}
          className={`inline-flex items-center gap-2 px-3 sm:px-4 py-2.5 text-sm font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
            tab === 'links'
              ? 'accent-tab-active'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Link2 className="w-4 h-4" />
          <span className="whitespace-nowrap">
            Links<span className="hidden sm:inline"> generados</span> ({uploadRequests.length})
          </span>
        </button>
      </div>

      {tab === 'review' ? (
        pendingReview.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
            <h3 className="text-sm font-bold text-slate-900">No hay envíos pendientes de revisión</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Cuando un proveedor o empleado cargue un comprobante usando su enlace único, aparecerá aquí para aprobar o rechazar en 1 clic.
            </p>
            <button
              onClick={() => setTab('links')}
              className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold accent-soft-surface accent-soft-hover cursor-pointer"
            >
              Ver links generados y vista previa
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {pendingReview.map((req) => (
              <div
                key={req.id}
                className="bg-white border border-amber-200 rounded-2xl p-5 shadow-xs space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_BADGE[req.status].classes}`}>
                        {STATUS_BADGE[req.status].label}
                      </span>
                      <span className="text-[11px] font-medium text-slate-500">
                        {CATEGORY_MAP[req.category].shortLabel}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{req.itemTitle}</h3>
                    <p className="text-xs text-slate-500">
                      {req.entityName} · Vencimiento actual:{' '}
                      <strong>{formatDateAR(req.currentDueDate)}</strong>
                    </p>
                  </div>
                  {permissions.canApproveUploads && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => handleApprove(req)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Aprobar y actualizar
                      </button>
                      <button
                        onClick={() => {
                          setRejectTarget(req);
                          setRejectReason('');
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-red-200 bg-red-50 text-red-700 text-xs font-semibold hover:bg-red-100 cursor-pointer"
                      >
                        <XCircle className="w-4 h-4" />
                        Rechazar
                      </button>
                    </div>
                  )}
                </div>

                {req.submission && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 text-xs">
                    <div className="space-y-1">
                      <p className="text-slate-500">
                        Enviado por:{' '}
                        <strong className="text-slate-900">{req.submission.submittedByName}</strong>
                      </p>
                      {req.submission.submittedByContact && (
                        <p className="text-slate-500">Contacto: {req.submission.submittedByContact}</p>
                      )}
                      <p className="text-slate-500">
                        Fecha de envío: {formatDateTimeAR(req.submission.submittedAt)}
                      </p>
                      <p className="text-slate-800 font-semibold pt-1">
                        Nuevo vencimiento propuesto:{' '}
                        <span className="text-emerald-700">{formatDateAR(req.submission.newDueDate)}</span>
                      </p>
                      {req.submission.notes && (
                        <p className="text-slate-600 italic">“{req.submission.notes}”</p>
                      )}
                    </div>
                    <div className="flex flex-col justify-between gap-2 bg-white rounded-xl border border-slate-200 p-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FileText className="w-5 h-5 text-blue-600 shrink-0" />
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 truncate">
                            {req.submission.attachment.name}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {formatFileSize(req.submission.attachment.size)}
                            {req.submission.attachment.previewOmitted ? ' · Metadata (>300 KB)' : ''}
                          </p>
                        </div>
                      </div>
                      {req.submission.attachment.dataUrl && req.submission.attachment.type.startsWith('image/') && (
                        <img
                          src={req.submission.attachment.dataUrl}
                          alt={req.submission.attachment.name}
                          className="max-h-32 rounded-lg object-contain bg-slate-50 border border-slate-100"
                        />
                      )}
                      {req.submission.attachment.dataUrl && (
                        <a
                          href={req.submission.attachment.dataUrl}
                          download={req.submission.attachment.name}
                          className="text-blue-600 font-semibold hover:underline text-[11px]"
                        >
                          Descargar adjunto enviado
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {!permissions.canApproveUploads && (
                  <p className="text-[11px] text-slate-500 italic">
                    Tu rol actual ({permissions.label}) no tiene permisos para aprobar o rechazar envíos externos.
                  </p>
                )}
              </div>
            ))}
          </div>
        )
      ) : uploadRequests.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
          <Link2 className="w-9 h-9 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-slate-800">Todavía no generaste links externos</p>
          {permissions.canCreateEdit && (
            <button
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl btn-accent text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Crear primer enlace
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {uploadRequests.map((req) => (
            <div
              key={req.id}
              className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_BADGE[req.status].classes}`}>
                    {STATUS_BADGE[req.status].label}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Vence link {formatDateAR(req.expiresAt)}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-slate-900">{req.itemTitle}</h3>
                <p className="text-xs text-slate-500">
                  {req.entityName} · Para: <strong className="text-slate-700">{req.recipientName}</strong>
                </p>
                {req.rejectionReason && (
                  <p className="text-[11px] text-red-700 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1">
                    Motivo rechazo: {req.rejectionReason}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
                <button
                  onClick={() => navigate(`/upload/${encodeURIComponent(req.token)}`, { state: { preview: true } })}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg btn-accent text-[11px] font-semibold cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Vista previa del link externo
                </button>
                <button
                  onClick={() => handleCopy(req)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-[11px] font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  {copiedId === req.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedId === req.id ? 'Copiado' : 'Copiar'}
                </button>
                <button
                  onClick={() => handleWhatsApp(req)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold hover:bg-emerald-100 cursor-pointer"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  WhatsApp
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Reject Modal */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          onClick={() => setRejectTarget(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl p-5 space-y-4 animate-modal-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Rechazar envío externo</h3>
              <button
                onClick={() => setRejectTarget(null)}
                className="p-1 text-slate-400 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Indicá brevemente el motivo para <strong>{rejectTarget.itemTitle}</strong>.
            </p>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Ej. Foto borrosa, falta cláusula de no repetición o fecha incorrecta."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-red-500/30"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setRejectTarget(null)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={handleConfirmReject}
                className="px-3.5 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold hover:bg-red-700 cursor-pointer"
              >
                Confirmar rechazo
              </button>
            </div>
          </div>
        </div>
      )}

      <CreateUploadLinkModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={() => setTab('links')}
      />
    </div>
  );
}
