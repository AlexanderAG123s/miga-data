// Módulo de Compras

class ComprasManager {
  constructor() {
    this.insumos = [];
    this.compras = [];
    this.stats = {
      comprasMes: 0,
      numComprasMes: 0,
      insumosActivos: 0,
      ultimaCompra: null,
      productosAfectados: 0
    };
  }

  // Inicializar módulo
  async init() {
    try {
      await this.loadInsumos();
      await this.loadCompras();
      await this.loadStats();
      this.setupEventListeners();
      this.renderInsumos();
      this.renderCompras();
      this.renderTopInsumos();
    } catch (error) {
      console.error('Error al inicializar compras:', error);
      showToast('Error al cargar datos', 'error');
    }
  }

  // Cargar estadísticas
  async loadStats() {
    const hoy = new Date();
    const primerDiaMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
    const comprasMes = this.compras.filter(c => new Date(c.fecha) >= primerDiaMes);

    this.stats.comprasMes = comprasMes.reduce((sum, c) => sum + c.precio_total, 0);
    this.stats.numComprasMes = comprasMes.length;
    this.stats.insumosActivos = this.insumos.length;
    
    if (this.compras.length > 0) {
      this.stats.ultimaCompra = this.compras[0];
    }

    this.updateStatsDisplay();
  }

  // Actualizar visualización de estadísticas
  updateStatsDisplay() {
    document.getElementById('comprasMes').textContent = formatCurrency(this.stats.comprasMes);
    document.getElementById('numComprasMes').textContent = `${this.stats.numComprasMes} compras`;
    document.getElementById('insumosActivos').textContent = this.stats.insumosActivos;
    
    if (this.stats.ultimaCompra) {
      const insumo = this.insumos.find(i => i.id === this.stats.ultimaCompra.insumo_id);
      document.getElementById('ultimaCompra').textContent = insumo ? insumo.nombre : '-';
      document.getElementById('ultimaCompra').style.fontSize = '1rem';
    }
  }

  // Configurar event listeners
  setupEventListeners() {
    // Formulario de compra
    document.getElementById('compraForm').addEventListener('submit', (e) => {
      e.preventDefault();
      this.registrarCompra();
    });

    // Formulario de insumo
    document.getElementById('insumoForm').addEventListener('submit', (e) => {
      e.preventDefault();
      this.saveNewInsumo();
    });

    // Calcular precio unitario automáticamente
    document.getElementById('cantidadComprada').addEventListener('input', () => this.calcularPrecioUnitario());
    document.getElementById('precioTotal').addEventListener('input', () => this.calcularPrecioUnitario());

    // Actualizar unidad al seleccionar insumo
    document.getElementById('insumoSelect').addEventListener('change', (e) => {
      const insumoId = parseInt(e.target.value);
      const insumo = this.insumos.find(i => i.id === insumoId);
      if (insumo) {
        document.getElementById('unidadCompra').value = insumo.unidad;
      } else {
        document.getElementById('unidadCompra').value = '';
      }
      this.calcularPrecioUnitario();
    });
  }

  // Cargar insumos
  async loadInsumos() {
    this.insumos = await db.getAll('insumos');
    
    // Poblar select de insumos
    const select = document.getElementById('insumoSelect');
    select.innerHTML = '<option value="">Seleccionar insumo...</option>';
    
    this.insumos.forEach(insumo => {
      const option = document.createElement('option');
      option.value = insumo.id;
      option.textContent = `${insumo.nombre} (${insumo.unidad})`;
      select.appendChild(option);
    });
  }

  // Cargar compras
  async loadCompras() {
    this.compras = await db.getAll('compras');
    // Ordenar por fecha descendente
    this.compras.sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
  }

  // Renderizar tabla de insumos
  renderInsumos() {
    const tbody = document.getElementById('insumosTableBody');
    
    if (this.insumos.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">No hay insumos registrados</td></tr>';
      return;
    }

    tbody.innerHTML = this.insumos.map(insumo => `
      <tr>
        <td>${insumo.nombre}</td>
        <td><span class="badge badge-info">${insumo.categoria}</span></td>
        <td>${formatCurrency(insumo.precio_unitario)}</td>
        <td>${insumo.stock_actual || 0} ${insumo.unidad}</td>
        <td>${insumo.unidad}</td>
        <td>
          <button class="btn btn-outline" style="padding: 4px 12px;" onclick="compras.editInsumo(${insumo.id})">
            ✏️
          </button>
        </td>
      </tr>
    `).join('');
  }

  // Renderizar tabla de compras
  renderCompras(filteredCompras = null) {
    const tbody = document.getElementById('comprasTableBody');
    const comprasToShow = filteredCompras || this.compras;
    
    if (comprasToShow.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">No hay compras registradas</td></tr>';
      return;
    }

    tbody.innerHTML = comprasToShow.map(compra => {
      const insumo = this.insumos.find(i => i.id === compra.insumo_id);
      return `
        <tr>
          <td>${formatDate(compra.fecha)}</td>
          <td>${insumo ? insumo.nombre : 'N/A'}</td>
          <td>${compra.cantidad} ${compra.unidad}</td>
          <td>${formatCurrency(compra.precio_total)}</td>
          <td>
            <button class="btn btn-outline" style="padding: 4px 12px;" onclick="compras.printComprobante(${compra.id})">
              🖨️
            </button>
          </td>
        </tr>
      `;
    }).join('');
  }

  // Calcular precio unitario
  calcularPrecioUnitario() {
    const cantidad = parseFloat(document.getElementById('cantidadComprada').value) || 0;
    const precioTotal = parseFloat(document.getElementById('precioTotal').value) || 0;
    
    if (cantidad > 0 && precioTotal > 0) {
      const precioUnitario = precioTotal / cantidad;
      document.getElementById('precioUnitario').value = formatCurrency(precioUnitario);
    } else {
      document.getElementById('precioUnitario').value = '';
    }
  }

  // Registrar compra
  async registrarCompra() {
    try {
      const insumoId = parseInt(document.getElementById('insumoSelect').value);
      const cantidad = parseFloat(document.getElementById('cantidadComprada').value);
      const precioTotal = parseFloat(document.getElementById('precioTotal').value);
      const proveedor = document.getElementById('proveedor').value;
      const notas = document.getElementById('notas').value;

      if (!insumoId || !cantidad || !precioTotal) {
        showToast('Complete todos los campos requeridos', 'warning');
        return;
      }

      const insumo = this.insumos.find(i => i.id === insumoId);
      if (!insumo) {
        showToast('Insumo no encontrado', 'error');
        return;
      }

      const precioUnitario = precioTotal / cantidad;

      // Registrar compra
      const compra = {
        insumo_id: insumoId,
        fecha: getCurrentDate(),
        cantidad: cantidad,
        unidad: insumo.unidad,
        precio_total: round2(precioTotal),
        precio_unitario: round2(precioUnitario),
        proveedor: proveedor || null,
        notas: notas || null,
        sincronizado: false
      };

      const compraId = await db.add('compras', compra);

      // Actualizar precio del insumo
      insumo.precio_unitario = round2(precioUnitario);
      await db.update('insumos', insumo);

      // Actualizar inventario de insumos
      await db.actualizarInventarioInsumo(insumoId, cantidad, 'sumar');

      // Recalcular costos de productos que usan este insumo
      const productosAfectados = await costeoManager.recalcularProductosPorInsumo(insumoId);

      // Recargar datos
      await this.loadInsumos();
      await this.loadCompras();
      this.renderInsumos();
      this.renderCompras();

      // Limpiar formulario
      document.getElementById('compraForm').reset();
      document.getElementById('unidadCompra').value = '';
      document.getElementById('precioUnitario').value = '';

      showToast(`Compra registrada. ${productosAfectados} productos actualizados`, 'success');

      // Imprimir comprobante
      this.printComprobante(compraId);

      // Sincronizar si hay conexión
      if (isOnline()) {
        syncManager.registerBackgroundSync('sync-compras');
      }

    } catch (error) {
      console.error('Error al registrar compra:', error);
      showToast('Error al registrar compra', 'error');
    }
  }

  // Filtrar compras de hoy
  filterToday() {
    const hoy = getDateOnly();
    const comprasHoy = this.compras.filter(c => getDateOnly(c.fecha) === hoy);
    this.renderCompras(comprasHoy);
  }

  // Mostrar modal de nuevo insumo
  showAddInsumoModal() {
    document.getElementById('addInsumoModal').style.display = 'flex';
  }

  // Cerrar modal de nuevo insumo
  closeAddInsumoModal() {
    document.getElementById('addInsumoModal').style.display = 'none';
    document.getElementById('insumoForm').reset();
  }

  // Guardar nuevo insumo
  async saveNewInsumo() {
    try {
      const nombre = document.getElementById('insumoNombre').value;
      const categoria = document.getElementById('insumoCategoria').value;
      const unidad = document.getElementById('insumoUnidad').value;
      const precio = parseFloat(document.getElementById('insumoPrecio').value);

      if (!nombre || !categoria || !unidad || !precio) {
        showToast('Complete todos los campos', 'warning');
        return;
      }

      const insumo = {
        nombre,
        categoria,
        unidad,
        precio_unitario: round2(precio),
        stock_actual: 0
      };

      await db.add('insumos', insumo);
      await this.loadInsumos();
      this.renderInsumos();
      this.closeAddInsumoModal();
      showToast('Insumo agregado correctamente', 'success');

    } catch (error) {
      console.error('Error al guardar insumo:', error);
      showToast('Error al guardar insumo', 'error');
    }
  }

  // Editar insumo
  async editInsumo(insumoId) {
    const insumo = this.insumos.find(i => i.id === insumoId);
    if (!insumo) return;

    const nuevoPrecio = prompt(`Actualizar precio de ${insumo.nombre}\nPrecio actual: ${formatCurrency(insumo.precio_unitario)}\n\nNuevo precio:`, insumo.precio_unitario);
    
    if (nuevoPrecio === null) return;

    const precio = parseFloat(nuevoPrecio);
    if (isNaN(precio) || precio <= 0) {
      showToast('Precio inválido', 'error');
      return;
    }

    try {
      insumo.precio_unitario = round2(precio);
      await db.update('insumos', insumo);

      // Recalcular productos afectados
      const productosAfectados = await costeoManager.recalcularProductosPorInsumo(insumoId);

      await this.loadInsumos();
      this.renderInsumos();

      showToast(`Precio actualizado. ${productosAfectados} productos recalculados`, 'success');
    } catch (error) {
      console.error('Error al actualizar precio:', error);
      showToast('Error al actualizar precio', 'error');
    }
  }

  // Imprimir comprobante de compra
  async printComprobante(compraId) {
    try {
      const compra = await db.get('compras', compraId);
      if (!compra) return;

      const insumo = this.insumos.find(i => i.id === compra.insumo_id);
      if (!insumo) return;

      const comprobanteWindow = window.open('', '_blank', 'width=300,height=600');
      
      const comprobanteHTML = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Comprobante de Compra #${compraId}</title>
          <style>
            body {
              font-family: 'Courier New', monospace;
              font-size: 12px;
              margin: 20px;
            }
            .center { text-align: center; }
            .bold { font-weight: bold; }
            .line { border-top: 1px dashed #000; margin: 10px 0; }
            table { width: 100%; }
            .right { text-align: right; }
          </style>
        </head>
        <body>
          <div class="center bold">
            <h2>MigaData</h2>
            <p>Comprobante de Compra</p>
          </div>
          <div class="line"></div>
          <p>Compra: #${compraId}</p>
          <p>Fecha: ${formatDateTime(compra.fecha)}</p>
          ${compra.proveedor ? `<p>Proveedor: ${compra.proveedor}</p>` : ''}
          <div class="line"></div>
          <table>
            <tr>
              <td class="bold">Insumo:</td>
              <td>${insumo.nombre}</td>
            </tr>
            <tr>
              <td class="bold">Cantidad:</td>
              <td>${compra.cantidad} ${compra.unidad}</td>
            </tr>
            <tr>
              <td class="bold">Precio Unitario:</td>
              <td>${formatCurrency(compra.precio_unitario)}</td>
            </tr>
          </table>
          <div class="line"></div>
          <table>
            <tr class="bold">
              <td>TOTAL:</td>
              <td class="right">${formatCurrency(compra.precio_total)}</td>
            </tr>
          </table>
          ${compra.notas ? `
            <div class="line"></div>
            <p class="bold">Notas:</p>
            <p>${compra.notas}</p>
          ` : ''}
          <div class="line"></div>
          <p class="center">Documento interno</p>
          <script>
            window.onload = () => {
              window.print();
              setTimeout(() => window.close(), 500);
            };
          </script>
        </body>
        </html>
      `;

      comprobanteWindow.document.write(comprobanteHTML);
      comprobanteWindow.document.close();

    } catch (error) {
      console.error('Error al imprimir comprobante:', error);
      showToast('Error al imprimir comprobante', 'error');
    }
  }
}

// Instancia global
const compras = new ComprasManager();

// Exportar
if (typeof module !== 'undefined' && module.exports) {
  module.exports = compras;
}
