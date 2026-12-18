import { useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { Backdrop } from '../components/Backdrop';
import { Brand } from '../components/Brand';
import { ThemeToggle } from '../components/ThemeToggle';
import {
  IconoCalendario,
  IconoCandado,
  IconoEscudo,
  IconoFlechaDerecha,
  IconoOjo,
  IconoOjoCerrado,
  IconoSobre,
} from '../components/icons';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { Field } from '../components/ui/Field';
import { erroresDeCampos, mensajeDeError, type ErroresDeCampos } from '../lib/errors';
import { normalizarCorreo, validarCorreo } from '../lib/validacionRegistro';

const ENFOQUE_INICIAL =
  typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches;

function Beneficio({ icono, titulo, texto }: { icono: ReactNode; titulo: string; texto: string }) {
  return (
    <div className="flex gap-3.5">
      <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-[#8FE3D3]">
        {icono}
      </span>
      <div>
        <p className="text-[13px] font-medium text-white/90">{titulo}</p>
        <p className="mt-0.5 text-[12px] leading-relaxed text-white/45">{texto}</p>
      </div>
    </div>
  );
}

export function LoginPage() {
  const { iniciarSesion } = useAuth();
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [verContrasena, setVerContrasena] = useState(false);
  const [tocado, setTocado] = useState({ correo: false, contrasena: false });
  const [erroresCampo, setErroresCampo] = useState<ErroresDeCampos>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const errorCorreoCliente = validarCorreo(correo);
  const errorContrasenaCliente = contrasena ? null : 'Escribe tu contraseña.';

  function errorVisible(campo: 'correo' | 'contrasena'): string | undefined {
    if (!tocado[campo]) return undefined;
    const cliente = campo === 'correo' ? errorCorreoCliente : errorContrasenaCliente;
    if (cliente) return cliente;
    return erroresCampo[campo] ?? undefined;
  }

  function limpiarError(campo: 'correo' | 'contrasena') {
    setErroresCampo((previo) => (previo[campo] ? { ...previo, [campo]: undefined } : previo));
    if (errorGeneral) setErrorGeneral(null);
  }

  async function alEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (enviando) return;
    setErrorGeneral(null);
    setTocado({ correo: true, contrasena: true });
    if (errorCorreoCliente || errorContrasenaCliente) return;

    setEnviando(true);
    try {
      await iniciarSesion(normalizarCorreo(correo), contrasena);
    } catch (error) {
      const porCampo = erroresDeCampos(error);
      if (porCampo) setErroresCampo(porCampo);
      else setErrorGeneral(mensajeDeError(error));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="relative flex min-h-dvh flex-col">
      <Backdrop />
      <div className="mx-auto grid w-full max-w-[1440px] flex-1 lg:grid-cols-[1.02fr_0.98fr]">
        <main className="flex flex-col px-5 py-6 sm:px-8 lg:px-12 xl:px-16">
          <header className="flex items-center justify-between">
            <Brand />
            <ThemeToggle />
          </header>

          <div className="flex flex-1 items-center justify-center py-10 sm:py-14">
            <div className="w-full max-w-[408px] animate-aparecer">
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface/70 px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-muted backdrop-blur">
                <span className="size-1.5 rounded-full bg-primary" />
                Acceso al sistema
              </div>

              <h1 className="mt-5 text-[2rem] font-semibold leading-[1.1] tracking-[-0.035em] text-foreground sm:text-[2.15rem]">Bienvenido de nuevo</h1>
              <p className="mt-3 text-[14px] leading-relaxed text-muted">Ingresa con tu cuenta para gestionar tus citas y la atención en la clínica.</p>

              <form onSubmit={alEnviar} noValidate className="mt-8 space-y-5">
                {errorGeneral && <Alert>{errorGeneral}</Alert>}

                <Field
                  id="correo"
                  etiqueta="Correo electrónico"
                  type="email"
                  inputMode="email"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  autoFocus={ENFOQUE_INICIAL}
                  placeholder="tu@correo.com"
                  icono={<IconoSobre className="size-4" />}
                  value={correo}
                  onBlur={() => setTocado((p) => ({ ...p, correo: true }))}
                  onChange={(e) => { setCorreo(e.target.value); limpiarError('correo'); }}
                  error={errorVisible('correo')}
                />

                <Field
                  id="contrasena"
                  etiqueta="Contraseña"
                  type={verContrasena ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Escribe tu contraseña"
                  icono={<IconoCandado className="size-4" />}
                  value={contrasena}
                  onBlur={() => setTocado((p) => ({ ...p, contrasena: true }))}
                  onChange={(e) => { setContrasena(e.target.value); limpiarError('contrasena'); }}
                  error={errorVisible('contrasena')}
                  accion={
                    <button type="button" onClick={() => setVerContrasena((v) => !v)} aria-label={verContrasena ? 'Ocultar contraseña' : 'Mostrar contraseña'} aria-pressed={verContrasena} className="flex size-7 items-center justify-center rounded-md text-subtle transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40">
                      {verContrasena ? <IconoOjoCerrado className="size-4" /> : <IconoOjo className="size-4" />}
                    </button>
                  }
                />

                <Button type="submit" cargando={enviando} className="group mt-1 w-full">
                  {enviando ? 'Verificando…' : 'Iniciar sesión'}
                  {!enviando && <IconoFlechaDerecha className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />}
                </Button>
              </form>

              <p className="mt-5 text-center text-[12.5px] leading-relaxed text-muted">
                ¿Primera vez aquí?{' '}
                <Link to="/registro" className="font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Crea tu cuenta de paciente</Link>
              </p>
              <p className="mt-2 text-center text-[11.5px] leading-relaxed text-subtle">
                ¿Olvidaste tu contraseña? Comunícate con recepción para restablecerla.
              </p>
            </div>
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-subtle">
            <span>© 2026 Smile Haven Dental</span>
            <span className="hidden sm:inline">Sistema de gestión clínica</span>
          </footer>
        </main>

        <aside className="hidden p-4 pl-0 lg:block">
          <div className="relative flex h-full flex-col overflow-hidden rounded-[2rem] border border-white/[0.08] bg-[#07110f] p-9 text-white shadow-[0_30px_80px_-40px_rgba(0,0,0,0.7)] xl:p-10">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
              <div className="absolute -right-28 -top-28 size-[28rem] rounded-full opacity-50 blur-3xl" style={{ background: 'radial-gradient(circle, rgba(143,227,211,0.42) 0%, transparent 65%)' }} />
              <div className="absolute -bottom-44 -left-24 size-[30rem] rounded-full opacity-30 blur-3xl" style={{ background: 'radial-gradient(circle, rgba(56,189,248,0.22) 0%, transparent 65%)' }} />
            </div>
            <div className="relative flex items-center gap-2.5 text-[10px] font-medium uppercase tracking-[0.22em] text-white/45">
              <span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-[#8FE3D3] opacity-40" /><span className="relative inline-flex size-2 rounded-full bg-[#8FE3D3]" /></span>
              Clínica dental · Santa Cruz
            </div>
            <div className="relative mt-auto pt-16">
              <h2 className="max-w-[19ch] text-[2.3rem] font-medium leading-[1.12] tracking-[-0.04em] text-white">Una agenda más tranquila. <span className="text-[#8FE3D3]">Una sonrisa más sana.</span></h2>
              <p className="mt-4 max-w-[44ch] text-[13px] leading-relaxed text-white/50">Gestiona citas y atención del equipo en un solo lugar, con acceso según tu rol.</p>
            </div>
            <div className="relative mt-8 space-y-4 border-t border-white/[0.08] pt-7">
              <Beneficio icono={<IconoCalendario className="size-4" />} titulo="Agenda organizada" texto="Citas y disponibilidad visibles para el equipo." />
              <Beneficio icono={<IconoEscudo className="size-4" />} titulo="Acceso por roles" texto="Pacientes, recepción, profesionales y administración." />
              <Beneficio icono={<IconoSobre className="size-4" />} titulo="Datos de contacto claros" texto="La recepción identifica a cada paciente por su celular y su nombre." />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
