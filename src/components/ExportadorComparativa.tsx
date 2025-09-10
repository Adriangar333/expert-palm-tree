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

interface ExportadorComparativaProps {
  dataActual: [string, Produccion[]][];
  dataAnterior: [string, Produccion[]][];
  title: string;
}

export default function ExportadorComparativa({ dataActual, dataAnterior, title }: ExportadorComparativaProps) {
  const [formato, setFormato] = useState<"excel" | "pdf">("excel");

  const getComparisonData = () => {
    const allKeys = [...new Set([...dataActual.map(([key]) => key), ...dataAnterior.map(([key]) => key)])];

    return allKeys.map(key => {
      const actual = dataActual.find(([k]) => k === key);
      const anterior = dataAnterior.find(([k]) => k === key);
      return {
        "Clave": key,
        "Mes Actual": actual ? actual[1].length : 0,
        "Mes Anterior": anterior ? anterior[1].length : 0,
        "Diferencia": (actual ? actual[1].length : 0) - (anterior ? anterior[1].length : 0),
      };
    });
  };

  const generarReporteExcel = () => {
    const comparisonData = getComparisonData();
    const ws = utils.json_to_sheet(comparisonData);
    const wb = utils.book_new();
    utils.book_append_sheet(wb, ws, "Comparativa");

    writeFile(wb, `reporte_comparativa_${title.replace(/ /g, "_")}_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const generarReportePDF = () => {
    const doc = new jsPDF();
    doc.text(`Reporte Comparativo - ${title}`, 14, 15);

    const comparisonData = getComparisonData();
    const tableColumn = ["Clave", "Mes Actual", "Mes Anterior", "Diferencia"];
    const tableRows = comparisonData.map(d => [
      d.Clave,
      d["Mes Actual"],
      d["Mes Anterior"],
      d.Diferencia,
    ]);

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 20,
    });

    doc.save(`reporte_comparativa_${title.replace(/ /g, "_")}_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const handleExportar = () => {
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
        Exportar Comparativa
      </Button>
    </div>
  );
}
