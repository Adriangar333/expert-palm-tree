'use client';

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Download, FileSpreadsheet, FileText, BarChart3 } from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { write, utils } from "xlsx";

interface Alerta {
  nis: string;
  nroOT: string;
  tipoOS: string;
  nombreCliente: string;
  apellidoCliente: string;
  direccion: string;
  visitasFallidas: any[];
  tipoOSProduccion: string;
}

interface ExportadorProps {
  alertas: Alerta[];
  formatearFecha: (fecha: any) => string;
}

export default function Exportador({ alertas, formatearFecha }: ExportadorProps) {
  const [formato, setFormato] = useState<"excel" | "pdf" | "csv">("excel");
  const [incluirDetalle, setIncluirDetalle] = useState(true);
  const [incluirResumen, setIncluirResumen] = useState(true);
  const [tipoReporte, setTipoReporte] = useState<"completo" | "resumen" | "detalle">("completo");

  const generarReporteExcel = () => {
    try {
      const workbook = utils.book_new();

      if (incluirResumen || tipoReporte === "resumen") {
        // Hoja de resumen
        const datosResumen = alertas.map(alerta => ({
          NIS: alerta.nis,
          "Nro OT/OS": alerta.nroOT,
          "Tipo O/S": alerta.tipoOS,
          "Nombre Cliente": alerta.nombreCliente,
          "Apellido Cliente": alerta.apellidoCliente,
          Dirección: alerta.direccion,
          "Total Visitas Fallidas": alerta.visitasFallidas.length,
          "Tipo O/S Producción": alerta.tipoOSProduccion,
        }));

        const hojaResumen = utils.json_to_sheet(datosResumen);
        utils.book_append_sheet(workbook, hojaResumen, "Resumen de Alertas");
      }

      if (incluirDetalle || tipoReporte === "detalle") {
        // Hoja de detalle
        const datosDetalle: any[] = [];
        alertas.forEach(alerta => {
          alerta.visitasFallidas.forEach((visita, index) => {
            datosDetalle.push({
              "NIS": alerta.nis,
              "Nro OT/OS (Bolsa)": alerta.nroOT,
              "Tipo O/S (Bolsa)": alerta.tipoOS,
              "Cliente": `${alerta.nombreCliente} ${alerta.apellidoCliente}`,
              "Nro OT/OS (Producción)": visita["Nro OT/OS"],
              "Tipo O/S (Producción)": visita["Tipo O/S"],
              "Visita Fallida": visita["VISITA FALLIDA"],
              "Fecha Resolución": formatearFecha(visita["FECHA RESOLUCION"]),

              "Corregimiento": visita["Corregimiento"],
              "Distrito": visita["Distrito"],
              "Tipo Regulación": visita["TIPO REGULACION"],
            });
          });
        });

        const hojaDetalle = utils.json_to_sheet(datosDetalle);
        utils.book_append_sheet(workbook, hojaDetalle, "Detalle de Visitas");
      }

      // Estadísticas
      const stats = {
        "Total Alertas": alertas.length,
        "Total Visitas Fallidas": alertas.reduce((sum, a) => sum + a.visitasFallidas.length, 0),
        "Promedio Visitas por Alerta": alertas.length > 0 ? (alertas.reduce((sum, a) => sum + a.visitasFallidas.length, 0) / alertas.length).toFixed(2) : 0,
        "Clientes Únicos": new Set(alertas.map(a => a.nis)).size,
      };

      const datosStats = Object.entries(stats).map(([key, value]) => ({
        Métrica: key,
        Valor: value,
      }));

      const hojaStats = utils.json_to_sheet(datosStats);
      utils.book_append_sheet(workbook, hojaStats, "Estadísticas");

      // Descargar archivo
      const excelBuffer = write(workbook, { bookType: "xlsx", type: "array" });
      const blob = new Blob([excelBuffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `reporte_alertas_${new Date().toISOString().split('T')[0]}.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error generando Excel:", error);
      throw error;
    }
  };

  const generarReportePDF = () => {
    try {
      const doc = new jsPDF();
      let yPos = 20;

      // Título
      doc.setFontSize(18);
      doc.text("Reporte de Alertas - Clientes con Visitas Fallidas", 14, yPos);
      yPos += 15;

      // Fecha de generación
      doc.setFontSize(10);
      doc.text(`Fecha de generación: ${new Date().toLocaleDateString('es-ES')}`, 14, yPos);
      yPos += 15;

      // Resumen estadístico
      if (incluirResumen || tipoReporte === "resumen") {
        doc.setFontSize(14);
        doc.text("Resumen Estadístico", 14, yPos);
        yPos += 10;

        const stats = [
          ["Total Alertas", alertas.length.toString()],
          ["Total Visitas Fallidas", alertas.reduce((sum, a) => sum + a.visitasFallidas.length, 0).toString()],
          ["Promedio Visitas por Alerta", alertas.length > 0 ? (alertas.reduce((sum, a) => sum + a.visitasFallidas.length, 0) / alertas.length).toFixed(2) : "0"],
          ["Clientes Únicos", new Set(alertas.map(a => a.nis)).size.toString()],
        ];

        autoTable(doc, {
          head: [["Métrica", "Valor"]],
          body: stats,
          startY: yPos,
        });
        yPos = (doc as any).lastAutoTable.finalY + 15;
      }

      // Tabla de alertas
      if (incluirResumen || tipoReporte === "resumen") {
        doc.setFontSize(14);
        doc.text("Alertas Generadas", 14, yPos);
        yPos += 10;

        const datosTabla = alertas.map(alerta => [
          alerta.nis,
          alerta.nroOT,
          alerta.tipoOS,
          `${alerta.nombreCliente} ${alerta.apellidoCliente}`,
          alerta.visitasFallidas.length.toString(),
        ]);

        autoTable(doc, {
          head: [["NIS", "Nro OT/OS", "Tipo O/S", "Cliente", "Visitas Fallidas"]],
          body: datosTabla,
          startY: yPos,
          styles: { fontSize: 8 },
        });
        yPos = (doc as any).lastAutoTable.finalY + 15;
      }

      // Detalle de visitas fallidas
      if (incluirDetalle || tipoReporte === "detalle") {
        doc.setFontSize(14);
        doc.text("Detalle de Visitas Fallidas", 14, yPos);
        yPos += 10;

        alertas.forEach((alerta, index) => {
          if (yPos > 250) {
            doc.addPage();
            yPos = 20;
          }

          doc.setFontSize(12);
          doc.text(`Alerta ${index + 1}: ${alerta.nombreCliente} ${alerta.apellidoCliente}`, 14, yPos);
          yPos += 8;

          doc.setFontSize(10);
          doc.text(`NIS: ${alerta.nis} | OT: ${alerta.nroOT} | Visitas: ${alerta.visitasFallidas.length}`, 14, yPos);
          yPos += 8;

          const datosVisitas = alerta.visitasFallidas.map(visita => [
            visita["NRO OT/OS"],
            visita["TIPO O/S"],
            visita["VISITA FALLIDA"],
            formatearFecha(visita["FECHA RESOLUCION"]),
          ]);

          autoTable(doc, {
            head: [["OT", "Tipo O/S", "Estado", "Fecha"]],
            body: datosVisitas,
            startY: yPos,
            styles: { fontSize: 8 },
            margin: { left: 14 },
          });
          yPos = (doc as any).lastAutoTable.finalY + 10;
        });
      }

      doc.save(`reporte_alertas_${new Date().toISOString().split('T')[0]}.pdf`);
    } catch (error) {
      console.error("Error generando PDF:", error);
      throw error;
    }
  };

  const generarReporteCSV = () => {
    try {
      let csvContent = "";

      if (incluirResumen || tipoReporte === "resumen") {
        // Resumen de alertas
        const headersResumen = [
          "NIS",
          "Nro OT/OS",
          "Tipo O/S",
          "Nombre Cliente",
          "Apellido Cliente",
          "Dirección",
          "Total Visitas Fallidas",
          "Tipo O/S Producción"
        ];

        const rowsResumen = alertas.map(alerta => [
          alerta.nis,
          alerta.nroOT,
          alerta.tipoOS,
          alerta.nombreCliente,
          alerta.apellidoCliente,
          alerta.direccion,
          alerta.visitasFallidas.length.toString(),
          alerta.tipoOSProduccion
        ]);

        csvContent += "RESUMEN DE ALERTAS\n";
        csvContent += headersResumen.join(",") + "\n";
        csvContent += rowsResumen.map(row => row.map(cell => `"${cell}"`).join(",")).join("\n") + "\n\n";
      }

      if (incluirDetalle || tipoReporte === "detalle") {
        // Detalle de visitas
        const headersDetalle = [
          "NIS",
          "Nro OT/OS (Bolsa)",
          "Tipo O/S (Bolsa)",
          "Cliente",
          "Nro OT/OS (Producción)",
          "Tipo O/S (Producción)",
          "Visita Fallida",
          "Fecha Resolución",
  
          "Corregimiento",
          "Distrito"
        ];

        const rowsDetalle: string[] = [];
        alertas.forEach(alerta => {
          alerta.visitasFallidas.forEach(visita => {
            rowsDetalle.push([
              alerta.nis,
              alerta.nroOT,
              alerta.tipoOS,
              `${alerta.nombreCliente} ${alerta.apellidoCliente}`,
              visita["Nro OT/OS"],
              visita["Tipo O/S"],
              visita["VISITA FALLIDA"],
              formatearFecha(visita["FECHA RESOLUCION"]),
              visita["Corregimiento"],
              visita["Distrito"]
            ].map(cell => `"${cell}"`).join(","));
          });
        });

        csvContent += "DETALLE DE VISITAS FALLIDAS\n";
        csvContent += headersDetalle.join(",") + "\n";
        csvContent += rowsDetalle.join("\n") + "\n";
      }

      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `reporte_alertas_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error("Error generando CSV:", error);
      throw error;
    }
  };

  const handleExportar = () => {
    if (alertas.length === 0) {
      alert("No hay alertas para exportar");
      return;
    }

    try {
      switch (formato) {
        case "excel":
          generarReporteExcel();
          break;
        case "pdf":
          generarReportePDF();
          break;
        case "csv":
          generarReporteCSV();
          break;
      }
    } catch (error) {
      console.error("Error al generar reporte:", error);
      alert(`Ocurrió un error al generar el reporte: ${error.message || "Error desconocido"}`);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <Download className="mr-2 h-5 w-5" />
          Exportar Reportes
        </CardTitle>
        <CardDescription>
          Genera reportes en diferentes formatos con las alertas detectadas
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <Label htmlFor="formato">Formato de Exportación</Label>
            <Select value={formato} onValueChange={(value: any) => setFormato(value)}>
              <SelectTrigger>
                <SelectValue placeholder="Seleccione formato" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="excel">
                  <div className="flex items-center">
                    <FileSpreadsheet className="mr-2 h-4 w-4" />
                    Excel (.xlsx)
                  </div>
                </SelectItem>
                <SelectItem value="pdf">
                  <div className="flex items-center">
                    <FileText className="mr-2 h-4 w-4" />
                    PDF
                  </div>
                </SelectItem>
                <SelectItem value="csv">
                  <div className="flex items-center">
                    <BarChart3 className="mr-2 h-4 w-4" />
                    CSV
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="tipoReporte">Tipo de Reporte</Label>
            <Select value={tipoReporte} onValueChange={(value: any) => setTipoReporte(value)}>
              <SelectTrigger>
                <SelectValue placeholder="Seleccione tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="completo">Completo (Resumen + Detalle)</SelectItem>
                <SelectItem value="resumen">Solo Resumen</SelectItem>
                <SelectItem value="detalle">Solo Detalle</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Total Alertas</Label>
            <div className="p-2 border rounded bg-gray-50">
              {alertas.length} alertas encontradas
            </div>
          </div>
        </div>

        {tipoReporte === "completo" && (
          <div className="space-y-4">
            <Label>Opciones de Contenido</Label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="incluirResumen"
                  checked={incluirResumen}
                  onCheckedChange={(checked) => setIncluirResumen(checked as boolean)}
                />
                <Label htmlFor="incluirResumen">Incluir resumen de alertas</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="incluirDetalle"
                  checked={incluirDetalle}
                  onCheckedChange={(checked) => setIncluirDetalle(checked as boolean)}
                />
                <Label htmlFor="incluirDetalle">Incluir detalle de visitas</Label>
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-between items-center pt-4 border-t">
          <div className="text-sm text-gray-600">
            {formato === "excel" && "Exportará múltiples hojas con resumen, detalle y estadísticas"}
            {formato === "pdf" && "Exportará un reporte PDF con formato profesional"}
            {formato === "csv" && "Exportará datos en formato CSV plano"}
          </div>
          <Button onClick={handleExportar} className="px-6">
            <Download className="mr-2 h-4 w-4" />
            Generar Reporte
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}