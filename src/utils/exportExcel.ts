import ExcelJS from 'exceljs';
import {
  MasterDataState,
  MasterFarmaciaItem,
  MasterTHItem,
  ProcedureNotaTecnica,
} from '../types/hila';
import { normalizeText, parseSpanishNumber } from './calculations';

const COP_FORMAT = '$ #,##0.00;-$ #,##0.00;"$ -"';
const PCT_FORMAT = '0.00%';

function triggerDownload(buffer: ArrayBuffer, filename: string) {
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function styleHeaderRow(row: ExcelJS.Row, fillHex = '1E3A8A', fontHex = 'FFFFFF') {
  row.eachCell((cell) => {
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: fillHex },
    };
    cell.font = {
      bold: true,
      color: { argb: fontHex },
      size: 9,
      name: 'Calibri',
    };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: '94A3B8' } },
      bottom: { style: 'thin', color: { argb: '94A3B8' } },
      left: { style: 'thin', color: { argb: '94A3B8' } },
      right: { style: 'thin', color: { argb: '94A3B8' } },
    };
  });
  row.height = 24;
}

function styleSectionBanner(
  ws: ExcelJS.Worksheet,
  rowIdx: number,
  colCount: number,
  leftText: string,
  rightText?: string,
  fillHex = '0F172A'
) {
  const row = ws.getRow(rowIdx);
  row.getCell(1).value = leftText;
  if (rightText) {
    row.getCell(Math.max(2, colCount - 2)).value = rightText;
  }
  for (let c = 1; c <= colCount; c++) {
    const cell = row.getCell(c);
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: fillHex },
    };
    cell.font = { bold: true, color: { argb: 'FFFFFF' }, size: 10, name: 'Calibri' };
    cell.alignment = { vertical: 'middle', horizontal: 'left' };
  }
  row.height = 22;
}

function styleDataBorders(row: ExcelJS.Row, colCount: number, bgHex?: string) {
  for (let c = 1; c <= colCount; c++) {
    const cell = row.getCell(c);
    if (bgHex) {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgHex } };
    }
    cell.border = {
      top: { style: 'thin', color: { argb: 'CBD5E1' } },
      bottom: { style: 'thin', color: { argb: 'CBD5E1' } },
      left: { style: 'thin', color: { argb: 'CBD5E1' } },
      right: { style: 'thin', color: { argb: 'CBD5E1' } },
    };
    cell.font = { size: 9, name: 'Calibri', color: { argb: '0F172A' } };
  }
}

export async function exportProcedureAnexo2Excel(proc: ProcedureNotaTecnica): Promise<void> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Hospital Infantil Los Ángeles - Sistema de Notas Técnicas';
  wb.created = new Date();

  const ws = wb.addWorksheet('Anexo 2', {
    views: [{ showGridLines: true }],
  });

  // Top Title Block matching HILA Anexo 2
  ws.mergeCells('B1:K1');
  ws.getCell('B1').value = proc.nombre;
  ws.getCell('B1').font = { bold: true, size: 13, color: { argb: '0F172A' } };
  ws.getCell('B1').alignment = { horizontal: 'center', vertical: 'middle' };

  ws.mergeCells('B2:K2');
  ws.getCell('B2').value = `CUP ${proc.cup}  |  ${proc.categoria}`;
  ws.getCell('B2').font = { bold: true, size: 11, color: { argb: '1E3A8A' } };
  ws.getCell('B2').alignment = { horizontal: 'center', vertical: 'middle' };

  ws.mergeCells('B3:K3');
  ws.getCell('B3').value = 'HOSPITAL INFANTIL LOS ÁNGELES';
  ws.getCell('B3').font = { bold: true, size: 11, color: { argb: '334155' } };
  ws.getCell('B3').alignment = { horizontal: 'center', vertical: 'middle' };

  let r = 5;
  styleSectionBanner(ws, r++, 12, '1. C.D.   COSTOS DIRECTOS', proc.capituloCorto, '1E3A8A');
  ws.getCell(r, 2).value = 'FUENTE: NOMINA - TABLA PARA LIQUIDACION DE PROCEDIMIENTOS QUIRURGICOS "AÑO 2026"';
  ws.getCell(r, 2).font = { italic: true, size: 8, color: { argb: '475569' } };
  r++;

  const thBanner = ws.getRow(r++);
  thBanner.getCell(2).value = 'COSTO DIRECTOS - TALENTO HUMANO';
  thBanner.getCell(8).value = 'TOTAL:';
  thBanner.getCell(9).value = proc.totalTalentoHumano;
  thBanner.getCell(9).numFmt = COP_FORMAT;
  thBanner.font = { bold: true, size: 10 };

  const thHeader = ws.getRow(r++);
  const thCols = [
    '',
    'MANO DE OBRA',
    'ETAPA',
    'UNIDAD',
    'VALOR UNIDAD',
    'HORAS AGENDADAS',
    'VALOR MINUTO',
    'DURACION PROCEDIMIENTO EN MINUTOS',
    'VALOR TOTAL',
    'HONORARIOS POR LIQUIDADOR',
    'NOTA',
  ];
  thCols.forEach((h, i) => {
    if (i > 0) thHeader.getCell(i).value = h;
  });
  styleHeaderRow(thHeader, '1D4ED8');

  proc.talentoHumano.forEach((row) => {
    const er = ws.getRow(r++);
    er.getCell(2).value = row.manoDeObra;
    er.getCell(3).value = row.etapa;
    er.getCell(4).value = row.unidad;
    er.getCell(5).value = row.valorUnidad;
    er.getCell(5).numFmt = COP_FORMAT;
    er.getCell(6).value = row.horasAgendadas;
    er.getCell(7).value = row.valorMinuto;
    er.getCell(7).numFmt = COP_FORMAT;
    er.getCell(8).value = row.duracionMinutos;
    er.getCell(9).value = row.valorTotal;
    er.getCell(9).numFmt = COP_FORMAT;
    er.getCell(10).value = row.honorariosLiquidador;
    er.getCell(10).numFmt = COP_FORMAT;
    er.getCell(11).value = row.nota;
    styleDataBorders(
      er,
      11,
      row.matchStatus === 'error' ? 'FEE2E2' : row.matchStatus === 'warning' ? 'FEF3C7' : undefined
    );
  });

  const thTot = ws.getRow(r++);
  thTot.getCell(2).value = 'TOTAL TALENTO HUMANO';
  thTot.getCell(9).value = proc.totalTalentoHumano;
  thTot.getCell(9).numFmt = COP_FORMAT;
  thTot.font = { bold: true };
  styleDataBorders(thTot, 11, 'E2E8F0');

  r++;
  // PreQx Labs
  ws.getCell(r++, 2).value = 'COSTO DIRECTOS - PREQUIRÚRGICO APOYO DIAGNOSTICO, LABORATORIOS';
  const preHdr = ws.getRow(r++);
  ['', 'CUP', 'DESCRIPCIÓN', 'CANTIDAD', 'VALOR UNITARIO FACTURADO', 'UTILIDAD %', 'VALOR TOTAL', 'NOTAS'].forEach(
    (h, i) => {
      if (i > 0) preHdr.getCell(i).value = h;
    }
  );
  styleHeaderRow(preHdr, '1D4ED8');
  proc.prequirurgicoLabs.forEach((row) => {
    const er = ws.getRow(r++);
    er.getCell(2).value = row.cup;
    er.getCell(3).value = row.descripcion;
    er.getCell(4).value = row.cantidad;
    er.getCell(5).value = row.valorUnitario;
    er.getCell(5).numFmt = COP_FORMAT;
    er.getCell(6).value = row.utilidadPct;
    er.getCell(6).numFmt = PCT_FORMAT;
    er.getCell(7).value = row.valorTotal;
    er.getCell(7).numFmt = COP_FORMAT;
    er.getCell(8).value = row.notas;
    styleDataBorders(er, 8);
  });

  r++;
  // Valoración
  ws.getCell(r++, 2).value = 'COSTO DIRECTOS - VALORACIÓN';
  const valHdr = ws.getRow(r++);
  ['', 'CUP', 'DESCRIPCIÓN', 'CANTIDAD', 'VALOR UNITARIO', 'VALOR TOTAL', 'NOTAS'].forEach((h, i) => {
    if (i > 0) valHdr.getCell(i).value = h;
  });
  styleHeaderRow(valHdr, '1D4ED8');
  proc.valoracion.forEach((row) => {
    const er = ws.getRow(r++);
    er.getCell(2).value = row.cup;
    er.getCell(3).value = row.descripcion;
    er.getCell(4).value = row.cantidad;
    er.getCell(5).value = row.valorUnitario;
    er.getCell(5).numFmt = COP_FORMAT;
    er.getCell(6).value = row.valorTotal;
    er.getCell(6).numFmt = COP_FORMAT;
    er.getCell(7).value = row.notas;
    styleDataBorders(er, 7);
  });

  r++;
  // Transoperatorio Medicamentos e Insumos
  ws.getCell(r, 2).value = 'FUENTE: BIONEXO / P_FARMACIA';
  ws.getCell(r++, 2).font = { italic: true, size: 8, color: { argb: '475569' } };
  const supBanner = ws.getRow(r++);
  supBanner.getCell(2).value = 'COSTO DIRECTOS - TRANSOPERATORIO MEDICAMENTOS E INSUMOS';
  supBanner.getCell(9).value = 'TOTAL:';
  supBanner.getCell(10).value = proc.totalTransoperatorio;
  supBanner.getCell(10).numFmt = COP_FORMAT;
  supBanner.font = { bold: true };

  const supHdr = ws.getRow(r++);
  [
    '',
    'CÓDIGO',
    'DESCRIPCIÓN',
    'GRUPO',
    'PRESENTACIÓN',
    'CANTIDAD DESPACHO',
    'CANTIDAD UTILIZADA',
    'UNIDAD DE MEDIDA',
    'VALOR PRESENTACIÓN',
    'VALOR TOTAL',
    'UTILIDAD %',
    'VALOR TOTAL - UTILIDAD',
    'NOTAS',
  ].forEach((h, i) => {
    if (i > 0) supHdr.getCell(i).value = h;
  });
  styleHeaderRow(supHdr, '1D4ED8');

  proc.transoperatorioInsumos.forEach((row) => {
    const er = ws.getRow(r++);
    er.getCell(2).value = row.codigo || '0';
    er.getCell(3).value = row.descripcion;
    er.getCell(4).value = row.grupo;
    er.getCell(5).value = row.presentacion;
    er.getCell(6).value = row.cantidadDespacho;
    er.getCell(7).value = row.cantidadUtilizada;
    er.getCell(8).value = row.unidadMedida;
    er.getCell(9).value = row.valorPresentacion;
    er.getCell(9).numFmt = COP_FORMAT;
    er.getCell(10).value = row.valorTotal;
    er.getCell(10).numFmt = COP_FORMAT;
    er.getCell(11).value = row.utilidadPct;
    er.getCell(11).numFmt = PCT_FORMAT;
    er.getCell(12).value = row.valorTotalUtilidad;
    er.getCell(12).numFmt = COP_FORMAT;
    er.getCell(13).value =
      row.matchStatus && row.matchStatus !== 'ok'
        ? `${row.notas ? row.notas + ' | ' : ''}[ALERTA CRUCE: ${row.matchMessage}]`
        : row.notas;
    styleDataBorders(
      er,
      13,
      row.matchStatus === 'error' ? 'FEE2E2' : row.matchStatus === 'warning' ? 'FEF3C7' : undefined
    );
  });

  r++;
  // Oxígeno
  const oxHdr = ws.getRow(r++);
  [
    '',
    'CÓDIGO',
    'OXIGENO',
    'PRESENTACION',
    'CANTIDAD DESPACHO (Litros)',
    'CANTIDAD UTILIZADA',
    'LITROS/MIN',
    'VALOR PRESENTACION',
    'VALOR TOTAL X LITROS',
    'VALOR GASTO X MIN USO',
    'MINUTOS UTILIZADOS',
  ].forEach((h, i) => {
    if (i > 0) oxHdr.getCell(i).value = h;
  });
  styleHeaderRow(oxHdr, '1D4ED8');
  proc.oxigeno.forEach((row) => {
    const er = ws.getRow(r++);
    er.getCell(2).value = row.codigo;
    er.getCell(3).value = row.oxigeno;
    er.getCell(4).value = row.presentacion;
    er.getCell(5).value = row.cantidadDespacho;
    er.getCell(6).value = row.cantidadUtilizada;
    er.getCell(7).value = row.litrosMin;
    er.getCell(8).value = row.valorPresentacion;
    er.getCell(8).numFmt = COP_FORMAT;
    er.getCell(9).value = row.valorTotalXLitros;
    er.getCell(9).numFmt = COP_FORMAT;
    er.getCell(10).value = row.valorGastoXMin;
    er.getCell(10).numFmt = COP_FORMAT;
    er.getCell(11).value = row.minutosUtilizados;
    styleDataBorders(er, 11);
  });

  r++;
  // 2. C.M. Dispositivos Tecnológicos
  styleSectionBanner(ws, r++, 12, '2. C.M.   COSTOS DIRECTOS - DISPOSITIVOS TECNOLÓGICOS', undefined, '1E3A8A');
  const dtHdr = ws.getRow(r++);
  [
    '',
    'DESCRIPCIÓN',
    'CANTIDAD',
    'VALOR UNITARIO',
    'IVA %',
    'VALOR UNITARIO CON IVA',
    'CANTIDAD PROM PROCEDIMIENTOS AÑO * 3 AÑOS',
    'VALOR TOTAL',
    'NOTAS',
  ].forEach((h, i) => {
    if (i > 0) dtHdr.getCell(i).value = h;
  });
  styleHeaderRow(dtHdr, '1D4ED8');
  proc.dispositivosTecnologicos.forEach((row) => {
    const er = ws.getRow(r++);
    er.getCell(2).value = row.descripcion;
    er.getCell(3).value = row.cantidad;
    er.getCell(4).value = row.valorUnitario;
    er.getCell(4).numFmt = COP_FORMAT;
    er.getCell(5).value = row.ivaPct;
    er.getCell(5).numFmt = PCT_FORMAT;
    er.getCell(6).value = row.valorUnitarioConIva;
    er.getCell(6).numFmt = COP_FORMAT;
    er.getCell(7).value = row.cantidadProm3Anos;
    er.getCell(8).value = row.valorTotal;
    er.getCell(8).numFmt = COP_FORMAT;
    er.getCell(9).value = row.notas;
    styleDataBorders(er, 9);
  });

  r++;
  // 3. E.C. Estructura de Costos
  styleSectionBanner(ws, r++, 12, '3. E.C.   ESTRUCTURA DE COSTOS - RESUMEN', undefined, '0F172A');
  const ecHdr = ws.getRow(r++);
  ['', 'COMPONENTE', 'PORCENTAJE SOBRE EL TOTAL %', 'COSTO TOTAL $', 'DESCRIPCIÓN'].forEach(
    (h, i) => {
      if (i > 0) ecHdr.getCell(i).value = h;
    }
  );
  styleHeaderRow(ecHdr, '1D4ED8');

  const baseSum = proc.totalCostosDirectos + proc.totalDispositivosTecnologicos;
  const ecRows: Array<[string, number]> = [
    ['TALENTO HUMANO', proc.totalTalentoHumano],
    ['PREQUIRÚRGICO APOYO DIAGNOSTICO, LABORATORIOS', proc.totalPrequirurgicoLabs],
    ['VALORACIÓN', proc.totalValoracion],
    ['TRANSOPERATORIO MEDICAMENTOS E INSUMOS', proc.totalTransoperatorio],
    ['ESTANCIAS', proc.totalEstancias],
    ['POSTQUIRÚRGICO APOYO DIAGNOSTICO, LABORATORIOS', proc.totalPostquirurgicoLabs],
    ['POSTQUIRÚRGICO MEDICAMENTOS E INSUMOS', proc.totalPostquirurgicoInsumos],
    ['OTROS', proc.totalOtros],
    ['INSTRUMENTAL QUIRÚRGICO/ DISPOSITIVOS TECNOLÓGICOS/ MATERIAL DE OSTEOSÍNTESIS', proc.totalDispositivosTecnologicos],
  ];

  ecRows.forEach(([label, val]) => {
    const er = ws.getRow(r++);
    er.getCell(2).value = label;
    er.getCell(3).value = baseSum > 0 ? val / baseSum : 0;
    er.getCell(3).numFmt = PCT_FORMAT;
    er.getCell(4).value = val;
    er.getCell(4).numFmt = COP_FORMAT;
    styleDataBorders(er, 5);
  });

  const ecTot = ws.getRow(r++);
  ecTot.getCell(2).value = 'Total';
  ecTot.getCell(3).value = baseSum > 0 ? 1 : 0;
  ecTot.getCell(3).numFmt = PCT_FORMAT;
  ecTot.getCell(4).value = baseSum;
  ecTot.getCell(4).numFmt = COP_FORMAT;
  ecTot.font = { bold: true };
  styleDataBorders(ecTot, 5, 'E2E8F0');

  r++;
  const summaryPairs: Array<[string, number | string, boolean]> = [
    ['COSTOS DIRECTOS', proc.totalCostosDirectos, true],
    ['COSTO ADMINISTRATIVO INTERNO (%)', proc.pctIndirecto, false],
    ['VALOR DE COSTO ADMINISTRATIVO INTERNO ($)', proc.valorCostoAdmInterno, true],
    ['COSTO TOTAL INTERNO HILA + COSTO ADM.', proc.costoTotalInternoHila, true],
    ['COSTOS DE DISPOSITIVOS TECNOLÓGICOS ($)', proc.totalDispositivosTecnologicos, true],
    ['COSTO DE ADMIN. DISPOSITIVOS TECNOLÓGICOS (%)', proc.pctAdminDispositivos, false],
    ['VALOR COSTO DE ADMIN. DISPOSITIVOS TECNOLÓGICOS ($)', proc.valorCostoAdmDispositivos, true],
    ['COSTO TOTAL DISPOSITIVOS TECNOLÓGICOS ($)', proc.costoTotalDispositivosTecnologicos, true],
    ['COSTO TOTAL PROYECTO ($)', proc.costoTotalProyecto, true],
    ['UTILIDAD ESPERADA (%)', proc.pctUtilidad, false],
    ['VALOR UTILIDAD ($)', proc.valorUtilidad, true],
    ['VALOR FINAL DE VENTA PROYECTO ($)', proc.valorFinalVentaProyecto, true],
    ['VALOR TOTAL SIN MATERIALES ($)', proc.valorTotalSinMateriales, true],
  ];

  summaryPairs.forEach(([label, val, isMoney]) => {
    const er = ws.getRow(r++);
    er.getCell(2).value = label;
    er.getCell(2).font = { bold: label.includes('VALOR FINAL') || label.includes('COSTO TOTAL PROYECTO'), size: 9 };
    er.getCell(3).value = val as number;
    er.getCell(3).numFmt = isMoney ? COP_FORMAT : PCT_FORMAT;
    er.getCell(3).font = { bold: true, size: 9 };
    styleDataBorders(er, 4, label.includes('VALOR FINAL DE VENTA') ? 'DBEAFE' : undefined);
  });

  ws.columns = [
    { width: 4 },
    { width: 42 },
    { width: 22 },
    { width: 18 },
    { width: 18 },
    { width: 16 },
    { width: 16 },
    { width: 18 },
    { width: 18 },
    { width: 18 },
    { width: 18 },
    { width: 20 },
    { width: 32 },
  ];

  // Sheet 2: Nota Técnica Resumen
  const ws2 = wb.addWorksheet('Nota Técnica Resumen');
  ws2.mergeCells('A1:D1');
  ws2.getCell('A1').value = `NOTA TÉCNICA QUIRÚRGICA · CUP ${proc.cup} · HOSPITAL INFANTIL LOS ÁNGELES`;
  ws2.getCell('A1').font = { bold: true, size: 12, color: { argb: 'FFFFFF' } };
  ws2.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '1E3A8A' } };
  ws2.getRow(1).height = 28;

  const metaRows: Array<[string, string | number, string, number | string]> = [
    ['Procedimiento', proc.nombre, 'Código CUP', proc.cup],
    ['Capítulo CUP', proc.capituloCup, 'Categoría / Especialidad', proc.categoria],
    ['Tiempo Cirujano (min)', proc.tiempoCirujano, 'Tiempo Anestesiólogo (min)', proc.tiempoAnestesiologo],
    ['Valor Final Venta (Con Materiales)', proc.valorFinalVentaProyecto, 'Valor Total (Sin Materiales)', proc.valorTotalSinMateriales],
  ];
  let r2 = 3;
  metaRows.forEach(([k1, v1, k2, v2]) => {
    const row = ws2.getRow(r2++);
    row.getCell(1).value = k1;
    row.getCell(1).font = { bold: true };
    row.getCell(2).value = v1;
    if (typeof v1 === 'number' && k1.includes('Valor')) row.getCell(2).numFmt = COP_FORMAT;
    row.getCell(3).value = k2;
    row.getCell(3).font = { bold: true };
    row.getCell(4).value = v2;
    if (typeof v2 === 'number' && String(k2).includes('Valor')) row.getCell(4).numFmt = COP_FORMAT;
    styleDataBorders(row, 4);
  });

  r2++;
  const textSections: Array<[string, string]> = [
    ['I. INSUMOS QUIRÚRGICOS Y DISPOSITIVOS MÉDICOS UTILIZADOS', proc.seccionesTexto.insumosQuirurgicos],
    ['II. MEDICAMENTOS UTILIZADOS EN EL TRANSOPERATORIO', proc.seccionesTexto.medicamentosTransoperatorios],
    ['SOLUCIONES Y GASES MEDICINALES UTILIZADOS', proc.seccionesTexto.solucionesGases],
    ['III. INCLUSIONES', proc.seccionesTexto.inclusiones],
    ['IV. EXCLUSIONES', proc.seccionesTexto.exclusiones],
    ['V. CAUSAS DE RUPTURA DEL PAQUETE', proc.seccionesTexto.causasRuptura],
    ['VI. OBSERVACIONES', proc.seccionesTexto.observaciones],
  ];
  textSections.forEach(([title, body]) => {
    const h = ws2.getRow(r2++);
    h.getCell(1).value = title;
    h.getCell(1).font = { bold: true, color: { argb: 'FFFFFF' } };
    h.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '0F172A' } };
    ws2.mergeCells(r2 - 1, 1, r2 - 1, 4);

    const b = ws2.getRow(r2++);
    b.getCell(1).value = body;
    b.getCell(1).alignment = { wrapText: true, vertical: 'top' };
    ws2.mergeCells(r2 - 1, 1, r2 - 1, 4);
    b.height = Math.max(45, body.split('\n').length * 14);
    styleDataBorders(b, 4);
    r2++;
  });
  ws2.columns = [{ width: 32 }, { width: 48 }, { width: 28 }, { width: 32 }];

  const buffer = await wb.xlsx.writeBuffer();
  triggerDownload(buffer as ArrayBuffer, `Anexo2_HILA_${proc.cup}_${proc.numero}.xlsx`);
}

export async function exportConsolidatedExcel(
  procedures: ProcedureNotaTecnica[],
  label = 'General'
): Promise<void> {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Notas Técnicas HILA');

  const hdr = ws.getRow(1);
  [
    'No.',
    'Estado',
    'Código CUP',
    'Procedimiento',
    'Capítulo CUP',
    'Categoría',
    'Tiempo Cirujano',
    'Tiempo Anestesiólogo',
    'Talento Humano',
    'PreQx Labs',
    'Valoración',
    'Transoperatorio Med/Insumos',
    'Estancias',
    'PostQx Labs',
    'PostQx Med',
    'Otros',
    'Dispositivos Tecnológicos',
    'Valor Kit Trocar',
    '% Indirecto',
    '% Admin Disp.',
    '% Utilidad',
    'Valor Total (Con Materiales)',
    'Valor Total (Sin Materiales)',
  ].forEach((col, i) => {
    hdr.getCell(i + 1).value = col;
  });
  styleHeaderRow(hdr, '0F172A');

  procedures.forEach((p, idx) => {
    const r = ws.getRow(idx + 2);
    r.getCell(1).value = p.numero;
    r.getCell(2).value = p.esNuevo ? 'NUEVO' : 'BASE';
    r.getCell(3).value = p.cup;
    r.getCell(4).value = p.nombre;
    r.getCell(5).value = p.capituloCorto;
    r.getCell(6).value = p.categoria;
    r.getCell(7).value = p.tiempoCirujano;
    r.getCell(8).value = p.tiempoAnestesiologo;
    r.getCell(9).value = p.totalTalentoHumano;
    r.getCell(10).value = p.totalPrequirurgicoLabs;
    r.getCell(11).value = p.totalValoracion;
    r.getCell(12).value = p.totalTransoperatorio;
    r.getCell(13).value = p.totalEstancias;
    r.getCell(14).value = p.totalPostquirurgicoLabs;
    r.getCell(15).value = p.totalPostquirurgicoInsumos;
    r.getCell(16).value = p.totalOtros;
    r.getCell(17).value = p.totalDispositivosTecnologicos;
    r.getCell(18).value = p.valorKitTrocar;
    r.getCell(19).value = p.pctIndirecto;
    r.getCell(20).value = p.pctAdminDispositivos;
    r.getCell(21).value = p.pctUtilidad;
    r.getCell(22).value = p.valorFinalVentaProyecto;
    r.getCell(23).value = p.valorTotalSinMateriales;

    [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 22, 23].forEach((c) => {
      r.getCell(c).numFmt = COP_FORMAT;
    });
    [19, 20, 21].forEach((c) => {
      r.getCell(c).numFmt = PCT_FORMAT;
    });
    styleDataBorders(r, 23);
  });

  ws.columns = Array.from({ length: 23 }, (_, i) => ({
    width: i === 3 ? 48 : i === 4 || i === 5 ? 30 : 18,
  }));

  const buffer = await wb.xlsx.writeBuffer();
  triggerDownload(buffer as ArrayBuffer, `HILA_Notas_Tecnicas_${label.replace(/\s+/g, '_')}.xlsx`);
}

export async function downloadMasterTemplateExcel(
  type: 'TH-' | 'P_FARMACIA',
  masterData: MasterDataState
): Promise<void> {
  const wb = new ExcelJS.Workbook();
  if (type === 'TH-') {
    const ws = wb.addWorksheet('TH-');
    const hdr = ws.getRow(1);
    [
      'CATEGORIA',
      'TIPO DE CONTRATO',
      'HORAS CONTRATADAS',
      'SALARIO BASICO',
      'PROMEDIO DE RECARGOS',
      'AUXILIO DE TRANSPORTE',
      'TOTAL DEVENGADO',
      'SALARIO INTEGRAL',
      'APORTES SEGURIDAD SOCIAL',
      'APORTE SALUD EMPRESA 8.5%',
      'APORTE PENSION EMPRESA 12%',
      'ARL 2.436%',
      'APORTES PARAFISCALES 9%',
      'PRESTACIONES SOCIALES',
      'CESANTIAS 8,33%',
      'INTERES CESANTIAS 1%',
      'PRIMA LEGAL 8,33%',
      'VACACIONES 4,17%',
      'VALOR TOTAL MES',
      'HORAS AGENDADAS',
      'VALOR MINUTO',
    ].forEach((h, i) => {
      hdr.getCell(i + 1).value = h;
    });
    styleHeaderRow(hdr, '0F172A');
    masterData.talentoHumano.forEach((item, idx) => {
      const r = ws.getRow(idx + 2);
      r.getCell(1).value = item.cargo;
      r.getCell(2).value = item.tipoContrato || 'NOMINA';
      r.getCell(3).value = item.horasContratadas ?? item.horasAgendadas;
      const moneyCols: Array<[number, number]> = [
        [4, item.salarioBasico ?? 0],
        [5, item.promedioRecargos ?? 0],
        [6, item.auxilioTransporte ?? 0],
        [7, item.totalDevengado ?? 0],
        [8, item.salarioIntegral ?? 0],
        [9, item.aportesSeguridadSocial ?? 0],
        [10, item.aporteSalud ?? 0],
        [11, item.aportePension ?? 0],
        [12, item.arl ?? 0],
        [13, item.aportesParafiscales ?? 0],
        [14, item.prestacionesSociales ?? 0],
        [15, item.cesantias ?? 0],
        [16, item.interesCesantias ?? 0],
        [17, item.primaLegal ?? 0],
        [18, item.vacaciones ?? 0],
        [19, item.valorUnidad],
        [21, item.valorMinuto],
      ];
      moneyCols.forEach(([colIdx, val]) => {
        r.getCell(colIdx).value = val;
        r.getCell(colIdx).numFmt = COP_FORMAT;
      });
      r.getCell(20).value = item.horasAgendadas;
      styleDataBorders(r, 21);
    });
    ws.columns = Array.from({ length: 21 }, (_, i) => ({
      width: i === 0 ? 48 : i === 1 ? 16 : 20,
    }));
    const buf = await wb.xlsx.writeBuffer();
    triggerDownload(buf as ArrayBuffer, 'TH-Nomina_HILA_2026.xlsx');
  } else {
    const ws = wb.addWorksheet('P_FARMACIA');
    const hdr = ws.getRow(1);
    [
      'CÓDIGO',
      'DESCRIPCION',
      'GRUPO',
      'COSTO_PROMEDIO 2025',
      'PRESENTACION',
      'CANTIDAD DESPACHO',
      'UNIDAD DE MEDIDA',
    ].forEach((h, i) => {
      hdr.getCell(i + 1).value = h;
    });
    styleHeaderRow(hdr, '0F172A');
    masterData.farmacia.forEach((item, idx) => {
      const r = ws.getRow(idx + 2);
      r.getCell(1).value = item.codigo;
      r.getCell(2).value = item.descripcion;
      r.getCell(3).value = item.grupo;
      r.getCell(4).value = item.valorPresentacion;
      r.getCell(4).numFmt = COP_FORMAT;
      r.getCell(5).value = item.presentacion;
      r.getCell(6).value = item.cantidadDespacho;
      r.getCell(7).value = item.unidadMedida;
      styleDataBorders(r, 7);
    });
    ws.columns = [
      { width: 18 },
      { width: 52 },
      { width: 24 },
      { width: 22 },
      { width: 16 },
      { width: 18 },
      { width: 16 },
    ];
    const buf = await wb.xlsx.writeBuffer();
    triggerDownload(buf as ArrayBuffer, 'P_FARMACIA_HILA_2025.xlsx');
  }
}

export async function parseTHExcel(file: File): Promise<MasterTHItem[]> {
  const wb = new ExcelJS.Workbook();
  const buf = await file.arrayBuffer();
  await wb.xlsx.load(buf);
  const ws = wb.worksheets[0];
  if (!ws) throw new Error('El archivo Excel no contiene hojas válidas.');

  const rows: string[][] = [];
  ws.eachRow((row) => {
    const vals = row.values as Array<ExcelJS.CellValue>;
    rows.push(vals.slice(1).map((v) => (v === null || v === undefined ? '' : String(typeof v === 'object' && 'result' in v ? v.result : v))));
  });

  // Find header row containing CATEGORIA, MANO DE OBRA or CARGO
  let headerIdx = rows.findIndex((r) =>
    r.some((c) => {
      const n = normalizeText(c);
      return (
        n.includes('CATEGORIA') ||
        n.includes('MANO DE OBRA') ||
        n.includes('CARGO') ||
        n.includes('ESPECIALIDAD')
      );
    })
  );
  if (headerIdx === -1) headerIdx = 0;

  const headers = rows[headerIdx].map(normalizeText);
  const findCol = (pred: (h: string) => boolean) => headers.findIndex(pred);
  const colCargo = findCol(
    (h) =>
      h.includes('CATEGORIA') ||
      h.includes('MANO DE OBRA') ||
      h.includes('CARGO') ||
      h.includes('ESPECIALIDAD')
  );
  const colUnidad = findCol((h) => h === 'UNIDAD');
  const colContrato = findCol((h) => h.includes('TIPO DE CONTRATO'));
  const colValor = findCol(
    (h) =>
      h.includes('VALOR TOTAL MES') ||
      h.includes('VALOR UNIDAD') ||
      h.includes('VALOR MENSUAL')
  );
  const colValorFallback =
    colValor >= 0
      ? colValor
      : findCol((h) => h.includes('SALARIO') || h.includes('VALOR'));
  const colHorasAgend = findCol((h) => h.includes('HORAS AGENDADAS'));
  const colHorasContr = findCol((h) => h.includes('HORAS CONTRATADAS') || h.includes('HORAS'));

  const colSalBasico = findCol((h) => h.includes('SALARIO BASICO'));
  const colRecargos = findCol((h) => h.includes('RECARGOS'));
  const colAuxTransp = findCol((h) => h.includes('AUXILIO DE TRANSPORTE'));
  const colTotDev = findCol((h) => h.includes('TOTAL DEVENGADO'));
  const colSalInt = findCol((h) => h.includes('SALARIO INTEGRAL'));
  const colSegSoc = findCol((h) => h.includes('APORTES SEGURIDAD SOCIAL'));
  const colSalud = findCol((h) => h.includes('SALUD'));
  const colPension = findCol((h) => h.includes('PENSION'));
  const colArl = findCol((h) => h.includes('ARL'));
  const colParaf = findCol((h) => h.includes('PARAFISCALES'));
  const colPrest = findCol((h) => h.includes('PRESTACIONES SOCIALES'));
  const colCes = findCol((h) => h.startsWith('CESANTIAS'));
  const colIntCes = findCol((h) => h.includes('INTERES CESANTIAS'));
  const colPrima = findCol((h) => h.includes('PRIMA'));
  const colVac = findCol((h) => h.includes('VACACIONES'));

  const numAt = (r: string[], idx: number) =>
    idx >= 0 ? parseSpanishNumber(r[idx]) : undefined;

  const now = new Date().toISOString();
  const result: MasterTHItem[] = [];
  for (let i = headerIdx + 1; i < rows.length; i++) {
    const r = rows[i];
    const cargo = (r[colCargo >= 0 ? colCargo : 0] || '').trim();
    if (!cargo || normalizeText(cargo) === 'TOTAL') continue;
    const valorUnidad = parseSpanishNumber(
      r[colValorFallback >= 0 ? colValorFallback : 2]
    );
    const horasContratadas =
      colHorasContr >= 0 ? parseSpanishNumber(r[colHorasContr]) || 220 : undefined;
    const horasAgendadas =
      colHorasAgend >= 0
        ? parseSpanishNumber(r[colHorasAgend]) || 192
        : horasContratadas === 180
        ? 180
        : normalizeText(cargo).includes('ESPECIALISTA') ||
          normalizeText(cargo).includes('MEDICO ESP')
        ? 220
        : 192;
    const unidad =
      (colUnidad >= 0 ? r[colUnidad] : 'Mensual').trim() || 'Mensual';
    result.push({
      id: `th-up-${i}`,
      cargo,
      unidad,
      valorUnidad,
      horasAgendadas,
      horasContratadas: horasContratadas ?? horasAgendadas,
      tipoContrato: colContrato >= 0 ? (r[colContrato] || 'NOMINA').trim() : 'NOMINA',
      valorMinuto: horasAgendadas > 0 ? valorUnidad / (horasAgendadas * 60) : 0,
      salarioBasico: numAt(r, colSalBasico),
      promedioRecargos: numAt(r, colRecargos),
      auxilioTransporte: numAt(r, colAuxTransp),
      totalDevengado: numAt(r, colTotDev),
      salarioIntegral: numAt(r, colSalInt),
      aportesSeguridadSocial: numAt(r, colSegSoc),
      aporteSalud: numAt(r, colSalud),
      aportePension: numAt(r, colPension),
      arl: numAt(r, colArl),
      aportesParafiscales: numAt(r, colParaf),
      prestacionesSociales: numAt(r, colPrest),
      cesantias: numAt(r, colCes),
      interesCesantias: numAt(r, colIntCes),
      primaLegal: numAt(r, colPrima),
      vacaciones: numAt(r, colVac),
      updatedAt: now,
    });
  }
  if (result.length === 0) {
    throw new Error('No se encontraron registros válidos en la hoja TH-.');
  }
  return result;
}

export async function parseFarmaciaExcel(file: File): Promise<MasterFarmaciaItem[]> {
  const wb = new ExcelJS.Workbook();
  const buf = await file.arrayBuffer();
  await wb.xlsx.load(buf);
  const ws = wb.worksheets[0];
  if (!ws) throw new Error('El archivo Excel no contiene hojas válidas.');

  const rows: string[][] = [];
  ws.eachRow((row) => {
    const vals = row.values as Array<ExcelJS.CellValue>;
    rows.push(vals.slice(1).map((v) => (v === null || v === undefined ? '' : String(typeof v === 'object' && 'result' in v ? v.result : v))));
  });

  let headerIdx = rows.findIndex((r) =>
    r.some((c) => {
      const n = normalizeText(c);
      return (
        n.includes('CODIGO') &&
        (r.some((x) => normalizeText(x).includes('DESCRIPCION')) ||
          r.some((x) => normalizeText(x).includes('COSTO')) ||
          r.some((x) => normalizeText(x).includes('VALOR')))
      );
    })
  );
  if (headerIdx === -1) headerIdx = 0;

  const headers = rows[headerIdx].map(normalizeText);
  const colCode = headers.findIndex((h) => h.includes('CODIGO'));
  const colDesc = headers.findIndex((h) => h.includes('DESCRIPCION'));
  const colGrupo = headers.findIndex((h) => h.includes('GRUPO'));
  const colPres = headers.findIndex((h) => h === 'PRESENTACION');
  const colCant = headers.findIndex((h) => h.includes('CANTIDAD DESPACHO') || h.includes('CANTIDAD'));
  const colUni = headers.findIndex((h) => h.includes('UNIDAD DE MEDIDA') || h === 'UNIDAD');
  const colVal = headers.findIndex(
    (h) =>
      h.includes('COSTO_PROMEDIO') ||
      h.includes('COSTO PROMEDIO') ||
      h.includes('VALOR PRESENTACION') ||
      h.includes('VALOR UNITARIO') ||
      h.includes('COSTO') ||
      h.includes('PRECIO') ||
      h.includes('VALOR')
  );

  const now = new Date().toISOString();
  const result: MasterFarmaciaItem[] = [];
  for (let i = headerIdx + 1; i < rows.length; i++) {
    const r = rows[i];
    const codigo = (r[colCode >= 0 ? colCode : 0] || '').trim();
    const descripcion = (r[colDesc >= 0 ? colDesc : 1] || '').trim();
    if ((!codigo && !descripcion) || normalizeText(descripcion) === 'TOTAL') continue;
    const fallbackValIdx = r.length <= 4 ? 3 : 6;
    result.push({
      codigo,
      descripcion: descripcion || `INSUMO ${codigo}`,
      grupo: (r[colGrupo >= 0 ? colGrupo : 2] || 'MEDICAMENTOS').trim(),
      presentacion: colPres >= 0 ? (r[colPres] || 'UNIDAD').trim() : 'UNIDAD',
      cantidadDespacho: colCant >= 0 ? parseSpanishNumber(r[colCant]) || 1 : 1,
      unidadMedida: colUni >= 0 ? (r[colUni] || 'unidad').trim() : 'unidad',
      valorPresentacion: parseSpanishNumber(r[colVal >= 0 ? colVal : fallbackValIdx]),
      updatedAt: now,
    });
  }
  if (result.length === 0) {
    throw new Error('No se encontraron registros válidos en la hoja P_FARMACIA.');
  }
  return result;
}
