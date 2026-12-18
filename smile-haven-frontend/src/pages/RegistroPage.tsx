import { useRef, useState, type FormEvent, type ReactNode } from 'react';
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
  IconoUsuario,
} from '../components/icons';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { Field } from '../components/ui/Field';
import { erroresDeCampos, mensajeDeError, type ErroresDeCampos } from '../lib/errors';
import {
  CELULAR_BOLIVIA_DIGITOS,
  MENSAJES_CELULAR,
  normalizarCelularEntrada,
  normalizarCorreo,
  requisitosContrasena,
  validarCelular,
  validarConfirmacion,
  validarContrasena,
  validarCorreo,
  validarNombre,
} from '../lib/validacionRegistro';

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

type Campo = 'nombre' | 'apellido' | 'celular' | 'correo' | 'contrasena' | 'confirmacion';

export function RegistroPage() {
  const { registrar } = useAuth();

  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [celular, setCelular] = useState('');
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [verContrasena, setVerContrasena] = useState(false);
  const [verConfirmacion, setVerConfirmacion] = useState(false);
  const [tocado, setTocado] = useState<Record<Campo, boolean>>({ nombre: false, apellido: false, celular: false, correo: false, contrasena: false, confirmacion: false });
  const [erroresServidor, setErroresServidor] = useState<ErroresDeCampos>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const refs = {
    nombre: useRef<HTMLInputElement>(null),
    apellido: useRef<HTMLInputElement>(null),
    celular: useRef<HTMLInputElement>(null),
    correo: useRef<HTMLInputElement>(null),
    contrasena: useRef<HTMLInputElement>(null),
    confirmacion: useRef<HTMLInputElement>(null),
  };

  const erroresCliente: Record<Campo, string | null> = {
    nombre: validarNombre(nombre, 'nombre'),
    apellido: validarNombre(apellido, 'apellido'),
    celular: validarCelular(celular),
    correo: validarCorreo(correo),
    contrasena: validarContrasena(contrasena),
    confirmacion: validarConfirmacion(contrasena, confirmacion),
  };

  function errorVisible(campo: Campo): string | undefined {
    if (!tocado[campo]) return undefined;
    const cliente = erroresCliente[campo];
    if (cliente) return cliente;
    const servidor = erroresServidor[campo as keyof ErroresDeCampos];
    return servidor ?? undefined;
  }

  function marcarTocado(campo: Campo) {
    setTocado((p) => (p[campo] ? p : { ...p, [campo]: true }));
  }

  function limpiarServidor(campo: keyof ErroresDeCampos) {
    setErroresServidor((prev) => (prev[campo] ? { ...prev, [campo]: undefined } : prev));
    if (errorGeneral) setErrorGeneral(null);
  }

  function alCambiarContrasena(valor: string) {
    setContrasena(valor);
    limpiarServidor('contrasena');
    // Si la confirmación ya se tocó, se revalida en vivo por el render (comparación usa el nuevo valor).
  }

  async function alEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (enviando) return;
    setErrorGeneral(null);

    // Marcar todo como tocado para mostrar errores.
    setTocado({ nombre: true, apellido: true, celular: true, correo: true, contrasena: true, confirmacion: true });

    const orden: Campo[] = ['nombre', 'apellido', 'celular', 'correo', 'contrasena', 'confirmacion'];
    const primeroInvalido = orden.find((c) => erroresCliente[c]);
    if (primeroInvalido) {
      refs[primeroInvalido].current?.focus();
      return;
    }

    setEnviando(true);
    try {
      await registrar({
        nombre: nombre.trim().replace(/\s+/g, ' '),
        apellido: apellido.trim().replace(/\s+/g, ' '),
        celular: `+591${normalizarCelularEntrada(celular)}`,
        correo: normalizarCorreo(correo),
        contrasena,
      });
    } catch (error) {
      const porCampo = erroresDeCampos(error);
      if (porCampo) {
        setErroresServidor(porCampo);
        const primeroServidor = orden.find((c) => porCampo[c as keyof ErroresDeCampos]);
        if (primeroServidor) refs[primeroServidor].current?.focus();
      } else {
        setErrorGeneral(mensajeDeError(error));
      }
    } finally {
      setEnviando(false);
    }
  }

  const reqs = requisitosContrasena(contrasena);
  const celularLocal = normalizarCelularEntrada(celular);

  return (
    <div className="relative flex min-h-dvh flex-col">
      <Backdrop />
      <div className="mx-auto grid w-full max-w-[1440px] flex-1 lg:grid-cols-[1.02fr_0.98fr]">
        <main className="flex flex-col px-5 py-6 sm:px-8 lg:px-12 xl:px-16">
          <header className="flex items-center justify-between gap-3">
            <Brand />
            <div className="flex items-center gap-1.5">
              <ThemeToggle />
              <Link to="/" className="inline-flex h-9 items-center rounded-lg px-3 text-[12.5px] font-medium text-muted transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                Ya tengo cuenta
              </Link>
            </div>
          </header>

          <div className="flex flex-1 items-center justify-center py-10 sm:py-14">
            <div className="w-full max-w-[440px] animate-aparecer">
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface/70 px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-muted backdrop-blur">
                <span className="size-1.5 rounded-full bg-primary" />
                Cuenta de paciente
              </div>

              <h1 className="mt-5 text-[2rem] font-semibold leading-[1.1] tracking-[-0.035em] text-foreground sm:text-[2.15rem]">Crea tu cuenta</h1>
              <p className="mt-3 text-[14px] leading-relaxed text-muted">
                Registra tus datos para que recepción pueda identificarte por tu celular cuando pidas una cita.
              </p>

              <form onSubmit={alEnviar} noValidate className="mt-8 space-y-5">
                {errorGeneral && <Alert>{errorGeneral}</Alert>}

                <div className="grid gap-5 sm:grid-cols-2">
                  <Field
                    ref={refs.nombre}
                    id="nombre"
                    etiqueta="Nombre(s)"
                    autoComplete="given-name"
                    autoFocus={ENFOQUE_INICIAL}
                    placeholder="María Fernanda"
                    icono={<IconoUsuario className="size-4" />}
                    value={nombre}
                    onBlur={() => marcarTocado('nombre')}
                    onChange={(e) => { setNombre(e.target.value); limpiarServidor('nombre'); }}
                    error={errorVisible('nombre')}
                  />
                  <Field
                    ref={refs.apellido}
                    id="apellido"
                    etiqueta="Apellido(s)"
                    autoComplete="family-name"
                    placeholder="López Rivera"
                    icono={<IconoUsuario className="size-4" />}
                    value={apellido}
                    onBlur={() => marcarTocado('apellido')}
                    onChange={(e) => { setApellido(e.target.value); limpiarServidor('apellido'); }}
                    error={errorVisible('apellido')}
                  />
                </div>

                <Field
                  ref={refs.celular}
                  id="celular"
                  etiqueta="Celular"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  placeholder="71234567"
                  prefijo="+591"
                  maxLength={8}
                  value={celular}
                  onBlur={() => marcarTocado('celular')}
                  onChange={(e) => { setCelular(normalizarCelularEntrada(e.target.value)); limpiarServidor('celular'); }}
                  error={errorVisible('celular')}
                  ayuda={<span className="flex items-center justify-between gap-2"><span>{MENSAJES_CELULAR.ayuda}</span><span className="tabular-nums">{celularLocal.length}/{CELULAR_BOLIVIA_DIGITOS}</span></span>}
                />

                <Field
                  ref={refs.correo}
                  id="correo-registro"
                  etiqueta="Correo electrónico"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="tu@correo.com"
                  icono={<IconoSobre className="size-4" />}
                  value={correo}
                  onBlur={() => marcarTocado('correo')}
                  onChange={(e) => { setCorreo(e.target.value); limpiarServidor('correo'); }}
                  error={errorVisible('correo')}
                />

                <div className="grid gap-5 sm:grid-cols-2">
                  <Field
                    ref={refs.contrasena}
                    id="contrasena-registro"
                    etiqueta="Contraseña"
                    type={verContrasena ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Mínimo 8 caracteres"
                    icono={<IconoCandado className="size-4" />}
                    value={contrasena}
                    onBlur={() => marcarTocado('contrasena')}
                    onChange={(e) => alCambiarContrasena(e.target.value)}
                    error={errorVisible('contrasena')}
                    accion={
                      <button type="button" onClick={() => setVerContrasena((v) => !v)} aria-label={verContrasena ? 'Ocultar contraseña' : 'Mostrar contraseña'} aria-pressed={verContrasena} className="flex size-7 items-center justify-center rounded-md text-subtle transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40">
                        {verContrasena ? <IconoOjoCerrado className="size-4" /> : <IconoOjo className="size-4" />}
                      </button>
                    }
                    pie={
                      <ul className="mt-2 space-y-1 text-[11px]" aria-label="Requisitos de la contraseña">
                        {reqs.map((r) => (
                          <li key={r.codigo} className={r.cumple ? 'text-emerald-700 dark:text-emerald-300' : 'text-subtle'}>
                            <span aria-hidden="true" className="mr-1.5">{r.cumple ? '?' : '?'}</span>{r.etiqueta}
                          </li>
                        ))}
                      </ul>
                    }
                  />

                  <Field
                    ref={refs.confirmacion}
                    id="confirmacion"
                    etiqueta="Confirmar contraseña"
                    type={verConfirmacion ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Escribe la contraseña otra vez"
                    icono={<IconoCandado className="size-4" />}
                    value={confirmacion}
                    onBlur={() => marcarTocado('confirmacion')}
                    onChange={(e) => { setConfirmacion(e.target.value); }}
                    error={errorVisible('confirmacion')}
                    accion={
                      <button type="button" onClick={() => setVerConfirmacion((v) => !v)} aria-label={verConfirmacion ? 'Ocultar confirmación de contraseña' : 'Mostrar confirmación de contraseña'} aria-pressed={verConfirmacion} className="flex size-7 items-center justify-center rounded-md text-subtle transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40">
                        {verConfirmacion ? <IconoOjoCerrado className="size-4" /> : <IconoOjo className="size-4" />}
                      </button>
                    }
                  />
                </div>

                <Button type="submit" cargando={enviando} className="group mt-1 w-full">
                  {enviando ? 'Creando cuenta?' : 'Crear cuenta'}
                  {!enviando && <IconoFlechaDerecha className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />}
                </Button>
              </form>

              <p className="mt-4 text-center text-[11.5px] leading-relaxed text-subtle">
                Al crear tu cuenta aceptas que la clínica use tus datos para gestionar tus citas.
              </p>
            </div>
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-subtle">
            <span>© 2026 Smile Haven Dental</span>
            <span className="hidden sm:inline">Santa Cruz, Bolivia</span>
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
              Tu sonrisa, en buenas manos
            </div>
            <div className="relative mt-auto pt-16">
              <h2 className="max-w-[18ch] text-[2.3rem] font-medium leading-[1.12] tracking-[-0.04em] text-white">Menos espera. <span className="text-[#8FE3D3]">Más tiempo para cuidarte.</span></h2>
              <p className="mt-4 max-w-[44ch] text-[13px] leading-relaxed text-white/50">Con tu cuenta, recepción puede encontrarte por tu celular y reservar tu próxima visita sin repetir tus datos.</p>
            </div>
            <div className="relative mt-8 space-y-4 border-t border-white/[0.08] pt-7">
              <Beneficio icono={<IconoCalendario className="size-4" />} titulo="Citas con horario claro" texto="Tu reserva queda registrada con hora de llegada y atención." />
              <Beneficio icono={<IconoEscudo className="size-4" />} titulo="Datos protegidos" texto="Tu contraseña se guarda cifrada y el acceso a tu cuenta es personal." />
              <Beneficio icono={<IconoUsuario className="size-4" />} titulo="Un solo registro" texto="Tu nombre y celular quedan listos para futuras visitas." />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
