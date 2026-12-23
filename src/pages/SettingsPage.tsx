import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Check,
  Monitor,
  Moon,
  Palette,
  Sun,
  Download,
  FileBarChart2,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { CurrencyCode, Role, TeamMember } from '../types';
import { ROLE_PERMISSIONS } from '../utils/compliance';
import { usePwaInstall } from '../hooks/usePwaInstall';
import {
  ACCENT_PRESETS,
  getContrastColor,
  useTheme,
  type ThemeMode,
} from '../theme/themeStore';
import { InstallPwaModal } from '../components/InstallPwaModal';

const COLOR_OPTIONS = ['#2563EB', '#0F766E', '#4F46E5', '#0F172A', '#0369A1', '#BE123C'];

export function SettingsPage() {
  const {
    company,
    team,
    permissions,
    updateCompany,
    saveTeamMember,
    deleteTeamMember,
    resetDemo,
    addToast,
  } = useApp();

  const [tab, setTab] = useState<'team' | 'company' | 'appearance'>('team');
  const pwa = usePwaInstall();

  // Company form state
  const [name, setName] = useState(company?.name || '');
  const [industry, setIndustry] = useState(company?.industry || '');
  const [cuit, setCuit] = useState(company?.cuit || '');
  const [currency, setCurrency] = useState<CurrencyCode>(company?.currency || 'ARS');
  const [initials, setInitials] = useState(company?.initials || '');
  const [logoColor, setLogoColor] = useState(company?.logoColor || '#2563EB');
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    company?.notificationsEnabled ?? true,
  );

  // Team member modal state
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null);
  const [mName, setMName] = useState('');
  const [mEmail, setMEmail] = useState('');
  const [mPhone, setMPhone] = useState('');
  const [mDept, setMDept] = useState('');
  const [mRole, setMRole] = useState<Role>('operativo');

  useEffect(() => {
    if (!company) return;
    setName(company.name);
    setIndustry(company.industry);
    setCuit(company.cuit || '');
    setCurrency(company.currency);
    setInitials(company.initials);
    setLogoColor(company.logoColor);
    setNotificationsEnabled(company.notificationsEnabled);
  }, [company]);

  if (!company) return null;

  const openMemberModal = (member?: TeamMember) => {
    setEditingMember(member || null);
    setMName(member?.name || '');
    setMEmail(member?.email || '');
    setMPhone(member?.phone || '');
    setMDept(member?.department || '');
    setMRole(member?.role || 'operativo');
    setMemberModalOpen(true);
  };

  const handleSaveMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mName.trim() || !mEmail.trim()) return;
    const res = saveTeamMember({
      id: editingMember?.id,
      name: mName.trim(),
      email: mEmail.trim().toLowerCase(),
      phone: mPhone.trim() || undefined,
      department: mDept.trim() || 'Operaciones',
      role: mRole,
      active: true,
    });
    if (res.ok) {
      addToast(
        editingMember ? 'Miembro actualizado' : 'Miembro agregado al equipo',
        `${mName} · ${ROLE_PERMISSIONS[mRole].label}`,
        'success',
      );
      setMemberModalOpen(false);
    }
  };

  const handleDeleteMember = (member: TeamMember) => {
    if (!window.confirm(`¿Quitar a ${member.name} del equipo?`)) return;
    const res = deleteTeamMember(member.id);
    if (res.ok) addToast('Miembro eliminado', member.name, 'info');
  };

  const handleSaveCompany = (e: React.FormEvent) => {
    e.preventDefault();
    const res = updateCompany({
      name: name.trim() || company.name,
      industry: industry.trim() || company.industry,
      cuit: cuit.trim() || undefined,
      currency,
      initials: (initials.trim() || name.slice(0, 2)).toUpperCase().slice(0, 3),
      logoColor,
      notificationsEnabled,
    });
    if (res.ok) {
      addToast('Ajustes de empresa guardados', 'Los cambios ya se reflejan en el tablero e informes.', 'success');
    }
  };

  const handleResetDemo = () => {
    if (!window.confirm('¿Restaurar los datos demo originales de esta empresa?')) return;
    const res = resetDemo();
    if (res.ok) {
      addToast('Datos demo restaurados', company.name, 'success');
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Equipo, Roles y Ajustes</h2>
        <p className="text-xs text-slate-500">
          Administrá los usuarios internos y la identidad corporativa de {company.name}.
        </p>
      </div>

      {/* Accesos rápidos (útiles en móvil) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Link
          to="/report"
          className="flex items-center gap-3 bg-white border border-slate-200 rounded-2xl p-3.5 hover:bg-slate-50 transition-colors"
        >
          <span className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
            <FileBarChart2 className="w-4 h-4" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-slate-900">Informe Ejecutivo</span>
            <span className="block text-[11px] text-slate-500">Ver, imprimir o guardar como PDF</span>
          </span>
        </Link>
        {!pwa.isInstalled && (
          <button
            type="button"
            onClick={() => pwa.triggerInstall()}
            className="flex items-center gap-3 text-left border rounded-2xl p-3.5 accent-soft-surface accent-soft-hover transition-colors cursor-pointer"
          >
            <span className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 accent-icon-badge">
              <Download className="w-4 h-4" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-slate-900">Instalar App</span>
              <span className="block text-[11px] accent-text">Acceso directo en tu celular o PC</span>
            </span>
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 sm:gap-2 border-b border-slate-200 overflow-x-auto">
        <button
          onClick={() => setTab('team')}
          className={`inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
            tab === 'team'
              ? 'accent-tab-active'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Users className="w-4 h-4 shrink-0" />
          Equipo ({team.length})
        </button>
        <button
          onClick={() => setTab('company')}
          className={`inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
            tab === 'company'
              ? 'accent-tab-active'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Building2 className="w-4 h-4 shrink-0" />
          <span className="sm:hidden">Empresa</span>
          <span className="hidden sm:inline">Ajustes de empresa</span>
        </button>
        <button
          onClick={() => setTab('appearance')}
          className={`inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
            tab === 'appearance'
              ? 'accent-tab-active'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Palette className="w-4 h-4 shrink-0" />
          <span className="sm:hidden">Tema</span>
          <span className="hidden sm:inline">Apariencia y Tema</span>
        </button>
      </div>

      {tab === 'team' ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-slate-500">
              Los roles definen los permisos en la interfaz y en las futuras políticas RLS de Supabase.
            </p>
            {permissions.canManageCompany && (
              <button
                onClick={() => openMemberModal()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                Agregar miembro
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {team.map((member) => {
              const rMeta = ROLE_PERMISSIONS[member.role];
              return (
                <div
                  key={member.id}
                  className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex items-start justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-slate-900">{member.name}</p>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${rMeta.badgeClasses}`}>
                        {rMeta.shortLabel}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{member.department}</p>
                    <p className="text-[11px] text-slate-500 truncate">{member.email}</p>
                    {member.phone && <p className="text-[11px] text-slate-500">{member.phone}</p>}
                  </div>
                  {permissions.canManageCompany && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => openMemberModal(member)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                        title="Editar"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      {member.email !== company.adminEmail && (
                        <button
                          onClick={() => handleDeleteMember(member)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                          title="Eliminar"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : tab === 'appearance' ? (
        <AppearanceSection />
      ) : (
        <form
          onSubmit={handleSaveCompany}
          className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5 max-w-2xl"
        >
          <div className="flex items-center gap-4">
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center text-white text-lg font-bold shadow-xs shrink-0"
              style={{ backgroundColor: logoColor }}
            >
              {(initials || name.slice(0, 2)).toUpperCase()}
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">Identidad del workspace</p>
              <p className="text-xs text-slate-500">
                Se utiliza en el encabezado, el portal externo y el Informe Ejecutivo PDF.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Razón social / Nombre de la empresa
              </label>
              <input
                type="text"
                value={name}
                disabled={!permissions.canManageCompany}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Rubro</label>
              <input
                type="text"
                value={industry}
                disabled={!permissions.canManageCompany}
                onChange={(e) => setIndustry(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">CUIT</label>
              <input
                type="text"
                value={cuit}
                disabled={!permissions.canManageCompany}
                onChange={(e) => setCuit(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Moneda principal</label>
              <select
                value={currency}
                disabled={!permissions.canManageCompany}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm disabled:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              >
                <option value="ARS">ARS — Peso argentino</option>
                <option value="USD">USD — Dólar estadounidense</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Iniciales de logo (2–3 letras)
              </label>
              <input
                type="text"
                maxLength={3}
                value={initials}
                disabled={!permissions.canManageCompany}
                onChange={(e) => setInitials(e.target.value.toUpperCase())}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm uppercase disabled:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-700 mb-2">Color distintivo del logo</p>
            <div className="flex flex-wrap gap-2">
              {COLOR_OPTIONS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  disabled={!permissions.canManageCompany}
                  onClick={() => setLogoColor(hex)}
                  className={`w-8 h-8 rounded-lg transition-transform ${
                    logoColor === hex ? 'ring-2 ring-offset-2 ring-slate-900 scale-105' : ''
                  } ${permissions.canManageCompany ? 'cursor-pointer' : 'opacity-60 cursor-not-allowed'}`}
                  style={{ backgroundColor: hex }}
                  aria-label={`Color ${hex}`}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 border border-slate-200/80 p-3.5">
            <div>
              <p className="text-xs font-semibold text-slate-900">Notificaciones y alertas activas</p>
              <p className="text-[11px] text-slate-500">
                Habilita los envíos automáticos configurados en el Motor de Automatizaciones.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              disabled={!permissions.canManageCompany}
              aria-checked={notificationsEnabled}
              onClick={() => setNotificationsEnabled((v) => !v)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors shrink-0 ${
                notificationsEnabled ? 'bg-emerald-600' : 'bg-slate-300'
              } ${permissions.canManageCompany ? 'cursor-pointer' : 'opacity-50 cursor-not-allowed'}`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  notificationsEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {permissions.canManageCompany && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
              {company.isDemo ? (
                <button
                  type="button"
                  onClick={handleResetDemo}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Restaurar datos demo
                </button>
              ) : (
                <span />
              )}
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                Guardar cambios
              </button>
            </div>
          )}
        </form>
      )}

      <InstallPwaModal
        open={pwa.showHelpModal}
        isIos={pwa.isIos}
        isInstalled={pwa.isInstalled}
        onClose={() => pwa.setShowHelpModal(false)}
      />

      {/* Team member modal */}
      {memberModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-0 sm:p-4"
          onClick={() => setMemberModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 shadow-2xl p-5 animate-modal-in safe-bottom"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-slate-900">
                {editingMember ? 'Editar miembro' : 'Agregar miembro al equipo'}
              </h3>
              <button
                onClick={() => setMemberModalOpen(false)}
                className="p-1 text-slate-400 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveMember} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Nombre completo *</label>
                <input
                  type="text"
                  value={mName}
                  onChange={(e) => setMName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Email corporativo *</label>
                <input
                  type="email"
                  value={mEmail}
                  onChange={(e) => setMEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Área / Depto.</label>
                  <input
                    type="text"
                    value={mDept}
                    onChange={(e) => setMDept(e.target.value)}
                    placeholder="Ej. Flota, RRHH"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Rol</label>
                  <select
                    value={mRole}
                    onChange={(e) => setMRole(e.target.value as Role)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  >
                    <option value="admin">Administrador</option>
                    <option value="operativo">Operativo</option>
                    <option value="auditoria">Auditoría</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">WhatsApp (opcional)</label>
                <input
                  type="tel"
                  value={mPhone}
                  onChange={(e) => setMPhone(e.target.value)}
                  placeholder="+5491155001122"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setMemberModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                >
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const MODE_CARDS: Array<{
  id: ThemeMode;
  label: string;
  hint: string;
  icon: typeof Sun;
  app: string;
  card: string;
  line: string;
}> = [
  { id: 'light', label: 'Claro', hint: 'Fondo #F8FAFC', icon: Sun, app: '#F8FAFC', card: '#FFFFFF', line: '#E2E8F0' },
  { id: 'dark', label: 'Oscuro', hint: 'Pizarra sobrio', icon: Moon, app: '#0F172A', card: '#1E293B', line: '#334155' },
  { id: 'black', label: 'Negro puro', hint: 'OLED', icon: Moon, app: '#000000', card: '#111111', line: '#262626' },
  { id: 'system', label: 'Sistema', hint: 'Sigue a tu dispositivo', icon: Monitor, app: '#F8FAFC', card: '#FFFFFF', line: '#E2E8F0' },
];

function AppearanceSection() {
  const { theme, setMode, setAccent, reset } = useTheme();
  const { addToast } = useApp();
  const contrast = getContrastColor(theme.accent);

  return (
    <div className="space-y-5 max-w-3xl">
      {/* Modo de fondo */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Modo de fondo</h3>
          <p className="text-xs text-slate-500">
            Se guarda en este dispositivo. “Sistema” sigue automáticamente el modo claro/oscuro de tu sistema operativo.
          </p>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {MODE_CARDS.map((m) => {
            const active = theme.mode === m.id;
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                aria-pressed={active}
                className={`text-left rounded-xl border p-2.5 transition-all cursor-pointer ${
                  active
                    ? 'accent-ring-active'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div
                  className="h-14 rounded-lg overflow-hidden relative border"
                  style={{
                    background:
                      m.id === 'system'
                        ? 'linear-gradient(115deg, #F8FAFC 0 50%, #0F172A 50% 100%)'
                        : m.app,
                    borderColor: m.line,
                  }}
                >
                  <div
                    className="absolute left-2 top-2 right-6 h-5 rounded-md"
                    style={{ background: m.id === 'system' ? '#FFFFFF' : m.card, border: `1px solid ${m.line}` }}
                  />
                  <div
                    className="absolute left-2 bottom-2 h-2.5 w-10 rounded-full"
                    style={{ background: 'var(--accent)' }}
                  />
                </div>
                <div className="mt-2 flex items-center justify-between gap-1">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                    <Icon className="w-3.5 h-3.5 text-slate-500" />
                    {m.label}
                  </span>
                  {active && <Check className="w-3.5 h-3.5 accent-text" />}
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">{m.hint}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Color de acento */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Color de acento</h3>
          <p className="text-xs text-slate-500">
            Se aplica a botones principales, enlaces, pestañas activas y destacados.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {ACCENT_PRESETS.map((p) => {
            const active = theme.accent.toLowerCase() === p.hex.toLowerCase();
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setAccent(p.hex)}
                aria-pressed={active}
                className={`inline-flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                  active
                    ? 'accent-ring-active text-slate-900'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span
                  className="w-5 h-5 rounded-full flex items-center justify-center"
                  style={{ backgroundColor: p.hex, color: getContrastColor(p.hex) }}
                >
                  {active && <Check className="w-3 h-3" />}
                </span>
                {p.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-slate-100">
          <label className="inline-flex items-center gap-2.5 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="color"
              value={theme.accent}
              onChange={(e) => setAccent(e.target.value)}
              className="w-10 h-8 rounded-lg border border-slate-200 bg-transparent p-0.5 cursor-pointer"
              aria-label="Color de acento personalizado"
            />
            Color libre
            <span className="font-mono text-slate-500">{theme.accent.toUpperCase()}</span>
          </label>
          <span
            className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
          >
            Botón de ejemplo
          </span>
          <span className="text-[11px] text-slate-500">
            Texto sobre acento: <strong>{contrast === '#FFFFFF' ? 'blanco' : 'oscuro'}</strong> (según luminancia)
          </span>
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => {
            reset();
            addToast('Tema restaurado', 'Se volvió a Claro con acento Azul corporativo.', 'success');
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Restaurar tema predeterminado
        </button>
      </div>
    </div>
  );
}
