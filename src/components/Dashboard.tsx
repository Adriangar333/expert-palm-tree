'use client';

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, Filter, Download, Eye, Calendar } from "lucide-react";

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

interface DashboardProps {
  alertas: Alerta[];
}

export default function Dashboard({ alertas }: DashboardProps) {
  const [filtroNIS, setFiltroNIS] = useState("");
  const [filtroCliente, setFiltroCliente] = useState("");
  const [filtroTipoOS, setFiltroTipoOS] = useState("");
  const [filtroMes, setFiltroMes] = useState("");
  const [filtroAnio, setFiltroAnio] = useState("");
  const [alertaSeleccionada, setAlertaSeleccionada] = useState<Alerta | null>(null);

  // Obtener tipos de O/S únicos para el filtro
  const tiposOSUnicos = [...new Set(alertas.map(a => a.tipoOS))];

  // Obtener meses y años únicos de las fechas de resolución
  const getMonthName = (monthNumber: string) => {
    const date = new Date();
    date.setMonth(parseInt(monthNumber, 10) - 1);
    return date.toLocaleString('es-ES', { month: 'long' });
  };

  const mesesUnicos = [...new Set(alertas.flatMap(a => 
    a.visitasFallidas.map(v => {
      const fecha = v["FECHA RESOLUCION"];
      if (typeof fecha === 'string' && fecha.trim()) {
        const partes = fecha.split(/[/\\-]/);
        if (partes.length >= 2) {
          const mes = partes[1].padStart(2, '0');
          if (parseInt(mes) >= 1 && parseInt(mes) <= 12) {
            return mes;
          }
        }
      }
      return "";
    }).filter(mes => mes)
  ))].sort();

  const aniosUnicos = [...new Set(alertas.flatMap(a => 
    a.visitasFallidas.map(v => {
      const fecha = v["FECHA RESOLUCION"];
      if (typeof fecha === 'string' && fecha.trim()) {
        const partes = fecha.split(/[/\\-]/);
        if (partes.length >= 3) {
          const anio = partes[2];
          const anioNum = parseInt(anio);
          const anioActual = new Date().getFullYear();
          if (anioNum >= 2020 && anioNum <= anioActual + 1) {
            return anio;
          }
        }
      }
      return "";
    }).filter(anio => anio)
  ))].sort();

  // Filtrar alertas
  const alertasFiltradas = alertas.filter(alerta => {
    const coincideNIS = alerta.nis.toLowerCase().includes(filtroNIS.toLowerCase());
    const coincideCliente = 
      `${alerta.nombreCliente} ${alerta.apellidoCliente}`.toLowerCase().includes(filtroCliente.toLowerCase());
    const coincideTipoOS = !filtroTipoOS || filtroTipoOS === "todos" || alerta.tipoOS === filtroTipoOS;
    
    // Filtros por mes y año
    const coincideMes = !filtroMes || filtroMes === "todos" || 
      alerta.visitasFallidas.some(visita => {
        const fecha = visita["FECHA RESOLUCION"];
        if (typeof fecha === 'string' && fecha.trim()) {
          const partes = fecha.split(/[/\\-]/);
          if (partes.length >= 2) {
            const mes = partes[1].padStart(2, '0');
            return mes === filtroMes;
          }
        }
        return false;
      });

    const coincideAnio = !filtroAnio || filtroAnio === "todos" ||
      alerta.visitasFallidas.some(visita => {
        const fecha = visita["FECHA RESOLUCION"];
        if (typeof fecha === 'string' && fecha.trim()) {
          const partes = fecha.split(/[/\\-]/);
          if (partes.length >= 3) {
            const anio = partes[2];
            const anioNum = parseInt(anio);
            const anioActual = new Date().getFullYear();
            return anioNum >= 2020 && anioNum <= anioActual + 1 && anio === filtroAnio;
          }
        }
        return false;
      });
    
    return coincideNIS && coincideCliente && coincideTipoOS && coincideMes && coincideAnio;
  });

  // Estadísticas para el dashboard
  const totalAlertas = alertas.length;
  const alertasFiltradasCount = alertasFiltradas.length;
  const promedioVisitasFallidas = totalAlertas > 0 
    ? (alertas.reduce((sum, a) => sum + a.visitasFallidas.length, 0) / totalAlertas).toFixed(1)
    : "0";

  // Agrupar por tipo de O/S
  const porTipoOS = alertas.reduce((acc, alerta) => {
    acc[alerta.tipoOS] = (acc[alerta.tipoOS] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const exportarCSV = () => {
    if (alertasFiltradas.length === 0) return;

    const headers = [
      "NIS",
      "Nro OT/OS",
      "Tipo O/S",
      "Cliente",
      "Dirección",
      "Visitas Fallidas",
      "Tipo O/S Producción"
    ];

    const rows = alertasFiltradas.map(alerta => [
      alerta.nis,
      alerta.nroOT,
      alerta.tipoOS,
      `${alerta.nombreCliente} ${alerta.apellidoCliente}`,
      alerta.direccion,
      alerta.visitasFallidas.length.toString(),
      alerta.tipoOSProduccion
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "alertas_filtradas.csv";
    link.click();
  };

  const formatearFechaExcel = (fecha: any) => {
    if (typeof fecha === 'number' && fecha > 1) {
      const date = new Date(Math.round((fecha - 25569) * 86400 * 1000));
      return date.toLocaleDateString('es-ES', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        timeZone: 'UTC'
      });
    }
    if (typeof fecha === 'string') {
        return fecha;
    }
    if (fecha instanceof Date) {
        return fecha.toLocaleDateString('es-ES');
    }
    return 'N/A';
  };

  const parseDate = (fecha: any): Date | null => {
    if (!fecha) return null;
    if (fecha instanceof Date) return fecha;
    if (typeof fecha === 'number' && fecha > 1) {
      return new Date(Math.round((fecha - 25569) * 86400 * 1000));
    }
    if (typeof fecha === 'string') {
      let date = new Date(fecha);
      if (!isNaN(date.getTime())) {
        return date;
      }
      const parts = fecha.split('/');
      if (parts.length === 3) {
        date = new Date(+parts[2], +parts[1] - 1, +parts[0]);
        if (!isNaN(date.getTime())) {
          return date;
        }
      }
    }
    return null;
  };

  return (
    <div className="space-y-6">
      {/* Tarjetas de resumen */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Alertas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalAlertas}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Alertas Filtradas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{alertasFiltradasCount}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Prom. Visitas Fallidas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{promedioVisitasFallidas}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Tipos de O/S</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{Object.keys(porTipoOS).length}</div>
          </CardContent>
        </Card>
      </div>

      {/* Filtros */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Filter className="mr-2 h-5 w-5" />
            Filtros
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <Label htmlFor="filtroNIS">Filtrar por NIS</Label>
              <Input
                id="filtroNIS"
                placeholder="Ingrese NIS..."
                value={filtroNIS}
                onChange={(e) => setFiltroNIS(e.target.value)}
                className="mt-1"
              />
            </div>
            
            <div>
              <Label htmlFor="filtroCliente">Filtrar por Cliente</Label>
              <Input
                id="filtroCliente"
                placeholder="Ingrese nombre del cliente..."
                value={filtroCliente}
                onChange={(e) => setFiltroCliente(e.target.value)}
                className="mt-1"
              />
            </div>
            
            <div>
              <Label htmlFor="filtroTipoOS">Filtrar por Tipo O/S</Label>
              <Select value={filtroTipoOS} onValueChange={setFiltroTipoOS}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Seleccione tipo O/S" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos los tipos</SelectItem>
                  {tiposOSUnicos.filter(tipo => tipo && tipo.trim() !== "").map(tipo => (
                    <SelectItem key={tipo} value={tipo}>{tipo}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="filtroMes">Filtrar por Mes</Label>
              <Select value={filtroMes} onValueChange={setFiltroMes}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Seleccione mes" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos los meses</SelectItem>
                  {mesesUnicos.filter(mes => mes && mes.trim() !== "").map(mes => (
                    <SelectItem key={mes} value={mes}>
                      {getMonthName(mes).charAt(0).toUpperCase() + getMonthName(mes).slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="filtroAnio">Filtrar por Año</Label>
              <Select value={filtroAnio} onValueChange={setFiltroAnio}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Seleccione año" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos los años</SelectItem>
                  {aniosUnicos.filter(anio => anio && anio.trim() !== "").sort().map(anio => (
                    <SelectItem key={anio} value={anio}>
                      Año {anio}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div className="flex justify-between items-center mt-4">
            <Button 
              variant="outline" 
              onClick={() => {
                setFiltroNIS("");
                setFiltroCliente("");
                setFiltroTipoOS("");
                setFiltroMes("");
                setFiltroAnio("");
              }}
            >
              Limpiar Filtros
            </Button>
            
            <Button onClick={exportarCSV} variant="outline">
              <Download className="mr-2 h-4 w-4" />
              Exportar CSV
            </Button>
          </div>
        </CardContent>
      </Card>

      {/*Tabla de alertas */}
      <Card>
        <CardHeader>
          <CardTitle>Alertas Filtradas</CardTitle>
          <CardDescription>
            Mostrando {alertasFiltradasCount} de {totalAlertas} alertas
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>NIS</TableHead>
                  <TableHead>Nro OT/OS</TableHead>
                  <TableHead>Tipo O/S</TableHead>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Visitas Fallidas</TableHead>
  

                  <TableHead>Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {alertasFiltradas.map((alerta, index) => {
  
                  
                  return (
                    <TableRow key={index}>
                      <TableCell className="font-medium">{alerta.nis}</TableCell>
                      <TableCell>{alerta.nroOT}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{alerta.tipoOS}</Badge>
                      </TableCell>
                      <TableCell>
                        {alerta.nombreCliente} {alerta.apellidoCliente}
                      </TableCell>
                      <TableCell>
                        <Badge variant="destructive">{alerta.visitasFallidas.length}</Badge>
                      </TableCell>

                      <TableCell>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setAlertaSeleccionada(alerta)}
                        >
                          <Eye className="mr-2 h-4 w-4" />
                          Ver Detalle
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Modal de detalle */}
      {alertaSeleccionada && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <Card className="max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle>Detalle de Alerta</CardTitle>
                  <CardDescription>
                    {alertaSeleccionada.nombreCliente} {alertaSeleccionada.apellidoCliente}
                  </CardDescription>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setAlertaSeleccionada(null)}
                >
                  ×
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="font-semibold">NIS</Label>
                  <p>{alertaSeleccionada.nis}</p>
                </div>
                <div>
                  <Label className="font-semibold">Nro OT/OS</Label>
                  <p>{alertaSeleccionada.nroOT}</p>
                </div>
                <div>
                  <Label className="font-semibold">Tipo O/S (Bolsa)</Label>
                  <p>{alertaSeleccionada.tipoOS}</p>
                </div>
                <div>
                  <Label className="font-semibold">Tipo O/S (Producción)</Label>
                  <p>{alertaSeleccionada.tipoOSProduccion}</p>
                </div>
                <div className="col-span-2">
                  <Label className="font-semibold">Dirección</Label>
                  <p>{alertaSeleccionada.direccion}</p>
                </div>
              </div>
              
              <div>
                <Label className="font-semibold text-lg">📅 Visitas Fallidas Anteriores</Label>
                
  
  
                
                <div className="mt-4">
                  <Label className="font-semibold">Detalle Completo</Label>
                  <div className="mt-2">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>RECURSO</TableHead>
                          <TableHead>NRO OT/OS</TableHead>
                          <TableHead>TIPO O/S</TableHead>
                          <TableHead>Estado</TableHead>
                          <TableHead>Fecha Resolución</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {[...alertaSeleccionada.visitasFallidas]
                          .sort((a, b) => {
                            const dateA = parseDate(a["FECHA RESOLUCION"]);
                            const dateB = parseDate(b["FECHA RESOLUCION"]);
                            if (!dateA) return 1;
                            if (!dateB) return -1;
                            return dateB.getTime() - dateA.getTime();
                          })
                          .map((visita, idx) => (
                          <TableRow key={idx}>
                            <TableCell className="font-medium">{visita["RECURSOS"] || "N/A"}</TableCell>
                            <TableCell className="font-medium">{visita["NRO OT/OS"]}</TableCell>
                            <TableCell>{visita["TIPO O/S"]}</TableCell>
                            <TableCell>
                              <Badge variant="destructive">{visita["VISITA FALLIDA"]}</Badge>
                            </TableCell>
                            <TableCell>{formatearFechaExcel(visita["FECHA RESOLUCION"])}</TableCell>
  
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
