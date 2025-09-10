# Analizador de Actividades y Producción

Aplicación web para analizar archivos de Excel de actividades diarias y producción, detectando clientes con visitas fallidas anteriores y generando alertas.

## Características

### 🎯 Funcionalidades Principales

1. **Carga de Archivos**
   - Carga de archivo de "Bolsa Diaria" (Actividades-ME-ARCE-Op. y Mtto. de la Medida)
   - Carga de archivo de "Producción Consolidado" (ARCHIVO PRODUCCION 2025)

2. **Análisis Inteligente**
   - Comparación automática entre ambos archivos
   - Detección de clientes repetidos por NIS o Nro OT/OS
   - Identificación de visitas fallidas anteriores
   - Generación de alertas automáticas

3. **Dashboard Interactivo**
   - Vista general de alertas generadas
   - Filtros por NIS, cliente y tipo de O/S
   - Tabla detallada con opción de ver detalles
   - Estadísticas en tiempo real

4. **Visualización de Datos**
   - Gráficos de clientes con visitas fallidas
   - Estadísticas generales de producción
   - Análisis por tipo de O/S y corregimiento
   - Distribución de visitas efectivas vs fallidas

5. **Exportación de Reportes**
   - Exportación a Excel (múltiples hojas)
   - Exportación a PDF (reporte profesional)
   - Exportación a CSV (datos planos)
   - Opciones de personalización de reportes

## 🚀 Instalación y Uso

### Requisitos Previos

- Node.js 18+ 
- npm o yarn

### Instalación

1. Clonar el repositorio
```bash
git clone <repositorio>
cd <directorio-del-proyecto>
```

2. Instalar dependencias
```bash
npm install
```

3. Iniciar el servidor de desarrollo
```bash
npm run dev
```

4. Abrir el navegador en `http://localhost:3000`

### Uso de la Aplicación

1. **Cargar Archivos**
   - En la página principal, haz clic en "Seleccionar archivo" para la Bolsa Diaria
   - Selecciona el archivo `Actividades-ME-ARCE-Op. y Mtto. de la Medida_XX_XX_XX.xlsx`
   - Repite el proceso para el archivo de Producción Consolidado
   - Ambos archivos deben estar en formato Excel (.xlsx o .xls)

2. **Generar Alertas**
   - Una vez cargados ambos archivos, haz clic en "Analizar y Generar Alertas"
   - La aplicación procesará los datos y mostrará las alertas encontradas

3. **Explorar Resultados**
   - **Alertas**: Vista detallada de cada cliente con visitas fallidas
   - **Dashboard**: Vista interactiva con filtros y estadísticas
   - **Gráficos**: Visualización gráfica de las alertas
   - **Estadísticas Generales**: Análisis completo del archivo de producción
   - **Exportar**: Generar reportes en diferentes formatos

## 📊 Estructura de Datos

### Columnas Utilizadas para el Análisis

#### Archivo de Actividades (Bolsa Diaria)
- `Tipo O/S` (Columna B)
- `Nro OT/OS` (Columna C) 
- `NIS` (Columna E)

#### Archivo de Producción
- `Tipo O/S` (Columna E)
- `Nro OT/OS` (Columna F)
- `NIS` (Columna G)
- `VISITA FALLIDA` (Columna N1)

### Lógica de Detección

La aplicación identifica alertas cuando:
1. Un cliente en la bolsa diaria tiene coincidencia por NIS o Nro OT/OS en el archivo de producción
2. El cliente correspondiente en producción tiene registros con "VISITA FALLIDA"
3. Se muestra el historial completo de visitas fallidas para ese cliente

## 🛠️ Tecnologías Utilizadas

- **Frontend**: Next.js 15 con TypeScript
- **UI Components**: shadcn/ui con Tailwind CSS
- **Manejo de Excel**: xlsx
- **Generación de PDF**: jsPDF con jspdf-autotable
- **Gráficos**: Chart.js y Recharts
- **Iconos**: Lucide React

## 📁 Estructura del Proyecto

```
src/
├── app/
│   └── page.tsx              # Página principal
├── components/
│   ├── ui/                   # Componentes UI de shadcn
│   ├── Estadisticas.tsx      # Componente de estadísticas
│   ├── Dashboard.tsx         # Dashboard interactivo
│   └── Exportador.tsx        # Componente de exportación
└── hooks/
    └── use-toast.ts          # Hook para notificaciones
```

## 🔧 Configuración

### Variables de Entorno

No se requieren variables de entorno adicionales para esta aplicación.

### Personalización

- **Colores y Tema**: Modificar `tailwind.config.js`
- **Componentes UI**: Personalizar en `src/components/ui/`
- **Lógica de Análisis**: Modificar en `src/app/page.tsx`

## 📈 Métricas y Estadísticas

La aplicación proporciona las siguientes métricas:

### Estadísticas Generales
- Total de registros procesados
- Porcentaje de visitas fallidas vs efectivas
- Distribución por tipo de O/S
- Análisis por corregimiento

### Métricas de Alertas
- Total de alertas generadas
- Promedio de visitas fallidas por alerta
- Distribución por tipo de operación
- Clientes únicos con alertas

## 🤝 Contribución

1. Hacer fork del proyecto
2. Crear una rama (`git checkout -b feature/nueva-caracteristica`)
3. Commit de los cambios (`git commit -m 'Añadir nueva característica'`)
4. Push a la rama (`git push origin feature/nueva-caracteristica`)
5. Abrir un Pull Request

## 📄 Licencia

Este proyecto está bajo la Licencia MIT - ver el archivo [LICENSE](LICENSE) para detalles.

## 🆘 Soporte

Para soporte técnico o preguntas:
- Crear un issue en el repositorio
- Enviar un email al equipo de desarrollo

---

**Desarrollado con ❤️ para el análisis de actividades y producción**