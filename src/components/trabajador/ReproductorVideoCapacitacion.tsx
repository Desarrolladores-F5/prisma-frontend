'use client';

interface Props {
  capacitacion: {
    titulo?: string;
    descripcion?: string;
    video_url?: string | null;
  };
  onVolver: () => void;
}

export default function ReproductorVideoCapacitacion({
  capacitacion,
  onVolver,
}: Props) {
  const enlace = capacitacion.video_url || '';

  // Solamente admitimos la URL canónica generada por el backend.
  const coincidencia = enlace.match(
    /^https:\/\/www\.youtube\.com\/watch\?v=([A-Za-z0-9_-]{11})$/
  );

  const videoId = coincidencia?.[1];

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">
          Video: {capacitacion.titulo || 'Capacitación'}
        </h2>

        <button
          type="button"
          onClick={onVolver}
          className="bg-gray-700 text-white px-4 py-2 rounded hover:bg-gray-800"
        >
          Volver a Capacitaciones
        </button>
      </div>

      {capacitacion.descripcion && (
        <p className="text-gray-700">{capacitacion.descripcion}</p>
      )}

      {videoId ? (
        <div className="w-full max-w-4xl">
          <div className="relative w-full aspect-video overflow-hidden rounded-lg bg-black">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${videoId}`}
              title={`Video de capacitación: ${capacitacion.titulo || 'Capacitación'}`}
              className="absolute inset-0 w-full h-full"
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          </div>
          <p className="mt-3 text-sm text-gray-600">
            Puedes revisar el video antes de rendir tu evaluación.
            Verlo no significa aprobar automáticamente la capacitación.
          </p>
        </div>
      ) : (
        <p className="text-red-600">
          Esta capacitación no tiene un enlace de YouTube válido.
        </p>
      )}
    </section>
  );
}
