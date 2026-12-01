'use client';

import { useEffect, useState } from 'react';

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

export default function AdministradoresExternos({
  empresaId,
  empresaNombre,
}: Props) {
  const [administradores, setAdministradores] = useState<
    AdministradorExterno[]
  >([]);

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [actualizacion, setActualizacion] = useState(0);

  useEffect(() => {
    const controlador = new AbortController();

    async function cargarAdministradores() {
      setCargando(true);
      setError('');
      setAdministradores([]);

      try {
        if (!Number.isSafeInteger(empresaId) || empresaId <= 0) {
          throw new Error('Empresa inválida.');
        }

        const apiUrl = process.env.NEXT_PUBLIC_API_URL
          ?.replace(/\/+$/, '');

        const token = localStorage.getItem('token');

        if (!apiUrl) {
          throw new Error('La URL del backend no está configurada.');
        }

        if (!token) {
          throw new Error('Debes iniciar sesión como administrador.');
        }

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

        if (!respuesta.ok) {
          const datos = await respuesta.json().catch(() => null);

          throw new Error(
            typeof datos?.mensaje === 'string'
              ? datos.mensaje
              : `No fue posible consultar administradores (HTTP ${respuesta.status}).`
          );
        }

        const datos: ResultadoConsulta = await respuesta.json();

        if (
          datos.empresaId !== empresaId ||
          !Array.isArray(datos.administradores)
        ) {
          throw new Error('El servidor devolvió un listado inválido.');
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

        <button
          type="button"
          onClick={() => setActualizacion(valor => valor + 1)}
          disabled={cargando}
          className="rounded border border-blue-700 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-50"
        >
          Actualizar listado
        </button>
      </div>

      {cargando && (
        <p role="status" className="mt-4 text-gray-600">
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

      {!cargando && !error && administradores.length === 0 && (
        <p className="mt-4 rounded-lg bg-gray-50 p-4 text-gray-600">
          Esta empresa todavía no tiene administradores externos registrados.
        </p>
      )}

      {!cargando && !error && administradores.length > 0 && (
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
                  Boolean(administrador.usuarioActivo) &&
                  Boolean(administrador.vinculacionActiva);

                return (
                  <tr
                    key={administrador.vinculacionId}
                    className="border-b hover:bg-gray-50"
                  >
                    <td className="p-3 font-medium">
                      {administrador.nombre} {administrador.apellido}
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
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <p className="mt-3 text-sm text-gray-500">
            Total de administradores externos: {administradores.length}
          </p>
        </div>
      )}
    </section>
  );
}
