import React from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { AppShell } from './components/AppShell';
import { ToastContainer } from './components/ToastContainer';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { ItemsPage } from './pages/ItemsPage';
import { AutomationsPage } from './pages/AutomationsPage';
import { PortalPage } from './pages/PortalPage';
import { ExternalUploadPage } from './pages/ExternalUploadPage';
import { ReportPage } from './pages/ReportPage';
import { SettingsPage } from './pages/SettingsPage';

function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const { session, company } = useApp();
  if (!session || !company) {
    return <Navigate to="/login" replace />;
  }
  return <AppShell>{children}</AppShell>;
}

function AppRoutes() {
  const { session, company } = useApp();
  const isAuthenticated = Boolean(session && company);

  return (
    <Routes>
      {/* Public login */}
      <Route
        path="/login"
        element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <LoginPage />}
      />

      {/* Public external upload portal (no login required) */}
      <Route path="/upload/:token" element={<ExternalUploadPage />} />

      {/* Protected SaaS routes */}
      <Route
        path="/dashboard"
        element={
          <ProtectedLayout>
            <DashboardPage />
          </ProtectedLayout>
        }
      />
      <Route
        path="/items"
        element={
          <ProtectedLayout>
            <ItemsPage />
          </ProtectedLayout>
        }
      />
      <Route
        path="/automations"
        element={
          <ProtectedLayout>
            <AutomationsPage />
          </ProtectedLayout>
        }
      />
      <Route
        path="/portal"
        element={
          <ProtectedLayout>
            <PortalPage />
          </ProtectedLayout>
        }
      />
      <Route
        path="/report"
        element={
          <ProtectedLayout>
            <ReportPage />
          </ProtectedLayout>
        }
      />
      <Route
        path="/settings"
        element={
          <ProtectedLayout>
            <SettingsPage />
          </ProtectedLayout>
        }
      />

      {/* Fallbacks */}
      <Route
        path="*"
        element={<Navigate to={isAuthenticated ? '/dashboard' : '/login'} replace />}
      />
    </Routes>
  );
}

export default function App() {
  return (
    <AppProvider>
      <HashRouter>
        <AppRoutes />
        <ToastContainer />
      </HashRouter>
    </AppProvider>
  );
}
