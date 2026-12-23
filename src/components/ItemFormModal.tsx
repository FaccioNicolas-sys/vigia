import React, { useEffect, useState } from 'react';
import {
  Camera,
  FileText,
  Loader2,
  Paperclip,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { AttachmentMeta, CategoryId, ComplianceItem } from '../types';
import { useApp } from '../context/AppContext';
import { MAX_INLINE_ATTACHMENT_BYTES, prepareAttachment } from '../services/dataService';
import { extractDocumentSuggestions } from '../services/ocrService';
import { addDaysISO, CATEGORIES, formatFileSize, isDueDateAfterIssueDate, todayISO } from '../utils/compliance';

interface ItemFormModalProps {
  open: boolean;
  editingItem?: ComplianceItem | null;
  onClose: () => void;
}

export function ItemFormModal({ open, editingItem, onClose }: ItemFormModalProps) {
  const { company, session, createItem, updateItem, addToast } = useApp();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CategoryId>('flota');
  const [entityName, setEntityName] = useState('');
  const [issueDate, setIssueDate] = useState(todayISO());
  const [dueDate, setDueDate] = useState(addDaysISO(todayISO(), 30));
  const [autoRenewal, setAutoRenewal] = useState(false);
  const [autoRenewalNoticeDays, setAutoRenewalNoticeDays] = useState(30);
  const [estimatedCost, setEstimatedCost] = useState('0');
  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [attachment, setAttachment] = useState<AttachmentMeta | undefined>(undefined);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrSummary, setOcrSummary] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setOcrSummary(null);
    setPendingFile(null);
    if (editingItem) {
      setTitle(editingItem.title);
      setCategory(editingItem.category);
      setEntityName(editingItem.entityName);
      setIssueDate(editingItem.issueDate);
      setDueDate(editingItem.dueDate);
      setAutoRenewal(editingItem.autoRenewal);
      setAutoRenewalNoticeDays(editingItem.autoRenewalNoticeDays || 30);
      setEstimatedCost(String(editingItem.estimatedCost ?? 0));
      setOwnerName(editingItem.ownerName);
      setOwnerEmail(editingItem.ownerEmail);
      setOwnerPhone(editingItem.ownerPhone || '');
      setNotes(editingItem.notes || '');
      setAttachment(editingItem.attachment);
    } else {
      setTitle('');
      setCategory(company?.enabledCategories[0] || 'flota');
      setEntityName('');
      setIssueDate(todayISO());
      setDueDate(addDaysISO(todayISO(), 30));
      setAutoRenewal(false);
      setAutoRenewalNoticeDays(30);
      setEstimatedCost('0');
      setOwnerName(session?.userName || company?.responsibleName || '');
      setOwnerEmail(session?.userEmail || company?.adminEmail || '');
      setOwnerPhone('');
      setNotes('');
      setAttachment(undefined);
    }
  }, [open, editingItem, company, session]);

  if (!open) return null;

  const isDateRangeInvalid = !isDueDateAfterIssueDate(issueDate, dueDate);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const meta = await prepareAttachment(file);
      setAttachment(meta);
      setPendingFile(file);
      setOcrSummary(null);
      if (meta.previewOmitted) {
        addToast(
          'Archivo adjunto como referencia',
          `Supera ${Math.round(MAX_INLINE_ATTACHMENT_BYTES / 1024)} KB (${formatFileSize(file.size)}). Se guardaron sus metadatos para no saturar el almacenamiento local.`,
          'info',
        );
      }
    } catch {
      addToast('No se pudo leer el archivo', 'Probá con otro PDF o imagen.', 'error');
    }
    e.target.value = '';
  };

  const handleQuickOcr = async () => {
    if (!pendingFile) {
      addToast('Adjuntá primero un comprobante', 'Subí un PDF o foto para ejecutar la lectura rápida (Beta).', 'warning');
      return;
    }
    setOcrLoading(true);
    try {
      const suggestion = await extractDocumentSuggestions(pendingFile);
      if (!title.trim() && suggestion.suggestedTitle) {
        setTitle(suggestion.suggestedTitle);
      }
      if (!entityName.trim() && suggestion.suggestedIssuer) {
        setEntityName(suggestion.suggestedIssuer);
      }
      setIssueDate(suggestion.suggestedIssueDate);
      setDueDate(suggestion.suggestedDueDate);
      setOcrSummary(
        `${suggestion.summary} (Confianza estimada: ${Math.round(suggestion.confidence * 100)}% — revisá y editá los campos).`,
      );
      addToast('Lectura rápida completada', 'Se completaron sugerencias editables de fechas y emisor.', 'success');
    } finally {
      setOcrLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim() || !entityName.trim() || !dueDate || !ownerName.trim() || !ownerEmail.trim()) {
      setError('Completá los campos obligatorios: título, entidad, vencimiento y responsable.');
      return;
    }
    if (isDateRangeInvalid) {
      setError('La fecha de vencimiento debe ser posterior a la fecha de emisión.');
      return;
    }
    const costValue = Number(estimatedCost);
    const payload = {
      title: title.trim(),
      category,
      entityName: entityName.trim(),
      issueDate,
      dueDate,
      autoRenewal,
      autoRenewalNoticeDays: autoRenewal ? Math.max(1, Number(autoRenewalNoticeDays) || 30) : 0,
      estimatedCost: Number.isFinite(costValue) && costValue >= 0 ? costValue : 0,
      ownerName: ownerName.trim(),
      ownerEmail: ownerEmail.trim(),
      ownerPhone: ownerPhone.trim() || undefined,
      notes: notes.trim() || undefined,
      attachment,
    };

    const res = editingItem ? updateItem(editingItem.id, payload) : createItem(payload);
    if (!res.ok) {
      setError(res.error || 'Ocurrió un error al guardar.');
      return;
    }
    addToast(
      editingItem ? 'Registro actualizado' : 'Vencimiento creado',
      `${payload.title} · ${payload.entityName}`,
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
        className="w-full max-w-2xl max-h-[92vh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 shadow-2xl animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 shrink-0">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              {editingItem ? 'Editar vencimiento' : 'Nuevo vencimiento / legajo'}
            </h2>
            <p className="text-xs text-slate-500">
              Cargá fechas, cláusulas de renovación y documentación respaldatoria.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            aria-label="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto scroll-subtle px-5 py-4 space-y-4">
          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700 font-medium">
              {error}
            </div>
          )}

          {/* File upload + Beta OCR */}
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-500 shrink-0">
                  {attachment ? <FileText className="w-4 h-4 text-blue-600" /> : <Paperclip className="w-4 h-4" />}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-800 truncate">
                    {attachment ? attachment.name : 'Adjuntar comprobante (PDF o imagen)'}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {attachment
                      ? `${formatFileSize(attachment.size)}${attachment.previewOmitted ? ' · Solo metadata (>300 KB)' : ' · Vista previa guardada'}`
                      : 'Podés subir desde archivo o tomar foto en celular.'}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
                  <Paperclip className="w-3.5 h-3.5" />
                  Archivo
                  <input
                    type="file"
                    accept="application/pdf,image/*"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                </label>
                <label className="sm:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700 cursor-pointer">
                  <Camera className="w-3.5 h-3.5" />
                  Cámara
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                </label>
                <button
                  type="button"
                  onClick={handleQuickOcr}
                  disabled={ocrLoading || !pendingFile}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                  title="Extrae sugerencias editables a partir del archivo adjunto"
                >
                  {ocrLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  Lectura rápida (Beta)
                </button>
                {attachment && (
                  <button
                    type="button"
                    onClick={() => {
                      setAttachment(undefined);
                      setPendingFile(null);
                      setOcrSummary(null);
                    }}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                    aria-label="Quitar adjunto"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
            {ocrSummary && (
              <div className="mt-2.5 rounded-lg bg-indigo-50 border border-indigo-200 px-3 py-2 text-[11px] text-indigo-800">
                <strong>Sugerencia IA (Beta):</strong> {ocrSummary}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Título del documento / obligación *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej. VTV / RTO Camión Pesado"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Categoría *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CategoryId)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Entidad / Legajo asociado *
              </label>
              <input
                type="text"
                value={entityName}
                onChange={(e) => setEntityName(e.target.value)}
                placeholder="Ej. Camión AF-412-KL / Local Centro"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Fecha de emisión</label>
              <input
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Fecha de vencimiento *
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                aria-invalid={isDateRangeInvalid}
                className={`w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                  isDateRangeInvalid
                    ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                    : 'border-slate-200 focus:ring-blue-500/30 focus:border-blue-500'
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

          {/* Auto-renewal clause */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-slate-600" />
                <div>
                  <p className="text-xs font-semibold text-slate-900">Cláusula de renovación automática</p>
                  <p className="text-[11px] text-slate-500">
                    Alerta antes del plazo límite para notificar baja o renegociación.
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={autoRenewal}
                onClick={() => setAutoRenewal((v) => !v)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer shrink-0 ${
                  autoRenewal ? 'bg-blue-600' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    autoRenewal ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
            {autoRenewal && (
              <div className="flex items-center gap-2 pt-1">
                <label className="text-xs text-slate-700">Días previos requeridos para dar de baja:</label>
                <input
                  type="number"
                  min={1}
                  max={180}
                  value={autoRenewalNoticeDays}
                  onChange={(e) => setAutoRenewalNoticeDays(Number(e.target.value))}
                  className="w-20 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
                <span className="text-xs text-slate-500">días</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Costo / multa estimada ({company?.currency || 'ARS'})
              </label>
              <input
                type="number"
                min={0}
                step={1000}
                value={estimatedCost}
                onChange={(e) => setEstimatedCost(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Responsable interno *
              </label>
              <input
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="Ej. Martín Herrera"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Email del responsable *
              </label>
              <input
                type="email"
                value={ownerEmail}
                onChange={(e) => setOwnerEmail(e.target.value)}
                placeholder="responsable@empresa.com.ar"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                WhatsApp (opcional)
              </label>
              <input
                type="tel"
                value={ownerPhone}
                onChange={(e) => setOwnerPhone(e.target.value)}
                placeholder="+5491155001122"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Notas operativas</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Indicaciones, número de póliza, expediente o contacto de proveedor..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 resize-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 safe-bottom">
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
              className="px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {editingItem ? 'Guardar cambios' : 'Crear vencimiento'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
