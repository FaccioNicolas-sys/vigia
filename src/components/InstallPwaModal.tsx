import { Download, Monitor, Share, Smartphone, X, PlusSquare } from 'lucide-react';

interface InstallPwaModalProps {
  open: boolean;
  isIos: boolean;
  isInstalled: boolean;
  onClose: () => void;
}

export function InstallPwaModal({ open, isIos, isInstalled, onClose }: InstallPwaModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-0 sm:p-4 no-print"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 animate-modal-in safe-bottom"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-slate-900 flex items-center justify-center text-white shrink-0">
              <Download className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">Instalar Vigía</h3>
              <p className="text-xs text-slate-500">Acceso directo desde tu escritorio o celular</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isInstalled ? (
          <div className="mt-5 rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-800">
            Vigía ya está instalada y ejecutándose en modo aplicación.
          </div>
        ) : isIos ? (
          <div className="mt-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Smartphone className="w-3.5 h-3.5" /> Instrucciones para Safari (iPhone / iPad)
            </div>
            <ol className="space-y-2.5 text-sm text-slate-700">
              <li className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="w-6 h-6 rounded-full accent-icon-badge text-xs font-semibold flex items-center justify-center shrink-0">
                  1
                </span>
                <span>
                  Tocá el ícono <Share className="inline w-4 h-4 accent-text mx-0.5" />{' '}
                  <strong>Compartir</strong> en la barra inferior de Safari.
                </span>
              </li>
              <li className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="w-6 h-6 rounded-full accent-icon-badge text-xs font-semibold flex items-center justify-center shrink-0">
                  2
                </span>
                <span>
                  Deslizá y elegí <PlusSquare className="inline w-4 h-4 text-slate-700 mx-0.5" />{' '}
                  <strong>Agregar a inicio</strong>.
                </span>
              </li>
              <li className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="w-6 h-6 rounded-full accent-icon-badge text-xs font-semibold flex items-center justify-center shrink-0">
                  3
                </span>
                <span>
                  Confirmá tocando <strong>Agregar</strong>. Vigía se abrirá como una app sin barras del navegador.
                </span>
              </li>
            </ol>
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Monitor className="w-3.5 h-3.5" /> Chrome, Edge o Brave (PC / Android)
            </div>
            <div className="space-y-2.5 text-sm text-slate-700">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <p className="font-medium text-slate-900">En Windows / Mac (Chrome o Edge)</p>
                <p className="text-xs text-slate-600 mt-1">
                  Hacé clic en el ícono de instalación (<strong>Instalar Vigía</strong>) ubicado a la derecha de la barra de direcciones, o abrí el menú ⋮ → <em>Guardar y compartir → Instalar página como app</em>.
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <p className="font-medium text-slate-900">En Android</p>
                <p className="text-xs text-slate-600 mt-1">
                  Abrí el menú del navegador (⋮) y seleccioná <em>Agregar a la pantalla principal / Instalar aplicación</em>.
                </p>
              </div>
              <p className="text-[11px] text-slate-500">
                Nota: los navegadores muestran el diálogo automático únicamente sobre HTTPS o <code className="bg-slate-100 px-1 rounded">localhost</code>.
              </p>
            </div>
          </div>
        )}

        <div className="mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
}
