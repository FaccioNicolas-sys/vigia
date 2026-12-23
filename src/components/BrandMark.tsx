import React from 'react';
import { ShieldCheck } from 'lucide-react';

interface BrandMarkProps {
  compact?: boolean;
  dark?: boolean;
}

export function BrandMark({ compact = false, dark = false }: BrandMarkProps) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="relative w-9 h-9 rounded-xl bg-slate-900 flex items-center justify-center shadow-sm ring-1 ring-slate-800/40 shrink-0">
        <ShieldCheck className="w-5 h-5 text-blue-400" strokeWidth={2.2} />
        <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className={`text-base font-bold tracking-tight ${dark ? 'text-white' : 'text-slate-900'}`}>
            Vigía
          </div>
          <div className={`text-[10px] font-medium tracking-wide uppercase ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
            Control & Cumplimiento
          </div>
        </div>
      )}
    </div>
  );
}
