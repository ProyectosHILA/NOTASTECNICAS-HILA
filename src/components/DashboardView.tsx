import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Funnel,
  FunnelChart,
  LabelList,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  Treemap,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import {
  Activity,
  BarChart3,
  Clock,
  Cpu,
  DollarSign,
  FileSpreadsheet,
  Layers,
  PieChart as PieIcon,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import { ProcedureNotaTecnica, UserSession } from '../types/hila';
import { formatCOP, formatCOPCompact } from '../utils/calculations';
import { exportConsolidatedExcel } from '../utils/exportExcel';
import { exportSpecialtyReportPDF } from '../utils/exportPdf';

interface DashboardViewProps {
  procedures: ProcedureNotaTecnica[];
  user: UserSession;
  onSelectProcedure: (proc: ProcedureNotaTecnica) => void;
}

const CHART_COLORS = ['#0284C7', '#059669', '#2563EB', '#D97706', '#E11D48', '#0D9488'];

function ChartCard({
  index,
  title,
  subtitle,
  children,
  span = '',
}: {
  index: number;
  title: string;
  subtitle: string;
  children: React.ReactNode;
  span?: string;
}) {
  return (
    <section
      className={`bg-white/95 backdrop-blur-xs border border-slate-200/90 rounded-2xl overflow-hidden flex flex-col justify-between shadow-xs hover:shadow-md transition-shadow ${span}`}
    >
      <div className="hila-blue-flow px-5 py-3.5 text-white">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-sm font-display font-bold tracking-tight text-white">
            {String(index).padStart(2, '0')}. {title}
          </h3>
        </div>
        <p className="text-[11px] text-sky-100 mt-0.5">{subtitle}</p>
      </div>
      <div className="p-5 w-full h-64">{children}</div>
    </section>
  );
}

const CustomTooltipCOP = ({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ name: string; value: number; color?: string }>;
  label?: string;
}) => {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs shadow-lg">
      {label && <p className="font-semibold text-slate-900 mb-1.5 max-w-[240px] truncate">{label}</p>}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="text-slate-600">{entry.name}</span>
            <span className="font-mono font-semibold text-sky-700 tabular-nums">
              {typeof entry.value === 'number' && entry.value > 500
                ? formatCOP(entry.value)
                : entry.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  procedures,
  user,
  onSelectProcedure,
}) => {
  const [selectedChapter, setSelectedChapter] = useState<string>('TODOS');

  const chapters = useMemo(() => {
    const set = new Set<string>();
    procedures.forEach((p) => set.add(p.capituloCorto));
    return ['TODOS', ...Array.from(set)];
  }, [procedures]);

  const filtered = useMemo(() => {
    if (selectedChapter === 'TODOS') return procedures;
    return procedures.filter((p) => p.capituloCorto === selectedChapter);
  }, [procedures, selectedChapter]);

  const valuedProcs = useMemo(
    () => filtered.filter((p) => p.valorFinalVentaProyecto > 0),
    [filtered]
  );

  // KPI Aggregates
  const kpis = useMemo(() => {
    const totalPortfolio = valuedProcs.reduce((a, b) => a + b.valorFinalVentaProyecto, 0);
    const avgTicket = valuedProcs.length > 0 ? totalPortfolio / valuedProcs.length : 0;
    const avgSurgeonTime =
      valuedProcs.length > 0
        ? valuedProcs.reduce((a, b) => a + b.tiempoCirujano, 0) / valuedProcs.length
        : 0;
    const totalAlerts = filtered.reduce((a, b) => a + b.alertCount + b.warningCount, 0);
    return { totalPortfolio, avgTicket, avgSurgeonTime, totalAlerts };
  }, [filtered, valuedProcs]);

  // 1. AreaChart: Cost breakdown across top 15 valued procedures
  const areaData = useMemo(
    () =>
      valuedProcs.slice(0, 15).map((p) => ({
        name: `CUP ${p.cup}`,
        TalentoHumano: Math.round(p.totalTalentoHumano),
        Farmacia: Math.round(p.totalTransoperatorio),
        Tecnologia: Math.round(p.totalDispositivosTecnologicos),
      })),
    [valuedProcs]
  );

  // 2. Horizontal BarChart: Top 10 procedures by final sale value
  const top10Data = useMemo(
    () =>
      [...valuedProcs]
        .sort((a, b) => b.valorFinalVentaProyecto - a.valorFinalVentaProyecto)
        .slice(0, 10)
        .map((p) => ({
          name: `${p.cup} · ${p.nombre.slice(0, 22)}...`,
          valor: Math.round(p.valorFinalVentaProyecto),
          proc: p,
        })),
    [valuedProcs]
  );

  // 3. Donut PieChart: Share by Capítulo CUP
  const chapterPieData = useMemo(() => {
    const map = new Map<string, number>();
    valuedProcs.forEach((p) => {
      map.set(p.capituloCorto, (map.get(p.capituloCorto) || 0) + p.valorFinalVentaProyecto);
    });
    return Array.from(map.entries()).map(([name, value]) => ({
      name,
      value: Math.round(value),
    }));
  }, [valuedProcs]);

  // 4. RadarChart: Multidimensional profile by Category
  const radarData = useMemo(() => {
    const catMap = new Map<
      string,
      { th: number; farm: number; tech: number; admin: number; util: number; count: number }
    >();
    valuedProcs.forEach((p) => {
      const cur = catMap.get(p.categoria) || {
        th: 0,
        farm: 0,
        tech: 0,
        admin: 0,
        util: 0,
        count: 0,
      };
      cur.th += p.totalTalentoHumano;
      cur.farm += p.totalTransoperatorio;
      cur.tech += p.totalDispositivosTecnologicos;
      cur.admin += p.valorCostoAdmInterno;
      cur.util += p.valorUtilidad;
      cur.count += 1;
      catMap.set(p.categoria, cur);
    });
    const metrics = ['Talento H.', 'Farmacia', 'Tecnología', 'Adm. Interno', 'Utilidad'];
    const categories = Array.from(catMap.keys()).slice(0, 3);
    return {
      categories,
      data: metrics.map((m, idx) => {
        const row: Record<string, string | number> = { metric: m };
        categories.forEach((cat) => {
          const v = catMap.get(cat)!;
          const avgArr = [
            v.th / v.count / 1_000_000,
            v.farm / v.count / 1_000_000,
            v.tech / v.count / 1_000_000,
            v.admin / v.count / 1_000_000,
            v.util / v.count / 1_000_000,
          ];
          row[cat] = Number(avgArr[idx].toFixed(2));
        });
        return row;
      }),
    };
  }, [valuedProcs]);

  // 5. ScatterChart: Tiempo Cirujano vs Valor Total
  const scatterData = useMemo(
    () =>
      valuedProcs.map((p) => ({
        x: p.tiempoCirujano,
        y: Math.round(p.valorFinalVentaProyecto),
        z: p.tiempoAnestesiologo || 60,
        name: `${p.cup} · ${p.nombre.slice(0, 26)}`,
      })),
    [valuedProcs]
  );

  // 6. ComposedChart: Direct Costs vs Admin & Utility
  const composedData = useMemo(
    () =>
      valuedProcs.slice(0, 12).map((p) => ({
        name: p.cup,
        CostosDirectos: Math.round(p.totalCostosDirectos),
        AdmInterno: Math.round(p.valorCostoAdmInterno),
        Utilidad: Math.round(p.valorUtilidad),
      })),
    [valuedProcs]
  );

  // 7. Treemap: Relative weight by category
  const treemapData = useMemo(() => {
    const catMap = new Map<string, number>();
    valuedProcs.forEach((p) => {
      catMap.set(p.categoria, (catMap.get(p.categoria) || 0) + p.valorFinalVentaProyecto);
    });
    return Array.from(catMap.entries()).map(([name, size], idx) => ({
      name,
      size: Math.round(size),
      fill: CHART_COLORS[idx % CHART_COLORS.length],
    }));
  }, [valuedProcs]);

  // 8. FunnelChart: Average tariff formation funnel
  const funnelData = useMemo(() => {
    const count = valuedProcs.length || 1;
    const avgCD = valuedProcs.reduce((a, b) => a + b.totalCostosDirectos, 0) / count;
    const avgAdm = valuedProcs.reduce((a, b) => a + b.valorCostoAdmInterno, 0) / count;
    const avgTech =
      valuedProcs.reduce((a, b) => a + b.costoTotalDispositivosTecnologicos, 0) / count;
    const avgUtil = valuedProcs.reduce((a, b) => a + b.valorUtilidad, 0) / count;
    const avgFinal = valuedProcs.reduce((a, b) => a + b.valorFinalVentaProyecto, 0) / count;
    return [
      { value: Math.round(avgFinal), name: 'Tarifa Final Venta', fill: '#0284C7' },
      { value: Math.round(avgCD + avgAdm + avgTech), name: 'Costo Total Proyecto', fill: '#2563EB' },
      { value: Math.round(avgCD + avgAdm), name: 'Costo Interno HILA', fill: '#059669' },
      { value: Math.round(avgCD), name: 'Costos Directos', fill: '#D97706' },
      { value: Math.round(avgUtil), name: 'Utilidad Esperada', fill: '#0D9488' },
    ];
  }, [valuedProcs]);

  // 9. Grouped BarChart: Con Materiales vs Sin Materiales
  const groupedData = useMemo(
    () =>
      valuedProcs
        .filter((p) => p.totalDispositivosTecnologicos > 0)
        .slice(0, 8)
        .map((p) => ({
          name: p.cup,
          ConMateriales: Math.round(p.valorFinalVentaProyecto),
          SinMateriales: Math.round(p.valorTotalSinMateriales),
        })),
    [valuedProcs]
  );

  // 10. LineChart: Costo por minuto quirúrgico por procedimiento
  const lineData = useMemo(
    () =>
      valuedProcs
        .filter((p) => p.tiempoCirujano > 0)
        .slice(0, 14)
        .map((p) => ({
          name: p.cup,
          CostoMinutoQx: Math.round(p.valorFinalVentaProyecto / p.tiempoCirujano),
          CostoMinutoTH: Math.round(p.totalTalentoHumano / p.tiempoCirujano),
        })),
    [valuedProcs]
  );

  // 11. 100% Stacked BarChart: Internal ratio per category
  const stacked100Data = useMemo(() => {
    const map = new Map<string, { th: number; farm: number; tech: number; other: number }>();
    valuedProcs.forEach((p) => {
      const cur = map.get(p.categoria) || { th: 0, farm: 0, tech: 0, other: 0 };
      cur.th += p.totalTalentoHumano;
      cur.farm += p.totalTransoperatorio;
      cur.tech += p.totalDispositivosTecnologicos;
      cur.other += p.totalEstancias + p.totalPrequirurgicoLabs + p.totalPostquirurgicoLabs + p.totalOtros;
      map.set(p.categoria, cur);
    });
    return Array.from(map.entries()).map(([cat, v]) => ({
      name: cat.replace('Cirugía ', '').slice(0, 20),
      TalentoHumano: Math.round(v.th),
      Farmacia: Math.round(v.farm),
      Tecnologia: Math.round(v.tech),
      EstanciasOtros: Math.round(v.other),
    }));
  }, [valuedProcs]);

  // 12. RadialBarChart: Tech intensity index by category
  const radialData = useMemo(() => {
    const map = new Map<string, { tech: number; total: number }>();
    valuedProcs.forEach((p) => {
      const cur = map.get(p.categoria) || { tech: 0, total: 0 };
      cur.tech += p.totalDispositivosTecnologicos;
      cur.total += p.valorFinalVentaProyecto;
      map.set(p.categoria, cur);
    });
    return Array.from(map.entries()).map(([name, v], idx) => ({
      name: name.replace('Cirugía ', ''),
      pct: v.total > 0 ? Number(((v.tech / v.total) * 100).toFixed(1)) : 0,
      fill: CHART_COLORS[idx % CHART_COLORS.length],
    }));
  }, [valuedProcs]);

  // 13. Waterfall Chart: Step-by-step average decomposition
  const waterfallData = useMemo(() => {
    const count = valuedProcs.length || 1;
    const th = valuedProcs.reduce((a, b) => a + b.totalTalentoHumano, 0) / count;
    const farm = valuedProcs.reduce((a, b) => a + b.totalTransoperatorio, 0) / count;
    const est =
      valuedProcs.reduce(
        (a, b) => a + b.totalEstancias + b.totalPrequirurgicoLabs + b.totalPostquirurgicoLabs,
        0
      ) / count;
    const adm = valuedProcs.reduce((a, b) => a + b.valorCostoAdmInterno, 0) / count;
    const tech =
      valuedProcs.reduce((a, b) => a + b.costoTotalDispositivosTecnologicos, 0) / count;
    const util = valuedProcs.reduce((a, b) => a + b.valorUtilidad, 0) / count;

    let acc = 0;
    const steps = [
      { name: 'Talento H.', val: th },
      { name: 'Farmacia', val: farm },
      { name: 'Est/Labs', val: est },
      { name: 'Adm. Int.', val: adm },
      { name: 'Disp. Tec.', val: tech },
      { name: 'Utilidad', val: util },
    ];
    return steps.map((s) => {
      const base = acc;
      acc += s.val;
      return {
        name: s.name,
        base: Math.round(base),
        increment: Math.round(s.val),
      };
    });
  }, [valuedProcs]);

  // 14. Heatmap Matrix: Capítulo vs Cost Rubro
  const heatmapMatrix = useMemo(() => {
    const caps = Array.from(new Set(valuedProcs.map((p) => p.capituloCorto)));
    const rubros = ['Talento H.', 'Farmacia', 'Estancias', 'Disp. Tec.', 'Utilidad'] as const;
    const rows = caps.map((cap) => {
      const subset = valuedProcs.filter((p) => p.capituloCorto === cap);
      const avg = (fn: (p: ProcedureNotaTecnica) => number) =>
        subset.reduce((a, b) => a + fn(b), 0) / (subset.length || 1);
      return {
        cap,
        values: [
          avg((p) => p.totalTalentoHumano),
          avg((p) => p.totalTransoperatorio),
          avg((p) => p.totalEstancias),
          avg((p) => p.totalDispositivosTecnologicos),
          avg((p) => p.valorUtilidad),
        ],
      };
    });
    const maxVal = Math.max(1, ...rows.flatMap((r) => r.values));
    return { rubros, rows, maxVal };
  }, [valuedProcs]);

  // 15. Semi-circular Gauge + Operating Margin Mix
  const gaugeData = useMemo(() => {
    const totalSale = valuedProcs.reduce((a, b) => a + b.valorFinalVentaProyecto, 0) || 1;
    const totalCD = valuedProcs.reduce((a, b) => a + b.totalCostosDirectos, 0);
    const totalTech = valuedProcs.reduce((a, b) => a + b.costoTotalDispositivosTecnologicos, 0);
    const totalAdm = valuedProcs.reduce((a, b) => a + b.valorCostoAdmInterno, 0);
    const totalUtil = valuedProcs.reduce((a, b) => a + b.valorUtilidad, 0);
    return [
      { name: 'Costos Directos', value: Math.round((totalCD / totalSale) * 100), fill: '#0284C7' },
      { name: 'Disp. Tecnológicos', value: Math.round((totalTech / totalSale) * 100), fill: '#2563EB' },
      { name: 'Adm. Interno', value: Math.round((totalAdm / totalSale) * 100), fill: '#D97706' },
      { name: 'Utilidad Neta', value: Math.round((totalUtil / totalSale) * 100), fill: '#059669' },
    ];
  }, [valuedProcs]);

  return (
    <div className="max-w-[1440px] mx-auto px-6 py-8 space-y-8">
      {/* Futuristic Animated Blue Header Banner */}
      <div className="hila-blue-flow rounded-3xl p-7 text-white shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <span className="inline-block px-3 py-1 rounded-lg bg-white/15 border border-white/20 text-xs font-semibold text-sky-50 mb-2">
            Analítica Financiera Quirúrgica · Hospital Infantil Los Ángeles
          </span>
          <h1 className="text-2xl lg:text-3xl font-display font-bold text-white tracking-tight">
            Tablero Ejecutivo de Costos y Notas Técnicas (15 Gráficos)
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => exportConsolidatedExcel(filtered, selectedChapter)}
            className="px-4 py-2.5 rounded-xl bg-white text-slate-900 hover:bg-sky-50 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shadow-xs"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Exportar Consolidado Excel</span>
          </button>
          <button
            type="button"
            onClick={() => exportSpecialtyReportPDF(filtered, selectedChapter, user)}
            className="px-4 py-2.5 rounded-xl bg-slate-900/85 hover:bg-slate-900 border border-white/20 text-xs font-semibold text-white flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shadow-xs"
          >
            <PieIcon className="w-4 h-4 text-sky-300" />
            <span>Informe PDF Seguro</span>
          </button>
        </div>
      </div>

      {/* Chapter Filter Strip */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 bg-white/95 border border-slate-200 rounded-xl w-fit shadow-xs">
        {chapters.map((cap) => (
          <button
            key={cap}
            type="button"
            onClick={() => setSelectedChapter(cap)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
              selectedChapter === cap
                ? 'hila-blue-flow text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            {cap}
          </button>
        ))}
      </div>

      {/* Large Dynamic Icon KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white/95 backdrop-blur-xs border border-slate-200 rounded-2xl p-6 flex items-center gap-5 shadow-xs">
          <div className="w-14 h-14 rounded-2xl hila-blue-flow flex items-center justify-center text-white shrink-0 shadow-sm">
            <DollarSign className="w-8 h-8" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">Portafolio Valorado</p>
            <p className="text-2xl font-mono font-bold hila-blue-text tabular-nums truncate">
              {formatCOPCompact(kpis.totalPortfolio)}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">{valuedProcs.length} procedimientos activos</p>
          </div>
        </div>

        <div className="bg-white/95 backdrop-blur-xs border border-slate-200 rounded-2xl p-6 flex items-center gap-5 shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-emerald-600 flex items-center justify-center text-white shrink-0 shadow-sm">
            <TrendingUp className="w-8 h-8" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">Tarifa Promedio Venta</p>
            <p className="text-2xl font-mono font-bold text-slate-900 tabular-nums truncate">
              {formatCOPCompact(kpis.avgTicket)}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">Incluye adm. y utilidad 20,12%</p>
          </div>
        </div>

        <div className="bg-white/95 backdrop-blur-xs border border-slate-200 rounded-2xl p-6 flex items-center gap-5 shadow-xs">
          <div className="w-14 h-14 rounded-2xl hila-blue-flow flex items-center justify-center text-white shrink-0 shadow-sm">
            <Clock className="w-8 h-8" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">Tiempo Quirúrgico Medio</p>
            <p className="text-2xl font-mono font-bold text-slate-900 tabular-nums">
              {kpis.avgSurgeonTime.toFixed(0)} min
            </p>
            <p className="text-xs text-slate-500 mt-0.5">Cirujano especialista</p>
          </div>
        </div>

        <div className="bg-white/95 backdrop-blur-xs border border-slate-200 rounded-2xl p-6 flex items-center gap-5 shadow-xs">
          <div
            className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${
              kpis.totalAlerts > 0
                ? 'bg-amber-500 text-white'
                : 'bg-emerald-600 text-white'
            }`}
          >
            <ShieldAlert className="w-8 h-8" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">Observaciones de Cruce</p>
            <p className="text-2xl font-mono font-bold text-slate-900 tabular-nums">
              {kpis.totalAlerts}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">Ítems sin código o por validar</p>
          </div>
        </div>
      </div>

      {/* 15 Distinct Chart Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {/* 1. Stacked Area Chart */}
        <ChartCard
          index={1}
          title="Composición Acumulada por Procedimiento"
          subtitle="Área apilada de Talento Humano, Farmacia y Tecnología"
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={areaData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="name" tick={{ fill: '#475569', fontSize: 10 }} />
              <YAxis tickFormatter={(v) => `${(v / 1e6).toFixed(1)}M`} tick={{ fill: '#475569', fontSize: 10 }} />
              <Tooltip content={<CustomTooltipCOP />} />
              <Area type="monotone" dataKey="TalentoHumano" stackId="1" stroke="#0284C7" fill="#0284C7" fillOpacity={0.3} name="Talento Humano" />
              <Area type="monotone" dataKey="Farmacia" stackId="1" stroke="#059669" fill="#059669" fillOpacity={0.3} name="Farmacia e Insumos" />
              <Area type="monotone" dataKey="Tecnologia" stackId="1" stroke="#2563EB" fill="#2563EB" fillOpacity={0.3} name="Disp. Tecnológicos" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* 2. Horizontal Bar Chart */}
        <ChartCard
          index={2}
          title="Top 10 Procedimientos Mayor Valor"
          subtitle="Clic en una barra para abrir su Hoja Resumen y Anexo 2"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={top10Data} layout="vertical" margin={{ left: 10, right: 16 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis type="number" tickFormatter={(v) => `${(v / 1e6).toFixed(0)}M`} tick={{ fill: '#475569', fontSize: 10 }} />
              <YAxis dataKey="name" type="category" width={120} tick={{ fill: '#334155', fontSize: 9.5 }} />
              <Tooltip content={<CustomTooltipCOP />} />
              <Bar
                dataKey="valor"
                name="Valor Final Venta"
                fill="#0284C7"
                radius={[0, 4, 4, 0]}
                className="cursor-pointer"
                onClick={(d) => {
                  const payload = (d as unknown as { proc?: ProcedureNotaTecnica })?.proc;
                  if (payload) onSelectProcedure(payload);
                }}
              />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* 3. Donut Chart */}
        <ChartCard
          index={3}
          title="Participación por Capítulo CUP"
          subtitle="Distribución del valor total del portafolio"
        >
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chapterPieData}
                dataKey="value"
                nameKey="name"
                innerRadius={52}
                outerRadius={84}
                paddingAngle={3}
              >
                {chapterPieData.map((_, i) => (
                  <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltipCOP />} />
              <Legend wrapperStyle={{ fontSize: '10px', color: '#334155' }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* 4. Radar Chart */}
        <ChartCard
          index={4}
          title="Perfil Multidimensional por Categoría"
          subtitle="Promedio por componente en millones COP"
        >
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={radarData.data}>
              <PolarGrid stroke="#CBD5E1" />
              <PolarAngleAxis dataKey="metric" tick={{ fill: '#334155', fontSize: 10 }} />
              <PolarRadiusAxis tick={{ fill: '#64748B', fontSize: 9 }} />
              {radarData.categories.map((cat, idx) => (
                <Radar
                  key={cat}
                  name={cat.slice(0, 22)}
                  dataKey={cat}
                  stroke={CHART_COLORS[idx % CHART_COLORS.length]}
                  fill={CHART_COLORS[idx % CHART_COLORS.length]}
                  fillOpacity={0.22}
                />
              ))}
              <Legend wrapperStyle={{ fontSize: '10px' }} />
              <Tooltip />
            </RadarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* 5. Scatter / Bubble Chart */}
        <ChartCard
          index={5}
          title="Duración Cirujano vs. Tarifa Final"
          subtitle="Tamaño de burbuja según tiempo de anestesiología"
        >
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis type="number" dataKey="x" name="Minutos Cirujano" unit="m" tick={{ fill: '#475569', fontSize: 10 }} />
              <YAxis type="number" dataKey="y" name="Tarifa Final" tickFormatter={(v) => `${(v / 1e6).toFixed(0)}M`} tick={{ fill: '#475569', fontSize: 10 }} />
              <ZAxis type="number" dataKey="z" range={[40, 320]} name="Minutos Anestesia" />
              <Tooltip content={<CustomTooltipCOP />} cursor={{ strokeDasharray: '3 3' }} />
              <Scatter name="Procedimientos" data={scatterData} fill="#059669" fillOpacity={0.75} />
            </ScatterChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* 6. Composed Chart (Bars + Line) */}
        <ChartCard
          index={6}
          title="Directos, Adm. Interno y Utilidad"
          subtitle="Relación entre base directa y márgenes de cierre"
        >
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={composedData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="name" tick={{ fill: '#475569', fontSize: 10 }} />
              <YAxis tickFormatter={(v) => `${(v / 1e6).toFixed(1)}M`} tick={{ fill: '#475569', fontSize: 10 }} />
              <Tooltip content={<CustomTooltipCOP />} />
              <Bar dataKey="CostosDirectos" name="Costos Directos" fill="#0284C7" radius={[4, 4, 0, 0]} />
              <Bar dataKey="AdmInterno" name="Adm. Interno" fill="#2563EB" radius={[4, 4, 0, 0]} />
              <Line type="monotone" dataKey="Utilidad" name="Utilidad (20,12%)" stroke="#059669" strokeWidth={2.5} dot={{ r: 3 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* 7. Treemap */}
        <ChartCard
          index={7}
          title="Mapa de Peso por Especialidad"
          subtitle="Proporción acumulada según categoría médica"
        >
          <ResponsiveContainer width="100%" height="100%">
            <Treemap
              data={treemapData}
              dataKey="size"
              nameKey="name"
              stroke="#FFFFFF"
              fill="#0284C7"
            >
              <Tooltip content={<CustomTooltipCOP />} />
            </Treemap>
          </ResponsiveContainer>
        </ChartCard>

        {/* 8. Funnel Chart */}
        <ChartCard
          index={8}
          title="Embudo de Formación Tarifaria"
          subtitle="Escalamiento promedio desde Costo Directo a Venta"
        >
          <ResponsiveContainer width="100%" height="100%">
            <FunnelChart>
              <Tooltip content={<CustomTooltipCOP />} />
              <Funnel dataKey="value" data={funnelData} isAnimationActive={false}>
                <LabelList position="right" fill="#0F172A" stroke="none" dataKey="name" fontSize={10} />
              </Funnel>
            </FunnelChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* 9. Grouped Bar Chart */}
        <ChartCard
          index={9}
          title="Comparativa Con vs. Sin Materiales"
          subtitle="Impacto de dispositivos tecnológicos en tarifa"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={groupedData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="name" tick={{ fill: '#475569', fontSize: 10 }} />
              <YAxis tickFormatter={(v) => `${(v / 1e6).toFixed(0)}M`} tick={{ fill: '#475569', fontSize: 10 }} />
              <Tooltip content={<CustomTooltipCOP />} />
              <Legend wrapperStyle={{ fontSize: '10px' }} />
              <Bar dataKey="ConMateriales" name="Con Materiales" fill="#0284C7" radius={[3, 3, 0, 0]} />
              <Bar dataKey="SinMateriales" name="Sin Materiales" fill="#D97706" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* 10. Multi-series Line Chart */}
        <ChartCard
          index={10}
          title="Costo por Minuto Quirúrgico"
          subtitle="Tarifa total/min vs. Talento Humano/min"
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={lineData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="name" tick={{ fill: '#475569', fontSize: 10 }} />
              <YAxis tickFormatter={(v) => `${(v / 1e3).toFixed(0)}K`} tick={{ fill: '#475569', fontSize: 10 }} />
              <Tooltip content={<CustomTooltipCOP />} />
              <Legend wrapperStyle={{ fontSize: '10px' }} />
              <Line type="monotone" dataKey="CostoMinutoQx" name="Total / Minuto" stroke="#0284C7" strokeWidth={2.5} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="CostoMinutoTH" name="Talento H. / Minuto" stroke="#0D9488" strokeWidth={2} dot={{ r: 2.5 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* 11. 100% Stacked Bar Chart */}
        <ChartCard
          index={11}
          title="Mezcla Porcentual por Especialidad"
          subtitle="Participación relativa de rubros al 100%"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stacked100Data} stackOffset="expand">
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="name" tick={{ fill: '#475569', fontSize: 9.5 }} />
              <YAxis tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} tick={{ fill: '#475569', fontSize: 10 }} />
              <Tooltip />
              <Bar dataKey="TalentoHumano" stackId="a" fill="#0284C7" name="Talento Humano" />
              <Bar dataKey="Farmacia" stackId="a" fill="#059669" name="Farmacia" />
              <Bar dataKey="Tecnologia" stackId="a" fill="#2563EB" name="Tecnología" />
              <Bar dataKey="EstanciasOtros" stackId="a" fill="#D97706" name="Estancias/Otros" />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* 12. Radial Bar Chart */}
        <ChartCard
          index={12}
          title="Intensidad Tecnológica (%)"
          subtitle="Peso de dispositivos sobre el valor de venta"
        >
          <ResponsiveContainer width="100%" height="100%">
            <RadialBarChart
              cx="50%"
              cy="50%"
              innerRadius="22%"
              outerRadius="92%"
              barSize={12}
              data={radialData}
            >
              <RadialBar background={{ fill: '#F1F5F9' }} dataKey="pct" />
              <Legend wrapperStyle={{ fontSize: '10px' }} />
              <Tooltip />
            </RadialBarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* 13. Waterfall Chart */}
        <ChartCard
          index={13}
          title="Cascada de Costo Promedio"
          subtitle="Incremento acumulado por etapa de costeo"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={waterfallData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="name" tick={{ fill: '#475569', fontSize: 10 }} />
              <YAxis tickFormatter={(v) => `${(v / 1e6).toFixed(1)}M`} tick={{ fill: '#475569', fontSize: 10 }} />
              <Tooltip content={<CustomTooltipCOP />} />
              <Bar dataKey="base" stackId="wf" fill="transparent" />
              <Bar dataKey="increment" stackId="wf" name="Aporte al Costo" fill="#059669" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* 14. Custom Matrix Heatmap */}
        <ChartCard
          index={14}
          title="Matriz de Calor: Capítulos vs. Rubros"
          subtitle="Concentración financiera promedio por capítulo"
        >
          <div className="h-full flex flex-col justify-center overflow-x-auto">
            <table className="w-full text-[10px] border-collapse">
              <thead>
                <tr>
                  <th className="text-left text-slate-600 font-semibold pb-2 pr-2">Capítulo</th>
                  {heatmapMatrix.rubros.map((r) => (
                    <th key={r} className="text-center text-slate-600 font-semibold pb-2 px-1">
                      {r}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {heatmapMatrix.rows.map((row) => (
                  <tr key={row.cap}>
                    <td className="py-2 pr-2 text-slate-800 font-semibold truncate max-w-[110px]">
                      {row.cap}
                    </td>
                    {row.values.map((val, idx) => {
                      const intensity = Math.min(1, val / heatmapMatrix.maxVal);
                      return (
                        <td key={idx} className="p-1">
                          <div
                            title={formatCOP(val)}
                            className="h-8 rounded-md flex items-center justify-center font-mono tabular-nums text-[9.5px] border border-slate-200"
                            style={{
                              backgroundColor: `rgba(2, 132, 199, ${0.08 + intensity * 0.72})`,
                              color: intensity > 0.45 ? '#FFFFFF' : '#0F172A',
                            }}
                          >
                            {val > 0 ? `${(val / 1e6).toFixed(1)}M` : '—'}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ChartCard>

        {/* 15. Semicircular Gauge Chart */}
        <ChartCard
          index={15}
          title="Distribución Estructural del Precio"
          subtitle="Porcentaje promedio entre directos, adm. y utilidad"
        >
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={gaugeData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="74%"
                startAngle={180}
                endAngle={0}
                innerRadius={62}
                outerRadius={95}
                paddingAngle={2}
              >
                {gaugeData.map((entry, idx) => (
                  <Cell key={idx} fill={entry.fill} />
                ))}
              </Pie>
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: '10px' }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Quick Interactive Specialty Strip */}
      <div className="bg-white/95 backdrop-blur-xs border border-slate-200 rounded-2xl p-6 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl hila-blue-flow flex items-center justify-center text-white shadow-sm">
            <Cpu className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Cobertura Completa de Capítulos Quirúrgicos HILA
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Todas las métricas se actualizan automáticamente tras cualquier carga de TH- o P_FARMACIA.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-6 text-xs text-slate-700 font-mono tabular-nums">
          <span className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-sky-600" />
            {procedures.length} Notas
          </span>
          <span className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-emerald-600" />
            {chapters.length - 1} Capítulos
          </span>
          <span className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-blue-600" />
            15 Gráficos Activos
          </span>
        </div>
      </div>
    </div>
  );
};
