# 🥖 MigaData - Sistema TPV para Panadería/Tortillería

Sistema completo de Punto de Venta (TPV), Producción, Costeo e Inventarios diseñado específicamente para panaderías y tortillerías. Arquitectura **offline-first** con Progressive Web App (PWA) para funcionamiento sin conexión a internet.

## ✨ Características Principales

### 🎯 Módulos Implementados

1. **TPV / Punto de Venta**
   - Interfaz rápida con botones grandes y visuales
   - Carrito de compra con gestión de cantidades
   - Múltiples formas de pago: Efectivo, Tarjeta, Transferencia
   - Funcionamiento 100% offline con IndexedDB
   - Impresión de tickets de venta
   - Corte de caja por turno con resumen por forma de pago
   - Sincronización automática al recuperar conexión

2. **Costeo Dinámico**
   - Gestión de insumos con precio unitario
   - Sistema de recetas con 3 componentes: Masa, Relleno, Cobertura
   - Cálculo automático de costo unitario por producto
   - Recalculo automático cuando cambia el precio de un insumo
   - Análisis de margen de utilidad por producto

3. **Compras de Insumos**
   - Registro de compras con proveedor y notas
   - Cálculo automático de precio unitario
   - Actualización automática del costo del insumo
   - Impacto inmediato en el costo de productos relacionados
   - Actualización de inventario de insumos
   - Generación de comprobantes imprimibles

4. **Producción** (Optimizado para móvil)
   - Registro de apertura con stock inicial
   - Cantidad producida del día
   - Separación de producto para frío/congelado
   - Registro de productos defectuosos
   - Descuento automático de insumos según receta
   - Actualización de inventario de producto terminado
   - Botones rápidos para cantidades comunes

5. **Merma** (Optimizado para móvil)
   - Registro rápido de productos defectuosos o vencidos
   - Motivos predefinidos: Vencido, Dañado, Quemado, Caído
   - Impacto directo en inventario
   - Cálculo de costo de merma para COGS
   - Historial diario

6. **Inventarios**
   - Control de inventario de productos terminados
   - Control de inventario de insumos
   - Alertas de stock bajo
   - Cálculo de valor total de inventario
   - Vista separada por categorías

7. **Reportes y Análisis**
   - Reporte de ventas totales por período
   - Ventas por forma de pago
   - Top 10 productos más vendidos
   - Utilidad neta y margen de ganancia
   - Comparativo: Producción vs Ventas
   - COGS (Cost of Goods Sold): Costo de insumos + Costo de merma
   - Filtros por fecha: Hoy, Esta Semana, Este Mes, Personalizado

## 🏗️ Arquitectura Técnica

### Tecnologías Utilizadas

- **Frontend**: HTML5, CSS3, JavaScript puro (ES6+)
- **Almacenamiento**: IndexedDB para datos offline
- **PWA**: Service Workers para funcionamiento offline
- **Diseño**: CSS Variables, Flexbox, Grid
- **Tipografía**: Google Fonts (Inter)

### Estructura del Proyecto

```
/MigaData
│
├── index.html              # TPV principal
├── produccion.html         # Módulo de producción (móvil)
├── compras.html            # Módulo de compras
├── merma.html              # Módulo de merma (móvil)
├── inventarios.html        # Módulo de inventarios
├── reportes.html           # Módulo de reportes
│
├── /css
│   └── styles.css          # Sistema de diseño completo
│
├── /js
│   ├── db.js               # Gestor de IndexedDB
│   ├── sync.js             # Sistema de sincronización
│   ├── utils.js            # Utilidades compartidas
│   ├── tpv.js              # Lógica del TPV
│   ├── costeo.js           # Sistema de costeo
│   ├── compras.js          # Lógica de compras
│   ├── produccion.js       # Lógica de producción
│   ├── merma.js            # Lógica de merma
│   ├── inventarios.js      # Lógica de inventarios
│   └── reportes.js         # Generación de reportes
│
├── sw.js                   # Service Worker
├── manifest.json           # Manifiesto PWA
└── README.md               # Este archivo
```

## 💾 Estructura de Base de Datos

### Tablas en IndexedDB

1. **insumos**
   - id, nombre, categoria, unidad, precio_unitario, stock_actual

2. **compras**
   - id, insumo_id, fecha, cantidad, unidad, precio_total, precio_unitario, proveedor, notas, sincronizado

3. **recetas**
   - id, producto_id, insumo_id, tipo_componente (masa/relleno/cobertura), cantidad, unidad

4. **productos**
   - id, nombre, categoria, precio_venta, costo_unitario

5. **ordenes_produccion**
   - id, producto_id, fecha, stock_inicial, cantidad_producida, cantidad_frio, cantidad_defectuosa, stock_final, notas, sincronizado

6. **ventas**
   - id, fecha, subtotal, impuesto, total, forma_pago, sincronizado, fecha_sincronizacion

7. **ventas_detalle**
   - id, venta_id, producto_id, cantidad, precio_unitario, costo_unitario, subtotal

8. **merma**
   - id, producto_id, fecha, cantidad, motivo, notas, costo_unitario

9. **inventario_insumos**
   - id, insumo_id, cantidad, ultima_actualizacion

10. **inventario_productos**
    - id, producto_id, cantidad, ultima_actualizacion

11. **configuracion**
    - clave, valor

## 🚀 Instalación y Uso

### Instalación Local

1. **Clonar o descargar el proyecto**
   ```bash
   cd MigaData
   ```

2. **Servir con un servidor HTTP local**
   
   Opción 1 - Python:
   ```bash
   python -m http.server 8000
   ```
   
   Opción 2 - Node.js (http-server):
   ```bash
   npx http-server -p 8000
   ```
   
   Opción 3 - PHP:
   ```bash
   php -S localhost:8000
   ```

3. **Abrir en el navegador**
   ```
   http://localhost:8000
   ```

4. **Instalar como PWA** (Opcional)
   - En Chrome/Edge: Click en el ícono de instalación en la barra de direcciones
   - La aplicación funcionará como una app nativa

### Primer Uso

1. El sistema creará automáticamente productos e insumos de ejemplo
2. Puede comenzar a registrar ventas inmediatamente
3. Configure sus propios productos e insumos desde el módulo de Compras
4. Defina recetas para cálculo automático de costos

## 📱 Uso en Dispositivos Móviles

### Módulos Optimizados para Móvil

- **Producción**: Interfaz táctil con botones grandes para registro rápido
- **Merma**: Formulario simplificado para registro desde el piso de producción

### Instalación en Móvil

1. Abrir la URL en Chrome (Android) o Safari (iOS)
2. Agregar a pantalla de inicio
3. La app funcionará offline completamente

## 🔄 Sincronización

### Funcionamiento Offline

- Todas las operaciones se guardan localmente en IndexedDB
- El sistema funciona 100% sin conexión a internet
- Indicador visual muestra el estado de conexión

### Sincronización Automática

- Al recuperar conexión, los datos se sincronizan automáticamente
- Background Sync API para sincronización en segundo plano
- Indicador de datos pendientes de sincronización

## 🌐 Migración a Servidor (Futuro)

Para migrar de local a servidor en la nube:

### 1. Backend Requerido

Crear una API REST con:
- Node.js + Express
- Python + Flask/FastAPI
- PHP + Laravel

### 2. Base de Datos

Opciones recomendadas:
- **SQL**: PostgreSQL, MySQL
- **NoSQL**: MongoDB

### 3. Endpoints Necesarios

```
POST   /api/ventas          # Sincronizar ventas
POST   /api/produccion      # Sincronizar producción
POST   /api/compras         # Sincronizar compras
GET    /api/productos       # Obtener productos
GET    /api/insumos         # Obtener insumos
```

### 4. Modificaciones en el Código

Actualizar `js/sync.js`:
```javascript
// Descomentar las llamadas a sendToServer()
// Configurar la URL del servidor
const API_URL = 'https://tu-servidor.com/api';
```

### 5. Autenticación

Implementar sistema de login:
- JWT para autenticación
- Roles: Administrador, Cajero, Producción

### 6. Hosting Recomendado

- **Frontend**: Netlify, Vercel, GitHub Pages
- **Backend**: Heroku, Railway, DigitalOcean
- **Base de Datos**: Supabase, PlanetScale, MongoDB Atlas

## 🎨 Personalización

### Colores del Sistema

Editar en `css/styles.css`:
```css
:root {
  --primary: #6C63FF;      /* Color principal */
  --secondary: #FF6584;    /* Color secundario */
  --accent: #4ECDC4;       /* Color de acento */
  --bg-primary: #0F0F1E;   /* Fondo principal */
}
```

### Agregar Nuevas Categorías

En los archivos correspondientes, agregar opciones en los `<select>`:
- Productos: `index.html`
- Insumos: `compras.html`

## 📊 Reportes Disponibles

1. **Ventas Totales**: Ingresos por período
2. **Ventas por Forma de Pago**: Efectivo, Tarjeta, Transferencia
3. **Top Productos**: Los 10 más vendidos con utilidad
4. **Producción vs Ventas**: Comparativo de eficiencia
5. **COGS**: Costo de bienes vendidos
6. **Utilidad Neta**: Ganancia real por período
7. **Margen de Utilidad**: Porcentaje de ganancia

## 🔒 Seguridad

### Datos Locales

- Los datos se almacenan en IndexedDB del navegador
- No se envían a ningún servidor externo
- Los datos persisten incluso si se cierra el navegador

### Recomendaciones

- Realizar backups periódicos exportando la base de datos
- Usar HTTPS cuando se migre a servidor
- Implementar autenticación para acceso multiusuario

## 🐛 Solución de Problemas

### El Service Worker no se registra

- Asegúrese de servir la aplicación con HTTP/HTTPS (no `file://`)
- Verifique la consola del navegador para errores

### Los datos no persisten

- Verifique que IndexedDB esté habilitado en el navegador
- No use modo incógnito (los datos se borran al cerrar)

### La sincronización no funciona

- Verifique la conexión a internet
- Revise la consola para errores de red
- Asegúrese de que el backend esté configurado (si aplica)

## 📄 Licencia

Este proyecto es de código abierto y está disponible para uso personal y comercial.

## 👨‍💻 Soporte

Para preguntas o soporte:
- Revise la documentación en este README
- Consulte los comentarios en el código fuente
- Verifique la consola del navegador para mensajes de error

## 🎯 Roadmap Futuro

- [ ] Exportación de reportes a PDF
- [ ] Gráficas visuales con Chart.js
- [ ] Sistema de usuarios y permisos
- [ ] Integración con impresoras térmicas
- [ ] App móvil nativa (React Native)
- [ ] Integración con facturación electrónica
- [ ] Dashboard en tiempo real
- [ ] Notificaciones push para alertas de stock

---

**Desarrollado con ❤️ para panaderías y tortillerías**

*Versión 1.0.0 - Enero 2026*
