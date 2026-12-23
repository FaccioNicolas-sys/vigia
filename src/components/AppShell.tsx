import React, { useEffect, useMemo, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  BellRing,
  Download,
  Eye,
  FileBarChart2,
  FileCheck2,
  LayoutDashboard,
  Link2,
  LogOut,
  Moon,
  Settings,
  Shield,
  Sun,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { usePwaInstall } from '../hooks/usePwaInstall';
import { useTheme } from '../theme/themeStore';
import { computeDashboardStats, ROLE_PERMISSIONS } from '../utils/compliance';
import type { Role } from '../types';
import { BrandMark } from './BrandMark';
import { InstallPwaModal } from './InstallPwaModal';

interface NavItem {
  to: string;
  label: string;
  mobileLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  badgeColor?: string;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    company,
    session,
    activeRole,
    switchRole,
    logout,
    items,
    pendingReviewCount,
    addToast,
  } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const pwa = usePwaInstall();
  const { theme, toggleQuick } = useTheme();
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 639px)').matches,
  );
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const onChange = () => setIsMobile(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const stats = useMemo(() => computeDashboardStats(items), [items]);

  const navItems: NavItem[] = useMemo(
    () => [
      {
        to: '/dashboard',
        label: 'Tablero Ejecutivo',
        mobileLabel: 'Inicio',
        icon: LayoutDashboard,
      },
      {
        to: '/items',
        label: 'Vencimientos',
        mobileLabel: 'Legajos',
        icon: FileCheck2,
        badge: stats.atRiskCount > 0 ? stats.atRiskCount : undefined,
        badgeColor: stats.expired > 0 ? 'bg-red-600 text-white' : 'bg-amber-500 text-white',
      },
      {
        to: '/automations',
        label: 'Automatizaciones',
        mobileLabel: 'Alertas',
        icon: BellRing,
      },
      {
        to: '/portal',
        label: 'Portal Externo',
        mobileLabel: 'Portal',
        icon: Link2,
        badge: pendingReviewCount > 0 ? pendingReviewCount : undefined,
        badgeColor: 'accent-icon-badge',
      },
      {
        to: '/report',
        label: 'Informe Ejecutivo',
        mobileLabel: 'Informe',
        icon: FileBarChart2,
      },
      {
        to: '/settings',
        label: 'Equipo y Ajustes',
        mobileLabel: 'Ajustes',
        icon: Settings,
      },
    ],
    [stats.atRiskCount, stats.expired, pendingReviewCount],
  );

  // Mobile bottom nav shows 5 primary slots so tap targets stay spacious
  const mobileNavItems = navItems.filter((n) => n.to !== '/report');

  const handleInstallClick = async () => {
    const result = await pwa.triggerInstall();
    if (result === 'accepted') {
      addToast('Vigía instalada correctamente', 'Ya podés abrirla desde tu escritorio o pantalla de inicio.', 'success');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const currentPageTitle =
    navItems.find((n) => location.pathname.startsWith(n.to))?.label || 'Vigía';

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex">
      {/* ── Desktop Fixed Sidebar ── */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 z-30 no-print">
        <div className="h-16 px-5 flex items-center border-b border-slate-100">
          <BrandMark />
        </div>

        {/* Active company card */}
        {company && (
          <div className="px-4 pt-4 pb-2">
            <div className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <div
                className="w-9 h-9 rounded-lg flex items-center justify-center text-white text-xs font-bold shrink-0 shadow-xs"
                style={{ backgroundColor: company.logoColor }}
              >
                {company.initials}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900 truncate">{company.name}</p>
                <p className="text-[11px] text-slate-500 truncate">{company.industry}</p>
              </div>
            </div>
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto scroll-subtle">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `group flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-[18px] h-[18px] shrink-0 ${
                          isActive ? 'text-white dark:text-current' : 'text-slate-400 group-hover:text-slate-700'
                        }`}
                        style={isActive ? { color: theme.effective === 'light' ? 'var(--accent)' : 'var(--accent-contrast)' } : undefined}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span
                        className={`px-1.5 py-0.5 min-w-[20px] text-center rounded-full text-[10px] font-bold leading-none ${item.badgeColor}`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Bottom actions */}
        <div className="p-3 border-t border-slate-100 space-y-2">
          {!pwa.isInstalled && (
            <button
              onClick={handleInstallClick}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold accent-soft-surface accent-soft-hover transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Instalar App
            </button>
          )}
          <div className="flex items-center justify-between gap-2 px-2 py-1.5">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-800 truncate">{session?.userName}</p>
              <p className="text-[11px] text-slate-500 truncate">{session?.userEmail}</p>
            </div>
            <button
              onClick={handleLogout}
              className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* ── Main column ── */}
      <div className="flex-1 lg:pl-64 print:pl-0 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200 safe-top no-print">
          <div className="h-16 px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-3">
            {/* Left: mobile brand + company or desktop page title */}
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="lg:hidden flex items-center gap-2 min-w-0">
                <BrandMark compact />
                {company && (
                  <div className="min-w-0 leading-tight">
                    <p className="text-xs font-bold text-slate-900 truncate sm:max-w-[220px]">
                      {company.name}
                    </p>
                    <p className="text-[10px] text-slate-500 truncate">{currentPageTitle}</p>
                  </div>
                )}
              </div>
              <div className="hidden lg:block min-w-0">
                <h1 className="text-base font-semibold text-slate-900 truncate">{currentPageTitle}</h1>
              </div>
            </div>

            {/* Right: role switcher + install (mobile) + logout */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {/* Role selector */}
              <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-1.5 sm:px-2 py-1">
                <Shield className="w-3.5 h-3.5 text-slate-500 hidden sm:block shrink-0" />
                <label htmlFor="role-switcher" className="sr-only">
                  Vista demo: rol activo
                </label>
                <select
                  id="role-switcher"
                  value={activeRole}
                  onChange={(e) => switchRole(e.target.value as Role)}
                  className="bg-transparent text-xs font-semibold text-slate-800 focus:outline-none cursor-pointer pr-1"
                  title="Cambiar vista demo para probar permisos por rol"
                >
                  <option value="admin">{isMobile ? 'Demo: Admin' : 'Vista demo: Administrador'}</option>
                  <option value="operativo">{isMobile ? 'Demo: Oper.' : 'Vista demo: Operativo'}</option>
                  <option value="auditoria">{isMobile ? 'Demo: Audit.' : 'Vista demo: Auditoría (Solo lectura)'}</option>
                </select>
              </div>

              {!pwa.isInstalled && (
                <button
                  onClick={handleInstallClick}
                  className="lg:hidden flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-semibold accent-soft-surface accent-soft-hover cursor-pointer"
                  title="Instalar App"
                  aria-label="Instalar App"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Instalar</span>
                </button>
              )}

              <button
                onClick={toggleQuick}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
                title={theme.effective === 'light' ? 'Cambiar a tema oscuro' : 'Cambiar a tema claro'}
                aria-label="Cambiar tema claro/oscuro"
              >
                {theme.effective === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              </button>

              <NavLink
                to="/report"
                className="hidden sm:inline-flex lg:hidden p-2 rounded-lg text-slate-500 hover:bg-slate-100"
                title="Informe Ejecutivo"
                aria-label="Informe Ejecutivo"
              >
                <FileBarChart2 className="w-4 h-4" />
              </NavLink>

              <button
                onClick={handleLogout}
                className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium text-slate-600 hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                title="Cerrar sesión"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden xl:inline">Salir</span>
              </button>
            </div>
          </div>

          {/* Read-only banner */}
          {activeRole === 'auditoria' && (
            <div className="px-4 sm:px-6 py-1.5 bg-slate-900 text-slate-100 text-[11px] flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <strong>{ROLE_PERMISSIONS.auditoria.label}:</strong> las acciones de creación, edición y aprobación están deshabilitadas.
              </span>
              <button
                onClick={() => switchRole('admin')}
                className="text-blue-300 hover:text-blue-200 font-semibold underline underline-offset-2 shrink-0 cursor-pointer"
              >
                Volver a Admin
              </button>
            </div>
          )}
        </header>

        {/* Page Content */}
        <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-6 py-5 sm:py-6 safe-main-bottom print-clean">
          {children}
        </main>
      </div>

      {/* ── Mobile Bottom Navigation Bar ── */}
      <nav
        aria-label="Navegación principal"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-slate-200 safe-bottom no-print"
      >
        <div className="grid grid-cols-5 h-[58px]">
          {mobileNavItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                    isActive ? 'accent-text' : 'text-slate-500'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <div className="relative">
                      <Icon className={`w-5 h-5 ${isActive ? 'accent-text' : 'text-slate-400'}`} />
                      {item.badge !== undefined && (
                        <span
                          className={`absolute -top-1.5 -right-2.5 px-1 min-w-[16px] h-4 flex items-center justify-center rounded-full text-[9px] font-bold leading-none ${item.badgeColor}`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </div>
                    <span className="leading-none mt-0.5">{item.mobileLabel}</span>
                    {isActive && (
                      <span
                        className="absolute top-0 inset-x-4 h-0.5 rounded-full"
                        style={{ backgroundColor: 'var(--accent)' }}
                      />
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>

      <InstallPwaModal
        open={pwa.showHelpModal}
        isIos={pwa.isIos}
        isInstalled={pwa.isInstalled}
        onClose={() => pwa.setShowHelpModal(false)}
      />
    </div>
  );
}
