export type UserRole = 'superadmin' | 'viewer';

export interface UserSession {
  username: string;
  role: UserRole;
  displayName: string;
  token: string;
}

export type CrossMatchStatus = 'ok' | 'warning' | 'error';

export interface Anexo2LaborRow {
  id: string;
  manoDeObra: string;
  etapa: string;
  unidad: string;
  valorUnidad: number;
  horasAgendadas: number;
  valorMinuto: number;
  duracionMinutos: number;
  valorTotal: number;
  honorariosLiquidador: number;
  nota: string;
  roleType: 'surgeon' | 'anesthesiologist' | 'assistant_time' | 'fixed';
  matchStatus?: CrossMatchStatus;
  matchMessage?: string;
}

export interface Anexo2LabRow {
  id: string;
  cup: string;
  descripcion: string;
  cantidad: number;
  valorUnitario: number;
  utilidadPct: number;
  valorTotal: number;
  notas: string;
}

export interface Anexo2SupplyRow {
  id: string;
  codigo: string;
  descripcion: string;
  grupo: string;
  presentacion: string;
  cantidadDespacho: number;
  cantidadUtilizada: number;
  unidadMedida: string;
  valorPresentacion: number;
  valorTotal: number;
  utilidadPct: number;
  valorTotalUtilidad: number;
  notas: string;
  factor?: number; // e.g. 0.70 for trocar 70% rule
  isTrocarKit?: boolean;
  matchStatus?: CrossMatchStatus;
  matchMessage?: string;
  previousValorPresentacion?: number;
}

export interface Anexo2OxygenRow {
  id: string;
  codigo: string;
  oxigeno: string;
  presentacion: string;
  cantidadDespacho: number;
  cantidadUtilizada: number;
  litrosMin: number;
  valorPresentacion: number;
  valorTotalXLitros: number;
  valorGastoXMin: number;
  minutosUtilizados: number;
  matchStatus?: CrossMatchStatus;
  matchMessage?: string;
}

export interface Anexo2EstanciaRow {
  id: string;
  codigo: string;
  descripcion: string;
  cantidad: number;
  valorUnitario: number;
  utilidadPct: number;
  valorTotal: number;
  notas: string;
}

export interface Anexo2OtrosRow {
  id: string;
  descripcion: string;
  cantidad: number;
  valorUnitario: number;
  valorTotalPaciente: number;
  notas: string;
}

export interface Anexo2TechDeviceRow {
  id: string;
  descripcion: string;
  cantidad: number;
  valorUnitario: number;
  ivaPct: number;
  valorUnitarioConIva: number;
  cantidadProm3Anos: number;
  valorTotal: number;
  notas: string;
}

export interface ContractComparisonRow {
  etiqueta: string;
  valorVentaPleno: number;
  valorVentaConDescuentos: number;
  diferenciaHila: number;
  porcentajeDiferencial: number;
  notas: string;
}

export interface ProcedureNotaTecnica {
  id: string;
  numero: number;
  esNuevo: boolean;
  cup: string;
  nombre: string;
  capituloCup: string;
  capituloCorto: string;
  categoria: string;
  tiempoCirujano: number;
  tiempoAnestesiologo: number;
  // Anexo 2 Detailed Tables
  talentoHumano: Anexo2LaborRow[];
  prequirurgicoLabs: Anexo2LabRow[];
  valoracion: Anexo2LabRow[];
  transoperatorioInsumos: Anexo2SupplyRow[];
  oxigeno: Anexo2OxygenRow[];
  estancias: Anexo2EstanciaRow[];
  postquirurgicoLabs: Anexo2LabRow[];
  postquirurgicoInsumos: Anexo2SupplyRow[];
  otros: Anexo2OtrosRow[];
  dispositivosTecnologicos: Anexo2TechDeviceRow[];
  inclusionesTecnologicas: string;
  // Percentages & overrides
  pctIndirecto: number; // e.g., 0.26 or 0.15
  pctAdminDispositivos: number; // e.g., 0.05 or 0
  pctUtilidad: number; // e.g., 0.2012
  valorKitTrocar: number;
  valorMateriales: number;
  // Calculated Totals
  totalTalentoHumano: number;
  totalPrequirurgicoLabs: number;
  totalValoracion: number;
  totalTransoperatorio: number;
  totalEstancias: number;
  totalPostquirurgicoLabs: number;
  totalPostquirurgicoInsumos: number;
  totalOtros: number;
  totalCostosDirectos: number;
  valorCostoAdmInterno: number;
  costoTotalInternoHila: number;
  totalDispositivosTecnologicos: number;
  valorCostoAdmDispositivos: number;
  costoTotalDispositivosTecnologicos: number;
  costoTotalProyecto: number;
  valorUtilidad: number;
  valorFinalVentaProyecto: number;
  valorTotalSinMateriales: number;
  // Contract & Market Reference
  valorPaqueteHila: ContractComparisonRow;
  referenciaMercado: ContractComparisonRow;
  // Variant (Con Kit Trocar vs Reutilizable for procedures 1-12)
  variant?: {
    label: string;
    totalTransoperatorio: number;
    totalDispositivosTecnologicos: number;
    valorKitTrocar: number;
    valorFinalVentaProyecto: number;
    valorTotalSinMateriales: number;
  };
  // Nota Técnica Text Sections (I - VI)
  seccionesTexto: {
    insumosQuirurgicos: string;
    medicamentosTransoperatorios: string;
    solucionesGases: string;
    inclusiones: string;
    exclusiones: string;
    causasRuptura: string;
    observaciones: string;
  };
  // Cross-match diagnostics
  alertCount: number;
  warningCount: number;
  lastUpdatedAt?: string;
}

export interface MasterTHItem {
  id: string;
  cargo: string;
  unidad: string;
  valorUnidad: number;
  horasAgendadas: number;
  valorMinuto: number;
  updatedAt: string;
  tipoContrato?: string;
  horasContratadas?: number;
  salarioBasico?: number;
  promedioRecargos?: number;
  auxilioTransporte?: number;
  totalDevengado?: number;
  salarioIntegral?: number;
  aportesSeguridadSocial?: number;
  aporteSalud?: number;
  aportePension?: number;
  arl?: number;
  aportesParafiscales?: number;
  prestacionesSociales?: number;
  cesantias?: number;
  interesCesantias?: number;
  primaLegal?: number;
  vacaciones?: number;
}

export interface MasterFarmaciaItem {
  codigo: string;
  descripcion: string;
  grupo: string;
  presentacion: string;
  cantidadDespacho: number;
  unidadMedida: string;
  valorPresentacion: number;
  updatedAt: string;
}

export interface CrossMatchAlert {
  id: string;
  source: 'TH-' | 'P_FARMACIA';
  codeOrRole: string;
  description: string;
  severity: CrossMatchStatus;
  reason: string;
  affectedProcedures: number;
  oldValue?: number;
  newValue?: number;
  timestamp: string;
}

export interface MasterDataState {
  talentoHumano: MasterTHItem[];
  farmacia: MasterFarmaciaItem[];
  alerts: CrossMatchAlert[];
  lastSyncTH: string | null;
  lastSyncFarmacia: string | null;
}
