'use client';

// src/components/kpis/OperacionKpi.tsx

import { useEffect, useState, type FormEvent } from 'react';
import {
  Calculator,
  CalendarPlus,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Target,
} from 'lucide-react';

import {
  calcularPeriodoKpi,
  listarValoresPeriodoKpi,
  consultarCumplimientoKpi,
  crearMetaKpi,
  crearPeriodoKpi,
  listarVariablesKpi,
  listarMetasKpi,
  registrarValorKpi,
  type KpiCumplimiento,
  type KpiHistorial,
  type KpiMeta,
  type KpiPeriodo,
  type KpiVariable,
} from '@/lib/kpisApi';

interface Props {
  kpiId: number;
  historial: KpiHistorial | null;
  revisionVariables: number;
  onActualizado: () => void;
}

const errorLegible = (error: unknown): string =>
  error instanceof Error ? error.message : 'Ocurrió un error inesperado.';

const fechaValida = (fecha: string): boolean =>
  /^\d{4}-\d{2}-\d{2}$/.test(fecha) &&
  !Number.isNaN(Date.parse(`${fecha}T12:00:00Z`)) &&
  new Date(`${fecha}T12:00:00Z`).toISOString().slice(0, 10) === fecha;

const decimalValido = (valor: string): boolean =>
  /^-?(?:0|[1-9]\d{0,13})(?:\.\d{1,6})?$/.test(valor.trim());

export default function OperacionKpi({
  kpiId,
  historial,
  revisionVariables,
  onActualizado,
}: Props) {
  const [variables, setVariables] = useState<KpiVariable[]>([]);
  const [cargandoVariables, setCargandoVariables] = useState(true);
  const [procesando, setProcesando] = useState(false);
  const [cargandoValores, setCargandoValores] = useState(false);
  const [periodoValoresConsultado, setPeriodoValoresConsultado] =
    useState<number | null>(null);
  const [revisionValores, setRevisionValores] = useState(0);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  const [inicio, setInicio] = useState('');
  const [fin, setFin] = useState('');
  const [periodoId, setPeriodoId] = useState<number | null>(null);
  const [valores, setValores] = useState<Record<number, string>>({});
  const [valoresRegistrados, setValoresRegistrados] = useState<
    Record<number, boolean>
  >({});

  const [objetivo, setObjetivo] = useState('');
  const [criterio, setCriterio] =
    useState<KpiMeta['criterio']>('mayor_igual');
  const [metaInicio, setMetaInicio] = useState('');
  const [metaFin, setMetaFin] = useState('');

  const [cumplimiento, setCumplimiento] =
    useState<KpiCumplimiento | null>(null);

  const [metas, setMetas] = useState<KpiMeta[]>([]);
  const [cargandoMetas, setCargandoMetas] = useState(true);
  const [errorMetas, setErrorMetas] = useState('');

  useEffect(() => {
    let vigente = true;

    setCargandoMetas(true);
    setErrorMetas('');
    setMetas([]);

    listarMetasKpi(kpiId)
      .then(datos => {
        if (vigente) setMetas(datos);
      })
      .catch(fallo => {
        if (vigente) setErrorMetas(errorLegible(fallo));
      })
      .finally(() => {
        if (vigente) setCargandoMetas(false);
      });

    return () => {
      vigente = false;
    };
  }, [kpiId]);

  const periodos = historial?.periodos ?? [];

  const periodoSeleccionado: KpiPeriodo | undefined =
    periodos.find(periodo => periodo.id === periodoId);

  const valoresListos =
    periodoId !== null &&
    periodoValoresConsultado === periodoId &&
    !cargandoValores;

  useEffect(() => {
    let vigente = true;

    setCargandoVariables(true);

    listarVariablesKpi(kpiId)
      .then(datos => {
        if (vigente) setVariables(datos);
      })
      .catch(fallo => {
        if (vigente) setError(errorLegible(fallo));
      })
      .finally(() => {
        if (vigente) setCargandoVariables(false);
      });

    return () => {
      vigente = false;
    };
  }, [kpiId, revisionVariables]);

  useEffect(() => {
    if (periodos.length === 0) {
      setPeriodoId(null);
      return;
    }

    setPeriodoId(anterior =>
      anterior !== null && periodos.some(p => p.id === anterior)
        ? anterior
        : (periodos.find(p => p.estado === 'borrador') ??
            periodos[0]).id
    );
  }, [historial]);

  useEffect(() => {
    let vigente = true;

    setValores({});
    setValoresRegistrados({});
    setPeriodoValoresConsultado(null);

    if (periodoId === null) {
      setCargandoValores(false);
      return;
    }

    setCargandoValores(true);

    listarValoresPeriodoKpi(kpiId, periodoId)
      .then(respuesta => {
        if (!vigente) return;

        const recuperados: Record<number, string> = {};
        const registrados: Record<number, boolean> = {};

        for (const registro of respuesta.valores) {
          recuperados[registro.variable_id] = String(registro.valor);
          registrados[registro.variable_id] = true;
        }

        setValores(recuperados);
        setValoresRegistrados(registrados);
        setPeriodoValoresConsultado(periodoId);
      })
      .catch(fallo => {
        if (vigente) {
          setError(
            `No fue posible recuperar los valores: ${
              errorLegible(fallo)
            }`
          );
        }
      })
      .finally(() => {
        if (vigente) setCargandoValores(false);
      });

    return () => {
      vigente = false;
    };
  }, [kpiId, periodoId, revisionValores]);

  const limpiarAvisos = () => {
    setError('');
    setMensaje('');
  };

  const actualizarVariables = async () => {
    setCargandoVariables(true);
    setError('');

    try {
      setVariables(await listarVariablesKpi(kpiId));
    } catch (fallo) {
      setError(errorLegible(fallo));
    } finally {
      setCargandoVariables(false);
    }
  };

  const crearPeriodo = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    if (procesando) return;

    limpiarAvisos();

    if (!fechaValida(inicio) || !fechaValida(fin) || fin < inicio) {
      setError('Indica un período con fechas válidas y ordenadas.');
      return;
    }

    setProcesando(true);

    try {
      const respuesta = await crearPeriodoKpi(kpiId, {
        periodo_inicio: inicio,
        periodo_fin: fin,
      });

      setPeriodoId(respuesta.periodo.id);
      setPeriodoValoresConsultado(null);
      setValores({});
      setValoresRegistrados({});
      setCumplimiento(null);
      setInicio('');
      setFin('');
      setMensaje('Período borrador creado correctamente.');
      onActualizado();
    } catch (fallo) {
      setError(errorLegible(fallo));
    } finally {
      setProcesando(false);
    }
  };

  const cambiarPeriodo = (id: number) => {
    setPeriodoId(id);
    setPeriodoValoresConsultado(null);
    setValores({});
    setValoresRegistrados({});
    setCumplimiento(null);
    limpiarAvisos();
  };

  const guardarValor = async (variable: KpiVariable) => {
    if (
      procesando ||
      !periodoSeleccionado ||
      periodoSeleccionado.estado !== 'borrador' ||
      !valoresListos ||
      valoresRegistrados[variable.id] === true
    ) {
      return;
    }

    limpiarAvisos();

    const valor = (valores[variable.id] ?? '').trim();

    if (!decimalValido(valor)) {
      setError(
        'Introduce un número decimal válido, con hasta 6 decimales.'
      );
      return;
    }

    setProcesando(true);

    try {
      await registrarValorKpi(
        kpiId,
        periodoSeleccionado.id,
        variable.id,
        valor
      );

      setValoresRegistrados(actual => ({
        ...actual,
        [variable.id]: true,
      }));

      setMensaje(`Valor de ${variable.codigo} registrado correctamente.`);
    } catch (fallo) {
      setError(errorLegible(fallo));
    } finally {
      setProcesando(false);
    }
  };

  const calcular = async () => {
    if (
      procesando ||
      !periodoSeleccionado ||
      periodoSeleccionado.estado !== 'borrador' ||
      !valoresListos
    ) {
      return;
    }

    limpiarAvisos();
    setProcesando(true);

    try {
      const respuesta = await calcularPeriodoKpi(
        kpiId,
        periodoSeleccionado.id
      );

      setMensaje(
        `Período calculado correctamente. Resultado: ${respuesta.periodo.resultado}.`
      );

      onActualizado();
    } catch (fallo) {
      setError(errorLegible(fallo));
    } finally {
      setProcesando(false);
    }
  };

  const crearMeta = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    if (procesando) return;

    limpiarAvisos();

    if (!decimalValido(objetivo)) {
      setError('El objetivo debe ser un decimal válido.');
      return;
    }

    if (
      !fechaValida(metaInicio) ||
      (metaFin !== '' && !fechaValida(metaFin)) ||
      (metaFin !== '' && metaFin < metaInicio)
    ) {
      setError('Las fechas de la meta son inválidas.');
      return;
    }

    setProcesando(true);

    try {
      const respuesta = await crearMetaKpi(kpiId, {
        valor_objetivo: objetivo.trim(),
        criterio,
        fecha_inicio: metaInicio,
        fecha_fin: metaFin || null,
      });

      setMetas(actuales =>
        [respuesta.meta, ...actuales.filter(
          meta => meta.id !== respuesta.meta.id
        )].sort((a, b) =>
          b.fecha_inicio.localeCompare(a.fecha_inicio) ||
          b.id - a.id
        )
      );

      setObjetivo('');
      setMetaInicio('');
      setMetaFin('');
      setCumplimiento(null);
      setMensaje('Meta guardada correctamente.');
    } catch (fallo) {
      setError(errorLegible(fallo));
    } finally {
      setProcesando(false);
    }
  };

  const evaluar = async () => {
    if (!periodoSeleccionado || procesando) return;

    limpiarAvisos();
    setCumplimiento(null);
    setProcesando(true);

    try {
      const resultado = await consultarCumplimientoKpi(
        kpiId,
        periodoSeleccionado.id
      );

      setCumplimiento(resultado);
    } catch (fallo) {
      setError(errorLegible(fallo));
    } finally {
      setProcesando(false);
    }
  };

  return (
    <section className="space-y-6 rounded-xl border bg-white p-5 shadow-sm">
      <div>
        <h2 className="flex items-center gap-2 text-lg font-bold text-gray-800">
          <Calculator size={20} className="text-blue-700" />
          Mediciones y cumplimiento
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          Registra los valores, calcula el período y verifica sus metas.
        </p>
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {mensaje && (
        <p role="status" className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">
          {mensaje}
        </p>
      )}

      <form onSubmit={crearPeriodo} className="space-y-3 rounded-lg bg-gray-50 p-4">
        <h3 className="flex items-center gap-2 font-semibold">
          <CalendarPlus size={18} />
          Crear período de medición
        </h3>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">
            Fecha de inicio
            <input
              type="date"
              required
              value={inicio}
              onChange={e => setInicio(e.target.value)}
              disabled={procesando}
              className="mt-1 w-full rounded-lg border px-3 py-2"
            />
          </label>

          <label className="block text-sm">
            Fecha de término
            <input
              type="date"
              required
              value={fin}
              onChange={e => setFin(e.target.value)}
              disabled={procesando}
              className="mt-1 w-full rounded-lg border px-3 py-2"
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={procesando}
          className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          Crear período
        </button>
      </form>

      <div className="space-y-4">
        <h3 className="font-semibold">Registrar valores</h3>

        {periodos.length === 0 ? (
          <p className="rounded-lg bg-gray-50 p-3 text-sm text-gray-500">
            Primero crea un período. Si acabas de crearlo, el historial se actualizará.
          </p>
        ) : (
          <>
            <label className="block text-sm">
              Período de medición
              <select
                value={periodoId ?? ''}
                onChange={e => cambiarPeriodo(Number(e.target.value))}
                disabled={procesando}
                className="mt-1 w-full rounded-lg border px-3 py-2"
              >
                {periodos.map(periodo => (
                  <option key={periodo.id} value={periodo.id}>
                    {periodo.periodo_inicio} al {periodo.periodo_fin}
                    {' — '}{periodo.estado}
                  </option>
                ))}
              </select>
            </label>

            {periodoSeleccionado?.estado === 'borrador' ? (
              <>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm text-gray-500">
                    Ingresa cada variable por separado. Los valores ya registrados
                    no pueden sobrescribirse.
                  </p>

                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setRevisionValores(actual => actual + 1);
                      void actualizarVariables();
                    }}
                    disabled={cargandoVariables || cargandoValores || procesando}
                    aria-label="Actualizar variables KPI"
                    className="rounded border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                  >
                    Actualizar
                  </button>
                </div>

                {!valoresListos ? (
                  <p className="text-sm text-gray-500">
                    {cargandoValores
                      ? 'Recuperando valores registrados...'
                      : 'No se han podido verificar los valores. Pulsa actualizar para reintentar.'}
                  </p>
                ) : cargandoVariables ? (
                  <p className="text-sm text-gray-500">Cargando variables...</p>
                ) : variables.filter(v => v.activo && v.origen === 'manual').length === 0 ? (
                  <p className="text-sm text-amber-700">
                    Configura primero las variables manuales del indicador.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {variables
                      .filter(v => v.activo && v.origen === 'manual')
                      .map(variable => (
                        <div
                          key={variable.id}
                          className="grid items-end gap-3 rounded-lg border p-3 sm:grid-cols-[1fr_1fr_auto]"
                        >
                          <div>
                            <p className="text-sm font-semibold">
                              {variable.nombre}
                            </p>
                            <p className="font-mono text-xs text-gray-500">
                              {variable.codigo}
                            </p>
                          </div>

                          <label className="block text-xs">
                            Valor
                            <input
                              type="text"
                              inputMode="decimal"
                              placeholder="Ej.: 45"
                              value={valores[variable.id] ?? ''}
                              onChange={e =>
                                setValores(actual => ({
                                  ...actual,
                                  [variable.id]: e.target.value,
                                }))
                              }
                              disabled={
                                procesando ||
                                !valoresListos ||
                                valoresRegistrados[variable.id] === true
                              }
                              className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
                            />
                          </label>

                          <button
                            type="button"
                            onClick={() => void guardarValor(variable)}
                            disabled={
                              procesando ||
                              !valoresListos ||
                              valoresRegistrados[variable.id] === true
                            }
                            className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                          >
                            {valoresRegistrados[variable.id]
                              ? 'Registrado'
                              : 'Guardar'}
                          </button>
                        </div>
                      ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => void calcular()}
                  disabled={procesando || cargandoVariables || !valoresListos}
                  className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {procesando ? 'Calculando...' : 'Calcular resultado'}
                </button>
              </>
            ) : periodoSeleccionado ? (
              <p className="flex items-center gap-2 rounded-lg bg-blue-50 p-3 text-sm text-blue-800">
                <CheckCircle2 size={18} />
                Este período se encuentra en estado {periodoSeleccionado.estado}.
                Resultado: {periodoSeleccionado.resultado ?? '—'}.
              </p>
            ) : null}
          </>
        )}
      </div>

      <div className="space-y-3 border-t pt-5">
        <h3 className="flex items-center gap-2 font-semibold">
          <Target size={18} className="text-blue-700" />
          Metas registradas
        </h3>

        {cargandoMetas ? (
          <p role="status" className="text-sm text-gray-500">
            Consultando metas registradas...
          </p>
        ) : errorMetas ? (
          <p
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            No se pudieron consultar las metas: {errorMetas}
          </p>
        ) : metas.length === 0 ? (
          <p className="rounded-lg bg-gray-50 p-3 text-sm text-gray-600">
            Este indicador todavía no tiene metas registradas.
          </p>
        ) : (
          <div className="space-y-2">
            {metas.map(meta => (
              <div
                key={meta.id}
                className="rounded-lg border border-gray-200 bg-gray-50 p-4"
              >
                <p className="font-semibold text-gray-800">
                  Objetivo: {new Intl.NumberFormat('es-CL', {
                    maximumFractionDigits: 6,
                  }).format(Number(meta.valor_objetivo))}
                </p>
                <p className="mt-1 text-sm text-gray-600">
                  Criterio:{' '}
                  {meta.criterio === 'mayor_igual'
                    ? 'Mayor o igual a la meta'
                    : meta.criterio === 'menor_igual'
                      ? 'Menor o igual a la meta'
                      : 'Igual a la meta'}
                </p>
                <p className="mt-1 text-sm text-gray-600">
                  Vigencia: {meta.fecha_inicio}
                  {' a '}
                  {meta.fecha_fin ?? 'sin fecha de término'}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      <form onSubmit={crearMeta} className="space-y-3 border-t pt-5">
        <h3 className="flex items-center gap-2 font-semibold">
          <Target size={18} className="text-blue-700" />
          Establecer meta
        </h3>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">
            Valor objetivo
            <input
              type="text"
              inputMode="decimal"
              required
              value={objetivo}
              onChange={e => setObjetivo(e.target.value)}
              placeholder="95"
              disabled={procesando}
              className="mt-1 w-full rounded-lg border px-3 py-2"
            />
          </label>

          <label className="block text-sm">
            Criterio
            <select
              value={criterio}
              onChange={e =>
                setCriterio(e.target.value as KpiMeta['criterio'])
              }
              disabled={procesando}
              className="mt-1 w-full rounded-lg border px-3 py-2"
            >
              <option value="mayor_igual">Mayor o igual a la meta</option>
              <option value="menor_igual">Menor o igual a la meta</option>
              <option value="igual">Igual a la meta</option>
            </select>
          </label>

          <label className="block text-sm">
            Inicio de vigencia
            <input
              type="date"
              required
              value={metaInicio}
              onChange={e => setMetaInicio(e.target.value)}
              disabled={procesando}
              className="mt-1 w-full rounded-lg border px-3 py-2"
            />
          </label>

          <label className="block text-sm">
            Fin de vigencia (opcional)
            <input
              type="date"
              value={metaFin}
              onChange={e => setMetaFin(e.target.value)}
              disabled={procesando}
              className="mt-1 w-full rounded-lg border px-3 py-2"
            />
          </label>
        </div>

        <p className="text-xs text-gray-500">
          Una meta debe cubrir completamente el período evaluado.
          No se permiten metas con fechas superpuestas.
        </p>

        <button
          type="submit"
          disabled={procesando}
          className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          Guardar meta
        </button>
      </form>

      {periodoSeleccionado &&
        ['calculado', 'cerrado'].includes(periodoSeleccionado.estado) && (
          <div className="space-y-3 border-t pt-5">
            <h3 className="font-semibold">Evaluación de cumplimiento</h3>

            <button
              type="button"
              onClick={() => void evaluar()}
              disabled={procesando}
              className="rounded border border-blue-600 px-4 py-2 text-sm font-medium text-blue-600 hover:bg-blue-50 disabled:opacity-50"
            >
              Evaluar cumplimiento de la meta
            </button>

            {cumplimiento && (
              <div
                className={`rounded-lg border p-4 ${
                  cumplimiento.cumple
                    ? 'border-green-200 bg-green-50'
                    : 'border-amber-200 bg-amber-50'
                }`}
              >
                <p className="font-bold">
                  {cumplimiento.cumple
                    ? 'Meta cumplida'
                    : 'Meta no cumplida'}
                </p>
                <p className="mt-1 text-sm">
                  Resultado: {cumplimiento.resultado}
                  {' · '}Objetivo: {cumplimiento.valor_objetivo}
                  {' · '}Brecha: {cumplimiento.brecha}
                </p>
              </div>
            )}
          </div>
        )}
    </section>
  );
}
