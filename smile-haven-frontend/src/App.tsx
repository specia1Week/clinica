import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './auth/AuthContext';
import type { RolUsuario } from './auth/tipos';
import { Backdrop } from './components/Backdrop';
import { Brand } from './components/Brand';
import { AgendaPage } from './pages/AgendaPage';
import { LoginPage } from './pages/LoginPage';
import { PanelPage } from './pages/PanelPage';
import { PacientesPage } from './pages/PacientesPage';
import { ConfiguracionPage } from './pages/ConfiguracionPage';
import { ReportesPage } from './pages/ReportesPage';
import { RegistroPage } from './pages/RegistroPage';
import { ReservarPage } from './pages/ReservarPage';
import { MisCitasPage } from './pages/MisCitasPage';

function PantallaCarga() {
  return (
    <div className="relative flex min-h-dvh items-center justify-center px-6">
      <Backdrop />
      <div className="flex animate-aparecer flex-col items-center gap-5">
        <Brand />
        <div className="flex items-center gap-2.5 text-[12px] text-muted">
          <span
            aria-hidden="true"
            className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent opacity-60"
          />
          Verificando tu sesión…
        </div>
      </div>
    </div>
  );
}

function rutaInicio(rol: RolUsuario): string {
  return rol === 'paciente' ? '/panel' : '/agenda';
}

function RutaPublica({ children }: { children: ReactNode }) {
  const { estado, usuario } = useAuth();
  if (estado === 'cargando') return <PantallaCarga />;
  if (estado === 'autenticado' && usuario) {
    return <Navigate to={rutaInicio(usuario.rol)} replace />;
  }
  return children;
}

function RutaPrivada({
  children,
  roles,
}: {
  children: ReactNode;
  roles?: RolUsuario[];
}) {
  const { estado, usuario } = useAuth();
  const location = useLocation();

  if (estado === 'cargando') return <PantallaCarga />;
  if (estado !== 'autenticado' || !usuario) {
    return <Navigate to="/" state={{ desde: location.pathname }} replace />;
  }
  if (roles && !roles.includes(usuario.rol)) {
    return <Navigate to={rutaInicio(usuario.rol)} replace />;
  }
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route
            path="/"
            element={
              <RutaPublica>
                <LoginPage />
              </RutaPublica>
            }
          />
          <Route
            path="/login"
            element={
              <RutaPublica>
                <LoginPage />
              </RutaPublica>
            }
          />
          <Route
            path="/registro"
            element={
              <RutaPublica>
                <RegistroPage />
              </RutaPublica>
            }
          />
          <Route
            path="/panel"
            element={
              <RutaPrivada>
                <PanelPage />
              </RutaPrivada>
            }
          />
          <Route
            path="/reservar"
            element={
              <RutaPrivada roles={['paciente']}>
                <ReservarPage />
              </RutaPrivada>
            }
          />
          <Route
            path="/mis-citas"
            element={
              <RutaPrivada roles={['paciente']}>
                <MisCitasPage />
              </RutaPrivada>
            }
          />
          <Route
            path="/agenda"
            element={
              <RutaPrivada roles={['recepcion', 'profesional', 'admin']}>
                <AgendaPage />
              </RutaPrivada>
            }
          />
          <Route
            path="/pacientes"
            element={
              <RutaPrivada roles={['recepcion', 'profesional']}>
                <PacientesPage />
              </RutaPrivada>
            }
          />
          <Route
            path="/configuracion"
            element={
              <RutaPrivada roles={['admin']}>
                <ConfiguracionPage />
              </RutaPrivada>
            }
          />
          <Route
            path="/reportes"
            element={
              <RutaPrivada roles={['recepcion', 'admin']}>
                <ReportesPage />
              </RutaPrivada>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
