'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';

import { obtenerRolDesdeToken } from '@/lib/validate-role';

interface Props {
  children: ReactNode;
  rolPermitido?: number | number[];
}

type EstadoAcceso = 'verificando' | 'autorizado' | 'denegado';

function tokenVigente(token: string): boolean {
  try {
    const partes = token.split('.');

    if (partes.length !== 3) {
      return false;
    }

    const contenido = partes[1]
      .replace(/-/g, '+')
      .replace(/_/g, '/');

    const relleno = '='.repeat(
      (4 - (contenido.length % 4)) % 4
    );

    const payload: unknown = JSON.parse(
      atob(contenido + relleno)
    );

    if (
      typeof payload !== 'object' ||
      payload === null ||
      !('exp' in payload) ||
      typeof payload.exp !== 'number' ||
      !Number.isFinite(payload.exp)
    ) {
      return false;
    }

    return payload.exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

export default function ProtectedRoute({
  children,
  rolPermitido,
}: Props) {
  const router = useRouter();

  const [estado, setEstado] =
    useState<EstadoAcceso>('verificando');

  useEffect(() => {
    const token = localStorage.getItem('token');

    if (!token || !tokenVigente(token)) {
      setEstado('denegado');
      router.replace('/acceso-denegado');
      return;
    }

    if (rolPermitido !== undefined) {
      const rol = obtenerRolDesdeToken(token);

      const rolesPermitidos = Array.isArray(rolPermitido)
        ? rolPermitido
        : [rolPermitido];

      if (
        rol === null ||
        !Number.isSafeInteger(rol) ||
        !rolesPermitidos.includes(rol)
      ) {
        setEstado('denegado');
        router.replace('/acceso-denegado');
        return;
      }
    }

    setEstado('autorizado');
  }, [router, rolPermitido]);

  if (estado !== 'autorizado') {
    return (
      <div
        className="flex min-h-screen items-center justify-center bg-gray-50 p-6"
        role="status"
      >
        <p className="text-sm text-gray-600">
          {estado === 'verificando'
            ? 'Verificando permisos de acceso…'
            : 'Acceso no autorizado.'}
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
