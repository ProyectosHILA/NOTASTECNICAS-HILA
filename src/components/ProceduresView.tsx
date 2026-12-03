import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Baby,
  Bone,
  Ear,
  FileSpreadsheet,
  HeartPulse,
  Microscope,
  Search,
  ShieldCheck,
  Stethoscope,
  Wind,
} from 'lucide-react';
import { ProcedureNotaTecnica, UserSession } from '../types/hila';
import { formatCOP, formatCOPCompact } from '../utils/calculations';
import { exportConsolidatedExcel, exportProcedureAnexo2Excel } from '../utils/exportExcel';
import { exportProcedureSecurePDF, exportSpecialtyReportPDF } from '../utils/exportPdf';

interface ProceduresViewProps {
  procedures: ProcedureNotaTecnica[];
  user: UserSession;
  initialMode: 'procedures' | 'specialties';
  onSelectProcedure: (proc: ProcedureNotaTecnica) => void;
}

function getSpecialtyIcon(key: string) {
  const k = key.toUpperCase();
  if (k.includes('04') || k.includes('AUDITIVO')) return Ear;
  if (k.includes('06') || k.includes('RESPIRATORIO') || k.includes('CARDIO')) return Wind;
  if (k.includes('13') || k.includes('OSTEOMUSCULAR') || k.includes('ORTOP')) return Bone;
  if (k.includes('12') || k.includes('REPRODUCTOR') || k.includes('GINECOL')) return Baby;
  if (k.includes('HEPATOBILIAR')) return Microscope;
  if (k.includes('09') || k.includes('DIGESTIVO') || k.includes('GASTRO')) return Activity;
  return Stethoscope;
}

export const ProceduresView: React.FC<ProceduresViewProps> = ({
  procedures,
  user,
  initialMode,
  onSelectProcedure,
}) => {
  const [groupBy, setGroupBy] = useState<'capitulo' | 'categoria'>(
    initialMode === 'specialties' ? 'categoria' : 'capitulo'
  );
  const [selectedGroup, setSelectedGroup] = useState<string>('TODOS');
  const [search, setSearch] = useState('');
  const [onlyAlerts, setOnlyAlerts] = useState(false);

  const groups = useMemo(() => {
    const map = new Map<
      string,
      { name: string; count: number; totalValue: number; alerts: number; avgTime: number }
    >();
    procedures.forEach((p) => {
      const key = groupBy === 'capitulo' ? p.capituloCorto : p.categoria;
      const cur = map.get(key) || { name: key, count: 0, totalValue: 0, alerts: 0, avgTime: 0 };
      cur.count += 1;
      cur.totalValue += p.valorFinalVentaProyecto;
      cur.alerts += p.alertCount + p.warningCount;
      cur.avgTime += p.tiempoCirujano;
      map.set(key, cur);
    });
    return Array.from(map.values()).map((g) => ({
      ...g,
      avgTime: g.count > 0 ? Math.round(g.avgTime / g.count) : 0,
    }));
  }, [procedures, groupBy]);

  const filteredProcedures = useMemo(() => {
    const q = search.trim().toLowerCase();
    return procedures.filter((p) => {
      if (selectedGroup !== 'TODOS') {
        const key = groupBy === 'capitulo' ? p.capituloCorto : p.categoria;
        if (key !== selectedGroup) return false;
      }
      if (onlyAlerts && p.alertCount === 0 && p.warningCount === 0) return false;
      if (!q) return true;
      return (
        p.cup.toLowerCase().includes(q) ||
        p.nombre.toLowerCase().includes(q) ||
        p.categoria.toLowerCase().includes(q) ||
        p.capituloCorto.toLowerCase().includes(q)
      );
    });
  }, [procedures, selectedGroup, groupBy, search, onlyAlerts]);

  return (
    <div className="max-w-[1440px] mx-auto px-6 py-8 space-y-8">
      {/* Futuristic Animated Blue Page Header */}
      <div className="hila-blue-flow rounded-3xl p-7 text-white shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <span className="inline-block px-3 py-1 rounded-lg bg-white/15 border border-white/20 text-xs font-semibold text-sky-50 mb-2">
            Hospital Infantil Los Ángeles · Catálogo Quirúrgico CUP
          </span>
          <h1 className="text-2xl lg:text-3xl font-display font-bold text-white tracking-tight">
            {initialMode === 'specialties'
              ? 'Especialidades Médicas y Capítulos CUP'
              : 'Notas Técnicas y Costos por Procedimiento'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => exportConsolidatedExcel(filteredProcedures, selectedGroup)}
            className="px-4 py-2.5 rounded-xl bg-white text-slate-900 hover:bg-sky-50 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shadow-xs"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Exportar Lista Excel</span>
          </button>
          <button
            type="button"
            onClick={() => exportSpecialtyReportPDF(filteredProcedures, selectedGroup, user)}
            className="px-4 py-2.5 rounded-xl bg-slate-900/85 hover:bg-slate-900 border border-white/20 text-xs font-semibold text-white flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shadow-xs"
          >
            <ShieldCheck className="w-4 h-4 text-sky-300" />
            <span>Exportar PDF Seguro</span>
          </button>
        </div>
      </div>

      {/* Grouping Mode Switch */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1.5 bg-white/95 border border-slate-200 rounded-xl w-fit shadow-xs">
          <button
            type="button"
            onClick={() => {
              setGroupBy('capitulo');
              setSelectedGroup('TODOS');
            }}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              groupBy === 'capitulo'
                ? 'hila-blue-flow text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Por Capítulo CUP
          </button>
          <button
            type="button"
            onClick={() => {
              setGroupBy('categoria');
              setSelectedGroup('TODOS');
            }}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              groupBy === 'categoria'
                ? 'hila-blue-flow text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Por Especialidad / Categoría
          </button>
        </div>

        {selectedGroup !== 'TODOS' && (
          <button
            type="button"
            onClick={() => setSelectedGroup('TODOS')}
            className="text-xs font-semibold text-sky-700 hover:text-sky-900 cursor-pointer"
          >
            Mostrar todos los grupos ({procedures.length})
          </button>
        )}
      </div>

      {/* Large Interactive Icon Specialty / Chapter Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {groups.map((grp) => {
          const Icon = getSpecialtyIcon(grp.name);
          const isSelected = selectedGroup === grp.name;
          return (
            <button
              key={grp.name}
              type="button"
              onClick={() => setSelectedGroup(isSelected ? 'TODOS' : grp.name)}
              className={`text-left p-6 rounded-2xl border transition-all duration-150 cursor-pointer flex items-start gap-5 shadow-xs hover:shadow-md ${
                isSelected
                  ? 'bg-sky-50/90 border-sky-500 ring-2 ring-sky-500/20'
                  : 'bg-white/95 backdrop-blur-xs border-slate-200 hover:border-sky-300'
              }`}
            >
              <div
                className={`w-16 h-16 rounded-2xl flex items-center justify-center shrink-0 transition-all shadow-sm ${
                  isSelected
                    ? 'hila-blue-flow text-white scale-105'
                    : 'hila-blue-flow text-white opacity-90'
                }`}
              >
                <Icon className="w-9 h-9" strokeWidth={1.6} />
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-display font-bold text-slate-900 leading-snug">
                  {grp.name}
                </h3>
                <div className="flex items-center gap-2 text-xs text-slate-600 mt-1.5">
                  <span>{grp.count} procedimientos</span>
                  <span aria-hidden="true">·</span>
                  <span>{grp.avgTime} min prom.</span>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-sm font-mono font-bold hila-blue-text tabular-nums">
                    {formatCOPCompact(grp.totalValue)}
                  </span>
                  {grp.alerts > 0 && (
                    <span className="text-[11px] font-semibold text-amber-800 bg-amber-100 border border-amber-300 px-2 py-0.5 rounded flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                      {grp.alerts} alertas
                    </span>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Search & Alert Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-white/95 backdrop-blur-xs border border-slate-200 rounded-2xl p-4 shadow-xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por código CUP, nombre del procedimiento o especialidad..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F7F5EE] border border-slate-300 text-sm text-slate-900 placeholder-slate-500 focus:outline-none focus:border-sky-600"
          />
        </div>

        <button
          type="button"
          onClick={() => setOnlyAlerts(!onlyAlerts)}
          className={`px-4 py-2.5 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
            onlyAlerts
              ? 'bg-amber-100 border-amber-400 text-amber-900'
              : 'bg-white border-slate-300 text-slate-700 hover:border-amber-400'
          }`}
        >
          <AlertTriangle className="w-4 h-4 text-amber-600" />
          <span>Solo con Alertas de Código</span>
        </button>
      </div>

      {/* Procedures Table */}
      <div className="bg-white/95 backdrop-blur-xs border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="hila-blue-flow text-white">
              <tr>
                <th className="py-3.5 px-4 text-left font-semibold">No.</th>
                <th className="py-3.5 px-4 text-left font-semibold">CUP</th>
                <th className="py-3.5 px-4 text-left font-semibold">Procedimiento Quirúrgico</th>
                <th className="py-3.5 px-4 text-left font-semibold">Capítulo / Especialidad</th>
                <th className="py-3.5 px-4 text-right font-semibold">T. Qx / Anest</th>
                <th className="py-3.5 px-4 text-right font-semibold">Talento Humano</th>
                <th className="py-3.5 px-4 text-right font-semibold">Valor Final (Con Mat.)</th>
                <th className="py-3.5 px-4 text-right font-semibold">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredProcedures.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    No se encontraron procedimientos con los criterios actuales.
                  </td>
                </tr>
              ) : (
                filteredProcedures.map((proc) => (
                  <tr
                    key={proc.id}
                    className="hover:bg-sky-50/60 transition-colors group"
                  >
                    <td className="py-3.5 px-4 font-mono text-slate-500 tabular-nums">
                      {proc.numero}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-sky-700 tabular-nums whitespace-nowrap">
                      {proc.cup}
                    </td>
                    <td className="py-3.5 px-4 max-w-md">
                      <button
                        type="button"
                        onClick={() => onSelectProcedure(proc)}
                        className="text-left font-semibold text-slate-900 group-hover:text-sky-700 transition-colors cursor-pointer"
                      >
                        {proc.nombre}
                      </button>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 mt-1">
                        {proc.esNuevo && (
                          <span className="hila-blue-flow text-white px-2 py-0.5 rounded font-semibold text-[10px]">
                            Nuevo
                          </span>
                        )}
                        {proc.variant && (
                          <span className="bg-sky-50 border border-sky-200 text-sky-800 px-2 py-0.5 rounded text-[10px] font-medium">
                            Variante Trocar Reutilizable
                          </span>
                        )}
                        {(proc.alertCount > 0 || proc.warningCount > 0) && (
                          <span className="text-amber-800 bg-amber-50 border border-amber-300 px-2 py-0.5 rounded inline-flex items-center gap-1 text-[10px] font-semibold">
                            <AlertTriangle className="w-3 h-3 text-amber-600" />
                            {proc.alertCount + proc.warningCount} ítems por revisar
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-slate-800 font-medium">{proc.categoria}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{proc.capituloCorto}</div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-slate-700 tabular-nums whitespace-nowrap">
                      {proc.tiempoCirujano}m / {proc.tiempoAnestesiologo}m
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-slate-800 tabular-nums whitespace-nowrap">
                      {formatCOP(proc.totalTalentoHumano)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatCOP(proc.valorFinalVentaProyecto)}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          title="Exportar Anexo 2 en Excel"
                          onClick={() => exportProcedureAnexo2Excel(proc)}
                          className="p-2 rounded-lg bg-white border border-slate-300 hover:border-emerald-500 text-emerald-700 transition-colors cursor-pointer"
                        >
                          <FileSpreadsheet className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          title="Exportar PDF Seguro"
                          onClick={() => exportProcedureSecurePDF(proc, user)}
                          className="p-2 rounded-lg bg-white border border-slate-300 hover:border-sky-500 text-sky-700 transition-colors cursor-pointer"
                        >
                          <HeartPulse className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectProcedure(proc)}
                          className="px-3 py-2 rounded-lg hila-blue-flow hover:brightness-105 text-white font-semibold text-xs inline-flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
                        >
                          <span>Abrir</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
