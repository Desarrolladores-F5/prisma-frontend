'use client';

import { useEffect, useState, type FormEvent } from 'react';
import {
  Calculator,
  Loader2,
  Plus,
  RefreshCw,
} from 'lucide-react';

import {
  crearVariableKpi,
  configurarFormulaKpi,
  consultarDetalleKpi,
  listarVariablesKpi,
  type KpiVariable,
} from '@/lib/kpisApi';

interface Props {
  kpiId: number;
  nombreKpi: string;
  onVariableCreada: () => void;
}

export default function ConfiguracionKpi({
  kpiId,
  nombreKpi,
  onVariableCreada,
}: Props) {
  const [variables, setVariables] = useState<KpiVariable[]>([]);
  const [cargando, setCargando] = useState(true);
  const [guardandoVariable, setGuardandoVariable] = useState(false);
  const [guardandoFormula, setGuardandoFormula] = useState(false);

  const [codigo, setCodigo] = useState('');
  const [nombreVariable, setNombreVariable] = useState('');
  const [unidadVariable, setUnidadVariable] = useState('');

  const [formula, setFormula] = useState('');
  const [versionFormula, setVersionFormula] = useState<number | null>(null);

  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    let vigente = true;

    setCargando(true);
    setError('');

    Promise.all([
      listarVariablesKpi(kpiId),
      consultarDetalleKpi(kpiId),
    ])
      .then(([datos, detalle]) => {
        if (!vigente) return;

        setVariables(datos);
        setFormula(detalle.formula ?? '');
        setVersionFormula(
          detalle.formula ? detalle.version_formula : null
        );
      })
      .catch(fallo => {
        if (vigente) {
          setError(
            fallo instanceof Error
              ? fallo.message
              : 'No se pudo cargar la configuración del indicador.'
          );
        }
      })
      .finally(() => {
        if (vigente) setCargando(false);
      });

    return () => {
      vigente = false;
    };
  }, [kpiId]);

  const actualizarVariables = async () => {
    setCargando(true);
    setError('');

    try {
      setVariables(await listarVariablesKpi(kpiId));
    } catch (fallo) {
      setError(
        fallo instanceof Error
          ? fallo.message
          : 'No se pudieron actualizar las variables.'
      );
    } finally {
      setCargando(false);
    }
  };

  const guardarVariable = async (
    evento: FormEvent<HTMLFormElement>
  ) => {
    evento.preventDefault();

    if (guardandoVariable) return;

    const codigoLimpio = codigo.trim().toUpperCase();
    const nombreLimpio = nombreVariable.trim();

    if (!/^[A-Z][A-Z0-9_]*$/.test(codigoLimpio)) {
      setError(
        'El código debe comenzar con una letra y utilizar solo letras mayúsculas, números o guiones bajos.'
      );
      return;
    }

    if (!nombreLimpio) {
      setError('Debes indicar el nombre de la variable.');
      return;
    }

    setError('');
    setMensaje('');
    setGuardandoVariable(true);

    try {
      const respuesta = await crearVariableKpi(kpiId, {
        codigo: codigoLimpio,
        nombre: nombreLimpio,
        ...(unidadVariable.trim()
          ? { unidad: unidadVariable.trim() }
          : {}),
      });

      setVariables(actuales => [
        ...actuales,
        respuesta.variable,
      ]);

      onVariableCreada();

      setCodigo('');
      setNombreVariable('');
      setUnidadVariable('');

      setMensaje(
        `Variable ${respuesta.variable.codigo} creada correctamente.`
      );
    } catch (fallo) {
      setError(
        fallo instanceof Error
          ? fallo.message
          : 'No fue posible crear la variable.'
      );
    } finally {
      setGuardandoVariable(false);
    }
  };

  const guardarFormula = async (
    evento: FormEvent<HTMLFormElement>
  ) => {
    evento.preventDefault();

    if (guardandoFormula) return;

    const formulaLimpia = formula.trim();

    if (!formulaLimpia) {
      setError('Debes ingresar una fórmula.');
      return;
    }

    setError('');
    setMensaje('');
    setGuardandoFormula(true);

    try {
      const respuesta = await configurarFormulaKpi(
        kpiId,
        formulaLimpia
      );

      setFormula(respuesta.kpi.formula);
      setVersionFormula(respuesta.kpi.version_formula);
      setMensaje(
        `Fórmula guardada correctamente. Versión ${respuesta.kpi.version_formula}.`
      );
    } catch (fallo) {
      setError(
        fallo instanceof Error
          ? fallo.message
          : 'No fue posible configurar la fórmula.'
      );
    } finally {
      setGuardandoFormula(false);
    }
  };

  return (
    <section className="space-y-5 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div>
        <h2 className="flex items-center gap-2 text-lg font-bold text-gray-800">
          <Calculator size={20} className="text-blue-700" />
          Configuración del indicador
        </h2>

        <p className="mt-1 text-sm text-gray-500">
          {nombreKpi}
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {mensaje && (
        <div
          role="status"
          className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800"
        >
          {mensaje}
        </div>
      )}

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-semibold text-gray-800">
            Variables del indicador
          </h3>

          <button
            type="button"
            onClick={() => void actualizarVariables()}
            disabled={cargando}
            className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw size={14} />
            Actualizar
          </button>
        </div>

        {cargando ? (
          <p className="text-sm text-gray-500">
            Consultando variables...
          </p>
        ) : variables.length === 0 ? (
          <p className="rounded-lg bg-gray-50 p-3 text-sm text-gray-500">
            Este indicador todavía no tiene variables registradas.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="px-4 py-3">Código</th>
                  <th className="px-4 py-3">Nombre</th>
                  <th className="px-4 py-3">Origen</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {variables.map(variable => (
                  <tr key={variable.id}>
                    <td className="px-4 py-3 font-mono font-semibold">
                      {variable.codigo}
                    </td>
                    <td className="px-4 py-3">
                      {variable.nombre}
                    </td>
                    <td className="px-4 py-3">
                      {variable.origen}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <form
        onSubmit={guardarVariable}
        className="space-y-3 rounded-lg bg-gray-50 p-4"
      >
        <h3 className="font-semibold text-gray-800">
          Agregar variable manual
        </h3>

        <div className="grid gap-3 md:grid-cols-3">
          <div>
            <label
              htmlFor="variable-codigo"
              className="mb-1 block text-xs font-semibold"
            >
              Código *
            </label>

            <input
              id="variable-codigo"
              required
              value={codigo}
              onChange={evento =>
                setCodigo(evento.target.value.toUpperCase())
              }
              placeholder="REALIZADAS"
              disabled={guardandoVariable}
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="variable-nombre"
              className="mb-1 block text-xs font-semibold"
            >
              Nombre *
            </label>

            <input
              id="variable-nombre"
              required
              value={nombreVariable}
              onChange={evento =>
                setNombreVariable(evento.target.value)
              }
              placeholder="Capacitaciones realizadas"
              disabled={guardandoVariable}
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="variable-unidad"
              className="mb-1 block text-xs font-semibold"
            >
              Unidad
            </label>

            <input
              id="variable-unidad"
              value={unidadVariable}
              onChange={evento =>
                setUnidadVariable(evento.target.value)
              }
              placeholder="Cantidad"
              disabled={guardandoVariable}
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={guardandoVariable}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
        >
          {guardandoVariable ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Plus size={16} />
          )}
          Guardar variable
        </button>
      </form>

      <form
        onSubmit={guardarFormula}
        className="space-y-3 border-t pt-5"
      >
        <h3 className="font-semibold text-gray-800">
          Fórmula de cálculo
        </h3>

        <p className="text-sm text-gray-500">
          Utiliza los códigos de las variables registradas.
          Ejemplo: (REALIZADAS / PROGRAMADAS) * 100.
        </p>

        <label
          htmlFor="formula-kpi"
          className="block text-xs font-semibold"
        >
          Fórmula
        </label>

        <textarea
          id="formula-kpi"
          rows={3}
          required
          value={formula}
          onChange={evento =>
            setFormula(evento.target.value)
          }
          placeholder="(REALIZADAS / PROGRAMADAS) * 100"
          disabled={guardandoFormula || cargando}
          spellCheck={false}
          className="w-full rounded-lg border px-3 py-2 font-mono text-sm"
        />

        <p className="text-xs text-gray-500">
          La fórmula vigente se recupera automáticamente al abrir
          el indicador. Si la modificas y guardas, PRISMA validará
          la expresión y administrará su versión.
        </p>

        {versionFormula !== null && (
          <p className="text-sm font-medium text-blue-700">
            Versión vigente de la fórmula: {versionFormula}
          </p>
        )}

        <button
          type="submit"
          disabled={guardandoFormula || cargando || variables.length === 0}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
        >
          {guardandoFormula ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Calculator size={16} />
          )}
          Guardar fórmula
        </button>
      </form>
    </section>
  );
}
