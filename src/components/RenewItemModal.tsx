import React, { useEffect, useState } from 'react';
import { CalendarCheck2, FileText, Loader2, Paperclip, Sparkles, X } from 'lucide-react';
import type { AttachmentMeta, ComplianceItem } from '../types';
import { useApp } from '../context/AppContext';
import { prepareAttachment } from '../services/dataService';
import { extractDocumentSuggestions } from '../services/ocrService';
import { addDaysISO, formatDateAR, formatFileSize, isDueDateAfterIssueDate, todayISO } from '../utils/compliance';

interface RenewItemModalProps {
  item: ComplianceItem | null;
  onClose: () => void;
}

export function RenewItemModal({ item, onClose }: RenewItemModalProps) {
  const { session, renewItem, addToast } = useApp();
  const [newIssueDate, setNewIssueDate] = useState(todayISO());
  const [newDueDate, setNewDueDate] = useState(addDaysISO(todayISO(), 365));
  const [notes, setNotes] = useState('');
  const [attachment, setAttachment] = useState<AttachmentMeta | undefined>(undefined);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [ocrLoading, setOcrLoading] = useState(false);

  useEffect(() => {
    if (!item) return;
    setNewIssueDate(todayISO());
    setNewDueDate(addDaysISO(todayISO(), item.category === 'rrhh' && /art/i.test(item.title) ? 30 : 365));
    setNotes('');
    setAttachment(undefined);
    setPendingFile(null);
  }, [item]);

  if (!item) return null;

  const isDateRangeInvalid = !isDueDateAfterIssueDate(newIssueDate, newDueDate);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const meta = await prepareAttachment(file);
      setAttachment(meta);
      setPendingFile(file);
    } catch {
      addToast('Error al leer archivo', undefined, 'error');
    }
    e.target.value = '';
  };

  const handleOcr = async () => {
    if (!pendingFile) return;
    setOcrLoading(true);
    try {
      const res = await extractDocumentSuggestions(pendingFile);
      setNewIssueDate(res.suggestedIssueDate);
      setNewDueDate(res.suggestedDueDate);
      addToast('Fechas sugeridas aplicadas', 'Verificá la nueva vigencia antes de confirmar.', 'info');
    } finally {
      setOcrLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isDateRangeInvalid) return;
    const res = renewItem(item.id, {
      newIssueDate,
      newDueDate,
      notes: notes.trim() || item.notes,
      attachment,
      renewedBy: session?.userName || 'Usuario',
      source: 'manual_renewal',
    });
    if (!res.ok) {
      addToast('No se pudo renovar', res.error, 'error');
      return;
    }
    addToast(
      'Documento renovado y archivado',
      `La versión anterior quedó guardada en el historial de "${item.title}".`,
      'success',
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-0 sm:p-4 no-print"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 shadow-2xl animate-modal-in safe-bottom"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <CalendarCheck2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Renovar documento</h3>
              <p className="text-[11px] text-slate-500">Archiva la versión previa automáticamente</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
            aria-label="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
            <p className="text-xs font-semibold text-slate-900">{item.title}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {item.entityName} · Vencimiento actual: <strong>{formatDateAR(item.dueDate)}</strong>
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Nueva emisión</label>
              <input
                type="date"
                value={newIssueDate}
                onChange={(e) => setNewIssueDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Nuevo vencimiento *</label>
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

          <div className="flex flex-wrap gap-1.5">
            {[
              { label: '+1 mes', days: 30 },
              { label: '+6 meses', days: 180 },
              { label: '+1 año', days: 365 },
            ].map((p) => (
              <button
                key={p.days}
                type="button"
                onClick={() => setNewDueDate(addDaysISO(newIssueDate || todayISO(), p.days))}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700 cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-3 flex items-center justify-between gap-2">
            <div className="min-w-0 flex items-center gap-2">
              {attachment ? (
                <FileText className="w-4 h-4 text-blue-600 shrink-0" />
              ) : (
                <Paperclip className="w-4 h-4 text-slate-400 shrink-0" />
              )}
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-800 truncate">
                  {attachment ? attachment.name : 'Comprobante actualizado (opcional)'}
                </p>
                {attachment && (
                  <p className="text-[10px] text-slate-500">{formatFileSize(attachment.size)}</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <label className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
                Subir
                <input
                  type="file"
                  accept="application/pdf,image/*"
                  className="hidden"
                  onChange={handleFile}
                />
              </label>
              {pendingFile && (
                <button
                  type="button"
                  onClick={handleOcr}
                  disabled={ocrLoading}
                  className="px-2 py-1 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700 cursor-pointer inline-flex items-center gap-1"
                  title="Lectura rápida (Beta)"
                >
                  {ocrLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                  Beta
                </button>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Notas de la renovación
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ej. Póliza renovada N° 441200, sin cambios de cobertura."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isDateRangeInvalid}
              className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              Confirmar renovación
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
