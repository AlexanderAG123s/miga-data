// Módulo de Reportes

class ReportesManager {
  constructor() {
    this.fechaInicio = null;
    this.fechaFin = null;
  }

  // Inicializar módulo
  async init() {
    this.setHoy();
  }

  // Establecer fecha de hoy
  setHoy() {
    const hoy = getDateOnly();
    document.getElementById('fechaInicio').value = hoy;
    document.getElementById('fechaFin').value = hoy;
  }

  // Establecer esta semana
  setEstaSemana() {
    const hoy = new Date();
    const primerDia = new Date(hoy.setDate(hoy.getDate() - hoy.getDay()));
    const ultimoDia = new Date(hoy.setDate(hoy.getDate() - hoy.getDay() + 6));
    
    document.getElementById('fechaInicio').value = getDateOnly(primerDia);
    document.getElementById('fechaFin').value = getDateOnly(ultimoDia);
  }

  // Establecer este mes
  setEsteMes() {
    const hoy = new Date();
    const primerDia = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
    const ultimoDia = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0);
    
    document.getElementById('fechaInicio').value = getDateOnly(primerDia);
    document.getElementById('fechaFin').value = getDateOnly(ultimoDia);
  }

  // Generar todos los reportes
  async generarReportes() {
    this.fechaInicio = document.getElementById('fechaInicio').value;
    this.fechaFin = document.getElementById('fechaFin').value;

    if (!this.fechaInicio || !this.fechaFin) {
      showToast('Seleccione el período de análisis', 'warning');
      return;
    }

    showToast('Generando reportes...', 'info', 1000);

    try {
      await this.reporteVentas();
      await this.reporteProduccion();
      await this.reporteMerma();
      await this.reporteUtilidadNeta();
      await this.reporteVentasPorPago();
      await this.reporteTopProductos();
      await this.reporteComparativo();
      await this.reporteCOGS();

      showToast('Reportes generados correctamente', 'success');
    } catch (error) {
      console.error('Error al generar reportes:', error);
      showToast('Error al generar reportes', 'error');
    }
  }

  // Reporte de ventas
  async reporteVentas() {
    const ventas = await db.getAll('ventas');
    const ventasPeriodo = ventas.filter(v => {
      const fecha = getDateOnly(v.fecha);
      return fecha >= this.fechaInicio && fecha <= this.fechaFin;
    });

    const totalVentas = ventasPeriodo.reduce((sum, v) => sum + v.total, 0);
    const numVentas = ventasPeriodo.length;

    document.getElementById('ventasTotales').textContent = formatCurrency(totalVentas);
    document.getElementById('numVentas').textContent = `${numVentas} ventas`;
  }

  // Reporte de producción
  async reporteProduccion() {
    const ordenes = await db.getAll('ordenes_produccion');
    const ordenesPeriodo = ordenes.filter(o => {
      const fecha = getDateOnly(o.fecha);
      return fecha >= this.fechaInicio && fecha <= this.fechaFin;
    });

    const totalProducido = ordenesPeriodo.reduce((sum, o) => sum + o.cantidad_producida, 0);

    document.getElementById('totalProducido').textContent = totalProducido;
  }

  // Reporte de merma
  async reporteMerma() {
    const mermas = await db.getAll('merma');
    const mermasPeriodo = mermas.filter(m => {
      const fecha = getDateOnly(m.fecha);
      return fecha >= this.fechaInicio && fecha <= this.fechaFin;
    });

    const totalMerma = mermasPeriodo.reduce((sum, m) => sum + m.cantidad, 0);
    const costoMerma = mermasPeriodo.reduce((sum, m) => sum + (m.cantidad * m.costo_unitario), 0);

    document.getElementById('totalMerma').textContent = totalMerma;
    document.getElementById('costoMerma').textContent = formatCurrency(costoMerma);
  }

  // Reporte de utilidad neta
  async reporteUtilidadNeta() {
    const ventas = await db.getAll('ventas');
    const ventasDetalle = await db.getAll('ventas_detalle');

    const ventasPeriodo = ventas.filter(v => {
      const fecha = getDateOnly(v.fecha);
      return fecha >= this.fechaInicio && fecha <= this.fechaFin;
    });

    let ingresoTotal = 0;
    let costoTotal = 0;

    for (const venta of ventasPeriodo) {
      ingresoTotal += venta.total;

      const detalles = ventasDetalle.filter(d => d.venta_id === venta.id);
      for (const detalle of detalles) {
        costoTotal += detalle.cantidad * detalle.costo_unitario;
      }
    }

    const utilidadNeta = ingresoTotal - costoTotal;
    const margenUtilidad = ingresoTotal > 0 ? ((utilidadNeta / ingresoTotal) * 100) : 0;

    document.getElementById('utilidadNeta').textContent = formatCurrency(utilidadNeta);
    document.getElementById('margenUtilidad').textContent = `${round2(margenUtilidad)}%`;
  }

  // Reporte de ventas por forma de pago
  async reporteVentasPorPago() {
    const ventas = await db.getAll('ventas');
    const ventasPeriodo = ventas.filter(v => {
      const fecha = getDateOnly(v.fecha);
      return fecha >= this.fechaInicio && fecha <= this.fechaFin;
    });

    const efectivo = ventasPeriodo.filter(v => v.forma_pago === 'efectivo').reduce((sum, v) => sum + v.total, 0);
    const tarjeta = ventasPeriodo.filter(v => v.forma_pago === 'tarjeta').reduce((sum, v) => sum + v.total, 0);
    const transferencia = ventasPeriodo.filter(v => v.forma_pago === 'transferencia').reduce((sum, v) => sum + v.total, 0);

    document.getElementById('ventasEfectivo').textContent = formatCurrency(efectivo);
    document.getElementById('ventasTarjeta').textContent = formatCurrency(tarjeta);
    document.getElementById('ventasTransferencia').textContent = formatCurrency(transferencia);
  }

  // Reporte de top productos
  async reporteTopProductos() {
    const productos = await db.getAll('productos');
    const ventas = await db.getAll('ventas');
    const ventasDetalle = await db.getAll('ventas_detalle');

    const ventasPeriodo = ventas.filter(v => {
      const fecha = getDateOnly(v.fecha);
      return fecha >= this.fechaInicio && fecha <= this.fechaFin;
    });

    const ventasIds = ventasPeriodo.map(v => v.id);
    const detallesPeriodo = ventasDetalle.filter(d => ventasIds.includes(d.venta_id));

    // Agrupar por producto
    const productosStats = {};

    for (const detalle of detallesPeriodo) {
      if (!productosStats[detalle.producto_id]) {
        productosStats[detalle.producto_id] = {
          cantidad: 0,
          ingresos: 0,
          costo: 0
        };
      }

      productosStats[detalle.producto_id].cantidad += detalle.cantidad;
      productosStats[detalle.producto_id].ingresos += detalle.subtotal;
      productosStats[detalle.producto_id].costo += detalle.cantidad * detalle.costo_unitario;
    }

    // Convertir a array y ordenar
    const topProductos = Object.entries(productosStats)
      .map(([productoId, stats]) => {
        const producto = productos.find(p => p.id === parseInt(productoId));
        const utilidad = stats.ingresos - stats.costo;
        const margen = stats.costo > 0 ? ((utilidad / stats.costo) * 100) : 0;

        return {
          producto: producto ? producto.nombre : 'N/A',
          cantidad: stats.cantidad,
          ingresos: stats.ingresos,
          costo: stats.costo,
          utilidad: utilidad,
          margen: margen
        };
      })
      .sort((a, b) => b.cantidad - a.cantidad)
      .slice(0, 10);

    // Renderizar tabla
    const tbody = document.getElementById('topProductosBody');

    if (topProductos.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">No hay datos en este período</td></tr>';
      return;
    }

    tbody.innerHTML = topProductos.map((item, index) => `
      <tr>
        <td><strong>${index + 1}</strong></td>
        <td>${item.producto}</td>
        <td>${item.cantidad}</td>
        <td>${formatCurrency(item.ingresos)}</td>
        <td>${formatCurrency(item.costo)}</td>
        <td style="color: ${item.utilidad >= 0 ? 'var(--success)' : 'var(--error)'};">
          ${formatCurrency(item.utilidad)}
        </td>
        <td>${round2(item.margen)}%</td>
      </tr>
    `).join('');
  }

  // Reporte comparativo producción vs ventas
  async reporteComparativo() {
    const productos = await db.getAll('productos');
    const ordenes = await db.getAll('ordenes_produccion');
    const ventas = await db.getAll('ventas');
    const ventasDetalle = await db.getAll('ventas_detalle');

    const ordenesPeriodo = ordenes.filter(o => {
      const fecha = getDateOnly(o.fecha);
      return fecha >= this.fechaInicio && fecha <= this.fechaFin;
    });

    const ventasPeriodo = ventas.filter(v => {
      const fecha = getDateOnly(v.fecha);
      return fecha >= this.fechaInicio && fecha <= this.fechaFin;
    });

    const ventasIds = ventasPeriodo.map(v => v.id);
    const detallesPeriodo = ventasDetalle.filter(d => ventasIds.includes(d.venta_id));

    // Agrupar producción
    const produccion = {};
    for (const orden of ordenesPeriodo) {
      if (!produccion[orden.producto_id]) {
        produccion[orden.producto_id] = 0;
      }
      produccion[orden.producto_id] += orden.cantidad_producida;
    }

    // Agrupar ventas
    const vendido = {};
    for (const detalle of detallesPeriodo) {
      if (!vendido[detalle.producto_id]) {
        vendido[detalle.producto_id] = 0;
      }
      vendido[detalle.producto_id] += detalle.cantidad;
    }

    // Combinar datos
    const productosIds = new Set([...Object.keys(produccion), ...Object.keys(vendido)]);
    const comparativo = [];

    for (const productoId of productosIds) {
      const producto = productos.find(p => p.id === parseInt(productoId));
      const prod = produccion[productoId] || 0;
      const vend = vendido[productoId] || 0;
      const diferencia = prod - vend;
      const porcentajeVendido = prod > 0 ? ((vend / prod) * 100) : 0;

      comparativo.push({
        producto: producto ? producto.nombre : 'N/A',
        producido: prod,
        vendido: vend,
        diferencia: diferencia,
        porcentaje: porcentajeVendido
      });
    }

    // Renderizar tabla
    const tbody = document.getElementById('comparativoBody');

    if (comparativo.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">No hay datos en este período</td></tr>';
      return;
    }

    tbody.innerHTML = comparativo.map(item => `
      <tr>
        <td>${item.producto}</td>
        <td>${item.producido}</td>
        <td>${item.vendido}</td>
        <td style="color: ${item.diferencia >= 0 ? 'var(--success)' : 'var(--error)'};">
          ${item.diferencia >= 0 ? '+' : ''}${item.diferencia}
        </td>
        <td>${round2(item.porcentaje)}%</td>
      </tr>
    `).join('');
  }

  // Reporte COGS
  async reporteCOGS() {
    const ventas = await db.getAll('ventas');
    const ventasDetalle = await db.getAll('ventas_detalle');
    const mermas = await db.getAll('merma');

    const ventasPeriodo = ventas.filter(v => {
      const fecha = getDateOnly(v.fecha);
      return fecha >= this.fechaInicio && fecha <= this.fechaFin;
    });

    const mermasPeriodo = mermas.filter(m => {
      const fecha = getDateOnly(m.fecha);
      return fecha >= this.fechaInicio && fecha <= this.fechaFin;
    });

    const ventasIds = ventasPeriodo.map(v => v.id);
    const detallesPeriodo = ventasDetalle.filter(d => ventasIds.includes(d.venta_id));

    // Costo de insumos usados (basado en productos vendidos)
    const costoInsumosUsados = detallesPeriodo.reduce((sum, d) => {
      return sum + (d.cantidad * d.costo_unitario);
    }, 0);

    // Costo de merma
    const costoMerma = mermasPeriodo.reduce((sum, m) => {
      return sum + (m.cantidad * m.costo_unitario);
    }, 0);

    // COGS total
    const cogsTotal = costoInsumosUsados + costoMerma;

    document.getElementById('costoInsumosUsados').textContent = formatCurrency(costoInsumosUsados);
    document.getElementById('costoMermaTotal').textContent = formatCurrency(costoMerma);
    document.getElementById('cogsTotal').textContent = formatCurrency(cogsTotal);
  }
}

// Instancia global
const reportes = new ReportesManager();

// Exportar
if (typeof module !== 'undefined' && module.exports) {
  module.exports = reportes;
}
