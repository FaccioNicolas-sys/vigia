import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import type {
  AutomationLog,
  AutomationRule,
  Company,
  ComplianceItem,
  Role,
  ServiceResult,
  SessionState,
  TeamMember,
  ToastMessage,
  ToastVariant,
  UploadRequest,
} from '../types';
import * as dataService from '../services/dataService';
import { ROLE_PERMISSIONS, type RolePermissions } from '../utils/compliance';

interface AppContextValue {
  session: SessionState | null;
  company: Company | null;
  activeRole: Role;
  permissions: RolePermissions;
  items: ComplianceItem[];
  rules: AutomationRule[];
  logs: AutomationLog[];
  uploadRequests: UploadRequest[];
  team: TeamMember[];
  toasts: ToastMessage[];
  pendingReviewCount: number;
  addToast: (title: string, description?: string, variant?: ToastVariant) => void;
  dismissToast: (id: string) => void;
  refreshCompanyData: (companyId?: string) => void;
  loginWithCredentials: (email: string, password: string) => ServiceResult<SessionState>;
  loginDemo: (companyId: string) => ServiceResult<SessionState>;
  registerCompany: (payload: dataService.RegisterCompanyPayload) => ServiceResult<SessionState>;
  logout: () => void;
  switchRole: (role: Role) => void;
  createItem: (
    payload: Omit<ComplianceItem, 'id' | 'company_id' | 'history' | 'createdAt' | 'updatedAt'>,
  ) => ServiceResult<ComplianceItem>;
  updateItem: (
    itemId: string,
    patch: Partial<Omit<ComplianceItem, 'id' | 'company_id' | 'createdAt'>>,
  ) => ServiceResult<ComplianceItem>;
  deleteItem: (itemId: string) => ServiceResult<void>;
  renewItem: (itemId: string, payload: dataService.RenewItemPayload) => ServiceResult<ComplianceItem>;
  loadStarterTemplate: () => ServiceResult<ComplianceItem[]>;
  saveRule: (rule: AutomationRule) => ServiceResult<AutomationRule>;
  addLog: (log: Omit<AutomationLog, 'id' | 'company_id' | 'createdAt'>) => ServiceResult<AutomationLog>;
  simulateDailyRun: () => ServiceResult<{ generated: number; skipped: number; logs: AutomationLog[] }>;
  createUploadRequest: (
    payload: Omit<dataService.CreateUploadRequestPayload, 'createdBy'>,
  ) => ServiceResult<UploadRequest>;
  approveUploadRequest: (requestId: string) => ServiceResult<UploadRequest>;
  rejectUploadRequest: (requestId: string, reason: string) => ServiceResult<UploadRequest>;
  saveTeamMember: (
    member: Omit<TeamMember, 'id' | 'company_id' | 'createdAt'> & { id?: string },
  ) => ServiceResult<TeamMember>;
  deleteTeamMember: (memberId: string) => ServiceResult<void>;
  updateCompany: (patch: Partial<Omit<Company, 'id' | 'createdAt'>>) => ServiceResult<Company>;
  resetDemo: () => ServiceResult<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

function loadSnapshot(companyId: string | null) {
  if (!companyId) {
    return {
      company: null,
      items: [] as ComplianceItem[],
      rules: [] as AutomationRule[],
      logs: [] as AutomationLog[],
      uploadRequests: [] as UploadRequest[],
      team: [] as TeamMember[],
    };
  }
  return {
    company: dataService.getCompany(companyId),
    items: dataService.getItems(companyId),
    rules: dataService.getAutomationRules(companyId),
    logs: dataService.getAutomationLogs(companyId),
    uploadRequests: dataService.getUploadRequests(companyId),
    team: dataService.getTeamMembers(companyId),
  };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [session, setSessionState] = useState<SessionState | null>(() => dataService.getSession());
  const [snapshot, setSnapshot] = useState(() => loadSnapshot(dataService.getSession()?.companyId ?? null));
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastTimerRef = useRef<number | null>(null);

  const dismissToast = useCallback((id: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (title: string, description?: string, variant: ToastVariant = 'info') => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      // Máximo 1 aviso visible a la vez: reemplaza el anterior inmediatamente
      setToasts([{ id, title, description, variant }]);
      toastTimerRef.current = window.setTimeout(() => {
        toastTimerRef.current = null;
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    [],
  );

  const refreshCompanyData = useCallback(
    (companyId?: string) => {
      const targetId = companyId ?? session?.companyId ?? null;
      setSnapshot(loadSnapshot(targetId));
    },
    [session?.companyId],
  );

  const applySession = useCallback((nextSession: SessionState) => {
    setSessionState(nextSession);
    setSnapshot(loadSnapshot(nextSession.companyId));
  }, []);

  const loginWithCredentials = useCallback(
    (email: string, password: string) => {
      const res = dataService.loginWithCredentials(email, password);
      if (res.ok && res.data) {
        applySession(res.data);
      }
      return res;
    },
    [applySession],
  );

  const loginDemo = useCallback(
    (companyId: string) => {
      const res = dataService.loginDemoCompany(companyId);
      if (res.ok && res.data) {
        applySession(res.data);
      }
      return res;
    },
    [applySession],
  );

  const registerCompany = useCallback(
    (payload: dataService.RegisterCompanyPayload) => {
      const res = dataService.registerCompany(payload);
      if (res.ok && res.data) {
        applySession(res.data);
      }
      return res;
    },
    [applySession],
  );

  const logout = useCallback(() => {
    dataService.clearSession();
    setSessionState(null);
    setSnapshot(loadSnapshot(null));
  }, []);

  const switchRole = useCallback(
    (role: Role) => {
      const updated = dataService.setActiveRole(role);
      if (updated) {
        setSessionState(updated);
        addToast(
          `Modo ${ROLE_PERMISSIONS[role].label}`,
          ROLE_PERMISSIONS[role].description,
          role === 'auditoria' ? 'warning' : 'info',
        );
      }
    },
    [addToast],
  );

  const createItem = useCallback(
    (payload: Omit<ComplianceItem, 'id' | 'company_id' | 'history' | 'createdAt' | 'updatedAt'>) => {
      if (!session) return { ok: false, error: 'Sesión expirada.' };
      const res = dataService.createItem(session.companyId, payload);
      if (res.ok) refreshCompanyData(session.companyId);
      return res;
    },
    [session, refreshCompanyData],
  );

  const updateItem = useCallback(
    (itemId: string, patch: Partial<Omit<ComplianceItem, 'id' | 'company_id' | 'createdAt'>>) => {
      if (!session) return { ok: false, error: 'Sesión expirada.' };
      const res = dataService.updateItem(session.companyId, itemId, patch);
      if (res.ok) refreshCompanyData(session.companyId);
      return res;
    },
    [session, refreshCompanyData],
  );

  const deleteItem = useCallback(
    (itemId: string) => {
      if (!session) return { ok: false, error: 'Sesión expirada.' };
      const res = dataService.deleteItem(session.companyId, itemId);
      if (res.ok) refreshCompanyData(session.companyId);
      return res;
    },
    [session, refreshCompanyData],
  );

  const renewItem = useCallback(
    (itemId: string, payload: dataService.RenewItemPayload) => {
      if (!session) return { ok: false, error: 'Sesión expirada.' };
      const res = dataService.renewItem(session.companyId, itemId, payload);
      if (res.ok) refreshCompanyData(session.companyId);
      return res;
    },
    [session, refreshCompanyData],
  );

  const loadStarterTemplate = useCallback(() => {
    if (!session) return { ok: false, error: 'Sesión expirada.' };
    const res = dataService.loadStarterTemplate(session.companyId);
    if (res.ok) refreshCompanyData(session.companyId);
    return res;
  }, [session, refreshCompanyData]);

  const saveRule = useCallback(
    (rule: AutomationRule) => {
      if (!session) return { ok: false, error: 'Sesión expirada.' };
      const res = dataService.saveAutomationRule(session.companyId, rule);
      if (res.ok) refreshCompanyData(session.companyId);
      return res;
    },
    [session, refreshCompanyData],
  );

  const addLog = useCallback(
    (log: Omit<AutomationLog, 'id' | 'company_id' | 'createdAt'>) => {
      if (!session) return { ok: false, error: 'Sesión expirada.' };
      const res = dataService.addAutomationLog(session.companyId, log);
      if (res.ok) refreshCompanyData(session.companyId);
      return res;
    },
    [session, refreshCompanyData],
  );

  const simulateDailyRun = useCallback(() => {
    if (!session) return { ok: false, error: 'Sesión expirada.' };
    const res = dataService.simulateDailyRun(session.companyId);
    if (res.ok) refreshCompanyData(session.companyId);
    return res;
  }, [session, refreshCompanyData]);

  const createUploadRequest = useCallback(
    (payload: Omit<dataService.CreateUploadRequestPayload, 'createdBy'>) => {
      if (!session) return { ok: false, error: 'Sesión expirada.' };
      const res = dataService.createUploadRequest(session.companyId, {
        ...payload,
        createdBy: session.userName,
      });
      if (res.ok) refreshCompanyData(session.companyId);
      return res;
    },
    [session, refreshCompanyData],
  );

  const approveUploadRequest = useCallback(
    (requestId: string) => {
      if (!session) return { ok: false, error: 'Sesión expirada.' };
      const res = dataService.approveUploadRequest(session.companyId, requestId, session.userName);
      if (res.ok) refreshCompanyData(session.companyId);
      return res;
    },
    [session, refreshCompanyData],
  );

  const rejectUploadRequest = useCallback(
    (requestId: string, reason: string) => {
      if (!session) return { ok: false, error: 'Sesión expirada.' };
      const res = dataService.rejectUploadRequest(session.companyId, requestId, session.userName, reason);
      if (res.ok) refreshCompanyData(session.companyId);
      return res;
    },
    [session, refreshCompanyData],
  );

  const saveTeamMember = useCallback(
    (member: Omit<TeamMember, 'id' | 'company_id' | 'createdAt'> & { id?: string }) => {
      if (!session) return { ok: false, error: 'Sesión expirada.' };
      const res = dataService.saveTeamMember(session.companyId, member);
      if (res.ok) refreshCompanyData(session.companyId);
      return res;
    },
    [session, refreshCompanyData],
  );

  const deleteTeamMember = useCallback(
    (memberId: string) => {
      if (!session) return { ok: false, error: 'Sesión expirada.' };
      const res = dataService.deleteTeamMember(session.companyId, memberId);
      if (res.ok) refreshCompanyData(session.companyId);
      return res;
    },
    [session, refreshCompanyData],
  );

  const updateCompany = useCallback(
    (patch: Partial<Omit<Company, 'id' | 'createdAt'>>) => {
      if (!session) return { ok: false, error: 'Sesión expirada.' };
      const res = dataService.updateCompany(session.companyId, patch);
      if (res.ok) refreshCompanyData(session.companyId);
      return res;
    },
    [session, refreshCompanyData],
  );

  const resetDemo = useCallback(() => {
    if (!session) return { ok: false, error: 'Sesión expirada.' };
    const res = dataService.resetDemoCompany(session.companyId);
    if (res.ok) refreshCompanyData(session.companyId);
    return res;
  }, [session, refreshCompanyData]);

  const activeRole: Role = session?.activeRole ?? 'auditoria';
  const permissions = ROLE_PERMISSIONS[activeRole];
  const pendingReviewCount = useMemo(
    () => snapshot.uploadRequests.filter((r) => r.status === 'pendiente_revision').length,
    [snapshot.uploadRequests],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      session,
      company: snapshot.company,
      activeRole,
      permissions,
      items: snapshot.items,
      rules: snapshot.rules,
      logs: snapshot.logs,
      uploadRequests: snapshot.uploadRequests,
      team: snapshot.team,
      toasts,
      pendingReviewCount,
      addToast,
      dismissToast,
      refreshCompanyData,
      loginWithCredentials,
      loginDemo,
      registerCompany,
      logout,
      switchRole,
      createItem,
      updateItem,
      deleteItem,
      renewItem,
      loadStarterTemplate,
      saveRule,
      addLog,
      simulateDailyRun,
      createUploadRequest,
      approveUploadRequest,
      rejectUploadRequest,
      saveTeamMember,
      deleteTeamMember,
      updateCompany,
      resetDemo,
    }),
    [
      session,
      snapshot,
      activeRole,
      permissions,
      toasts,
      pendingReviewCount,
      addToast,
      dismissToast,
      refreshCompanyData,
      loginWithCredentials,
      loginDemo,
      registerCompany,
      logout,
      switchRole,
      createItem,
      updateItem,
      deleteItem,
      renewItem,
      loadStarterTemplate,
      saveRule,
      addLog,
      simulateDailyRun,
      createUploadRequest,
      approveUploadRequest,
      rejectUploadRequest,
      saveTeamMember,
      deleteTeamMember,
      updateCompany,
      resetDemo,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp debe utilizarse dentro de AppProvider');
  }
  return ctx;
}
