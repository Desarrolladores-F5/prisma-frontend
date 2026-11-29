// src/app/empresas-externas/dashboard/page.tsx

'use client';

import ProtectedRoute from '@/components/layout/ProtectedRoute';
import EmpresaExternaDashboard from '@/components/empresas-externas/EmpresaExternaDashboard';

export default function EmpresasExternasDashboardPage() {
  return (
    <ProtectedRoute rolPermitido={4}>
      <main className="min-h-screen bg-gray-100 px-4 py-8 md:px-8">
        <div className="mx-auto max-w-7xl">
          <EmpresaExternaDashboard />
        </div>
      </main>
    </ProtectedRoute>
  );
}
