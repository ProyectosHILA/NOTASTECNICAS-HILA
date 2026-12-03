import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  FileText,
  Layers,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { CrossMatchStatus, ProcedureNotaTecnica, UserSession } from '../types/hila';
import { formatCOP, formatPct } from '../utils/calculations';
import { exportProcedureAnexo2Excel } from '../utils/exportExcel';
import { exportProcedureSecurePDF } from '../utils/exportPdf';

interface ProcedureDetailViewProps {
  procedure: ProcedureNotaTecnica;
  user: UserSession;
  onBack: () => void;
}

function StatusBadge({ status, message }: { status?: CrossMatchStatus; message?: string }) {
  if (status === 'error') {
    return (
      <span
        title={message}
        className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-red-800 bg-red-100 border border-red-300 px-2 py-0.5 rounded"
      >
        <XCircle className="w-3.5 h-3.5 text-red-600 shrink-0" />
        <span>Sin cruce</span>
      </span>
    );
  }
  if (status === 'warning') {
    return (
      <span
        title={message}
        className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-900 bg-amber-100 border border-amber-300 px-2 py-0.5 rounded"
      >
        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
        <span>Revisar código</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
      <span>Verificado</span>
    </span>
  );
}

export const ProcedureDetailView: React.FC<ProcedureDetailViewProps> = ({
  procedure,
  user,
  onBack,
}) => {
  const [viewMode, setViewMode] = useState<'resumen' | 'anexo2'>('anexo2');
  const [useVariant, setUseVariant] = useState(false);
  const [supplyFilter, setSupplyFilter] = useState<'all' | 'alerts'>('all');

  const activeTotalFinal =
    useVariant && procedure.variant
      ? procedure.variant.valorFinalVentaProyecto
      : procedure.valorFinalVentaProyecto;

  const activeTotalSinMateriales =
    useVariant && procedure.variant
      ? procedure.variant.valorTotalSinMateriales
      : procedure.valorTotalSinMateriales;

  const activeTransop =
    useVariant && procedure.variant
      ? procedure.variant.totalTransoperatorio
      : procedure.totalTransoperatorio;

  const activeDispTec =
    useVariant && procedure.variant
      ? procedure.variant.totalDispositivosTecnologicos
      : procedure.totalDispositivosTecnologicos;

  const activeKitTrocar =
    useVariant && procedure.variant ? procedure.variant.valorKitTrocar : procedure.valorKitTrocar;

  const displayedSupplies =
    supplyFilter === 'alerts'
      ? procedure.transoperatorioInsumos.filter((r) => r.matchStatus && r.matchStatus !== 'ok')
      : procedure.transoperatorioInsumos;

  const baseSum = procedure.totalCostosDirectos + procedure.totalDispositivosTecnologicos;

  return (
    <div className="max-w-[1440px] mx-auto px-6 py-8 space-y-6">
      {/* Top Action & Breadcrumb Header */}
      <div className="bg-white/95 backdrop-blur-xs border border-slate-200 rounded-3xl p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-xs font-semibold text-sky-700 hover:text-sky-900 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver al Directorio de Notas Técnicas</span>
          </button>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <span className="hila-blue-flow text-white font-mono font-semibold px-2.5 py-0.5 rounded">
              CUP {procedure.cup}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-slate-700">{procedure.capituloCorto}</span>
            <span aria-hidden="true">·</span>
            <span className="text-slate-600">{procedure.categoria}</span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-display font-bold text-slate-900 tracking-tight">
            {procedure.numero}. {procedure.nombre}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => exportProcedureAnexo2Excel(procedure)}
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shadow-xs"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Exportar Excel (Anexo 2)</span>
          </button>
          <button
            type="button"
            onClick={() => exportProcedureSecurePDF(procedure, user)}
            className="px-4 py-2.5 rounded-xl hila-blue-flow hover:brightness-105 text-white text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap shadow-xs"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Exportar PDF Seguro</span>
          </button>
        </div>
      </div>

      {/* Mode Switcher + Variant Selector */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1.5 bg-white/95 border border-slate-200 rounded-xl w-fit shadow-xs">
          <button
            type="button"
            onClick={() => setViewMode('resumen')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              viewMode === 'resumen'
                ? 'hila-blue-flow text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Hoja Resumen (Nota Técnica)</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('anexo2')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              viewMode === 'anexo2'
                ? 'hila-blue-flow text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Formato Anexo 2 Completo</span>
          </button>
        </div>

        {procedure.variant && (
          <div className="flex items-center gap-2 p-1.5 bg-white/95 border border-slate-200 rounded-xl w-fit shadow-xs">
            <button
              type="button"
              onClick={() => setUseVariant(false)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                !useVariant
                  ? 'hila-blue-flow text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Con Kit Trocar Desechable
            </button>
            <button
              type="button"
              onClick={() => setUseVariant(true)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                useVariant
                  ? 'hila-blue-flow text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {procedure.variant.label}
            </button>
          </div>
        )}
      </div>

      {/* Alert Banner if cross-match warnings exist */}
      {(procedure.alertCount > 0 || procedure.warningCount > 0) && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-950">
              <p className="font-semibold">
                Diagnóstico de Cruce Automático: {procedure.alertCount} código(s) sin cruce y{' '}
                {procedure.warningCount} ítem(s) para revisión
              </p>
              <p className="text-amber-800 mt-0.5">
                Las filas resaltadas en ámbar o rojo dentro del Anexo 2 requieren validación contra
                P_FARMACIA o asignación de código Bionexo.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setViewMode('anexo2');
              setSupplyFilter(supplyFilter === 'alerts' ? 'all' : 'alerts');
            }}
            className="px-3.5 py-2 rounded-lg bg-amber-200/70 border border-amber-400 text-amber-950 text-xs font-semibold hover:bg-amber-200 transition-colors cursor-pointer shrink-0"
          >
            {supplyFilter === 'alerts' ? 'Mostrar todos los ítems' : 'Filtrar solo alertas'}
          </button>
        </div>
      )}

      {/* Top Financial Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white/95 border border-slate-200 rounded-xl p-4 shadow-xs">
          <p className="text-xs text-slate-500 font-medium">Valor Final (Con Materiales)</p>
          <p className="text-lg font-mono font-bold hila-blue-text tabular-nums mt-1">
            {formatCOP(activeTotalFinal)}
          </p>
        </div>
        <div className="bg-white/95 border border-slate-200 rounded-xl p-4 shadow-xs">
          <p className="text-xs text-slate-500 font-medium">Valor Total (Sin Materiales)</p>
          <p className="text-lg font-mono font-bold text-slate-900 tabular-nums mt-1">
            {formatCOP(activeTotalSinMateriales)}
          </p>
        </div>
        <div className="bg-white/95 border border-slate-200 rounded-xl p-4 shadow-xs">
          <p className="text-xs text-slate-500 font-medium">Talento Humano</p>
          <p className="text-lg font-mono font-bold text-emerald-700 tabular-nums mt-1">
            {formatCOP(procedure.totalTalentoHumano)}
          </p>
        </div>
        <div className="bg-white/95 border border-slate-200 rounded-xl p-4 shadow-xs">
          <p className="text-xs text-slate-500 font-medium">Transop. Med. e Insumos</p>
          <p className="text-lg font-mono font-bold text-slate-900 tabular-nums mt-1">
            {formatCOP(activeTransop)}
          </p>
        </div>
        <div className="bg-white/95 border border-slate-200 rounded-xl p-4 shadow-xs">
          <p className="text-xs text-slate-500 font-medium">Tiempos Quirúrgicos</p>
          <p className="text-sm font-mono font-semibold text-slate-800 tabular-nums mt-1.5 flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-sky-600" />
            Cx {procedure.tiempoCirujano}m · Anest {procedure.tiempoAnestesiologo}m
          </p>
        </div>
      </div>

      {viewMode === 'resumen' ? (
        /* HOJA RESUMEN - NOTA TÉCNICA */
        <div className="space-y-6">
          <div className="bg-white/95 border border-slate-200 rounded-2xl p-6 grid grid-cols-1 md:grid-cols-3 gap-6 shadow-xs">
            <div>
              <p className="text-xs text-slate-500 font-medium">Capítulo CUP</p>
              <p className="text-sm font-semibold text-slate-900 mt-1">{procedure.capituloCup}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium">Parámetros de Liquidación</p>
              <p className="text-sm font-mono text-slate-800 mt-1">
                Indirecto: {formatPct(procedure.pctIndirecto)} · Disp. Tec:{' '}
                {formatPct(procedure.pctAdminDispositivos)} · Utilidad:{' '}
                {formatPct(procedure.pctUtilidad)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium">Kit Trocar / Materiales 2.C.M.</p>
              <p className="text-sm font-mono text-slate-800 mt-1">
                Kit Trocar: {formatCOP(activeKitTrocar)} · Materiales: {formatCOP(activeDispTec)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white/95 border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
              <div className="hila-blue-flow px-6 py-3.5 text-white">
                <h3 className="text-sm font-display font-bold">
                  I. Insumos Quirúrgicos y Dispositivos Médicos Utilizados
                </h3>
              </div>
              <p className="p-6 text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                {procedure.seccionesTexto.insumosQuirurgicos}
              </p>
            </div>

            <div className="bg-white/95 border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
              <div className="hila-blue-flow px-6 py-3.5 text-white">
                <h3 className="text-sm font-display font-bold">
                  II. Medicamentos Utilizados en el Transoperatorio
                </h3>
              </div>
              <div className="p-6 space-y-4">
                <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                  {procedure.seccionesTexto.medicamentosTransoperatorios}
                </p>
                <div className="pt-4 border-t border-slate-200">
                  <h4 className="text-xs font-bold text-emerald-700 mb-2">
                    Soluciones y Gases Medicinales Utilizados
                  </h4>
                  <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                    {procedure.seccionesTexto.solucionesGases}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white/95 border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
              <div className="px-6 py-3.5 bg-emerald-600 text-white">
                <h3 className="text-sm font-display font-bold">III. Inclusiones del Paquete</h3>
              </div>
              <p className="p-6 text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                {procedure.seccionesTexto.inclusiones}
              </p>
            </div>

            <div className="bg-white/95 border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
              <div className="px-6 py-3.5 bg-amber-500 text-white">
                <h3 className="text-sm font-display font-bold">IV. Exclusiones del Paquete</h3>
              </div>
              <p className="p-6 text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                {procedure.seccionesTexto.exclusiones}
              </p>
            </div>

            <div className="bg-white/95 border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
              <div className="px-6 py-3.5 bg-rose-600 text-white">
                <h3 className="text-sm font-display font-bold">V. Causas de Ruptura del Paquete</h3>
              </div>
              <p className="p-6 text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                {procedure.seccionesTexto.causasRuptura}
              </p>
            </div>

            <div className="bg-white/95 border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
              <div className="hila-blue-flow px-6 py-3.5 text-white">
                <h3 className="text-sm font-display font-bold">
                  VI. Observaciones Financieras e Institucionales
                </h3>
              </div>
              <p className="p-6 text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                {procedure.seccionesTexto.observaciones}
              </p>
            </div>
          </div>
        </div>
      ) : (
        /* FORMATO ANEXO 2 COMPLETO */
        <div className="space-y-8">
          {/* Official Header Banner matching Anexo 2 */}
          <div className="hila-blue-flow rounded-2xl p-6 text-center space-y-1 text-white shadow-md">
            <h2 className="text-lg font-display font-bold text-white">{procedure.nombre}</h2>
            <p className="text-sm font-mono font-semibold text-sky-100">CUP {procedure.cup}</p>
            <p className="text-xs font-semibold tracking-wider text-white/90">
              HOSPITAL INFANTIL LOS ÁNGELES
            </p>
          </div>

          {/* 1. C.D. TALENTO HUMANO */}
          <div className="bg-white/95 border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
            <div className="px-6 py-4 hila-blue-flow text-white flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-white">
                  1. C.D. COSTOS DIRECTOS — TALENTO HUMANO
                </p>
                <p className="text-[11px] text-sky-100 mt-0.5">
                  FUENTE: NOMINA - TABLA PARA LIQUIDACION DE PROCEDIMIENTOS QUIRURGICOS "AÑO 2026"
                </p>
              </div>
              <div className="text-right">
                <span className="text-xs text-sky-100 mr-2">TOTAL:</span>
                <span className="text-base font-mono font-bold text-white tabular-nums">
                  {formatCOP(procedure.totalTalentoHumano)}
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#EFECE3] text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3 text-left font-semibold">MANO DE OBRA</th>
                    <th className="py-2.5 px-3 text-left font-semibold">ETAPA</th>
                    <th className="py-2.5 px-3 text-left font-semibold">UNIDAD</th>
                    <th className="py-2.5 px-3 text-right font-semibold">VALOR UNIDAD</th>
                    <th className="py-2.5 px-3 text-right font-semibold">HRS AGEND.</th>
                    <th className="py-2.5 px-3 text-right font-semibold">VALOR MINUTO</th>
                    <th className="py-2.5 px-3 text-right font-semibold">DURACIÓN (MIN)</th>
                    <th className="py-2.5 px-3 text-right font-semibold">VALOR TOTAL</th>
                    <th className="py-2.5 px-3 text-left font-semibold">NOTA</th>
                    <th className="py-2.5 px-3 text-left font-semibold">CRUCE TH-</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {procedure.talentoHumano.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-6 text-center text-slate-500">
                        Este procedimiento aún no tiene estructura de Talento Humano parametrizada.
                      </td>
                    </tr>
                  ) : (
                    procedure.talentoHumano.map((row) => (
                      <tr
                        key={row.id}
                        className={
                          row.matchStatus === 'error'
                            ? 'bg-red-50'
                            : row.matchStatus === 'warning'
                            ? 'bg-amber-50'
                            : 'hover:bg-sky-50/50'
                        }
                      >
                        <td className="py-2.5 px-3 font-medium text-slate-900">{row.manoDeObra}</td>
                        <td className="py-2.5 px-3 text-slate-700">{row.etapa}</td>
                        <td className="py-2.5 px-3 text-slate-500">{row.unidad}</td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800">
                          {formatCOP(row.valorUnidad)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                          {row.horasAgendadas}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                          {formatCOP(row.valorMinuto)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-sky-700 font-semibold">
                          {row.duracionMinutos}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums text-slate-900">
                          {formatCOP(row.valorTotal)}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">{row.nota || '-'}</td>
                        <td className="py-2.5 px-3">
                          <StatusBadge status={row.matchStatus} message={row.matchMessage} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* PREQUIRURGICO LABS & VALORACION */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white/95 border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
              <div className="px-5 py-3.5 hila-blue-flow text-white flex justify-between items-center">
                <span className="text-xs font-bold">
                  PREQUIRÚRGICO APOYO DIAGNOSTICO, LABORATORIOS
                </span>
                <span className="text-xs font-mono font-bold tabular-nums">
                  {formatCOP(procedure.totalPrequirurgicoLabs)}
                </span>
              </div>
              <table className="w-full text-xs">
                <thead className="bg-[#EFECE3] text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="py-2 px-3 text-left">CUP</th>
                    <th className="py-2 px-3 text-left">DESCRIPCIÓN</th>
                    <th className="py-2 px-3 text-right">CANT</th>
                    <th className="py-2 px-3 text-right">UTIL %</th>
                    <th className="py-2 px-3 text-right">TOTAL</th>
                    <th className="py-2 px-3 text-left">NOTAS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {procedure.prequirurgicoLabs.map((r) => (
                    <tr key={r.id}>
                      <td className="py-2 px-3 font-mono text-slate-700">{r.cup || '-'}</td>
                      <td className="py-2 px-3 text-slate-800">{r.descripcion}</td>
                      <td className="py-2 px-3 text-right font-mono text-slate-700">{r.cantidad}</td>
                      <td className="py-2 px-3 text-right font-mono text-slate-700">
                        {formatPct(r.utilidadPct)}
                      </td>
                      <td className="py-2 px-3 text-right font-mono font-semibold text-slate-900">
                        {formatCOP(r.valorTotal)}
                      </td>
                      <td className="py-2 px-3 text-slate-500">{r.notas}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bg-white/95 border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
              <div className="px-5 py-3.5 hila-blue-flow text-white flex justify-between items-center">
                <span className="text-xs font-bold">COSTO DIRECTOS - VALORACIÓN</span>
                <span className="text-xs font-mono font-bold tabular-nums">
                  {formatCOP(procedure.totalValoracion)}
                </span>
              </div>
              <table className="w-full text-xs">
                <thead className="bg-[#EFECE3] text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="py-2 px-3 text-left">CUP</th>
                    <th className="py-2 px-3 text-left">DESCRIPCIÓN</th>
                    <th className="py-2 px-3 text-right">CANT</th>
                    <th className="py-2 px-3 text-right">TOTAL</th>
                    <th className="py-2 px-3 text-left">NOTAS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {procedure.valoracion.map((r) => (
                    <tr key={r.id}>
                      <td className="py-2 px-3 font-mono text-slate-700">{r.cup}</td>
                      <td className="py-2 px-3 text-slate-800">{r.descripcion}</td>
                      <td className="py-2 px-3 text-right font-mono text-slate-700">{r.cantidad}</td>
                      <td className="py-2 px-3 text-right font-mono font-semibold text-slate-900">
                        {formatCOP(r.valorTotal)}
                      </td>
                      <td className="py-2 px-3 text-slate-500">{r.notas}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* TRANSOPERATORIO MEDICAMENTOS E INSUMOS */}
          <div className="bg-white/95 border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
            <div className="px-6 py-4 hila-blue-flow text-white flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-white">
                  COSTO DIRECTOS - TRANSOPERATORIO MEDICAMENTOS E INSUMOS
                </p>
                <p className="text-[11px] text-sky-100 mt-0.5">
                  FUENTE: BIONEXO / P_FARMACIA ({displayedSupplies.length} ítems mostrados)
                </p>
              </div>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() =>
                    setSupplyFilter(supplyFilter === 'alerts' ? 'all' : 'alerts')
                  }
                  className="px-3 py-1.5 rounded-lg bg-white/15 border border-white/25 text-xs font-semibold text-white hover:bg-white/25 cursor-pointer"
                >
                  {supplyFilter === 'alerts' ? 'Ver Todos' : 'Solo Alertas de Cruce'}
                </button>
                <div className="text-right">
                  <span className="text-xs text-sky-100 mr-2">TOTAL:</span>
                  <span className="text-base font-mono font-bold text-white tabular-nums">
                    {formatCOP(activeTransop)}
                  </span>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto max-h-[540px]">
              <table className="w-full text-[11px]">
                <thead className="sticky top-0 z-10 bg-[#EFECE3] text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3 text-left font-semibold">CÓDIGO</th>
                    <th className="py-2.5 px-3 text-left font-semibold">DESCRIPCIÓN</th>
                    <th className="py-2.5 px-3 text-left font-semibold">GRUPO</th>
                    <th className="py-2.5 px-3 text-left font-semibold">PRES.</th>
                    <th className="py-2.5 px-3 text-right font-semibold">DESP.</th>
                    <th className="py-2.5 px-3 text-right font-semibold">UTIL.</th>
                    <th className="py-2.5 px-3 text-left font-semibold">U.M.</th>
                    <th className="py-2.5 px-3 text-right font-semibold">VALOR PRES.</th>
                    <th className="py-2.5 px-3 text-right font-semibold">VALOR TOTAL</th>
                    <th className="py-2.5 px-3 text-left font-semibold">CRUCE P_FARMACIA</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {displayedSupplies.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-6 text-center text-slate-500">
                        No hay ítems que coincidan con el filtro seleccionado.
                      </td>
                    </tr>
                  ) : (
                    displayedSupplies.map((row) => (
                      <tr
                        key={row.id}
                        className={
                          row.matchStatus === 'error'
                            ? 'bg-red-50 border-l-4 border-red-500'
                            : row.matchStatus === 'warning'
                            ? 'bg-amber-50 border-l-4 border-amber-500'
                            : 'hover:bg-sky-50/50'
                        }
                      >
                        <td className="py-2 px-3 font-mono font-semibold text-sky-700 whitespace-nowrap">
                          {row.codigo || '0 (SIN CÓDIGO)'}
                        </td>
                        <td className="py-2 px-3 text-slate-900 font-medium max-w-[260px]">
                          <div>{row.descripcion}</div>
                          {row.notas && (
                            <div className="text-[10px] text-slate-500 mt-0.5">{row.notas}</div>
                          )}
                        </td>
                        <td className="py-2 px-3 text-slate-600">{row.grupo}</td>
                        <td className="py-2 px-3 text-slate-700">{row.presentacion}</td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700">
                          {row.cantidadDespacho}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-800">
                          {row.cantidadUtilizada}
                        </td>
                        <td className="py-2 px-3 text-slate-600">{row.unidadMedida}</td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-800">
                          {formatCOP(row.valorPresentacion)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-bold tabular-nums text-slate-900">
                          {formatCOP(row.valorTotalUtilidad)}
                        </td>
                        <td className="py-2 px-3">
                          <StatusBadge status={row.matchStatus} message={row.matchMessage} />
                          {row.matchStatus && row.matchStatus !== 'ok' && row.matchMessage && (
                            <p className="text-[10px] text-amber-800 mt-0.5 max-w-[190px]">
                              {row.matchMessage}
                            </p>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* OXIGENO MEDICINAL */}
          {procedure.oxigeno.length > 0 && (
            <div className="bg-white/95 border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
              <div className="px-5 py-3.5 hila-blue-flow text-white flex justify-between items-center">
                <span className="text-xs font-bold">OXÍGENO MEDICINAL</span>
                <span className="text-xs font-mono font-bold tabular-nums">
                  {formatCOP(procedure.oxigeno.reduce((a, b) => a + b.valorGastoXMin, 0))}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-[#EFECE3] text-slate-700 border-b border-slate-200">
                    <tr>
                      <th className="py-2 px-3 text-left">CÓDIGO</th>
                      <th className="py-2 px-3 text-left">OXÍGENO</th>
                      <th className="py-2 px-3 text-right">CANT. UTIL</th>
                      <th className="py-2 px-3 text-right">LITROS/MIN</th>
                      <th className="py-2 px-3 text-right">VALOR PRES.</th>
                      <th className="py-2 px-3 text-right">MIN. USO</th>
                      <th className="py-2 px-3 text-right">GASTO TOTAL</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {procedure.oxigeno.map((ox) => (
                      <tr key={ox.id}>
                        <td className="py-2 px-3 font-mono font-semibold text-sky-700">
                          {ox.codigo}
                        </td>
                        <td className="py-2 px-3 text-slate-800">{ox.oxigeno}</td>
                        <td className="py-2 px-3 text-right font-mono text-slate-700">
                          {ox.cantidadUtilizada}
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-slate-700">
                          {ox.litrosMin}
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-slate-700">
                          {formatCOP(ox.valorPresentacion)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-slate-700">
                          {ox.minutosUtilizados}
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-bold text-slate-900">
                          {formatCOP(ox.valorGastoXMin)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 2. C.M. DISPOSITIVOS TECNOLOGICOS */}
          <div className="bg-white/95 border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
            <div className="px-6 py-4 hila-blue-flow text-white flex justify-between items-center">
              <div>
                <p className="text-xs font-bold text-white">
                  2. C.M. COSTOS DIRECTOS - DISPOSITIVOS TECNOLÓGICOS
                </p>
                <p className="text-[11px] text-sky-100">Fuente: Johana Servicio Farmacéutico</p>
              </div>
              <span className="text-base font-mono font-bold text-white tabular-nums">
                {formatCOP(activeDispTec)}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#EFECE3] text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3 text-left font-semibold">DESCRIPCIÓN</th>
                    <th className="py-2.5 px-3 text-right font-semibold">CANT</th>
                    <th className="py-2.5 px-3 text-right font-semibold">VALOR UNITARIO</th>
                    <th className="py-2.5 px-3 text-right font-semibold">IVA %</th>
                    <th className="py-2.5 px-3 text-right font-semibold">UNIT. CON IVA</th>
                    <th className="py-2.5 px-3 text-right font-semibold">PROM. 3 AÑOS</th>
                    <th className="py-2.5 px-3 text-right font-semibold">VALOR TOTAL</th>
                    <th className="py-2.5 px-3 text-left font-semibold">NOTAS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {procedure.dispositivosTecnologicos.map((d) => (
                    <tr key={d.id}>
                      <td className="py-2.5 px-3 font-medium text-slate-900">{d.descripcion}</td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-700">{d.cantidad}</td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-700">
                        {formatCOP(d.valorUnitario)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-700">
                        {formatPct(d.ivaPct)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-700">
                        {formatCOP(d.valorUnitarioConIva)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-700">
                        {d.cantidadProm3Anos}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                        {formatCOP(d.valorTotal)}
                      </td>
                      <td className="py-2.5 px-3 text-slate-500">{d.notas}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 3. E.C. ESTRUCTURA DE COSTOS */}
          <div className="bg-white/95 border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
            <div className="px-6 py-4 hila-blue-flow text-white">
              <p className="text-sm font-display font-bold">
                3. E.C. ESTRUCTURA DE COSTOS — RESUMEN Y TARIFA FINAL
              </p>
            </div>
            <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-8">
              <table className="w-full text-xs">
                <thead className="bg-[#EFECE3] text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="py-2 px-3 text-left">COMPONENTE</th>
                    <th className="py-2 px-3 text-right">% TOTAL</th>
                    <th className="py-2 px-3 text-right">COSTO TOTAL $</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {[
                    ['TALENTO HUMANO', procedure.totalTalentoHumano],
                    [
                      'PREQUIRÚRGICO APOYO DIAGNOSTICO, LABORATORIOS',
                      procedure.totalPrequirurgicoLabs,
                    ],
                    ['VALORACIÓN', procedure.totalValoracion],
                    ['TRANSOPERATORIO MEDICAMENTOS E INSUMOS', activeTransop],
                    ['ESTANCIAS', procedure.totalEstancias],
                    [
                      'POSTQUIRÚRGICO APOYO DIAGNOSTICO, LABORATORIOS',
                      procedure.totalPostquirurgicoLabs,
                    ],
                    [
                      'POSTQUIRÚRGICO MEDICAMENTOS E INSUMOS',
                      procedure.totalPostquirurgicoInsumos,
                    ],
                    ['OTROS', procedure.totalOtros],
                    ['INSTRUMENTAL / DISPOSITIVOS TECNOLÓGICOS', activeDispTec],
                  ].map(([label, val]) => {
                    const num = Number(val);
                    const pct = baseSum > 0 ? num / baseSum : 0;
                    return (
                      <tr key={String(label)}>
                        <td className="py-2 px-3 text-slate-800">{label}</td>
                        <td className="py-2 px-3 text-right font-mono text-slate-600">
                          {formatPct(pct)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-semibold text-slate-900">
                          {formatCOP(num)}
                        </td>
                      </tr>
                    );
                  })}
                  <tr className="bg-[#EFECE3] font-bold">
                    <td className="py-2.5 px-3 text-slate-900">TOTAL COMPONENTES</td>
                    <td className="py-2.5 px-3 text-right font-mono text-sky-700">
                      {baseSum > 0 ? '100,00%' : '0,00%'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-sky-700">
                      {formatCOP(baseSum)}
                    </td>
                  </tr>
                </tbody>
              </table>

              <div className="space-y-3">
                {[
                  ['COSTOS DIRECTOS', formatCOP(procedure.totalCostosDirectos)],
                  [
                    `COSTO ADMINISTRATIVO INTERNO (${formatPct(procedure.pctIndirecto)})`,
                    formatCOP(procedure.valorCostoAdmInterno),
                  ],
                  ['COSTO TOTAL INTERNO HILA + COSTO ADM.', formatCOP(procedure.costoTotalInternoHila)],
                  [
                    `COSTO TOTAL DISPOSITIVOS TECNOLÓGICOS (+${formatPct(procedure.pctAdminDispositivos)})`,
                    formatCOP(procedure.costoTotalDispositivosTecnologicos),
                  ],
                  ['COSTO TOTAL PROYECTO ($)', formatCOP(procedure.costoTotalProyecto)],
                  [
                    `UTILIDAD ESPERADA (${formatPct(procedure.pctUtilidad)})`,
                    formatCOP(procedure.valorUtilidad),
                  ],
                ].map(([label, val]) => (
                  <div
                    key={label}
                    className="flex items-center justify-between py-2.5 px-4 rounded-xl bg-[#F7F5EE] border border-slate-200 text-xs"
                  >
                    <span className="text-slate-700 font-medium">{label}</span>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">{val}</span>
                  </div>
                ))}

                <div className="flex items-center justify-between py-3.5 px-4 rounded-xl hila-blue-flow text-white text-sm shadow-sm">
                  <span className="font-bold">VALOR FINAL DE VENTA PROYECTO ($)</span>
                  <span className="font-mono font-bold text-base tabular-nums">
                    {formatCOP(activeTotalFinal)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
