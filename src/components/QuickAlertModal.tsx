import { useEffect, useState } from 'react';
import { ExternalLink, Mail, MessageCircle, Send, X } from 'lucide-react';
import type { ComplianceItem } from '../types';
import { useApp } from '../context/AppContext';
import { buildAlertMessage, buildWhatsAppUrl } from '../utils/compliance';

interface QuickAlertModalProps {
  item: ComplianceItem | null;
  onClose: () => void;
}

export function QuickAlertModal({ item, onClose }: QuickAlertModalProps) {
  const { company, addLog, addToast } = useApp();
  const [channel, setChannel] = useState<'whatsapp' | 'email'>('whatsapp');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!item || !company) return;
    setChannel(item.ownerPhone ? 'whatsapp' : 'email');
    setRecipientPhone(item.ownerPhone || '');
    setRecipientEmail(item.ownerEmail);
    setMessage(buildAlertMessage(item, company));
  }, [item, company]);

  if (!item || !company) return null;

  const waUrl = buildWhatsAppUrl(recipientPhone, message);

  const handleSendEmail = () => {
    const res = addLog({
      itemId: item.id,
      itemTitle: item.title,
      category: item.category,
      channel: 'email',
      triggerLabel: 'Aviso manual inmediato',
      recipient: recipientEmail,
      subject: `[Vigía] Seguimiento: ${item.title} (${item.entityName})`,
      messagePreview: message,
      status: 'enviada',
    });
    if (res.ok) {
      addToast('Aviso registrado y enviado', `Email simulado hacia ${recipientEmail}.`, 'success');
      onClose();
    }
  };

  const handleSendWhatsApp = () => {
    addLog({
      itemId: item.id,
      itemTitle: item.title,
      category: item.category,
      channel: 'whatsapp',
      triggerLabel: 'Aviso manual por WhatsApp',
      recipient: `${item.ownerName}${recipientPhone ? ` (${recipientPhone})` : ''}`,
      subject: `WhatsApp enviado: ${item.title}`,
      messagePreview: message,
      whatsappPhone: recipientPhone || undefined,
      status: 'enviada',
    });
    window.open(waUrl, '_blank', 'noopener,noreferrer');
    addToast('WhatsApp listo y registrado', 'Se guardó el registro en la bandeja de automatizaciones.', 'success');
    onClose();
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
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Enviar aviso rápido</h3>
            <p className="text-[11px] text-slate-500">{item.title} · {item.entityName}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
            aria-label="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Channel tabs */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100">
            <button
              type="button"
              onClick={() => setChannel('whatsapp')}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                channel === 'whatsapp'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <MessageCircle className="w-3.5 h-3.5" />
              WhatsApp (wa.me)
            </button>
            <button
              type="button"
              onClick={() => setChannel('email')}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                channel === 'email'
                  ? 'bg-white accent-text shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              Email corporativo
            </button>
          </div>

          {channel === 'whatsapp' ? (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Teléfono WhatsApp (opcional)
              </label>
              <input
                type="tel"
                value={recipientPhone}
                onChange={(e) => setRecipientPhone(e.target.value)}
                placeholder="+5491155001122"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>
          ) : (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Email destinatario
              </label>
              <input
                type="email"
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Mensaje</label>
            <textarea
              rows={6}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancelar
            </button>
            {channel === 'whatsapp' ? (
              <button
                type="button"
                onClick={handleSendWhatsApp}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 cursor-pointer"
              >
                <ExternalLink className="w-4 h-4" />
                Abrir WhatsApp y registrar
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSendEmail}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl btn-accent text-sm font-semibold cursor-pointer"
              >
                <Send className="w-4 h-4" />
                Enviar y registrar
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
