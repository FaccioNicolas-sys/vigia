import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Download,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { usePwaInstall } from '../hooks/usePwaInstall';
import { getCompanyItemCount } from '../services/dataService';
import { DEMO_COMPANIES } from '../services/seedData';
import type { CategoryId, CurrencyCode } from '../types';
import { CATEGORIES } from '../utils/compliance';
import { BrandMark } from '../components/BrandMark';
import { InstallPwaModal } from '../components/InstallPwaModal';

type TabMode = 'login' | 'register';

export function LoginPage() {
  const { loginWithCredentials, loginDemo, registerCompany, addToast } = useApp();
  const navigate = useNavigate();
  const pwa = usePwaInstall();

  const [tab, setTab] = useState<TabMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);

  // 3-step registration wizard state
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [companyName, setCompanyName] = useState('');
  const [industry, setIndustry] = useState('');
  const [cuit, setCuit] = useState('');
  const [responsibleName, setResponsibleName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('vigia2026');
  const [currency, setCurrency] = useState<CurrencyCode>('ARS');
  const [selectedCategories, setSelectedCategories] = useState<CategoryId[]>([
    'rrhh',
    'flota',
    'habilitaciones',
    'contratos',
  ]);
  const [regError, setRegError] = useState<string | null>(null);

  const demoLogisticaCount = getCompanyItemCount(DEMO_COMPANIES.LOGISTICA);
  const demoConstructoraCount = getCompanyItemCount(DEMO_COMPANIES.CONSTRUCTORA);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    const res = loginWithCredentials(email, password);
    if (!res.ok) {
      setLoginError(res.error || 'No se pudo iniciar sesión.');
      return;
    }
    addToast('Sesión iniciada', 'Bienvenido al panel de control de Vigía.', 'success');
    navigate('/dashboard');
  };

  const handleQuickDemo = (companyId: string, name: string) => {
    const res = loginDemo(companyId);
    if (res.ok) {
      addToast(`Entorno demo cargado`, `Trabajando como Administrador en ${name}.`, 'success');
      navigate('/dashboard');
    } else {
      addToast('No se pudo abrir la demo', res.error, 'error');
    }
  };

  const fillDemoCredentials = (demoEmail: string) => {
    setTab('login');
    setEmail(demoEmail);
    setPassword('vigia2026');
    setLoginError(null);
  };

  const toggleCategory = (cat: CategoryId) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat],
    );
  };

  const handleNextStep = () => {
    setRegError(null);
    if (step === 1) {
      if (!companyName.trim() || !industry.trim() || !responsibleName.trim() || !regEmail.trim()) {
        setRegError('Completá nombre de empresa, rubro, responsable y email corporativo.');
        return;
      }
      setStep(2);
    } else if (step === 2) {
      if (selectedCategories.length === 0) {
        setRegError('Seleccioná al menos una categoría operativa para monitorear.');
        return;
      }
      setStep(3);
    }
  };

  const handleCompleteRegistration = () => {
    setRegError(null);
    const res = registerCompany({
      name: companyName,
      industry,
      cuit,
      responsibleName,
      adminEmail: regEmail,
      adminPassword: regPassword || 'vigia2026',
      currency,
      enabledCategories: selectedCategories,
    });
    if (!res.ok) {
      setRegError(res.error || 'No se pudo crear el workspace.');
      return;
    }
    addToast(
      'Workspace empresarial creado',
      `${companyName} quedó aislada y lista. Podés cargar la plantilla sugerida.`,
      'success',
    );
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col lg:flex-row">
      {/* Left B2B Value Panel (Desktop) */}
      <div className="hidden lg:flex lg:w-[44%] xl:w-[42%] bg-slate-900 text-white p-10 xl:p-12 flex-col justify-between relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 15%, var(--accent) 0%, transparent 45%), radial-gradient(circle at 85% 85%, #0F766E 0%, transparent 40%)',
          }}
        />
        <div className="relative z-10">
          <BrandMark dark />
        </div>

        <div className="relative z-10 space-y-6 my-auto py-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-blue-200">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            Plataforma SaaS multi-tenant para PyMEs
          </div>
          <h1 className="text-3xl xl:text-4xl font-bold tracking-tight leading-tight">
            Cero multas, cero pólizas vencidas y renovaciones bajo control.
          </h1>
          <p className="text-slate-300 text-sm leading-relaxed max-w-md">
            Centralizá VTV, ART, habilitaciones municipales, contratos con renovación automática y documentación de proveedores en un único tablero ejecutivo con alertas automáticas.
          </p>

          <div className="space-y-3 pt-2">
            {[
              'Aislamiento real por empresa (multi-tenant listo para Supabase RLS).',
              'Motor de alertas por Email, WhatsApp y Webhook (n8n / Make).',
              'Portal de carga externa sin login para choferes y proveedores.',
              'App instalable en celular, Windows y Mac (PWA).',
            ].map((point) => (
              <div key={point} className="flex items-start gap-2.5 text-sm text-slate-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{point}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs text-slate-400 border-t border-white/10 pt-5">
          <span>Vigía v1.0 · Modo Prototipo Operativo</span>
          <span>Datos persistidos localmente</span>
        </div>
      </div>

      {/* Right Auth Column */}
      <div className="flex-1 flex flex-col justify-center px-4 py-8 sm:px-8 lg:px-12 overflow-y-auto">
        <div className="w-full max-w-lg mx-auto space-y-6">
          {/* Mobile header */}
          <div className="flex items-center justify-between lg:hidden">
            <BrandMark />
            {!pwa.isInstalled && (
              <button
                onClick={() => pwa.triggerInstall()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 text-xs font-semibold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Instalar App
              </button>
            )}
          </div>

          {/* Auth Card */}
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            {/* Tabs */}
            <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50/70">
              <button
                type="button"
                onClick={() => setTab('login')}
                className={`py-3.5 text-sm font-semibold transition-colors cursor-pointer ${
                  tab === 'login'
                    ? 'bg-white text-slate-900 border-b-2 accent-tab-active'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Iniciar sesión
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('register');
                  setRegError(null);
                }}
                className={`py-3.5 text-sm font-semibold transition-colors cursor-pointer ${
                  tab === 'register'
                    ? 'bg-white text-slate-900 border-b-2 accent-tab-active'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Registrar empresa
              </button>
            </div>

            {tab === 'login' ? (
              <div className="p-6 space-y-5">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Acceso Modo Empresa</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Ingresá con tu correo corporativo para administrar el workspace de tu organización.
                  </p>
                </div>

                {loginError && (
                  <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700 font-medium">
                    {loginError}
                  </div>
                )}

                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Email corporativo
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="admin@tuempresa.com.ar"
                        className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Contraseña
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                        required
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    Ingresar al tablero
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>

                {/* Compact visible demo credentials */}
                <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 text-[11px] text-slate-600 space-y-1.5">
                  <p className="font-semibold text-slate-700">Credenciales de prueba (clic para completar):</p>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <button
                      type="button"
                      onClick={() => fillDemoCredentials('admin@logisticadelsur.com.ar')}
                      className="text-left text-blue-700 hover:underline font-medium cursor-pointer"
                    >
                      admin@logisticadelsur.com.ar
                    </button>
                    <span className="font-mono text-slate-500">Clave: vigia2026</span>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <button
                      type="button"
                      onClick={() => fillDemoCredentials('direccion@constructoranorte.com.ar')}
                      className="text-left text-blue-700 hover:underline font-medium cursor-pointer"
                    >
                      direccion@constructoranorte.com.ar
                    </button>
                    <span className="font-mono text-slate-500">Clave: vigia2026</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-6 space-y-5">
                {/* Step indicator */}
                <div className="flex items-center justify-between">
                  {[
                    { n: 1, label: 'Empresa' },
                    { n: 2, label: 'Categorías' },
                    { n: 3, label: 'Confirmar' },
                  ].map((s, idx) => (
                    <React.Fragment key={s.n}>
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center ${
                            step > s.n
                              ? 'bg-emerald-600 text-white'
                              : step === s.n
                                ? 'bg-blue-600 text-white'
                                : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {step > s.n ? <Check className="w-3.5 h-3.5" /> : s.n}
                        </span>
                        <span
                          className={`text-xs font-semibold ${
                            step === s.n ? 'text-slate-900' : 'text-slate-500'
                          }`}
                        >
                          {s.label}
                        </span>
                      </div>
                      {idx < 2 && <div className="flex-1 h-px bg-slate-200 mx-2" />}
                    </React.Fragment>
                  ))}
                </div>

                {regError && (
                  <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700 font-medium">
                    {regError}
                  </div>
                )}

                {step === 1 && (
                  <div className="space-y-3.5">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">Datos de tu empresa</h2>
                      <p className="text-xs text-slate-500">Se creará un espacio de trabajo completamente aislado.</p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Razón social / Nombre *
                        </label>
                        <input
                          type="text"
                          value={companyName}
                          onChange={(e) => setCompanyName(e.target.value)}
                          placeholder="Ej. Distribuidora Central S.A."
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Rubro *</label>
                        <input
                          type="text"
                          value={industry}
                          onChange={(e) => setIndustry(e.target.value)}
                          placeholder="Ej. Logística, Salud, Agro"
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          CUIT (opcional)
                        </label>
                        <input
                          type="text"
                          value={cuit}
                          onChange={(e) => setCuit(e.target.value)}
                          placeholder="30-71234567-8"
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Responsable *
                        </label>
                        <input
                          type="text"
                          value={responsibleName}
                          onChange={(e) => setResponsibleName(e.target.value)}
                          placeholder="Nombre y apellido"
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Moneda</label>
                        <select
                          value={currency}
                          onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                        >
                          <option value="ARS">ARS (Peso argentino)</option>
                          <option value="USD">USD (Dólar estadounidense)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Email administrador *
                        </label>
                        <input
                          type="email"
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          placeholder="admin@empresa.com.ar"
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Contraseña
                        </label>
                        <input
                          type="password"
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div className="space-y-3">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">¿Qué áreas querés controlar?</h2>
                      <p className="text-xs text-slate-500">
                        Elegí los módulos iniciales. Podés modificarlos luego en Ajustes.
                      </p>
                    </div>
                    <div className="space-y-2">
                      {CATEGORIES.map((cat) => {
                        const checked = selectedCategories.includes(cat.id);
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => toggleCategory(cat.id)}
                            className={`w-full text-left flex items-start gap-3 p-3 rounded-xl border transition-colors cursor-pointer ${
                              checked
                                ? 'border-blue-500 bg-blue-50/50'
                                : 'border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            <div
                              className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                                checked
                                  ? 'bg-blue-600 border-blue-600 text-white'
                                  : 'bg-white border-slate-300'
                              }`}
                            >
                              {checked && <Check className="w-3.5 h-3.5" />}
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-slate-900">{cat.label}</p>
                              <p className="text-xs text-slate-500">{cat.description}</p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <div className="space-y-4">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">Confirmar creación del workspace</h2>
                      <p className="text-xs text-slate-500">
                        Tu empresa iniciará limpia con opción de cargar una plantilla sugerida en 1 clic.
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2 text-xs">
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500">Empresa:</span>
                        <span className="font-semibold text-slate-900">{companyName}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500">Rubro:</span>
                        <span className="font-medium text-slate-800">{industry}</span>
                      </div>
                      {cuit && (
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-500">CUIT:</span>
                          <span className="font-mono text-slate-800">{cuit}</span>
                        </div>
                      )}
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500">Administrador:</span>
                        <span className="font-medium text-slate-800">{responsibleName}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500">Email acceso:</span>
                        <span className="font-medium text-slate-800">{regEmail}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500">Áreas activas:</span>
                        <span className="font-medium text-slate-800 text-right">
                          {selectedCategories.map((c) => CATEGORIES.find((x) => x.id === c)?.shortLabel).join(', ')}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  {step > 1 ? (
                    <button
                      type="button"
                      onClick={() => setStep((s) => (s - 1) as 1 | 2)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      Anterior
                    </button>
                  ) : (
                    <span />
                  )}
                  {step < 3 ? (
                    <button
                      type="button"
                      onClick={handleNextStep}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                    >
                      Siguiente
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleCompleteRegistration()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl btn-accent text-xs font-semibold cursor-pointer"
                    >
                      Crear workspace e ingresar
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Quick Demo Multi-Tenant Cards */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 px-1">
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              Probar Demo Modo Empresa (Aislamiento Multi-tenant)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleQuickDemo(DEMO_COMPANIES.LOGISTICA, 'Logística Del Sur S.A.')}
                className="group text-left bg-white border border-slate-200 hover:border-blue-400 hover:shadow-md rounded-2xl p-4 transition-all cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <div className="w-9 h-9 rounded-xl bg-blue-600 text-white text-xs font-bold flex items-center justify-center">
                    LS
                  </div>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                    {demoLogisticaCount} registros
                  </span>
                </div>
                <p className="text-sm font-bold text-slate-900 group-hover:text-blue-700 transition-colors flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  Logística Del Sur S.A.
                </p>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  Transporte y distribución: flota, VTV, LiNTI, ART, SENASA y contratos SaaS/alquiler.
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleQuickDemo(DEMO_COMPANIES.CONSTRUCTORA, 'Constructora Norte S.R.L.')}
                className="group text-left bg-white border border-slate-200 hover:border-teal-500 hover:shadow-md rounded-2xl p-4 transition-all cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <div className="w-9 h-9 rounded-xl bg-teal-700 text-white text-xs font-bold flex items-center justify-center">
                    CN
                  </div>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
                    {demoConstructoraCount} registros
                  </span>
                </div>
                <p className="text-sm font-bold text-slate-900 group-hover:text-teal-700 transition-colors flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  Constructora Norte S.R.L.
                </p>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  Obras y servicios: seguros de obra, grúas, contratistas, ART y obrador.
                </p>
              </button>
            </div>
          </div>

          <div className="hidden lg:flex justify-center">
            {!pwa.isInstalled && (
              <button
                onClick={() => pwa.triggerInstall()}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-blue-700 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Instalar Vigía como aplicación de escritorio
              </button>
            )}
          </div>
        </div>
      </div>

      <InstallPwaModal
        open={pwa.showHelpModal}
        isIos={pwa.isIos}
        isInstalled={pwa.isInstalled}
        onClose={() => pwa.setShowHelpModal(false)}
      />
    </div>
  );
}
