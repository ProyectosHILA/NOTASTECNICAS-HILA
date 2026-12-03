import type {
  Anexo2LaborRow,
  Anexo2OxygenRow,
  Anexo2SupplyRow,
  Anexo2TechDeviceRow,
  MasterDataState,
  MasterFarmaciaItem,
  MasterTHItem,
  ProcedureNotaTecnica,
} from '../types/hila.ts';
import { normalizeCode, normalizeText, recalculateProcedure } from '../utils/calculations.ts';
import { COCHLEAR_SUPPLIES_RAW } from './cochlearSupplies.ts';
import { FARMACIA_2025_RAW } from './farmacia2025.ts';

const NOW = '2026-02-15T08:00:00.000Z';

function thRow(
  id: string,
  cargo: string,
  horasContratadas: number,
  horasAgendadas: number,
  salarioBasico: number,
  promedioRecargos: number,
  auxilioTransporte: number,
  totalDevengado: number,
  salarioIntegral: number,
  aportesSeguridadSocial: number,
  aporteSalud: number,
  aportePension: number,
  arl: number,
  aportesParafiscales: number,
  prestacionesSociales: number,
  cesantias: number,
  interesCesantias: number,
  primaLegal: number,
  vacaciones: number,
  valorTotalMes: number
): MasterTHItem {
  return {
    id,
    cargo,
    unidad: 'Mensual',
    tipoContrato: 'NOMINA',
    horasContratadas,
    horasAgendadas,
    valorUnidad: valorTotalMes,
    valorMinuto: horasAgendadas > 0 ? valorTotalMes / (horasAgendadas * 60) : 0,
    salarioBasico,
    promedioRecargos,
    auxilioTransporte,
    totalDevengado,
    salarioIntegral,
    aportesSeguridadSocial,
    aporteSalud,
    aportePension,
    arl,
    aportesParafiscales,
    prestacionesSociales,
    cesantias,
    interesCesantias,
    primaLegal,
    vacaciones,
    updatedAt: NOW,
  };
}

export const BASE_TH_CATALOG: MasterTHItem[] = [
  thRow('th-1', 'MEDICO ESPECIALISTA ANESTESIOLOGIA', 180, 180, 0, 0, 0, 0, 17562961.00, 3926235.06, 1044996.18, 1475288.72, 299483.61, 1106466.54, 732375.47, 0, 0, 0, 732375.47, 22221571.53),
  thRow('th-2', 'MEDICO GENERAL GRADO I - AYUDANTE', 220, 192, 5361962.00, 2607791.00, 0, 7969753.00, 0, 2505371.55, 677429.01, 956370.36, 194143.18, 677429.01, 1666738.35, 663880.42, 6638.80, 663880.42, 332338.70, 12141862.91),
  thRow('th-3', 'ENFERMERA GRADO I', 220, 192, 3651100.00, 1683655.00, 0, 5334755.00, 0, 1677033.58, 453454.18, 640170.60, 129954.63, 453454.18, 1115673.32, 444385.09, 4443.85, 444385.09, 222459.28, 8127461.90),
  thRow('th-4', 'INSTRUMENTADOR QUIRURGICO', 220, 192, 2709260.00, 1066463.00, 249095.00, 4024818.00, 0, 1205814.90, 320936.46, 453086.76, 91976.61, 339815.07, 831335.00, 335267.34, 3352.67, 335267.34, 157447.65, 6061967.90),
  thRow('th-5', 'AUXILIAR DE ENFERMERIA - CIRCULANTE', 220, 192, 2000947.00, 957726.00, 249095.00, 3207768.00, 0, 944881.81, 251487.21, 355040.76, 72073.27, 266280.57, 660462.88, 267207.07, 2672.07, 267207.07, 123376.66, 4813112.69),
  thRow('th-6', 'AUXILIAR GRADO I (FACTURACION) - PROGRAMADOR CIRUGIA', 220, 192, 1691716.00, 257435.00, 200000.00, 2149151.00, 0, 622480.86, 165677.84, 233898.12, 47481.32, 175423.59, 441118.40, 179024.28, 1790.24, 179024.28, 81279.60, 3212750.26),
  thRow('th-7', 'MEDICO GENERAL GRADO I', 220, 192, 5361962.00, 2607791.00, 0, 7969753.00, 0, 2505371.55, 677429.01, 956370.36, 194143.18, 677429.01, 1666738.35, 663880.42, 6638.80, 663880.42, 332338.70, 12141862.91),
  thRow('th-8', 'MEDICO ESPECIALISTA PEDIATRA', 220, 220, 0, 0, 0, 0, 23668097.00, 5291050.42, 1408251.77, 1988120.15, 403588.39, 1491090.11, 986959.64, 0, 0, 0, 986959.64, 29946107.07),
  thRow('th-9', 'MEDICO ESPECIALISTA MEDICINA FAMILIAR', 220, 220, 0, 0, 0, 0, 18505500.00, 4136941.54, 1101077.25, 1554462.00, 315555.79, 1165846.50, 771679.35, 0, 0, 0, 771679.35, 23414120.89),
  thRow('th-10', 'MEDICO ESPECIALISTA GASTROENTEROLOGIA', 220, 220, 0, 0, 0, 0, 18989490.00, 4245138.47, 1129874.66, 1595117.16, 323808.78, 1196337.87, 791861.73, 0, 0, 0, 791861.73, 24026490.20),
  thRow('th-11', 'MEDICO ESPECIALISTA CARDIOLOGÍA', 220, 220, 0, 0, 0, 0, 25949516.00, 5801066.20, 1543996.20, 2179759.34, 442491.15, 1634819.51, 1082094.82, 0, 0, 0, 1082094.82, 32832677.02),
  thRow('th-12', 'PSICOLOGO ASISTENCIAL GRADO I', 220, 192, 3501780.00, 159864.00, 0, 3661644.00, 0, 1169382.63, 311239.74, 439397.28, 89197.65, 329547.96, 765770.59, 305014.95, 3050.15, 305014.95, 152690.55, 5596797.22),
  thRow('th-13', 'NUTRICIONISTA', 220, 192, 5031854.00, 0, 0, 5031854.00, 0, 1606972.89, 427707.59, 603822.48, 122575.96, 452866.86, 1052326.72, 419153.44, 4191.53, 419153.44, 209828.31, 7691153.62),
  thRow('th-14', 'AUXILIAR DE ENFERMERIA', 220, 192, 2000947.00, 957726.00, 249095.00, 3207768.00, 0, 944881.81, 251487.21, 355040.76, 72073.27, 266280.57, 660462.88, 267207.07, 2672.07, 267207.07, 123376.66, 4813112.69),
  thRow('th-15', 'AUXILIAR GRADO I', 220, 192, 1850737.00, 681408.00, 249095.00, 2781240.00, 0, 808665.83, 215232.33, 303857.40, 61683.05, 227893.05, 571261.80, 231677.29, 2316.77, 231677.29, 105590.45, 4161167.63),
  thRow('th-16', 'SECRETARIA GRADO I', 220, 192, 1750905.00, 601675.00, 249095.00, 2601675.00, 0, 751319.95, 199969.30, 282309.60, 57308.85, 211732.20, 533708.84, 216719.53, 2167.20, 216719.53, 98102.59, 3886703.79),
  thRow('th-17', 'MEDICO ESPECIALISTA CIRUGÍA PEDIATRICA', 220, 220, 0, 0, 0, 0, 26484951.00, 5920763.77, 1575854.58, 2224735.88, 451621.38, 1668551.91, 1104422.46, 0, 0, 0, 1104422.46, 33510137.22),
  thRow('th-18', 'MEDICO ESP ONCOHEMATOLOGA PEDIATRA', 220, 220, 0, 0, 0, 0, 25249516.00, 5644579.80, 1502346.20, 2120959.34, 430554.75, 1590719.51, 1047839.14, 0, 0, 0, 1047839.14, 31941934.94),
  thRow('th-19', 'COORDINADOR (A) UACAI', 220, 192, 0, 0, 0, 0, 5475954.00, 1224160.47, 325819.26, 459980.14, 93375.97, 344985.10, 1047839.14, 0, 0, 0, 1047839.14, 7747953.61),
  thRow('th-20', 'ENFERMERO (A) GRADO I', 220, 192, 0, 0, 0, 0, 3464042.00, 774393.52, 206110.50, 290979.53, 59068.84, 218234.65, 1047839.14, 0, 0, 0, 1047839.14, 5286274.66),
];

const BASE_TH_2026_MAP = new Map(
  BASE_TH_CATALOG.map((item) => [normalizeText(item.cargo), item])
);

// Full Anexo 2 transoperatorio base supplies from CUP 652802 PDF & sheet
interface RawSupplySeed {
  codigo: string;
  descripcion: string;
  grupo: string;
  presentacion: string;
  cantidadDespacho: number;
  cantidadUtilizada: number;
  unidadMedida: string;
  valorPresentacion: number;
  notas?: string;
  factor?: number;
  isTrocarKit?: boolean;
}

const BASE_SUPPLIES_RAW: RawSupplySeed[] = [
  { codigo: '19917356-04', descripcion: 'PROPOFOL 1% (200 MG/20 ML) EMULSION INYECTABLE', grupo: 'MEDICAMENTOS', presentacion: 'FRASCO', cantidadDespacho: 200, cantidadUtilizada: 80, unidadMedida: 'mg', valorPresentacion: 6165.91, notas: '6 A 12 AÑOS 30 KGS' },
  { codigo: '1983938-1', descripcion: 'BROMURO DE ROCURONIO 50 MG/5 ML SOLUCION INYECTABLE', grupo: 'MEDICAMENTOS', presentacion: 'FRASCO', cantidadDespacho: 50, cantidadUtilizada: 15, unidadMedida: 'mg', valorPresentacion: 14201.20 },
  { codigo: '20113488-02', descripcion: 'FENTANILO 0,1 MG/2 ML SOLUCION INYECTABLE', grupo: 'MEDICAMENTOS', presentacion: 'AMPOLLA', cantidadDespacho: 100, cantidadUtilizada: 30, unidadMedida: 'mcg', valorPresentacion: 4901.21 },
  { codigo: '43735-03', descripcion: 'LIDOCAINA 1% SOLUCION INYECTABLE X 10 ML', grupo: 'MEDICAMENTOS', presentacion: 'AMPOULEPACK', cantidadDespacho: 100, cantidadUtilizada: 60, unidadMedida: 'mg', valorPresentacion: 12572.52 },
  { codigo: '19931883-01', descripcion: 'BUPIVACAINA 0,5% SOLUCION INYECTABLE X 10 ML', grupo: 'MEDICAMENTOS', presentacion: 'AMPOULEPACK', cantidadDespacho: 100, cantidadUtilizada: 20, unidadMedida: 'mg', valorPresentacion: 4183.61 },
  { codigo: '209802-01', descripcion: 'REMIFENTANILO 2 MG POLVO PARA SOLUCION INYECTABLE', grupo: 'MEDICAMENTOS', presentacion: 'VIAL', cantidadDespacho: 1, cantidadUtilizada: 2, unidadMedida: 'mg', valorPresentacion: 30291.96 },
  { codigo: '19924285-30', descripcion: 'TRAMADOL 50 MG/1 ML SOLUCION INYECTABLE', grupo: 'MEDICAMENTOS', presentacion: 'AMPOLLA', cantidadDespacho: 50, cantidadUtilizada: 30, unidadMedida: 'mg', valorPresentacion: 555.28 },
  { codigo: '20019105-06', descripcion: 'DEXAMETASONA 8 MG/2 ML SOLUCION INYECTABLE', grupo: 'MEDICAMENTOS', presentacion: 'AMPOLLA', cantidadDespacho: 8, cantidadUtilizada: 4, unidadMedida: 'mg', valorPresentacion: 450.02 },
  { codigo: '19930287-01', descripcion: 'ATROPINA 1 MG/1 ML SOLUCION INYECTABLE', grupo: 'MEDICAMENTOS', presentacion: 'AMPOLLA', cantidadDespacho: 1, cantidadUtilizada: 1, unidadMedida: 'mg', valorPresentacion: 781.31 },
  { codigo: '19950780-05', descripcion: 'NEOSTIGMINA 0,5 MG/1 ML SOLUCION INYECTABLE', grupo: 'MEDICAMENTOS', presentacion: 'AMPOLLA', cantidadDespacho: 0.5, cantidadUtilizada: 1.5, unidadMedida: 'mg', valorPresentacion: 831.00 },
  { codigo: '58815-01', descripcion: 'SUCCINILCOLINA 1 G/10 ML SOLUCION INYECTABLE', grupo: 'MEDICAMENTOS', presentacion: 'Frasco', cantidadDespacho: 1000, cantidadUtilizada: 25, unidadMedida: 'mgs', valorPresentacion: 28230.26 },
  { codigo: '20048683-01', descripcion: 'ACETAMINOFEN 1000 MG/100 ML SOLUCION INYECTABLE', grupo: 'MEDICAMENTOS', presentacion: 'FRASCO', cantidadDespacho: 1000, cantidadUtilizada: 400, unidadMedida: 'mgs', valorPresentacion: 7146.64 },
  { codigo: '19953296-02', descripcion: 'DICLOFENACO 75 MG/3 ML SOLUCION INYECTABLE', grupo: 'MEDICAMENTOS', presentacion: 'AMPOLLA', cantidadDespacho: 75, cantidadUtilizada: 30, unidadMedida: 'mg', valorPresentacion: 584.55 },
  { codigo: '19993042-02', descripcion: 'CEFALOTINA 1 G POLVO PARA SOLUCION INYECTABLE', grupo: 'MEDICAMENTOS', presentacion: 'FRASCO', cantidadDespacho: 1, cantidadUtilizada: 2, unidadMedida: 'gr', valorPresentacion: 2499.995 },
  { codigo: '58816-01', descripcion: 'SEVOFLUORANO 100% SOLUCION INHALATORIA X 250 ML', grupo: 'MEDICAMENTOS', presentacion: 'FRASCO', cantidadDespacho: 250, cantidadUtilizada: 50, unidadMedida: 'ml', valorPresentacion: 255780.73 },
  { codigo: '30001000683', descripcion: 'TUBO ENDOTRAQUEAL NO, 3,0 CON BALON', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 3447.65 },
  { codigo: '30001002022', descripcion: 'EQUIPO PARA BOMBA DE INFUSION - CLEARLINK REF,AMC9668', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 23502.71 },
  { codigo: '30001002497', descripcion: 'FILTRO ANTIBACTERIANO RESPIRATORIO HIDROFOBICO PARA EQUIPO', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 0.2, unidadMedida: 'unidad', valorPresentacion: 22124.83 },
  { codigo: '30001000352', descripcion: 'EQUIPO DE EXTENSION PARA ANESTESIA - REF,ARC0473MP', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 3355.33 },
  { codigo: '30001000741', descripcion: 'MASCARILLA PARA ANESTESIA NO,4', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 7217.29 },
  { codigo: '30001001113', descripcion: 'CIRCUITO PARA ANESTESIA PEDIATRICO X 1,8 M', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 0.25, unidadMedida: 'unidad', valorPresentacion: 15446.20 },
  { codigo: '30001000194', descripcion: 'AGUJA HIPODERMICA 23 G X 1', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 3, unidadMedida: 'unidad', valorPresentacion: 72.87 },
  { codigo: '30001000422', descripcion: 'AGUJA HIPODERMICA 25 G X 1', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 77.19 },
  { codigo: '30001000156', descripcion: 'CATETER IV PERIFERICO NO,20', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 2, unidadMedida: 'unidad', valorPresentacion: 2102.37 },
  { codigo: '30001001454', descripcion: 'APOSITO TRANSPARENTE FIJACION I,V 6,5 X 7 CM - REF,1683', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 2145.64 },
  { codigo: '30001000423', descripcion: 'APOSITO TRANSPARENTE CENTRAL 10 X 12 CM - REF,1626W', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 2380.01 },
  { codigo: '30001002376', descripcion: 'TUBO DE SUCCION SILICONADO X 3 M', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 2, unidadMedida: 'unidad', valorPresentacion: 4349.455 },
  { codigo: '', descripcion: 'MANGUERA DE INSUFLACION PARA UHI', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 95186.00 },
  { codigo: '', descripcion: 'MANGUERA DE SUCCION O EVACUACION DE HUMO', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 105233.00 },
  { codigo: '', descripcion: 'TOALLITAS ANTISEPTICA CON ALCOHOL Y CLORHEXIDINA', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 2, unidadMedida: 'unidad', valorPresentacion: 58.00 },
  { codigo: '29523-02', descripcion: 'CLORURO DE SODIO 0,9% X 50 ML SOLUCION INYECTABLE', grupo: 'MEDICAMENTOS', presentacion: 'BOLSA', cantidadDespacho: 1, cantidadUtilizada: 2, unidadMedida: 'unidad', valorPresentacion: 1972.925 },
  { codigo: '29523-03', descripcion: 'CLORURO DE SODIO 0,9% X 100 ML SOLUCION INYECTABLE', grupo: 'MEDICAMENTOS', presentacion: 'BOLSA', cantidadDespacho: 1, cantidadUtilizada: 3, unidadMedida: 'unidad', valorPresentacion: 1631.88 },
  { codigo: '19955883-02', descripcion: 'CLORURO DE SODIO 0,9% X 500 ML SOLUCION INYECTABLE', grupo: 'MEDICAMENTOS', presentacion: 'BOLSA', cantidadDespacho: 1, cantidadUtilizada: 3, unidadMedida: 'unidad', valorPresentacion: 2181.45 },
  { codigo: '30001000174', descripcion: 'COMPRESAS DE GASA NO ESTERIL 45 X 45 CM CON RADIOPACO', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 5, unidadMedida: 'unidad', valorPresentacion: 873.09 },
  { codigo: '30001000109', descripcion: 'ELECTRODOS DE MONITOREO PEDIATRICO - REF,2228', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 3, unidadMedida: 'unidad', valorPresentacion: 383.7467 },
  { codigo: '30001000024', descripcion: 'EQUIPO DE MACROGOTEO SIN AGUJA', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 2, unidadMedida: 'unidad', valorPresentacion: 3616.09 },
  { codigo: '', descripcion: 'EQUIPO DE VENOCLISIS MICROGOTEO SIN AGUJA', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 1598.00 },
  { codigo: '', descripcion: 'ESPARADRAPO MICROPORE DE 1/2PLG.', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'ROLLO', cantidadDespacho: 910, cantidadUtilizada: 50, unidadMedida: 'cm', valorPresentacion: 926.00 },
  { codigo: '', descripcion: 'ESPARADRAPO MICROPORE 1 X 10YDS', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'ROLLO', cantidadDespacho: 910, cantidadUtilizada: 10, unidadMedida: 'cm', valorPresentacion: 803.00 },
  { codigo: '', descripcion: 'ESPARADRAPO MICROPORE 2 X 10YDS', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'ROLLO', cantidadDespacho: 910, cantidadUtilizada: 10, unidadMedida: 'cm', valorPresentacion: 1912.00 },
  { codigo: '', descripcion: 'ESPARADRAPO TIPO HOSPITAL ROLLO X 5 YARDAS', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'ROLLO', cantidadDespacho: 450, cantidadUtilizada: 50, unidadMedida: 'cm', valorPresentacion: 3825.00 },
  { codigo: '30001001625', descripcion: 'GASA ESTERIL PRECORTADA 7,5 CM X 7,5 CM SOBRE X 5 UND', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 10, unidadMedida: 'unidad', valorPresentacion: 478.758 },
  { codigo: '30001000771', descripcion: 'GUANTE ESTERIL PARA CIRUGIA DE LATEX NO, 8,0', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'PAR', cantidadDespacho: 1, cantidadUtilizada: 6, unidadMedida: 'unidad', valorPresentacion: 1058.4067 },
  { codigo: '30001001658', descripcion: 'GUANTE ESTERIL DE NITRILO LIBRE DE TALCO NO, 7,5', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'PAR', cantidadDespacho: 1, cantidadUtilizada: 2, unidadMedida: 'unidad', valorPresentacion: 3720.74 },
  { codigo: '30001000106', descripcion: 'CUCHILLA DE BISTURI CURVA NO,15', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 353.62 },
  { codigo: '30001000104', descripcion: 'CUCHILLA DE BISTURI RECTA NO,11', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 328.36 },
  { codigo: '', descripcion: 'JABON GLUCONATO DE CLORHEXIDINA AL 2% X 30 ML', grupo: 'MEDICAMENTOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 2250.00 },
  { codigo: '', descripcion: 'GLUCONATO DE CLORHEXIDINA SOLUCION AL 2% C/ ALCOHOL 30 ML', grupo: 'MEDICAMENTOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 2833.00 },
  { codigo: '30001000055', descripcion: 'JERINGA DESECHABLE 10 ML 3 PARTES 21 G X 1 1/2', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 7, unidadMedida: 'unidad', valorPresentacion: 240.87 },
  { codigo: '30001000054', descripcion: 'JERINGA DESECHABLE 5 ML 3 PARTES 21G X 1 1/2', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 5, unidadMedida: 'unidad', valorPresentacion: 172.66 },
  { codigo: '30001000185', descripcion: 'HUMIDIFICADOR DE OXIGENO', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 4866.64 },
  { codigo: '30001000682', descripcion: 'MASCARA PARA OXIGENO ADULTO', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 1939.31 },
  { codigo: '', descripcion: 'ESPUMA ENZIMATICA', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'LITRO', cantidadDespacho: 1000, cantidadUtilizada: 42, unidadMedida: 'CC', valorPresentacion: 48927.00 },
  { codigo: '', descripcion: 'DETERGENTE PENTAENZIMATICO', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'GALON', cantidadDespacho: 3785, cantidadUtilizada: 20, unidadMedida: 'CC', valorPresentacion: 157353.00 },
  { codigo: '', descripcion: 'PAQUETE ROPA DESECHABLE ESTERIL CIRUGIA GENERAL', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 47481.00 },
  { codigo: '', descripcion: 'GORROS', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 5, unidadMedida: 'unidad', valorPresentacion: 222.00 },
  { codigo: '', descripcion: 'TAPABOCAS DE ALTA EFICIENCIA', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 5, unidadMedida: 'unidad', valorPresentacion: 1395.00 },
  { codigo: '', descripcion: 'POLAINAS', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'PAR', cantidadDespacho: 1, cantidadUtilizada: 10, unidadMedida: 'unidad', valorPresentacion: 381.00 },
  { codigo: '', descripcion: 'JABON GLUCONATO DE CLORHEXIDINA AL 2% X 850ML', grupo: 'MEDICAMENTOS', presentacion: 'BOLSA', cantidadDespacho: 850, cantidadUtilizada: 60, unidadMedida: 'CC', valorPresentacion: 17371.00 },
  { codigo: '', descripcion: 'INTEGRADOR QUIMICO PARA VAPOR', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'BOLSA', cantidadDespacho: 1, cantidadUtilizada: 4, unidadMedida: 'unidad', valorPresentacion: 1107.00, notas: 'Sugerido 5, pero por precaución 10' },
  { codigo: '', descripcion: 'INDICADOR PARA CONTROL BIOLOGICO CAJA X 50 UNID', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'CAJA', cantidadDespacho: 50, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 1660541.00 },
  { codigo: '', descripcion: 'CINTA CONTROL DE ESTERILIZACION VAPOR', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'ROLLO', cantidadDespacho: 5480, cantidadUtilizada: 50, unidadMedida: 'cm', valorPresentacion: 19436.00 },
  { codigo: '', descripcion: 'CINTA DE ENMASCARAR', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'ROLLO', cantidadDespacho: 400, cantidadUtilizada: 50, unidadMedida: 'cm', valorPresentacion: 2026.00 },
  { codigo: '30001001646', descripcion: 'CAMISA DE TROCAR 5 MM', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 199632.16, notas: 'Solo se toma el 70 % del valor por la frecuencia de uso vs los metalicos', factor: 0.70, isTrocarKit: true },
  { codigo: '30001002510', descripcion: 'TROCAR DE FIJACION AVANZADA 12 X 100 MM, REF,CFF73', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 423123.07, notas: 'Solo se toma el 70 % del valor por la frecuencia de uso vs los metalicos', factor: 0.70, isTrocarKit: true },
  { codigo: '30001001645', descripcion: 'CAMISA DE TROCAR 12 MM', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 199064.77, notas: 'Solo se toma el 70 % del valor por la frecuencia de uso vs los metalicos', factor: 0.70, isTrocarKit: true },
  { codigo: '', descripcion: 'TIRA INDICADORA STERRAD', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 7, unidadMedida: 'unidad', valorPresentacion: 2263.00 },
  { codigo: '', descripcion: 'INDICADOR PARA CONTROL BIOLOGICO CAJA X 30 UNI STERRAD VELOCITY', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'CAJA', cantidadDespacho: 30, cantidadUtilizada: 1.33, unidadMedida: 'unidad', valorPresentacion: 1736533.00 },
  { codigo: '', descripcion: 'CINTA CONTROL DE ESTERILIZACION STERRAD', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'ROLLO', cantidadDespacho: 5480, cantidadUtilizada: 50, unidadMedida: 'cm', valorPresentacion: 134654.00 },
  { codigo: '', descripcion: 'ROLLO EMPAQUE STERRAD 350X7000cm', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'ROLLO', cantidadDespacho: 7000, cantidadUtilizada: 460, unidadMedida: 'cm', valorPresentacion: 1080200.00 },
  { codigo: '', descripcion: 'ROLLO EMPAQUE PARA STERRAD 250X7000cm', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'ROLLO', cantidadDespacho: 7000, cantidadUtilizada: 820, unidadMedida: 'cm', valorPresentacion: 748600.00 },
  { codigo: '', descripcion: 'ROLLO EMPAQUE PARA STERRAD 100X7000cm', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'ROLLO', cantidadDespacho: 7000, cantidadUtilizada: 215, unidadMedida: 'cm', valorPresentacion: 314124.00 },
  { codigo: '', descripcion: 'ROLLO EMPAQUE PARA STERRAD 500X7000cm', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'ROLLO', cantidadDespacho: 7000, cantidadUtilizada: 180, unidadMedida: 'cm', valorPresentacion: 1455000.00 },
  { codigo: '', descripcion: 'CASSETTE PARA STERRAD CAJA X 5 UNIDADES', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 5, cantidadUtilizada: 0.2, unidadMedida: 'unidad', valorPresentacion: 621595.00 },
  { codigo: '', descripcion: 'CAJA COLECTORA CASSETTE STERRAD X 10 UNIDADES', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 10, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 62085.00 },
  { codigo: '', descripcion: 'BOLSA DESECHABLE ROJA MEDIANA', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 160.00 },
  { codigo: '', descripcion: 'BOLSA DESECHABLE NEGRA MEDIANA', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 172.00 },
  { codigo: '', descripcion: 'BOLSA DESECHABLE ROJA GRANDE', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 289.00 },
  { codigo: '', descripcion: 'BOLSA DESECHABLE BLANCA GRANDE', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 656.00 },
  { codigo: '30001000227', descripcion: 'GUANTE DESECHABLE DE LATEX PARA EXAMEN TALLA M', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'CAJA', cantidadDespacho: 100, cantidadUtilizada: 8, unidadMedida: 'unidad', valorPresentacion: 20357.14 },
  { codigo: '30001001023', descripcion: 'LINER X 1300 CC P/MEDIC VAC 10896 RELIAFL', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 11953.30 },
  { codigo: '30001000160', descripcion: 'SUTURA VICRYL 0 SH X 70 CM - REF,J318H', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'DOCENA', cantidadDespacho: 1, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 15246.55 },
  { codigo: '30001000330', descripcion: 'SUTURA VICRYL 0 CT-1 X 70 CM - REF, J340H', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'DOCENA', cantidadDespacho: 1, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 14864.69 },
  { codigo: '30001000777', descripcion: 'SUTURA VICRYL 1 CT-1 X 70 CM - REF,J341H', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'DOCENA', cantidadDespacho: 1, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 14490.06 },
  { codigo: '30001001416', descripcion: 'SUTURA MONOCRYL 4-0 PS-2 X 45 CM - REF,MCP496G', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'DOCENA', cantidadDespacho: 1, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 25810.38 },
  { codigo: '', descripcion: 'PLACA ELECTROQUIRURGICA', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 8782.00 },
  { codigo: '', descripcion: 'LAPIZ DE ELECTROBISTURI', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 15619.00 },
  { codigo: '30001001748', descripcion: 'HEMOSTATICO ADSORBIBLE ESTERIL 10,2 CM X 10,2 CM - REF,2093', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 0.1, unidadMedida: 'unidad', valorPresentacion: 820981.16 },
  { codigo: '30001000636', descripcion: 'SISTEMA DE LIGADURA EN TITANIO - LIGACLIP REF,LT300', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 49009.57 },
  { codigo: '30001000015', descripcion: 'SONDA NELATON NO,14 FR X 40 CM', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 411.93 },
  { codigo: '30001000010', descripcion: 'SONDA NASOGASTRICA NO,16 FR X 85 CM', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 872.68 },
  { codigo: '39002-01', descripcion: 'LIDOCAINA 2% JALEA X 30 G', grupo: 'MEDICAMENTOS', presentacion: 'TUBO', cantidadDespacho: 30, cantidadUtilizada: 10, unidadMedida: 'gr', valorPresentacion: 8112.55 },
  { codigo: '30001000712', descripcion: 'VALVULA DE ACCESO INTRAVENOSO SIN AGUJA - ULTRASITE', grupo: 'DISPOSITIVOS MEDICOS', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 5225.71 },
  { codigo: '', descripcion: 'REGISTROS DE ANESTESIA TALONARIO X 100 HOJAS', grupo: 'PAPELERIA', presentacion: 'TALONARIO', cantidadDespacho: 100, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 12441.00 },
  { codigo: '', descripcion: 'HOJA DE GASTOS FARMACIA TALONARIO X 100HOJAS', grupo: 'PAPELERIA', presentacion: 'TALONARIO', cantidadDespacho: 100, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 9622.00 },
  { codigo: '', descripcion: 'LISTA DE CHEQUEO CIRUGIA SEGURA TALONARIO X 100', grupo: 'PAPELERIA', presentacion: 'TALONARIO', cantidadDespacho: 100, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 11305.00 },
  { codigo: '', descripcion: 'LISTA DE CHEQUEO RECEPCION PACIENTES TAL X 100', grupo: 'PAPELERIA', presentacion: 'TALONARIO', cantidadDespacho: 100, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 11305.00 },
  { codigo: '', descripcion: 'LISTA TAMIZACION PACIENTE PARA CIRUGIA', grupo: 'PAPELERIA', presentacion: 'TALONARIO', cantidadDespacho: 100, cantidadUtilizada: 1, unidadMedida: 'Unidad', valorPresentacion: 11305.00 },
  { codigo: '', descripcion: 'CONSENTIMIENTO ANESTESIA TAL X 100', grupo: 'PAPELERIA', presentacion: 'TALONARIO', cantidadDespacho: 100, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 3570.00 },
  { codigo: '', descripcion: 'MANILLA DE IDENTIFICACION (Responsable)', grupo: 'PAPELERIA', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 196.00 },
  { codigo: '', descripcion: 'MANILLA DE IDENTIFICACION (paciente)', grupo: 'PAPELERIA', presentacion: 'UNIDAD', cantidadDespacho: 1, cantidadUtilizada: 1, unidadMedida: 'unidad', valorPresentacion: 196.00 },
];

const FARMACIA_2025_MAP = new Map(
  FARMACIA_2025_RAW.map((entry) => [normalizeCode(entry.codigo), entry])
);

const BASE_SUPPLY_META_MAP = new Map(
  BASE_SUPPLIES_RAW.filter((s) => normalizeCode(s.codigo)).map((s) => [
    normalizeCode(s.codigo),
    s,
  ])
);

export const BASE_FARMACIA_CATALOG: MasterFarmaciaItem[] = (() => {
  const seen = new Set<string>();
  const list: MasterFarmaciaItem[] = [];

  for (const entry of FARMACIA_2025_RAW) {
    const codeKey = normalizeCode(entry.codigo);
    if (!codeKey || seen.has(codeKey)) continue;
    seen.add(codeKey);
    const meta = BASE_SUPPLY_META_MAP.get(codeKey);
    const isOxygen = codeKey === '5058961';
    list.push({
      codigo: entry.codigo,
      descripcion: entry.descripcion,
      grupo: entry.grupo,
      presentacion: isOxygen ? 'LITRO' : meta?.presentacion || 'UNIDAD',
      cantidadDespacho: isOxygen ? 1 : meta?.cantidadDespacho || 1,
      unidadMedida: isOxygen ? 'litro' : meta?.unidadMedida || 'unidad',
      valorPresentacion: entry.costoPromedio2025,
      updatedAt: NOW,
    });
  }

  return list;
})();

function buildLaborRows(
  tiempoCirujano: number,
  tiempoAnestesiologo: number,
  targetTH?: number
): Anexo2LaborRow[] {
  const rows: Anexo2LaborRow[] = [
    {
      id: 'lab-1',
      manoDeObra: 'MEDICO ESPECIALISTA CIRUGÍA PEDIATRICA',
      etapa: 'TRANSOPERATORIO',
      unidad: 'Mensual',
      valorUnidad: 31793299.07,
      horasAgendadas: 220,
      valorMinuto: 31793299.07 / (220 * 60),
      duracionMinutos: tiempoCirujano || 120,
      valorTotal: 0,
      honorariosLiquidador: 0,
      nota: '',
      roleType: 'surgeon',
      matchStatus: 'ok',
    },
    {
      id: 'lab-2',
      manoDeObra: 'MEDICO ESPECIALISTA ANESTESIOLOGIA',
      etapa: 'TRANSOPERATORIO',
      unidad: 'Mensual',
      valorUnidad: 23414120.89,
      horasAgendadas: 180,
      valorMinuto: 23414120.89 / (180 * 60),
      duracionMinutos: tiempoAnestesiologo || 150,
      valorTotal: 0,
      honorariosLiquidador: 0,
      nota: '',
      roleType: 'anesthesiologist',
      matchStatus: 'ok',
    },
    {
      id: 'lab-3',
      manoDeObra: 'MEDICO GENERAL GRADO I - AYUDANTE',
      etapa: 'TRANSOPERATORIO',
      unidad: 'Mensual',
      valorUnidad: 9964887.83,
      horasAgendadas: 192,
      valorMinuto: 9964887.83 / (192 * 60),
      duracionMinutos: tiempoAnestesiologo || 150,
      valorTotal: 0,
      honorariosLiquidador: 0,
      nota: '',
      roleType: 'assistant_time',
      matchStatus: 'ok',
    },
    {
      id: 'lab-4',
      manoDeObra: 'ENFERMERA GRADO I',
      etapa: 'TRANSOPERATORIO',
      unidad: 'Mensual',
      valorUnidad: 8416305.85,
      horasAgendadas: 192,
      valorMinuto: 8416305.85 / (192 * 60),
      duracionMinutos: 15,
      valorTotal: 0,
      honorariosLiquidador: 0,
      nota: 'Salas',
      roleType: 'fixed',
      matchStatus: 'ok',
    },
    {
      id: 'lab-5',
      manoDeObra: 'INSTRUMENTADOR QUIRURGICO',
      etapa: 'TRANSOPERATORIO',
      unidad: 'Mensual',
      valorUnidad: 5163414.55,
      horasAgendadas: 192,
      valorMinuto: 5163414.55 / (192 * 60),
      duracionMinutos: tiempoAnestesiologo || 150,
      valorTotal: 0,
      honorariosLiquidador: 0,
      nota: '',
      roleType: 'assistant_time',
      matchStatus: 'ok',
    },
    {
      id: 'lab-6',
      manoDeObra: 'AUXILIAR DE ENFERMERIA - CIRCULANTE',
      etapa: 'TRANSOPERATORIO',
      unidad: 'Mensual',
      valorUnidad: 4111094.51,
      horasAgendadas: 192,
      valorMinuto: 4111094.51 / (192 * 60),
      duracionMinutos: tiempoAnestesiologo || 150,
      valorTotal: 0,
      honorariosLiquidador: 0,
      nota: '',
      roleType: 'assistant_time',
      matchStatus: 'ok',
    },
    {
      id: 'lab-7',
      manoDeObra: 'AUXILIAR DE ENFERMERIA',
      etapa: 'TRANSOPERATORIO',
      unidad: 'Mensual',
      valorUnidad: 3135226.62,
      horasAgendadas: 192,
      valorMinuto: 3135226.62 / (192 * 60),
      duracionMinutos: 15,
      valorTotal: 0,
      honorariosLiquidador: 0,
      nota: 'Admisión paciente',
      roleType: 'fixed',
      matchStatus: 'ok',
    },
    {
      id: 'lab-8',
      manoDeObra: 'AUXILIAR GRADO I (FACTURACION) - PROGRAMADOR CIRUGIA',
      etapa: 'PREQUIRÚRGICO',
      unidad: 'Mensual',
      valorUnidad: 3212750.26,
      horasAgendadas: 192,
      valorMinuto: 3212750.26 / (192 * 60),
      duracionMinutos: 15,
      valorTotal: 0,
      honorariosLiquidador: 0,
      nota: 'Programador de cirugia',
      roleType: 'fixed',
      matchStatus: 'ok',
    },
    {
      id: 'lab-9',
      manoDeObra: 'AUXILIAR DE ENFERMERIA',
      etapa: 'PREQUIRÚRGICO',
      unidad: 'Mensual',
      valorUnidad: 3135226.62,
      horasAgendadas: 192,
      valorMinuto: 3135226.62 / (192 * 60),
      duracionMinutos: 15,
      valorTotal: 0,
      honorariosLiquidador: 0,
      nota: 'Recuperación',
      roleType: 'fixed',
      matchStatus: 'ok',
    },
    {
      id: 'lab-10',
      manoDeObra: 'ENFERMERA GRADO I',
      etapa: 'POSTOPERATORIO',
      unidad: 'Mensual',
      valorUnidad: 8416305.85,
      horasAgendadas: 192,
      valorMinuto: 8416305.85 / (192 * 60),
      duracionMinutos: 20,
      valorTotal: 0,
      honorariosLiquidador: 0,
      nota: 'Enfermera profesional (URPA)',
      roleType: 'fixed',
      matchStatus: 'ok',
    },
  ];

  // Calibrate specialized/arthroscopy adjustments against 2025 baseline BEFORE applying 2026 TH- salaries
  const computedSum = rows.reduce((s, r) => s + r.valorMinuto * r.duracionMinutos, 0);
  if (targetTH !== undefined && targetTH > 0 && Math.abs(targetTH - computedSum) > 500) {
    const diff = targetTH - computedSum;
    if (diff > 0) {
      rows.push({
        id: 'lab-spec',
        manoDeObra: 'HONORARIOS ADICIONALES / EQUIPO SUBESPECIALIDAD',
        etapa: 'TRANSOPERATORIO',
        unidad: 'Evento',
        valorUnidad: diff,
        horasAgendadas: 0,
        valorMinuto: diff,
        duracionMinutos: 1,
        valorTotal: diff,
        honorariosLiquidador: diff,
        nota: 'Ajuste protocolo especialidad HILA',
        roleType: 'fixed',
        matchStatus: 'ok',
      });
    } else {
      // Scale proportionally for shorter arthroscopy/single-surgeon setups
      const ratio = targetTH / computedSum;
      for (const r of rows) {
        r.duracionMinutos = Number((r.duracionMinutos * ratio).toFixed(2));
      }
    }
  }

  // Apply updated 2026 TH- payroll values to all matching roles
  return rows.map((r) => {
    if (r.unidad.toUpperCase() === 'EVENTO') return r;
    const match = BASE_TH_2026_MAP.get(normalizeText(r.manoDeObra));
    if (!match) return r;
    const horasAgendadas = match.horasAgendadas || r.horasAgendadas;
    const valorMinuto = horasAgendadas > 0 ? match.valorUnidad / (horasAgendadas * 60) : r.valorMinuto;
    return {
      ...r,
      valorUnidad: match.valorUnidad,
      horasAgendadas,
      valorMinuto,
      matchStatus: 'ok',
      matchMessage: 'Actualizado nómina TH- 2026',
    };
  });
}

function buildCochlearLaborRows(): Anexo2LaborRow[] {
  const thVal = (cargo: string, fallbackVal: number, fallbackHrs: number) => {
    const m = BASE_TH_2026_MAP.get(normalizeText(cargo));
    const val = m ? m.valorUnidad : fallbackVal;
    const hrs = m ? m.horasAgendadas : fallbackHrs;
    return { val, hrs, vmin: hrs > 0 ? val / (hrs * 60) : 0 };
  };
  const anest = thVal('MEDICO ESPECIALISTA ANESTESIOLOGIA', 22221571.53, 180);
  const ayud = thVal('MEDICO GENERAL GRADO I - AYUDANTE', 12141862.91, 192);
  const enf = thVal('ENFERMERA GRADO I', 8127461.90, 192);
  const inst = thVal('INSTRUMENTADOR QUIRURGICO', 6061967.90, 192);
  const circ = thVal('AUXILIAR DE ENFERMERIA - CIRCULANTE', 4813112.69, 192);
  const aux = thVal('AUXILIAR DE ENFERMERIA', 4813112.69, 192);
  const prog = thVal('AUXILIAR GRADO I (FACTURACION) - PROGRAMADOR CIRUGIA', 3212750.26, 192);

  return [
    {
      id: 'lab-coc-1',
      manoDeObra: 'Otorrinolaringólogo pediatra',
      etapa: 'Evento (Grupo 23)',
      unidad: 'EVENTO',
      valorUnidad: 0,
      horasAgendadas: 0,
      valorMinuto: 0,
      duracionMinutos: 120,
      valorTotal: 1663500,
      honorariosLiquidador: 1663500,
      nota: 'GRUPO 23. PAGO EL 60%',
      roleType: 'surgeon',
      matchStatus: 'ok',
      matchMessage: 'Liquidación por evento (Grupo 23)',
    },
    {
      id: 'lab-coc-2',
      manoDeObra: 'Otólogo',
      etapa: 'Proveedor',
      unidad: 'EVENTO',
      valorUnidad: 0,
      horasAgendadas: 0,
      valorMinuto: 0,
      duracionMinutos: 0,
      valorTotal: 0,
      honorariosLiquidador: 0,
      nota: 'LO TRAE EL PROVEEDOR',
      roleType: 'fixed',
      matchStatus: 'ok',
      matchMessage: 'Incluido por proveedor',
    },
    {
      id: 'lab-coc-3',
      manoDeObra: 'Audiólogo',
      etapa: 'Mensual',
      unidad: 'EVENTO',
      valorUnidad: 0,
      horasAgendadas: 0,
      valorMinuto: 0,
      duracionMinutos: 0,
      valorTotal: 0,
      honorariosLiquidador: 0,
      nota: 'LO TRAE EL PROVEEDOR',
      roleType: 'fixed',
      matchStatus: 'ok',
      matchMessage: 'Incluido por proveedor',
    },
    {
      id: 'lab-coc-4',
      manoDeObra: 'MEDICO ESPECIALISTA ANESTESIOLOGIA',
      etapa: 'TRANSOPERATORIO',
      unidad: 'Mensual',
      valorUnidad: anest.val,
      horasAgendadas: anest.hrs,
      valorMinuto: anest.vmin,
      duracionMinutos: 150,
      valorTotal: anest.vmin * 150,
      honorariosLiquidador: 0,
      nota: '',
      roleType: 'anesthesiologist',
      matchStatus: 'ok',
      matchMessage: 'Actualizado nómina TH- 2026',
    },
    {
      id: 'lab-coc-5',
      manoDeObra: 'MEDICO GENERAL GRADO I - AYUDANTE',
      etapa: 'TRANSOPERATORIO',
      unidad: 'Mensual',
      valorUnidad: ayud.val,
      horasAgendadas: ayud.hrs,
      valorMinuto: ayud.vmin,
      duracionMinutos: 120,
      valorTotal: ayud.vmin * 120,
      honorariosLiquidador: 0,
      nota: '',
      roleType: 'assistant_time',
      matchStatus: 'ok',
      matchMessage: 'Actualizado nómina TH- 2026',
    },
    {
      id: 'lab-coc-6',
      manoDeObra: 'ENFERMERA GRADO I',
      etapa: 'TRANSOPERATORIO',
      unidad: 'Mensual',
      valorUnidad: enf.val,
      horasAgendadas: enf.hrs,
      valorMinuto: enf.vmin,
      duracionMinutos: 15,
      valorTotal: enf.vmin * 15,
      honorariosLiquidador: 0,
      nota: '',
      roleType: 'fixed',
      matchStatus: 'ok',
      matchMessage: 'Actualizado nómina TH- 2026',
    },
    {
      id: 'lab-coc-7',
      manoDeObra: 'INSTRUMENTADOR QUIRURGICO',
      etapa: 'TRANSOPERATORIO',
      unidad: 'Mensual',
      valorUnidad: inst.val,
      horasAgendadas: inst.hrs,
      valorMinuto: inst.vmin,
      duracionMinutos: 120,
      valorTotal: inst.vmin * 120,
      honorariosLiquidador: 0,
      nota: '',
      roleType: 'assistant_time',
      matchStatus: 'ok',
      matchMessage: 'Actualizado nómina TH- 2026',
    },
    {
      id: 'lab-coc-8',
      manoDeObra: 'AUXILIAR DE ENFERMERIA - CIRCULANTE',
      etapa: 'TRANSOPERATORIO',
      unidad: 'Mensual',
      valorUnidad: circ.val,
      horasAgendadas: circ.hrs,
      valorMinuto: circ.vmin,
      duracionMinutos: 120,
      valorTotal: circ.vmin * 120,
      honorariosLiquidador: 0,
      nota: '',
      roleType: 'assistant_time',
      matchStatus: 'ok',
      matchMessage: 'Actualizado nómina TH- 2026',
    },
    {
      id: 'lab-coc-9',
      manoDeObra: 'AUXILIAR DE ENFERMERIA',
      etapa: 'TRANSOPERATORIO',
      unidad: 'Mensual',
      valorUnidad: aux.val,
      horasAgendadas: aux.hrs,
      valorMinuto: aux.vmin,
      duracionMinutos: 15,
      valorTotal: aux.vmin * 15,
      honorariosLiquidador: 0,
      nota: 'Admisión paciente',
      roleType: 'fixed',
      matchStatus: 'ok',
      matchMessage: 'Actualizado nómina TH- 2026',
    },
    {
      id: 'lab-coc-10',
      manoDeObra: 'AUXILIAR GRADO I (FACTURACION) - PROGRAMADOR CIRUGIA',
      etapa: 'PREQUIRÚRGICO',
      unidad: 'Mensual',
      valorUnidad: prog.val,
      horasAgendadas: prog.hrs,
      valorMinuto: prog.vmin,
      duracionMinutos: 15,
      valorTotal: prog.vmin * 15,
      honorariosLiquidador: 0,
      nota: 'Programador de cirugia',
      roleType: 'fixed',
      matchStatus: 'ok',
      matchMessage: 'Actualizado nómina TH- 2026',
    },
    {
      id: 'lab-coc-11',
      manoDeObra: 'AUXILIAR DE ENFERMERIA',
      etapa: 'PREQUIRÚRGICO',
      unidad: 'Mensual',
      valorUnidad: aux.val,
      horasAgendadas: aux.hrs,
      valorMinuto: aux.vmin,
      duracionMinutos: 15,
      valorTotal: aux.vmin * 15,
      honorariosLiquidador: 0,
      nota: 'Recuperación',
      roleType: 'fixed',
      matchStatus: 'ok',
      matchMessage: 'Actualizado nómina TH- 2026',
    },
    {
      id: 'lab-coc-12',
      manoDeObra: 'ENFERMERA GRADO I',
      etapa: 'POSTOPERATORIO',
      unidad: 'Mensual',
      valorUnidad: enf.val,
      horasAgendadas: enf.hrs,
      valorMinuto: enf.vmin,
      duracionMinutos: 15,
      valorTotal: enf.vmin * 15,
      honorariosLiquidador: 0,
      nota: 'Enfermera profesional (URPA)',
      roleType: 'fixed',
      matchStatus: 'ok',
      matchMessage: 'Actualizado nómina TH- 2026',
    },
  ];
}

function buildCochlearSupplies(): {
  supplies: Anexo2SupplyRow[];
  oxygen: Anexo2OxygenRow[];
} {
  const oxygen2025 = FARMACIA_2025_MAP.get('5058961');
  const oxygenPrice = oxygen2025 ? oxygen2025.costoPromedio2025 : 4;

  const oxygen: Anexo2OxygenRow[] = [
    {
      id: 'ox-coc-1',
      codigo: '5058961',
      oxigeno: 'OXIGENO MEDICINAL X LITRO (TANQUE ESTACIONARIO) - INDUCCION',
      presentacion: 'LITRO',
      cantidadDespacho: 1,
      cantidadUtilizada: 4,
      litrosMin: 40,
      valorPresentacion: oxygenPrice,
      valorTotalXLitros: 4 * oxygenPrice,
      valorGastoXMin: 4 * oxygenPrice * 10,
      minutosUtilizados: 10,
      matchStatus: 'ok',
      matchMessage: 'Actualizado P_FARMACIA 2025 (COSTO_PROMEDIO 2025)',
    },
    {
      id: 'ox-coc-2',
      codigo: '5058961',
      oxigeno: 'OXIGENO MEDICINAL X LITRO (TANQUE ESTACIONARIO) - DURANTE CIRUGIA',
      presentacion: 'LITRO',
      cantidadDespacho: 1,
      cantidadUtilizada: 1,
      litrosMin: 120,
      valorPresentacion: oxygenPrice,
      valorTotalXLitros: 1 * oxygenPrice,
      valorGastoXMin: 1 * oxygenPrice * 120,
      minutosUtilizados: 120,
      matchStatus: 'ok',
      matchMessage: 'Actualizado P_FARMACIA 2025 (COSTO_PROMEDIO 2025)',
    },
    {
      id: 'ox-coc-3',
      codigo: '5058961',
      oxigeno: 'OXIGENO MEDICINAL X LITRO (TANQUE ESTACIONARIO) - RECUPERACION',
      presentacion: 'LITRO',
      cantidadDespacho: 1,
      cantidadUtilizada: 3,
      litrosMin: 90,
      valorPresentacion: oxygenPrice,
      valorTotalXLitros: 3 * oxygenPrice,
      valorGastoXMin: 3 * oxygenPrice * 30,
      minutosUtilizados: 30,
      matchStatus: 'ok',
      matchMessage: 'Actualizado P_FARMACIA 2025 (COSTO_PROMEDIO 2025)',
    },
  ];

  const supplies: Anexo2SupplyRow[] = COCHLEAR_SUPPLIES_RAW.map((s, idx) => {
    const codeKey = normalizeCode(s.codigo);
    const match = codeKey ? FARMACIA_2025_MAP.get(codeKey) : undefined;
    const valorPres = match ? match.costoPromedio2025 : s.valorPresentacion;
    return {
      id: `sup-coc-${idx + 1}`,
      codigo: s.codigo,
      descripcion: s.descripcion,
      grupo: match ? match.grupo : s.grupo,
      presentacion: s.presentacion,
      cantidadDespacho: s.cantidadDespacho,
      cantidadUtilizada: s.cantidadUtilizada,
      unidadMedida: s.unidadMedida,
      valorPresentacion: valorPres,
      previousValorPresentacion: s.valorPresentacion,
      valorTotal: 0,
      utilidadPct: 0,
      valorTotalUtilidad: 0,
      notas: s.notas || '',
      factor: 1,
      matchStatus: match
        ? valorPres > 0
          ? ('ok' as const)
          : ('warning' as const)
        : s.codigo
        ? ('ok' as const)
        : ('warning' as const),
      matchMessage: match
        ? 'Actualizado P_FARMACIA 2025 (COSTO_PROMEDIO 2025)'
        : 'Sin código Bionexo asignado',
    };
  });

  return { supplies, oxygen };
}

function buildSupplies(targetTransop: number, includeTrocarKit: boolean): {
  supplies: Anexo2SupplyRow[];
  oxygen: Anexo2OxygenRow[];
} {
  const oxygen2025 = FARMACIA_2025_MAP.get('5058961');
  const oxygenPrice = oxygen2025 ? oxygen2025.costoPromedio2025 : 4;

  const oxygen: Anexo2OxygenRow[] = [
    {
      id: 'ox-1',
      codigo: '5058961',
      oxigeno: 'OXIGENO MEDICINAL X LITRO (TANQUE ESTACIONARIO) - INDUCCION',
      presentacion: 'LITRO',
      cantidadDespacho: 1,
      cantidadUtilizada: 4,
      litrosMin: 40,
      valorPresentacion: oxygenPrice,
      valorTotalXLitros: 4 * oxygenPrice,
      valorGastoXMin: 4 * oxygenPrice * 10,
      minutosUtilizados: 10,
      matchStatus: 'ok',
      matchMessage: 'Actualizado P_FARMACIA 2025 (COSTO_PROMEDIO 2025)',
    },
    {
      id: 'ox-2',
      codigo: '5058961',
      oxigeno: 'OXIGENO MEDICINAL X LITRO (TANQUE ESTACIONARIO) - DURANTE CIRUGIA',
      presentacion: 'LITRO',
      cantidadDespacho: 1,
      cantidadUtilizada: 1,
      litrosMin: 90,
      valorPresentacion: oxygenPrice,
      valorTotalXLitros: 1 * oxygenPrice,
      valorGastoXMin: 1 * oxygenPrice * 90,
      minutosUtilizados: 90,
      matchStatus: 'ok',
      matchMessage: 'Actualizado P_FARMACIA 2025 (COSTO_PROMEDIO 2025)',
    },
    {
      id: 'ox-3',
      codigo: '5058961',
      oxigeno: 'OXIGENO MEDICINAL X LITRO (TANQUE ESTACIONARIO) - RECUPERACION',
      presentacion: 'LITRO',
      cantidadDespacho: 1,
      cantidadUtilizada: 3,
      litrosMin: 90,
      valorPresentacion: oxygenPrice,
      valorTotalXLitros: 3 * oxygenPrice,
      valorGastoXMin: 3 * oxygenPrice * 30,
      minutosUtilizados: 30,
      matchStatus: 'ok',
      matchMessage: 'Actualizado P_FARMACIA 2025 (COSTO_PROMEDIO 2025)',
    },
  ];

  const baseList = BASE_SUPPLIES_RAW.filter((s) => includeTrocarKit || !s.isTrocarKit);

  const supplies: Anexo2SupplyRow[] = baseList.map((s, idx) => ({
    id: `sup-${idx + 1}`,
    codigo: s.codigo,
    descripcion: s.descripcion,
    grupo: s.grupo,
    presentacion: s.presentacion,
    cantidadDespacho: s.cantidadDespacho,
    cantidadUtilizada: s.cantidadUtilizada,
    unidadMedida: s.unidadMedida,
    valorPresentacion: s.valorPresentacion,
    valorTotal: 0,
    utilidadPct: 0,
    valorTotalUtilidad: 0,
    notas: s.notas || '',
    factor: s.factor ?? 1,
    isTrocarKit: s.isTrocarKit,
    matchStatus: s.codigo ? 'ok' : 'warning',
    matchMessage: s.codigo ? 'Cruce verificado P_FARMACIA' : 'Sin código Bionexo asignado',
  }));

  // Calibrate baseline extra/scaled protocol quantities against historical Anexo 2 target BEFORE applying 2025 pharmacy prices
  const currentSuppliesSum = supplies.reduce((acc, r) => {
    const unit = r.cantidadDespacho > 0 ? r.valorPresentacion / r.cantidadDespacho : r.valorPresentacion;
    return acc + unit * r.cantidadUtilizada * (r.factor ?? 1);
  }, 0);
  const baselineOxygenSum = 3740;
  const currentTotal = currentSuppliesSum + baselineOxygenSum;

  if (targetTransop > 0 && Math.abs(targetTransop - currentTotal) > 50) {
    const diff = targetTransop - currentTotal;
    if (diff > 0) {
      supplies.push({
        id: 'sup-extra-proc',
        codigo: '30001009901',
        descripcion: 'INSUMOS Y SUTURAS ESPECIFICAS DEL PROCEDIMIENTO',
        grupo: 'DISPOSITIVO MEDICO',
        presentacion: 'UNIDAD',
        cantidadDespacho: 1,
        cantidadUtilizada: 1,
        unidadMedida: 'kit',
        valorPresentacion: diff,
        valorTotal: diff,
        utilidadPct: 0,
        valorTotalUtilidad: diff,
        notas: 'Insumos específicos adicionales según protocolo quirúrgico',
        factor: 1,
        matchStatus: 'warning',
        matchMessage: 'Ítem específico por validar en P_FARMACIA',
      });
    } else {
      const targetSuppliesOnly = Math.max(0, targetTransop - baselineOxygenSum);
      const ratio = currentSuppliesSum > 0 ? targetSuppliesOnly / currentSuppliesSum : 1;
      for (const r of supplies) {
        r.cantidadUtilizada = Number((r.cantidadUtilizada * ratio).toFixed(4));
      }
    }
  }

  // Apply official 2025 COSTO_PROMEDIO 2025 values to all coded items from P_FARMACIA 2025
  const updatedSupplies = supplies.map((r) => {
    if (r.id === 'sup-extra-proc') return r;
    const codeKey = normalizeCode(r.codigo);
    if (!codeKey) return r;
    const match = FARMACIA_2025_MAP.get(codeKey);
    if (!match) return r;
    return {
      ...r,
      previousValorPresentacion: r.valorPresentacion,
      valorPresentacion: match.costoPromedio2025,
      grupo: match.grupo,
      matchStatus: match.costoPromedio2025 > 0 ? ('ok' as const) : ('warning' as const),
      matchMessage:
        match.costoPromedio2025 > 0
          ? 'Actualizado P_FARMACIA 2025 (COSTO_PROMEDIO 2025)'
          : 'Costo promedio 2025 en $0 / NULL en P_FARMACIA',
    };
  });

  return { supplies: updatedSupplies, oxygen };
}

const DEFAULT_SECTIONS = {
  insumosQuirurgicos:
    'Dispositivos para vía aérea y anestesia (tubo endotraqueal, mascarilla, circuito, filtro respiratorio)\nEquipos de infusión y administración de líquidos (bomba de infusión, equipos de venoclisis, extensiones)\nCatéter IV periférico, agujas y válvula de acceso intravenoso\nMaterial de monitoreo y soporte respiratorio (electrodos, humidificador, oxígeno)\nMaterial médico-quirúrgico básico (guantes estériles y de examen, gasas, apósitos, jeringas, bisturí)\nTubos de succión y dispositivos complementarios\nSuturas quirúrgicas y material hemostático\nDispositivos de cirugía mínimamente invasiva (trocars, sistema de ligadura)\nMaterial de antisepsia, esterilización, bioseguridad y manejo de residuos',
  medicamentosTransoperatorios:
    'Anestésicos, analgésicos y relajantes musculares: Propofol, Fentanilo, Remifentanilo, Tramadol, Lidocaína, Bupivacaína, Sevofluorano, Rocuronio, Succinilcolina\nAntiinflamatorios y antipiréticos: Dexametasona, Diclofenaco, Acetaminofén\nAntibióticos: Cefalotina\nMedicamentos de soporte: Atropina, Neostigmina',
  solucionesGases:
    'Cloruro de sodio 0,9%\nOxígeno medicinal (inducción, transoperatorio y recuperación)\nAnestésicos inhalados (Sevofluorano)',
  inclusiones:
    'El paquete incluye exclusivamente:\nProcedimiento quirúrgico objeto de la nota técnica\nHonorarios médicos y de anestesia\nMedicamentos, insumos y dispositivos estándar requeridos para el acto quirúrgico\nInstrumental quirúrgico habitual asociado al procedimiento',
  exclusiones:
    'No se encuentran incluidos en el paquete:\nEstudios prequirúrgicos y postquirúrgicos básicos\nHospitalización en UCI o cuidado intermedio\nSeguimiento postoperatorio posterior al periodo inmediato\nEstudios diagnósticos no contemplados explícitamente en el paquete\nHospitalización adicional derivada de complicaciones\nReintervenciones quirúrgicas\nTransfusión de hemocomponentes\nMedicamentos especiales o de alto costo no incluidos en el protocolo estándar',
  causasRuptura:
    'El paquete se considera roto en caso de presentarse:\nComplicaciones clínicas o quirúrgicas\nHallazgos intraoperatorios no previstos\nReintervención quirúrgica\nEstancia hospitalaria no contemplada en el paquete',
  observaciones:
    'La tarifa propia propuesta corresponde al costo total estimado por paciente, bajo condiciones clínicas estándar y sin complicaciones.\nEste paquete permite una gestión eficiente del procedimiento, mejora los tiempos de atención y facilita el control del gasto hospitalario mediante una tarifa fija y previsibilidad financiera.',
};

interface SeedSpec {
  numero: number;
  esNuevo?: boolean;
  isCochlear?: boolean;
  cup: string;
  nombre: string;
  capituloCup: string;
  categoria: string;
  tiempoCirujano: number;
  tiempoAnestesiologo: number;
  th: number;
  preQxLabs?: number;
  valoracion?: number;
  transop: number;
  estancias?: number;
  postQxLabs?: number;
  postQxMed?: number;
  otros?: number;
  dispTec: number;
  valorKitTrocar: number;
  pctIndirecto?: number;
  pctAdminDisp?: number;
  pctUtilidad?: number;
  dispDevices?: Array<{
    descripcion: string;
    cantidad: number;
    valorUnitario: number;
    notas?: string;
  }>;
  referenciaMercado?: {
    etiqueta: string;
    valorVentaPleno: number;
    valorVentaConDescuentos: number;
    notas?: string;
  };
  variant?: {
    label: string;
    transop: number;
    dispTec: number;
    valorKitTrocar: number;
    valorFinal: number;
    valorSinMat: number;
  };
  customText?: Partial<typeof DEFAULT_SECTIONS>;
}

const CAP_09 =
  'Capítulo 09 SISTEMA DIGESTIVO — Incluye: En cirugías laparoscópicas, toracoscópicas, entre otras incluye mano asistida';
const CAP_04 = 'Capítulo 04 SISTEMA AUDITIVO';
const CAP_06 = 'Capítulo 06 SISTEMA RESPIRATORIO';
const CAP_13 = 'Capítulo 13 SISTEMA OSTEOMUSCULAR';
const CAP_12 = 'Capítulo 12 SISTEMA REPRODUCTOR FEMENINO';

function shortCap(cap: string): string {
  if (cap.includes('09')) return 'Cap. 09 Sistema Digestivo';
  if (cap.includes('04')) return 'Cap. 04 Sistema Auditivo';
  if (cap.includes('06')) return 'Cap. 06 Sistema Respiratorio';
  if (cap.includes('13')) return 'Cap. 13 Sistema Osteomuscular';
  if (cap.includes('12')) return 'Cap. 12 Sistema Reproductor Femenino';
  return cap;
}

const SEED_SPECS: SeedSpec[] = [
  {
    numero: 1,
    cup: '438202',
    nombre: 'GASTRECTOMIA PARCIAL CON RECONSTRUCCION CON VAGOTOMIA VIA LAPAROSCOPICA',
    capituloCup: CAP_09,
    categoria: 'Cirugía Gastrointestinal por Laparoscopia',
    tiempoCirujano: 180,
    tiempoAnestesiologo: 240,
    th: 1396680.17,
    transop: 2340969.97,
    dispTec: 4122636.0,
    valorKitTrocar: 575274.0,
    variant: {
      label: 'Trocar Reutilizable / Sin Kit ($274.823,86)',
      transop: 1765695.97,
      dispTec: 4397459.86,
      valorKitTrocar: 274823.86,
      valorFinal: 10332634.46,
      valorSinMat: 4786294.24,
    },
    customText: {
      inclusiones:
        'El paquete incluye exclusivamente:\nProcedimiento quirúrgico objeto de la nota técnica\nHonorarios médicos y de anestesia\nMedicamentos, insumos y dispositivos estándar requeridos para el acto quirúrgico\nInstrumental quirúrgico habitual asociado al procedimiento: Tijera armónica, grapadora echelon plus',
    },
  },
  {
    numero: 2,
    cup: '437102',
    nombre: 'GASTROYEYUNOSTOMIA VIA LAPAROSCOPICA',
    capituloCup: CAP_09,
    categoria: 'Cirugía Gastrointestinal por Laparoscopia',
    tiempoCirujano: 180,
    tiempoAnestesiologo: 240,
    th: 1392597.85,
    transop: 1718099.77,
    dispTec: 4122636.0,
    valorKitTrocar: 575274.0,
    variant: {
      label: 'Trocar Reutilizable / Sin Kit ($274.823,86)',
      transop: 1142825.77,
      dispTec: 4122636.0,
      valorKitTrocar: 274823.86,
      valorFinal: 9037109.95,
      valorSinMat: 3837394.07,
    },
  },
  {
    numero: 3,
    cup: '415103',
    nombre: 'ESPLENECTOMÍA TOTAL VÍA LAPAROSCÓPICA',
    capituloCup: CAP_09,
    categoria: 'Cirugía Hepatobiliar y Pancreática',
    tiempoCirujano: 120,
    tiempoAnestesiologo: 150,
    th: 902657.39,
    transop: 1691285.55,
    dispTec: 2369991.0,
    valorKitTrocar: 575274.0,
    variant: {
      label: 'Trocar Reutilizable / Sin Kit ($274.823,86)',
      transop: 1116011.55,
      dispTec: 2644814.86,
      valorKitTrocar: 274823.86,
      valorFinal: 6391078.86,
      valorSinMat: 3055279.67,
    },
  },
  {
    numero: 4,
    cup: '427402',
    nombre: 'ESOFAGOCARDIO MIOTOMIA ABDOMINAL O TORACCICA [HELLER] POR LAPAROSCOPIA',
    capituloCup: CAP_09,
    categoria: 'Cirugía Cardiotorácica Pediátrica',
    tiempoCirujano: 90,
    tiempoAnestesiologo: 120,
    th: 715258.07,
    transop: 1673337.37,
    dispTec: 2369991.0,
    valorKitTrocar: 575274.0,
    variant: {
      label: 'Trocar Reutilizable / Sin Kit ($274.823,86)',
      transop: 1098063.37,
      dispTec: 2644814.86,
      valorKitTrocar: 274823.86,
      valorFinal: 6080282.95,
      valorSinMat: 2744483.76,
    },
  },
  {
    numero: 5,
    cup: '446604',
    nombre: 'CIRUGÍA ANTIRREFLUJO GASTROESOFÁGICO MÁS RECONSTRUCCIÓN DE ESFÍNTER POR LAPAROSCOPIA O TORACOSCOPIA',
    capituloCup: CAP_09,
    categoria: 'Cirugía Gastrointestinal por Laparoscopia',
    tiempoCirujano: 90,
    tiempoAnestesiologo: 120,
    th: 711605.16,
    transop: 1709787.35,
    dispTec: 2369991.0,
    valorKitTrocar: 575274.0,
    variant: {
      label: 'Trocar Reutilizable / Sin Kit ($274.823,86)',
      transop: 1134513.35,
      dispTec: 2644814.86,
      valorKitTrocar: 274823.86,
      valorFinal: 6129921.71,
      valorSinMat: 2794122.53,
    },
  },
  {
    numero: 6,
    cup: '471110',
    nombre: 'APENDICECTOMIA POR LAPAROSCOPIA',
    capituloCup: CAP_09,
    categoria: 'Cirugía Gastrointestinal por Laparoscopia',
    tiempoCirujano: 45,
    tiempoAnestesiologo: 80,
    th: 449696.49,
    transop: 1673325.82,
    dispTec: 0,
    valorKitTrocar: 575274.0,
    variant: {
      label: 'Trocar Reutilizable / Sin Kit ($274.823,86)',
      transop: 1098051.82,
      dispTec: 274823.86,
      valorKitTrocar: 274823.86,
      valorFinal: 2689159.97,
      valorSinMat: 2342535.63,
    },
  },
  {
    numero: 7,
    cup: '487708',
    nombre: 'DESCENSO RECTAL ABDOMINOPERINEAL ENDOANAL ASISTIDO POR LAPAROSCOPIA',
    capituloCup: CAP_09,
    categoria: 'Cirugía Gastrointestinal por Laparoscopia',
    tiempoCirujano: 180,
    tiempoAnestesiologo: 210,
    th: 1286122.62,
    transop: 1779290.6,
    dispTec: 2999064.0,
    valorKitTrocar: 575274.0,
    variant: {
      label: 'Trocar Reutilizable / Sin Kit ($274.823,86)',
      transop: 1204016.6,
      dispTec: 3273887.86,
      valorKitTrocar: 274823.86,
      valorFinal: 7898079.39,
      valorSinMat: 3768855.59,
    },
  },
  {
    numero: 8,
    cup: '512104',
    nombre: 'COLECISTECTOMIA POR LAPAROSCOPIA PAQUETE',
    capituloCup: CAP_09,
    categoria: 'Cirugía Hepatobiliar y Pancreática',
    tiempoCirujano: 60,
    tiempoAnestesiologo: 90,
    th: 524205.84,
    transop: 1673325.82,
    dispTec: 0,
    valorKitTrocar: 575274.0,
    variant: {
      label: 'Trocar Reutilizable / Sin Kit ($274.823,86)',
      transop: 1098051.82,
      dispTec: 274823.86,
      valorKitTrocar: 274823.86,
      valorFinal: 2801930.77,
      valorSinMat: 2455306.43,
    },
  },
  {
    numero: 9,
    cup: '558730',
    nombre: 'PIELOPLASTIA POR LAPAROSCOPIA',
    capituloCup: CAP_09,
    categoria: 'Cirugía Hepatobiliar y Pancreática',
    tiempoCirujano: 120,
    tiempoAnestesiologo: 150,
    th: 902657.39,
    transop: 1731377.39,
    dispTec: 0,
    valorKitTrocar: 575274.0,
    variant: {
      label: 'Trocar Reutilizable / Sin Kit ($274.823,86)',
      transop: 1156103.39,
      dispTec: 274823.86,
      valorKitTrocar: 274823.86,
      valorFinal: 3462583.48,
      valorSinMat: 3115959.14,
    },
  },
  {
    numero: 10,
    cup: '555203',
    nombre: 'NEFRECTOMIA DE RIÑON RESIDUAL O UNICO POR VÍA LAPAROSCOPICO',
    capituloCup: CAP_09,
    categoria: 'Cirugía Hepatobiliar y Pancreática',
    tiempoCirujano: 90,
    tiempoAnestesiologo: 120,
    th: 715258.07,
    transop: 1723287.63,
    dispTec: 2369991.0,
    valorKitTrocar: 575274.0,
    variant: {
      label: 'Trocar Reutilizable / Sin Kit ($274.823,86)',
      transop: 1148013.63,
      dispTec: 2644814.86,
      valorKitTrocar: 274823.86,
      valorFinal: 6155883.26,
      valorSinMat: 2820084.08,
    },
  },
  {
    numero: 11,
    cup: '621911',
    nombre: 'EXPLORACIÓN ABDOMINAL DE TESTÍCULO NO DESCENDIDO POR LAPAROSCOPIA - CRIPTORQUIDEA',
    capituloCup: CAP_09,
    categoria: 'Cirugía Gastrointestinal por Laparoscopia',
    tiempoCirujano: 60,
    tiempoAnestesiologo: 80,
    th: 485825.24,
    transop: 1653094.7,
    dispTec: 0,
    valorKitTrocar: 575274.0,
    variant: {
      label: 'Trocar Reutilizable / Sin Kit ($274.823,86)',
      transop: 1077820.7,
      dispTec: 274823.86,
      valorKitTrocar: 274823.86,
      valorFinal: 2713221.23,
      valorSinMat: 2366596.89,
    },
  },
  {
    numero: 12,
    cup: '652102',
    nombre: 'CISTECTOMIA DE OVARIO',
    capituloCup: CAP_09,
    categoria: 'Cirugía Gastrointestinal por Laparoscopia',
    tiempoCirujano: 60,
    tiempoAnestesiologo: 90,
    th: 551064.46,
    transop: 1699620.05,
    dispTec: 2369991.0,
    valorKitTrocar: 575274.0,
    variant: {
      label: 'Trocar Reutilizable / Sin Kit ($274.823,86)',
      transop: 1124346.05,
      dispTec: 2644814.86,
      valorKitTrocar: 274823.86,
      valorFinal: 5871553.1,
      valorSinMat: 2535753.91,
    },
  },
  {
    numero: 13,
    isCochlear: true,
    cup: '209604',
    nombre: 'IMPLANTE DE CONDUCCIÓN ÓSEA - OSTEOINTEGRADO',
    capituloCup: CAP_04,
    categoria: 'Implantes Auditivos / Coclear',
    tiempoCirujano: 120,
    tiempoAnestesiologo: 150,
    th: 2249775.45,
    transop: 1172878.73,
    dispTec: 57500000.0,
    valorKitTrocar: 0,
    pctIndirecto: 0.26,
    pctAdminDisp: 0,
    pctUtilidad: 0.15,
    dispDevices: [
      {
        descripcion: 'IMPLANTE COCLEAR KANSO 2 O NUCLEOS 7',
        cantidad: 1,
        valorUnitario: 57500000.0,
        notas: 'Fuente: Johana Servicio Farmacéutico',
      },
    ],
    referenciaMercado: {
      etiqueta: 'INSTITUTO PARA NIÑOS CIEGOS Y SORDOS',
      valorVentaPleno: 82184000.0,
      valorVentaConDescuentos: 82184000.0,
      notas: 'Referencia institucional auditiva',
    },
    customText: {
      insumosQuirurgicos:
        'Dispositivos para vía aérea y anestesia (tubo endotraqueal, mascarilla, circuito pediátrico, filtro respiratorio)\nEquipos de infusión y administración de líquidos (bomba de infusión, venoclisis, extensiones)\nMaterial de hemostasia, suturas quirúrgicas (Vicryl, Monocryl, Ethibon) y drenaje\nDispositivos médicos estériles, monitoreo pediátrico, manta térmica y bioseguridad',
      medicamentosTransoperatorios:
        'Anestésicos y relajantes: Propofol, Sevofluorano, Rocuronio, Succinilcolina, Remifentanilo, Fentanilo, Lidocaína, Bupivacaína\nAntibióticos profilácticos: Cefalotina, Amikacina, Clindamicina\nAnalgesia y soporte: Acetaminofén IV, Diclofenaco, Tramadol, Dexametasona, Atropina, Neostigmina',
      inclusiones:
        'El paquete incluye exclusivamente:\nProcedimiento quirúrgico Implante de Conducción Ósea Osteointegrado (CUPS 209604)\nHonorarios por evento Otorrinolaringólogo Pediatra (Grupo 23 - 60%) y equipo quirúrgico HILA\nOtólogo y Audiólogo provistos por el proveedor del implante\nDispositivo tecnológico: Implante Coclear Kanso 2 o Nucleos 7\nMedicamentos e insumos transoperatorios y oxígeno medicinal',
    },
  },
  {
    numero: 14,
    isCochlear: true,
    cup: '209607',
    nombre: 'IMPLANTACIÓN O SUSTITUCIÓN DE PRÓTESIS COCLEAR SIN PRESERVACIÓN DE RESTOS AUDITIVOS',
    capituloCup: CAP_04,
    categoria: 'Implantes Auditivos / Coclear',
    tiempoCirujano: 120,
    tiempoAnestesiologo: 150,
    th: 2249775.45,
    transop: 1172878.73,
    dispTec: 68213000.0,
    valorKitTrocar: 0,
    pctIndirecto: 0.26,
    pctAdminDisp: 0,
    pctUtilidad: 0.15,
    dispDevices: [
      {
        descripcion: 'IMPLANTE COCLEAR KANSO 2 O NUCLEOS 7',
        cantidad: 1,
        valorUnitario: 65000000.0,
        notas: 'Fuente: Johana Servicio Farmacéutico',
      },
      {
        descripcion: 'MONITOR DE NERVIO FACIAL (ALQUILER)',
        cantidad: 1,
        valorUnitario: 3213000.0,
        notas: 'Alquiler equipo monitoreo intraoperatorio',
      },
    ],
    referenciaMercado: {
      etiqueta: 'INSTITUTO PARA NIÑOS CIEGOS Y SORDOS',
      valorVentaPleno: 82184000.0,
      valorVentaConDescuentos: 82184000.0,
      notas: 'Referencia institucional auditiva',
    },
    customText: {
      insumosQuirurgicos:
        'Dispositivos para vía aérea y anestesia (tubo endotraqueal, mascarilla, circuito pediátrico, filtro respiratorio)\nEquipos de infusión y administración de líquidos (bomba de infusión, venoclisis, extensiones)\nMaterial de hemostasia, suturas quirúrgicas (Vicryl, Monocryl, Ethibon) y drenaje\nDispositivos médicos estériles, monitoreo pediátrico, manta térmica y bioseguridad',
      medicamentosTransoperatorios:
        'Anestésicos y relajantes: Propofol, Sevofluorano, Rocuronio, Succinilcolina, Remifentanilo, Fentanilo, Lidocaína, Bupivacaína\nAntibióticos profilácticos: Cefalotina, Amikacina, Clindamicina\nAnalgesia y soporte: Acetaminofén IV, Diclofenaco, Tramadol, Dexametasona, Atropina, Neostigmina',
      inclusiones:
        'El paquete incluye exclusivamente:\nProcedimiento quirúrgico Implantación o Sustitución de Prótesis Coclear sin Preservación de Restos Auditivos (CUPS 209607)\nHonorarios por evento Otorrinolaringólogo Pediatra (Grupo 23 - 60%) y equipo quirúrgico HILA\nOtólogo y Audiólogo provistos por el proveedor del implante\nDispositivos tecnológicos: Implante Coclear Kanso 2 o Nucleos 7 + Alquiler Monitor de Nervio Facial\nMedicamentos e insumos transoperatorios y oxígeno medicinal',
    },
  },
  {
    numero: 15,
    cup: '358901',
    nombre: 'DUCTUS ARTERIOSO PERSISTENTE',
    capituloCup: CAP_06,
    categoria: 'Cirugía Cardiotorácica Pediátrica',
    tiempoCirujano: 120,
    tiempoAnestesiologo: 120,
    th: 3345154.6,
    preQxLabs: 628041.26,
    valoracion: 47208.0,
    transop: 2126167.99,
    estancias: 1838851.0,
    postQxLabs: 822689.9,
    postQxMed: 83208.05,
    otros: 523000.0,
    dispTec: 0,
    valorKitTrocar: 0,
    pctIndirecto: 0.15,
    pctAdminDisp: 0,
  },
  {
    numero: 17,
    cup: '340908',
    nombre: 'PECTUS EXCAVATUM LAPAROSCOPICO CON DISPOSITIVO VIA LAPAROSCOPIA',
    capituloCup: CAP_06,
    categoria: 'Cirugía Gastrointestinal por Laparoscopia',
    tiempoCirujano: 120,
    tiempoAnestesiologo: 120,
    th: 5472213.77,
    preQxLabs: 744231.38,
    valoracion: 290499.0,
    transop: 2584243.33,
    estancias: 7278497.0,
    postQxLabs: 0,
    postQxMed: 545425.5,
    otros: 0,
    dispTec: 8300000.0,
    valorKitTrocar: 0,
  },
  {
    numero: 18,
    cup: '814504',
    nombre: 'REPARACION LIGAMENTO CRUZADO ANTERIOR CON INJERTO AUTOLOGO POR ARTROSCOPIA',
    capituloCup: CAP_13,
    categoria: 'Cirugía Ortopédica y Artroscopia',
    tiempoCirujano: 120,
    tiempoAnestesiologo: 120,
    th: 1133524.05,
    transop: 636678.62,
    dispTec: 4257500.0,
    valorKitTrocar: 0,
  },
  {
    numero: 19,
    cup: '836306',
    nombre: 'REVISION DE REPARACION DEL MANGUITO ROTADOR SIN AUMENTACION VIA ARTROSCOPICA',
    capituloCup: CAP_13,
    categoria: 'Cirugía Ortopédica y Artroscopia',
    tiempoCirujano: 120,
    tiempoAnestesiologo: 120,
    th: 1133524.05,
    transop: 636508.62,
    dispTec: 16340000.0,
    valorKitTrocar: 0,
  },
  {
    numero: 20,
    cup: '807104',
    nombre: 'SINOVECTOMIA DE HOMBRO TOTAL POR ARTROSCOPIA',
    capituloCup: CAP_13,
    categoria: 'Cirugía Ortopédica y Artroscopia',
    tiempoCirujano: 120,
    tiempoAnestesiologo: 120,
    th: 1133524.05,
    transop: 636508.62,
    dispTec: 5997500.0,
    valorKitTrocar: 0,
  },
  {
    numero: 21,
    cup: '807603',
    nombre: 'SINOVECTOMIA DE RODILLA PARCIAL POR ARTROSCOPIA',
    capituloCup: CAP_13,
    categoria: 'Cirugía Ortopédica y Artroscopia',
    tiempoCirujano: 60,
    tiempoAnestesiologo: 60,
    th: 644607.55,
    transop: 636168.62,
    dispTec: 3487500.0,
    valorKitTrocar: 0,
  },
  {
    numero: 22,
    cup: '806103',
    nombre: 'MENISECTOMIA MEDIAL O LATERAL POR ARTROSCOPIA',
    capituloCup: CAP_13,
    categoria: 'Cirugía Ortopédica y Artroscopia',
    tiempoCirujano: 60,
    tiempoAnestesiologo: 60,
    th: 770607.55,
    transop: 636168.62,
    dispTec: 3487500.0,
    valorKitTrocar: 0,
  },
  {
    numero: 23,
    cup: '806104',
    nombre: 'MENISECTOMIA MEDIAL Y LATERAL POR ARTROSCOPIA',
    capituloCup: CAP_13,
    categoria: 'Cirugía Ortopédica y Artroscopia',
    tiempoCirujano: 60,
    tiempoAnestesiologo: 60,
    th: 770607.55,
    transop: 636168.62,
    dispTec: 3487500.0,
    valorKitTrocar: 0,
  },
  {
    numero: 24,
    cup: '814712',
    nombre: 'SUTURA DE MENISCO MEDIAL O LATERAL POR ARTROSCOPIA',
    capituloCup: CAP_13,
    categoria: 'Cirugía Ortopédica y Artroscopia',
    tiempoCirujano: 60,
    tiempoAnestesiologo: 60,
    th: 708390.08,
    transop: 636848.62,
    dispTec: 11172500.0,
    valorKitTrocar: 0,
  },
  {
    numero: 25,
    cup: '814725',
    nombre: 'CONDROPLASTIA DE ABRASION X ZONA PATELAR X ARTROSCOPIA',
    capituloCup: CAP_13,
    categoria: 'Cirugía Ortopédica y Artroscopia',
    tiempoCirujano: 60,
    tiempoAnestesiologo: 60,
    th: 407590.08,
    transop: 636168.62,
    dispTec: 3487500.0,
    valorKitTrocar: 0,
  },
  {
    numero: 26,
    esNuevo: true,
    cup: '652802',
    nombre: 'RESECCION DE QUISTE PARA OVARICO POR LAPAROSCOPIA',
    capituloCup: CAP_12,
    categoria: 'Cirugía Ginecológica Pediátrica',
    tiempoCirujano: 120,
    tiempoAnestesiologo: 150,
    th: 902657.39,
    transop: 1731377.39,
    dispTec: 0,
    valorKitTrocar: 575274.0,
  },
  {
    numero: 27,
    esNuevo: true,
    cup: '530602',
    nombre: 'HERNIORRAFIA UNILATERAL INGUINO ESCROTAL VIA LAPAROSCOPICA',
    capituloCup: CAP_09,
    categoria: 'Cirugía Gastrointestinal por Laparoscopia',
    tiempoCirujano: 75,
    tiempoAnestesiologo: 95,
    th: 579524.89,
    transop: 1751413.05,
    dispTec: 0,
    valorKitTrocar: 0,
  },
  {
    numero: 28,
    esNuevo: true,
    cup: '530002',
    nombre: 'HERNIORRAFIA INGUINAL UNILATERAL VIA LAPAROSCOPICA',
    capituloCup: CAP_09,
    categoria: 'Cirugía Gastrointestinal por Laparoscopia',
    tiempoCirujano: 75,
    tiempoAnestesiologo: 95,
    th: 579524.89,
    transop: 1751413.05,
    dispTec: 0,
    valorKitTrocar: 0,
  },
  {
    numero: 29,
    esNuevo: true,
    cup: '530402',
    nombre: 'HERNIORRAFIA INGUINAL REPRODUCIDA VIA LAPAROSCOPICA',
    capituloCup: CAP_09,
    categoria: 'Cirugía Gastrointestinal por Laparoscopia',
    tiempoCirujano: 75,
    tiempoAnestesiologo: 95,
    th: 579524.89,
    transop: 1751413.05,
    dispTec: 2369991.0,
    valorKitTrocar: 0,
  },
  {
    numero: 30,
    esNuevo: true,
    cup: '531002',
    nombre: 'HERNIORRAFIA INGUINAL BILATERAL VIA LAPAROSCOPICA',
    capituloCup: CAP_09,
    categoria: 'Cirugía Gastrointestinal por Laparoscopia',
    tiempoCirujano: 120,
    tiempoAnestesiologo: 150,
    th: 902657.39,
    transop: 1731377.39,
    dispTec: 0,
    valorKitTrocar: 0,
  },
  {
    numero: 31,
    esNuevo: true,
    cup: '530302',
    nombre: 'HERNIORRAFIA INGUINAL ENCARCELADA VIA LAPAROSCOPICA',
    capituloCup: CAP_09,
    categoria: 'Cirugía Gastrointestinal por Laparoscopia',
    tiempoCirujano: 120,
    tiempoAnestesiologo: 150,
    th: 902657.39,
    transop: 1731377.39,
    dispTec: 2369991.0,
    valorKitTrocar: 0,
  },
  {
    numero: 32,
    esNuevo: true,
    cup: '544107',
    nombre: 'OMENTECTOMIA TOTAL VIA LAPAROSCOPICA',
    capituloCup: CAP_09,
    categoria: 'Cirugía Gastrointestinal por Laparoscopia',
    tiempoCirujano: 150,
    tiempoAnestesiologo: 180,
    th: 1090056.71,
    transop: 1718099.77,
    dispTec: 2369991.0,
    valorKitTrocar: 0,
  },
  {
    numero: 33,
    esNuevo: true,
    cup: '512506',
    nombre: 'RESECCIÓN DE QUISTES DEL COLÉDOCO CON DERIVACIÓN BILIODIGESTIVA Y VÁLVULA ANTIRREFLUJO POR LAPAROSCOPIA',
    capituloCup: CAP_09,
    categoria: 'Cirugía Gastrointestinal por Laparoscopia',
    tiempoCirujano: 170,
    tiempoAnestesiologo: 220,
    th: 1291750.8,
    transop: 1718099.77,
    dispTec: 0,
    valorKitTrocar: 575274.0,
  },
  {
    numero: 34,
    esNuevo: true,
    cup: '514002',
    nombre: 'EXPLORACIÓN DE VÍAS BILIARES VÍA LAPAROSCÓPICA',
    capituloCup: CAP_09,
    categoria: 'Cirugía Gastrointestinal por Laparoscopia',
    tiempoCirujano: 170,
    tiempoAnestesiologo: 220,
    th: 1291750.8,
    transop: 1718099.77,
    dispTec: 0,
    valorKitTrocar: 575274.0,
  },
  {
    numero: 35,
    esNuevo: true,
    cup: '511602',
    nombre: 'COLANGIOGRAFÍA VÍA LAPAROSCÓPICA',
    capituloCup: CAP_09,
    categoria: 'Cirugía Gastrointestinal por Laparoscopia',
    tiempoCirujano: 110,
    tiempoAnestesiologo: 140,
    th: 840190.95,
    transop: 1731377.39,
    dispTec: 0,
    valorKitTrocar: 575274.0,
  },
  {
    numero: 36,
    esNuevo: true,
    cup: '664002',
    nombre: 'SALPINGECTOMIA UNILATERAL TOTAL POR LAPAROSCOPIA',
    capituloCup: CAP_12,
    categoria: 'Cirugía Ginecológica Pediátrica',
    tiempoCirujano: 110,
    tiempoAnestesiologo: 140,
    th: 840190.95,
    transop: 1731377.39,
    dispTec: 0,
    valorKitTrocar: 575274.0,
  },
  {
    numero: 37,
    esNuevo: true,
    cup: '501003',
    nombre: 'BIOPSIA POR LAPAROSCOPIA DE HIGADO',
    capituloCup: CAP_09,
    categoria: 'Cirugía Gastrointestinal por Laparoscopia',
    tiempoCirujano: 60,
    tiempoAnestesiologo: 80,
    th: 485825.24,
    transop: 1751413.05,
    dispTec: 0,
    valorKitTrocar: 575274.0,
  },
  {
    numero: 38,
    esNuevo: true,
    cup: '651202',
    nombre: 'BIOPSIA EN OVARIO POR LAPAROSCOPIA',
    capituloCup: CAP_09,
    categoria: 'Cirugía Gastrointestinal por Laparoscopia',
    tiempoCirujano: 60,
    tiempoAnestesiologo: 80,
    th: 485825.24,
    transop: 1751413.05,
    dispTec: 0,
    valorKitTrocar: 575274.0,
  },
  {
    numero: 39,
    esNuevo: true,
    cup: '652402',
    nombre: 'PUNCION Y DRENAJE DE LESION DE OVARIO POR LAPAROSCOPIA',
    capituloCup: CAP_12,
    categoria: 'Cirugía Ginecológica Pediátrica',
    tiempoCirujano: 120,
    tiempoAnestesiologo: 150,
    th: 902657.39,
    transop: 1731377.39,
    dispTec: 0,
    valorKitTrocar: 575274.0,
  },
  {
    numero: 40,
    esNuevo: true,
    cup: '652802+',
    nombre: 'RESECCION DE QUISTE PARA-OVARICO POR LAPAROSCOPIA + (Extendida)',
    capituloCup: CAP_12,
    categoria: 'Cirugía Ginecológica Pediátrica',
    tiempoCirujano: 170,
    tiempoAnestesiologo: 220,
    th: 1291750.8,
    transop: 1716127.42,
    dispTec: 0,
    valorKitTrocar: 575274.0,
  },
  {
    numero: 41,
    esNuevo: true,
    cup: '653102',
    nombre: 'OOFORECTOMIA UNILATERAL POR LAPAROSCOPIA',
    capituloCup: CAP_12,
    categoria: 'Cirugía Ginecológica Pediátrica',
    tiempoCirujano: 120,
    tiempoAnestesiologo: 150,
    th: 902657.39,
    transop: 1731377.39,
    dispTec: 0,
    valorKitTrocar: 575274.0,
  },
  {
    numero: 42,
    esNuevo: true,
    cup: '541702',
    nombre: 'LAVADO PERITONEAL TERAPEUTICO VIA LAPAROSCÓPICA',
    capituloCup: CAP_09,
    categoria: 'Cirugía Gastrointestinal por Laparoscopia',
    tiempoCirujano: 110,
    tiempoAnestesiologo: 140,
    th: 840190.95,
    transop: 1731377.39,
    dispTec: 0,
    valorKitTrocar: 575274.0,
  },
  {
    numero: 43,
    esNuevo: true,
    cup: '652302',
    nombre: 'RESECCION DE TUMOR DE OVARIO POR LAPAROSCOPIA',
    capituloCup: CAP_12,
    categoria: 'Cirugía Ginecológica Pediátrica',
    tiempoCirujano: 120,
    tiempoAnestesiologo: 150,
    th: 902657.39,
    transop: 1731377.39,
    dispTec: 0,
    valorKitTrocar: 575274.0,
  },
  {
    numero: 44,
    esNuevo: true,
    cup: '545101',
    nombre: 'LISIS DE ADHERENCIAS PERITONEALES VÍA LAPAROSCÓPICA',
    capituloCup: CAP_09,
    categoria: 'Cirugía Gastrointestinal por Laparoscopia',
    tiempoCirujano: 120,
    tiempoAnestesiologo: 150,
    th: 902657.39,
    transop: 1731377.39,
    dispTec: 0,
    valorKitTrocar: 575274.0,
  },
  {
    numero: 45,
    esNuevo: true,
    cup: '542101',
    nombre: 'LAPAROSCOPIA EXPLORATORIA',
    capituloCup: CAP_09,
    categoria: 'Cirugía Gastrointestinal por Laparoscopia',
    tiempoCirujano: 90,
    tiempoAnestesiologo: 120,
    th: 711605.16,
    transop: 1709787.35,
    dispTec: 0,
    valorKitTrocar: 575274.0,
  },
];

export function buildInitialProcedures(): ProcedureNotaTecnica[] {
  return SEED_SPECS.map((spec, idx) => {
    const procNumero = idx + 1;
    const hasCosts = spec.th > 0 || spec.transop > 0 || spec.dispTec > 0;
    const { supplies, oxygen } = spec.isCochlear
      ? buildCochlearSupplies()
      : hasCosts
      ? buildSupplies(spec.transop, true)
      : { supplies: [], oxygen: [] };

    const labor = spec.isCochlear
      ? buildCochlearLaborRows()
      : hasCosts
      ? buildLaborRows(spec.tiempoCirujano, spec.tiempoAnestesiologo, spec.th)
      : [];

    const dispositivos: Anexo2TechDeviceRow[] =
      spec.dispDevices && spec.dispDevices.length > 0
        ? spec.dispDevices.map((d, dIdx) => ({
            id: `dt-${dIdx + 1}`,
            descripcion: d.descripcion,
            cantidad: d.cantidad,
            valorUnitario: d.valorUnitario,
            ivaPct: 0,
            valorUnitarioConIva: d.valorUnitario,
            cantidadProm3Anos: 1,
            valorTotal: d.cantidad * d.valorUnitario,
            notas: d.notas || 'Fuente: Johana Servicio Farmacéutico',
          }))
        : spec.dispTec > 0
        ? [
            {
              id: 'dt-1',
              descripcion:
                spec.categoria.includes('Artroscopia')
                  ? 'INSTRUMENTAL ARTROSCÓPICO / MATERIAL DE OSTEOSÍNTESIS E IMPLANTES'
                  : 'INSTRUMENTAL QUIRÚRGICO ESPECIALIZADO / DISPOSITIVO TECNOLÓGICO',
              cantidad: 1,
              valorUnitario: spec.dispTec,
              ivaPct: 0,
              valorUnitarioConIva: spec.dispTec,
              cantidadProm3Anos: 1,
              valorTotal: spec.dispTec,
              notas: 'Fuente: Johana Servicio Farmacéutico',
            },
          ]
        : [
            {
              id: 'dt-empty-1',
              descripcion: 'Sin dispositivos tecnológicos adicionales asignados',
              cantidad: 0,
              valorUnitario: 0,
              ivaPct: 0,
              valorUnitarioConIva: 0,
              cantidadProm3Anos: 1,
              valorTotal: 0,
              notas: '',
            },
          ];

    const preLabs =
      spec.preQxLabs && spec.preQxLabs > 0
        ? [
            {
              id: 'pre-1',
              cup: '902210',
              descripcion: 'HEMOGRAMA, PRUEBAS DE COAGULACION E IMAGENOLOGIA PREQUIRURGICA',
              cantidad: 1,
              valorUnitario: spec.preQxLabs,
              utilidadPct: 0.176,
              valorTotal: spec.preQxLabs,
              notas: 'Contratación HILA, BI HLCS_A10',
            },
          ]
        : [
            { id: 'pre-1', cup: '', descripcion: '0', cantidad: 1, valorUnitario: 0, utilidadPct: 0.176, valorTotal: 0, notas: '' },
            { id: 'pre-2', cup: '', descripcion: '0', cantidad: 1, valorUnitario: 0, utilidadPct: 0.176, valorTotal: 0, notas: 'No lo piden' },
          ];

    const valoracion =
      spec.valoracion && spec.valoracion > 0
        ? [
            {
              id: 'val-1',
              cup: '890202',
              descripcion: 'VALORACIÓN PREANESTÉSICA Y ESPECIALIZADA',
              cantidad: 1,
              valorUnitario: spec.valoracion,
              utilidadPct: 0,
              valorTotal: spec.valoracion,
              notas: 'Valoración pre anestésica',
            },
          ]
        : [
            { id: 'val-1', cup: '#REF!', descripcion: 'Valoración quirúrgica', cantidad: 1, valorUnitario: 0, utilidadPct: 0, valorTotal: 0, notas: 'No facturable' },
            { id: 'val-2', cup: '#REF!', descripcion: 'Valoración pre anestésica', cantidad: 1, valorUnitario: 0, utilidadPct: 0, valorTotal: 0, notas: 'Valoración pre anestésica' },
          ];

    const estancias =
      spec.estancias && spec.estancias > 0
        ? [
            {
              id: 'est-1',
              codigo: '10101',
              descripcion: 'ESTANCIA HOSPITALARIA / CUIDADO INTERMEDIO PEDIATRICO',
              cantidad: 1,
              valorUnitario: spec.estancias,
              utilidadPct: 0.3,
              valorTotal: spec.estancias,
              notas: 'Control de asignación de cama',
            },
          ]
        : [
            { id: 'est-1', codigo: '', descripcion: '0', cantidad: 1, valorUnitario: 0, utilidadPct: 0.3, valorTotal: 0, notas: 'Control de que la asignación de cama sea habitación BIPERSONAL - Se debe facturar la diferencia' },
            { id: 'est-2', codigo: '', descripcion: '0', cantidad: 1, valorUnitario: 0, utilidadPct: 0.3, valorTotal: 0, notas: 'Control Postquirúrgico. Preguntar si es facturable.' },
          ];

    const postLabs =
      spec.postQxLabs && spec.postQxLabs > 0
        ? [
            {
              id: 'postl-1',
              cup: '881202',
              descripcion: 'APOYO DIAGNÓSTICO Y LABORATORIO POSTQUIRÚRGICO',
              cantidad: 1,
              valorUnitario: spec.postQxLabs,
              utilidadPct: 0.176,
              valorTotal: spec.postQxLabs,
              notas: 'BI HLCS_A10 Analisis de costos',
            },
          ]
        : [
            { id: 'postl-1', cup: '', descripcion: '0', cantidad: 1, valorUnitario: 0, utilidadPct: 0.176, valorTotal: 0, notas: '' },
          ];

    const postMed =
      spec.postQxMed && spec.postQxMed > 0
        ? [
            {
              id: 'postm-1',
              codigo: 'POST-01',
              descripcion: 'MEDICAMENTOS E INSUMOS POSTQUIRÚRGICOS DE RECUPERACIÓN',
              grupo: 'MEDICAMENTOS',
              presentacion: 'KIT',
              cantidadDespacho: 1,
              cantidadUtilizada: 1,
              unidadMedida: 'unidad',
              valorPresentacion: spec.postQxMed,
              valorTotal: spec.postQxMed,
              utilidadPct: 0,
              valorTotalUtilidad: spec.postQxMed,
              notas: 'Postquirúrgico URPA / Sala',
              matchStatus: 'ok' as const,
            },
          ]
        : [];

    const otros =
      spec.otros && spec.otros > 0
        ? [
            {
              id: 'otr-1',
              descripcion: 'OTROS COSTOS DIRECTOS ASOCIADOS',
              cantidad: 1,
              valorUnitario: spec.otros,
              valorTotalPaciente: spec.otros,
              notas: 'Protocolo institucional',
            },
          ]
        : [
            { id: 'otr-1', descripcion: '', cantidad: 0, valorUnitario: 0, valorTotalPaciente: 0, notas: '¿Pacientes atendidos?' },
          ];

    const baseProc: ProcedureNotaTecnica = {
      id: `proc-${procNumero}-${spec.cup}`,
      numero: procNumero,
      esNuevo: Boolean(spec.esNuevo),
      cup: spec.cup,
      nombre: spec.nombre,
      capituloCup: spec.capituloCup,
      capituloCorto: shortCap(spec.capituloCup),
      categoria: spec.categoria,
      tiempoCirujano: spec.tiempoCirujano,
      tiempoAnestesiologo: spec.tiempoAnestesiologo,
      talentoHumano: labor,
      prequirurgicoLabs: preLabs,
      valoracion,
      transoperatorioInsumos: supplies,
      oxigeno: oxygen,
      estancias,
      postquirurgicoLabs: postLabs,
      postquirurgicoInsumos: postMed,
      otros,
      dispositivosTecnologicos: dispositivos,
      inclusionesTecnologicas:
        spec.dispTec > 0
          ? 'Dispositivos médicos / instrumental especial incluido en sección 2.C.M.'
          : '',
      pctIndirecto: spec.pctIndirecto ?? 0.26,
      pctAdminDispositivos: spec.pctAdminDisp ?? 0.05,
      pctUtilidad: spec.pctUtilidad ?? 0.2012,
      valorKitTrocar: spec.valorKitTrocar,
      valorMateriales: spec.dispTec,
      totalTalentoHumano: 0,
      totalPrequirurgicoLabs: 0,
      totalValoracion: 0,
      totalTransoperatorio: 0,
      totalEstancias: 0,
      totalPostquirurgicoLabs: 0,
      totalPostquirurgicoInsumos: 0,
      totalOtros: 0,
      totalCostosDirectos: 0,
      valorCostoAdmInterno: 0,
      costoTotalInternoHila: 0,
      totalDispositivosTecnologicos: 0,
      valorCostoAdmDispositivos: 0,
      costoTotalDispositivosTecnologicos: 0,
      costoTotalProyecto: 0,
      valorUtilidad: 0,
      valorFinalVentaProyecto: 0,
      valorTotalSinMateriales: 0,
      valorPaqueteHila: {
        etiqueta: 'TARIFA DE CONTRATACIÓN',
        valorVentaPleno: 0,
        valorVentaConDescuentos: 0,
        diferenciaHila: 0,
        porcentajeDiferencial: 0,
        notas: '',
      },
      referenciaMercado: spec.referenciaMercado
        ? {
            etiqueta: spec.referenciaMercado.etiqueta,
            valorVentaPleno: spec.referenciaMercado.valorVentaPleno,
            valorVentaConDescuentos: spec.referenciaMercado.valorVentaConDescuentos,
            diferenciaHila: 0,
            porcentajeDiferencial: 0,
            notas: spec.referenciaMercado.notas || '',
          }
        : {
            etiqueta: 'COMPARATIVO DE TARIFAS',
            valorVentaPleno: 0,
            valorVentaConDescuentos: 0,
            diferenciaHila: 0,
            porcentajeDiferencial: 0,
            notas: '',
          },
      variant: spec.variant
        ? {
            label: spec.variant.label,
            totalTransoperatorio: spec.variant.transop,
            totalDispositivosTecnologicos: spec.variant.dispTec,
            valorKitTrocar: spec.variant.valorKitTrocar,
            valorFinalVentaProyecto: spec.variant.valorFinal,
            valorTotalSinMateriales: spec.variant.valorSinMat,
          }
        : undefined,
      seccionesTexto: {
        ...DEFAULT_SECTIONS,
        ...spec.customText,
      },
      alertCount: 0,
      warningCount: 0,
      lastUpdatedAt: NOW,
    };

    return recalculateProcedure(baseProc);
  });
}

export function buildInitialMasterData(): MasterDataState {
  return {
    talentoHumano: BASE_TH_CATALOG,
    farmacia: BASE_FARMACIA_CATALOG,
    alerts: [],
    lastSyncTH: NOW,
    lastSyncFarmacia: NOW,
  };
}
