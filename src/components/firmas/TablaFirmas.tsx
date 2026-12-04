'use client';

import { useEffect, useState } from 'react';
import { obtenerFirmas, obtenerUsuarios } from '@/lib/api';

interface Firma {
  id: number;
  firmante_id: number;
  fecha: string;
  tipo_firma: string;
}

interface UsuarioListado {
  id: number;
  nombre: string;
  apellido: string;
}

export default function TablaFirmas() {
  const [firmas, setFirmas] = useState<Firma[]>([]);
  const [usuarios, setUsuarios] = useState<Record<number, string>>({});
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let activo = true;

    const cargarDatos = async () => {
      setCargando(true);
      setError(null);

      try {
        const [dataFirmas, dataUsuarios] = await Promise.all([
          obtenerFirmas(),
          obtenerUsuarios(),
        ]);

        if (!activo) return;

        const mapaUsuarios: Record<number, string> = {};

        (dataUsuarios as UsuarioListado[]).forEach((usuario) => {
          mapaUsuarios[usuario.id] =
            `${usuario.nombre} ${usuario.apellido}`.trim();
        });

        setUsuarios(mapaUsuarios);
        setFirmas(dataFirmas as Firma[]);
      } catch {
        if (!activo) return;

        setError(
          'No fue posible cargar las firmas digitales. Intenta nuevamente.'
        );
        setFirmas([]);
        setUsuarios({});
      } finally {
        if (activo) {
          setCargando(false);
        }
      }
    };

    void cargarDatos();

    return () => {
      activo = false;
    };
  }, []);

  const formatearFecha = (fecha: string): string => {
    const fechaConvertida = new Date(fecha);

    if (Number.isNaN(fechaConvertida.getTime())) {
      return 'Fecha no disponible';
    }

    return fechaConvertida.toLocaleString('es-CL', {
      dateStyle: 'short',
      timeStyle: 'short',
    });
  };

  if (cargando) {
    return (
      <div className="mt-4 rounded-lg border border-gray-200 bg-white p-5">
        <p className="text-sm text-gray-600" role="status">
          Cargando firmas digitales...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="mt-4 rounded-lg border border-red-200 bg-red-50 p-5"
      >
        <p className="text-sm text-red-700">{error}</p>
      </div>
    );
  }

  return (
    <div className="mt-4 overflow-x-auto rounded-lg border border-gray-200 bg-white">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-100">
          <tr>
            <th
              scope="col"
              className="px-4 py-3 text-left text-sm font-semibold text-gray-700"
            >
              ID
            </th>
            <th
              scope="col"
              className="px-4 py-3 text-left text-sm font-semibold text-gray-700"
            >
              Firmante
            </th>
            <th
              scope="col"
              className="px-4 py-3 text-left text-sm font-semibold text-gray-700"
            >
              Fecha
            </th>
            <th
              scope="col"
              className="px-4 py-3 text-left text-sm font-semibold text-gray-700"
            >
              Tipo de firma
            </th>
          </tr>
        </thead>

        <tbody className="divide-y divide-gray-100">
          {firmas.length === 0 ? (
            <tr>
              <td
                colSpan={4}
                className="px-4 py-8 text-center text-sm text-gray-500"
              >
                No existen firmas digitales disponibles para mostrar.
              </td>
            </tr>
          ) : (
            firmas.map((firma) => (
              <tr key={firma.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 text-sm text-gray-700">
                  {firma.id}
                </td>
                <td className="px-4 py-3 text-sm text-gray-700">
                  {usuarios[firma.firmante_id] ||
                    'Firmante no disponible'}
                </td>
                <td className="px-4 py-3 text-sm text-gray-700">
                  {formatearFecha(firma.fecha)}
                </td>
                <td className="px-4 py-3 text-sm text-gray-700">
                  {firma.tipo_firma}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
