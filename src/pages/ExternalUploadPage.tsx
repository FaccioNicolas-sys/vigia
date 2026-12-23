import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  FileText,
  Paperclip,
  ShieldCheck,
  UploadCloud,
} from 'lucide-react';
import * as dataService from '../services/dataService';
import type { AttachmentMeta } from '../types';
import { useApp } from '../context/AppContext';
import { addDaysISO, formatDateAR, formatFileSize, isDueDateAfterIssueDate, todayISO } from '../utils/compliance';

export function ExternalUploadPage() {
  const { token = '' } = useParams();
  const { refreshCompanyData, session, company: activeCompany } = useApp();
  const isPreview = Boolean(session && activeCompany);

  const context = useMemo(() => dataService.getUploadRequestByToken(token), [token]);

  const [submittedByName, setSubmittedByName] = useState('');
  const [submittedByContact, setSubmittedByContact] = useState('');
  const [newIssueDate, setNewIssueDate] = useState(todayISO());
  const [newDueDate, setNewDueDate] = useState(addDaysISO(todayISO(), 365));
  const [notes, setNotes] = useState('');
  const [attachment, setAttachment] = useState<AttachmentMeta | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const isDateRangeInvalid = !isDueDateAfterIssueDate(newIssueDate, newDueDate);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const meta = await dataService.prepareAttachment(file);
      setAttachment(meta);
      setError(null);
    } catch {
      setError('No se pudo leer el archivo seleccionado.');
    }
    e.target.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!submittedByName.trim() || !newDueDate) {
      setError('Completá tu nombre y la nueva fecha de vencimiento.');
      return;
    }
    if (isDateRangeInvalid) {
      setError('La fecha de vencimiento debe ser posterior a la fecha de emisión.');
      return;
    }
    if (!attachment) {
      setError('Adjuntá el comprobante en PDF o imagen antes de enviar.');
      return;
    }
    const res = dataService.submitExternalUpload(token, {
      submittedByName: submittedByName.trim(),
      submittedByContact: submittedByContact.trim() || undefined,
      newIssueDate,
      newDueDate,
      notes: notes.trim() || undefined,
      attachment,
    });
    if (!res.ok) {
      setError(res.error || 'No se pudo enviar la documentación.');
      return;
    }
    refreshCompanyData();
    setDone(true);
  };

  if (!context) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-xs space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-bold text-slate-900">Enlace no válido o vencido</h1>
          <p className="text-xs text-slate-500">
            Solicitá un nuevo enlace de carga a la administración de la empresa.
          </p>
          <Link
            to={isPreview ? '/portal' : '/login'}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Volver
          </Link>
        </div>
      </div>
    );
  }

  const { request, company } = context;

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      {/* Discrete preview return bar if opened inside an authenticated session */}
      {isPreview && (
        <div className="bg-slate-900 text-slate-200 text-xs px-4 py-2 flex items-center justify-between gap-2">
          <span className="truncate">
            Vista previa pública: el proveedor <strong>no ve</strong> el menú ni otros datos de {company.name}.
          </span>
          <Link
            to="/portal"
            className="inline-flex items-center gap-1 text-blue-300 hover:text-blue-200 font-semibold shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Volver al panel
          </Link>
        </div>
      )}

      <div className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          {/* Scoped company header */}
          <div className="px-6 py-5 border-b border-slate-100 flex items-center gap-3 bg-slate-50/60">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-white text-xs font-bold shrink-0"
              style={{ backgroundColor: company.logoColor }}
            >
              {company.initials}
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Solicitud segura · Sin inicio de sesión
              </p>
              <h1 className="text-base font-bold text-slate-900 truncate">{company.name}</h1>
            </div>
          </div>

          {done ? (
            <div className="p-8 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">Documentación recibida</h2>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed max-w-sm mx-auto">
                  Gracias, <strong>{submittedByName}</strong>. El comprobante para{' '}
                  <strong>{request.itemTitle}</strong> ingresó a la bandeja de revisión de {company.name}.
                </p>
              </div>
              {isPreview && (
                <Link
                  to="/portal"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                >
                  Ir a Pendientes de revisión
                </Link>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="rounded-xl border p-3.5 space-y-1 accent-soft-surface">
                <p className="text-[11px] font-semibold accent-text uppercase tracking-wider">
                  Documento solicitado
                </p>
                <p className="text-sm font-bold text-slate-900">{request.itemTitle}</p>
                <p className="text-xs text-slate-600">
                  {request.entityName} · Vencimiento actual:{' '}
                  <strong>{formatDateAR(request.currentDueDate)}</strong>
                </p>
                {request.instructions && (
                  <p className="text-xs text-slate-800 pt-1 border-t border-slate-200/70 mt-1.5">
                    {request.instructions}
                  </p>
                )}
              </div>

              {request.status === 'aprobado' && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800 font-medium">
                  Esta solicitud ya fue completada y aprobada por {company.name}.
                </div>
              )}

              {error && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700 font-medium">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Tu nombre / Razón social *
                  </label>
                  <input
                    type="text"
                    value={submittedByName}
                    onChange={(e) => setSubmittedByName(e.target.value)}
                    placeholder="Nombre o razón social"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Email o WhatsApp
                  </label>
                  <input
                    type="text"
                    value={submittedByContact}
                    onChange={(e) => setSubmittedByContact(e.target.value)}
                    placeholder="Email o WhatsApp"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Fecha de emisión
                  </label>
                  <input
                    type="date"
                    value={newIssueDate}
                    onChange={(e) => setNewIssueDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nueva fecha de vencimiento *
                  </label>
                  <input
                    type="date"
                    value={newDueDate}
                    onChange={(e) => setNewDueDate(e.target.value)}
                    aria-invalid={isDateRangeInvalid}
                    className={`w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                      isDateRangeInvalid
                        ? 'border-red-500 focus:ring-red-500/30'
                        : 'border-slate-200 focus:ring-blue-500/30'
                    }`}
                    required
                  />
                  {isDateRangeInvalid && (
                    <p className="mt-1 text-[11px] font-medium text-red-600">
                      La fecha de vencimiento debe ser posterior a la fecha de emisión.
                    </p>
                  )}
                </div>
              </div>

              {/* File upload area */}
              <div className="rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-4 text-center space-y-2.5">
                {attachment ? (
                  <div className="flex items-center justify-center gap-2 text-left">
                    <FileText className="w-5 h-5 text-blue-600 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 truncate max-w-[260px]">
                        {attachment.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {formatFileSize(attachment.size)}
                        {attachment.previewOmitted ? ' · Listo para enviar (metadata)' : ' · Listo para enviar'}
                      </p>
                    </div>
                  </div>
                ) : (
                  <>
                    <UploadCloud className="w-7 h-7 text-slate-400 mx-auto" />
                    <p className="text-xs text-slate-600">
                      Subí el PDF o sacá una foto legible del comprobante
                    </p>
                  </>
                )}
                <div className="flex items-center justify-center gap-2 pt-1">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer">
                    <Paperclip className="w-3.5 h-3.5" />
                    {attachment ? 'Cambiar archivo' : 'Elegir PDF o imagen'}
                    <input
                      type="file"
                      accept="application/pdf,image/*"
                      className="hidden"
                      onChange={handleFileChange}
                    />
                  </label>
                  <label className="sm:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer">
                    <Camera className="w-3.5 h-3.5" />
                    Sacar foto
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="hidden"
                      onChange={handleFileChange}
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Comentarios adicionales (opcional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="N° de póliza, observaciones o aclaraciones..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs resize-none focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
              </div>

              <button
                type="submit"
                disabled={request.status === 'aprobado' || isDateRangeInvalid}
                className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                Enviar documentación actualizada
              </button>

              <p className="text-[10px] text-center text-slate-400">
                Envío protegido por <strong>Vigía</strong> · Este enlace solo permite cargar el documento solicitado.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
