import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { buildInitialMasterData, buildInitialProcedures } from './src/data/seedData.ts';
import type {
  MasterDataState,
  MasterFarmaciaItem,
  MasterTHItem,
  ProcedureNotaTecnica,
  UserRole,
} from './src/types/hila.ts';
import {
  applyFarmaciaMasterUpdate,
  applyTHMasterUpdate,
  normalizeCode,
} from './src/utils/calculations.ts';

dotenv.config();

const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'hila_store.json');
const SECRET_PATH = path.resolve(DATA_DIR, '.session_secret');

function resolveSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16) {
    return process.env.SESSION_SECRET.trim();
  }
  try {
    if (fs.existsSync(SECRET_PATH)) {
      const existing = fs.readFileSync(SECRET_PATH, 'utf8').trim();
      if (existing.length >= 32) return existing;
    }
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(SECRET_PATH, generated, 'utf8');
    return generated;
  } catch {
    return crypto.randomBytes(32).toString('hex');
  }
}

const SESSION_SECRET = resolveSessionSecret();

// Precomputed salted scrypt hashes (no plaintext credentials in source)
const ADMIN_USER = 'AdminCr';
const ADMIN_SALT = 'hila_sa_2025_salt';
const ADMIN_HASH_HEX =
  '0fffd652bd8a5549495f0f40bddd77c6ad9fa37a4faf7b248b67a72a3488b2796c2d27e4f7043084692efd898ef7935cc432978d656bae188e0cfc6d79141778';

const VIEWER_USER = 'seguridad1';
const VIEWER_SALT = 'hila_vw_2025_salt';
const VIEWER_HASH_HEX =
  'd48c7c39c7f7f3c8698c7fb4156a30ef7d5b56b538ab9b60f005cd27c637265244f1bdcb9e77790023431ffd137ce50e520d251b6fe7169e34fe0f9c608bbc90';

function sanitizeUsername(raw: string): string {
  return raw.replace(/[\s\u00A0\u200B-\u200D\uFEFF]+/g, '').trim();
}

function sanitizePassword(raw: string): string {
  return raw.replace(/[\u200B-\u200D\uFEFF\u00A0]/g, '').trim();
}

function verifyScrypt(input: string, salt: string, expectedHex: string): boolean {
  const derived = crypto.scryptSync(input, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function verifyAdminCredentials(username: string, password: string): boolean {
  if (sanitizeUsername(username).toLowerCase() !== ADMIN_USER.toLowerCase()) return false;
  return verifyScrypt(sanitizePassword(password), ADMIN_SALT, ADMIN_HASH_HEX);
}

function verifyViewerCredentials(username: string, password: string): boolean {
  if (sanitizeUsername(username).toLowerCase() !== VIEWER_USER.toLowerCase()) return false;
  return verifyScrypt(sanitizePassword(password), VIEWER_SALT, VIEWER_HASH_HEX);
}

interface TokenPayload {
  username: string;
  role: UserRole;
  displayName: string;
  exp: number;
}

function signToken(payload: TokenPayload): string {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('hex');
  return `${data}.${sig}`;
}

function verifyToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('hex');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8')) as TokenPayload;
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

interface StoreData {
  procedures: ProcedureNotaTecnica[];
  masterData: MasterDataState;
}

function loadStore(): StoreData {
  if (STORE_PATH.startsWith(DATA_DIR + path.sep) && fs.existsSync(STORE_PATH)) {
    try {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as StoreData;
      if (Array.isArray(parsed.procedures) && parsed.masterData) {
        return parsed;
      }
    } catch {
      // Fallback to seed if corrupted
    }
  }
  return {
    procedures: buildInitialProcedures(),
    masterData: buildInitialMasterData(),
  };
}

function saveStore(store: StoreData) {
  if (!STORE_PATH.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Ruta de almacenamiento inválida');
  }
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
}

let appStore: StoreData = loadStore();

interface AuthedRequest extends Request {
  user?: TokenPayload;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    res.status(401).json({ error: 'Sesión no autenticada.' });
    return;
  }
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Token inválido o expirado.' });
    return;
  }
  req.user = payload;
  next();
}

function requireSuperAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.user || req.user.role !== 'superadmin') {
    res.status(403).json({
      error: 'Acceso restringido: esta sección requiere privilegios de Super Administrador.',
    });
    return;
  }
  next();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  // Auth routes
  app.post('/api/auth/login', (req: Request, res: Response) => {
    const username = typeof req.body?.username === 'string' ? req.body.username : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (verifyAdminCredentials(username, password)) {
      const payload: TokenPayload = {
        username: ADMIN_USER,
        role: 'superadmin',
        displayName: 'Super Administrador HILA',
        exp: Date.now() + 12 * 60 * 60 * 1000,
      };
      res.json({
        token: signToken(payload),
        user: {
          username: payload.username,
          role: payload.role,
          displayName: payload.displayName,
        },
      });
      return;
    }

    if (verifyViewerCredentials(username, password)) {
      const payload: TokenPayload = {
        username: VIEWER_USER,
        role: 'viewer',
        displayName: 'Usuario Visualización HILA',
        exp: Date.now() + 12 * 60 * 60 * 1000,
      };
      res.json({
        token: signToken(payload),
        user: {
          username: payload.username,
          role: payload.role,
          displayName: payload.displayName,
        },
      });
      return;
    }

    res.status(401).json({ error: 'Credenciales incorrectas. Verifique usuario y clave.' });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res: Response) => {
    res.json({
      user: {
        username: req.user!.username,
        role: req.user!.role,
        displayName: req.user!.displayName,
      },
    });
  });

  // Procedures read route (accessible to both superadmin and viewer)
  app.get('/api/procedures', requireAuth, (_req: AuthedRequest, res: Response) => {
    res.json({
      procedures: appStore.procedures,
      lastSyncTH: appStore.masterData.lastSyncTH,
      lastSyncFarmacia: appStore.masterData.lastSyncFarmacia,
    });
  });

  // Master data routes (SUPERADMIN ONLY)
  app.get('/api/master-data', requireAuth, requireSuperAdmin, (_req: AuthedRequest, res: Response) => {
    res.json(appStore.masterData);
  });

  app.post('/api/master-data/upload-th', requireAuth, requireSuperAdmin, (req: AuthedRequest, res: Response) => {
    const items = req.body?.items as MasterTHItem[] | undefined;
    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: 'El archivo TH- no contiene registros válidos.' });
      return;
    }

    const existingTH = new Map(
      appStore.masterData.talentoHumano.map((t) => [t.cargo.trim().toUpperCase(), t])
    );

    const sanitized: MasterTHItem[] = items
      .filter((it) => typeof it.cargo === 'string' && it.cargo.trim().length > 0)
      .map((it, idx) => {
        const cargo = it.cargo.trim();
        const prev = existingTH.get(cargo.toUpperCase());
        const valorUnidad = Number(it.valorUnidad) || 0;
        const horasAgendadas = Number(it.horasAgendadas) || prev?.horasAgendadas || 192;
        return {
          ...prev,
          ...it,
          id: String(it.id || prev?.id || `th-${idx + 1}`),
          cargo,
          unidad: String(it.unidad || prev?.unidad || 'Mensual').trim(),
          valorUnidad,
          horasAgendadas,
          valorMinuto: horasAgendadas > 0 ? valorUnidad / (horasAgendadas * 60) : 0,
          updatedAt: new Date().toISOString(),
        };
      });

    const { updatedProcedures, alerts } = applyTHMasterUpdate(appStore.procedures, sanitized);
    const otherAlerts = appStore.masterData.alerts.filter((a) => a.source !== 'TH-');

    appStore = {
      procedures: updatedProcedures,
      masterData: {
        ...appStore.masterData,
        talentoHumano: sanitized,
        alerts: [...alerts, ...otherAlerts],
        lastSyncTH: new Date().toISOString(),
      },
    };
    saveStore(appStore);

    res.json({
      procedures: appStore.procedures,
      masterData: appStore.masterData,
      alertsCount: alerts.length,
    });
  });

  app.post('/api/master-data/upload-farmacia', requireAuth, requireSuperAdmin, (req: AuthedRequest, res: Response) => {
    const items = req.body?.items as MasterFarmaciaItem[] | undefined;
    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: 'El archivo P_FARMACIA no contiene registros válidos.' });
      return;
    }

    const existingMeta = new Map(
      appStore.masterData.farmacia.map((f) => [normalizeCode(f.codigo), f])
    );

    const sanitized: MasterFarmaciaItem[] = items
      .filter((it) => typeof it.descripcion === 'string' || typeof it.codigo === 'string')
      .map((it) => {
        const codeKey = normalizeCode(it.codigo);
        const prev = codeKey ? existingMeta.get(codeKey) : undefined;
        const hasCustomPres = it.presentacion && it.presentacion !== 'UNIDAD';
        const hasCustomCant = Number(it.cantidadDespacho) > 1;
        const hasCustomUni = it.unidadMedida && it.unidadMedida !== 'unidad';
        return {
          codigo: String(it.codigo || '').trim(),
          descripcion: String(it.descripcion || '').trim(),
          grupo: String(it.grupo || prev?.grupo || 'MEDICAMENTOS').trim(),
          presentacion: hasCustomPres
            ? String(it.presentacion).trim()
            : prev?.presentacion || 'UNIDAD',
          cantidadDespacho: hasCustomCant
            ? Number(it.cantidadDespacho)
            : prev?.cantidadDespacho || Number(it.cantidadDespacho) || 1,
          unidadMedida: hasCustomUni
            ? String(it.unidadMedida).trim()
            : prev?.unidadMedida || 'unidad',
          valorPresentacion: Number(it.valorPresentacion) || 0,
          updatedAt: new Date().toISOString(),
        };
      });

    const { updatedProcedures, alerts } = applyFarmaciaMasterUpdate(appStore.procedures, sanitized);
    const otherAlerts = appStore.masterData.alerts.filter((a) => a.source !== 'P_FARMACIA');

    appStore = {
      procedures: updatedProcedures,
      masterData: {
        ...appStore.masterData,
        farmacia: sanitized,
        alerts: [...alerts, ...otherAlerts],
        lastSyncFarmacia: new Date().toISOString(),
      },
    };
    saveStore(appStore);

    res.json({
      procedures: appStore.procedures,
      masterData: appStore.masterData,
      alertsCount: alerts.length,
    });
  });

  app.put('/api/master-data/th/:id', requireAuth, requireSuperAdmin, (req: AuthedRequest, res: Response) => {
    const id = req.params.id;
    const valorUnidad = Number(req.body?.valorUnidad);
    const horasAgendadas = Number(req.body?.horasAgendadas);

    if (!Number.isFinite(valorUnidad) || valorUnidad < 0) {
      res.status(400).json({ error: 'Valor unidad inválido.' });
      return;
    }

    const updatedCatalog = appStore.masterData.talentoHumano.map((item) => {
      if (item.id !== id) return item;
      const hrs = Number.isFinite(horasAgendadas) && horasAgendadas > 0 ? horasAgendadas : item.horasAgendadas;
      return {
        ...item,
        valorUnidad,
        horasAgendadas: hrs,
        valorMinuto: hrs > 0 ? valorUnidad / (hrs * 60) : 0,
        updatedAt: new Date().toISOString(),
      };
    });

    const { updatedProcedures, alerts } = applyTHMasterUpdate(appStore.procedures, updatedCatalog);
    const otherAlerts = appStore.masterData.alerts.filter((a) => a.source !== 'TH-');

    appStore = {
      procedures: updatedProcedures,
      masterData: {
        ...appStore.masterData,
        talentoHumano: updatedCatalog,
        alerts: [...alerts, ...otherAlerts],
        lastSyncTH: new Date().toISOString(),
      },
    };
    saveStore(appStore);

    res.json({ procedures: appStore.procedures, masterData: appStore.masterData });
  });

  app.put('/api/master-data/farmacia/:codigo', requireAuth, requireSuperAdmin, (req: AuthedRequest, res: Response) => {
    const codigo = normalizeCode(req.params.codigo);
    const valorPresentacion = Number(req.body?.valorPresentacion);

    if (!Number.isFinite(valorPresentacion) || valorPresentacion < 0) {
      res.status(400).json({ error: 'Valor de presentación inválido.' });
      return;
    }

    const updatedCatalog = appStore.masterData.farmacia.map((item) =>
      normalizeCode(item.codigo) === codigo
        ? { ...item, valorPresentacion, updatedAt: new Date().toISOString() }
        : item
    );

    const { updatedProcedures, alerts } = applyFarmaciaMasterUpdate(appStore.procedures, updatedCatalog);
    const otherAlerts = appStore.masterData.alerts.filter((a) => a.source !== 'P_FARMACIA');

    appStore = {
      procedures: updatedProcedures,
      masterData: {
        ...appStore.masterData,
        farmacia: updatedCatalog,
        alerts: [...alerts, ...otherAlerts],
        lastSyncFarmacia: new Date().toISOString(),
      },
    };
    saveStore(appStore);

    res.json({ procedures: appStore.procedures, masterData: appStore.masterData });
  });

  app.post('/api/procedures/reset', requireAuth, requireSuperAdmin, (_req: AuthedRequest, res: Response) => {
    appStore = {
      procedures: buildInitialProcedures(),
      masterData: buildInitialMasterData(),
    };
    saveStore(appStore);
    res.json({ procedures: appStore.procedures, masterData: appStore.masterData });
  });

  app.post('/api/master-data/hydrate', requireAuth, requireSuperAdmin, (req: AuthedRequest, res: Response) => {
    const procedures = req.body?.procedures as ProcedureNotaTecnica[] | undefined;
    const masterData = req.body?.masterData as MasterDataState | undefined;
    if (!Array.isArray(procedures) || procedures.length === 0 || !masterData) {
      res.status(400).json({ error: 'Datos de sincronización inválidos.' });
      return;
    }
    appStore = { procedures, masterData };
    saveStore(appStore);
    res.json({ ok: true });
  });

  // Vite or static serving
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`HILA Notas Técnicas server running on http://localhost:${PORT}`);
  });
}

startServer();
