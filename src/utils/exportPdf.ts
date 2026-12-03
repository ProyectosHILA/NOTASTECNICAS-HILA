import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ProcedureNotaTecnica, UserSession } from '../types/hila';
import { formatCOP, formatPct } from './calculations';

function generateDocumentHash(proc: ProcedureNotaTecnica, user: UserSession): string {
  const raw = `${proc.cup}-${proc.numero}-${proc.valorFinalVentaProyecto.toFixed(2)}-${user.username}-${new Date().toISOString().slice(0, 10)}`;
  let hash = 2166136261;
  for (let i = 0; i < raw.length; i++) {
    hash ^= raw.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `HILA-${(hash >>> 0).toString(16).toUpperCase().padStart(8, '0')}`;
}

function addSecurityChrome(doc: jsPDF, docHash: string, user: UserSession) {
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();

    // Subtle security watermark across center
    doc.saveGraphicsState();
    doc.setTextColor(226, 232, 240);
    doc.setFontSize(26);
    doc.setFont('helvetica', 'bold');
    doc.text('HOSPITAL INFANTIL LOS ÁNGELES · DOCUMENTO CONTROLADO', pageW / 2, pageH / 2, {
      align: 'center',
      angle: 35,
    });
    doc.restoreGraphicsState();

    // Footer verification bar
    doc.setDrawColor(203, 213, 225);
    doc.line(14, pageH - 14, pageW - 14, pageH - 14);
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.setFont('helvetica', 'normal');
    doc.text(
      `Sello de Verificación: ${docHash} · Emitido por: ${user.displayName} (${user.role === 'superadmin' ? 'Super Administrador' : 'Visualización'}) · ${new Date().toLocaleString('es-CO')}`,
      14,
      pageH - 9
    );
    doc.text(`Página ${i} de ${pageCount}`, pageW - 14, pageH - 9, { align: 'right' });
  }
}

export function exportProcedureSecurePDF(proc: ProcedureNotaTecnica, user: UserSession): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const docHash = generateDocumentHash(proc, user);
  const pageW = doc.internal.pageSize.getWidth();

  // Official Institutional Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageW, 30, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text('HOSPITAL INFANTIL LOS ÁNGELES', 14, 11);
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.text('NOTA TÉCNICA QUIRÚRGICA Y FORMATO ANEXO 2 — INFORME OFICIAL SEGURO', 14, 18);
  doc.setFontSize(8);
  doc.setTextColor(125, 211, 252);
  doc.text(`Código CUP: ${proc.cup}   ·   ${proc.capituloCorto}   ·   Sello: ${docHash}`, 14, 24);

  // Procedure Title & KPIs
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  const titleLines = doc.splitTextToSize(`${proc.numero}. ${proc.nombre}`, pageW - 28);
  doc.text(titleLines, 14, 38);

  let y = 38 + titleLines.length * 5 + 3;

  autoTable(doc, {
    startY: y,
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 2.2 },
    headStyles: { fillColor: [30, 58, 138], textColor: 255 },
    head: [['Categoría', 'Tiempo Cirujano', 'Tiempo Anestesia', 'Costo Total Proyecto', 'Valor Final Venta']],
    body: [
      [
        proc.categoria,
        `${proc.tiempoCirujano} min`,
        `${proc.tiempoAnestesiologo} min`,
        formatCOP(proc.costoTotalProyecto),
        formatCOP(proc.valorFinalVentaProyecto),
      ],
    ],
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;

  // Hoja Resumen Sections
  autoTable(doc, {
    startY: y,
    theme: 'grid',
    styles: { fontSize: 7.5, cellPadding: 2.5, overflow: 'linebreak' },
    headStyles: { fillColor: [15, 23, 42], textColor: 255 },
    head: [['Sección Nota Técnica', 'Detalle Clínico y Contractual']],
    body: [
      ['I. Insumos Quirúrgicos y Dispositivos', proc.seccionesTexto.insumosQuirurgicos],
      ['II. Medicamentos Transoperatorios', proc.seccionesTexto.medicamentosTransoperatorios],
      ['Soluciones y Gases Medicinales', proc.seccionesTexto.solucionesGases],
      ['III. Inclusiones del Paquete', proc.seccionesTexto.inclusiones],
      ['IV. Exclusiones del Paquete', proc.seccionesTexto.exclusiones],
      ['V. Causas de Ruptura del Paquete', proc.seccionesTexto.causasRuptura],
      ['VI. Observaciones Financieras', proc.seccionesTexto.observaciones],
    ],
    columnStyles: { 0: { cellWidth: 46, fontStyle: 'bold' }, 1: { cellWidth: 'auto' } },
  });

  // Page 2: Anexo 2 - 1. C.D. Talento Humano & Estructura de Costos
  doc.addPage();
  doc.setFontSize(10.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(`1. C.D. COSTOS DIRECTOS — TALENTO HUMANO (TOTAL: ${formatCOP(proc.totalTalentoHumano)})`, 14, 16);

  autoTable(doc, {
    startY: 20,
    theme: 'striped',
    styles: { fontSize: 7, cellPadding: 1.8 },
    headStyles: { fillColor: [29, 78, 216], textColor: 255 },
    head: [['Mano de Obra', 'Etapa', 'Valor Unidad', 'Hrs', 'Valor Minuto', 'Min', 'Valor Total', 'Nota']],
    body: proc.talentoHumano.map((r) => [
      r.manoDeObra,
      r.etapa,
      formatCOP(r.valorUnidad),
      r.horasAgendadas,
      formatCOP(r.valorMinuto),
      r.duracionMinutos,
      formatCOP(r.valorTotal),
      r.nota || '-',
    ]),
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  // 3. E.C. Estructura de Costos
  doc.setFontSize(10.5);
  doc.setFont('helvetica', 'bold');
  doc.text('3. E.C. ESTRUCTURA DE COSTOS — RESUMEN EJECUTIVO', 14, y);

  const baseSum = proc.totalCostosDirectos + proc.totalDispositivosTecnologicos;
  autoTable(doc, {
    startY: y + 4,
    theme: 'grid',
    styles: { fontSize: 7.5, cellPadding: 2 },
    headStyles: { fillColor: [15, 23, 42], textColor: 255 },
    head: [['Componente de Costo', '% Part.', 'Valor ($)']],
    body: [
      ['Talento Humano', formatPct(baseSum > 0 ? proc.totalTalentoHumano / baseSum : 0), formatCOP(proc.totalTalentoHumano)],
      ['Prequirúrgico Apoyo Diagnóstico', formatPct(baseSum > 0 ? proc.totalPrequirurgicoLabs / baseSum : 0), formatCOP(proc.totalPrequirurgicoLabs)],
      ['Valoración', formatPct(baseSum > 0 ? proc.totalValoracion / baseSum : 0), formatCOP(proc.totalValoracion)],
      ['Transoperatorio Medicamentos e Insumos', formatPct(baseSum > 0 ? proc.totalTransoperatorio / baseSum : 0), formatCOP(proc.totalTransoperatorio)],
      ['Estancias', formatPct(baseSum > 0 ? proc.totalEstancias / baseSum : 0), formatCOP(proc.totalEstancias)],
      ['Postquirúrgico Apoyo Diagnóstico', formatPct(baseSum > 0 ? proc.totalPostquirurgicoLabs / baseSum : 0), formatCOP(proc.totalPostquirurgicoLabs)],
      ['Postquirúrgico Medicamentos e Insumos', formatPct(baseSum > 0 ? proc.totalPostquirurgicoInsumos / baseSum : 0), formatCOP(proc.totalPostquirurgicoInsumos)],
      ['Otros', formatPct(baseSum > 0 ? proc.totalOtros / baseSum : 0), formatCOP(proc.totalOtros)],
      ['Dispositivos Tecnológicos / Instrumental (2.C.M.)', formatPct(baseSum > 0 ? proc.totalDispositivosTecnologicos / baseSum : 0), formatCOP(proc.totalDispositivosTecnologicos)],
      ['TOTAL COSTOS DIRECTOS', '-', formatCOP(proc.totalCostosDirectos)],
      [`Costo Administrativo Interno (${formatPct(proc.pctIndirecto)})`, formatPct(proc.pctIndirecto), formatCOP(proc.valorCostoAdmInterno)],
      [`Admin. Dispositivos Tecnológicos (${formatPct(proc.pctAdminDispositivos)})`, formatPct(proc.pctAdminDispositivos), formatCOP(proc.valorCostoAdmDispositivos)],
      ['COSTO TOTAL PROYECTO', '-', formatCOP(proc.costoTotalProyecto)],
      [`Utilidad Esperada (${formatPct(proc.pctUtilidad)})`, formatPct(proc.pctUtilidad), formatCOP(proc.valorUtilidad)],
      ['VALOR FINAL DE VENTA PROYECTO ($)', '100,00%', formatCOP(proc.valorFinalVentaProyecto)],
      ['VALOR TOTAL SIN MATERIALES ($)', '-', formatCOP(proc.valorTotalSinMateriales)],
    ],
  });

  // Page 3+: Transoperatorio Supplies Detail
  if (proc.transoperatorioInsumos.length > 0) {
    doc.addPage();
    doc.setFontSize(10.5);
    doc.setFont('helvetica', 'bold');
    doc.text(
      `TRANSOPERATORIO MEDICAMENTOS E INSUMOS (TOTAL: ${formatCOP(proc.totalTransoperatorio)})`,
      14,
      16
    );
    autoTable(doc, {
      startY: 20,
      theme: 'striped',
      styles: { fontSize: 6.5, cellPadding: 1.5 },
      headStyles: { fillColor: [29, 78, 216], textColor: 255 },
      head: [['Código', 'Descripción', 'Pres.', 'Desp.', 'Util.', 'Val. Pres.', 'Valor Total', 'Estado']],
      body: proc.transoperatorioInsumos.map((r) => [
        r.codigo || '0',
        r.descripcion,
        r.presentacion,
        r.cantidadDespacho,
        r.cantidadUtilizada,
        formatCOP(r.valorPresentacion),
        formatCOP(r.valorTotalUtilidad),
        r.matchStatus === 'error' ? 'ALERTA' : r.matchStatus === 'warning' ? 'REVISAR' : 'OK',
      ]),
    });
  }

  addSecurityChrome(doc, docHash, user);
  doc.save(`HILA_Nota_Tecnica_Segura_${proc.cup}_${docHash}.pdf`);
}

export function exportSpecialtyReportPDF(
  procedures: ProcedureNotaTecnica[],
  specialtyTitle: string,
  user: UserSession
): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const docHash = `HILA-REP-${Date.now().toString(36).toUpperCase()}`;

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageW, 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text(`HOSPITAL INFANTIL LOS ÁNGELES · INFORME CONSOLIDADO: ${specialtyTitle.toUpperCase()}`, 14, 11);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `Total Procedimientos: ${procedures.length} · Formato Oficial Seguro · Sello: ${docHash}`,
    14,
    18
  );

  autoTable(doc, {
    startY: 30,
    theme: 'grid',
    styles: { fontSize: 7.2, cellPadding: 2 },
    headStyles: { fillColor: [29, 78, 216], textColor: 255 },
    head: [
      [
        'No.',
        'CUP',
        'Procedimiento',
        'Categoría',
        'T.Cx',
        'Talento Humano',
        'Transop. Med/Ins',
        'Disp. Tec.',
        'Valor Total (Con Mat.)',
        'Valor Total (Sin Mat.)',
      ],
    ],
    body: procedures.map((p) => [
      p.numero,
      p.cup,
      p.nombre,
      p.categoria,
      `${p.tiempoCirujano}m`,
      formatCOP(p.totalTalentoHumano),
      formatCOP(p.totalTransoperatorio),
      formatCOP(p.totalDispositivosTecnologicos),
      formatCOP(p.valorFinalVentaProyecto),
      formatCOP(p.valorTotalSinMateriales),
    ]),
  });

  addSecurityChrome(doc, docHash, user);
  doc.save(`HILA_Informe_${specialtyTitle.replace(/\s+/g, '_')}.pdf`);
}
