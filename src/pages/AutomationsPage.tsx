import { useMemo, useState } from 'react';
import {
  BellRing,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  Mail,
  MessageCircle,
  Play,
  Webhook,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { buildWebhookTestPayload } from '../services/dataService';
import type { AutomationLog, AutomationRule, NotificationChannel } from '../types';
import {
  buildWhatsAppUrl,
  CATEGORIES,
  CATEGORY_MAP,
  formatDateTimeAR,
} from '../utils/compliance';

const PRESET_DAYS = [60, 45, 30, 15, 7, 1];

export function AutomationsPage() {
  const {
    company,
    activeRole,
    rules,
    logs,
    permissions,
    saveRule,
    updateCompany,
    simulateDailyRun,
    addLog,
    addToast,
  } = useApp();

  const isReadOnly = activeRole === 'auditoria';
  const canEditRules = permissions.canManageAutomations && !isReadOnly;

  const [webhookInput, setWebhookInput] = useState(company?.webhookUrl || '');
  const [webhookPreview, setWebhookPreview] = useState<string | null>(null);
  const [webhookOpen, setWebhookOpen] = useState(false);
  const [channelFilter, setChannelFilter] = useState<'all' | NotificationChannel>('all');
  const [selectedLog, setSelectedLog] = useState<AutomationLog | null>(null);
  const [copiedPayload, setCopiedPayload] = useState(false);

  const filteredLogs = useMemo(() => {
    if (channelFilter === 'all') return logs;
    return logs.filter((l) => l.channel === channelFilter);
  }, [logs, channelFilter]);

  if (!company) return null;

  const getRule = (catId: AutomationRule['category']): AutomationRule => {
    const existing = rules.find((r) => r.category === catId);
    if (existing) return existing;
    return {
      id: `rule-${company.id}-${catId}`,
      company_id: company.id,
      category: catId,
      enabled: true,
      daysBefore: [45, 30, 15, 7, 1],
      postDueEscalationDays: 2,
      channels: ['email', 'whatsapp'],
      ccManagement: true,
      managementEmail: company.adminEmail,
      updatedAt: new Date().toISOString(),
    };
  };

  const handleToggleDay = (rule: AutomationRule, day: number) => {
    if (!canEditRules) return;
    const exists = rule.daysBefore.includes(day);
    const nextDays = exists
      ? rule.daysBefore.filter((d) => d !== day)
      : [...rule.daysBefore, day].sort((a, b) => b - a);
    saveRule({ ...rule, daysBefore: nextDays });
    addToast('Regla actualizada', `${CATEGORY_MAP[rule.category].shortLabel}: ${nextDays.join(', ')} días.`, 'info');
  };

  const handleToggleChannel = (rule: AutomationRule, channel: NotificationChannel) => {
    if (!canEditRules) return;
    const exists = rule.channels.includes(channel);
    const nextChannels = exists
      ? rule.channels.filter((c) => c !== channel)
      : [...rule.channels, channel];
    if (nextChannels.length === 0) {
      addToast('Dejá al menos un canal activo', undefined, 'warning');
      return;
    }
    saveRule({ ...rule, channels: nextChannels });
  };

  const handleSaveWebhook = () => {
    if (!canEditRules) return;
    const res = updateCompany({ webhookUrl: webhookInput.trim() });
    if (res.ok) {
      addToast('URL de Webhook guardada', webhookInput.trim() || 'Desactivado', 'success');
    }
  };

  const handleTestWebhook = () => {
    if (isReadOnly) return;
    const payloadObj = buildWebhookTestPayload(company.id);
    const json = JSON.stringify(payloadObj, null, 2);
    setWebhookPreview(json);
    addLog({
      itemTitle: 'Prueba manual de Webhook',
      channel: 'webhook',
      triggerLabel: 'Disparo de prueba (payload JSON)',
      recipient: webhookInput.trim() || 'Endpoint no configurado (modo vista previa)',
      subject: 'vigia.daily_digest.test',
      messagePreview:
        'Payload JSON generado para validar integración con n8n, Make o API externa.',
      webhookPayload: json,
      status: 'simulada',
    });
    addToast(
      'Payload Webhook generado',
      'Revisá el JSON exacto debajo sin afectar servicios externos.',
      'success',
    );
  };

  const handleSimulateDailyRun = () => {
    if (isReadOnly) return;
    const res = simulateDailyRun();
    if (!res.ok || !res.data) {
      addToast('No se pudo simular la ejecución', res.error, 'error');
      return;
    }
    if (res.data.generated === 0) {
      addToast(
        res.data.skipped > 0 ? 'Sin alertas nuevas' : 'Ejecución completada',
        res.data.skipped > 0
          ? 'Sin alertas nuevas: los vencimientos de hoy ya fueron notificados.'
          : 'No se detectaron vencimientos que disparen alertas según las reglas activas.',
        'info',
      );
    } else {
      addToast(
        'Ejecución diaria simulada',
        `Se generaron ${res.data.generated} nuevas alertas en el registro.`,
        'success',
      );
    }
  };

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedPayload(true);
      setTimeout(() => setCopiedPayload(false), 1800);
      addToast('JSON copiado al portapapeles', undefined, 'success');
    } catch {
      addToast('No se pudo copiar automáticamente', undefined, 'warning');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Motor de Automatizaciones y Alertas</h2>
          <p className="text-xs text-slate-500">
            Reglas de anticipación por área, escalamiento post-vencimiento, Webhook e historial de envíos.
          </p>
        </div>
        <button
          onClick={handleSimulateDailyRun}
          disabled={isReadOnly}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl btn-accent text-xs font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shadow-xs"
        >
          <Play className="w-3.5 h-3.5" />
          Simular ejecución diaria
        </button>
      </div>

      {/* Rules Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {CATEGORIES.map((cat) => {
          const rule = getRule(cat.id);
          return (
            <div
              key={cat.id}
              className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-3.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${cat.dotColor}`} />
                    <h3 className="text-sm font-bold text-slate-900">{cat.label}</h3>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">{cat.description}</p>
                </div>
                <button
                  type="button"
                  disabled={!canEditRules}
                  role="switch"
                  aria-checked={rule.enabled}
                  onClick={() => canEditRules && saveRule({ ...rule, enabled: !rule.enabled })}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors shrink-0 ${
                    rule.enabled ? 'bg-emerald-600' : 'bg-slate-300'
                  } ${canEditRules ? 'cursor-pointer' : 'opacity-50 cursor-not-allowed'}`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      rule.enabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {/* Days before */}
              <div>
                <p className="text-[11px] font-semibold text-slate-600 mb-1.5">
                  Días de anticipación
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_DAYS.map((d) => {
                    const active = rule.daysBefore.includes(d);
                    return (
                      <button
                        key={d}
                        type="button"
                        disabled={!canEditRules}
                        onClick={() => handleToggleDay(rule, d)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                          active
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
                        } ${canEditRules ? 'cursor-pointer' : 'opacity-60 cursor-not-allowed'}`}
                      >
                        -{d}d
                      </button>
                    );
                  })}
                  <span className="inline-flex items-center px-2 py-1 rounded-lg text-[11px] font-semibold bg-red-50 text-red-700 border border-red-200">
                    +{rule.postDueEscalationDays}d vencido
                  </span>
                </div>
              </div>

              {/* Channels */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'email', label: 'Email', icon: Mail },
                      { id: 'whatsapp', label: 'WhatsApp', icon: MessageCircle },
                      { id: 'webhook', label: 'Webhook', icon: Webhook },
                    ] as const
                  ).map((ch) => {
                    const Icon = ch.icon;
                    const active = rule.channels.includes(ch.id);
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        disabled={!canEditRules}
                        onClick={() => handleToggleChannel(rule, ch.id)}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                          active
                            ? 'accent-soft-surface'
                            : 'bg-white text-slate-400 border-slate-200'
                        } ${canEditRules ? 'cursor-pointer' : 'opacity-60 cursor-not-allowed'}`}
                      >
                        <Icon className="w-3 h-3" />
                        {ch.label}
                      </button>
                    );
                  })}
                </div>
                <label
                  className={`inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 ${
                    canEditRules ? 'cursor-pointer' : 'opacity-60 cursor-not-allowed'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={rule.ccManagement}
                    disabled={!canEditRules}
                    onChange={(e) => canEditRules && saveRule({ ...rule, ccManagement: e.target.checked })}
                    className="rounded border-slate-300 text-blue-600"
                  />
                  CC Gerencia si ≤7d
                </label>
              </div>
            </div>
          );
        })}
      </section>

      {/* Webhook config (collapsible accordion, closed by default) */}
      <section className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        <button
          type="button"
          onClick={() => setWebhookOpen((v) => !v)}
          aria-expanded={webhookOpen}
          className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
              <Webhook className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900">
                Integración avanzada (Webhook / n8n / Make)
              </h3>
              <p className="text-xs text-slate-500 truncate">
                Conectá Vigía con Slack, Email transaccional, Google Sheets o tu ERP enviando un POST JSON diario.
              </p>
            </div>
          </div>
          <ChevronDown
            className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-200 ${
              webhookOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {webhookOpen && (
          <div className="px-5 pb-5 pt-4 border-t border-slate-100 space-y-4">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="url"
                value={webhookInput}
                onChange={(e) => setWebhookInput(e.target.value)}
                disabled={!canEditRules}
                placeholder="https://n8n.tuempresa.com/webhook/vigia-alertas"
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm font-mono text-xs disabled:bg-slate-50 disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />
              <div className="flex items-center gap-2">
                {canEditRules && (
                  <button
                    onClick={handleSaveWebhook}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                  >
                    Guardar URL
                  </button>
                )}
                <button
                  onClick={handleTestWebhook}
                  disabled={isReadOnly}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                >
                  Probar disparo
                </button>
              </div>
            </div>

            {webhookPreview && (
              <div className="rounded-xl bg-slate-950 text-slate-100 p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-blue-300">
                    POST JSON Payload — {webhookInput.trim() || 'Vista previa local (sin endpoint activo)'}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => copyText(webhookPreview)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/10 hover:bg-white/20 text-[11px] font-medium cursor-pointer"
                    >
                      {copiedPayload ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      {copiedPayload ? 'Copiado' : 'Copiar JSON'}
                    </button>
                    <button
                      onClick={() => setWebhookPreview(null)}
                      className="p-1 text-slate-400 hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <pre className="text-[11px] leading-relaxed overflow-x-auto scroll-subtle max-h-64 font-mono text-emerald-200">
                  {webhookPreview}
                </pre>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Logs */}
      <section className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BellRing className="w-4 h-4 text-slate-600" />
            <h3 className="text-sm font-bold text-slate-900">
              Bandeja / Registro de automatizaciones ({filteredLogs.length})
            </h3>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {(['all', 'email', 'whatsapp', 'webhook'] as const).map((ch) => (
              <button
                key={ch}
                onClick={() => setChannelFilter(ch)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                  channelFilter === ch
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {ch === 'all' ? 'Todos' : ch === 'email' ? 'Email' : ch === 'whatsapp' ? 'WhatsApp' : 'Webhook'}
              </button>
            ))}
          </div>
        </div>

        {filteredLogs.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No hay registros para este filtro. Tocá <strong>"Simular ejecución diaria"</strong> para evaluar los vencimientos actuales.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredLogs.map((log) => {
              const Icon =
                log.channel === 'whatsapp'
                  ? MessageCircle
                  : log.channel === 'webhook'
                    ? Webhook
                    : Mail;
              const iconColor =
                log.channel === 'whatsapp'
                  ? 'bg-emerald-50 text-emerald-700'
                  : log.channel === 'webhook'
                    ? 'bg-slate-100 text-slate-700'
                    : 'bg-blue-50 text-blue-700';

              return (
                <div
                  key={log.id}
                  onClick={() => setSelectedLog(log)}
                  className="px-5 py-3.5 hover:bg-slate-50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${iconColor}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-xs font-bold text-slate-900 truncate">{log.subject}</p>
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold border ${
                            log.status === 'enviada'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : log.status === 'simulada'
                                ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}
                        >
                          {log.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">
                        {log.triggerLabel} · Para: {log.recipient}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pl-11 sm:pl-0">
                    <span className="text-[11px] text-slate-400">
                      {formatDateTimeAR(log.createdAt)}
                    </span>
                    <span className="text-[11px] font-semibold accent-text">Ver mensaje</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Log preview modal */}
      {selectedLog && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-0 sm:p-4"
          onClick={() => setSelectedLog(null)}
        >
          <div
            className="w-full max-w-lg rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 shadow-2xl p-5 space-y-4 animate-modal-in safe-bottom"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider accent-text">
                  Vista previa · {selectedLog.channel}
                </p>
                <h3 className="text-sm font-bold text-slate-900 mt-0.5">{selectedLog.subject}</h3>
              </div>
              <button
                onClick={() => setSelectedLog(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-xs text-slate-600 space-y-1 bg-slate-50 border border-slate-200/80 rounded-xl p-3">
              <p><strong>Disparador:</strong> {selectedLog.triggerLabel}</p>
              <p><strong>Destinatario:</strong> {selectedLog.recipient}</p>
              <p><strong>Fecha:</strong> {formatDateTimeAR(selectedLog.createdAt)}</p>
            </div>
            <div className="rounded-xl border border-slate-200 p-3.5 text-xs text-slate-800 whitespace-pre-wrap leading-relaxed max-h-60 overflow-y-auto scroll-subtle">
              {selectedLog.messagePreview}
            </div>
            {selectedLog.webhookPayload && (
              <pre className="rounded-xl bg-slate-950 text-emerald-200 p-3 text-[11px] font-mono overflow-x-auto max-h-48">
                {selectedLog.webhookPayload}
              </pre>
            )}
            <div className="flex justify-end gap-2">
              {selectedLog.channel === 'whatsapp' && (
                <a
                  href={buildWhatsAppUrl(selectedLog.whatsappPhone, selectedLog.messagePreview)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Abrir en WhatsApp
                </a>
              )}
              <button
                onClick={() => setSelectedLog(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
