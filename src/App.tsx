import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { useCallback, useEffect, useRef, useState } from 'react';
import { DashboardView } from './components/DashboardView';
import { HomeMenuView } from './components/HomeMenuView';
import { LoginView } from './components/LoginView';
import { MasterDataAdminView } from './components/MasterDataAdminView';
import { ProcedureDetailView } from './components/ProcedureDetailView';
import { ProceduresView } from './components/ProceduresView';
import { ActiveTab, SidebarNav } from './components/SidebarNav';
import { WatermarkBackground } from './components/WatermarkBackground';
import { auth, googleProvider } from './firebase';
import {
  ensureFirebaseUserDocs,
  hasFirestoreSeededData,
  loadMasterDataFromFirestore,
  loadProceduresFromFirestore,
  persistFullStateToFirestore,
  subscribeProceduresFromFirestore,
} from './services/firestoreSync';
import { MasterDataState, ProcedureNotaTecnica, UserSession } from './types/hila';

export default function App() {
  const [session, setSession] = useState<UserSession | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isCloudAdmin, setIsCloudAdmin] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [procedures, setProcedures] = useState<ProcedureNotaTecnica[]>([]);
  const [masterData, setMasterData] = useState<MasterDataState | null>(null);
  const masterDataRef = useRef<MasterDataState | null>(null);
  masterDataRef.current = masterData;
  const [selectedProcedureId, setSelectedProcedureId] = useState<string | null>(null);
  const [loadingData, setLoadingData] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      setFirebaseUser(fbUser);
      setIsAuthReady(true);
      if (!fbUser) {
        setIsCloudAdmin(false);
      }
    });
    return () => unsubscribe();
  }, []);

  const handleLogout = useCallback(() => {
    setSession(null);
    setProcedures([]);
    setMasterData(null);
    setSelectedProcedureId(null);
    setActiveTab('home');
  }, []);

  const handleConnectCloud = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error('Error conectando cuenta Google con Firebase:', err);
    }
  }, []);

  const handleDisconnectCloud = useCallback(async () => {
    try {
      await signOut(auth);
      setIsCloudAdmin(false);
    } catch (err) {
      console.error('Error cerrando vínculo Google Firebase:', err);
    }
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
        let serverProcs: ProcedureNotaTecnica[] = [];
        if (procRes.ok) {
          const data = await procRes.json();
          serverProcs = data.procedures || [];
          setProcedures(serverProcs);
        }

        let serverMaster: MasterDataState | null = null;
        if (user.role === 'superadmin') {
          const masterRes = await fetch('/api/master-data', { headers });
          if (masterRes.status === 401) {
            handleLogout();
            return;
          }
          if (masterRes.ok) {
            serverMaster = (await masterRes.json()) as MasterDataState;
            setMasterData(serverMaster);
          }
        } else {
          setMasterData(null);
        }

        if (isAuthReady && firebaseUser) {
          try {
            const { isCloudAdmin: cloudAdmin } = await ensureFirebaseUserDocs(firebaseUser);
            setIsCloudAdmin(cloudAdmin);

            if (user.role === 'superadmin' && cloudAdmin) {
              const alreadySeeded = await hasFirestoreSeededData();
              if (!alreadySeeded && serverProcs.length > 0 && serverMaster) {
                await persistFullStateToFirestore(firebaseUser, serverProcs, serverMaster);
              } else if (alreadySeeded) {
                const [cloudProcs, cloudMaster] = await Promise.all([
                  loadProceduresFromFirestore(),
                  loadMasterDataFromFirestore(),
                ]);
                if (cloudProcs.length > 0) {
                  setProcedures(cloudProcs);
                }
                if (cloudMaster) {
                  setMasterData(cloudMaster);
                }
                if (cloudProcs.length > 0 && cloudMaster) {
                  await fetch('/api/master-data/hydrate', {
                    method: 'POST',
                    headers: {
                      'Content-Type': 'application/json',
                      Authorization: `Bearer ${user.token}`,
                    },
                    body: JSON.stringify({ procedures: cloudProcs, masterData: cloudMaster }),
                  }).catch(() => {});
                }
              }
            }
          } catch (cloudErr) {
            console.error('Error sincronizando con Firestore:', cloudErr);
          }
        }
      } finally {
        setLoadingData(false);
      }
    },
    [firebaseUser, isAuthReady, handleLogout]
  );

  useEffect(() => {
    if (session && isAuthReady) {
      loadWorkspaceData(session);
    }
  }, [session, isAuthReady, loadWorkspaceData]);

  // Real-time Firestore listener only when authenticated in both HILA & Firebase Auth
  useEffect(() => {
    if (!session || !isAuthReady || !firebaseUser) return;
    const unsubscribe = subscribeProceduresFromFirestore(
      (cloudProcedures) => {
        setProcedures(cloudProcedures);
        if (session.role === 'superadmin' && isCloudAdmin && masterDataRef.current) {
          void fetch('/api/master-data/hydrate', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${session.token}`,
            },
            body: JSON.stringify({
              procedures: cloudProcedures,
              masterData: masterDataRef.current,
            }),
          }).catch(() => {});
        }
      },
      (err) => {
        console.error('Firestore listener error:', err);
      }
    );
    return () => unsubscribe();
  }, [session, isAuthReady, firebaseUser, isCloudAdmin]);

  const handleLoginSuccess = (user: UserSession) => {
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
        cloudEmail={firebaseUser?.email || null}
        onConnectCloud={handleConnectCloud}
        onDisconnectCloud={handleDisconnectCloud}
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
              firebaseUser={firebaseUser}
              isCloudAdmin={isCloudAdmin}
              onConnectCloud={handleConnectCloud}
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
