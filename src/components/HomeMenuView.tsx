import React from 'react';
import {
  ArrowRight,
  BarChart3,
  Database,
  FileSpreadsheet,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import { ProcedureNotaTecnica, UserSession } from '../types/hila';
import { formatCOPCompact } from '../utils/calculations';
import { ActiveTab } from './SidebarNav';

interface HomeMenuViewProps {
  user: UserSession;
  procedures: ProcedureNotaTecnica[];
  onNavigate: (tab: ActiveTab) => void;
}

export const HomeMenuView: React.FC<HomeMenuViewProps> = ({
  user,
  procedures,
  onNavigate,
}) => {
  const valuedProcs = procedures.filter((p) => p.valorFinalVentaProyecto > 0);
  const totalPortfolio = valuedProcs.reduce((a, b) => a + b.valorFinalVentaProyecto, 0);
  const chaptersCount = new Set(procedures.map((p) => p.capituloCorto)).size;
  const alertsCount = procedures.reduce((a, b) => a + b.alertCount + b.warningCount, 0);

  const cards: Array<{
    id: ActiveTab;
    title: string;
    badge: string;
    description: string;
    stat: string;
    statLabel: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
    adminOnly?: boolean;
  }> = [
    {
      id: 'dashboard',
      title: 'Dashboard Analítico',
      badge: '15 Gráficos Interactivos',
      description:
        'Visualización ejecutiva con 15 tarjetas de gráficos distintos: cascadas, radar, mapas de calor, treemap y métricas financieras por capítulo.',
      stat: formatCOPCompact(totalPortfolio),
      statLabel: 'Portafolio quirúrgico valorado',
      icon: BarChart3,
    },
    {
      id: 'procedures',
      title: 'Notas Técnicas y Costos',
      badge: 'Formato Anexo 2 HILA',
      description:
        'Consulta cada procedimiento con su Hoja Resumen clínica, matriz completa Anexo 2, exportación en Excel oficial y PDF seguro.',
      stat: `${procedures.length}`,
      statLabel: 'Procedimientos CUP catalogados',
      icon: FileSpreadsheet,
    },
    {
      id: 'specialties',
      title: 'Especialidades Médicas',
      badge: 'Capítulos CUP',
      description:
        'Explora los procedimientos agrupados por Capítulo CUP y especialidad quirúrgica pediátrica con comparativas de tiempo y costo.',
      stat: `${chaptersCount}`,
      statLabel: 'Capítulos médicos activos',
      icon: Stethoscope,
    },
    {
      id: 'admin',
      title: 'Insumos y Talento Humano',
      badge: 'Super Administrador',
      description:
        'Carga archivos Excel TH- y P_FARMACIA para actualizar tarifas globales, auditar cruces por código y detectar alertas.',
      stat: `${alertsCount}`,
      statLabel: 'Observaciones de cruce',
      icon: Database,
      adminOnly: true,
    },
  ];

  const visibleCards = cards.filter((c) => !c.adminOnly || user.role === 'superadmin');

  return (
    <div className="max-w-[1280px] mx-auto px-6 py-10 space-y-10">
      {/* Futuristic Animated Blue Hero Banner */}
      <div className="hila-blue-flow rounded-3xl p-8 lg:p-10 text-white shadow-lg relative overflow-hidden">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-sky-100">
              Menú Principal · Hospital Infantil Los Ángeles
            </p>
            <h1 className="text-3xl lg:text-4xl font-display font-bold tracking-tight text-white">
              Bienvenido, {user.displayName}
            </h1>
            <p className="text-sm text-sky-100 leading-relaxed">
              Seleccione un módulo de trabajo para consultar notas técnicas quirúrgicas, analizar
              los 15 indicadores gráficos o exportar formatos oficiales Anexo 2 en Excel y PDF
              seguro.
            </p>
          </div>
          <div className="bg-white/15 backdrop-blur-sm border border-white/25 rounded-2xl px-6 py-4 shrink-0">
            <div className="flex items-center gap-3">
              <ShieldCheck className="w-7 h-7 text-white" />
              <div>
                <p className="text-xs text-sky-100">Sesión Activa</p>
                <p className="text-sm font-bold text-white">
                  {user.role === 'superadmin' ? 'Super Administrador' : 'Usuario Visualización'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Large Interactive Module Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
        {visibleCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => onNavigate(card.id)}
              className="group text-left bg-white border border-slate-200 hover:border-sky-400 rounded-3xl p-8 transition-all duration-200 hover:-translate-y-1 shadow-sm hover:shadow-xl cursor-pointer flex flex-col justify-between gap-6"
            >
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="w-20 h-20 rounded-2xl hila-blue-flow flex items-center justify-center text-white shadow-md group-hover:scale-105 transition-transform">
                    <Icon className="w-11 h-11" strokeWidth={1.6} />
                  </div>
                  <span className="hila-blue-flow text-white text-[11px] font-semibold px-3.5 py-1.5 rounded-lg">
                    {card.badge}
                  </span>
                </div>

                <div>
                  <h2 className="text-2xl font-display font-bold text-slate-900 group-hover:text-sky-700 transition-colors">
                    {card.title}
                  </h2>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                    {card.description}
                  </p>
                </div>
              </div>

              <div className="pt-5 border-t border-slate-100 flex items-center justify-between gap-4">
                <div>
                  <p className="text-2xl font-mono font-bold hila-blue-text tabular-nums">
                    {card.stat}
                  </p>
                  <p className="text-xs text-slate-500">{card.statLabel}</p>
                </div>
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-sky-700 group-hover:translate-x-1 transition-transform">
                  <span>Ingresar</span>
                  <ArrowRight className="w-4 h-4" />
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
