// src/lib/kpisApi.ts

export interface Kpi {
  id: number;
  nombre: string;
  descripcion: string | null;
  empresa_id: number;
  faena_id: number | null;
  unidad: string;
  periodicidad: string;
  tipo_calculo: string;
  criterio_agregacion: string;
  activo: boolean;
  fecha_creacion?: string;
}

export interface KpiDetalle extends Kpi {
  formula: string | null;
  version_formula: number;
  fecha_actualizacion?: string;
}

export interface KpiVariable {
  id: number;
  kpi_id: number;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  unidad: string | null;
  origen: 'manual' | 'sistema';
  obligatorio: boolean;
  activo: boolean;
}

export interface KpiPeriodo {
  id: number;
  kpi_id: number;
  periodo_inicio: string;
  periodo_fin: string;
  resultado: number | string | null;
  estado: string;
  formula_utilizada: string | null;
  version_formula: number;
  fecha_calculo: string | null;
  fecha_creacion?: string;
}

export interface KpiMeta {
  id: number;
  kpi_id: number;
  valor_objetivo: string;
  criterio: 'mayor_igual' | 'menor_igual' | 'igual';
  fecha_inicio: string;
  fecha_fin: string | null;
}

export interface KpiCumplimiento {
  kpi_id: number;
  periodo_id: number;
  meta_id: number;
  resultado: number;
  valor_objetivo: number;
  criterio: KpiMeta['criterio'];
  cumple: boolean;
  brecha: number;
  version_formula: number;
}

export interface KpiHistorial {
  kpi: {
    id: number;
    nombre: string;
    unidad: string;
    periodicidad: string;
  };
  total: number;
  pagina: number;
  limite: number;
  total_paginas: number;
  periodos: KpiPeriodo[];
}

const validarId = (id: number): number => {
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new Error('Identificador KPI inválido.');
  }
  return id;
};

async function solicitarKpi<T>(
  ruta: string,
  opciones: RequestInit = {}
): Promise<T> {
  if (typeof window === 'undefined') {
    throw new Error('Esta operación requiere una sesión activa.');
  }

  const token = localStorage.getItem('token');

  if (!token) {
    throw new Error('Debes iniciar sesión como administrador.');
  }

  const urlBase = process.env.NEXT_PUBLIC_API_URL;

  if (!urlBase) {
    throw new Error('NEXT_PUBLIC_API_URL no está configurada.');
  }

  const respuesta = await fetch(
    `${urlBase.replace(/\/+$/, '')}/api/kpis${ruta}`,
    {
      ...opciones,
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...opciones.headers,
      },
    }
  );

  if (!respuesta.ok) {
    const error: { mensaje?: string } =
      await respuesta.json().catch(() => ({}));

    throw new Error(
      error.mensaje ||
      `No se pudo completar la solicitud (${respuesta.status}).`
    );
  }

  return respuesta.json() as Promise<T>;
}

export const listarKpis = async (): Promise<Kpi[]> => {
  const respuesta = await solicitarKpi<{
    total: number;
    kpis: Kpi[];
  }>('');

  return respuesta.kpis;
};

export const consultarDetalleKpi = async (
  kpiId: number
): Promise<KpiDetalle> => {
  const respuesta = await solicitarKpi<{
    kpi: KpiDetalle;
  }>(`/${validarId(kpiId)}`);

  return respuesta.kpi;
};

export const consultarHistorialKpi = (
  kpiId: number,
  pagina = 1,
  limite = 50
): Promise<KpiHistorial> =>
  solicitarKpi<KpiHistorial>(
    `/${validarId(kpiId)}/historial?pagina=${pagina}&limite=${limite}`
  );

export const listarVariablesKpi = async (
  kpiId: number
): Promise<KpiVariable[]> => {
  const respuesta = await solicitarKpi<{
    kpi_id: number;
    total: number;
    variables: KpiVariable[];
  }>(`/${validarId(kpiId)}/variables`);

  return respuesta.variables;
};

export const crearKpi = (
  datos: {
    nombre: string;
    descripcion?: string;
    unidad?: string;
    periodicidad?: string;
    faena_id?: number | null;
  }
): Promise<{ mensaje: string; kpi: Kpi }> =>
  solicitarKpi('', {
    method: 'POST',
    body: JSON.stringify(datos),
  });

export const crearVariableKpi = (
  kpiId: number,
  datos: {
    codigo: string;
    nombre: string;
    descripcion?: string;
    unidad?: string;
  }
): Promise<{ mensaje: string; variable: KpiVariable }> =>
  solicitarKpi(`/${validarId(kpiId)}/variables`, {
    method: 'POST',
    body: JSON.stringify(datos),
  });

export const configurarFormulaKpi = (
  kpiId: number,
  formula: string
): Promise<{
  mensaje: string;
  kpi: Kpi & { formula: string; version_formula: number };
}> =>
  solicitarKpi(`/${validarId(kpiId)}/formula`, {
    method: 'PUT',
    body: JSON.stringify({ formula }),
  });

export const crearPeriodoKpi = (
  kpiId: number,
  datos: { periodo_inicio: string; periodo_fin: string }
): Promise<{ mensaje: string; periodo: KpiPeriodo }> =>
  solicitarKpi(`/${validarId(kpiId)}/periodos`, {
    method: 'POST',
    body: JSON.stringify(datos),
  });

export interface KpiValorRegistrado {
  id: number;
  kpi_id: number;
  periodo_id: number;
  variable_id: number;
  valor: string;
  fecha_registro: string;
}

export interface RespuestaValoresKpi {
  kpi_id: number;
  periodo_id: number;
  total: number;
  valores: KpiValorRegistrado[];
}

export const listarValoresPeriodoKpi = (
  kpiId: number,
  periodoId: number
): Promise<RespuestaValoresKpi> =>
  solicitarKpi<RespuestaValoresKpi>(
    `/${validarId(kpiId)}/periodos/${validarId(periodoId)}/valores`
  );

export const registrarValorKpi = (
  kpiId: number,
  periodoId: number,
  variableId: number,
  valor: string
): Promise<{ mensaje: string }> =>
  solicitarKpi(
    `/${validarId(kpiId)}/periodos/${validarId(periodoId)}/valores`,
    {
      method: 'POST',
      body: JSON.stringify({
        variable_id: validarId(variableId),
        valor,
      }),
    }
  );

export const calcularPeriodoKpi = (
  kpiId: number,
  periodoId: number
): Promise<{ mensaje: string; periodo: KpiPeriodo }> =>
  solicitarKpi(
    `/${validarId(kpiId)}/periodos/${validarId(periodoId)}/calcular`,
    {
      method: 'POST',
      body: JSON.stringify({}),
    }
  );

export const listarMetasKpi = async (
  kpiId: number
): Promise<KpiMeta[]> => {
  const respuesta = await solicitarKpi<{
    kpi_id: number;
    total: number;
    metas: KpiMeta[];
  }>(`/${validarId(kpiId)}/metas`);

  return respuesta.metas;
};

export const crearMetaKpi = (
  kpiId: number,
  datos: {
    valor_objetivo: string;
    criterio: KpiMeta['criterio'];
    fecha_inicio: string;
    fecha_fin: string | null;
  }
): Promise<{ mensaje: string; meta: KpiMeta }> =>
  solicitarKpi(`/${validarId(kpiId)}/metas`, {
    method: 'POST',
    body: JSON.stringify(datos),
  });

export const consultarCumplimientoKpi = async (
  kpiId: number,
  periodoId: number
): Promise<KpiCumplimiento> => {
  const respuesta = await solicitarKpi<{
    cumplimiento: KpiCumplimiento;
  }>(
    `/${validarId(kpiId)}/periodos/${validarId(periodoId)}/cumplimiento`
  );

  return respuesta.cumplimiento;
};
