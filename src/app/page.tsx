"use client";

import { useState, useCallback, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Label } from "@/components/ui/label";
import { AlertTriangle, Download, FileText, BarChart3, TrendingUp, LayoutDashboard, FileDown, Eye } from "lucide-react";
import Estadisticas from "@/components/Estadisticas";
import Dashboard from "@/components/Dashboard";
import Exportador from "@/components/Exportador";
import { read, utils } from "xlsx";
import DashboardGraficos from "@/components/DashboardGraficos";
import { Chart, registerables } from "chart.js";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import VisitasFallidasHistorial from "@/components/VisitasFallidasHistorial";
import EstadisticasFallidas from "@/components/EstadisticasFallidas";
import { saveProduccion, getProduccion, clearProduccion } from "@/lib/db-storage";
import RendimientoCuadrillas from "@/components/RendimientoCuadrillas";

Chart.register(...registerables);

interface Actividad {
  "RECURSO": string;
  "TIPO O/S": string;
  "NRO OT/OS": string;
  "EXPEDIENTE": string;
  "NIS": string;
  "AVISO O INCIDENCIA": string;
  "F.PREV.RES": string;
  "ESTADO DE ACTIVIDAD": string;
  "FECHA DETECCION INCIDENCIA": string;
  "FECHA": string;
  "PROVINCIA": string;
  "CORREGIMIENTO": string;
  "BARRIO": string;
  "DISTRITO": string;
  "DIRECCION": string;
  "ESTADO": string;
  "NOMBRE CLIENTE": string;
  "APELLIDO CLIENTE": string;
  "INICIO": string;
  "FINALIZACION": string;
  "DURACION": string;
  "COD. CLAVE": string;
  "XA_FECHACREACION": string;
  "ESTADO ENVIO": string;
  "ID DE ACTIVIDAD": string;
}

interface Produccion {
  "RECURSOS": string;
  "TIPO DE BRIGADA": string;
  "JT": string;
  "AUX": string;
  "TIPO O/S": string;
  "NRO OT/OS": string;
  "NIS": string;
  "TIPO REGULACION": string;
  "TIPO OPERACION": string;
  "CANTIDAD LIMITE DE DIAS POR TIPO O/S": string;
  "F.PREV.RES": string;
  "ESTADO DE ACTIVIDAD": string;
  "ESTADO COBRO": string;
  "VISITA FALLIDA": string;
  "FECHA RESOLUCION": string;
  "DIA": string;
  "MES": string;
  "AÑO": string;
  "CORREGIMIENTO": string;
  "DISTRITO": string;
  "DIRECCION": string;
  "INICIO": string;
  "FIN": string;
  "TIPO DE MEDIDA": string;
  "UC": string;
}

interface Alerta {
  nis: string;
  nroOT: string;
  tipoOS: string;
  nombreCliente: string;
  apellidoCliente: string;
  direccion: string;
  visitasFallidas: Produccion[];
  tipoOSProduccion: string;
}

interface AlertaBolsaActual {
  nis: string;
  nroOT: string;
  tipoOS: string;
  nombreCliente: string;
  apellidoCliente: string;
  direccion: string;
  visitasFallidasPrevias: Produccion[];
  totalVisitasFallidas: number;
  ultimaVisitaFallida: string;
  tipoOSProduccion: string;
}

export default function AnalisisActividades() {
  // --- Estados para datos y UI ---
  const [actividades, setActividades] = useState<Actividad[]>([]);
  const [produccion, setProduccion] = useState<Produccion[]>([]);
  const [alertas, setAlertas] = useState<Alerta[]>([]);
  const [alertasBolsaActual, setAlertasBolsaActual] = useState<AlertaBolsaActual[]>([]);
  const [alertaBolsaExpandida, setAlertaBolsaExpandida] = useState<AlertaBolsaActual | null>(null);
  const [cargando, setCargando] = useState(false);
  const [ucMedida, setUcMedida] = useState<Record<string, number>>({});

  useEffect(() => {
    const loadStoredData = async () => {
        try {
            const storedProduccion = await getProduccion();
            if (storedProduccion) {
                setProduccion(storedProduccion);
                console.log(`Cargados ${storedProduccion.length} registros de producción desde IndexedDB.`);
            }
        } catch (error) {
            console.error("Error al cargar datos de producción desde IndexedDB:", error);
        }
    };
    loadStoredData();
  }, []);

  const parseDate = (fecha: any): Date | null => {
    if (!fecha) return null;
    if (fecha instanceof Date) return fecha;
    if (typeof fecha === 'number' && fecha > 1) {
      return new Date(Math.round((fecha - 25569) * 86400 * 1000));
    }
    if (typeof fecha === 'string' && fecha.includes('/')) {
      const parts = fecha.split('/');
      if (parts.length === 3) {
        return new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0]));
      }
    }
    const date = new Date(fecha);
    if (!isNaN(date.getTime())) {
      return date;
    }
    return null;
  };

  // --- Funciones de Ayuda ---
  const formatearFecha = (fecha: any): string => {
    if (!fecha) return "Sin fecha";
    const fechaStr = String(fecha).trim();
    if (fechaStr === "" || fechaStr === "null" || fechaStr === "undefined") return "Sin fecha";

    if (typeof fecha === 'number' && fecha > 1) {
      const date = new Date(Math.round((fecha - 25569) * 86400 * 1000));
      const dia = date.getUTCDate().toString().padStart(2, '0');
      const mes = (date.getUTCMonth() + 1).toString().padStart(2, '0');
      const anio = date.getUTCFullYear();
      return `${dia}/${mes}/${anio}`;
    }
    if (fechaStr.includes('/')) {
      const partes = fechaStr.split('/');
      if (partes.length === 3) {
        const dia = parseInt(partes[0]);
        const mes = parseInt(partes[1]);
        let anio = parseInt(partes[2]);
        if (anio < 100) anio = anio >= 30 ? 1900 + anio : 2000 + anio;
        return `${dia.toString().padStart(2, '0')}/${mes.toString().padStart(2, '0')}/${anio}`;
      }
    }
    const parsedDate = new Date(fechaStr);
    if (fechaStr.includes('-') && !isNaN(parsedDate.getTime())) {
      const dia = parsedDate.getUTCDate().toString().padStart(2, '0');
      const mes = (parsedDate.getUTCMonth() + 1).toString().padStart(2, '0');
      const anio = parsedDate.getUTCFullYear();
      return `${dia}/${mes}/${anio}`;
    }
    return fechaStr;
  };

  const obtenerDireccion = (visitasFallidas: Produccion[], actividad: Actividad): string => {
    const posiblesColumnas = ["DIRECCION", "DIRECCIÓN", "DIRECCION ", " DIRECCION", "ADDRESS", "DIRECC", "DIR"];
    const obtener = (objeto: any): string | null => {
      for (const col of posiblesColumnas) {
        if (objeto[col] && String(objeto[col]).trim()) return String(objeto[col]).trim();
      }
      return null;
    };

    for (const visita of visitasFallidas) {
      const direccion = obtener(visita);
      if (direccion) return direccion;
    }
    const direccionActividad = obtener(actividad);
    if (direccionActividad) return direccionActividad;
    return "Dirección no disponible";
  };

  // --- Lógica de Carga y Procesamiento de Archivos ---
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, tipo: 'actividades' | 'produccion' | 'uc_medida') => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const processFile = (file: File): Promise<any[]> => {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (event) => {
          try {
            const data = new Uint8Array(event.target?.result as ArrayBuffer);
            const workbook = read(data, { type: "array" });
            const sheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[sheetName];
            const jsonData = utils.sheet_to_json(worksheet, { header: 1 }) as any[][];
            const headers = jsonData[0] as string[];
            const rows = jsonData.slice(1) as any[][];
            const objetos = rows.map((row) => {
              const obj: any = {};
              headers.forEach((header, index) => {
                obj[String(header).trim().toUpperCase()] = row[index] || "";
              });
              return obj;
            });
            resolve(objetos);
          } catch (err) {
            reject(err);
          }
        };
        reader.onerror = (error) => reject(error);
        reader.readAsArrayBuffer(file);
      });
    };

    if (tipo === 'actividades') {
      processFile(files[0])
        .then(objetos => {
          setActividades(objetos as Actividad[]);
          alert(`Archivo de actividades cargado, se leyeron ${objetos.length} registros de la primera hoja.`);
        })
        .catch(error => {
          console.error("Error al leer el archivo de actividades:", error);
          alert("Ocurrió un error al leer el archivo de actividades.");
        });
    } else if (tipo === 'uc_medida') {
      processFile(files[0])
        .then(objetos => {
          const ucMap: Record<string, number> = {};
          objetos.forEach(obj => {
            const tipoOS = obj["TIPO O/S"];
            const uc = obj["UC"];
            if (tipoOS && uc) {
              ucMap[tipoOS] = Number(uc);
            }
          });
          setUcMedida(ucMap);
          alert(`Archivo de UC por medida cargado, se leyeron ${Object.keys(ucMap).length} registros.`);
        })
        .catch(error => {
          console.error("Error al leer el archivo de UC por medida:", error);
          alert("Ocurrió un error al leer el archivo de UC por medida.");
        });
    } else {
      const filePromises = Array.from(files).map(processFile);
      Promise.all(filePromises)
        .then(async (results) => {
          const allProduccionData = results.flat().map(p => {
            const newP = { ...p };
            if (!newP["TIPO O/S"] || String(newP["TIPO O/S"]).trim() === "") {
              newP["TIPO O/S"] = newP["TIPO OPERACION"] || "";
            }
            return newP;
          });
          await saveProduccion(allProduccionData);
          setProduccion(allProduccionData as Produccion[]);
          alert(`Se cargaron ${files.length} archivos de producción con un total de ${allProduccionData.length} registros. Los datos han sido guardados en el navegador.`);
        })
        .catch(error => {
          console.error("Error al leer uno o más archivos de producción:", error);
          alert("Ocurrió un error al leer los archivos de producción.");
        });
    }
  };

  const limpiarProduccionGuardada = async () => {
    if (window.confirm("¿Estás seguro de que quieres borrar el consolidado de producción guardado? Tendrás que volver a cargarlo.")) {
        await clearProduccion();
        setProduccion([]);
        alert("El consolidado de producción ha sido borrado.");
    }
  };

  const procesarArchivos = useCallback(async () => {
    if (actividades.length === 0 || produccion.length === 0) {
      alert("Por favor carga ambos archivos antes de procesar");
      return;
    }
    setCargando(true);
    try {
      const produccionConVisitasFallidas = produccion.filter(p => {
        const esVisitaFallida = p["VISITA FALLIDA"] === "VISITA FALLIDA";
        const tipoOS = p["TIPO O/S"]?.toString().toUpperCase() || "";
        const tipoOp = p["TIPO OPERACION"]?.toString().toUpperCase() || "";
        const tipoBrigada = p["TIPO DE BRIGADA"]?.toString().toUpperCase() || "";
        const esControlPrevio = tipoOS.includes("CONTROL PREVIO") || tipoOp.includes("CONTROL PREVIO") || tipoBrigada.includes("CONTROL PREVIO") || tipoOS.includes("PREVIO JORNADA") || tipoOp.includes("PREVIO JORNADA") || tipoBrigada.includes("PREVIO JORNADA");
        return esVisitaFallida && !esControlPrevio;
      });

      const mapaProduccion = new Map<string, Produccion[]>();
      produccionConVisitasFallidas.forEach((p) => {
        const claveNIS = `NIS:${p["NIS"]}`;
        const claveOT = `OT:${p["NRO OT/OS"]}`;
        if (!mapaProduccion.has(claveNIS)) mapaProduccion.set(claveNIS, []);
        if (!mapaProduccion.has(claveOT)) mapaProduccion.set(claveOT, []);
        mapaProduccion.get(claveNIS)?.push(p);
        mapaProduccion.get(claveOT)?.push(p);
      });

      const nuevasAlertas: Alerta[] = [];
      const nisProcesados = new Set<string>();
      actividades.forEach((a) => { 
        const nisActual = a["NIS"];
        if (nisProcesados.has(nisActual)) return;

        const claveNIS = `NIS:${nisActual}`;
        const claveOT = `OT:${a["NRO OT/OS"]}`;
        const visitasFallidas = [...(mapaProduccion.get(claveNIS) || []), ...(mapaProduccion.get(claveOT) || [])];

        if (visitasFallidas.length > 0) {
          nisProcesados.add(nisActual);

          if (visitasFallidas.length >= 2) {
            nuevasAlertas.push({
              nis: nisActual,
              nroOT: a["NRO OT/OS"],
              tipoOS: a["TIPO O/S"],
              nombreCliente: a["NOMBRE CLIENTE"],
              apellidoCliente: a["APELLIDO CLIENTE"],
              direccion: obtenerDireccion(visitasFallidas, a),
              visitasFallidas: visitasFallidas,
              tipoOSProduccion: visitasFallidas[0]?.[ "TIPO O/S"] ?? "",
            });
          }
        }
      });

      const nuevasAlertasBolsaActual: AlertaBolsaActual[] = [];
      const nisBolsaProcesados = new Set<string>();
      actividades.forEach((a) => {
        const nisActual = a["NIS"];
        if (nisBolsaProcesados.has(nisActual)) return;

        const claveNIS = `NIS:${nisActual}`;
        const claveOT = `OT:${a["NRO OT/OS"]}`;
        const visitasFallidas = [...(mapaProduccion.get(claveNIS) || []), ...(mapaProduccion.get(claveOT) || [])];

        if (visitasFallidas.length > 0) {
          nisBolsaProcesados.add(nisActual);

          if (visitasFallidas.length >= 2) {
            const fechasResolucion = visitasFallidas.map(v => v["FECHA RESOLUCION"]).filter(Boolean).sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
            const ultimaVisita = fechasResolucion.length > 0 ? fechasResolucion[0] : "Sin fecha";
            nuevasAlertasBolsaActual.push({
              nis: nisActual,
              nroOT: a["NRO OT/OS"],
              tipoOS: a["TIPO O/S"],
              nombreCliente: a["NOMBRE CLIENTE"],
              apellidoCliente: a["APELLIDO CLIENTE"],
              direccion: obtenerDireccion(visitasFallidas, a),
              visitasFallidasPrevias: visitasFallidas,
              totalVisitasFallidas: visitasFallidas.length,
              ultimaVisitaFallida: ultimaVisita,
              tipoOSProduccion: visitasFallidas[0]?.[ "TIPO O/S"] ?? "",
            });
          }
        }
      });

      const alertasBolsaOrdenadas = [...nuevasAlertasBolsaActual].sort((a, b) => b.totalVisitasFallidas - a.totalVisitasFallidas);
      setAlertas(nuevasAlertas);
      setAlertasBolsaActual(alertasBolsaOrdenadas);
      alert(`Análisis completado. Se encontraron ${nuevasAlertas.length} alertas históricas y ${alertasBolsaOrdenadas.length} alertas en la bolsa actual.`);

    } catch (error) {
      console.error("Error al procesar archivos:", error);
      alert("Ocurrió un error al procesar los archivos.");
    } finally {
      setCargando(false);
    }
  }, [actividades, produccion]);

  const exportarExcel = () => {
    if (alertas.length === 0) {
      alert("No hay alertas para exportar");
      return;
    }

    try {
      const alertasOrdenadas = [...alertas].sort((a, b) => {
        const ultimaFechaA = Math.max(...a.visitasFallidas.map(v => parseDate(v["FECHA RESOLUCION"])?.getTime() || 0));
        const ultimaFechaB = Math.max(...b.visitasFallidas.map(v => parseDate(v["FECHA RESOLUCION"])?.getTime() || 0));
        return ultimaFechaB - ultimaFechaA;
      });

      const datosParaExportar = alertasOrdenadas.map((alerta) => ({
        NIS: alerta.nis,
        "NRO OT/OS": alerta.nroOT,
        "TIPO O/S": alerta.tipoOS,
        "NOMBRE CLIENTE": alerta.nombreCliente,
        "APELLIDO CLIENTE": alerta.apellidoCliente,
        "DIRECCION": alerta.direccion,
        "VISITAS FALLIDAS": alerta.visitasFallidas.length,
        "TIPO O/S PRODUCCION": alerta.tipoOSProduccion,
      }));

      const worksheet = utils.json_to_sheet(datosParaExportar);
      const workbook = utils.book_new();
      utils.book_append_sheet(workbook, worksheet, "Alertas");
      
      const excelBuffer = write(workbook, { bookType: "xlsx", type: "array" });
      const blob = new Blob([excelBuffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "alertas_clientes_repetidos.xlsx";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error exportando Excel:", error);
      alert("Ocurrió un error al exportar el archivo Excel");
    }
  };

  const exportarPDFIndividual = async (alerta: Alerta | AlertaBolsaActual) => {
    try {
      // Importar jsPDF y autotable dinámicamente para evitar problemas de SSR
      const jsPDF = (await import('jspdf')).default;
      const autoTable = (await import('jspdf-autotable')).default;
      
      const doc = new jsPDF();
      
      // Configurar el documento
      doc.setFontSize(20);
      doc.setTextColor(31, 41, 55); // Color gris oscuro
            doc.text("Reporte de Reconexión", 14, 22);
      
      // Línea divisoria
      doc.setDrawColor(59, 130, 246); // Color azul
      doc.setLineWidth(0.5);
      doc.line(14, 28, 196, 28);
      
      let yPos = 38;
      
      // Información del cliente
      doc.setFontSize(16);
      doc.setTextColor(31, 41, 55);
      doc.text("INFORMACIÓN DEL CLIENTE", 14, yPos);
      yPos += 10;
      
      doc.setFontSize(11);
      doc.setTextColor(0, 0, 0);
      doc.text(`NIS: ${alerta.nis}`, 14, yPos);
      yPos += 7;
      doc.text(`Cliente: ${alerta.nombreCliente} ${alerta.apellidoCliente}`, 14, yPos);
      yPos += 7;
      doc.text(`OT/OS: ${alerta.nroOT}`, 14, yPos);
      yPos += 7;
      doc.text(`Tipo O/S: ${alerta.tipoOS}`, 14, yPos);
      yPos += 7;
      
      // Manejar dirección larga
      const direccionLines = doc.splitTextToSize(`Dirección: ${alerta.direccion}`, 180);
      doc.text(direccionLines, 14, yPos);
      yPos += direccionLines.length * 5 + 5;
      
      // Información de visitas fallidas
      const totalVisitas = 'totalVisitasFallidas' in alerta ? alerta.totalVisitasFallidas : alerta.visitasFallidas.length;
      doc.setFontSize(16);
      doc.setTextColor(220, 38, 38); // Color rojo para alertas
      doc.text(`TOTAL DE VISITAS FALLIDAS: ${totalVisitas}`, 14, yPos);
      yPos += 15;
      
      // Tabla de visitas fallidas
      doc.setFontSize(14);
      doc.setTextColor(31, 41, 55);
      doc.text("DETALLE DE VISITAS FALLIDAS", 14, yPos);
      yPos += 10;
      
      const visitasFallidasOriginal = 'visitasFallidasPrevias' in alerta ? alerta.visitasFallidasPrevias : alerta.visitasFallidas;
      const visitasFallidas = [...visitasFallidasOriginal].sort((a, b) => {
        const fechaA = parseDate(a["FECHA RESOLUCION"]);
        const fechaB = parseDate(b["FECHA RESOLUCION"]);
        if (!fechaA) return 1;
        if (!fechaB) return -1;
        return fechaB.getTime() - fechaA.getTime();
      });
      
      const datosVisitas = visitasFallidas.map((visita) => [
        visita["NRO OT/OS"],
        visita["TIPO O/S"],
        visita["VISITA FALLIDA"],
        formatearFecha(visita["FECHA RESOLUCION"]),
        visita["TIPO REGULACION"] || "N/A",
        visita["CORREGIMIENTO"] || "N/A"
      ]);

      // Usar autoTable
      console.log("Datos para la tabla:", datosVisitas);
      autoTable(doc, {
        head: [["OT", "TIPO", "EST.", "FECHA", "REG.", "CORR."]],
        body: datosVisitas,
        startY: yPos,
      });
      
      yPos = (doc as any).lastAutoTable.finalY + 15;
      
      // Resumen estadístico
      if (yPos > 220) {
        doc.addPage();
        yPos = 20;
      }
      
      doc.setFontSize(14);
      doc.setTextColor(31, 41, 55);
      doc.text("RESUMEN ESTADÍSTICO", 14, yPos);
      yPos += 10;
      
      // Calcular estadísticas
      const tiposOS = visitasFallidas.reduce((acc, visita) => {
        const tipo = visita["TIPO O/S"] || "Desconocido";
        acc[tipo] = (acc[tipo] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);
      
      doc.setFontSize(10);
      doc.text("Tipos de O/S más frecuentes:", 14, yPos);
      yPos += 7;
      
      Object.entries(tiposOS)
        .sort(([,a], [,b]) => b - a)
        .slice(0, 5)
        .forEach(([tipo, cantidad]) => {
          doc.text(`• ${tipo}: ${cantidad} visita(s)`, 20, yPos);
          yPos += 5;
        });
      
      yPos += 10;
      
      // Fechas más recientes
      const fechasOrdenadas = visitasFallidas
        .map(v => v["FECHA RESOLUCION"])
        .filter(fecha => fecha && typeof fecha === 'string' && fecha.trim() !== "")
        .sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
      
      if (fechasOrdenadas.length > 0) {
        doc.text("Última visita fallida:", 14, yPos);
        yPos += 5;
        doc.setFontSize(11);
        doc.setTextColor(220, 38, 38);
        doc.text(formatearFecha(fechasOrdenadas[0]), 20, yPos);
        yPos += 10;
        doc.setTextColor(0, 0, 0);
        doc.setFontSize(10);
      }
      
      // Pie de página
      const pageCount = doc.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(128, 128, 128);
        doc.text(
          `Generado el ${new Date().toLocaleDateString('es-ES')} - Página ${i} de ${pageCount}`,
          14,
          doc.internal.pageSize.height - 10
        );
        
        
      }
      
      // Guardar el PDF
      const nombreArchivo = `alerta_${alerta.nis}_${alerta.nombreCliente}_${alerta.apellidoCliente}.pdf`
        .replace(/[^a-zA-Z0-9_\-\.]/g, '_')
        .toLowerCase();
      
      doc.save(nombreArchivo);
      
    } catch (error) {
      console.error("Error exportando PDF individual:", error);
      alert("Ocurrió un error al exportar el PDF individual: " + (error as Error).message);
    }
  };

  const exportarPDF = async () => {
    if (alertas.length === 0) {
      alert("No hay alertas para exportar");
      return;
    }

    try {
      // Importar jsPDF y autotable dinámicamente para evitar problemas de SSR
      const jsPDF = (await import('jspdf')).default;
      const autoTable = (await import('jspdf-autotable')).default;
      
      const doc = new jsPDF();
      
      // Configurar fuente para el título
      doc.setFontSize(18);
      doc.text("Reporte de Alertas - Clientes con Visitas Fallidas", 14, 22);
      
      // Tabla principal de alertas
      const alertasOrdenadas = [...alertas].sort((a, b) => {
        const ultimaFechaA = Math.max(...a.visitasFallidas.map(v => parseDate(v["FECHA RESOLUCION"])?.getTime() || 0));
        const ultimaFechaB = Math.max(...b.visitasFallidas.map(v => parseDate(v["FECHA RESOLUCION"])?.getTime() || 0));
        return ultimaFechaB - ultimaFechaA;
      });

      const datosTabla = alertasOrdenadas.map((alerta) => [
        alerta.nis,
        alerta.nroOT,
        alerta.tipoOS,
        `${alerta.nombreCliente} ${alerta.apellidoCliente}`,
        alerta.visitasFallidas.length.toString(),
      ]);

      // Usar autoTable
      autoTable(doc, {
        head: [["NIS", "NRO OT/OS", "TIPO O/S", "CLIENTE", "VISITAS FALLIDAS"]],
        body: datosTabla,
        startY: 30,
        theme: 'grid',
        styles: { fontSize: 8 },
        headStyles: { fillColor: [66, 66, 66] }
      });

      let yPos = (doc as any).lastAutoTable.finalY + 20;
      
      // Detalles de cada alerta
      alertas.forEach((alerta, index) => {
        if (yPos > 250) {
          doc.addPage();
          yPos = 20;
        }
        
        doc.setFontSize(14);
        doc.text(`Detalle de Alerta ${index + 1}`, 14, yPos);
        yPos += 10;
        
        doc.setFontSize(10);
        doc.text(`NIS: ${alerta.nis}`, 14, yPos);
        yPos += 7;
        doc.text(`Nro OT/OS: ${alerta.nroOT}`, 14, yPos);
        yPos += 7;
        doc.text(`Cliente: ${alerta.nombreCliente} ${alerta.apellidoCliente}`, 14, yPos);
        yPos += 7;
        doc.text(`Dirección: ${alerta.direccion}`, 14, yPos);
        yPos += 10;
        
        // Tabla de visitas fallidas
        const visitasFallidas = [...alerta.visitasFallidas].sort((a, b) => {
            const fechaA = parseDate(a["FECHA RESOLUCION"]);
            const fechaB = parseDate(b["FECHA RESOLUCION"]);
            if (!fechaA) return 1;
            if (!fechaB) return -1;
            return fechaB.getTime() - fechaA.getTime();
        });

        const datosVisitas = visitasFallidas.map((visita) => [
          visita["NRO OT/OS"],
          visita["TIPO O/S"],
          visita["VISITA FALLIDA"],
          formatearFecha(visita["FECHA RESOLUCION"]),
        ]);

        autoTable(doc, {
          head: [["OT", "TIPO O/S", "ESTADO", "FECHA RESOLUCION"]],
          body: datosVisitas,
          startY: yPos,
          theme: 'striped',
          styles: { fontSize: 8 },
          headStyles: { fillColor: [100, 100, 100] }
        });
        
        yPos = (doc as any).lastAutoTable.finalY + 10;
      });

      doc.save("alertas_clientes_repetidos.pdf");
    } catch (error) {
      console.error("Error exportando PDF:", error);
      alert("Ocurrió un error al exportar el archivo PDF: " + (error as Error).message);
    }
  };

  const datosGrafico = {
    labels: alertas.map((alerta) => `${alerta.nombreCliente} ${alerta.apellidoCliente}`),
    datasets: [
      {
        label: "Número de Visitas Fallidas",
        data: alertas.map((alerta) => alerta.visitasFallidas.length),
        backgroundColor: "rgba(255, 99, 132, 0.5)",
        borderColor: "rgb(255, 99, 132)",
        borderWidth: 1,
      },
    ],
  };

  const opcionesGrafico = {
    responsive: true,
    plugins: {
      legend: {
        position: "top" as const,
      },
      title: {
        display: true,
        text: "Clientes con Visitas Fallidas Anteriores",
      },
    },
  };

  return (
    <div className="container mx-auto p-4">
      {alertas.length === 0 ? (
        <div className="flex flex-col items-center justify-center min-h-[80vh]">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold">Bienvenido a ARTEMISA</h1>
            <p className="text-lg text-gray-600 mt-2">Análisis de Actividades y Producción para la Detección de Alertas</p>
          </div>

          <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
            <Card className="text-center p-6">
              <CardHeader>
                <div className="mx-auto bg-blue-100 rounded-full p-3 w-fit">
                    <FileText className="h-8 w-8 text-blue-600" />
                </div>
                <CardTitle className="mt-4">Paso 1: Cargar Actividades</CardTitle>
                <CardDescription>Carga el archivo de la bolsa diaria de actividades.</CardDescription>
              </CardHeader>
              <CardContent>
                <input
                  type="file"
                  accept=".xlsx, .xls"
                  onChange={(e) => handleFileUpload(e, 'actividades')}
                  className="w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                />
                {actividades.length > 0 && (
                  <p className="text-green-600 mt-4 font-semibold">
                    ✓ {actividades.length} actividades cargadas
                  </p>
                )}
              </CardContent>
            </Card>

            <Card className="text-center p-6">
              <CardHeader>
                <div className="mx-auto bg-orange-100 rounded-full p-3 w-fit">
                    <Download className="h-8 w-8 text-orange-600" />
                </div>
                <CardTitle className="mt-4">Paso 2: Cargar Producción</CardTitle>
                <CardDescription>Carga uno o más archivos consolidados de producción.</CardDescription>
              </CardHeader>
              <CardContent>
                {produccion.length > 0 ? (
                    <div className='flex flex-col items-center gap-4'>
                        <p className="text-green-600 font-semibold">
                            ✓ {produccion.length} registros de producción en memoria.
                        </p>
                        <Button variant="outline" size="sm" onClick={limpiarProduccionGuardada}>
                            Limpiar y Cargar de Nuevo
                        </Button>
                    </div>
                ) : (
                    <input
                      type="file"
                      accept=".xlsx, .xls"
                      onChange={(e) => handleFileUpload(e, 'produccion')}
                      className="w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-orange-50 file:text-orange-700 hover:file:bg-orange-100"
                      multiple
                    />
                )}
              </CardContent>
            </Card>
          </div>

          <div className="text-center">
            <Button 
              onClick={procesarArchivos} 
              disabled={cargando || actividades.length === 0 || produccion.length === 0}
              size="lg"
              className="px-8 py-6 text-lg"
            >
              {cargando ? "Procesando..." : "Paso 3: Analizar y Generar Alertas"}
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-8">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-2xl font-bold">Alertas Generadas ({alertas.length})</h2>
            <div className="flex space-x-2">
              <Button onClick={exportarExcel} variant="outline" size="sm">
                <FileText className="mr-2 h-4 w-4" />
                Exportar Excel
              </Button>
              <Button onClick={exportarPDF} variant="outline" size="sm">
                <Download className="mr-2 h-4 w-4" />
                Exportar PDF
              </Button>
            </div>
          </div>

          <Tabs defaultValue="bolsa_actual" className="w-full">
            <TabsList className="grid w-full grid-cols-6">
              <TabsTrigger value="bolsa_actual">🚫 Bolsa Actual</TabsTrigger>
              <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
              <TabsTrigger value="estadisticas">Estadísticas</TabsTrigger>
              <TabsTrigger value="fallidas">Fallidas</TabsTrigger>
              <TabsTrigger value="rendimiento">Rendimiento</TabsTrigger>
              <TabsTrigger value="exportar">Exportar</TabsTrigger>
            </TabsList>
            
            <TabsContent value="bolsa_actual" className="space-y-4">
              {/* Alerta principal destacada */}
              {alertasBolsaActual.length > 0 && (
                <Alert className="border-red-500 bg-red-50">
                  <AlertTriangle className="h-4 w-4 text-red-600" />
                  <AlertTitle className="text-red-800 font-bold text-lg">
                    ¡ALERTA CRÍTICA! - {alertasBolsaActual.length} direcciones de la bolsa actual tienen visitas fallidas previas
                  </AlertTitle>
                  <AlertDescription className="text-red-700 font-semibold">
                    NO ENVIAR PERSONAL a las siguientes direcciones. Estos clientes ya tienen registros de visitas fallidas y es probable que vuelvan a fallar.
                  </AlertDescription>
                </Alert>
              )}
              
              {alertasBolsaActual.length === 0 && (
                <Alert className="border-green-500 bg-green-50">
                  <AlertTriangle className="h-4 w-4 text-green-600" />
                  <AlertTitle className="text-green-800 font-bold text-lg">
                    ✅ Bolsa Actual Limpia
                  </AlertTitle>
                  <AlertDescription className="text-green-700">
                    Ninguna dirección de la bolsa actual tiene visitas fallidas previas. Es seguro enviar personal a todas las ubicaciones.
                  </AlertDescription>
                </Alert>
              )}
              
              {/* Vista resumida de alertas de bolsa actual */}
              {alertasBolsaActual.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {alertasBolsaActual.map((alerta, index) => {
                    const esDosVisitas = alerta.totalVisitasFallidas === 2;
                    const esTresOMasVisitas = alerta.totalVisitasFallidas >= 3;
                    
                    return (
                      <Card 
                        key={index} 
                        className={`${ 
                          esDosVisitas 
                            ? 'border-yellow-500 bg-yellow-50 hover:shadow-md transition-shadow cursor-pointer' 
                            : 'border-red-500 bg-red-100 hover:shadow-md transition-shadow cursor-pointer'
                        }`}
                      >
                        <CardHeader className="pb-3">
                          <div className="flex justify-between items-start">
                            <CardTitle className={`text-lg ${esDosVisitas ? 'text-yellow-900 font-bold' : 'text-red-900 font-bold'}`}>
                              {alerta.nombreCliente} {alerta.apellidoCliente}
                            </CardTitle>
                            <Badge 
                              variant={esDosVisitas ? "outline" : "destructive"} 
                              className={`${esDosVisitas ? 'border-yellow-500 text-yellow-800 bg-yellow-100' : 'bg-red-700 text-white font-bold'}`}
                            >
                              {alerta.totalVisitasFallidas}
                            </Badge>
                          </div>
                          <CardDescription className={esDosVisitas ? "text-yellow-800 font-semibold" : "text-red-800 font-semibold"}>
                            NIS: {alerta.nis} | OT: {alerta.nroOT}
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="pt-0">
                          <div className="space-y-2">
                            <div className="flex justify-between text-sm">
                              <span className={`font-medium ${esDosVisitas ? 'text-yellow-800' : 'text-red-800'}`}>Tipo O/S:</span>
                              <Badge 
                                variant="outline" 
                                className={`text-xs ${esDosVisitas ? 'border-yellow-500 text-yellow-800' : 'border-red-500 text-red-800'}`}
                              >
                                {alerta.tipoOS}
                              </Badge>
                            </div>
                            
                            {/* Última fecha resaltada */}
                            <div className={`${esDosVisitas ? 'bg-yellow-200 border-yellow-300' : 'bg-red-200 border-red-300'} p-2 rounded border`}>
                              <div className={`text-xs font-medium ${esDosVisitas ? 'text-yellow-900' : 'text-red-900'}`}>
                                Última Visita Fallida:
                              </div>
                              <div className={`text-sm font-bold ${esDosVisitas ? 'text-yellow-900' : 'text-red-900'}`}>
                                📅 {formatearFecha(alerta.ultimaVisitaFallida)}
                              </div>
                            </div>
                            
                            <div className={`${esDosVisitas ? 'bg-yellow-100 border-yellow-300' : 'bg-red-100 border-red-300'} p-3 rounded border shadow-sm`}>
                              <div className={`text-sm font-semibold mb-1 ${esDosVisitas ? 'text-yellow-900' : 'text-red-900'}`}>
                                Dirección a {esDosVisitas ? 'Considerar' : 'EVITAR'}:
                              </div>
                              <div className={`text-sm font-bold leading-relaxed ${esDosVisitas ? 'text-yellow-900' : 'text-red-900'} ${!alerta.direccion || alerta.direccion === "Dirección no disponible" ? 'italic' : ''}`}>
                                📍 {alerta.direccion || "Dirección no disponible"}
                              </div>
                            </div>
                            
                            <div className="flex space-x-2 mt-3">
                          <Button 
                            variant={esDosVisitas ? "outline" : "destructive"} 
                            size="sm" 
                            className={`flex-1 ${ 
                              esDosVisitas 
                                ? 'border-yellow-500 text-yellow-800 hover:bg-yellow-100' 
                                : 'bg-red-700 hover:bg-red-800'
                            }`}
                            onClick={() => setAlertaBolsaExpandida(alerta)}
                          >
                            <Eye className="mr-2 h-4 w-4" />
                            Ver Historial
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="flex-1"
                            onClick={() => exportarPDFIndividual(alerta)}
                          >
                            <Download className="mr-2 h-4 w-4" />
                            Exportar PDF
                          </Button>
                        </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
              
              {/* Modal para alerta de bolsa expandida */}
              {alertaBolsaExpandida && typeof alertaBolsaExpandida === 'object' && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                  <Card className={`max-w-6xl w-full max-h-[90vh] overflow-y-auto ${ 
                    alertaBolsaExpandida.totalVisitasFallidas === 2 
                      ? 'border-yellow-500' 
                      : 'border-red-500'
                  }`}>
                    <CardHeader className={
                      alertaBolsaExpandida.totalVisitasFallidas === 2 
                        ? 'bg-yellow-50' 
                        : 'bg-red-50'
                    }>
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className={`text-xl ${ 
                            alertaBolsaExpandida.totalVisitasFallidas === 2 
                              ? 'text-yellow-900' 
                              : 'text-red-900'
                          } font-bold`}>
                            {alertaBolsaExpandida.totalVisitasFallidas === 2 ? '⚠️' : '🚫'} { 
                              alertaBolsaExpandida.totalVisitasFallidas === 2 
                                ? 'Considerar Revisar' 
                                : 'NO ENVIAR PERSONAL'
                            } - {alertaBolsaExpandida.nombreCliente} {alertaBolsaExpandida.apellidoCliente}
                          </CardTitle>
                          <CardDescription className={
                            alertaBolsaExpandida.totalVisitasFallidas === 2 
                              ? 'text-yellow-800' 
                              : 'text-red-800'
                          }>
                            NIS: {alertaBolsaExpandida.nis} | OT: {alertaBolsaExpandida.nroOT} | {alertaBolsaExpandida.totalVisitasFallidas} visita(s) fallida(s) previa(s)
                          </CardDescription>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setAlertaBolsaExpandida(null)}
                        >
                          ×
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      {/* Alerta destacada */}
                      <Alert className={
                        alertaBolsaExpandida.totalVisitasFallidas === 2 
                          ? 'border-yellow-500 bg-yellow-50' 
                          : 'border-red-500 bg-red-50'
                      }>
                        <AlertTriangle className={
                          alertaBolsaExpandida.totalVisitasFallidas === 2 
                            ? 'h-4 w-4 text-yellow-600' 
                            : 'h-4 w-4 text-red-600'
                        } />
                        <AlertTitle className={
                          alertaBolsaExpandida.totalVisitasFallidas === 2 
                            ? 'text-yellow-800 font-bold' 
                            : 'text-red-800 font-bold'
                        }>
                          {alertaBolsaExpandida.totalVisitasFallidas === 2 
                            ? '⚠️ PRECAUCIÓN - Dos Visitas Fallidas Previas' 
                            : '¡PELIGRO DE VISITA FALLIDA!'
                          }
                        </AlertTitle>
                        <AlertDescription className={
                          alertaBolsaExpandida.totalVisitasFallidas === 2 
                            ? 'text-yellow-700' 
                            : 'text-red-700'
                        }>
                          {alertaBolsaExpandida.totalVisitasFallidas === 2 
                            ? `Esta dirección tiene ${alertaBolsaExpandida.totalVisitasFallidas} visitas fallidas previas. 
                               Considerar evaluar antes de enviar personal o tomar precauciones adicionales.`
                            : `Esta dirección tiene ${alertaBolsaExpandida.totalVisitasFallidas} visita(s) fallida(s) previa(s). 
                               NO ENVIAR PERSONAL a esta ubicación para evitar pérdida de tiempo y recursos.`
                          }
                        </AlertDescription>
                      </Alert>
                      
                      {/* Información básica */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label className={`font-semibold ${ 
                            alertaBolsaExpandida.totalVisitasFallidas === 2 
                              ? 'text-yellow-800' 
                              : 'text-red-800'
                          }`}>NIS</Label>
                          <p className={`text-lg font-mono ${ 
                            alertaBolsaExpandida.totalVisitasFallidas === 2 
                              ? 'text-yellow-900' 
                              : 'text-red-900'
                          }`}>{alertaBolsaExpandida.nis}</p>
                        </div>
                        <div>
                          <Label className={`font-semibold ${ 
                            alertaBolsaExpandida.totalVisitasFallidas === 2 
                              ? 'text-yellow-800' 
                              : 'text-red-800'
                          }`}>Nro OT/OS (Bolsa Actual)</Label>
                          <p className={`text-lg font-mono ${ 
                            alertaBolsaExpandida.totalVisitasFallidas === 2 
                              ? 'text-yellow-900' 
                              : 'text-red-900'
                          }`}>{alertaBolsaExpandida.nroOT}</p>
                        </div>
                        <div>
                          <Label className={`font-semibold ${ 
                            alertaBolsaExpandida.totalVisitasFallidas === 2 
                              ? 'text-yellow-800' 
                              : 'text-red-800'
                          }`}>Tipo O/S (Bolsa)</Label>
                          <p><Badge variant="outline" className={
                            alertaBolsaExpandida.totalVisitasFallidas === 2 
                              ? 'border-yellow-500 text-yellow-800' 
                              : 'border-red-500 text-red-800'
                          }>{alertaBolsaExpandida.tipoOS}</Badge></p>
                        </div>
                        <div>
                          <Label className={`font-semibold ${ 
                            alertaBolsaExpandida.totalVisitasFallidas === 2 
                              ? 'text-yellow-800' 
                              : 'text-red-800'
                          }`}>Tipo O/S (Producción)</Label>
                          <p><Badge variant="outline" className={
                            alertaBolsaExpandida.totalVisitasFallidas === 2 
                              ? 'border-yellow-500 text-yellow-800' 
                              : 'border-red-500 text-red-800'
                          }>{alertaBolsaExpandida.tipoOSProduccion}</Badge></p>
                        </div>
                        <div className="col-span-2">
                          <Label className={`font-semibold ${ 
                            alertaBolsaExpandida.totalVisitasFallidas === 2 
                              ? 'text-yellow-800' 
                              : 'text-red-800'
                          }`}>
                            Dirección a {alertaBolsaExpandida.totalVisitasFallidas === 2 ? 'Considerar' : 'EVITAR'}
                          </Label>
                          <p className={`text-gray-700 font-medium leading-relaxed ${ 
                            alertaBolsaExpandida.totalVisitasFallidas === 2 
                              ? 'bg-yellow-100 border-yellow-300' 
                              : 'bg-red-100 border-red-300'
                          } p-3 rounded border shadow-sm ${!alertaBolsaExpandida.direccion || alertaBolsaExpandida.direccion === "Dirección no disponible" ? 'italic' : ''}`}>
                            📍 {alertaBolsaExpandida.direccion || "Dirección no disponible"}
                          </p>
                        </div>
                      </div>
                      
                      {/* Historial de Visitas Fallidas */}
                      <div>
                        <h4 className="font-semibold mb-4">Historial de Visitas</h4>
                        <VisitasFallidasHistorial 
                            visitas={alertaBolsaExpandida.visitasFallidasPrevias}
                            formatearFecha={formatearFecha}
                        />
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}
            </TabsContent>
            
            <TabsContent value="dashboard" className="space-y-4">
              <Dashboard alertas={alertas} />
            </TabsContent>
            
            
            
            <TabsContent value="estadisticas" className="space-y-4">
              <Estadisticas produccion={produccion} />
            </TabsContent>
            
            <TabsContent value="exportar" className="space-y-4">
              <Exportador alertas={alertas} formatearFecha={formatearFecha} />
            </TabsContent>
            <TabsContent value="fallidas" className="space-y-4">
              <EstadisticasFallidas produccion={produccion} />
            </TabsContent>
            <TabsContent value="rendimiento" className="space-y-4">
              <RendimientoCuadrillas produccion={produccion} ucMedida={ucMedida} />
            </TabsContent>
          </Tabs>
        </div>
      )}
    </div>
  );
}