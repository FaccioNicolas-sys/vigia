import { useMemo } from 'react';
import { Download, Printer, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  CATEGORY_MAP,
  computeDashboardStats,
  exportItemsToCsv,
  formatCurrency,
  formatDateAR,
  formatRelativeDays,
  getDaysRemaining,
  getItemStatus,
  STATUS_META,
  plural,
  todayISO,
} from '../utils/compliance';

export function ReportPage() {
  const { company, items, addToast } = useApp();
  const stats = useMemo(() => computeDashboardStats(items), [items]);
  const sortedItems = useMemo(
    () => [...items].sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [items],
  );

  if (!company) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleCsv = () => {
    exportItemsToCsv(sortedItems, company);
    addToast('CSV descargado', `${sortedItems.length} registros en UTF-8.`, 'success');
  };

  return (
    <div className="space-y-5">
      {/* Toolbar hidden on print */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Informe Ejecutivo imprimible</h2>
          <p className="text-xs text-slate-500">
            Optimizado para imprimir o guardar como PDF limpio desde el navegador (A4).
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleCsv}
            className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span className="sm:hidden">CSV</span>
            <span className="hidden sm:inline">Exportar CSV (UTF-8)</span>
          </button>
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-4 h-4 shrink-0" />
            <span className="sm:hidden">Guardar PDF</span>
            <span className="hidden sm:inline">Imprimir / Guardar PDF</span>
          </button>
        </div>
      </div>

      {/* Printable sheet */}
      <article className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6 report-sheet">
        {/* Letterhead */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-slate-900 pb-5">
          <div className="flex items-center gap-3.5">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center text-white text-base font-bold shrink-0"
              style={{ backgroundColor: company.logoColor }}
            >
              {company.initials}
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">{company.name}</h1>
              <p className="text-xs text-slate-600">
                {company.industry}
                {company.cuit ? ` · CUIT ${company.cuit}` : ''}
              </p>
            </div>
          </div>
          <div className="sm:text-right text-xs text-slate-600">
            <p className="inline-flex items-center gap-1 font-bold text-slate-900">
              <ShieldCheck className="w-4 h-4 text-blue-600" />
              Vigía · Informe de Cumplimiento
            </p>
            <p className="mt-0.5">Emitido el {formatDateAR(todayISO())}</p>
            <p>Moneda de referencia: {company.currency}</p>
          </div>
        </header>

        {/* Summary KPIs */}
        <section className="grid grid-cols-2 sm:grid-cols-5 gap-3 print-break-avoid">
          <div className="rounded-xl border border-slate-200 p-3">
            <p className="text-[10px] font-semibold uppercase text-slate-500">Cumplimiento</p>
            <p className="text-xl font-bold text-slate-900 mt-1">{stats.compliancePct}%</p>
          </div>
          <div className="rounded-xl border border-red-200 bg-red-50/40 p-3">
            <p className="text-[10px] font-semibold uppercase text-red-700">Vencidos</p>
            <p className="text-xl font-bold text-red-700 mt-1">{stats.expired}</p>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-3">
            <p className="text-[10px] font-semibold uppercase text-amber-800">Críticos ≤7d</p>
            <p className="text-xl font-bold text-amber-700 mt-1">{stats.critical}</p>
          </div>
          <div className="rounded-xl border border-sky-200 bg-sky-50/40 p-3">
            <p className="text-[10px] font-semibold uppercase text-sky-700">Próximos ≤30d</p>
            <p className="text-xl font-bold text-sky-700 mt-1">{stats.upcoming}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 col-span-2 sm:col-span-1">
            <p className="text-[10px] font-semibold uppercase text-slate-500">Exposición</p>
            <p className="text-sm font-bold text-slate-900 mt-1.5">
              {formatCurrency(stats.economicExposure, company.currency)}
            </p>
          </div>
        </section>

        {/* Compliance by area table */}
        <section className="space-y-2.5 print-break-avoid">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Estado de cumplimiento por área
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {stats.byCategory.map((b) => (
              <div key={b.category} className="rounded-xl border border-slate-200 p-3 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-900">{CATEGORY_MAP[b.category].label}</span>
                  <span className="font-bold text-slate-800">
                    {b.total === 0 ? '—' : `${b.compliancePct}%`}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      b.compliancePct >= 85
                        ? 'bg-emerald-500'
                        : b.compliancePct >= 65
                          ? 'bg-amber-500'
                          : 'bg-red-500'
                    }`}
                    style={{ width: `${b.total === 0 ? 0 : b.compliancePct}%` }}
                  />
                </div>
                <p className="text-[10px] text-slate-500">
                  {b.total} total · {b.expired} {plural(b.expired, 'vencido', 'vencidos')} · {b.critical} {plural(b.critical, 'crítico', 'críticos')} · {b.upcoming} {plural(b.upcoming, 'próximo', 'próximos')} · {b.ok} al día
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Full detail table */}
        <section className="space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Detalle consolidado de vencimientos y contratos ({sortedItems.length})
          </h3>
          <div className="overflow-x-auto report-table-wrap">
            <table className="w-full text-left border-collapse text-xs report-table">
              <colgroup>
                <col className="rc-doc" />
                <col className="rc-area" />
                <col className="rc-status" />
                <col className="rc-due" />
                <col className="rc-owner" />
                <col className="rc-risk" />
              </colgroup>
              <thead>
                <tr className="border-b-2 border-slate-200 text-[10px] uppercase tracking-wider text-slate-500">
                  <th className="py-2 pr-3">Documento / Entidad</th>
                  <th className="py-2 px-2">Área</th>
                  <th className="py-2 px-2">Estado</th>
                  <th className="py-2 px-2">Vencimiento</th>
                  <th className="py-2 px-2">Responsable</th>
                  <th className="py-2 pl-2 text-right col-risk">Riesgo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sortedItems.map((item) => {
                  const status = getItemStatus(item.dueDate);
                  const sMeta = STATUS_META[status];
                  const days = getDaysRemaining(item.dueDate);
                  return (
                    <tr key={item.id} className="print-break-avoid">
                      <td className="py-2 pr-3">
                        <p className="font-semibold text-slate-900">{item.title}</p>
                        <p className="text-[11px] text-slate-500">
                          {item.entityName}
                          {item.autoRenewal ? ` · Renov. auto (${item.autoRenewalNoticeDays}d)` : ''}
                        </p>
                      </td>
                      <td className="py-2 px-2 whitespace-nowrap text-slate-600">
                        {CATEGORY_MAP[item.category].shortLabel}
                      </td>
                      <td className="py-2 px-2 whitespace-nowrap">
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${sMeta.badgeClasses}`}>
                          {sMeta.shortLabel}
                        </span>
                      </td>
                      <td className="py-2 px-2 whitespace-nowrap">
                        <span className="font-medium text-slate-900">{formatDateAR(item.dueDate)}</span>
                        <span className="block text-[10px] text-slate-500">{formatRelativeDays(days)}</span>
                      </td>
                      <td className="py-2 px-2 text-slate-700">{item.ownerName}</td>
                      <td className="py-2 pl-2 text-right font-medium text-slate-800 whitespace-nowrap col-risk">
                        {formatCurrency(item.estimatedCost, company.currency)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <footer className="pt-4 border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-400">
          <span>Documento generado por Vigía — Control de Vencimientos y Cumplimiento</span>
          <span>Responsable: {company.responsibleName}</span>
        </footer>
      </article>
    </div>
  );
}
