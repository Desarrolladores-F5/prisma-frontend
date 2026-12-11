'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  Plus,
  ArrowLeft,
  BarChart3,
  CalendarDays,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import AdminLayout from '@/components/layout/AdminLayout';
import FormularioCrearKpi from '@/components/kpis/FormularioCrearKpi';
import ConfiguracionKpi from '@/components/kpis/ConfiguracionKpi';
import OperacionKpi from '@/components/kpis/OperacionKpi';
import { obtenerRolDesdeToken } from '@/lib/validate-role';
import {
  consultarHistorialKpi,
  listarKpis,
  type Kpi,
  type KpiHistorial,
} from '@/lib/kpisApi';

const mostrarNumero = (valor: number | string | null): string => {
  if (valor === null) return '—';

  const numero = Number(valor);
  if (!Number.isFinite(numero)) return '—';

  return new Intl.NumberFormat('es-CL', {
    maximumFractionDigits: 4,
  }).format(numero);
};

export default function PaginaKpis() {
  const router = useRouter();

  const [autorizado, setAutorizado] = useState(false);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [cargando, setCargando] = useState(true);
  const [cargandoHistorial, setCargandoHistorial] = useState(false);
  const [error, setError] = useState('');
  const [errorHistorial, setErrorHistorial] = useState('');

  const [indicadores, setIndicadores] = useState<Kpi[]>([]);
  const [seleccionado, setSeleccionado] = useState<number | null>(null);
  const [historial, setHistorial] = useState<KpiHistorial | null>(null);
  const [revisionHistorial, setRevisionHistorial] = useState(0);
  const [revisionVariables, setRevisionVariables] = useState(0);

  const cargarIndicadores = useCallback(async () => {
    setCargando(true);
    setError('');

    try {
      const datos = await listarKpis();
      setIndicadores(datos);

      setSeleccionado(anterior =>
        anterior !== null && datos.some(kpi => kpi.id === anterior)
          ? anterior
          : datos[0]?.id ?? null
      );
    } catch (fallo) {
      setError(
        fallo instanceof Error
          ? fallo.message
          : 'No fue posible consultar los indicadores.'
      );
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('token');

    if (!token || obtenerRolDesdeToken(token) !== 1) {
      router.replace('/acceso-denegado');
      return;
    }

    setAutorizado(true);
    void cargarIndicadores();
  }, [router, cargarIndicadores]);

  useEffect(() => {
    if (!autorizado || seleccionado === null) {
      setHistorial(null);
      return;
    }

    let vigente = true;

    setHistorial(null);
    setErrorHistorial('');
    setCargandoHistorial(true);

    consultarHistorialKpi(seleccionado)
      .then(datos => {
        if (vigente) setHistorial(datos);
      })
      .catch(fallo => {
        if (vigente) {
          setErrorHistorial(
            fallo instanceof Error
              ? fallo.message
              : 'No fue posible cargar el historial.'
          );
        }
      })
      .finally(() => {
        if (vigente) setCargandoHistorial(false);
      });

    return () => {
      vigente = false;
    };
  }, [autorizado, seleccionado, revisionHistorial]);

  const manejarCreacion = (kpi: Kpi) => {
    setIndicadores(actuales => [
      kpi,
      ...actuales.filter(indicador => indicador.id !== kpi.id),
    ]);
    setSeleccionado(kpi.id);
    setMostrarFormulario(false);
    setMensaje(`Indicador "${kpi.nombre}" creado correctamente.`);
    setError('');
  };

  const kpiActual = indicadores.find(
    kpi => kpi.id === seleccionado
  );

  const calculados = useMemo(
    () =>
      (historial?.periodos ?? []).filter(
        periodo =>
          periodo.resultado !== null &&
          Number.isFinite(Number(periodo.resultado))
      ),
    [historial]
  );

  const grafico = useMemo(
    () =>
      [...calculados]
        .reverse()
        .map(periodo => ({
          fecha: periodo.periodo_inicio,
          resultado: Number(periodo.resultado),
        })),
    [calculados]
  );

  const ultimo = calculados[0];

  if (!autorizado) return null;

  return (
    <AdminLayout>
      <main className="space-y-6 p-4 text-gray-800 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/admin/dashboard"
              className="mb-3 inline-flex items-center gap-2 text-sm text-blue-700 hover:underline"
            >
              <ArrowLeft size={16} />
              Volver al dashboard
            </Link>

            <h1 className="flex items-center gap-3 text-2xl font-bold">
              <BarChart3 className="text-blue-700" />
              Indicadores KPI
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Seguimiento y evolución de indicadores de prevención de riesgos.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setMostrarFormulario(actual => !actual);
                setMensaje('');
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
            >
              <Plus size={16} />
              Nuevo KPI
            </button>
          <button
            type="button"
            onClick={() => void cargarIndicadores()}
            disabled={cargando}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw size={16} />
            Actualizar
          </button>
          </div>
        </div>

        {mensaje && (
          <div role="status" className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800">
            {mensaje}
          </div>
        )}

        {mostrarFormulario && (
          <FormularioCrearKpi
            onCreado={manejarCreacion}
            onCancelar={() => setMostrarFormulario(false)}
          />
        )}

        {error && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {cargando ? (
          <p className="rounded-xl bg-white p-6 text-gray-500">
            Consultando indicadores...
          </p>
        ) : indicadores.length === 0 ? (
          <div className="rounded-xl border border-gray-200 bg-white p-8 text-center">
            <Activity className="mx-auto mb-3 text-gray-400" size={36} />
            <h2 className="text-lg font-semibold">Aún no hay indicadores KPI</h2>
            <p className="mt-2 text-sm text-gray-500">
              Crea tu primer indicador usando el botón Nuevo KPI.
            </p>
          </div>
        ) : (
          <>
            <section className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border bg-white p-5 shadow-sm">
                <p className="text-sm text-gray-500">Indicadores registrados</p>
                <p className="mt-2 text-3xl font-bold text-blue-700">
                  {indicadores.length}
                </p>
              </div>

              <div className="rounded-xl border bg-white p-5 shadow-sm">
                <p className="text-sm text-gray-500">Períodos del KPI seleccionado</p>
                <p className="mt-2 text-3xl font-bold">
                  {historial?.total ?? '—'}
                </p>
              </div>

              <div className="rounded-xl border bg-white p-5 shadow-sm">
                <p className="text-sm text-gray-500">Último resultado disponible</p>
                <p className="mt-2 text-3xl font-bold">
                  {ultimo ? mostrarNumero(ultimo.resultado) : '—'}
                  {ultimo && kpiActual?.unidad ? (
                    <span className="ml-2 text-sm font-normal text-gray-500">
                      {kpiActual.unidad}
                    </span>
                  ) : null}
                </p>
              </div>
            </section>

            <section className="rounded-xl border bg-white p-5 shadow-sm">
              <label htmlFor="kpi-seleccion" className="mb-2 block text-sm font-semibold">
                Seleccionar indicador
              </label>
              <select
                id="kpi-seleccion"
                value={seleccionado ?? ''}
                onChange={evento =>
                  setSeleccionado(Number(evento.target.value))
                }
                className="w-full rounded-lg border border-gray-300 p-3 text-sm focus:border-blue-500 focus:outline-none sm:max-w-xl"
              >
                {indicadores.map(kpi => (
                  <option key={kpi.id} value={kpi.id}>
                    {kpi.nombre}
                  </option>
                ))}
              </select>

              {kpiActual && (
                <p className="mt-3 text-sm text-gray-500">
                  {kpiActual.descripcion || 'Sin descripción registrada.'}
                </p>
              )}
            </section>

            {kpiActual && (
              <ConfiguracionKpi
                key={`configuracion-${kpiActual.id}`}
                kpiId={kpiActual.id}
                nombreKpi={kpiActual.nombre}
                onVariableCreada={() =>
                  setRevisionVariables(actual => actual + 1)
                }
              />
            )}

            {kpiActual && (
              <OperacionKpi
                key={`operacion-${kpiActual.id}`}
                kpiId={kpiActual.id}
                historial={historial}
                revisionVariables={revisionVariables}
                onActualizado={() =>
                  setRevisionHistorial(actual => actual + 1)
                }
              />
            )}

            {errorHistorial && (
              <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {errorHistorial}
              </div>
            )}

            <section className="rounded-xl border bg-white p-5 shadow-sm">
              <h2 className="mb-4 flex items-center gap-2 text-lg font-bold">
                <Activity size={20} className="text-blue-700" />
                Evolución de resultados
              </h2>

              {cargandoHistorial ? (
                <p className="py-10 text-center text-gray-500">
                  Cargando historial...
                </p>
              ) : grafico.length === 0 ? (
                <p className="py-10 text-center text-sm text-gray-500">
                  No existen períodos calculados para mostrar.
                </p>
              ) : (
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={grafico}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="fecha" tick={{ fontSize: 11 }} />
                      <YAxis width={65} />
                      <Tooltip />
                      <Line
                        type="monotone"
                        dataKey="resultado"
                        stroke="#2563eb"
                        strokeWidth={3}
                        dot
                        name="Resultado"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}

              {historial && historial.total > historial.periodos.length && (
                <p className="mt-3 text-xs text-gray-500">
                  Gráfico basado en los últimos {historial.periodos.length}
                  {' '}períodos disponibles de un total de {historial.total}.
                </p>
              )}
            </section>

            <section className="overflow-hidden rounded-xl border bg-white shadow-sm">
              <div className="flex items-center gap-2 border-b px-5 py-4">
                <CalendarDays size={20} className="text-blue-700" />
                <h2 className="text-lg font-bold">Historial de períodos</h2>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-gray-50 text-gray-600">
                    <tr>
                      <th className="px-5 py-3">Inicio</th>
                      <th className="px-5 py-3">Término</th>
                      <th className="px-5 py-3">Resultado</th>
                      <th className="px-5 py-3">Estado</th>
                      <th className="px-5 py-3">Versión fórmula</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {(historial?.periodos ?? []).map(periodo => (
                      <tr key={periodo.id}>
                        <td className="px-5 py-3">{periodo.periodo_inicio}</td>
                        <td className="px-5 py-3">{periodo.periodo_fin}</td>
                        <td className="px-5 py-3 font-semibold">
                          {mostrarNumero(periodo.resultado)}
                        </td>
                        <td className="px-5 py-3">{periodo.estado}</td>
                        <td className="px-5 py-3">
                          {periodo.version_formula || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {!cargandoHistorial &&
                  (historial?.periodos.length ?? 0) === 0 && (
                    <p className="p-6 text-center text-sm text-gray-500">
                      Sin períodos registrados.
                    </p>
                  )}
              </div>
            </section>

            <p className="flex items-center gap-2 text-xs text-gray-500">
              <ShieldCheck size={16} />
              Los datos se consultan mediante JWT y autorización
              multiempresa en el backend de PRISMA.
            </p>
          </>
        )}
      </main>
    </AdminLayout>
  );
}
