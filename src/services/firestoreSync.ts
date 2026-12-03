import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  setDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  CrossMatchAlert,
  MasterDataState,
  MasterFarmaciaItem,
  MasterTHItem,
  ProcedureNotaTecnica,
} from '../types/hila';

const BOOTSTRAP_ADMIN_EMAIL = 'proyectos@hinfantil.org';
const FARMACIA_CHUNK_SIZE = 250;
const ALERTS_CHUNK_SIZE = 200;

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

function timestampToIso(val: unknown, fallback?: string): string {
  if (val && typeof val === 'object' && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof val === 'string' && val.length > 0) return val;
  return fallback || new Date().toISOString();
}

function chunkArray<T>(arr: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
}

async function commitBatchedWrites(
  operations: Array<{
    type: 'set' | 'delete';
    path: string;
    ref: ReturnType<typeof doc>;
    data?: Record<string, unknown>;
  }>
) {
  const BATCH_LIMIT = 400;
  for (let i = 0; i < operations.length; i += BATCH_LIMIT) {
    const slice = operations.slice(i, i + BATCH_LIMIT);
    const batch = writeBatch(db);
    for (const op of slice) {
      if (op.type === 'set' && op.data) {
        batch.set(op.ref, op.data);
      } else if (op.type === 'delete') {
        batch.delete(op.ref);
      }
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, slice[0]?.path || null);
    }
  }
}

function toFirestoreProcedure(proc: ProcedureNotaTecnica, uid: string): Record<string, unknown> {
  const clean = stripUndefinedDeep(proc);
  const payload: Record<string, unknown> = {
    id: clean.id,
    numero: Math.round(Number(clean.numero) || 1),
    esNuevo: Boolean(clean.esNuevo),
    cup: clean.cup,
    nombre: clean.nombre,
    capituloCup: clean.capituloCup,
    capituloCorto: clean.capituloCorto,
    categoria: clean.categoria,
    tiempoCirujano: Number(clean.tiempoCirujano) || 0,
    tiempoAnestesiologo: Number(clean.tiempoAnestesiologo) || 0,
    talentoHumano: clean.talentoHumano || [],
    prequirurgicoLabs: clean.prequirurgicoLabs || [],
    valoracion: clean.valoracion || [],
    transoperatorioInsumos: clean.transoperatorioInsumos || [],
    oxigeno: clean.oxigeno || [],
    estancias: clean.estancias || [],
    postquirurgicoLabs: clean.postquirurgicoLabs || [],
    postquirurgicoInsumos: clean.postquirurgicoInsumos || [],
    otros: clean.otros || [],
    dispositivosTecnologicos: clean.dispositivosTecnologicos || [],
    inclusionesTecnologicas: clean.inclusionesTecnologicas || '',
    pctIndirecto: Number(clean.pctIndirecto) || 0,
    pctAdminDispositivos: Number(clean.pctAdminDispositivos) || 0,
    pctUtilidad: Number(clean.pctUtilidad) || 0,
    valorKitTrocar: Number(clean.valorKitTrocar) || 0,
    valorMateriales: Number(clean.valorMateriales) || 0,
    totalTalentoHumano: Number(clean.totalTalentoHumano) || 0,
    totalPrequirurgicoLabs: Number(clean.totalPrequirurgicoLabs) || 0,
    totalValoracion: Number(clean.totalValoracion) || 0,
    totalTransoperatorio: Number(clean.totalTransoperatorio) || 0,
    totalEstancias: Number(clean.totalEstancias) || 0,
    totalPostquirurgicoLabs: Number(clean.totalPostquirurgicoLabs) || 0,
    totalPostquirurgicoInsumos: Number(clean.totalPostquirurgicoInsumos) || 0,
    totalOtros: Number(clean.totalOtros) || 0,
    totalCostosDirectos: Number(clean.totalCostosDirectos) || 0,
    valorCostoAdmInterno: Number(clean.valorCostoAdmInterno) || 0,
    costoTotalInternoHila: Number(clean.costoTotalInternoHila) || 0,
    totalDispositivosTecnologicos: Number(clean.totalDispositivosTecnologicos) || 0,
    valorCostoAdmDispositivos: Number(clean.valorCostoAdmDispositivos) || 0,
    costoTotalDispositivosTecnologicos: Number(clean.costoTotalDispositivosTecnologicos) || 0,
    costoTotalProyecto: Number(clean.costoTotalProyecto) || 0,
    valorUtilidad: Number(clean.valorUtilidad) || 0,
    valorFinalVentaProyecto: Number(clean.valorFinalVentaProyecto) || 0,
    valorTotalSinMateriales: Number(clean.valorTotalSinMateriales) || 0,
    valorPaqueteHila: clean.valorPaqueteHila,
    referenciaMercado: clean.referenciaMercado,
    seccionesTexto: clean.seccionesTexto,
    alertCount: Math.max(0, Math.round(Number(clean.alertCount) || 0)),
    warningCount: Math.max(0, Math.round(Number(clean.warningCount) || 0)),
    updatedByUid: uid,
    updatedAt: serverTimestamp(),
  };
  if (clean.variant) {
    payload.variant = clean.variant;
  }
  if (clean.lastUpdatedAt) {
    payload.lastUpdatedAt = clean.lastUpdatedAt;
  }
  return payload;
}

function fromFirestoreProcedure(raw: Record<string, unknown>): ProcedureNotaTecnica {
  const { updatedByUid: _u, updatedAt, ...rest } = raw;
  return {
    ...(rest as unknown as ProcedureNotaTecnica),
    lastUpdatedAt: timestampToIso(updatedAt, rest.lastUpdatedAt as string | undefined),
  };
}

function toFirestoreTH(item: MasterTHItem, uid: string): Record<string, unknown> {
  const clean = stripUndefinedDeep(item);
  const { updatedAt: _oldTs, ...rest } = clean;
  return {
    ...rest,
    valorUnidad: Number(clean.valorUnidad) || 0,
    horasAgendadas: Number(clean.horasAgendadas) || 0,
    valorMinuto: Number(clean.valorMinuto) || 0,
    updatedByUid: uid,
    updatedAt: serverTimestamp(),
  };
}

function fromFirestoreTH(raw: Record<string, unknown>): MasterTHItem {
  const { updatedByUid: _u, updatedAt, ...rest } = raw;
  return {
    ...(rest as unknown as MasterTHItem),
    updatedAt: timestampToIso(updatedAt),
  };
}

export async function ensureFirebaseUserDocs(fbUser: User): Promise<{ isCloudAdmin: boolean }> {
  const email = fbUser.email || '';
  const isBootstrapAdmin =
    email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL && fbUser.emailVerified === true;

  let hasAdminDoc = false;
  const adminPath = `admins/${fbUser.uid}`;
  try {
    const adminSnap = await getDoc(doc(db, 'admins', fbUser.uid));
    hasAdminDoc = adminSnap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, adminPath);
  }

  const isCloudAdmin = isBootstrapAdmin || hasAdminDoc;

  const publicPath = `users/${fbUser.uid}/public/profile`;
  try {
    const existingPub = await getDoc(doc(db, 'users', fbUser.uid, 'public', 'profile'));
    const existingRole = existingPub.exists() ? existingPub.data()?.role : undefined;
    const role = isCloudAdmin ? 'superadmin' : existingRole === 'superadmin' ? 'superadmin' : 'viewer';
    await setDoc(
      doc(db, 'users', fbUser.uid, 'public', 'profile'),
      {
        uid: fbUser.uid,
        displayName: (fbUser.displayName || email || 'Usuario HILA').slice(0, 120),
        role,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, publicPath);
  }

  const privatePath = `users/${fbUser.uid}/private/info`;
  try {
    await setDoc(
      doc(db, 'users', fbUser.uid, 'private', 'info'),
      {
        uid: fbUser.uid,
        email: email.slice(0, 254),
        emailVerified: Boolean(fbUser.emailVerified),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, privatePath);
  }

  return { isCloudAdmin };
}

export async function hasFirestoreSeededData(): Promise<boolean> {
  const metaPath = 'master_meta/state';
  try {
    const snap = await getDoc(doc(db, 'master_meta', 'state'));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, metaPath);
  }
}

export async function persistFullStateToFirestore(
  fbUser: User,
  procedures: ProcedureNotaTecnica[],
  masterData: MasterDataState
): Promise<void> {
  const uid = fbUser.uid;
  const ops: Array<{
    type: 'set' | 'delete';
    path: string;
    ref: ReturnType<typeof doc>;
    data?: Record<string, unknown>;
  }> = [];

  for (const proc of procedures) {
    ops.push({
      type: 'set',
      path: `procedures/${proc.id}`,
      ref: doc(db, 'procedures', proc.id),
      data: toFirestoreProcedure(proc, uid),
    });
  }

  // Delete stale procedures if fewer than before
  try {
    const existingProcs = await getDocs(collection(db, 'procedures'));
    const nextIds = new Set(procedures.map((p) => p.id));
    for (const d of existingProcs.docs) {
      if (!nextIds.has(d.id)) {
        ops.push({
          type: 'delete',
          path: `procedures/${d.id}`,
          ref: doc(db, 'procedures', d.id),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'procedures');
  }

  // Master TH
  for (const th of masterData.talentoHumano) {
    ops.push({
      type: 'set',
      path: `master_th/${th.id}`,
      ref: doc(db, 'master_th', th.id),
      data: toFirestoreTH(th, uid),
    });
  }

  try {
    const existingTH = await getDocs(collection(db, 'master_th'));
    const nextTHIds = new Set(masterData.talentoHumano.map((t) => t.id));
    for (const d of existingTH.docs) {
      if (!nextTHIds.has(d.id)) {
        ops.push({
          type: 'delete',
          path: `master_th/${d.id}`,
          ref: doc(db, 'master_th', d.id),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'master_th');
  }

  // Master Farmacia Chunks
  const farmChunks = chunkArray(masterData.farmacia, FARMACIA_CHUNK_SIZE);
  farmChunks.forEach((items, idx) => {
    const chunkId = `chunk_${idx}`;
    ops.push({
      type: 'set',
      path: `master_farmacia_chunks/${chunkId}`,
      ref: doc(db, 'master_farmacia_chunks', chunkId),
      data: {
        chunkIndex: idx,
        items: stripUndefinedDeep(items),
        updatedByUid: uid,
        updatedAt: serverTimestamp(),
      },
    });
  });

  try {
    const existingFarm = await getDocs(collection(db, 'master_farmacia_chunks'));
    for (const d of existingFarm.docs) {
      const idx = Number(d.data()?.chunkIndex);
      if (!Number.isInteger(idx) || idx >= farmChunks.length) {
        ops.push({
          type: 'delete',
          path: `master_farmacia_chunks/${d.id}`,
          ref: doc(db, 'master_farmacia_chunks', d.id),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'master_farmacia_chunks');
  }

  // Master Alerts Chunks
  const alertChunks = chunkArray(masterData.alerts, ALERTS_CHUNK_SIZE);
  alertChunks.forEach((items, idx) => {
    const chunkId = `chunk_${idx}`;
    ops.push({
      type: 'set',
      path: `master_alerts_chunks/${chunkId}`,
      ref: doc(db, 'master_alerts_chunks', chunkId),
      data: {
        chunkIndex: idx,
        items: stripUndefinedDeep(items),
        updatedByUid: uid,
        updatedAt: serverTimestamp(),
      },
    });
  });

  try {
    const existingAlerts = await getDocs(collection(db, 'master_alerts_chunks'));
    for (const d of existingAlerts.docs) {
      const idx = Number(d.data()?.chunkIndex);
      if (!Number.isInteger(idx) || idx >= alertChunks.length) {
        ops.push({
          type: 'delete',
          path: `master_alerts_chunks/${d.id}`,
          ref: doc(db, 'master_alerts_chunks', d.id),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'master_alerts_chunks');
  }

  // Meta State
  ops.push({
    type: 'set',
    path: 'master_meta/state',
    ref: doc(db, 'master_meta', 'state'),
    data: {
      lastSyncTH: masterData.lastSyncTH ?? null,
      lastSyncFarmacia: masterData.lastSyncFarmacia ?? null,
      farmaciaChunkCount: farmChunks.length,
      alertsChunkCount: alertChunks.length,
      proceduresCount: procedures.length,
      updatedByUid: uid,
      updatedAt: serverTimestamp(),
    },
  });

  await commitBatchedWrites(ops);
}

export async function persistTHUpdateToFirestore(
  fbUser: User,
  talentoHumano: MasterTHItem[],
  procedures: ProcedureNotaTecnica[],
  alerts: CrossMatchAlert[],
  lastSyncTH: string | null,
  lastSyncFarmacia: string | null,
  farmaciaChunkCount: number
): Promise<void> {
  const uid = fbUser.uid;
  const ops: Array<{
    type: 'set' | 'delete';
    path: string;
    ref: ReturnType<typeof doc>;
    data?: Record<string, unknown>;
  }> = [];

  for (const th of talentoHumano) {
    ops.push({
      type: 'set',
      path: `master_th/${th.id}`,
      ref: doc(db, 'master_th', th.id),
      data: toFirestoreTH(th, uid),
    });
  }

  for (const proc of procedures) {
    ops.push({
      type: 'set',
      path: `procedures/${proc.id}`,
      ref: doc(db, 'procedures', proc.id),
      data: toFirestoreProcedure(proc, uid),
    });
  }

  const alertChunks = chunkArray(alerts, ALERTS_CHUNK_SIZE);
  alertChunks.forEach((items, idx) => {
    const chunkId = `chunk_${idx}`;
    ops.push({
      type: 'set',
      path: `master_alerts_chunks/${chunkId}`,
      ref: doc(db, 'master_alerts_chunks', chunkId),
      data: {
        chunkIndex: idx,
        items: stripUndefinedDeep(items),
        updatedByUid: uid,
        updatedAt: serverTimestamp(),
      },
    });
  });

  try {
    const existingAlerts = await getDocs(collection(db, 'master_alerts_chunks'));
    for (const d of existingAlerts.docs) {
      const idx = Number(d.data()?.chunkIndex);
      if (!Number.isInteger(idx) || idx >= alertChunks.length) {
        ops.push({
          type: 'delete',
          path: `master_alerts_chunks/${d.id}`,
          ref: doc(db, 'master_alerts_chunks', d.id),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'master_alerts_chunks');
  }

  ops.push({
    type: 'set',
    path: 'master_meta/state',
    ref: doc(db, 'master_meta', 'state'),
    data: {
      lastSyncTH: lastSyncTH ?? null,
      lastSyncFarmacia: lastSyncFarmacia ?? null,
      farmaciaChunkCount,
      alertsChunkCount: alertChunks.length,
      proceduresCount: procedures.length,
      updatedByUid: uid,
      updatedAt: serverTimestamp(),
    },
  });

  await commitBatchedWrites(ops);
}

export async function persistFarmaciaUpdateToFirestore(
  fbUser: User,
  farmacia: MasterFarmaciaItem[],
  procedures: ProcedureNotaTecnica[],
  alerts: CrossMatchAlert[],
  lastSyncTH: string | null,
  lastSyncFarmacia: string | null
): Promise<void> {
  const uid = fbUser.uid;
  const ops: Array<{
    type: 'set' | 'delete';
    path: string;
    ref: ReturnType<typeof doc>;
    data?: Record<string, unknown>;
  }> = [];

  const farmChunks = chunkArray(farmacia, FARMACIA_CHUNK_SIZE);
  farmChunks.forEach((items, idx) => {
    const chunkId = `chunk_${idx}`;
    ops.push({
      type: 'set',
      path: `master_farmacia_chunks/${chunkId}`,
      ref: doc(db, 'master_farmacia_chunks', chunkId),
      data: {
        chunkIndex: idx,
        items: stripUndefinedDeep(items),
        updatedByUid: uid,
        updatedAt: serverTimestamp(),
      },
    });
  });

  try {
    const existingFarm = await getDocs(collection(db, 'master_farmacia_chunks'));
    for (const d of existingFarm.docs) {
      const idx = Number(d.data()?.chunkIndex);
      if (!Number.isInteger(idx) || idx >= farmChunks.length) {
        ops.push({
          type: 'delete',
          path: `master_farmacia_chunks/${d.id}`,
          ref: doc(db, 'master_farmacia_chunks', d.id),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'master_farmacia_chunks');
  }

  for (const proc of procedures) {
    ops.push({
      type: 'set',
      path: `procedures/${proc.id}`,
      ref: doc(db, 'procedures', proc.id),
      data: toFirestoreProcedure(proc, uid),
    });
  }

  const alertChunks = chunkArray(alerts, ALERTS_CHUNK_SIZE);
  alertChunks.forEach((items, idx) => {
    const chunkId = `chunk_${idx}`;
    ops.push({
      type: 'set',
      path: `master_alerts_chunks/${chunkId}`,
      ref: doc(db, 'master_alerts_chunks', chunkId),
      data: {
        chunkIndex: idx,
        items: stripUndefinedDeep(items),
        updatedByUid: uid,
        updatedAt: serverTimestamp(),
      },
    });
  });

  try {
    const existingAlerts = await getDocs(collection(db, 'master_alerts_chunks'));
    for (const d of existingAlerts.docs) {
      const idx = Number(d.data()?.chunkIndex);
      if (!Number.isInteger(idx) || idx >= alertChunks.length) {
        ops.push({
          type: 'delete',
          path: `master_alerts_chunks/${d.id}`,
          ref: doc(db, 'master_alerts_chunks', d.id),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'master_alerts_chunks');
  }

  ops.push({
    type: 'set',
    path: 'master_meta/state',
    ref: doc(db, 'master_meta', 'state'),
    data: {
      lastSyncTH: lastSyncTH ?? null,
      lastSyncFarmacia: lastSyncFarmacia ?? null,
      farmaciaChunkCount: farmChunks.length,
      alertsChunkCount: alertChunks.length,
      proceduresCount: procedures.length,
      updatedByUid: uid,
      updatedAt: serverTimestamp(),
    },
  });

  await commitBatchedWrites(ops);
}

export async function loadProceduresFromFirestore(): Promise<ProcedureNotaTecnica[]> {
  try {
    const snap = await getDocs(collection(db, 'procedures'));
    return snap.docs
      .map((d) => fromFirestoreProcedure(d.data() as Record<string, unknown>))
      .sort((a, b) => a.numero - b.numero);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'procedures');
  }
}

export function subscribeProceduresFromFirestore(
  onData: (procedures: ProcedureNotaTecnica[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'procedures'),
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => fromFirestoreProcedure(d.data() as Record<string, unknown>))
        .sort((a, b) => a.numero - b.numero);
      if (list.length > 0) {
        onData(list);
      }
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'procedures');
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export async function loadMasterDataFromFirestore(): Promise<MasterDataState | null> {
  let metaData: Record<string, unknown> | null = null;
  try {
    const metaSnap = await getDoc(doc(db, 'master_meta', 'state'));
    if (!metaSnap.exists()) return null;
    metaData = metaSnap.data() as Record<string, unknown>;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'master_meta/state');
  }

  let thItems: MasterTHItem[] = [];
  try {
    const thSnap = await getDocs(collection(db, 'master_th'));
    thItems = thSnap.docs
      .map((d) => fromFirestoreTH(d.data() as Record<string, unknown>))
      .sort((a, b) => {
        const na = Number(a.id.replace(/\D+/g, '')) || 9999;
        const nb = Number(b.id.replace(/\D+/g, '')) || 9999;
        return na - nb;
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'master_th');
  }

  let farmaciaItems: MasterFarmaciaItem[] = [];
  try {
    const farmSnap = await getDocs(collection(db, 'master_farmacia_chunks'));
    const sorted = farmSnap.docs
      .map((d) => d.data() as { chunkIndex: number; items: MasterFarmaciaItem[] })
      .sort((a, b) => a.chunkIndex - b.chunkIndex);
    farmaciaItems = sorted.flatMap((c) => c.items || []);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'master_farmacia_chunks');
  }

  let alertItems: CrossMatchAlert[] = [];
  try {
    const alertSnap = await getDocs(collection(db, 'master_alerts_chunks'));
    const sorted = alertSnap.docs
      .map((d) => d.data() as { chunkIndex: number; items: CrossMatchAlert[] })
      .sort((a, b) => a.chunkIndex - b.chunkIndex);
    alertItems = sorted.flatMap((c) => c.items || []);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'master_alerts_chunks');
  }

  return {
    talentoHumano: thItems,
    farmacia: farmaciaItems,
    alerts: alertItems,
    lastSyncTH: (metaData?.lastSyncTH as string | null) ?? null,
    lastSyncFarmacia: (metaData?.lastSyncFarmacia as string | null) ?? null,
  };
}
