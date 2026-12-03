import { useCallback, useEffect, useState } from 'react';
import { DashboardView } from './components/DashboardView';
import { HomeMenuView } from './components/HomeMenuView';
import { LoginView } from './components/LoginView';
import { MasterDataAdminView } from './components/MasterDataAdminView';
import { ProcedureDetailView } from './components/ProcedureDetailView';
import { ProceduresView } from './components/ProceduresView';
import { ActiveTab, SidebarNav } from './components/SidebarNav';
import { WatermarkBackground } from './components/WatermarkBackground';
import { MasterDataState, ProcedureNotaTecnica, UserSession } from './types/hila';

const SESSION_STORAGE_KEY = 'hila_session_v1';

function readStoredSession(): UserSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UserSession;
    if (parsed?.token && parsed?.username && parsed?.role) {
      return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

export default function App() {
  const [session, setSession] = useState<UserSession | null>(() => readStoredSession());
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [procedures, setProcedures] = useState<ProcedureNotaTecnica[]>([]);
  const [masterData, setMasterData] = useState<MasterDataState | null>(null);
  const [selectedProcedureId, setSelectedProcedureId] = useState<string | null>(null);
  const [loadingData, setLoadingData] = useState(false);

  const handleLogout = useCallback(() => {
    try {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    setSession(null);
    setProcedures([]);
    setMasterData(null);
    setSelectedProcedureId(null);
    setActiveTab('home');
  }, []);

  const loadWorkspaceData = useCallback(
    async (user: UserSession) => {
      setLoadingData(true);
      try {
        const headers = { Authorization: `Bearer ${user.token}` };
        const procRes = await fetch('/api/procedures', { headers });
        if (procRes.status === 401) {
          handleLogout();
          return;
        }
        if (procRes.ok) {
          const data = await procRes.json();
          setProcedures(data.procedures || []);
        }

        if (user.role === 'superadmin') {
          const masterRes = await fetch('/api/master-data', { headers });
          if (masterRes.status === 401) {
            handleLogout();
            return;
          }
          if (masterRes.ok) {
            const mData = await masterRes.json();
            setMasterData(mData);
          }
        } else {
          setMasterData(null);
        }
      } finally {
        setLoadingData(false);
      }
    },
    [handleLogout]
  );

  useEffect(() => {
    if (session) {
      loadWorkspaceData(session);
    }
  }, [session, loadWorkspaceData]);

  const handleLoginSuccess = (user: UserSession) => {
    try {
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(user));
    } catch {
      // Ignore storage errors
    }
    setSession(user);
    setActiveTab('home');
    setSelectedProcedureId(null);
  };

  if (!session) {
    return <LoginView onLoginSuccess={handleLoginSuccess} />;
  }

  const selectedProcedure = selectedProcedureId
    ? procedures.find((p) => p.id === selectedProcedureId) || null
    : null;

  return (
    <div className="min-h-screen bg-[#F7F5EE] text-slate-900 relative flex flex-col lg:flex-row">
      <WatermarkBackground />

      <SidebarNav
        user={session}
        activeTab={activeTab}
        onSelectTab={(tab) => {
          if (tab === 'admin' && session.role !== 'superadmin') return;
          setActiveTab(tab);
          setSelectedProcedureId(null);
        }}
        onLogout={handleLogout}
      />

      <div className="flex-1 min-w-0 flex flex-col relative z-10">
        <main className="flex-1">
          {loadingData ? (
            <div className="max-w-[1440px] mx-auto px-6 py-12 space-y-6">
              <div className="h-24 bg-white/90 border border-slate-200 rounded-3xl animate-pulse" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-56 bg-white/90 border border-slate-200 rounded-3xl animate-pulse"
                  />
                ))}
              </div>
            </div>
          ) : selectedProcedure ? (
            <ProcedureDetailView
              procedure={selectedProcedure}
              user={session}
              onBack={() => setSelectedProcedureId(null)}
            />
          ) : activeTab === 'home' ? (
            <HomeMenuView
              user={session}
              procedures={procedures}
              onNavigate={(tab) => {
                if (tab === 'admin' && session.role !== 'superadmin') return;
                setActiveTab(tab);
                setSelectedProcedureId(null);
              }}
            />
          ) : activeTab === 'dashboard' ? (
            <DashboardView
              procedures={procedures}
              user={session}
              onSelectProcedure={(proc) => {
                setSelectedProcedureId(proc.id);
                setActiveTab('procedures');
              }}
            />
          ) : activeTab === 'procedures' || activeTab === 'specialties' ? (
            <ProceduresView
              procedures={procedures}
              user={session}
              initialMode={activeTab === 'specialties' ? 'specialties' : 'procedures'}
              onSelectProcedure={(proc) => setSelectedProcedureId(proc.id)}
            />
          ) : activeTab === 'admin' && session.role === 'superadmin' && masterData ? (
            <MasterDataAdminView
              user={session}
              masterData={masterData}
              onDataUpdated={(updatedProcs, updatedMaster) => {
                setProcedures(updatedProcs);
                setMasterData(updatedMaster);
              }}
            />
          ) : null}
        </main>

        <footer className="border-t border-slate-200/80 bg-[#F7F5EE]/90 py-5 px-6 text-center text-xs text-slate-500">
          Hospital Infantil Los Ángeles · Gestión de Notas Técnicas Quirúrgicas Anexo 2
        </footer>
      </div>
    </div>
  );
}
