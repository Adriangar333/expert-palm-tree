'use client';

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Download } from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { utils, writeFile } from "xlsx";

// An interface that more closely matches the full production data
interface Produccion {
  "NIS": string;
  "TIPO O/S": string;
  "NRO OT/OS": string;
  "FECHA RESOLUCION": any;
  "DIRECCION": string;
  "ESTADO DE ACTIVIDAD": string;
  [key: string]: any; // Allow other properties
}

interface ExportadorModalProps {
  data: Produccion[];
  title: string;
}

export default function ExportadorModal({ data, title }: ExportadorModalProps) {
  const [formato, setFormato] = useState<"excel" | "pdf">("pdf"); // Default to PDF as it was the issue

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
    return date ? date.toLocaleDateString('es-ES', { year: 'numeric', month: '2-digit', day: '2-digit' }) : 'N/A';
  };

  const generarReporteExcel = () => {
    const ws = utils.json_to_sheet(data.map(p => ({
      ...p,
      "FECHA RESOLUCION": formatearFecha(p["FECHA RESOLUCION"]),
    })));
    const wb = utils.book_new();
    utils.book_append_sheet(wb, ws, title);
    writeFile(wb, `reporte_${title.replace(/\W/g, "_")}.xlsx`);
  };

  const generarReportePDF = () => {
    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(18);
    doc.text(`Reporte de Visitas Fallidas`, 14, 22);
    doc.setFontSize(11);
    doc.setTextColor(100);
    doc.text(`Detalle para: ${title}`, 14, 30);

    // Define columns and their corresponding keys in the data
    const columns = ["NIS", "Tipo O/S", "Nro. OT/OS", "Fecha Resolución", "Dirección", "Estado Actividad"];
    const keys = ["NIS", "TIPO O/S", "NRO OT/OS", "FECHA RESOLUCION", "DIRECCION", "ESTADO DE ACTIVIDAD"];

    const tableRows = data.map(p =>
      keys.map(key => {
        if (key === "FECHA RESOLUCION") {
          return formatearFecha(p[key]);
        }
        return p[key] || 'N/A'; // Handle undefined or null values
      })
    );

    autoTable(doc, {
      head: [columns],
      body: tableRows,
      startY: 40,
      theme: 'grid',
      headStyles: { fillColor: [44, 62, 80] }, // Darker, more professional color
      styles: { fontSize: 8 },
      alternateRowStyles: { fillColor: [245, 245, 245] },
    });

    // Footer
    const pageCount = doc.getNumberOfPages(); // Correct way to get page count
    for(let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(9);
      doc.setTextColor(150);
      const text = `Página ${i} de ${pageCount}`;
      const textWidth = doc.getStringUnitWidth(text) * doc.getFontSize() / doc.internal.scaleFactor;
      const x = (doc.internal.pageSize.width - textWidth) / 2;
      doc.text(text, x, doc.internal.pageSize.height - 10);
    }

    doc.save(`reporte_${title.replace(/\W/g, "_")}.pdf`);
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