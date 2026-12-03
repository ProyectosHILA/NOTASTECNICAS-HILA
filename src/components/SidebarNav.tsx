import React, { useState } from 'react';
import {
  Activity,
  BarChart3,
  Database,
  FileSpreadsheet,
  Home,
  LogOut,
  Menu,
  Stethoscope,
  X,
} from 'lucide-react';
import { UserSession } from '../types/hila';

export type ActiveTab = 'home' | 'dashboard' | 'procedures' | 'specialties' | 'admin';

interface SidebarNavProps {
  user: UserSession;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onLogout: () => void;
  cloudEmail: string | null;
  onConnectCloud: () => void;
  onDisconnectCloud: () => void;
}

export const SidebarNav: React.FC<SidebarNavProps> = ({
  user,
  activeTab,
  onSelectTab,
  onLogout,
  cloudEmail,
  onConnectCloud,
  onDisconnectCloud,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: Array<{
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    adminOnly?: boolean;
  }> = [
    { id: 'home', label: 'Menú Principal', icon: Home },
    { id: 'dashboard', label: 'Dashboard (15 Gráficos)', icon: BarChart3 },
    { id: 'procedures', label: 'Notas de Costos', icon: FileSpreadsheet },
    { id: 'specialties', label: 'Especialidades CUP', icon: Stethoscope },
    { id: 'admin', label: 'Insumos y TH', icon: Database, adminOnly: true },
  ];

  const visibleItems = navItems.filter(
    (item) => !item.adminOnly || user.role === 'superadmin'
  );

  const handleSelect = (id: ActiveTab) => {
    onSelectTab(id);
    setMobileOpen(false);
  };

  const SidebarContent = (
    <div className="h-full flex flex-col justify-between bg-white/95 backdrop-blur-md border-r border-slate-200/90">
      <div>
        {/* Futuristic Animated Blue Institutional Brand Header */}
        <div className="p-5 border-b border-slate-200">
          <div className="hila-blue-flow rounded-xl p-4 text-white shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-white/20 backdrop-blur-sm flex items-center justify-center shrink-0">
                <Activity className="w-6 h-6 text-white" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-display font-bold leading-tight truncate">
                  Hospital Infantil
                </p>
                <p className="text-xs text-sky-100 font-medium truncate">Los Ángeles · HILA</p>
              </div>
            </div>
          </div>
        </div>

        {/* Vertical Navigation Windows */}
        <nav className="p-4 space-y-1.5" aria-label="Menú lateral">
          <p className="px-3 pb-1.5 text-[11px] font-semibold hila-blue-text">
            Módulos del Sistema
          </p>
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'hila-blue-flow text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-sky-600'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Session, Cloud DB Link & Logout */}
      <div className="p-4 border-t border-slate-200 space-y-3 bg-[#F9F8F3]/80">
        <div className="px-2">
          <p className="text-xs font-semibold text-slate-900 truncate">{user.displayName}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {user.role === 'superadmin' ? 'Perfil Super Administrador' : 'Perfil Visualización'}
          </p>
        </div>

        {cloudEmail ? (
          <div className="px-2.5 py-2 rounded-xl bg-sky-50 border border-sky-200 space-y-1">
            <p className="text-[11px] font-semibold text-sky-900 truncate">
              Base de datos Firebase
            </p>
            <p className="text-[11px] text-sky-700 truncate">{cloudEmail}</p>
            <button
              type="button"
              onClick={onDisconnectCloud}
              className="text-[11px] font-semibold text-sky-700 hover:text-sky-950 underline cursor-pointer"
            >
              Cambiar cuenta Google
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onConnectCloud}
            className="w-full py-2.5 px-3 rounded-xl hila-blue-flow hover:brightness-105 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs"
          >
            <Database className="w-4 h-4 shrink-0" />
            <span>Conectar Base de Datos</span>
          </button>
        )}

        <button
          type="button"
          onClick={onLogout}
          className="w-full py-2.5 px-4 rounded-xl bg-white border border-slate-300 hover:border-sky-500 text-xs font-semibold text-slate-700 hover:text-sky-700 flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Cerrar Sesión</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Top Strip */}
      <div className="lg:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 h-14 flex items-center justify-between">
        <button
          type="button"
          onClick={() => handleSelect('home')}
          className="text-sm font-display font-bold hila-blue-text"
        >
          Hospital Infantil Los Ángeles
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-2 rounded-lg border border-slate-200 text-slate-700"
          aria-label="Abrir menú"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div className="w-72 h-full">{SidebarContent}</div>
          <div
            className="flex-1 bg-slate-900/30 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      )}

      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen z-20">
        {SidebarContent}
      </aside>
    </>
  );
};
