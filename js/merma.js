// Módulo de Merma

class MermaManager {
  constructor() {
    this.productos = [];
    this.mermas = [];
    this.stats = {
      mermaMes: 0,
      costoMermaMes: 0,
      mermaHoy: 0,
      costoMermaHoy: 0,
      porcentajeMerma: 0
    };
  }

  // Inicializar módulo
  async init() {
    try {
      await this.loadProductos();
      await this.loadMermas();
      await this.loadStats();
      this.setupEventListeners();
      this.renderHistorialHoy();
      this.renderTopMerma();
    } catch (error) {
      console.error('Error al inicializar merma:', error);
      showToast('Error al cargar datos', 'error');
    }
  }

  // Cargar estadísticas
  async loadStats() {
    const hoy = new Date();
    const primerDiaMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
    const hoyStr = getDateOnly();
    
    const mermasMes = this.mermas.filter(m => new Date(m.fecha) >= primerDiaMes);
    const mermasHoy = this.mermas.filter(m => getDateOnly(m.fecha) === hoyStr);

    this.stats.mermaMes = mermasMes.reduce((sum, m) => sum + m.cantidad, 0);
    this.stats.costoMermaMes = mermasMes.reduce((sum, m) => sum + (m.cantidad * m.costo_unitario), 0);
    this.stats.mermaHoy = mermasHoy.reduce((sum, m) => sum + m.cantidad, 0);
    this.stats.costoMermaHoy = mermasHoy.reduce((sum, m) => sum + (m.cantidad * m.costo_unitario), 0);

    // Calcular porcentaje vs producción
    const produccion = await db.getAll('ordenes_produccion');
    const produccionMes = produccion.filter(p => new Date(p.fecha) >= primerDiaMes);
    const totalProducido = produccionMes.reduce((sum, p) => sum + p.cantidad_producida, 0);
    
    if (totalProducido > 0) {
      this.stats.porcentajeMerma = ((this.stats.mermaMes / totalProducido) * 100).toFixed(1);
    }

    this.updateStatsDisplay();
  }

  // Actualizar visualización de estadísticas
  updateStatsDisplay() {
    document.getElementById('mermaMes').textContent = this.stats.mermaMes;
    document.getElementById('costoMermaMes').textContent = formatCurrency(this.stats.costoMermaMes);
    document.getElementById('mermaHoy').textContent = this.stats.mermaHoy;
    document.getElementById('costoMermaHoy').textContent = formatCurrency(this.stats.costoMermaHoy);
    document.getElementById('porcentajeMerma').textContent = `${this.stats.porcentajeMerma}%`;
  }

  // Configurar event listeners
  setupEventListeners() {
    document.getElementById('mermaForm').addEventListener('submit', (e) => {
      e.preventDefault();
      this.registrarMerma();
    });

    // Mostrar info del producto
    document.getElementById('productoSelect').addEventListener('change', (e) => {
      this.showProductoInfo(parseInt(e.target.value));
    });

    // Calcular costo estimado
    document.getElementById('cantidad').addEventListener('input', () => this.calculateCostoEstimado());
  }

  // Mostrar información del producto
  async showProductoInfo(productoId) {
    const producto = this.productos.find(p => p.id === productoId);
    const infoDiv = document.getElementById('productoInfo');
    
    if (!producto) {
      infoDiv.style.display = 'none';
      document.getElementById('costoEstimado').style.display = 'none';
      return;
    }

    infoDiv.style.display = 'block';
    document.getElementById('infoCostoUnitario').textContent = formatCurrency(producto.costo_unitario || 0);
    document.getElementById('infoPrecioVenta').textContent = formatCurrency(producto.precio_venta || 0);

    // Obtener stock
    const inv = await db.getInventarioProducto(productoId);
    document.getElementById('infoStockProducto').textContent = inv ? inv.cantidad : 0;

    this.calculateCostoEstimado();
  }

  // Calcular costo estimado de merma
  calculateCostoEstimado() {
    const productoId = parseInt(document.getElementById('productoSelect').value);
    const cantidad = parseInt(document.getElementById('cantidad').value) || 0;
    
    if (productoId && cantidad > 0) {
      const producto = this.productos.find(p => p.id === productoId);
      if (producto) {
        const costo = cantidad * (producto.costo_unitario || 0);
        document.getElementById('costoEstimado').style.display = 'block';
        document.getElementById('costoMermaEstimado').textContent = formatCurrency(costo);
      }
    } else {
      document.getElementById('costoEstimado').style.display = 'none';
    }
  }

  // Establecer cantidad rápida
  setQuantity(qty) {
    document.getElementById('cantidad').value = qty;
    this.calculateCostoEstimado();
  }

  // Renderizar top productos con más merma
  renderTopMerma() {
    const container = document.getElementById('topMerma');
    
    // Agrupar por producto
    const productosCount = {};
    const hoy = new Date();
    const primerDiaMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
    const mermasMes = this.mermas.filter(m => new Date(m.fecha) >= primerDiaMes);
    
    mermasMes.forEach(merma => {
      if (!productosCount[merma.producto_id]) {
        productosCount[merma.producto_id] = {
          cantidad: 0,
          costo: 0
        };
      }
      productosCount[merma.producto_id].cantidad += merma.cantidad;
      productosCount[merma.producto_id].costo += merma.cantidad * merma.costo_unitario;
    });

    // Convertir a array y ordenar
    const topProductos = Object.entries(productosCount)
      .map(([id, data]) => {
        const producto = this.productos.find(p => p.id === parseInt(id));
        return {
          producto: producto ? producto.nombre : 'N/A',
          cantidad: data.cantidad,
          costo: data.costo
        };
      })
      .sort((a, b) => b.cantidad - a.cantidad)
      .slice(0, 5);

    if (topProductos.length === 0) {
      container.innerHTML = '<p class="text-muted text-center" style="padding: var(--spacing-md);">No hay datos suficientes</p>';
      return;
    }

    container.innerHTML = topProductos.map((item, index) => `
      <div style="display: flex; justify-content: space-between; align-items: center; padding: var(--spacing-sm) 0; border-bottom: 1px solid var(--border-light);">
        <div style="display: flex; align-items: center; gap: var(--spacing-sm);">
          <span style="font-weight: 700; color: var(--text-muted); min-width: 20px;">${index + 1}</span>
          <span style="font-weight: 500;">${item.producto}</span>
        </div>
        <div style="text-align: right;">
          <div style="font-weight: 600; color: var(--error);">${item.cantidad} unidades</div>
          <div style="font-size: 0.75rem; color: var(--text-secondary);">${formatCurrency(item.costo)}</div>
        </div>
      </div>
    `).join('');
  }

  // Cargar productos
  async loadProductos() {
    this.productos = await db.getAll('productos');
    
    const select = document.getElementById('productoSelect');
    select.innerHTML = '<option value="">Seleccionar producto...</option>';
    
    this.productos.forEach(producto => {
      const option = document.createElement('option');
      option.value = producto.id;
      option.textContent = producto.nombre;
      select.appendChild(option);
    });
  }

  // Cargar mermas
  async loadMermas() {
    this.mermas = await db.getAll('merma');
    this.mermas.sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
  }

  // Configurar event listeners
  setupEventListeners() {
    document.getElementById('mermaForm').addEventListener('submit', (e) => {
      e.preventDefault();
      this.registrarMerma();
    });
  }

  // Registrar merma
  async registrarMerma() {
    try {
      const productoId = parseInt(document.getElementById('productoSelect').value);
      const cantidad = parseInt(document.getElementById('cantidad').value);
      const motivo = document.getElementById('motivo').value;
      const notas = document.getElementById('notas').value;

      if (!productoId || !cantidad || !motivo) {
        showToast('Complete todos los campos requeridos', 'warning');
        return;
      }

      const producto = this.productos.find(p => p.id === productoId);
      if (!producto) {
        showToast('Producto no encontrado', 'error');
        return;
      }

      // Registrar merma
      const mermaData = {
        producto_id: productoId,
        fecha: getCurrentDate(),
        cantidad: cantidad,
        motivo: motivo,
        notas: notas || null,
        costo_unitario: producto.costo_unitario || 0
      };

      await db.add('merma', mermaData);

      // Actualizar inventario (restar)
      await db.actualizarInventarioProducto(productoId, cantidad, 'restar');

      // Recargar datos
      await this.loadMermas();
      await this.loadStats();
      this.renderHistorialHoy();
      this.renderTopMerma();

      // Limpiar formulario
      document.getElementById('mermaForm').reset();
      document.getElementById('productoInfo').style.display = 'none';
      document.getElementById('costoEstimado').style.display = 'none';

      showToast('Merma registrada correctamente', 'success');

    } catch (error) {
      console.error('Error al registrar merma:', error);
      showToast('Error al registrar merma', 'error');
    }
  }

  // Renderizar historial de hoy
  renderHistorialHoy() {
    const container = document.getElementById('historialMerma');
    const hoy = getDateOnly();
    const mermasHoy = this.mermas.filter(m => getDateOnly(m.fecha) === hoy);

    if (mermasHoy.length === 0) {
      container.innerHTML = '<p class="text-muted text-center">No hay registros de hoy</p>';
      return;
    }

    container.innerHTML = mermasHoy.map(mermaItem => {
      const producto = this.productos.find(p => p.id === mermaItem.producto_id);
      const costoTotal = mermaItem.cantidad * mermaItem.costo_unitario;

      return `
        <div class="card mb-2" style="padding: var(--spacing-md); border-left: 4px solid var(--error);">
          <div class="flex-between">
            <strong>${producto ? producto.nombre : 'N/A'}</strong>
            <span class="badge badge-error">${mermaItem.cantidad} unidades</span>
          </div>
          <div class="text-muted" style="font-size: 0.875rem; margin-top: 4px;">
            ${mermaItem.motivo} • ${new Date(mermaItem.fecha).toLocaleTimeString('es-MX')}
          </div>
          <div style="font-size: 0.875rem; margin-top: 4px; color: var(--error);">
            Costo: ${formatCurrency(costoTotal)}
          </div>
          ${mermaItem.notas ? `<div class="text-muted" style="font-size: 0.75rem; margin-top: 4px;">${mermaItem.notas}</div>` : ''}
        </div>
      `;
    }).join('');
  }

  // Obtener costo total de merma por período
  async getCostoMermaPeriodo(fechaInicio, fechaFin) {
    const mermasPeriodo = this.mermas.filter(m => {
      const fecha = getDateOnly(m.fecha);
      return fecha >= fechaInicio && fecha <= fechaFin;
    });

    return mermasPeriodo.reduce((total, m) => {
      return total + (m.cantidad * m.costo_unitario);
    }, 0);
  }
}

// Instancia global
const merma = new MermaManager();

// Exportar
if (typeof module !== 'undefined' && module.exports) {
  module.exports = merma;
}
