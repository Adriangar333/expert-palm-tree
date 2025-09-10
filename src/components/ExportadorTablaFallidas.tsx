'use client';

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Download, FileSpreadsheet, FileText } from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { utils, writeFile } from "xlsx";

interface Produccion {
  "VISITA FALLIDA": string;
  "TIPO O/S": string;
  "NIS": string;
  "FECHA RESOLUCION": any;
  [key: string]: any;
}

interface ExportadorTablaFallidasProps {
  data: [string, Produccion[]][];
  title: string;
}

export default function ExportadorTablaFallidas({ data, title }: ExportadorTablaFallidasProps) {
  const [formato, setFormato] = useState<"excel" | "pdf">("excel");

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

  const formatearFecha = (fecha: any): string => {
    const date = parseDate(fecha);
    return date ? date.toLocaleDateString('es-ES') : 'N/A';
  };

  const generarReporteExcel = () => {
    const wb = utils.book_new();
    
    // Summary sheet
    const summaryData = data.map(([key, producciones]) => ({
      "Clave": key,
      "Cantidad": producciones.length,
    }));
    const wsSummary = utils.json_to_sheet(summaryData);
    utils.book_append_sheet(wb, wsSummary, "Resumen");

    // Detail sheet
    const detailData = data.flatMap(([_, producciones]) => 
      producciones.map(p => ({
        ...p,
        "FECHA RESOLUCION": formatearFecha(p["FECHA RESOLUCION"]),
      }))
    );
    const wsDetail = utils.json_to_sheet(detailData);
    utils.book_append_sheet(wb, wsDetail, "Detalle");

    writeFile(wb, `reporte_${title.replace(/ /g, "_")}_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const generarReportePDF = () => {
    const doc = new jsPDF();
    doc.text(`Reporte de ${title}`, 14, 15);

    // Summary table
    autoTable(doc, {
      head: [["Clave", "Cantidad"]],
      body: data.map(([key, producciones]) => [key, producciones.length]),
      startY: 20,
    });

    

    doc.save(`reporte_${title.replace(/ /g, "_")}_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const handleExportar = () => {
    if (data.length === 0) {
      alert("No hay datos para exportar.");
      return;
    }

    if (formato === "excel") {
      generarReporteExcel();
    } else {
      generarReportePDF();
    }
  };

  return (
    <div className="flex items-center gap-2">
      <Select value={formato} onValueChange={(value: any) => setFormato(value)}>
        <SelectTrigger className="w-[120px]">
          <SelectValue placeholder="Formato" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="excel">Excel</SelectItem>
          <SelectItem value="pdf">PDF</SelectItem>
        </SelectContent>
      </Select>
      <Button onClick={handleExportar} size="sm">
        <Download className="mr-2 h-4 w-4" />
        Exportar
      </Button>
    </div>
  );
}
