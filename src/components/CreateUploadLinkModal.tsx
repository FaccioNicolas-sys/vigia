import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, ExternalLink, Link2, MessageCircle, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { ComplianceItem, UploadRequest } from '../types';
import { useApp } from '../context/AppContext';
import { buildExternalPortalUrl, buildWhatsAppUrl } from '../utils/compliance';

interface CreateUploadLinkModalProps {
  open: boolean;
  preselectedItem?: ComplianceItem | null;
  onClose: () => void;
  onCreated?: (req: UploadRequest) => void;
}

export function CreateUploadLinkModal({
  open,
  preselectedItem,
  onClose,
  onCreated,
}: CreateUploadLinkModalProps) {
  const { items, company, createUploadRequest, addToast } = useApp();
  const navigate = useNavigate();

  const [itemId, setItemId] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [instructions, setInstructions] = useState(
    'Por favor adjuntá el comprobante actualizado en PDF o foto legible e indicá la nueva fecha de vencimiento.',
  );
  const [createdReq, setCreatedReq] = useState<UploadRequest | null>(null);
  const [copied, setCopied] = useState(false);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  // Solo se inicializa al abrir: así crear el enlace (que refresca `items`) no resetea el formulario.
  useEffect(() => {
    if (!open) return;
    setCreatedReq(null);
    setCopied(false);
    const target = preselectedItem || itemsRef.current[0] || null;
    setItemId(target?.id || '');
    setRecipientName('');
    setRecipientEmail('');
    setRecipientPhone('');
    setInstructions(
      'Por favor adjuntá el comprobante actualizado en PDF o foto legible e indicá la nueva fecha de vencimiento.',
    );
  }, [open, preselectedItem]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemId || !recipientName.trim()) return;
    const res = createUploadRequest({
      itemId,
      recipientName: recipientName.trim(),
      recipientEmail: recipientEmail.trim() || undefined,
      recipientPhone: recipientPhone.trim() || undefined,
      instructions: instructions.trim() || undefined,
    });
    if (!res.ok || !res.data) {
      addToast('No se pudo generar el link', res.error, 'error');
      return;
    }
    setCreatedReq(res.data);
    onCreated?.(res.data);
    addToast('Enlace externo creado', 'Ya podés compartirlo o abrir la vista previa.', 'success');
  };

  const portalUrl = createdReq ? buildExternalPortalUrl(createdReq.token) : '';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(portalUrl);
      setCopied(true);
      addToast('Enlace copiado', 'Listo para pegar en WhatsApp o Email.', 'success');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      addToast('No se pudo copiar automáticamente', portalUrl, 'info');
    }
  };

  const handleWhatsAppShare = () => {
    if (!createdReq || !company) return;
    const text = `Hola ${createdReq.recipientName}, desde ${company.name} te solicitamos subir el documento actualizado "${createdReq.itemTitle}" (${createdReq.entityName}) sin necesidad de iniciar sesión:\n\n${portalUrl}`;
    window.open(buildWhatsAppUrl(createdReq.recipientPhone, text), '_blank', 'noopener,noreferrer');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-0 sm:p-4 no-print"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 shadow-2xl animate-modal-in safe-bottom"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl border flex items-center justify-center accent-soft-surface">
              <Link2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Link de solicitud de renovación</h3>
              <p className="text-[11px] text-slate-500">Carga externa sin login para proveedores o choferes</p>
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

        {createdReq ? (
          <div className="p-5 space-y-4">
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs text-emerald-900">
              <p className="font-semibold">Enlace listo para compartir</p>
              <p className="mt-0.5 text-emerald-800">
                El destinatario solo verá este documento ({createdReq.itemTitle}) y no tendrá acceso al resto de la empresa.
              </p>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                URL pública generada
              </label>
              <div className="flex items-center gap-2">
                <input
                  readOnly
                  value={portalUrl}
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 font-mono"
                />
                <button
                  onClick={handleCopy}
                  className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copiado' : 'Copiar'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                onClick={handleWhatsAppShare}
                className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                Enviar por WhatsApp
              </button>
              <button
                onClick={() => {
                  onClose();
                  navigate(`/upload/${encodeURIComponent(createdReq.token)}`, { state: { preview: true } });
                }}
                className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl btn-accent text-xs font-semibold cursor-pointer"
              >
                <ExternalLink className="w-4 h-4" />
                Vista previa del link externo
              </button>
            </div>

            <div className="flex justify-end pt-1">
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Documento / vencimiento a renovar *
              </label>
              <select
                value={itemId}
                onChange={(e) => setItemId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                required
              >
                {items.map((it) => (
                  <option key={it.id} value={it.id}>
                    {it.title} — {it.entityName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Destinatario (proveedor, broker o chofer) *
              </label>
              <input
                type="text"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="Nombre o razón social del proveedor"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">WhatsApp</label>
                <input
                  type="tel"
                  value={recipientPhone}
                  onChange={(e) => setRecipientPhone(e.target.value)}
                  placeholder="+54 9 11..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Email (opcional)</label>
                <input
                  type="email"
                  value={recipientEmail}
                  onChange={(e) => setRecipientEmail(e.target.value)}
                  placeholder="email@proveedor.com"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Instrucciones</label>
              <textarea
                rows={2}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs resize-none focus:outline-none focus:ring-2 focus:ring-blue-500/30"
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
                disabled={items.length === 0}
                className="px-4 py-2 rounded-xl btn-accent text-sm font-semibold disabled:opacity-50 cursor-pointer"
              >
                Generar enlace
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
