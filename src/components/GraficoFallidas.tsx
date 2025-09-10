'use client';

import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface Produccion {
  "VISITA FALLIDA": string;
  "TIPO O/S": string;
  "NIS": string;
  "FECHA RESOLUCION": any;
  [key: string]: any;
}

interface GraficoFallidasProps {
  dataActual: [string, Produccion[]][];
  dataAnterior: [string, Produccion[]][];
}

export default function GraficoFallidas({ dataActual, dataAnterior }: GraficoFallidasProps) {
  const allKeys = [...new Set([...dataActual.map(([key]) => key), ...dataAnterior.map(([key]) => key)])];

  const chartData = allKeys.map(key => {
    const actual = dataActual.find(([k]) => k === key);
    const anterior = dataAnterior.find(([k]) => k === key);
    return {
      name: key,
      "Mes Actual": actual ? actual[1].length : 0,
      "Mes Anterior": anterior ? anterior[1].length : 0,
    };
  });

  return (
    <ResponsiveContainer width="100%" height={400}>
      <BarChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="name" />
        <YAxis />
        <Tooltip />
        <Legend />
        <Bar dataKey="Mes Actual" fill="#8884d8" />
        <Bar dataKey="Mes Anterior" fill="#82ca9d" />
      </BarChart>
    </ResponsiveContainer>
  );
}
