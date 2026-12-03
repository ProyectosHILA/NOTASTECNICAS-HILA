import type {
  CrossMatchAlert,
  CrossMatchStatus,
  MasterFarmaciaItem,
  MasterTHItem,
  ProcedureNotaTecnica,
} from '../types/hila.ts';

export function formatCOP(value: number | undefined | null): string {
  const num = Number(value || 0);
  if (Math.abs(num) < 0.005) return '$ 0,00';
  const sign = num < 0 ? '-' : '';
  const abs = Math.abs(num);
  const formatted = new Intl.NumberFormat('es-CO', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(abs);
  return `${sign}$ ${formatted}`;
}

export function formatCOPCompact(value: number | undefined | null): string {
  const num = Number(value || 0);
  if (Math.abs(num) >= 1_000_000) {
    return `$ ${(num / 1_000_000).toFixed(2).replace('.', ',')} M`;
  }
  if (Math.abs(num) >= 1_000) {
    return `$ ${(num / 1_000).toFixed(0)} K`;
  }
  return formatCOP(num);
}

export function formatPct(decimalValue: number | undefined | null): string {
  const pct = (Number(decimalValue || 0) * 100).toFixed(2).replace('.', ',');
  return `${pct}%`;
}

export function normalizeCode(raw: string | number | undefined | null): string {
  return String(raw ?? '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');
}

export function normalizeText(raw: string | undefined | null): string {
  return String(raw ?? '')
    .trim()
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

export function parseSpanishNumber(val: unknown): number {
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  if (val === null || val === undefined) return 0;
  const raw = String(val).trim();
  if (!raw || raw.toUpperCase() === 'NULL' || raw === '-' || raw === '$-' || raw === '$ -') return 0;
  const hasCurrency = /\$/.test(raw);
  let s = raw.replace(/\$/g, '').replace(/%/g, '').replace(/\s+/g, '');
  if (!s || s === '-') return 0;
  // Handle Colombian/Spanish format: 31.793.299,07 or $ 55.637 or standard 31793299.07
  const hasComma = s.includes(',');
  const hasDot = s.includes('.');
  if (hasComma && hasDot) {
    // Assume dots are thousands and comma is decimal if comma comes after dot
    if (s.lastIndexOf(',') > s.lastIndexOf('.')) {
      s = s.replace(/\./g, '').replace(',', '.');
    } else {
      s = s.replace(/,/g, '');
    }
  } else if (hasComma) {
    s = s.replace(',', '.');
  } else if (hasDot) {
    // Multiple dots or Colombian currency ($ 55.637) with 3-digit grouping after dot
    if ((s.match(/\./g) || []).length > 1 || (hasCurrency && /\.\d{3}$/.test(s))) {
      s = s.replace(/\./g, '');
    }
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
}

export function recalculateProcedure(proc: ProcedureNotaTecnica): ProcedureNotaTecnica {
  // 1. Talento Humano
  const talentoHumano = proc.talentoHumano.map((row) => {
    const isEventHonoraria =
      row.unidad.toUpperCase() === 'EVENTO' &&
      row.horasAgendadas <= 0 &&
      row.valorUnidad <= 0;
    const valorMinuto =
      row.horasAgendadas > 0
        ? row.valorUnidad / (row.horasAgendadas * 60)
        : row.valorMinuto;
    const valorTotal = isEventHonoraria
      ? row.honorariosLiquidador || row.valorTotal || 0
      : valorMinuto * row.duracionMinutos;
    return {
      ...row,
      valorMinuto,
      valorTotal,
    };
  });
  const totalTalentoHumano = talentoHumano.reduce((acc, r) => acc + r.valorTotal, 0);

  // 2. Prequirurgico Labs
  const prequirurgicoLabs = proc.prequirurgicoLabs.map((r) => ({
    ...r,
    valorTotal: r.cantidad * r.valorUnitario,
  }));
  const totalPrequirurgicoLabs = prequirurgicoLabs.reduce((acc, r) => acc + r.valorTotal, 0);

  // 3. Valoracion
  const valoracion = proc.valoracion.map((r) => ({
    ...r,
    valorTotal: r.cantidad * r.valorUnitario,
  }));
  const totalValoracion = valoracion.reduce((acc, r) => acc + r.valorTotal, 0);

  // 4. Transoperatorio Medicamentos e Insumos + Oxigeno
  const transoperatorioInsumos = proc.transoperatorioInsumos.map((r) => {
    const unitCost = r.cantidadDespacho > 0 ? r.valorPresentacion / r.cantidadDespacho : r.valorPresentacion;
    const factor = r.factor ?? 1;
    const valorTotal = unitCost * r.cantidadUtilizada * factor;
    const valorTotalUtilidad = valorTotal * (1 - (r.utilidadPct || 0));
    return {
      ...r,
      valorTotal,
      valorTotalUtilidad,
    };
  });

  const oxigeno = proc.oxigeno.map((r) => {
    const unitPerLiter = r.cantidadDespacho > 0 ? r.valorPresentacion / r.cantidadDespacho : r.valorPresentacion;
    const valorTotalXLitros = unitPerLiter * r.cantidadUtilizada;
    const valorGastoXMin = valorTotalXLitros * r.minutosUtilizados;
    return {
      ...r,
      valorTotalXLitros,
      valorGastoXMin,
    };
  });

  const totalSupplies = transoperatorioInsumos.reduce((acc, r) => acc + r.valorTotalUtilidad, 0);
  const totalOxygen = oxigeno.reduce((acc, r) => acc + r.valorGastoXMin, 0);
  const totalTransoperatorio = totalSupplies + totalOxygen;

  const valorKitTrocar = transoperatorioInsumos
    .filter((r) => r.isTrocarKit)
    .reduce((acc, r) => acc + r.valorTotalUtilidad, 0);

  // 5. Estancias
  const estancias = proc.estancias.map((r) => ({
    ...r,
    valorTotal: r.cantidad * r.valorUnitario,
  }));
  const totalEstancias = estancias.reduce((acc, r) => acc + r.valorTotal, 0);

  // 6. Postquirurgico Labs
  const postquirurgicoLabs = proc.postquirurgicoLabs.map((r) => ({
    ...r,
    valorTotal: r.cantidad * r.valorUnitario,
  }));
  const totalPostquirurgicoLabs = postquirurgicoLabs.reduce((acc, r) => acc + r.valorTotal, 0);

  // 7. Postquirurgico Insumos
  const postquirurgicoInsumos = proc.postquirurgicoInsumos.map((r) => {
    const unitCost = r.cantidadDespacho > 0 ? r.valorPresentacion / r.cantidadDespacho : r.valorPresentacion;
    const valorTotal = unitCost * r.cantidadUtilizada;
    const valorTotalUtilidad = valorTotal * (1 - (r.utilidadPct || 0));
    return {
      ...r,
      valorTotal,
      valorTotalUtilidad,
    };
  });
  const totalPostquirurgicoInsumos = postquirurgicoInsumos.reduce(
    (acc, r) => acc + r.valorTotalUtilidad,
    0
  );

  // 8. Otros
  const otros = proc.otros.map((r) => ({
    ...r,
    valorTotalPaciente: r.cantidad * r.valorUnitario,
  }));
  const totalOtros = otros.reduce((acc, r) => acc + r.valorTotalPaciente, 0);

  // 9. Dispositivos Tecnológicos (2. C.M.)
  const dispositivosTecnologicos = proc.dispositivosTecnologicos.map((r) => {
    const valorUnitarioConIva = r.valorUnitario * (1 + (r.ivaPct || 0));
    const divisor = r.cantidadProm3Anos > 0 ? r.cantidadProm3Anos : 1;
    const valorTotal = (r.cantidad * valorUnitarioConIva) / divisor;
    return {
      ...r,
      valorUnitarioConIva,
      valorTotal,
    };
  });
  const totalDispositivosTecnologicos = dispositivosTecnologicos.reduce(
    (acc, r) => acc + r.valorTotal,
    0
  );

  // 10. Estructura de Costos (3. E.C.)
  const totalCostosDirectos =
    totalTalentoHumano +
    totalPrequirurgicoLabs +
    totalValoracion +
    totalTransoperatorio +
    totalEstancias +
    totalPostquirurgicoLabs +
    totalPostquirurgicoInsumos +
    totalOtros;

  const valorCostoAdmInterno = totalCostosDirectos * proc.pctIndirecto;
  const costoTotalInternoHila = totalCostosDirectos + valorCostoAdmInterno;

  const valorCostoAdmDispositivos = totalDispositivosTecnologicos * proc.pctAdminDispositivos;
  const costoTotalDispositivosTecnologicos =
    totalDispositivosTecnologicos + valorCostoAdmDispositivos;

  const costoTotalProyecto = costoTotalInternoHila + costoTotalDispositivosTecnologicos;
  const valorUtilidad = costoTotalProyecto * proc.pctUtilidad;
  const valorFinalVentaProyecto = costoTotalProyecto + valorUtilidad;

  // Sin materiales = sin dispositivos tecnológicos (2.C.M.)
  const valorTotalSinMateriales = costoTotalInternoHila * (1 + proc.pctUtilidad);

  // Contract comparison updates
  const valorPaqueteHila = {
    ...proc.valorPaqueteHila,
    diferenciaHila: proc.valorPaqueteHila.valorVentaConDescuentos - valorFinalVentaProyecto,
    porcentajeDiferencial:
      valorFinalVentaProyecto > 0 && proc.valorPaqueteHila.valorVentaConDescuentos > 0
        ? (proc.valorPaqueteHila.valorVentaConDescuentos - valorFinalVentaProyecto) /
          valorFinalVentaProyecto
        : 0,
  };

  const referenciaMercado = {
    ...proc.referenciaMercado,
    diferenciaHila: proc.referenciaMercado.valorVentaConDescuentos - valorFinalVentaProyecto,
    porcentajeDiferencial:
      valorFinalVentaProyecto > 0 && proc.referenciaMercado.valorVentaConDescuentos > 0
        ? (proc.referenciaMercado.valorVentaConDescuentos - valorFinalVentaProyecto) /
          valorFinalVentaProyecto
        : 0,
  };

  // Count cross-match alerts & warnings across TH and Transoperatorio
  let alertCount = 0;
  let warningCount = 0;
  for (const r of talentoHumano) {
    if (r.matchStatus === 'error') alertCount++;
    if (r.matchStatus === 'warning') warningCount++;
  }
  for (const r of transoperatorioInsumos) {
    if (r.matchStatus === 'error') alertCount++;
    if (r.matchStatus === 'warning') warningCount++;
  }
  for (const r of oxigeno) {
    if (r.matchStatus === 'error') alertCount++;
    if (r.matchStatus === 'warning') warningCount++;
  }

  // Dynamic variant recalculation (Trocar Reutilizable / Sin Kit)
  let updatedVariant = proc.variant;
  if (proc.variant) {
    const varTransop = Math.max(0, totalTransoperatorio - valorKitTrocar);
    const varDirectos = totalCostosDirectos - valorKitTrocar;
    const varInterno = varDirectos * (1 + proc.pctIndirecto);
    const varDispTotal = proc.variant.totalDispositivosTecnologicos * (1 + proc.pctAdminDispositivos);
    const varFinal = (varInterno + varDispTotal) * (1 + proc.pctUtilidad);
    const varSinMat = varInterno * (1 + proc.pctUtilidad);
    updatedVariant = {
      ...proc.variant,
      totalTransoperatorio: varTransop,
      valorFinalVentaProyecto: varFinal,
      valorTotalSinMateriales: varSinMat,
    };
  }

  return {
    ...proc,
    talentoHumano,
    prequirurgicoLabs,
    valoracion,
    transoperatorioInsumos,
    oxigeno,
    estancias,
    postquirurgicoLabs,
    postquirurgicoInsumos,
    otros,
    dispositivosTecnologicos,
    valorKitTrocar: valorKitTrocar || proc.valorKitTrocar,
    valorMateriales: totalDispositivosTecnologicos,
    totalTalentoHumano,
    totalPrequirurgicoLabs,
    totalValoracion,
    totalTransoperatorio,
    totalEstancias,
    totalPostquirurgicoLabs,
    totalPostquirurgicoInsumos,
    totalOtros,
    totalCostosDirectos,
    valorCostoAdmInterno,
    costoTotalInternoHila,
    totalDispositivosTecnologicos,
    valorCostoAdmDispositivos,
    costoTotalDispositivosTecnologicos,
    costoTotalProyecto,
    valorUtilidad,
    valorFinalVentaProyecto,
    valorTotalSinMateriales,
    valorPaqueteHila,
    referenciaMercado,
    variant: updatedVariant,
    alertCount,
    warningCount,
  };
}

export function applyTHMasterUpdate(
  procedures: ProcedureNotaTecnica[],
  thCatalog: MasterTHItem[]
): { updatedProcedures: ProcedureNotaTecnica[]; alerts: CrossMatchAlert[] } {
  const now = new Date().toISOString();
  const thMap = new Map<string, MasterTHItem>();
  thCatalog.forEach((item) => {
    thMap.set(normalizeText(item.cargo), item);
  });

  const alertTracker = new Map<string, CrossMatchAlert>();

  const updatedProcedures = procedures.map((proc) => {
    if (proc.talentoHumano.length === 0) return proc;

    const updatedTH = proc.talentoHumano.map((row) => {
      if (row.unidad.toUpperCase() === 'EVENTO') {
        return {
          ...row,
          matchStatus: 'ok' as CrossMatchStatus,
          matchMessage: row.nota || 'Liquidación por evento / proveedor',
        };
      }
      const key = normalizeText(row.manoDeObra);
      let match = thMap.get(key);
      let matchStatus: CrossMatchStatus = 'ok';
      let matchMessage = 'Cruce exacto con maestro TH-';

      if (!match) {
        // Try partial fuzzy match
        for (const [k, candidate] of thMap.entries()) {
          if (k.includes(key) || key.includes(k)) {
            match = candidate;
            matchStatus = 'warning';
            matchMessage = `Cruce aproximado con "${candidate.cargo}"`;
            break;
          }
        }
      }

      if (!match) {
        matchStatus = 'error';
        matchMessage = 'Cargo no encontrado en maestro TH-';
        if (!alertTracker.has(`err-${key}`)) {
          alertTracker.set(`err-${key}`, {
            id: `th-err-${key}-${Date.now()}`,
            source: 'TH-',
            codeOrRole: row.manoDeObra,
            description: 'No encontrado en archivo TH-',
            severity: 'error',
            reason: 'El cargo no coincide con ningún registro del archivo TH- cargado.',
            affectedProcedures: 1,
            timestamp: now,
          });
        } else {
          alertTracker.get(`err-${key}`)!.affectedProcedures++;
        }
        return { ...row, matchStatus, matchMessage };
      }

      if (match.valorUnidad <= 0) {
        matchStatus = 'error';
        matchMessage = 'Valor mensual en cero ($0) en TH-';
      } else if (row.valorUnidad > 0) {
        const diffRatio = Math.abs(match.valorUnidad - row.valorUnidad) / row.valorUnidad;
        if (diffRatio > 0.25) {
          matchStatus = 'warning';
          matchMessage = `Variación significativa (${(diffRatio * 100).toFixed(1)}%) respecto al valor anterior`;
        }
      }

      if (matchStatus !== 'ok') {
        const alertKey = `${matchStatus}-${key}`;
        if (!alertTracker.has(alertKey)) {
          alertTracker.set(alertKey, {
            id: `th-${alertKey}-${Date.now()}`,
            source: 'TH-',
            codeOrRole: row.manoDeObra,
            description: match.cargo,
            severity: matchStatus,
            reason: matchMessage,
            affectedProcedures: 1,
            oldValue: row.valorUnidad,
            newValue: match.valorUnidad,
            timestamp: now,
          });
        } else {
          alertTracker.get(alertKey)!.affectedProcedures++;
        }
      }

      return {
        ...row,
        valorUnidad: match.valorUnidad,
        horasAgendadas: match.horasAgendadas || row.horasAgendadas,
        matchStatus,
        matchMessage,
      };
    });

    return recalculateProcedure({
      ...proc,
      talentoHumano: updatedTH,
      lastUpdatedAt: now,
    });
  });

  return {
    updatedProcedures,
    alerts: Array.from(alertTracker.values()),
  };
}

export function applyFarmaciaMasterUpdate(
  procedures: ProcedureNotaTecnica[],
  farmaciaCatalog: MasterFarmaciaItem[]
): { updatedProcedures: ProcedureNotaTecnica[]; alerts: CrossMatchAlert[] } {
  const now = new Date().toISOString();
  const codeMap = new Map<string, MasterFarmaciaItem>();
  const descMap = new Map<string, MasterFarmaciaItem>();

  farmaciaCatalog.forEach((item) => {
    const code = normalizeCode(item.codigo);
    if (code && code !== '0') codeMap.set(code, item);
    const desc = normalizeText(item.descripcion);
    if (desc) descMap.set(desc, item);
  });

  const alertTracker = new Map<string, CrossMatchAlert>();

  const registerAlert = (
    key: string,
    codeOrRole: string,
    description: string,
    severity: CrossMatchStatus,
    reason: string,
    oldValue?: number,
    newValue?: number
  ) => {
    if (!alertTracker.has(key)) {
      alertTracker.set(key, {
        id: `farm-${key}-${Date.now()}`,
        source: 'P_FARMACIA',
        codeOrRole,
        description,
        severity,
        reason,
        affectedProcedures: 1,
        oldValue,
        newValue,
        timestamp: now,
      });
    } else {
      alertTracker.get(key)!.affectedProcedures++;
    }
  };

  const updatedProcedures = procedures.map((proc) => {
    if (proc.transoperatorioInsumos.length === 0 && proc.oxigeno.length === 0) return proc;

    const updatedSupplies = proc.transoperatorioInsumos.map((row) => {
      const code = normalizeCode(row.codigo);
      const desc = normalizeText(row.descripcion);

      if (!code || code === '0') {
        // Try matching by exact description
        const descMatch = descMap.get(desc);
        if (descMatch) {
          const prev = row.valorPresentacion;
          let status: CrossMatchStatus = 'warning';
          let msg = 'Cruce por descripción (sin código Bionexo asignado)';
          if (descMatch.valorPresentacion <= 0) {
            status = 'error';
            msg = 'Sin código y valor $0 en P_FARMACIA';
          }
          registerAlert(
            `nocode-${desc}`,
            'SIN CÓDIGO',
            row.descripcion,
            status,
            msg,
            prev,
            descMatch.valorPresentacion
          );
          return {
            ...row,
            previousValorPresentacion: prev,
            valorPresentacion: descMatch.valorPresentacion,
            matchStatus: status,
            matchMessage: msg,
          };
        }

        registerAlert(
          `missing-code-${desc}`,
          'SIN CÓDIGO',
          row.descripcion,
          'warning',
          'Ítem sin código Bionexo; verificar manualmente en P_FARMACIA'
        );
        return {
          ...row,
          matchStatus: 'warning' as CrossMatchStatus,
          matchMessage: 'Ítem sin código Bionexo; requiere verificación en P_FARMACIA',
        };
      }

      const match = codeMap.get(code);
      if (!match) {
        registerAlert(
          `unmatched-${code}`,
          row.codigo,
          row.descripcion,
          'error',
          `Código ${row.codigo} no encontrado en archivo P_FARMACIA`
        );
        return {
          ...row,
          matchStatus: 'error' as CrossMatchStatus,
          matchMessage: `Código ${row.codigo} no encontrado en P_FARMACIA`,
        };
      }

      const prev = row.valorPresentacion;
      let status: CrossMatchStatus = 'ok';
      let msg = 'Cruce exacto por código P_FARMACIA';

      if (match.valorPresentacion <= 0) {
        status = 'error';
        msg = 'Precio de presentación en $0 en P_FARMACIA';
        registerAlert(
          `zero-${code}`,
          row.codigo,
          row.descripcion,
          'error',
          msg,
          prev,
          match.valorPresentacion
        );
      } else {
        // Check description mismatch or significant price jump (>20%)
        const descSim =
          normalizeText(match.descripcion).slice(0, 12) === desc.slice(0, 12);
        const diffRatio = prev > 0 ? Math.abs(match.valorPresentacion - prev) / prev : 0;

        if (!descSim) {
          status = 'warning';
          msg = `Código coincide pero descripción difiere en P_FARMACIA: "${match.descripcion}"`;
          registerAlert(
            `descdiff-${code}`,
            row.codigo,
            row.descripcion,
            'warning',
            msg,
            prev,
            match.valorPresentacion
          );
        } else if (diffRatio > 0.2) {
          status = 'warning';
          msg = `Variación de precio del ${(diffRatio * 100).toFixed(1)}% respecto al costo previo`;
          registerAlert(
            `spike-${code}`,
            row.codigo,
            row.descripcion,
            'warning',
            msg,
            prev,
            match.valorPresentacion
          );
        }
      }

      return {
        ...row,
        previousValorPresentacion: prev,
        valorPresentacion: match.valorPresentacion,
        matchStatus: status,
        matchMessage: msg,
      };
    });

    const updatedOxygen = proc.oxigeno.map((row) => {
      const code = normalizeCode(row.codigo);
      const match =
        codeMap.get(code) ||
        (code === '50589-10' ? codeMap.get('5058961') : undefined) ||
        (code === '5058961' ? codeMap.get('50589-10') : undefined);
      if (!match) {
        return {
          ...row,
          matchStatus: 'error' as CrossMatchStatus,
          matchMessage: `Código ${row.codigo} no encontrado en P_FARMACIA`,
        };
      }
      return {
        ...row,
        valorPresentacion: match.valorPresentacion,
        matchStatus: 'ok' as CrossMatchStatus,
        matchMessage: 'Cruce exacto P_FARMACIA',
      };
    });

    return recalculateProcedure({
      ...proc,
      transoperatorioInsumos: updatedSupplies,
      oxigeno: updatedOxygen,
      lastUpdatedAt: now,
    });
  });

  return {
    updatedProcedures,
    alerts: Array.from(alertTracker.values()),
  };
}
