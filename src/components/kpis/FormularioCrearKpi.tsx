'use client';

import { useState, type FormEvent } from 'react';
import { Loader2, Plus, X } from 'lucide-react';

import {
  crearKpi,
  type Kpi,
} from '@/lib/kpisApi';

interface Props {
  onCreado: (kpi: Kpi) => void;
  onCancelar: () => void;
}

export default function FormularioCrearKpi({
  onCreado,
  onCancelar,
}: Props) {
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [unidad, setUnidad] = useState('%');

  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  const guardar = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();

    if (guardando) return;

    const nombreLimpio = nombre.trim();

    if (!nombreLimpio) {
      setError('Debes indicar el nombre del indicador.');
      return;
    }

    setError('');
    setGuardando(true);

    try {
      const respuesta = await crearKpi({
        nombre: nombreLimpio,
        ...(descripcion.trim()
          ? { descripcion: descripcion.trim() }
          : {}),
        ...(unidad.trim()
          ? { unidad: unidad.trim() }
          : {}),
      });

      onCreado(respuesta.kpi);
    } catch (fallo) {
      setError(
        fallo instanceof Error
          ? fallo.message
          : 'No fue posible crear el indicador.'
      );
    } finally {
      setGuardando(false);
    }
  };

  return (
    <section className="rounded-xl border border-blue-200 bg-white p-5 shadow-sm">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-gray-800">
            <Plus size={20} className="text-blue-700" />
            Crear indicador KPI
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Define el indicador que deseas medir.
            Después podrás configurar sus variables, fórmula y metas.
          </p>
        </div>

        <button
          type="button"
          onClick={onCancelar}
          disabled={guardando}
          aria-label="Cerrar formulario"
          className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-50"
        >
          <X size={20} />
        </button>
      </div>

      <form onSubmit={guardar} className="space-y-4">
        <div>
          <label
            htmlFor="kpi-nombre"
            className="mb-1 block text-sm font-semibold text-gray-700"
          >
            Nombre del indicador *
          </label>

          <input
            id="kpi-nombre"
            type="text"
            required
            maxLength={150}
            value={nombre}
            onChange={evento => setNombre(evento.target.value)}
            placeholder="Ej.: Cumplimiento de capacitaciones"
            disabled={guardando}
            className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none disabled:opacity-50"
          />
        </div>

        <div>
          <label
            htmlFor="kpi-descripcion"
            className="mb-1 block text-sm font-semibold text-gray-700"
          >
            Descripción
          </label>

          <textarea
            id="kpi-descripcion"
            rows={3}
            value={descripcion}
            onChange={evento => setDescripcion(evento.target.value)}
            placeholder="Describe qué mide este indicador."
            disabled={guardando}
            className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none disabled:opacity-50"
          />
        </div>

        <div>
          <label
            htmlFor="kpi-unidad"
            className="mb-1 block text-sm font-semibold text-gray-700"
          >
            Unidad de medida
          </label>

          <input
            id="kpi-unidad"
            type="text"
            maxLength={30}
            value={unidad}
            onChange={evento => setUnidad(evento.target.value)}
            placeholder="Ej.: %, días, casos"
            disabled={guardando}
            className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none disabled:opacity-50 sm:max-w-xs"
          />
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="submit"
            disabled={guardando}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
          >
            {guardando ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <Plus size={17} />
            )}
            {guardando ? 'Guardando...' : 'Crear indicador'}
          </button>

          <button
            type="button"
            onClick={onCancelar}
            disabled={guardando}
            className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            Cancelar
          </button>
        </div>
      </form>
    </section>
  );
}
