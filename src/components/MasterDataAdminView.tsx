import React, { useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  Pill,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  UploadCloud,
  Users,
  XCircle,
} from 'lucide-react';
import {
  persistFarmaciaUpdateToFirestore,
  persistFullStateToFirestore,
  persistTHUpdateToFirestore,
} from '../services/firestoreSync';
import { MasterDataState, ProcedureNotaTecnica, UserSession } from '../types/hila';
import { formatCOP } from '../utils/calculations';
import {
  downloadMasterTemplateExcel,
  parseFarmaciaExcel,
  parseTHExcel,
} from '../utils/exportExcel';

interface MasterDataAdminViewProps {
  user: UserSession;
  masterData: MasterDataState;
  firebaseUser: User | null;
  isCloudAdmin: boolean;
  onConnectCloud: () => void;
  onDataUpdated: (procedures: ProcedureNotaTecnica[], masterData: MasterDataState) => void;
}

export const MasterDataAdminView: React.FC<MasterDataAdminViewProps> = ({
  user,
  masterData,
  firebaseUser,
  isCloudAdmin,
  onConnectCloud,
  onDataUpdated,
}) => {
  const [activeCatalog, setActiveCatalog] = useState<'th' | 'farmacia' | 'alerts'>('th');
  const [search, setSearch] = useState('');
  const [uploading, setUploading] = useState<'th' | 'farmacia' | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<string>('');
  const [farmLimit, setFarmLimit] = useState<number>(150);

  const thInputRef = useRef<HTMLInputElement>(null);
  const farmInputRef = useRef<HTMLInputElement>(null);

  const farmChunkCount = Math.ceil((masterData.farmacia?.length || 0) / 250);

  const handleUploadTH = async (file: File) => {
    setUploading('th');
    setFeedback(null);
    try {
      const items = await parseTHExcel(file);
      const res = await fetch('/api/master-data/upload-th', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}`,
        },
        body: JSON.stringify({ items }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error al procesar TH-');

      let savedToCloud = false;
      if (firebaseUser && isCloudAdmin) {
        await persistTHUpdateToFirestore(
          firebaseUser,
          data.masterData.talentoHumano,
          data.procedures,
          data.masterData.alerts,
          data.masterData.lastSyncTH,
          data.masterData.lastSyncFarmacia,
          farmChunkCount
        );
        savedToCloud = true;
      }

      onDataUpdated(data.procedures, data.masterData);
      setFeedback({
        type: 'ok',
        text: `Archivo TH- procesado (${items.length} cargos). Todos los procedimientos fueron recalculados (${data.alertsCount} alertas de cruce)${savedToCloud ? ' y guardados en Firestore.' : '.'}`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Error leyendo el archivo TH-.',
      });
    } finally {
      setUploading(null);
    }
  };

  const handleUploadFarmacia = async (file: File) => {
    setUploading('farmacia');
    setFeedback(null);
    try {
      const items = await parseFarmaciaExcel(file);
      const res = await fetch('/api/master-data/upload-farmacia', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}`,
        },
        body: JSON.stringify({ items }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error al procesar P_FARMACIA');

      let savedToCloud = false;
      if (firebaseUser && isCloudAdmin) {
        await persistFarmaciaUpdateToFirestore(
          firebaseUser,
          data.masterData.farmacia,
          data.procedures,
          data.masterData.alerts,
          data.masterData.lastSyncTH,
          data.masterData.lastSyncFarmacia
        );
        savedToCloud = true;
      }

      onDataUpdated(data.procedures, data.masterData);
      setFeedback({
        type: 'ok',
        text: `Archivo P_FARMACIA sincronizado (${items.length} ítems). Se generaron ${data.alertsCount} alertas de verificación de código${savedToCloud ? ' y se guardó en Firestore.' : '.'}`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Error leyendo el archivo P_FARMACIA.',
      });
    } finally {
      setUploading(null);
    }
  };

  const handleSaveInlineTH = async (id: string) => {
    const val = Number(editValue);
    if (!Number.isFinite(val) || val < 0) return;
    try {
      const res = await fetch(`/api/master-data/th/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}`,
        },
        body: JSON.stringify({ valorUnidad: val }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      let savedToCloud = false;
      if (firebaseUser && isCloudAdmin) {
        await persistTHUpdateToFirestore(
          firebaseUser,
          data.masterData.talentoHumano,
          data.procedures,
          data.masterData.alerts,
          data.masterData.lastSyncTH,
          data.masterData.lastSyncFarmacia,
          farmChunkCount
        );
        savedToCloud = true;
      }

      onDataUpdated(data.procedures, data.masterData);
      setEditingKey(null);
      setFeedback({
        type: 'ok',
        text: `Tarifa de Talento Humano actualizada y recalculada${savedToCloud ? ' (guardada en Firestore).' : '.'}`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Error guardando cambio.',
      });
    }
  };

  const handleSaveInlineFarmacia = async (codigo: string) => {
    const val = Number(editValue);
    if (!Number.isFinite(val) || val < 0) return;
    try {
      const res = await fetch(`/api/master-data/farmacia/${encodeURIComponent(codigo)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}`,
        },
        body: JSON.stringify({ valorPresentacion: val }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      let savedToCloud = false;
      if (firebaseUser && isCloudAdmin) {
        await persistFarmaciaUpdateToFirestore(
          firebaseUser,
          data.masterData.farmacia,
          data.procedures,
          data.masterData.alerts,
          data.masterData.lastSyncTH,
          data.masterData.lastSyncFarmacia
        );
        savedToCloud = true;
      }

      onDataUpdated(data.procedures, data.masterData);
      setEditingKey(null);
      setFeedback({
        type: 'ok',
        text: `Código ${codigo} actualizado en P_FARMACIA y recalculado en todas las notas${savedToCloud ? ' (guardado en Firestore).' : '.'}`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Error guardando cambio.',
      });
    }
  };

  const handleResetBase = async () => {
    try {
      const res = await fetch('/api/procedures/reset', {
        method: 'POST',
        headers: { Authorization: `Bearer ${user.token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      let savedToCloud = false;
      if (firebaseUser && isCloudAdmin) {
        await persistFullStateToFirestore(firebaseUser, data.procedures, data.masterData);
        savedToCloud = true;
      }

      onDataUpdated(data.procedures, data.masterData);
      setFeedback({
        type: 'ok',
        text: `Datos restaurados a la línea base HILA 2026${savedToCloud ? ' y sincronizados con Firestore.' : '.'}`,
      });
    } catch {
      setFeedback({ type: 'err', text: 'No se pudo restaurar la línea base.' });
    }
  };

  const filteredTH = useMemo(() => {
    const q = search.trim().toLowerCase();
    return masterData.talentoHumano.filter(
      (i) => !q || i.cargo.toLowerCase().includes(q)
    );
  }, [masterData.talentoHumano, search]);

  const filteredFarmacia = useMemo(() => {
    const q = search.trim().toLowerCase();
    return masterData.farmacia.filter(
      (i) =>
        !q ||
        i.codigo.toLowerCase().includes(q) ||
        i.descripcion.toLowerCase().includes(q) ||
        i.grupo.toLowerCase().includes(q)
    );
  }, [masterData.farmacia, search]);

  return (
    <div className="max-w-[1440px] mx-auto px-6 py-8 space-y-8">
      {/* Futuristic Animated Blue Header */}
      <div className="hila-blue-flow rounded-3xl p-7 text-white shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <span className="inline-block px-3 py-1 rounded-lg bg-white/15 border border-white/20 text-xs font-semibold text-sky-50 mb-2">
            Zona Exclusiva Super Administrador · Alimentación de Costos HILA
          </span>
          <h1 className="text-2xl lg:text-3xl font-display font-bold text-white tracking-tight">
            Maestros de Talento Humano (TH-) y Farmacia (P_FARMACIA)
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {(!firebaseUser || !isCloudAdmin) && (
            <button
              type="button"
              onClick={onConnectCloud}
              className="px-4 py-2.5 rounded-xl bg-emerald-500 text-white hover:bg-emerald-400 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer w-fit shadow-xs"
            >
              <Database className="w-4 h-4" />
              <span>
                {!firebaseUser
                  ? 'Conectar Base de Datos (Google)'
                  : 'Vincular Cuenta Admin (Google)'}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={handleResetBase}
            className="px-4 py-2.5 rounded-xl bg-white text-slate-900 hover:bg-amber-50 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer w-fit shadow-xs"
          >
            <RotateCcw className="w-4 h-4 text-amber-600" />
            <span>Restaurar Línea Base 2026</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-xl border text-xs flex items-center gap-3 ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
              : 'bg-red-50 border-red-300 text-red-950'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <XCircle className="w-5 h-5 text-red-600 shrink-0" />
          )}
          <span className="font-medium">{feedback.text}</span>
        </div>
      )}

      {/* Dual Excel Upload Zone */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upload TH- */}
        <div className="bg-white/95 backdrop-blur-xs border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-5 shadow-xs">
          <div className="flex items-start gap-5">
            <div className="w-16 h-16 rounded-2xl hila-blue-flow flex items-center justify-center text-white shrink-0 shadow-sm">
              <Users className="w-9 h-9" strokeWidth={1.6} />
            </div>
            <div>
              <h2 className="text-lg font-display font-bold text-slate-900">
                Cargar Archivo Excel: TH- (Talento Humano)
              </h2>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Actualiza automáticamente VALOR UNIDAD y VALOR MINUTO por cargo/especialidad en
                todas las hojas Anexo 2.
              </p>
              <p className="text-[11px] text-slate-500 mt-2">
                Última sincronización:{' '}
                {masterData.lastSyncTH
                  ? new Date(masterData.lastSyncTH).toLocaleString('es-CO')
                  : 'Línea base'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={thInputRef}
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleUploadTH(file);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              disabled={uploading === 'th'}
              onClick={() => thInputRef.current?.click()}
              className="px-4 py-2.5 rounded-xl hila-blue-flow hover:brightness-105 text-white font-semibold text-xs flex items-center gap-2 transition-all cursor-pointer shadow-xs"
            >
              {uploading === 'th' ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <UploadCloud className="w-4 h-4" />
              )}
              <span>Subir Excel TH-</span>
            </button>
            <button
              type="button"
              onClick={() => downloadMasterTemplateExcel('TH-', masterData)}
              className="px-4 py-2.5 rounded-xl bg-[#F7F5EE] border border-slate-300 hover:border-sky-500 text-xs font-semibold text-slate-700 flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 text-sky-600" />
              <span>Descargar Plantilla TH-</span>
            </button>
          </div>
        </div>

        {/* Upload P_FARMACIA */}
        <div className="bg-white/95 backdrop-blur-xs border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-5 shadow-xs">
          <div className="flex items-start gap-5">
            <div className="w-16 h-16 rounded-2xl bg-emerald-600 flex items-center justify-center text-white shrink-0 shadow-sm">
              <Pill className="w-9 h-9" strokeWidth={1.6} />
            </div>
            <div>
              <h2 className="text-lg font-display font-bold text-slate-900">
                Cargar Archivo Excel: P_FARMACIA
              </h2>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Cruza por CÓDIGO los costos promedio (acepta columnas CÓDIGO, DESCRIPCION, GRUPO,
                COSTO_PROMEDIO 2025 o plantilla completa) y marca alertas de código.
              </p>
              <p className="text-[11px] text-slate-500 mt-2">
                Última sincronización:{' '}
                {masterData.lastSyncFarmacia
                  ? new Date(masterData.lastSyncFarmacia).toLocaleString('es-CO')
                  : 'Línea base'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={farmInputRef}
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleUploadFarmacia(file);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              disabled={uploading === 'farmacia'}
              onClick={() => farmInputRef.current?.click()}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center gap-2 transition-colors cursor-pointer shadow-xs"
            >
              {uploading === 'farmacia' ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <UploadCloud className="w-4 h-4" />
              )}
              <span>Subir Excel P_FARMACIA</span>
            </button>
            <button
              type="button"
              onClick={() => downloadMasterTemplateExcel('P_FARMACIA', masterData)}
              className="px-4 py-2.5 rounded-xl bg-[#F7F5EE] border border-slate-300 hover:border-emerald-500 text-xs font-semibold text-slate-700 flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 text-emerald-600" />
              <span>Descargar Plantilla P_FARMACIA</span>
            </button>
          </div>
        </div>
      </div>

      {/* Catalog Navigation Tabs + Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1.5 bg-white/95 border border-slate-200 rounded-xl w-fit shadow-xs">
          <button
            type="button"
            onClick={() => setActiveCatalog('th')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              activeCatalog === 'th'
                ? 'hila-blue-flow text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Maestro TH- ({masterData.talentoHumano.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveCatalog('farmacia')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              activeCatalog === 'farmacia'
                ? 'hila-blue-flow text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Maestro P_FARMACIA ({masterData.farmacia.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveCatalog('alerts')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              activeCatalog === 'alerts'
                ? 'bg-amber-500 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Alertas de Cruce ({masterData.alerts.length})</span>
          </button>
        </div>

        {activeCatalog !== 'alerts' && (
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrar maestro por código o nombre..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-white border border-slate-300 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-sky-600"
            />
          </div>
        )}
      </div>

      {/* Table Content */}
      {activeCatalog === 'th' && (
        <div className="bg-white/95 border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="px-4 py-2.5 bg-[#F7F5EE] border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
            <span>
              Tabla de Nómina TH- <strong className="text-slate-900">Año 2026</strong> ·{' '}
              <strong className="text-slate-900">{filteredTH.length}</strong> categorías activas
              (deslice horizontalmente para ver aportes y prestaciones sociales)
            </span>
          </div>
          <div className="overflow-x-auto max-h-[580px]">
            <table className="w-full text-[11px] whitespace-nowrap">
              <thead className="sticky top-0 z-20 hila-blue-flow text-white">
                <tr>
                  <th className="py-3 px-3 text-left font-semibold sticky left-0 z-30 bg-sky-900">
                    CATEGORIA
                  </th>
                  <th className="py-3 px-3 text-left font-semibold">TIPO CONTRATO</th>
                  <th className="py-3 px-3 text-right font-semibold">HRS CONTR.</th>
                  <th className="py-3 px-3 text-right font-semibold">SALARIO BÁSICO</th>
                  <th className="py-3 px-3 text-right font-semibold">PROM. RECARGOS</th>
                  <th className="py-3 px-3 text-right font-semibold">AUX. TRANSP.</th>
                  <th className="py-3 px-3 text-right font-semibold">TOTAL DEVENGADO</th>
                  <th className="py-3 px-3 text-right font-semibold">SALARIO INTEGRAL</th>
                  <th className="py-3 px-3 text-right font-semibold">APORTES SEG. SOC.</th>
                  <th className="py-3 px-3 text-right font-semibold">SALUD 8.5%</th>
                  <th className="py-3 px-3 text-right font-semibold">PENSIÓN 12%</th>
                  <th className="py-3 px-3 text-right font-semibold">ARL 2.436%</th>
                  <th className="py-3 px-3 text-right font-semibold">PARAFISCALES 9%</th>
                  <th className="py-3 px-3 text-right font-semibold">PREST. SOCIALES</th>
                  <th className="py-3 px-3 text-right font-semibold">CESANTÍAS 8.33%</th>
                  <th className="py-3 px-3 text-right font-semibold">INT. CES. 1%</th>
                  <th className="py-3 px-3 text-right font-semibold">PRIMA 8.33%</th>
                  <th className="py-3 px-3 text-right font-semibold">VACACIONES 4.17%</th>
                  <th className="py-3 px-3 text-right font-semibold">VALOR TOTAL MES</th>
                  <th className="py-3 px-3 text-right font-semibold">HRS AGEND.</th>
                  <th className="py-3 px-3 text-right font-semibold">VALOR MINUTO</th>
                  <th className="py-3 px-3 text-right font-semibold">EDICIÓN RÁPIDA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredTH.map((item) => {
                  const isEditing = editingKey === item.id;
                  const dashOrCOP = (v?: number) =>
                    v && Math.abs(v) > 0.005 ? formatCOP(v) : '$ -';
                  return (
                    <tr key={item.id} className="hover:bg-sky-50/50">
                      <td className="py-2.5 px-3 font-semibold text-slate-900 sticky left-0 bg-white/95 border-r border-slate-100">
                        {item.cargo}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">{item.tipoContrato || 'NOMINA'}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                        {item.horasContratadas ?? item.horasAgendadas}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                        {dashOrCOP(item.salarioBasico)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                        {dashOrCOP(item.promedioRecargos)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                        {dashOrCOP(item.auxilioTransporte)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800 font-medium">
                        {dashOrCOP(item.totalDevengado)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800 font-medium">
                        {dashOrCOP(item.salarioIntegral)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                        {dashOrCOP(item.aportesSeguridadSocial)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">
                        {dashOrCOP(item.aporteSalud)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">
                        {dashOrCOP(item.aportePension)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">
                        {dashOrCOP(item.arl)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">
                        {dashOrCOP(item.aportesParafiscales)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                        {dashOrCOP(item.prestacionesSociales)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">
                        {dashOrCOP(item.cesantias)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">
                        {dashOrCOP(item.interesCesantias)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">
                        {dashOrCOP(item.primaLegal)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">
                        {dashOrCOP(item.vacaciones)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-sky-700 font-bold">
                        {isEditing ? (
                          <input
                            type="number"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            className="w-36 px-2 py-1 rounded bg-white border border-sky-500 text-right text-slate-900 font-mono"
                          />
                        ) : (
                          formatCOP(item.valorUnidad)
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                        {item.horasAgendadas}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-700 font-semibold">
                        {formatCOP(item.valorMinuto)}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        {isEditing ? (
                          <div className="inline-flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleSaveInlineTH(item.id)}
                              className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Save className="w-3 h-3" />
                              Guardar
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingKey(null)}
                              className="px-2.5 py-1 rounded bg-slate-200 text-slate-800 cursor-pointer"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingKey(item.id);
                              setEditValue(String(item.valorUnidad));
                            }}
                            className="px-3 py-1 rounded-lg bg-[#F7F5EE] border border-slate-300 hover:border-sky-500 text-slate-700 font-medium cursor-pointer"
                          >
                            Editar Valor
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeCatalog === 'farmacia' && (
        <div className="bg-white/95 border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="px-4 py-2.5 bg-[#F7F5EE] border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
            <span>
              Mostrando{' '}
              <strong className="text-slate-900">
                {Math.min(filteredFarmacia.length, farmLimit)}
              </strong>{' '}
              de <strong className="text-slate-900">{filteredFarmacia.length}</strong> registros del
              catálogo P_FARMACIA 2025
            </span>
            {filteredFarmacia.length > farmLimit && (
              <button
                type="button"
                onClick={() => setFarmLimit((prev) => prev + 300)}
                className="px-3 py-1 rounded-lg bg-white border border-slate-300 hover:border-sky-500 font-semibold text-sky-700 cursor-pointer"
              >
                Cargar 300 más
              </button>
            )}
          </div>
          <div className="overflow-x-auto max-h-[560px]">
            <table className="w-full text-xs">
              <thead className="sticky top-0 z-10 hila-blue-flow text-white">
                <tr>
                  <th className="py-3 px-4 text-left font-semibold">CÓDIGO</th>
                  <th className="py-3 px-4 text-left font-semibold">DESCRIPCIÓN</th>
                  <th className="py-3 px-4 text-left font-semibold">GRUPO</th>
                  <th className="py-3 px-4 text-left font-semibold">PRES.</th>
                  <th className="py-3 px-4 text-right font-semibold">DESP.</th>
                  <th className="py-3 px-4 text-right font-semibold">COSTO PROM. 2025</th>
                  <th className="py-3 px-4 text-right font-semibold">EDICIÓN RÁPIDA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredFarmacia.slice(0, farmLimit).map((item) => {
                  const isEditing = editingKey === item.codigo;
                  return (
                    <tr key={item.codigo} className="hover:bg-sky-50/50">
                      <td className="py-2.5 px-4 font-mono font-semibold text-sky-700 whitespace-nowrap">
                        {item.codigo}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-slate-900 max-w-md">
                        {item.descripcion}
                      </td>
                      <td className="py-2.5 px-4 text-slate-600">{item.grupo}</td>
                      <td className="py-2.5 px-4 text-slate-700">{item.presentacion}</td>
                      <td className="py-2.5 px-4 text-right font-mono text-slate-700">
                        {item.cantidadDespacho}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-emerald-700 font-semibold">
                        {isEditing ? (
                          <input
                            type="number"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            className="w-32 px-2 py-1 rounded bg-white border border-emerald-500 text-right text-slate-900 font-mono"
                          />
                        ) : (
                          formatCOP(item.valorPresentacion)
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        {isEditing ? (
                          <div className="inline-flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleSaveInlineFarmacia(item.codigo)}
                              className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Save className="w-3 h-3" />
                              Guardar
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingKey(null)}
                              className="px-2.5 py-1 rounded bg-slate-200 text-slate-800 cursor-pointer"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingKey(item.codigo);
                              setEditValue(String(item.valorPresentacion));
                            }}
                            className="px-3 py-1 rounded-lg bg-[#F7F5EE] border border-slate-300 hover:border-emerald-500 text-slate-700 font-medium cursor-pointer"
                          >
                            Editar
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeCatalog === 'alerts' && (
        <div className="bg-white/95 border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
          {masterData.alerts.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <FileSpreadsheet className="w-12 h-12 text-emerald-600 mx-auto" />
              <h3 className="text-sm font-semibold text-slate-900">
                Sin alertas recientes de carga masiva
              </h3>
              <p className="text-xs text-slate-600 max-w-md mx-auto">
                Cuando cargue un nuevo archivo Excel TH- o P_FARMACIA, aquí aparecerán todos los
                códigos sin coincidencia o con variaciones significativas de precio.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="hila-blue-flow text-white">
                  <tr>
                    <th className="py-3 px-4 text-left font-semibold">ORIGEN</th>
                    <th className="py-3 px-4 text-left font-semibold">SEVERIDAD</th>
                    <th className="py-3 px-4 text-left font-semibold">CÓDIGO / CARGO</th>
                    <th className="py-3 px-4 text-left font-semibold">DESCRIPCIÓN</th>
                    <th className="py-3 px-4 text-left font-semibold">MOTIVO DE ALERTA</th>
                    <th className="py-3 px-4 text-right font-semibold">PROC. AFECTADOS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {masterData.alerts.map((al) => (
                    <tr
                      key={al.id}
                      className={al.severity === 'error' ? 'bg-red-50' : 'bg-amber-50'}
                    >
                      <td className="py-3 px-4 font-mono font-semibold text-sky-700">{al.source}</td>
                      <td className="py-3 px-4">
                        {al.severity === 'error' ? (
                          <span className="inline-flex items-center gap-1 text-red-800 font-semibold">
                            <XCircle className="w-3.5 h-3.5 text-red-600" />
                            Sin Cruce
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-amber-900 font-semibold">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                            Revisar
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold text-slate-900">
                        {al.codeOrRole}
                      </td>
                      <td className="py-3 px-4 text-slate-800">{al.description}</td>
                      <td className="py-3 px-4 text-slate-700">{al.reason}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                        {al.affectedProcedures}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
