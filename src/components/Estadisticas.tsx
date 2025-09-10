'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from "recharts";

interface Produccion {
  "VISITA FALLIDA": string;
  "TIPO O/S": string;
  "CORREGIMIENTO": string;
  "TIPO REGULACION": string;
  "TIPO OPERACION": string;
}

interface EstadisticasProps {
  produccion: Produccion[];
}

export default function Estadisticas({ produccion }: EstadisticasProps) {
  // Calcular estadísticas
  const totalRegistros = produccion.length;
  const visitasFallidas = produccion.filter(p => p["VISITA FALLIDA"] === "VISITA FALLIDA");
  const ordenesEfectivas = produccion.filter(p => p["VISITA FALLIDA"] === "ORDEN EFECTIVA");
  
  const porcentajeFallidas = totalRegistros > 0 ? ((visitasFallidas.length / totalRegistros) * 100).toFixed(1) : "0";
  
  // Agrupar por Tipo O/S
  const porTipoOS = produccion.reduce((acc, p) => {
    const tipoOS = p["TIPO O/S"]?.trim();
    const tipoOperacion = p["TIPO OPERACION"]?.trim();
    let tipo = "";

    if (tipoOS) {
      tipo = tipoOS;
    } else if (tipoOperacion) {
      tipo = tipoOperacion;
    }

    if (tipo) { // Only include if a valid type is found
      acc[tipo] = (acc[tipo] || 0) + 1;
    }
    return acc;
  }, {} as Record<string, number>);
  
  const datosTipoOSCompleto = Object.entries(porTipoOS)
    .map(([tipo, cantidad]) => ({ tipo, cantidad }))
    .sort((a, b) => b.cantidad - a.cantidad);
  
  // Agrupar por Corregimiento
  const porCorregimiento = produccion.reduce((acc, p) => {
    const corregimiento = p["CORREGIMIENTO"] || "Sin clasificar";
    acc[corregimiento] = (acc[corregimiento] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  const datosCorregimiento = Object.entries(porCorregimiento)
    .map(([corregimiento, cantidad]) => ({ corregimiento, cantidad }))
    .sort((a, b) => b.cantidad - a.cantidad)
    .slice(0, 10); // Top 10

  // Agrupar visitas fallidas por Tipo de Operación
  const fallidasPorTipoOperacion = visitasFallidas.reduce((acc, p) => {
    const tipo = p["TIPO OPERACION"] || "Sin clasificar";
    acc[tipo] = (acc[tipo] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const datosFallidasPorOperacion = Object.entries(fallidasPorTipoOperacion)
    .map(([tipo, cantidad]) => ({ tipo, cantidad }))
    .sort((a, b) => b.cantidad - a.cantidad)
    .slice(0, 10); // Top 10
  
  // Datos para el gráfico de pastel
  const datosPastel = [
    { name: "Visitas Fallidas", value: visitasFallidas.length, color: "#ef4444" },
    { name: "Órdenes Efectivas", value: ordenesEfectivas.length, color: "#22c55e" },
  ];
  
  const COLORS = ["#ef4444", "#22c55e"];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Registros</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalRegistros}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Visitas Fallidas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{visitasFallidas.length}</div>
            <Badge variant="destructive" className="mt-1">
              {porcentajeFallidas}%
            </Badge>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Órdenes Efectivas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{ordenesEfectivas.length}</div>
            <Badge variant="secondary" className="mt-1 bg-green-100 text-green-800">
              {totalRegistros > 0 ? ((ordenesEfectivas.length / totalRegistros) * 100).toFixed(1) : "0"}%
            </Badge>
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
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Distribución de Visitas</CardTitle>
            <CardDescription>Visitas Fallidas vs Órdenes Efectivas</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={datosPastel}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {datosPastel.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Resumen por Tipo de Regulación</CardTitle>
            <CardDescription>Operaciones reguladas vs no reguladas</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {["REGULADA", "NO REGULADA"].map((tipo) => {
                const cantidad = produccion.filter(p => p["TIPO REGULACION"] === tipo).length;
                const porcentaje = totalRegistros > 0 ? ((cantidad / totalRegistros) * 100).toFixed(1) : "0";
                
                return (
                  <div key={tipo} className="flex justify-between items-center">
                    <span className="font-medium">{tipo}</span>
                    <div className="flex items-center space-x-2">
                      <Badge variant={tipo === "REGULADA" ? "default" : "secondary"}>
                        {cantidad}
                      </Badge>
                      <span className="text-sm text-gray-600">({porcentaje}%)</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Distribución Completa por Tipos de O/S</CardTitle>
            <CardDescription>Distribución completa por tipo de operación</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={400}>
              <BarChart data={datosTipoOSCompleto} margin={{ top: 20, right: 30, left: 20, bottom: 150 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="tipo" 
                  angle={-60}
                  textAnchor="end"
                  interval={0}
                  tick={{ fontSize: 10 }}
                />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="cantidad" fill="#16a34a" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Top 10 Corregimientos</CardTitle>
            <CardDescription>Distribución por corregimiento</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={400}> {/* Aumentar altura */}
              <BarChart data={datosCorregimiento} margin={{ top: 20, right: 30, left: 20, bottom: 150 }}> {/* Aumentar margen inferior */}
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="corregimiento" 
                  angle={-60} // Ángulo más pronunciado
                  textAnchor="end"
                  interval={0}
                  tick={{ fontSize: 12 }} // Reducir tamaño de fuente
                />
                <YAxis />
                <Tooltip />
                <Bar dataKey="cantidad" fill="#8b5cf6" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top 10 Visitas Fallidas por Tipo de Operación</CardTitle>
            <CardDescription>Tipos de operación con mayor cantidad de fallos</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={400}> {/* Aumentar altura */}
              <BarChart data={datosFallidasPorOperacion} margin={{ top: 20, right: 30, left: 20, bottom: 150 }}> {/* Aumentar margen inferior */}
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="tipo" 
                  angle={-60} // Ángulo más pronunciado
                  textAnchor="end"
                  interval={0}
                  tick={{ fontSize: 12 }} // Reducir tamaño de fuente
                />
                <YAxis />
                <Tooltip />
                <Bar dataKey="cantidad" fill="#dc2626" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        
      </div>
    </div>
  );
}