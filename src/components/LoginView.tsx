import React, { useState } from 'react';
import { Eye, EyeOff, Lock, ShieldCheck, Stethoscope, ArrowRight, AlertCircle } from 'lucide-react';
import { UserSession } from '../types/hila';
import { WatermarkBackground } from './WatermarkBackground';

interface LoginViewProps {
  onLoginSuccess: (session: UserSession) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onLoginSuccess }) => {
  const [mode, setMode] = useState<'viewer' | 'admin'>('viewer');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const cleanUser = username.replace(/[\s\u00A0\u200B-\u200D\uFEFF]+/g, '').trim();
      const cleanPass = password.replace(/[\u200B-\u200D\uFEFF\u00A0]/g, '').trim();
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: cleanUser,
          password: cleanPass,
        }),
      });
      const rawText = await res.text();
      let data: {
        error?: string;
        token?: string;
        user?: { username: string; role: 'superadmin' | 'viewer'; displayName: string };
      } = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        setError('El servidor de autenticación devolvió una respuesta inesperada. Intente nuevamente.');
        setLoading(false);
        return;
      }
      if (!res.ok || !data.user || !data.token) {
        setError(data.error || 'Error al iniciar sesión.');
        setLoading(false);
        return;
      }
      onLoginSuccess({
        username: data.user.username,
        role: data.user.role,
        displayName: data.user.displayName,
        token: data.token,
      });
    } catch {
      setError('No se pudo conectar con el servidor de autenticación.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F5EE] text-slate-900 flex items-center justify-center p-6 relative overflow-hidden">
      <WatermarkBackground />

      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 border border-slate-200/90 bg-white/92 backdrop-blur-md rounded-3xl overflow-hidden shadow-xl">
        {/* Left Institutional Column with Futuristic Animated Blue Header Surface */}
        <div className="lg:col-span-6 p-10 lg:p-12 flex flex-col justify-between hila-blue-flow text-white relative">
          <div>
            <div className="w-20 h-20 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/25 flex items-center justify-center mb-8 text-white shadow-md">
              <Stethoscope className="w-11 h-11" strokeWidth={1.6} />
            </div>
            <span className="inline-block px-3 py-1 rounded-lg bg-white/15 border border-white/20 text-xs font-semibold tracking-wider text-sky-50 mb-4">
              Hospital Infantil Los Ángeles · Gestión Quirúrgica
            </span>
            <h1 className="text-3xl lg:text-4xl font-display font-bold tracking-tight text-white mb-4 text-balance">
              Notas Técnicas y Costeo Quirúrgico Anexo 2
            </h1>
            <p className="text-sky-50/90 text-sm leading-relaxed max-w-md">
              Plataforma institucional para consulta de procedimientos por Capítulo CUP, análisis de
              estructura de costos, trazabilidad de insumos y exportación oficial en Excel y PDF
              seguro.
            </p>
          </div>

          <div className="mt-10 pt-8 border-t border-white/20 grid grid-cols-2 gap-6">
            <div>
              <p className="text-3xl font-mono font-bold text-white tabular-nums">44</p>
              <p className="text-xs text-sky-100 mt-1">Procedimientos CUP catalogados</p>
            </div>
            <div>
              <p className="text-3xl font-mono font-bold text-white tabular-nums">5</p>
              <p className="text-xs text-sky-100 mt-1">Capítulos médicos especializados</p>
            </div>
          </div>
        </div>

        {/* Right Authentication Form on Bone-White / Crisp White Surface */}
        <div className="lg:col-span-6 p-10 lg:p-12 flex flex-col justify-center bg-[#FCFBF7]">
          <h2 className="text-2xl font-display font-bold hila-blue-text mb-1.5">
            Acceso al Sistema
          </h2>
          <p className="text-sm text-slate-600 mb-6">
            Seleccione su perfil institucional para ingresar.
          </p>

          {/* Segmented Role Selector */}
          <div className="grid grid-cols-2 gap-2 p-1.5 bg-[#EFECE3] border border-slate-200 rounded-xl mb-8">
            <button
              type="button"
              onClick={() => {
                setMode('viewer');
                setError(null);
              }}
              className={`flex items-center justify-center gap-2.5 py-3 px-4 rounded-lg text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                mode === 'viewer'
                  ? 'hila-blue-flow text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Eye className="w-5 h-5" />
              Visualización
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('admin');
                setError(null);
              }}
              className={`flex items-center justify-center gap-2.5 py-3 px-4 rounded-lg text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                mode === 'admin'
                  ? 'hila-blue-flow text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldCheck className="w-5 h-5" />
              Super Admin
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="hila-user"
                className="block text-xs font-semibold text-slate-700 mb-2"
              >
                {mode === 'viewer' ? 'Usuario de Visualización' : 'Usuario Super Administrador'}
              </label>
              <input
                id="hila-user"
                type="text"
                required
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={
                  mode === 'viewer'
                    ? 'Ingrese usuario de visualización'
                    : 'Ingrese usuario administrador'
                }
                className="w-full px-4 py-3 rounded-xl bg-white border border-slate-300 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-500/20 transition-all"
              />
            </div>

            <div>
              <label
                htmlFor="hila-pass"
                className="block text-xs font-semibold text-slate-700 mb-2"
              >
                Clave de Seguridad
              </label>
              <div className="relative">
                <input
                  id="hila-pass"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Ingrese su clave"
                  className="w-full px-4 py-3 rounded-xl bg-white border border-slate-300 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-500/20 transition-all pr-20"
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Ocultar clave' : 'Mostrar clave'}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                  <Lock className="w-4 h-4 text-slate-400 pointer-events-none" />
                </div>
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-300 text-red-900 text-xs">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-5 rounded-xl hila-blue-flow hover:brightness-105 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md"
            >
              <span>{loading ? 'Verificando acceso...' : 'Ingresar a la Plataforma'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="mt-6 text-xs text-slate-500 leading-relaxed">
            {mode === 'viewer'
              ? 'El perfil de visualización permite consultar el menú principal, dashboard, notas técnicas y exportar informes, con acceso restringido a hojas maestras de insumos.'
              : 'El perfil Super Administrador habilita la carga de archivos Excel TH- y P_FARMACIA, auditoría de cruces y actualización global de tarifas.'}
          </p>
        </div>
      </div>
    </div>
  );
};
