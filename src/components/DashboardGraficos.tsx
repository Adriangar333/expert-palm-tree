'use client';

import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, ComposedChart, Line } from "recharts";

// --- Interfaces y Constantes ---
interface Produccion {
  "TIPO DE BRIGADA": string;
  "TIPO OPERACION": string;
  "JT": string;
  "VISITA FALLIDA": string;
  "TIPO O/S": string;
  "FECHA RESOLUCION": string;
  "CORREGIMIENTO": string;
  "UC": string;
  "Nro OT/OS": string;
}

interface GraficosDashboardProps {
  produccion: Produccion[];
}

const META_FACTURACION_MES = 80000;
const COLOR_EFECTIVA = "#94C122";
const COLOR_FALLIDA = "#6E6B2E";
const COLOR_FACTURACION = "#94C122"; // Corregido: Usar el verde principal

const parseDate = (fecha: any): Date | null => {
    if (!fecha) return null;
    if (fecha instanceof Date) return fecha;
    if (typeof fecha === 'number' && fecha > 1) {
      return new Date(Math.round((fecha - 25569) * 86400 * 1000));
    }
    if (typeof fecha === 'string') {
        // Intenta normalizar formatos comunes como DD/MM/YYYY a MM/DD/YYYY para el constructor de Date
        const parts = fecha.match(/(\d+)/g);
        if (parts && parts.length === 3) {
            const day = parseInt(parts[0], 10);
            const month = parseInt(parts[1], 10);
            const year = parseInt(parts[2], 10);
            if (day > 0 && month > 0 && year > 1000) {
                 // Asume MM/DD/YYYY si el mes es > 12, si no, asume DD/MM/YYYY
                if (month > 12) return new Date(year, day - 1, month);
                return new Date(year, month - 1, day);
            }
        }
    }
    const date = new Date(fecha);
    return isNaN(date.getTime()) ? null : date;
};

// --- Componente Principal ---
export default function DashboardGraficos({ produccion }: GraficosDashboardProps) {
    const [filtroBrigada, setFiltroBrigada] = useState<string[]>([]);
    const [filtroOperacion, setFiltroOperacion] = useState<string[]>([]);
    const [filtroOperario, setFiltroOperario] = useState("todos");
    const [filtroAnio, setFiltroAnio] = useState("todos");
    const [filtroMes, setFiltroMes] = useState("todos");

    const { opcionesBrigada, opcionesOperacion, opcionesOperario, opcionesAnio, opcionesMes } = useMemo(() => {
        const brigadas = new Set<string>();
        const operaciones = new Set<string>();
        const operarios = new Set<string>();
        const anios = new Set<string>();
        const meses = new Set<string>();
        produccion.forEach(p => {
            if (p["TIPO DE BRIGADA"]) brigadas.add(p["TIPO DE BRIGADA"]);
            if (p["TIPO OPERACION"]) operaciones.add(p["TIPO OPERACION"]);
            if (p["JT"]) operarios.add(p["JT"]);
            const fecha = parseDate(p["FECHA RESOLUCION"]);
            if (fecha) {
                anios.add(fecha.getFullYear().toString());
                meses.add((fecha.getMonth() + 1).toString().padStart(2, '0'));
            }
        });
        return { opcionesBrigada: [...brigadas], opcionesOperacion: [...operaciones], opcionesOperario: ["todos", ...operarios], opcionesAnio: ["todos", ...anios], opcionesMes: ["todos", ...[...meses].sort()] };
    }, [produccion]);

    const datosFiltrados = useMemo(() => {
        return produccion.filter(p => {
            const fecha = p["FECHA RESOLUCION"] ? new Date(p["FECHA RESOLUCION"]) : null;
            const anio = fecha && !isNaN(fecha.getFullYear()) ? fecha.getFullYear().toString() : null;
            const mes = fecha && !isNaN(fecha.getMonth()) ? (fecha.getMonth() + 1).toString().padStart(2, '0') : null;
            const brigadaOk = filtroBrigada.length === 0 || filtroBrigada.includes(p["TIPO DE BRIGADA"]);
            const operacionOk = filtroOperacion.length === 0 || filtroOperacion.includes(p["TIPO OPERACION"]);
            const operarioOk = filtroOperario === "todos" || p["JT"] === filtroOperario;
            const anioOk = filtroAnio === "todos" || anio === filtroAnio;
            const mesOk = filtroMes === "todos" || mes === filtroMes;
            return brigadaOk && operacionOk && operarioOk && anioOk && mesOk;
        });
    }, [produccion, filtroBrigada, filtroOperacion, filtroOperario, filtroAnio, filtroMes]);

    const datosGraficos = useMemo(() => {
        const facturacionActual = datosFiltrados.reduce((acc, p) => acc + (Number(p["UC"]) || 0), 0);
        const porcentajeMeta = META_FACTURACION_MES > 0 ? (facturacionActual / META_FACTURACION_MES) * 100 : 0;
        const datosMeta = [{ name: 'Actual', value: porcentajeMeta, fill: COLOR_EFECTIVA }, { name: 'Restante', value: 100 - porcentajeMeta, fill: '#e5e7eb' }];
        
        const efectivas = datosFiltrados.filter(p => p["VISITA FALLIDA"] === "ORDEN EFECTIVA").length;
        const fallidas = datosFiltrados.filter(p => p["VISITA FALLIDA"] === "VISITA FALLIDA").length;
        const datosEfectividad = [{ name: "ORDEN EFECTIVA", value: efectivas, fill: COLOR_EFECTIVA }, { name: "VISITA FALLIDA", value: fallidas, fill: COLOR_FALLIDA }];

        const fallidasData = datosFiltrados.filter(p => p["VISITA FALLIDA"] === "VISITA FALLIDA");
        const totalFallidas = fallidasData.length;
        const fallidasPorOS = fallidasData.reduce((acc, p) => { const tipoOS = p["TIPO O/S"] || "No especificado"; acc[tipoOS] = (acc[tipoOS] || 0) + 1; return acc; }, {} as Record<string, number>);
        const datosFallidasPorOS = Object.entries(fallidasPorOS).map(([name, value]) => ({ name, value, percentage: totalFallidas > 0 ? (value / totalFallidas) * 100 : 0 })).sort((a, b) => b.value - a.value);

        const porDia = datosFiltrados.reduce((acc, p) => {
            const dia = p["FECHA RESOLUCION"] ? new Date(p["FECHA RESOLUCION"]).toLocaleDateString('es-ES', { day: '2-digit' }) : "Sin Fecha";
            if (!acc[dia]) acc[dia] = { dia, facturacion: 0, total: 0, fallidas: 0, efectivas: 0 };
            acc[dia].facturacion += Number(p["UC"]) || 0;
            acc[dia].total += 1;
            if (p["VISITA FALLIDA"] === "VISITA FALLIDA") acc[dia].fallidas += 1;
            else if (p["VISITA FALLIDA"] === "ORDEN EFECTIVA") acc[dia].efectivas += 1;
            return acc;
        }, {} as Record<string, { dia: string; facturacion: number; total: number; fallidas: number; efectivas: number }>);
        const datosFacturacionDia = Object.values(porDia).map(d => ({ ...d, "% Fallidas": d.total > 0 ? (d.fallidas / d.total) * 100 : 0, })).sort((a, b) => a.dia.localeCompare(b.dia));
        const datosAccionesPorDia = Object.values(porDia).map(d => ({ dia: d.dia, "ORDEN EFECTIVA": d.efectivas, "VISITA FALLIDA": d.fallidas })).sort((a, b) => a.dia.localeCompare(b.dia));

        const porBrigada = datosFiltrados.reduce((acc, p) => { const brigada = p["JT"] || "Sin Operario"; if (!acc[brigada]) acc[brigada] = { brigada, "ORDEN EFECTIVA": 0, "VISITA FALLIDA": 0 }; if (p["VISITA FALLIDA"] === "ORDEN EFECTIVA") acc[brigada]["ORDEN EFECTIVA"] += 1; else if (p["VISITA FALLIDA"] === "VISITA FALLIDA") acc[brigada]["VISITA FALLIDA"] += 1; return acc; }, {} as Record<string, { brigada: string; "ORDEN EFECTIVA": number; "VISITA FALLIDA": number }>);
        const datosAccionesPorBrigada = Object.values(porBrigada);

        const porCorregimiento = datosFiltrados.reduce((acc, p) => { const corregimiento = p["CORREGIMIENTO"] || "No especificado"; if (!acc[corregimiento]) acc[corregimiento] = { corregimiento, "ORDEN EFECTIVA": 0, "VISITA FALLIDA": 0 }; if (p["VISITA FALLIDA"] === "ORDEN EFECTIVA") acc[corregimiento]["ORDEN EFECTIVA"] += 1; else if (p["VISITA FALLIDA"] === "VISITA FALLIDA") acc[corregimiento]["VISITA FALLIDA"] += 1; return acc; }, {} as Record<string, { corregimiento: string; "ORDEN EFECTIVA": number; "VISITA FALLIDA": number }>);
        const datosAccionesPorCorregimiento = Object.values(porCorregimiento);

        return { facturacionActual, porcentajeMeta, datosMeta, datosEfectividad, datosFallidasPorOS, datosFacturacionDia, datosAccionesPorDia, datosAccionesPorBrigada, datosAccionesPorCorregimiento };
    }, [datosFiltrados]);

    const handleCheckboxChange = (setter: React.Dispatch<React.SetStateAction<string[]>>, value: string) => {
        setter(prev => prev.includes(value) ? prev.filter(item => item !== value) : [...prev, value]);
    };

    return (
        <div className="bg-gray-50 p-4 font-sans">
            <div className="grid grid-cols-12 gap-4">
                <div className="col-span-12 lg:col-span-2 bg-white p-2 rounded-lg shadow-sm">
                    <div className="h-full flex flex-col">
                        <div className="flex-shrink-0 flex items-center justify-center py-2"><h2 className="text-base font-bold text-gray-600">FILTROS</h2></div>
                        <div className="flex-grow overflow-y-auto space-y-4 pr-2">
                            <div>
                                <Label className="font-bold text-sm text-gray-700">Tipo de Brigada</Label>
                                <div className="mt-2 space-y-1 text-xs">{opcionesBrigada.map(op => (<div key={op} className="flex items-center space-x-2"><Checkbox id={`brigada-${op}`} checked={filtroBrigada.includes(op)} onCheckedChange={() => handleCheckboxChange(setFiltroBrigada, op)} /><Label htmlFor={`brigada-${op}`} className="font-normal cursor-pointer">{op}</Label></div>))}</div>
                            </div>
                            <div>
                                <Label className="font-bold text-sm text-gray-700">Tipo Operación</Label>
                                <div className="mt-2 space-y-1 text-xs">{opcionesOperacion.map(op => (<div key={op} className="flex items-center space-x-2"><Checkbox id={`operacion-${op}`} checked={filtroOperacion.includes(op)} onCheckedChange={() => handleCheckboxChange(setFiltroOperacion, op)} /><Label htmlFor={`operacion-${op}`} className="font-normal cursor-pointer">{op}</Label></div>))}</div>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="col-span-12 lg:col-span-10 space-y-4">
                    <div className="bg-lime-50 p-2 rounded-lg shadow-sm">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                                <Label className="font-bold text-xs text-gray-600">NOMBRE OPERARIO</Label>
                                <Select value={filtroOperario} onValueChange={setFiltroOperario}><SelectTrigger className="bg-white h-8 text-xs"><SelectValue /></SelectTrigger><SelectContent>{opcionesOperario.map(op => <SelectItem key={op} value={op} className="text-xs">{op === 'todos' ? 'Todos' : op}</SelectItem>)}</SelectContent></Select>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                <div><Label className="font-bold text-xs text-gray-600">AÑO</Label><Select value={filtroAnio} onValueChange={setFiltroAnio}><SelectTrigger className="bg-white h-8 text-xs"><SelectValue /></SelectTrigger><SelectContent>{opcionesAnio.map(op => <SelectItem key={op} value={op} className="text-xs">{op === 'todos' ? 'Todos' : op}</SelectItem>)}</SelectContent></Select></div>
                                <div><Label className="font-bold text-xs text-gray-600">MES</Label><Select value={filtroMes} onValueChange={setFiltroMes}><SelectTrigger className="bg-white h-8 text-xs"><SelectValue /></SelectTrigger><SelectContent>{opcionesMes.map(op => <SelectItem key={op} value={op} className="text-xs">{op === 'todos' ? 'Todos' : op}</SelectItem>)}</SelectContent></Select></div>
                            </div>
                        </div>
                    </div>
                    <div className="grid grid-cols-12 gap-4">
                        <Card className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-3 shadow-sm"><CardHeader className="p-3"><CardTitle className="text-xs font-bold text-gray-600">META FACT MES</CardTitle></CardHeader><CardContent className="relative h-32"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={datosGraficos.datosMeta} cx="50%" cy="50%" startAngle={180} endAngle={0} innerRadius="70%" outerRadius="100%" dataKey="value" stroke="none">{datosGraficos.datosMeta.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.fill} />)}</Pie></PieChart></ResponsiveContainer><div className="absolute inset-0 flex flex-col items-center justify-center"><span className="text-xl font-bold">{datosGraficos.porcentajeMeta.toFixed(2)}%</span><span className="text-xs text-gray-500">B/.{datosGraficos.facturacionActual.toFixed(2)}</span></div></CardContent></Card>
                        <Card className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-5 shadow-sm"><CardHeader className="p-3"><CardTitle className="text-xs font-bold text-gray-600">EFECTIVA VS FALLIDA</CardTitle></CardHeader><CardContent className="h-32"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={datosGraficos.datosEfectividad} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius="60%" outerRadius="80%">{datosGraficos.datosEfectividad.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.fill} />)}</Pie><Tooltip formatter={(value: number) => ["" + value.toLocaleString(), "Total"]} /><Legend iconType="circle" wrapperStyle={{ fontSize: "10px" }} /></PieChart></ResponsiveContainer></CardContent></Card>
                        <Card className="col-span-12 md:col-span-4 lg:col-span-4 shadow-sm"><CardHeader className="p-3"><CardTitle className="text-xs font-bold text-gray-600">FALLIDAS POR TIPO O/S</CardTitle></CardHeader><CardContent className="h-32 overflow-y-auto text-xs pr-2">{datosGraficos.datosFallidasPorOS.map(item => (<div key={item.name} className="flex items-center justify-between mb-1"><span className="truncate flex-1 mr-2">{item.name}</span><div className="flex items-center w-28 flex-shrink-0"><div className="w-full bg-gray-200 rounded-full h-4"><div className="h-4 rounded-full text-white text-center text-[10px] leading-4" style={{ width: `${item.percentage}%`, backgroundColor: COLOR_FALLIDA }}>{`${item.percentage.toFixed(1)}%`}</div></div></div></div>))}</CardContent></Card>
                        <Card className="col-span-12 shadow-sm">
                            <CardHeader className="p-3"><CardTitle className="text-xs font-bold text-gray-600">FACTURACION DIA</CardTitle></CardHeader>
                            <CardContent className="h-48">
                                <ResponsiveContainer width="100%" height="100%">
                                    <ComposedChart data={datosGraficos.datosFacturacionDia} margin={{ top: 15, right: 5, left: -20, bottom: 5 }}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                        <XAxis dataKey="dia" tick={{ fontSize: 10 }} />
                                        <YAxis yAxisId="left" tick={{ fontSize: 10 }} tickFormatter={(value) => `B/.${value / 1000} mil`} />
                                        <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10 }} tickFormatter={(value) => `${value.toFixed(0)}%`} />
                                        <Tooltip 
                                            contentStyle={{ fontSize: "12px" }} 
                                            formatter={(value, name) => {
                                                if (name === '% Fallidas') return [`${Number(value).toFixed(1)}%`, name];
                                                if (name === 'Facturación') return [`B/. ${Number(value).toLocaleString()}`, name];
                                                return [value, name];
                                            }}
                                        />
                                        <Legend wrapperStyle={{ fontSize: "12px" }} />
                                        <Bar yAxisId="left" dataKey="facturacion" fill={COLOR_EFECTIVA} name="Facturacion">
                                            {datosGraficos.datosFacturacionDia.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={COLOR_EFECTIVA}>
                                                    <Label value={`${(entry["% Fallidas"]).toFixed(1)}%`} position="top" style={{ fontSize: 10 }} />
                                                </Cell>
                                            ))}
                                        </Bar>
                                        <Line yAxisId="right" type="monotone" dataKey="% Fallidas" stroke={COLOR_FALLIDA} strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                                    </ComposedChart>
                                </ResponsiveContainer>
                            </CardContent>
                        </Card>
                        <Card className="col-span-12 shadow-sm"><CardHeader className="p-3"><CardTitle className="text-xs font-bold text-gray-600">ACCIONES DIA</CardTitle></CardHeader><CardContent className="h-48"><ResponsiveContainer width="100%" height="100%"><BarChart data={datosGraficos.datosAccionesPorDia} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="dia" tick={{ fontSize: 10 }} /><YAxis tick={{ fontSize: 10 }} /><Tooltip contentStyle={{ fontSize: "12px" }} /><Legend wrapperStyle={{ fontSize: "12px" }} /><Bar dataKey="ORDEN EFECTIVA" stackId="a" fill={COLOR_EFECTIVA} /><Bar dataKey="VISITA FALLIDA" stackId="a" fill={COLOR_FALLIDA} /></BarChart></ResponsiveContainer></CardContent></Card>
                        <Card className="col-span-12 lg:col-span-6 shadow-sm"><CardHeader className="p-3"><CardTitle className="text-xs font-bold text-gray-600">ACCIONES POR BRIGADA</CardTitle></CardHeader><CardContent className="h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={datosGraficos.datosAccionesPorBrigada} layout="vertical" margin={{ top: 5, right: 20, left: 20, bottom: 5 }}><CartesianGrid strokeDasharray="3 3" horizontal={false} /><XAxis type="number" tick={{ fontSize: 10 }} /><YAxis type="category" dataKey="brigada" width={80} tick={{ fontSize: 10 }} /><Tooltip contentStyle={{ fontSize: "12px" }} /><Legend wrapperStyle={{ fontSize: "12px" }} /><Bar dataKey="ORDEN EFECTIVA" stackId="a" fill={COLOR_EFECTIVA} /><Bar dataKey="VISITA FALLIDA" stackId="a" fill={COLOR_FALLIDA} /></BarChart></ResponsiveContainer></CardContent></Card>
                        <Card className="col-span-12 lg:col-span-6 shadow-sm"><CardHeader className="p-3"><CardTitle className="text-xs font-bold text-gray-600">ACCIONES POR CORREGIMIENTO</CardTitle></CardHeader><CardContent className="h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={datosGraficos.datosAccionesPorCorregimiento} layout="vertical" margin={{ top: 5, right: 20, left: 20, bottom: 5 }}><CartesianGrid strokeDasharray="3 3" horizontal={false} /><XAxis type="number" tick={{ fontSize: 10 }} /><YAxis type="category" dataKey="corregimiento" width={80} tick={{ fontSize: 10 }} /><Tooltip contentStyle={{ fontSize: "12px" }} /><Legend wrapperStyle={{ fontSize: "12px" }} /><Bar dataKey="ORDEN EFECTIVA" stackId="a" fill={COLOR_EFECTIVA} /><Bar dataKey="VISITA FALLIDA" stackId="a" fill={COLOR_FALLIDA} /></BarChart></ResponsiveContainer></CardContent></Card>
                    </div>
                </div>
            </div>
        </div>
    );
}