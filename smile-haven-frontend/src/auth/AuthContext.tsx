import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  cerrarSesion as apiCerrarSesion,
  iniciarSesion as apiIniciarSesion,
  registrarPaciente as apiRegistrarPaciente,
  refrescarSesion,
  type DatosRegistroPaciente,
} from '../lib/api';
import { guardarToken, registrarEscuchaSesion } from '../lib/token';
import type { Sesion, Usuario } from './tipos';

export type EstadoSesion = 'cargando' | 'anonimo' | 'autenticado';

interface ValorAuth {
  estado: EstadoSesion;
  usuario: Usuario | null;
  /** Momento (epoch ms) en que vence el access token actual. */
  expiraEn: number | null;
  iniciarSesion: (correo: string, contrasena: string) => Promise<void>;
  registrar: (datos: DatosRegistroPaciente) => Promise<void>;
  cerrarSesion: () => Promise<void>;
}

const AuthContext = createContext<ValorAuth | null>(null);

const MARGEN_RENOVACION_MS = 60_000;
const ESPERA_MINIMA_MS = 5_000;
const REINTENTO_RED_MS = 30_000;
const UMBRAL_AL_VOLVER_MS = 5 * 60_000;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<EstadoSesion>('cargando');
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [expiraEn, setExpiraEn] = useState<number | null>(null);

  const reintento = useRef<number | null>(null);

  const cancelarReintento = useCallback(() => {
    if (reintento.current !== null) {
      window.clearTimeout(reintento.current);
      reintento.current = null;
    }
  }, []);

  const limpiar = useCallback(() => {
    cancelarReintento();
    guardarToken(null);
    setUsuario(null);
    setExpiraEn(null);
    setEstado('anonimo');
  }, [cancelarReintento]);

  const aplicar = useCallback(
    (sesion: Sesion) => {
      cancelarReintento();
      guardarToken(sesion.accessToken);
      setUsuario(sesion.usuario);
      setExpiraEn(Date.now() + sesion.expiresIn * 1000);
      setEstado('autenticado');
    },
    [cancelarReintento],
  );

  // Si una llamada a la API renueva el token antes que el temporizador,
  // sincronizamos el usuario y el vencimiento del contexto.
  useEffect(() => {
    registrarEscuchaSesion(aplicar);
    return () => registrarEscuchaSesion(null);
  }, [aplicar]);

  const renovar = useCallback(async () => {
    cancelarReintento();
    try {
      const sesion = await refrescarSesion();
      if (sesion) {
        aplicar(sesion);
      } else {
        limpiar();
      }
    } catch {
      // Fallo de red: no cerramos la sesión; reintentamos en segundo plano.
      reintento.current = window.setTimeout(() => {
        void renovar();
      }, REINTENTO_RED_MS);
    }
  }, [aplicar, cancelarReintento, limpiar]);

  // Arranque: recupera la sesión con la cookie HttpOnly si existe.
  // refrescarSesion() comparte la promesa en vuelo (StrictMode no la duplica).
  useEffect(() => {
    let activo = true;
    void (async () => {
      try {
        const sesion = await refrescarSesion();
        if (!activo) return;
        if (sesion) {
          aplicar(sesion);
        } else {
          setEstado('anonimo');
        }
      } catch {
        if (activo) setEstado('anonimo');
      }
    })();
    return () => {
      activo = false;
    };
  }, [aplicar]);

  // Renueva el access token un minuto antes de que venza.
  useEffect(() => {
    if (estado !== 'autenticado' || expiraEn === null) return;
    const espera = Math.max(expiraEn - Date.now() - MARGEN_RENOVACION_MS, ESPERA_MINIMA_MS);
    const id = window.setTimeout(() => {
      void renovar();
    }, espera);
    return () => window.clearTimeout(id);
  }, [estado, expiraEn, renovar]);

  // Si la pestaña estuvo dormida, renueva al volver cuando el token está por vencer.
  useEffect(() => {
    function alVolver() {
      if (document.visibilityState !== 'visible') return;
      if (estado !== 'autenticado' || expiraEn === null) return;
      if (expiraEn - Date.now() < UMBRAL_AL_VOLVER_MS) {
        void renovar();
      }
    }
    document.addEventListener('visibilitychange', alVolver);
    return () => document.removeEventListener('visibilitychange', alVolver);
  }, [estado, expiraEn, renovar]);

  useEffect(() => cancelarReintento, [cancelarReintento]);

  const iniciarSesion = useCallback(
    async (correo: string, contrasena: string) => {
      const sesion = await apiIniciarSesion(correo, contrasena);
      aplicar(sesion);
    },
    [aplicar],
  );

  const registrar = useCallback(
    async (datos: DatosRegistroPaciente) => {
      const sesion = await apiRegistrarPaciente(datos);
      aplicar(sesion);
    },
    [aplicar],
  );

  const cerrarSesion = useCallback(async () => {
    try {
      await apiCerrarSesion();
    } finally {
      limpiar();
    }
  }, [limpiar]);

  const valor = useMemo<ValorAuth>(
    () => ({
      estado,
      usuario,
      expiraEn,
      iniciarSesion,
      registrar,
      cerrarSesion,
    }),
    [estado, usuario, expiraEn, iniciarSesion, registrar, cerrarSesion],
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth(): ValorAuth {
  const contexto = useContext(AuthContext);
  if (!contexto) {
    throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  }
  return contexto;
}
