import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const parseDate = (fecha: any): Date | null => {
  if (!fecha) return null;
  if (fecha instanceof Date) return fecha;

  if (typeof fecha === 'number' && fecha > 1) {
    // It's an Excel date. Treat as UTC and convert to local date components.
    const excelDate = new Date(Math.round((fecha - 25569) * 86400 * 1000));
    return new Date(excelDate.getUTCFullYear(), excelDate.getUTCMonth(), excelDate.getUTCDate());
  }

  if (typeof fecha === 'string') {
    // Try parsing DD/MM/YYYY
    const parts = fecha.split('/');
    if (parts.length === 3) {
      const day = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10);
      const year = parseInt(parts[2], 10);
      if (!isNaN(day) && !isNaN(month) && !isNaN(year) && year > 1000) {
        return new Date(year, month - 1, day);
      }
    }

    // Fallback for ISO strings like YYYY-MM-DD.
    // new Date('YYYY-MM-DD') creates a UTC date. We need to convert it to local.
    const isoDate = new Date(fecha);
    if (!isNaN(isoDate.getTime())) {
      return new Date(isoDate.getUTCFullYear(), isoDate.getUTCMonth(), isoDate.getUTCDate());
    }
  }

  return null;
};

export const formatearFecha = (fecha: any): string => {
  const date = parseDate(fecha);
  return date ? date.toLocaleDateString('es-ES', { year: 'numeric', month: '2-digit', day: '2-digit' }) : 'N/A';
};

export const getDireccion = (dato: any): string => {
  const posiblesColumnas = ["DIRECCION", "DIRECCIÓN"];
  for (const col of posiblesColumnas) {
    if (dato[col] && String(dato[col]).trim()) {
      return String(dato[col]).trim();
    }
  }
  return 'N/A';
};