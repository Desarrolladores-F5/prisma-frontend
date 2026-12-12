'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import TablaCapacitacionesTrabajador from '@/components/trabajador/TablaCapacitacionesTrabajador';
import FormularioExamenTrabajador from '@/components/trabajador/FormularioExamenTrabajador';
import ReproductorVideoCapacitacion from '@/components/trabajador/ReproductorVideoCapacitacion';

export default function CapacitacionesTrabajadorPage() {
  const [capacitacionSeleccionada, setCapacitacionSeleccionada] =
    useState<any | null>(null);
  const [capacitacionVideo, setCapacitacionVideo] =
    useState<any | null>(null);
  const [refrescar, setRefrescar] = useState(false);
  const router = useRouter();

  const volverAlListado = () => {
    setCapacitacionSeleccionada(null);
    setCapacitacionVideo(null);
    setRefrescar((actual) => !actual);
  };

  return (
    <div className="p-6">
      {capacitacionVideo ? (
        <ReproductorVideoCapacitacion
          capacitacion={capacitacionVideo}
          onVolver={volverAlListado}
        />
      ) : capacitacionSeleccionada ? (
        <FormularioExamenTrabajador
          capacitacion={capacitacionSeleccionada}
          onVolver={volverAlListado}
        />
      ) : (
        <>
          <div className="flex justify-between items-center mb-4">
            <h1 className="text-2xl font-bold">Capacitaciones</h1>
            <button
              onClick={() => router.push('/trabajador/dashboard')}
              className="bg-gray-800 text-white px-4 py-2 rounded hover:bg-gray-900"
            >
              Volver al Inicio
            </button>
          </div>

          <TablaCapacitacionesTrabajador
            refrescar={refrescar}
            onResponder={(cap) => {
              setCapacitacionVideo(null);
              setCapacitacionSeleccionada(cap);
            }}
            onVerVideo={(cap) => {
              setCapacitacionSeleccionada(null);
              setCapacitacionVideo(cap);
            }}
          />
        </>
      )}
    </div>
  );
}
