'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

import { obtenerRolDesdeToken, obtenerNombreDesdeToken } from '@/lib/validate-role';
import { useLogout } from '@/hooks/useLogout';
import { obtenerTotalEntregasPorResolver } from '@/lib/empresasExternasApi';
import { listarKpis } from '@/lib/kpisApi';

import {
  obtenerTotalUsuarios,
  obtenerTotalReportesActivos,
  obtenerTotalAuditorias,
  obtenerTotalCapacitaciones,
  obtenerTotalDocumentos,
  obtenerTotalMedidasCorrectivas,
  obtenerTotalInspecciones,
  obtenerTotalNotificaciones,
  obtenerTotalEPP,
  obtenerTotalFormularios,
  obtenerTotalExamenes,
  obtenerTotalEstadisticas
} from '@/lib/api';

import DashboardCard from '@/components/ui/DashboardCard';
import SectionPlaceholder from '@/components/ui/SectionPlaceholder';
import Header from '@/components/layout/Header';

export default function AdminDashboard() {
  const router = useRouter();
  const { cerrarSesion } = useLogout();

  const [permitido, setPermitido] = useState(false);
  const [nombreUsuario, setNombreUsuario] = useState('');

  const [totalUsuarios, setTotalUsuarios] = useState(0);
  const [totalReportes, setTotalReportes] = useState(0);
  const [totalAuditorias, setTotalAuditorias] = useState(0);
  const [totalCapacitaciones, setTotalCapacitaciones] = useState(0);
  const [totalDocumentos, setTotalDocumentos] = useState(0);
  const [entregasPorResolver, setEntregasPorResolver] =
    useState<number | 'cargando' | 'error'>('cargando');
  const [totalMedidas, setTotalMedidas] = useState(0);
  const [totalInspecciones, setTotalInspecciones] = useState(0);
  const [totalNotificaciones, setTotalNotificaciones] = useState(0);
  const [totalEPP, setTotalEPP] = useState(0);
  const [totalFormularios, setTotalFormularios] = useState(0);
  const [totalExamenes, setTotalExamenes] = useState(0);
  const [totalEstadisticas, setTotalEstadisticas] = useState(0);
  const [totalKpis, setTotalKpis] = useState<number | null>(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/acceso-denegado');
      return;
    }

    const rol_id = obtenerRolDesdeToken(token);
    const nombre = obtenerNombreDesdeToken(token);
    if (rol_id !== 1) {
      router.push('/acceso-denegado');
      return;
    }

    setPermitido(true);
    setNombreUsuario(nombre || 'Usuario');

    obtenerTotalUsuarios().then(setTotalUsuarios).catch(() => setTotalUsuarios(0));
    obtenerTotalReportesActivos().then(setTotalReportes).catch(() => setTotalReportes(0));
    obtenerTotalAuditorias().then(setTotalAuditorias).catch(() => setTotalAuditorias(0));
    obtenerTotalCapacitaciones().then(setTotalCapacitaciones).catch(() => setTotalCapacitaciones(0));
    obtenerTotalDocumentos().then(setTotalDocumentos).catch(() => setTotalDocumentos(0));
    obtenerTotalMedidasCorrectivas().then(setTotalMedidas).catch(() => setTotalMedidas(0));
    obtenerTotalInspecciones().then(setTotalInspecciones).catch(() => setTotalInspecciones(0));
    obtenerTotalNotificaciones().then(setTotalNotificaciones).catch(() => setTotalNotificaciones(0));
    obtenerTotalEPP().then(setTotalEPP).catch(() => setTotalEPP(0));
    obtenerTotalFormularios().then(setTotalFormularios).catch(() => setTotalFormularios(0));
    obtenerTotalExamenes().then(setTotalExamenes).catch(() => setTotalExamenes(0));
    obtenerTotalEstadisticas().then(setTotalEstadisticas).catch(() => setTotalEstadisticas(0));

    const controlador = new AbortController();
    setEntregasPorResolver('cargando');
    setTotalKpis(null);

    listarKpis()
      .then(kpis => {
        if (!controlador.signal.aborted) {
          setTotalKpis(kpis.length);
        }
      })
      .catch(() => {
        if (!controlador.signal.aborted) {
          setTotalKpis(null);
        }
      });

    obtenerTotalEntregasPorResolver(controlador.signal)
      .then(total => {
        if (!controlador.signal.aborted) setEntregasPorResolver(total);
      })
      .catch(() => {
        if (!controlador.signal.aborted) setEntregasPorResolver('error');
      });

    return () => controlador.abort();
  }, [router]);

  if (!permitido) return null;

  // Color de números alineado al header del admin
  const accentRole: 'admin' | 'supervisor' | 'trabajador' = 'admin';

  return (
    <div className="space-y-6 text-sm text-gray-700">
      <Header nombreUsuario={nombreUsuario} onLogout={cerrarSesion} rol="admin" />

      <div className="grid grid-cols-2 md:grid-cols-3 gap-6 mb-10">
        <Link href="/admin/dashboard/usuarios" className="block">
          <DashboardCard title="Usuarios" value={totalUsuarios.toString()} icon="👥" accentRole={accentRole} />
        </Link>
        <Link href="/admin/dashboard/reportes" className="block">
          <DashboardCard title="Reportes" value={totalReportes.toString()} icon="📊" accentRole={accentRole} />
        </Link>
        <Link href="/admin/dashboard/auditorias" className="block">
          <DashboardCard title="Auditorías" value={totalAuditorias.toString()} icon="📋" accentRole={accentRole} />
        </Link>
        <Link href="/admin/dashboard/inspecciones" className="block">
          <DashboardCard title="Inspecciones" value={totalInspecciones.toString()} icon="🔍" accentRole={accentRole} />
        </Link>
        <Link href="/admin/dashboard/capacitaciones" className="block">
          <DashboardCard title="Capacitaciones" value={totalCapacitaciones.toString()} icon="🎓" accentRole={accentRole} />
        </Link>
        <Link href="/admin/dashboard/documentos" className="block">
          <DashboardCard title="Documentos" value={totalDocumentos.toString()} icon="📑" accentRole={accentRole} />
        </Link>
        <Link href="/admin/dashboard/documentos/externos" className="block">
          <DashboardCard
            title="Gestión de contratistas"
            value={typeof entregasPorResolver === 'number' ? entregasPorResolver.toString() : '—'}
            icon="📥"
            accentRole={accentRole}
          />
        </Link>
        <Link href="/admin/dashboard/medidas" className="block">
          <DashboardCard title="Medidas Correctivas" value={totalMedidas.toString()} icon="🛠️" accentRole={accentRole} />
        </Link>
        <Link href="/admin/dashboard/notificaciones" className="block">
          <DashboardCard title="Notificaciones" value={totalNotificaciones.toString()} icon="🔔" accentRole={accentRole} />
        </Link>
        <Link href="/admin/dashboard/epp" className="block">
          <DashboardCard title="EPP" value={totalEPP.toString()} icon="🦺" accentRole={accentRole} />
        </Link>
        <Link href="/admin/dashboard/formularios" className="block">
          <DashboardCard title="Formularios" value={totalFormularios.toString()} icon="📋" accentRole={accentRole} />
        </Link>
        <Link href="/admin/dashboard/examenes" className="block">
          <DashboardCard title="Exámenes" value={totalExamenes.toString()} icon="📝" accentRole={accentRole} />
        </Link>
        <Link href="/admin/dashboard/estadisticas" className="block">
          <DashboardCard title="Estadísticas" value={totalEstadisticas.toString()} icon="📈" accentRole={accentRole} />
        </Link>
        <Link href="/admin/dashboard/kpis" className="block">
          <DashboardCard
            title="Indicadores KPI"
            value={totalKpis === null ? '—' : totalKpis.toString()}
            icon="📊"
            accentRole={accentRole}
          />
        </Link>
      </div>
    </div>
  );
}
