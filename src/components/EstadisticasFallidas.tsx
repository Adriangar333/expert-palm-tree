'use client';

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "./ui/button";
import ExportadorTablaFallidas from "./ExportadorTablaFallidas";
import ExportadorComparativa from "./ExportadorComparativa";
import ExportadorModal from "./ExportadorModal";
import GraficoFallidas from "./GraficoFallidas";
import { parseDate, formatearFecha } from "@/lib/utils";

interface Produccion {
  "VISITA FALLIDA": string;
  "TIPO O/S": string;
  "NIS": string;
  "NRO OT/OS": string;
  "FECHA RESOLUCION": any;
  "DIRECCION": string;
  "ESTADO DE ACTIVIDAD": string;
  [key: string]: any;
}

interface EstadisticasFallidasProps {
  produccion: Produccion[];
}

export default function EstadisticasFallidas({ produccion }: EstadisticasFallidasProps) {
  const [modalData, setModalData] = useState<{ titulo: string; datos: Produccion[] } | null>(null);

  const ahora = new Date();
  const mesActual = ahora.getMonth();
  const anioActual = ahora.getFullYear();
  const mesAnterior = mesActual === 0 ? 11 : mesActual - 1;
  const anioMesAnterior = mesActual === 0 ? anioActual - 1 : anioActual;

  const visitasFallidas = produccion.filter(p => p["VISITA FALLIDA"] === "VISITA FALLIDA");

  const fallidasMesActual = visitasFallidas.filter(p => {
    const fecha = parseDate(p["FECHA RESOLUCION"]);
    return fecha && fecha.getMonth() === mesActual && fecha.getFullYear() === anioActual;
  });

  const fallidasMesAnterior = visitasFallidas.filter(p => {
    const fecha = parseDate(p["FECHA RESOLUCION"]);
    return fecha && fecha.getMonth() === mesAnterior && fecha.getFullYear() === anioMesAnterior;
  });

  const agruparPor = (datos: Produccion[], campo: 'TIPO O/S' | 'NIS') => {
    return datos.reduce((acc, p) => {
      const clave = p[campo] || "Sin clasificar";
      if (!acc[clave]) {
        acc[clave] = [];
      }
      acc[clave].push(p);
      return acc;
    }, {} as Record<string, Produccion[]>);
  };

  const fallidasActualPorOS = Object.entries(agruparPor(fallidasMesActual, 'TIPO O/S')).sort(([,a], [,b]) => b.length - a.length);
  const fallidasAnteriorPorOS = Object.entries(agruparPor(fallidasMesAnterior, 'TIPO O/S')).sort(([,a], [,b]) => b.length - a.length);
  const fallidasActualPorNIS = Object.entries(agruparPor(fallidasMesActual, 'NIS')).sort(([,a], [,b]) => b.length - a.length);
  const fallidasAnteriorPorNIS = Object.entries(agruparPor(fallidasMesAnterior, 'NIS')).sort(([,a], [,b]) => b.length - a.length);

  const handleRowClick = (titulo: string, datos: Produccion[]) => {
    setModalData({ titulo, datos });
  };

  const renderTabla = (datos: [string, Produccion[]][], titulo: string) => (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <CardTitle>{titulo}</CardTitle>
          <ExportadorTablaFallidas data={datos} title={titulo} />
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Clave</TableHead>
              <TableHead className="text-right">Cantidad</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {datos.map(([clave, producciones]) => (
              <TableRow 
                key={clave} 
                onClick={() => handleRowClick(clave, producciones)} 
                className="cursor-pointer"
              >
                <TableCell>{clave}</TableCell>
                <TableCell className="text-right">{producciones.length}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );

  const getDireccion = (dato: Produccion): string => {
    const posiblesColumnas = ["DIRECCION", "DIRECCIÓN"];
    for (const col of posiblesColumnas) {
      if (dato[col] && String(dato[col]).trim()) {
        return String(dato[col]).trim();
      }
    }
    return 'N/A';
  };

  const renderModal = () => {
    if (!modalData) return null;

    const columns = ["NIS", "Tipo O/S", "Nro. OT/OS", "Fecha Resolución", "Dirección", "Estado Actividad"];
    const keys = ["NIS", "TIPO O/S", "NRO OT/OS", "FECHA RESOLUCION", "DIRECCION", "ESTADO DE ACTIVIDAD"];

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <Card className="max-w-4xl w-full max-h-[90vh] overflow-y-auto">
          <CardHeader>
            <div className="flex justify-between items-start">
              <CardTitle>{modalData.titulo}</CardTitle>
              <div className="flex items-center gap-2">
                <ExportadorModal data={modalData.datos} title={modalData.titulo} />
                <Button variant="outline" size="sm" onClick={() => setModalData(null)}>
                  ×
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  {columns.map(header => <TableHead key={header}>{header}</TableHead>)}
                </TableRow>
              </TableHeader>
              <TableBody>
                {modalData.datos.map((dato, index) => (
                  <TableRow key={index}>
                    {keys.map(key => (
                      <TableCell key={key}>
                        {key === "DIRECCION"
                          ? getDireccion(dato)
                          : key === "FECHA RESOLUCION"
                          ? formatearFecha(dato[key])
                          : (dato[key] || 'N/A')}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    );
  };

  return (
    <div className="space-y-6">
        <Card>
            <CardHeader>
                <CardTitle>Estadísticas de Visitas Fallidas</CardTitle>
                <CardDescription>
                    Comparativa de visitas fallidas entre el mes actual y el mes anterior.
                </CardDescription>
            </CardHeader>
        </Card>
        
      <Tabs defaultValue="os" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="os">Por Tipo O/S</TabsTrigger>
          <TabsTrigger value="nis">Por NIS</TabsTrigger>
        </TabsList>
        <TabsContent value="os">
          <div className="my-4">
            <GraficoFallidas dataActual={fallidasActualPorOS} dataAnterior={fallidasAnteriorPorOS} />
          </div>
          <div className="my-4">
            <ExportadorComparativa dataActual={fallidasActualPorOS} dataAnterior={fallidasAnteriorPorOS} title="Por Tipo OS" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {renderTabla(fallidasActualPorOS, "Mes Actual")}
            {renderTabla(fallidasAnteriorPorOS, "Mes Anterior")}
          </div>
        </TabsContent>
        <TabsContent value="nis">
          <div className="my-4">
            <ExportadorComparativa dataActual={fallidasActualPorNIS} dataAnterior={fallidasAnteriorPorNIS} title="Por NIS" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {renderTabla(fallidasActualPorNIS, "Mes Actual")}
            {renderTabla(fallidasAnteriorPorNIS, "Mes Anterior")}
          </div>
        </TabsContent>
      </Tabs>
      {renderModal()}
    </div>
  );
}