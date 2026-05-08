// Módulo de Inventarios

class InventariosManager {
  constructor() {
    this.productos = [];
    this.insumos = [];
    this.inventarioProductos = [];
    this.inventarioInsumos = [];
    this.currentTab = 'productos';
  }

  // Inicializar módulo
  async init() {
    try {
      await this.loadData();
      await this.renderInventarios();
    } catch (error) {
      console.error('Error al inicializar inventarios:', error);
      showToast('Error al cargar inventarios', 'error');
    }
  }

  // Cargar datos
  async loadData() {
    this.productos = await db.getAll('productos');
    this.insumos = await db.getAll('insumos');
    this.inventarioProductos = await db.getAll('inventario_productos');
    this.inventarioInsumos = await db.getAll('inventario_insumos');
  }

  // Cambiar tab
  switchTab(tab) {
    this.currentTab = tab;
    
    // Actualizar botones
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    
    // Actualizar contenido
    document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
    document.getElementById(`tab${tab.charAt(0).toUpperCase() + tab.slice(1)}`).classList.add('active');
  }

  // Renderizar inventarios
  async renderInventarios() {
    await this.renderInventarioProductos();
    await this.renderInventarioInsumos();
  }

  // Renderizar inventario de productos
  async renderInventarioProductos() {
    const tbody = document.getElementById('productosTableBody');
    
    if (this.productos.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">No hay productos registrados</td></tr>';
      return;
    }

    let totalProductos = 0;
    let totalUnidades = 0;
    let valorTotal = 0;

    const rows = [];

    for (const producto of this.productos) {
      const inventario = this.inventarioProductos.find(inv => inv.producto_id === producto.id);
      const stock = inventario ? inventario.cantidad : 0;
      const costo = producto.costo_unitario || 0;
      const valor = stock * costo;

      totalProductos++;
      totalUnidades += stock;
      valorTotal += valor;

      let estadoBadge = '';
      if (stock === 0) {
        estadoBadge = '<span class="badge badge-error">Sin Stock</span>';
      } else if (stock < 10) {
        estadoBadge = '<span class="badge badge-warning">Stock Bajo</span>';
      } else {
        estadoBadge = '<span class="badge badge-success">OK</span>';
      }

      rows.push(`
        <tr>
          <td><strong>${producto.nombre}</strong></td>
          <td><span class="badge badge-info">${producto.categoria}</span></td>
          <td>${stock}</td>
          <td>${formatCurrency(costo)}</td>
          <td>${formatCurrency(valor)}</td>
          <td>${estadoBadge}</td>
        </tr>
      `);
    }

    tbody.innerHTML = rows.join('');

    // Actualizar resumen
    document.getElementById('totalProductos').textContent = totalProductos;
    document.getElementById('totalUnidadesProductos').textContent = totalUnidades;
    document.getElementById('valorTotalProductos').textContent = formatCurrency(valorTotal);
  }

  // Renderizar inventario de insumos
  async renderInventarioInsumos() {
    const tbody = document.getElementById('insumosTableBody');
    
    if (this.insumos.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">No hay insumos registrados</td></tr>';
      return;
    }

    let totalInsumos = 0;
    let alertasStockBajo = 0;
    let valorTotal = 0;

    const rows = [];

    for (const insumo of this.insumos) {
      const inventario = this.inventarioInsumos.find(inv => inv.insumo_id === insumo.id);
      const stock = inventario ? inventario.cantidad : 0;
      const precio = insumo.precio_unitario || 0;
      const valor = stock * precio;

      totalInsumos++;
      valorTotal += valor;

      // Determinar nivel de stock (alertas si es menor a 10 unidades)
      let estadoBadge = '';
      if (stock === 0) {
        estadoBadge = '<span class="badge badge-error">Agotado</span>';
        alertasStockBajo++;
      } else if (stock < 10) {
        estadoBadge = '<span class="badge badge-warning">Stock Bajo</span>';
        alertasStockBajo++;
      } else {
        estadoBadge = '<span class="badge badge-success">OK</span>';
      }

      rows.push(`
        <tr>
          <td><strong>${insumo.nombre}</strong></td>
          <td><span class="badge badge-info">${insumo.categoria}</span></td>
          <td>${round2(stock)}</td>
          <td>${insumo.unidad}</td>
          <td>${formatCurrency(precio)}</td>
          <td>${formatCurrency(valor)}</td>
          <td>${estadoBadge}</td>
        </tr>
      `);
    }

    tbody.innerHTML = rows.join('');

    // Actualizar resumen
    document.getElementById('totalInsumos').textContent = totalInsumos;
    document.getElementById('alertasStockBajo').textContent = alertasStockBajo;
    document.getElementById('valorTotalInsumos').textContent = formatCurrency(valorTotal);
  }

  // Refrescar inventario
  async refreshInventario() {
    showToast('Actualizando inventario...', 'info', 1000);
    await this.loadData();
    await this.renderInventarios();
    showToast('Inventario actualizado', 'success');
  }

  // Obtener productos con stock bajo
  async getProductosStockBajo(limite = 10) {
    const productosConStock = [];

    for (const producto of this.productos) {
      const inventario = this.inventarioProductos.find(inv => inv.producto_id === producto.id);
      const stock = inventario ? inventario.cantidad : 0;

      if (stock < limite) {
        productosConStock.push({
          producto: producto.nombre,
          stock: stock,
          limite: limite
        });
      }
    }

    return productosConStock;
  }

  // Obtener insumos con stock bajo
  async getInsumosStockBajo(limite = 10) {
    const insumosConStock = [];

    for (const insumo of this.insumos) {
      const inventario = this.inventarioInsumos.find(inv => inv.insumo_id === insumo.id);
      const stock = inventario ? inventario.cantidad : 0;

      if (stock < limite) {
        insumosConStock.push({
          insumo: insumo.nombre,
          stock: stock,
          unidad: insumo.unidad,
          limite: limite
        });
      }
    }

    return insumosConStock;
  }
}

// Instancia global
const inventarios = new InventariosManager();

// Exportar
if (typeof module !== 'undefined' && module.exports) {
  module.exports = inventarios;
}
