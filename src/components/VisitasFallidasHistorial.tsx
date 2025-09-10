'use client';

import { useMemo } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

interface Visita {
  "FECHA RESOLUCION": any;
  [key: string]: any;
}

interface Props {
  visitas: Visita[];
  formatearFecha: (fecha: any) => string;
}

// Helper para convertir a fecha de forma segura
const parseDate = (fecha: any): Date | null => {
  if (!fecha) return null;
  if (fecha instanceof Date) return fecha;
  
  // Manejar números de serie de Excel
  if (typeof fecha === 'number' && fecha > 1) {
    return new Date(Math.round((fecha - 25569) * 86400 * 1000));
  }

  // Manejar strings
  const date = new Date(fecha);
  if (!isNaN(date.getTime())) {
    return date;
  }

  return null;
};

export default function VisitasFallidasHistorial({ visitas, formatearFecha }: Props) {
  const visitasProcesadas = useMemo(() => {
    // 1. Ordenar por fecha descendente
    const visitasOrdenadas = [...visitas].sort((a, b) => {
        const fechaA = parseDate(a["FECHA RESOLUCION"]);
        const fechaB = parseDate(b["FECHA RESOLUCION"]);
        if (!fechaA) return 1;
        if (!fechaB) return -1;
        return fechaB.getTime() - fechaA.getTime();
    });

    // 2. Agrupar por mes y año
    const visitasAgrupadas = visitasOrdenadas.reduce((acc, visita) => {
      const fechaVisita = parseDate(visita["FECHA RESOLUCION"]);
      if (!fechaVisita) return acc;

      const claveMes = fechaVisita.toLocaleString('es-ES', { month: 'long', year: 'numeric' });
      if (!acc[claveMes]) {
        acc[claveMes] = [];
      }
      acc[claveMes].push(visita);
      return acc;
    }, {} as Record<string, Visita[]>);

    return visitasAgrupadas;
  }, [visitas]);

  return (
    <div className="space-y-4">
      {Object.keys(visitasProcesadas).length === 0 ? (
        <p className="text-center text-gray-500">No hay historial de visitas.</p>
      ) : (
        Object.entries(visitasProcesadas).map(([claveMes, visitasDelMes]) => (
          <div key={claveMes}>
            <h4 className="font-semibold text-lg capitalize mb-2 text-blue-700 border-b pb-1">{claveMes}</h4>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[120px]">NRO OT/OS</TableHead>
                  <TableHead className="w-[250px]">TIPO O/S</TableHead>
                  <TableHead className="w-[120px]">Estado</TableHead>
                  <TableHead className="w-[150px]">FECHA RESOLUCION</TableHead>
                  <TableHead className="w-[150px]">TIPO REGULACION</TableHead>
                  <TableHead>CORREGIMIENTO</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visitasDelMes.map((visita, idx) => (
                  <TableRow key={idx} className="align-middle">
                    <TableCell className="font-medium align-middle">{visita["NRO OT/OS"]}</TableCell>
                    <TableCell className="whitespace-normal align-middle">{visita["TIPO O/S"]}</TableCell>
                    <TableCell className="align-middle">
                      <div className="flex items-center justify-center">
                        <Badge variant="destructive">{visita["VISITA FALLIDA"]}</Badge>
                      </div>
                    </TableCell>
                    <TableCell className="font-semibold align-middle">{formatearFecha(visita["FECHA RESOLUCION"])}</TableCell>
                    <TableCell className="align-middle">{visita["TIPO REGULACION"] || "N/A"}</TableCell>
                    <TableCell className="align-middle">{visita["CORREGIMIENTO"] || "N/A"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ))
      )}
    </div>
  );
}
