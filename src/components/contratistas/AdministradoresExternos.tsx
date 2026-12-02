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

interface FormularioRegistro {
  rut: string;
  nombre: string;
  apellido: string;
  correo: string;
  telefono: string;
  contrasena: string;
  confirmarContrasena: string;
}

interface FormularioEdicion {
  nombre: string;
  apellido: string;
  correo: string;
  telefono: string;
}

interface ConfirmacionEstado {
  administrador: AdministradorExterno;
  nuevoEstado: boolean;
}

const registroInicial: FormularioRegistro = {
  rut: '',
  nombre: '',
  apellido: '',
  correo: '',
  telefono: '',
  contrasena: '',
  confirmarContrasena: '',
};

const edicionInicial: FormularioEdicion = {
  nombre: '',
  apellido: '',
  correo: '',
  telefono: '',
};

function configuracionApi(): {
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
    const datos: unknown = await respuesta
      .json()
      .catch(() => null);

    if (
      typeof datos === 'object' &&
      datos !== null &&
      'mensaje' in datos &&
      typeof datos.mensaje === 'string'
    ) {
      throw new Error(datos.mensaje);
    }

    throw new Error(
      `${mensajeAlternativo} (HTTP ${respuesta.status}).`
    );
  }
}

function validarDatosPersonales(
  datos: FormularioEdicion
): FormularioEdicion {
  const nombre = datos.nombre.trim();
  const apellido = datos.apellido.trim();
  const correo = datos.correo.trim().toLowerCase();
  const telefono = datos.telefono.trim();

  if (!nombre || !apellido || !correo) {
    throw new Error(
      'Nombre, apellido y correo son obligatorios.'
    );
  }

  if (
    nombre.length > 150 ||
    apellido.length > 150 ||
    correo.length > 254 ||
    telefono.length > 50
  ) {
    throw new Error(
      'Uno o más campos superan la longitud permitida.'
    );
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
    throw new Error(
      'Ingresa un correo electrónico válido.'
    );
  }

  return {
    nombre,
    apellido,
    correo,
    telefono,
  };
}

function esActivo(
  valor: boolean | number
): boolean {
  return valor === true || valor === 1;
}

function administradorActivo(
  administrador: AdministradorExterno
): boolean {
  return (
    esActivo(administrador.usuarioActivo) &&
    esActivo(administrador.vinculacionActiva)
  );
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
    mostrarRegistro,
    setMostrarRegistro,
  ] = useState(false);

  const [registro, setRegistro] =
    useState<FormularioRegistro>({
      ...registroInicial,
    });

  const [
    guardandoRegistro,
    setGuardandoRegistro,
  ] = useState(false);

  const [errorRegistro, setErrorRegistro] =
    useState('');

  const [aviso, setAviso] = useState('');

  const [
    administradorEnEdicion,
    setAdministradorEnEdicion,
  ] = useState<AdministradorExterno | null>(null);

  const [edicion, setEdicion] =
    useState<FormularioEdicion>({
      ...edicionInicial,
    });

  const [
    guardandoEdicion,
    setGuardandoEdicion,
  ] = useState(false);

  const [errorEdicion, setErrorEdicion] =
    useState('');

  const [
    confirmacionEstado,
    setConfirmacionEstado,
  ] = useState<ConfirmacionEstado | null>(null);

  const [
    guardandoEstado,
    setGuardandoEstado,
  ] = useState(false);

  const [errorEstado, setErrorEstado] =
    useState('');

  const ocupado =
    guardandoRegistro ||
    guardandoEdicion ||
    guardandoEstado;

  useEffect(() => {
    const controlador = new AbortController();

    async function cargar() {
      setCargando(true);
      setError('');

      try {
        if (
          !Number.isSafeInteger(empresaId) ||
          empresaId <= 0
        ) {
          throw new Error('Empresa inválida.');
        }

        const { apiUrl, token } =
          configuracionApi();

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
          Number(datos.empresaId) !== empresaId ||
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
              : 'No fue posible cargar administradores.'
          );
        }
      } finally {
        if (!controlador.signal.aborted) {
          setCargando(false);
        }
      }
    }

    void cargar();

    return () => controlador.abort();
  }, [empresaId, actualizacion]);

  function actualizarRegistro(
    campo: keyof FormularioRegistro,
    valor: string
  ) {
    setRegistro(actual => ({
      ...actual,
      [campo]: valor,
    }));

    setErrorRegistro('');
  }

  function cerrarRegistro() {
    if (ocupado) return;

    setMostrarRegistro(false);
    setRegistro({ ...registroInicial });
    setErrorRegistro('');
  }

  function abrirRegistro() {
    if (ocupado) return;

    setAdministradorEnEdicion(null);
    setConfirmacionEstado(null);
    setErrorEdicion('');
    setErrorEstado('');
    setAviso('');

    setRegistro({ ...registroInicial });
    setErrorRegistro('');
    setMostrarRegistro(true);
  }

  async function registrar(
    evento: FormEvent<HTMLFormElement>
  ) {
    evento.preventDefault();

    if (ocupado) return;

    setErrorRegistro('');
    setAviso('');

    try {
      if (
        !Number.isSafeInteger(empresaId) ||
        empresaId <= 0
      ) {
        throw new Error('Empresa inválida.');
      }

      const datos = validarDatosPersonales({
        nombre: registro.nombre,
        apellido: registro.apellido,
        correo: registro.correo,
        telefono: registro.telefono,
      });

      const rut = registro.rut.trim();

      if (!rut || rut.length > 30) {
        throw new Error('Ingresa un RUT válido.');
      }

      if (
        registro.contrasena.length < 12 ||
        registro.contrasena.length > 1024
      ) {
        throw new Error(
          'La contraseña debe tener entre 12 y 1024 caracteres.'
        );
      }

      if (
        registro.contrasena !==
        registro.confirmarContrasena
      ) {
        throw new Error(
          'Las contraseñas no coinciden.'
        );
      }

      setGuardandoRegistro(true);

      const { apiUrl, token } =
        configuracionApi();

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
            nombre: datos.nombre,
            apellido: datos.apellido,
            correo: datos.correo,
            contraseña: registro.contrasena,
            ...(datos.telefono
              ? { telefono: datos.telefono }
              : {}),
          }),
        }
      );

      await verificarRespuesta(
        respuesta,
        'No fue posible registrar el administrador'
      );

      if (respuesta.status !== 201) {
        throw new Error(
          'No se confirmó el registro. Actualiza el listado antes de reintentar.'
        );
      }

      const resultado: unknown =
        await respuesta.json();

      if (
        typeof resultado !== 'object' ||
        resultado === null ||
        !('usuarioId' in resultado) ||
        typeof resultado.usuarioId !== 'number' ||
        !Number.isSafeInteger(resultado.usuarioId) ||
        !('empresaId' in resultado) ||
        resultado.empresaId !== empresaId ||
        !('rolId' in resultado) ||
        resultado.rolId !== 4 ||
        !('perfil' in resultado) ||
        resultado.perfil !== 'administrador_externo'
      ) {
        throw new Error(
          'Respuesta inesperada del servidor. Actualiza el listado antes de reintentar.'
        );
      }

      setRegistro({ ...registroInicial });
      setMostrarRegistro(false);

      setAviso(
        `Administrador ${datos.nombre} ${datos.apellido} registrado correctamente.`
      );

      setActualizacion(valor => valor + 1);
    } catch (err: unknown) {
      setErrorRegistro(
        err instanceof Error
          ? err.message
          : 'No fue posible registrar el administrador.'
      );
    } finally {
      setGuardandoRegistro(false);
    }
  }

  function abrirEdicion(
    administrador: AdministradorExterno
  ) {
    if (ocupado) return;

    setMostrarRegistro(false);
    setRegistro({ ...registroInicial });
    setErrorRegistro('');

    setConfirmacionEstado(null);
    setErrorEstado('');
    setAviso('');

    setAdministradorEnEdicion(administrador);

    setEdicion({
      nombre: administrador.nombre,
      apellido: administrador.apellido,
      correo: administrador.correo,
      telefono: administrador.telefono ?? '',
    });

    setErrorEdicion('');
  }

  function cerrarEdicion() {
    if (ocupado) return;

    setAdministradorEnEdicion(null);
    setEdicion({ ...edicionInicial });
    setErrorEdicion('');
  }

  async function guardarEdicion(
    evento: FormEvent<HTMLFormElement>
  ) {
    evento.preventDefault();

    if (ocupado || !administradorEnEdicion) {
      return;
    }

    setErrorEdicion('');
    setAviso('');

    try {
      if (
        !Number.isSafeInteger(empresaId) ||
        empresaId <= 0 ||
        !Number.isSafeInteger(administradorEnEdicion.id) ||
        administradorEnEdicion.id <= 0
      ) {
        throw new Error(
          'Identificadores de edición inválidos.'
        );
      }

      const datos = validarDatosPersonales(edicion);

      setGuardandoEdicion(true);

      const { apiUrl, token } =
        configuracionApi();

      const respuesta = await fetch(
        `${apiUrl}/api/empresas-externas/administradores/${empresaId}/${administradorEnEdicion.id}`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            nombre: datos.nombre,
            apellido: datos.apellido,
            correo: datos.correo,
            telefono: datos.telefono || null,
          }),
        }
      );

      await verificarRespuesta(
        respuesta,
        'No fue posible editar el administrador'
      );

      const resultado: unknown =
        await respuesta.json();

      if (
        typeof resultado !== 'object' ||
        resultado === null ||
        !('administrador' in resultado) ||
        typeof resultado.administrador !== 'object' ||
        resultado.administrador === null
      ) {
        throw new Error(
          'Respuesta inesperada. Actualiza el listado para comprobar los cambios.'
        );
      }

      const administrador =
        resultado.administrador as Record<string, unknown>;

      if (
        administrador.usuarioId !== administradorEnEdicion.id ||
        administrador.empresaId !== empresaId ||
        administrador.rolId !== 4 ||
        administrador.perfil !== 'administrador_externo'
      ) {
        throw new Error(
          'No se pudo verificar la confirmación. Actualiza el listado antes de reintentar.'
        );
      }

      setAdministradorEnEdicion(null);
      setEdicion({ ...edicionInicial });

      setAviso(
        'Administrador externo actualizado correctamente.'
      );

      setActualizacion(valor => valor + 1);
    } catch (err: unknown) {
      setErrorEdicion(
        err instanceof Error
          ? err.message
          : 'No fue posible editar el administrador.'
      );
    } finally {
      setGuardandoEdicion(false);
    }
  }

  function solicitarCambioEstado(
    administrador: AdministradorExterno
  ) {
    if (ocupado) return;

    // La acción se refiere exclusivamente a la
    // vinculación, nunca a la cuenta global.
    const nuevoEstado = !esActivo(
      administrador.vinculacionActiva
    );

    // No permitir reactivar mediante la interfaz
    // una vinculación de una cuenta global inactiva.
    if (
      nuevoEstado &&
      !esActivo(administrador.usuarioActivo)
    ) {
      setErrorEstado(
        'La cuenta global está inactiva. No es posible reactivar esta vinculación.'
      );

      setConfirmacionEstado(null);
      return;
    }

    setMostrarRegistro(false);
    setRegistro({ ...registroInicial });
    setErrorRegistro('');

    setAdministradorEnEdicion(null);
    setEdicion({ ...edicionInicial });
    setErrorEdicion('');

    setAviso('');
    setErrorEstado('');

    setConfirmacionEstado({
      administrador,
      nuevoEstado,
    });
  }

  function cancelarCambioEstado() {
    if (ocupado) return;

    setConfirmacionEstado(null);
    setErrorEstado('');
  }

  async function confirmarCambioEstado() {
    if (ocupado || !confirmacionEstado) {
      return;
    }

    const {
      administrador,
      nuevoEstado,
    } = confirmacionEstado;

    setErrorEstado('');
    setAviso('');

    try {
      if (
        !Number.isSafeInteger(empresaId) ||
        empresaId <= 0 ||
        !Number.isSafeInteger(administrador.id) ||
        administrador.id <= 0
      ) {
        throw new Error(
          'Identificadores de cambio de estado inválidos.'
        );
      }

      setGuardandoEstado(true);

      const { apiUrl, token } =
        configuracionApi();

      const respuesta = await fetch(
        `${apiUrl}/api/empresas-externas/administradores/${empresaId}/${administrador.id}/estado`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            activo: nuevoEstado,
          }),
        }
      );

      await verificarRespuesta(
        respuesta,
        'No fue posible cambiar el estado del administrador'
      );

      if (respuesta.status !== 200) {
        throw new Error(
          'No se confirmó el cambio. Actualiza el listado antes de reintentar.'
        );
      }

      const resultado: unknown =
        await respuesta.json();

      if (
        typeof resultado !== 'object' ||
        resultado === null ||
        !('administrador' in resultado) ||
        typeof resultado.administrador !== 'object' ||
        resultado.administrador === null
      ) {
        throw new Error(
          'Respuesta inesperada. Actualiza el listado para comprobar el estado.'
        );
      }

      const datos =
        resultado.administrador as Record<string, unknown>;

      if (
        datos.usuarioId !== administrador.id ||
        datos.empresaId !== empresaId ||
        datos.vinculacionId !== administrador.vinculacionId ||
        datos.rolId !== 4 ||
        datos.perfil !== 'administrador_externo' ||
        datos.vinculacionActiva !== nuevoEstado
      ) {
        throw new Error(
          'La respuesta no coincide con el cambio solicitado. Actualiza el listado antes de reintentar.'
        );
      }

      setConfirmacionEstado(null);

      setAviso(
        `${administrador.nombre} ${administrador.apellido}: vinculación ${
          nuevoEstado ? 'reactivada' : 'desactivada'
        } correctamente.`
      );

      setActualizacion(valor => valor + 1);
    } catch (err: unknown) {
      setErrorEstado(
        err instanceof Error
          ? err.message
          : 'No fue posible cambiar el estado.'
      );
    } finally {
      setGuardandoEstado(false);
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
            disabled={cargando || ocupado}
            onClick={() => {
              setAviso('');
              setErrorEstado('');
              setConfirmacionEstado(null);
              setActualizacion(valor => valor + 1);
            }}
            className="rounded border border-blue-700 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-50"
          >
            Actualizar listado
          </button>

          <button
            type="button"
            disabled={ocupado}
            onClick={() => {
              if (mostrarRegistro) {
                cerrarRegistro();
              } else {
                abrirRegistro();
              }
            }}
            className="rounded bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
          >
            {mostrarRegistro
              ? 'Cancelar registro'
              : '+ Crear administrador'}
          </button>
        </div>
      </div>

      {aviso && (
        <div
          role="status"
          className="mt-4 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800"
        >
          {aviso}
        </div>
      )}

      {mostrarRegistro && (
        <form
          onSubmit={evento => void registrar(evento)}
          className="mt-5 space-y-4 rounded-xl border border-blue-200 bg-blue-50 p-5"
        >
          <h3 className="text-lg font-semibold text-gray-900">
            Registrar administrador externo
          </h3>

          <p className="text-sm text-gray-600">
            El usuario quedará vinculado a{' '}
            <strong>{empresaNombre}</strong> con rol 4.
          </p>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <label className="block text-sm font-medium text-gray-800">
              RUT *
              <input
                required
                maxLength={30}
                disabled={ocupado}
                value={registro.rut}
                onChange={evento =>
                  actualizarRegistro(
                    'rut',
                    evento.target.value
                  )
                }
                className="mt-1 block w-full rounded border border-gray-300 bg-white p-2"
              />
            </label>

            {(
              [
                ['nombre', 'Nombre', 'text', 150],
                ['apellido', 'Apellido', 'text', 150],
                ['correo', 'Correo electrónico', 'email', 254],
                ['telefono', 'Teléfono (opcional)', 'tel', 50],
              ] as const
            ).map(([campo, etiqueta, tipo, maximo]) => (
              <label
                key={campo}
                className="block text-sm font-medium text-gray-800"
              >
                {etiqueta}
                {campo !== 'telefono' ? ' *' : ''}

                <input
                  required={campo !== 'telefono'}
                  type={tipo}
                  maxLength={maximo}
                  disabled={ocupado}
                  value={registro[campo]}
                  onChange={evento =>
                    actualizarRegistro(
                      campo,
                      evento.target.value
                    )
                  }
                  className="mt-1 block w-full rounded border border-gray-300 bg-white p-2"
                />
              </label>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <label className="block text-sm font-medium text-gray-800">
              Contraseña inicial *
              <input
                required
                type="password"
                minLength={12}
                maxLength={1024}
                autoComplete="new-password"
                disabled={ocupado}
                value={registro.contrasena}
                onChange={evento =>
                  actualizarRegistro(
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
                autoComplete="new-password"
                disabled={ocupado}
                value={registro.confirmarContrasena}
                onChange={evento =>
                  actualizarRegistro(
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
              disabled={ocupado}
              className="rounded bg-green-700 px-5 py-2 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-50"
            >
              {guardandoRegistro
                ? 'Registrando…'
                : 'Guardar administrador'}
            </button>

            <button
              type="button"
              disabled={ocupado}
              onClick={cerrarRegistro}
              className="rounded border border-gray-300 bg-white px-5 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {administradorEnEdicion && (
        <form
          onSubmit={evento =>
            void guardarEdicion(evento)
          }
          className="mt-5 space-y-4 rounded-xl border border-amber-200 bg-amber-50 p-5"
        >
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              Editar administrador externo
            </h3>

            <p className="mt-1 text-sm text-gray-600">
              Empresa: <strong>{empresaNombre}</strong>
            </p>

            <p className="mt-1 text-sm text-gray-600">
              RUT:{' '}
              <strong>{administradorEnEdicion.rut}</strong>
              {' '}— No editable
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {(
              [
                ['nombre', 'Nombre', 'text', 150],
                ['apellido', 'Apellido', 'text', 150],
                ['correo', 'Correo electrónico', 'email', 254],
                ['telefono', 'Teléfono (opcional)', 'tel', 50],
              ] as const
            ).map(([campo, etiqueta, tipo, maximo]) => (
              <label
                key={campo}
                className="block text-sm font-medium text-gray-800"
              >
                {etiqueta}
                {campo !== 'telefono' ? ' *' : ''}

                <input
                  required={campo !== 'telefono'}
                  type={tipo}
                  maxLength={maximo}
                  disabled={ocupado}
                  value={edicion[campo]}
                  onChange={evento => {
                    setEdicion(actual => ({
                      ...actual,
                      [campo]: evento.target.value,
                    }));

                    setErrorEdicion('');
                  }}
                  className="mt-1 block w-full rounded border border-gray-300 bg-white p-2"
                />
              </label>
            ))}
          </div>

          <p className="text-xs text-gray-600">
            Solo se modificarán los datos administrativos.
            No se cambiarán el RUT, la contraseña, el rol
            ni la empresa vinculada.
          </p>

          {errorEdicion && (
            <p
              role="alert"
              className="rounded-lg bg-red-50 p-3 text-sm text-red-800"
            >
              {errorEdicion}
            </p>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={ocupado}
              className="rounded bg-green-700 px-5 py-2 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-50"
            >
              {guardandoEdicion
                ? 'Guardando cambios…'
                : 'Guardar cambios'}
            </button>

            <button
              type="button"
              disabled={ocupado}
              onClick={cerrarEdicion}
              className="rounded border border-gray-300 bg-white px-5 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              Cancelar edición
            </button>
          </div>
        </form>
      )}

      {confirmacionEstado && (
        <div
          className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-5"
          role="group"
          aria-label="Confirmar cambio de estado"
        >
          <h3 className="text-lg font-semibold text-gray-900">
            Confirmar{' '}
            {confirmacionEstado.nuevoEstado
              ? 'reactivación'
              : 'desactivación'}
          </h3>

          <p className="mt-2 text-sm text-gray-700">
            Administrador:{' '}
            <strong>
              {confirmacionEstado.administrador.nombre}{' '}
              {confirmacionEstado.administrador.apellido}
            </strong>
          </p>

          <p className="mt-1 text-sm text-gray-700">
            Empresa: <strong>{empresaNombre}</strong>
          </p>

          <p className="mt-3 text-sm text-gray-700">
            {confirmacionEstado.nuevoEstado
              ? 'Al reactivar esta vinculación, el administrador podrá recuperar el acceso a los contratos autorizados de esta empresa, siempre que su cuenta global continúe activa.'
              : 'Al desactivar esta vinculación, el administrador dejará de tener autorización contractual para operar en nombre de esta empresa. Su cuenta y sus documentos históricos no serán eliminados.'}
          </p>

          {errorEstado && (
            <p
              role="alert"
              className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800"
            >
              {errorEstado}
            </p>
          )}

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={ocupado}
              onClick={() =>
                void confirmarCambioEstado()
              }
              className={`rounded px-5 py-2 text-sm font-semibold text-white disabled:opacity-50 ${
                confirmacionEstado.nuevoEstado
                  ? 'bg-green-700 hover:bg-green-800'
                  : 'bg-red-700 hover:bg-red-800'
              }`}
            >
              {guardandoEstado
                ? 'Guardando estado…'
                : confirmacionEstado.nuevoEstado
                  ? 'Confirmar reactivación'
                  : 'Confirmar desactivación'}
            </button>

            <button
              type="button"
              disabled={ocupado}
              onClick={cancelarCambioEstado}
              className="rounded border border-gray-300 bg-white px-5 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {errorEstado && !confirmacionEstado && (
        <div
          role="alert"
          className="mt-4 rounded-lg bg-red-50 p-4 text-sm text-red-800"
        >
          {errorEstado}
        </div>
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
                  <th className="p-3">Acciones</th>
                </tr>
              </thead>

              <tbody>
                {administradores.map(administrador => {
                  const activo =
                    administradorActivo(administrador);

                  const vinculacionActiva =
                    esActivo(administrador.vinculacionActiva);

                  const usuarioActivo =
                    esActivo(administrador.usuarioActivo);

                  return (
                    <tr
                      key={administrador.vinculacionId}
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
                        {administrador.telefono || '—'}
                      </td>

                      <td className="p-3">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            activo
                              ? 'bg-green-100 text-green-800'
                              : 'bg-gray-200 text-gray-700'
                          }`}
                        >
                          {activo ? 'Activo' : 'Inactivo'}
                        </span>

                        {!usuarioActivo && (
                          <p className="mt-1 text-xs text-red-700">
                            Cuenta global inactiva
                          </p>
                        )}
                      </td>

                      <td className="p-3">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={ocupado}
                            onClick={() =>
                              abrirEdicion(administrador)
                            }
                            className="rounded border border-blue-600 px-3 py-1.5 text-sm font-medium text-blue-700 hover:bg-blue-50 disabled:opacity-50"
                          >
                            Editar
                          </button>

                          <button
                            type="button"
                            disabled={
                              ocupado ||
                              (!vinculacionActiva &&
                                !usuarioActivo)
                            }
                            onClick={() =>
                              solicitarCambioEstado(
                                administrador
                              )
                            }
                            className={`rounded border px-3 py-1.5 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50 ${
                              vinculacionActiva
                                ? 'border-red-600 text-red-700 hover:bg-red-50'
                                : 'border-green-700 text-green-700 hover:bg-green-50'
                            }`}
                          >
                            {vinculacionActiva
                              ? 'Desactivar'
                              : 'Reactivar'}
                          </button>
                        </div>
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
