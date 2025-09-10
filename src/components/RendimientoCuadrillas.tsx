'use client';

import { useMemo, useState, Fragment } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ChevronDown, ChevronRight } from "lucide-react";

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

interface RendimientoCuadrillasProps {
  produccion: Produccion[];
  ucMedida: Record<string, number>;
}

export default function RendimientoCuadrillas({ produccion, ucMedida }: RendimientoCuadrillasProps) {
  const [expandedCuadrillas, setExpandedCuadrillas] = useState<string[]>([]);

  const toggleCuadrilla = (cuadrilla: string) => {
    setExpandedCuadrillas(prev =>
      prev.includes(cuadrilla)
        ? prev.filter(c => c !== cuadrilla)
        : [...prev, cuadrilla]
    );
  };

  const rendimiento = useMemo(() => {
    const cuadrillasMap = new Map<string, Map<string, { osCount: number; ucTotal: number }>>();

    produccion.forEach(p => {
      const tipoBrigada = p["TIPO DE BRIGADA"] || "Sin Brigada";
      const recurso = p["RECURSOS"] || "Sin Recurso";
      
      if (!cuadrillasMap.has(tipoBrigada)) {
        cuadrillasMap.set(tipoBrigada, new Map());
      }
      const recursosMap = cuadrillasMap.get(tipoBrigada)!;

      if (!recursosMap.has(recurso)) {
        recursosMap.set(recurso, { osCount: 0, ucTotal: 0 });
      }
      const data = recursosMap.get(recurso)!;

      data.osCount += 1;
      const ucValue = parseFloat(String(p["UC"]).replace(',', '.'));
      if (!isNaN(ucValue)) {
        data.ucTotal += ucValue;
      }
    });

    const result: { cuadrilla: string; recursos: { recurso: string; osCount: number; ucTotal: number }[]; totalOs: number; totalUc: number }[] = [];

    cuadrillasMap.forEach((recursosMap, cuadrilla) => {
      let totalOsCuadrilla = 0;
      let totalUcCuadrilla = 0;
      const recursosList: { recurso: string; osCount: number; ucTotal: number }[] = [];

      recursosMap.forEach((data, recurso) => {
        recursosList.push({ recurso, ...data });
        totalOsCuadrilla += data.osCount;
        totalUcCuadrilla += data.ucTotal;
      });

      result.push({
        cuadrilla,
        recursos: recursosList.sort((a, b) => b.osCount - a.osCount),
        totalOs: totalOsCuadrilla,
        totalUc: totalUcCuadrilla,
      });
    });

    return result.sort((a, b) => b.totalOs - a.totalOs);
  }, [produccion]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Rendimiento de Cuadrillas</CardTitle>
        <CardDescription>Órdenes de Servicio y Valor (UC) por Cuadrilla y Técnico. Haz clic en una cuadrilla para ver el detalle.</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Cuadrilla / Recurso</TableHead>
              <TableHead className="text-right">Órdenes de Servicio</TableHead>
              <TableHead className="text-right">Valor (UC)</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rendimiento.map((cuadrillaData) => (
              <Fragment key={cuadrillaData.cuadrilla}>
                <TableRow 
                  className="bg-gray-100 font-bold hover:bg-gray-200 cursor-pointer"
                  onClick={() => toggleCuadrilla(cuadrillaData.cuadrilla)}
                >
                  <TableCell>
                    <div className="flex items-center">
                      {expandedCuadrillas.includes(cuadrillaData.cuadrilla) ? <ChevronDown className="h-4 w-4 mr-2" /> : <ChevronRight className="h-4 w-4 mr-2" />}
                      {cuadrillaData.cuadrilla}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">{cuadrillaData.totalOs}</TableCell>
                  <TableCell className="text-right">{cuadrillaData.totalUc.toFixed(2)}</TableCell>
                </TableRow>
                {expandedCuadrillas.includes(cuadrillaData.cuadrilla) && cuadrillaData.recursos.map((recursoData) => (
                  <TableRow key={`${cuadrillaData.cuadrilla}-${recursoData.recurso}`}>
                    <TableCell className="pl-12">{recursoData.recurso}</TableCell>
                    <TableCell className="text-right">{recursoData.osCount}</TableCell>
                    <TableCell className="text-right">{recursoData.ucTotal.toFixed(2)}</TableCell>
                  </TableRow>
                ))}
              </Fragment>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
