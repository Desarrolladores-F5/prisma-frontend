
'use client';

import {
  useEffect,
  useState,
  type FormEvent,
} from 'react';

interface AdministradorExterno {
  id: number;
  vinculacionId: number;
  empresaId: number;
  rut: string;
  nombre: string;
  apellido: string;
  correo: string;
  telefono: string | null;
  rolId: number;
  perfil: 'administrador_externo';
  usuarioActivo: boolean | number;
  vinculacionActiva: boolean | number;
  fechaCreacion: string | null;
}

interface ResultadoConsulta {
  empresaId: number;
  administradores: AdministradorExterno[];
}

interface Props {
  empresaId: number;
  empresaNombre: string;
}

interface FormularioAdministrador {
  rut: string;
  nombre: string;
  apellido: string;
  correo: string;
  telefono: string;
  contrasena: string;
  confirmarContrasena: string;
}

const formularioInicial: FormularioAdministrador = {
  rut: '',
  nombre: '',
  apellido: '',
  correo: '',
  telefono: '',
  contrasena: '',
  confirmarContrasena: '',
};

function obtenerConfiguracionApi(): {
  apiUrl: string;
  token: string;
} {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL
    ?.replace(/\/+$/, '');

  if (!apiUrl) {
    throw new Error(
      'La URL del backend no está configurada.'
    );
  }

  const token = localStorage.getItem('token');

  if (!token) {
    throw new Error(
      'Debes iniciar sesión como administrador.'
    );
  }

  return { apiUrl, token };
}

async function verificarRespuesta(
  respuesta: Response,
  mensajeAlternativo: string
): Promise<void> {
  if (respuesta.status === 401) {
    throw new Error(
      'Tu sesión expiró. Vuelve a iniciar sesión.'
    );
  }

  if (!respuesta.ok) {
    const datos: unknown = await respuesta.json()
      .catch(() => null);

    const mensaje =
      typeof datos === 'object' &&
      datos !== null &&
      'mensaje' in datos &&
      typeof datos.mensaje === 'string'
        ? datos.mensaje
        : `${mensajeAlternativo} (HTTP ${respuesta.status}).`;

    throw new Error(mensaje);
  }
}

export default function AdministradoresExternos({
  empresaId,
  empresaNombre,
}: Props) {
  const [
    administradores,
    setAdministradores,
  ] = useState<AdministradorExterno[]>([]);

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [actualizacion, setActualizacion] = useState(0);

  const [
    mostrarFormulario,
    setMostrarFormulario,
  ] = useState(false);

  const [
    formulario,
    setFormulario,
  ] = useState<FormularioAdministrador>(
    formularioInicial
  );

  const [guardando, setGuardando] = useState(false);
  const [errorRegistro, setErrorRegistro] = useState('');
  const [avisoRegistro, setAvisoRegistro] = useState('');

  useEffect(() => {
    const controlador = new AbortController();

    async function cargarAdministradores() {
      setCargando(true);
      setError('');
      setAdministradores([]);

      try {
        if (
          !Number.isSafeInteger(empresaId) ||
          empresaId <= 0
        ) {
          throw new Error('Empresa inválida.');
        }

        const { apiUrl, token } =
          obtenerConfiguracionApi();

        const respuesta = await fetch(
          `${apiUrl}/api/empresas-externas/administradores/${empresaId}`,
          {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: 'application/json',
            },
            cache: 'no-store',
            signal: controlador.signal,
          }
        );

        await verificarRespuesta(
          respuesta,
          'No fue posible consultar administradores'
        );

        const datos: ResultadoConsulta =
          await respuesta.json();

        if (
          datos.empresaId !== empresaId ||
          !Array.isArray(datos.administradores)
        ) {
          throw new Error(
            'El servidor devolvió un listado inválido.'
          );
        }

        if (!controlador.signal.aborted) {
          setAdministradores(datos.administradores);
        }
      } catch (err: unknown) {
        if (!controlador.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : 'No fue posible cargar los administradores externos.'
          );
        }
      } finally {
        if (!controlador.signal.aborted) {
          setCargando(false);
        }
      }
    }

    void cargarAdministradores();

    return () => controlador.abort();
  }, [empresaId, actualizacion]);

  function actualizarCampo(
    campo: keyof FormularioAdministrador,
    valor: string
  ) {
    setFormulario(actual => ({
      ...actual,
      [campo]: valor,
    }));

    setErrorRegistro('');
  }

  function cerrarFormulario() {
    if (guardando) return;

    setMostrarFormulario(false);
    setFormulario({ ...formularioInicial });
    setErrorRegistro('');
  }

  async function registrarAdministrador(
    evento: FormEvent<HTMLFormElement>
  ) {
    evento.preventDefault();

    if (guardando) return;

    setErrorRegistro('');
    setAvisoRegistro('');

    if (
      !Number.isSafeInteger(empresaId) ||
      empresaId <= 0
    ) {
      setErrorRegistro('Empresa inválida.');
      return;
    }

    const rut = formulario.rut.trim();
    const nombre = formulario.nombre.trim();
    const apellido = formulario.apellido.trim();
    const correo = formulario.correo.trim().toLowerCase();
    const telefono = formulario.telefono.trim();

    const contrasena = formulario.contrasena;
    const confirmar = formulario.confirmarContrasena;

    if (
      !rut ||
      !nombre ||
      !apellido ||
      !correo ||
      !contrasena
    ) {
      setErrorRegistro(
        'Completa todos los campos obligatorios.'
      );
      return;
    }

    if (
      rut.length > 30 ||
      nombre.length > 150 ||
      apellido.length > 150 ||
      correo.length > 254 ||
      telefono.length > 50
    ) {
      setErrorRegistro(
        'Uno o más campos superan la longitud permitida.'
      );
      return;
    }

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)
    ) {
      setErrorRegistro(
        'Ingresa un correo electrónico válido.'
      );
      return;
    }

    if (contrasena.length < 12) {
      setErrorRegistro(
        'La contraseña debe tener al menos 12 caracteres.'
      );
      return;
    }

    if (contrasena.length > 1024) {
      setErrorRegistro(
        'La contraseña supera la longitud permitida.'
      );
      return;
    }

    if (contrasena !== confirmar) {
      setErrorRegistro(
        'Las contraseñas no coinciden.'
      );
      return;
    }

    setGuardando(true);

    try {
      const { apiUrl, token } =
        obtenerConfiguracionApi();

      const respuesta = await fetch(
        `${apiUrl}/api/empresas-externas/administradores`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contratistaEmpresaId: empresaId,
            rut,
            nombre,
            apellido,
            correo,
            contraseña: contrasena,
            ...(telefono ? { telefono } : {}),
          }),
        }
      );

      await verificarRespuesta(
        respuesta,
        'No fue posible registrar el administrador externo'
      );

      if (respuesta.status !== 201) {
        throw new Error(
          'No se confirmó el registro. Actualiza el listado antes de intentar nuevamente.'
        );
      }

      const datos: unknown = await respuesta.json();

      if (
        typeof datos !== 'object' ||
        datos === null ||
        !('usuarioId' in datos) ||
        typeof datos.usuarioId !== 'number' ||
        !('empresaId' in datos) ||
        datos.empresaId !== empresaId ||
        !('rolId' in datos) ||
        datos.rolId !== 4 ||
        !('perfil' in datos) ||
        datos.perfil !== 'administrador_externo'
      ) {
        throw new Error(
          'El servidor confirmó una respuesta inesperada. Actualiza el listado para comprobar el registro.'
        );
      }

      setFormulario({ ...formularioInicial });
      setMostrarFormulario(false);

      setAvisoRegistro(
        `Administrador externo ${nombre} ${apellido} registrado correctamente.`
      );

      setActualizacion(valor => valor + 1);
    } catch (err: unknown) {
      setErrorRegistro(
        err instanceof Error
          ? err.message
          : 'No fue posible registrar el administrador externo.'
      );
    } finally {
      setGuardando(false);
    }
  }

  return (
    <section className="mt-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-900">
            Administradores externos
          </h2>

          <p className="mt-1 text-sm text-gray-600">
            Empresa: {empresaNombre}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={cargando || guardando}
            onClick={() => {
              setAvisoRegistro('');
              setActualizacion(valor => valor + 1);
            }}
            className="rounded border border-blue-700 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-50"
          >
            Actualizar listado
          </button>

          <button
            type="button"
            disabled={guardando}
            onClick={() => {
              if (mostrarFormulario) {
                cerrarFormulario();
              } else {
                setFormulario({
                  ...formularioInicial,
                });

                setErrorRegistro('');
                setAvisoRegistro('');
                setMostrarFormulario(true);
              }
            }}
            className="rounded bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
          >
            {mostrarFormulario
              ? 'Cancelar registro'
              : '+ Crear administrador'}
          </button>
        </div>
      </div>

      {avisoRegistro && (
        <div
          role="status"
          className="mt-4 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800"
        >
          {avisoRegistro}
        </div>
      )}

      {mostrarFormulario && (
        <form
          onSubmit={evento =>
            void registrarAdministrador(evento)
          }
          className="mt-5 space-y-4 rounded-xl border border-blue-200 bg-blue-50 p-5"
        >
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              Registrar administrador externo
            </h3>

            <p className="mt-1 text-sm text-gray-600">
              El usuario quedará vinculado a{' '}
              <strong>{empresaNombre}</strong>.
              Su rol será administrador externo.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <label className="block text-sm font-medium text-gray-800">
              RUT *
              <input
                required
                maxLength={30}
                value={formulario.rut}
                disabled={guardando}
                onChange={evento =>
                  actualizarCampo(
                    'rut',
                    evento.target.value
                  )
                }
                placeholder="12345678-9"
                className="mt-1 block w-full rounded border border-gray-300 bg-white p-2"
              />
            </label>

            <label className="block text-sm font-medium text-gray-800">
              Nombre *
              <input
                required
                maxLength={150}
                value={formulario.nombre}
                disabled={guardando}
                onChange={evento =>
                  actualizarCampo(
                    'nombre',
                    evento.target.value
                  )
                }
                className="mt-1 block w-full rounded border border-gray-300 bg-white p-2"
              />
            </label>

            <label className="block text-sm font-medium text-gray-800">
              Apellido *
              <input
                required
                maxLength={150}
                value={formulario.apellido}
                disabled={guardando}
                onChange={evento =>
                  actualizarCampo(
                    'apellido',
                    evento.target.value
                  )
                }
                className="mt-1 block w-full rounded border border-gray-300 bg-white p-2"
              />
            </label>

            <label className="block text-sm font-medium text-gray-800">
              Correo electrónico *
              <input
                required
                type="email"
                maxLength={254}
                value={formulario.correo}
                disabled={guardando}
                autoComplete="off"
                onChange={evento =>
                  actualizarCampo(
                    'correo',
                    evento.target.value
                  )
                }
                className="mt-1 block w-full rounded border border-gray-300 bg-white p-2"
              />
            </label>

            <label className="block text-sm font-medium text-gray-800">
              Teléfono (opcional)
              <input
                type="tel"
                maxLength={50}
                value={formulario.telefono}
                disabled={guardando}
                onChange={evento =>
                  actualizarCampo(
                    'telefono',
                    evento.target.value
                  )
                }
                className="mt-1 block w-full rounded border border-gray-300 bg-white p-2"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <label className="block text-sm font-medium text-gray-800">
              Contraseña inicial *
              <input
                required
                type="password"
                minLength={12}
                maxLength={1024}
                value={formulario.contrasena}
                disabled={guardando}
                autoComplete="new-password"
                onChange={evento =>
                  actualizarCampo(
                    'contrasena',
                    evento.target.value
                  )
                }
                className="mt-1 block w-full rounded border border-gray-300 bg-white p-2"
              />
            </label>

            <label className="block text-sm font-medium text-gray-800">
              Confirmar contraseña *
              <input
                required
                type="password"
                minLength={12}
                maxLength={1024}
                value={formulario.confirmarContrasena}
                disabled={guardando}
                autoComplete="new-password"
                onChange={evento =>
                  actualizarCampo(
                    'confirmarContrasena',
                    evento.target.value
                  )
                }
                className="mt-1 block w-full rounded border border-gray-300 bg-white p-2"
              />
            </label>
          </div>

          <p className="text-xs text-gray-600">
            La contraseña debe contener al menos 12 caracteres.
            El sistema asignará automáticamente el rol 4.
          </p>

          {errorRegistro && (
            <p
              role="alert"
              className="rounded-lg bg-red-50 p-3 text-sm text-red-800"
            >
              {errorRegistro}
            </p>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={guardando}
              className="rounded bg-green-700 px-5 py-2 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-50"
            >
              {guardando
                ? 'Registrando…'
                : 'Guardar administrador'}
            </button>

            <button
              type="button"
              disabled={guardando}
              onClick={cerrarFormulario}
              className="rounded border border-gray-300 bg-white px-5 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {cargando && (
        <p
          role="status"
          className="mt-4 text-gray-600"
        >
          Cargando administradores externos…
        </p>
      )}

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-lg bg-red-50 p-4 text-sm text-red-800"
        >
          {error}
        </div>
      )}

      {!cargando &&
        !error &&
        administradores.length === 0 && (
          <p className="mt-4 rounded-lg bg-gray-50 p-4 text-gray-600">
            Esta empresa todavía no tiene administradores externos registrados.
          </p>
        )}

      {!cargando &&
        !error &&
        administradores.length > 0 && (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full border text-sm">
              <thead>
                <tr className="bg-gray-100 text-left">
                  <th className="p-3">Nombre</th>
                  <th className="p-3">RUT</th>
                  <th className="p-3">Correo</th>
                  <th className="p-3">Teléfono</th>
                  <th className="p-3">Estado</th>
                </tr>
              </thead>

              <tbody>
                {administradores.map(administrador => {
                  const activo =
                    Boolean(
                      administrador.usuarioActivo
                    ) &&
                    Boolean(
                      administrador.vinculacionActiva
                    );

                  return (
                    <tr
                      key={
                        administrador.vinculacionId
                      }
                      className="border-b hover:bg-gray-50"
                    >
                      <td className="p-3 font-medium">
                        {administrador.nombre}{' '}
                        {administrador.apellido}
                      </td>

                      <td className="p-3">
                        {administrador.rut}
                      </td>

                      <td className="p-3">
                        {administrador.correo}
                      </td>

                      <td className="p-3">
                        {administrador.telefono ||
                          '—'}
                      </td>

                      <td className="p-3">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            activo
                              ? 'bg-green-100 text-green-800'
                              : 'bg-gray-200 text-gray-700'
                          }`}
                        >
                          {activo
                            ? 'Activo'
                            : 'Inactivo'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <p className="mt-3 text-sm text-gray-500">
              Total de administradores externos:{' '}
              {administradores.length}
            </p>
          </div>
        )}
    </section>
  );
}
