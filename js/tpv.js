// Módulo TPV (Punto de Venta)

class TPV {
  constructor() {
    this.cart = [];
    this.products = [];
    this.selectedPaymentMethod = null;
    this.currentSaleId = null;
    this.activeTurn = null; // Turno activo
    this.stats = {
      ventasHoy: 0,
      productosVendidos: 0,
      ticketPromedio: 0,
      numVentas: 0
    };
  }

  // Inicializar TPV
  async init() {
    try {
      await this.loadProducts();
      await this.checkActiveTurn(); // Verificar turno
      this.renderProducts();
      this.updateCartDisplay();
      await this.loadStatsHoy();
      this.setupStaticModals(); // Setup click-outside for static modals
      console.log('TPV inicializado correctamente');
    } catch (error) {
      console.error('Error al inicializar TPV:', error);
      showToast('Error al cargar productos', 'error');
    }
  }

  // Verificar turno activo
  async checkActiveTurn() {
    try {
      this.activeTurn = await db.getTurnoActivo();
      this.updateTurnStatusUI();
      
      if (!this.activeTurn) {
        showToast('⚠ No hay turno activo. Se recomienda iniciar turno.', 'warning', 5000);
      }
    } catch (error) {
      console.error('Error al verificar turno:', error);
    }
  }

  // Iniciar nuevo turno
  async startTurn() {
    if (this.activeTurn) {
      showToast('Ya hay un turno activo', 'warning');
      return;
    }

    try {
      const nuevoTurno = {
        fecha_inicio: getCurrentDate(),
        estado: 'abierto',
        usuario: 'Cajero' // Hardcoded por ahora, futuro: sistema de usuarios
      };
      
      const turnoId = await db.add('turnos', nuevoTurno);
      this.activeTurn = await db.get('turnos', turnoId);
      
      this.updateTurnStatusUI();
      showToast('Turno iniciado correctamente', 'success');
    } catch (error) {
      console.error('Error al iniciar turno:', error);
      showToast('Error al iniciar turno', 'error');
    }
  }

  // Configurar comportamiento de modales estáticos
  setupStaticModals() {
      document.querySelectorAll('.modal').forEach(modal => {
          modal.addEventListener('click', (e) => {
              if (e.target === modal) {
                  modal.style.display = 'none';
                  // Si es el de producto, resetear form
                  if (modal.id === 'addProductModal') {
                      document.getElementById('productForm').reset();
                  }
              }
          });
      });
  }

  // Actualizar UI del estado del turno
  updateTurnStatusUI() {
    const statusEl = document.getElementById('turnStatus');
    const btnTurno = document.getElementById('btnTurnoCaja');
    
    if (statusEl) {
       if (this.activeTurn) {
         statusEl.innerHTML = `<span class="badge badge-success">Turno Abierto (#${this.activeTurn.id})</span>`;
         if(btnTurno) btnTurno.innerHTML = '<i class="fa-solid fa-file-invoice-dollar"></i> Cerrar Caja';
         if(btnTurno) btnTurno.onclick = () => tpv.showCorteCajaConfirm();
       } else {
         statusEl.innerHTML = `<span class="badge badge-warning">Turno Cerrado</span>`;
         if(btnTurno) btnTurno.innerHTML = '<i class="fa-solid fa-play"></i> Iniciar Turno';
         if(btnTurno) btnTurno.onclick = () => tpv.startTurn();
       }
    }
  }

  // Cargar estadísticas de hoy
  async loadStatsHoy() {
    const ventas = await db.getAll('ventas');
    const hoy = getDateOnly();
    const ventasHoy = ventas.filter(v => getDateOnly(v.fecha) === hoy);

    this.stats.ventasHoy = ventasHoy.reduce((sum, v) => sum + v.total, 0);
    this.stats.numVentas = ventasHoy.length;
    this.stats.ticketPromedio = this.stats.numVentas > 0 ? this.stats.ventasHoy / this.stats.numVentas : 0;

    // Contar productos vendidos
    const ventasIds = ventasHoy.map(v => v.id);
    const detalles = await db.getAll('ventas_detalle');
    const detallesHoy = detalles.filter(d => ventasIds.includes(d.venta_id));
    this.stats.productosVendidos = detallesHoy.reduce((sum, d) => sum + d.cantidad, 0);

    this.updateStatsDisplay();
  }

  // Actualizar visualización de estadísticas
  updateStatsDisplay() {
    document.getElementById('ventasHoy').textContent = formatCurrency(this.stats.ventasHoy);
    document.getElementById('ventasHoyChange').textContent = `${this.stats.numVentas} ventas`;
    document.getElementById('productosVendidos').textContent = this.stats.productosVendidos;
    document.getElementById('ticketPromedio').textContent = formatCurrency(this.stats.ticketPromedio);
  }

  // Cargar productos desde la base de datos
  async loadProducts() {
    this.products = await db.getAll('productos');
    const inventarios = await db.getAll('inventario_productos');
    
    // Mapear stock a productos y auto-inicializar si falta
    const productsWithStock = [];
    let madeUpdates = false;

    for (const p of this.products) {
        const inv = inventarios.find(i => i.producto_id === p.id);
        if (inv) {
            productsWithStock.push({ ...p, stock: inv.cantidad });
        } else {
            // Producto existe pero no tiene registro de inventario (Migración)
            // Inicializar con stock base para no bloquear operación
            console.log(`Inicializando inventario para ${p.nombre}...`);
            await db.actualizarInventarioProducto(p.id, 50, 'sumar', 'ajuste', 'inicialización_migracion');
            productsWithStock.push({ ...p, stock: 50 });
            madeUpdates = true;
        }
    }
    
    this.products = productsWithStock;

    // Si hubo actualizaciones (migración), recargar inventarios para asegurar consistencia
    if (madeUpdates) {
        // Opcional, ya tenemos el dato en memoria pero por pureza:
        // const newInventarios = await db.getAll('inventario_productos');
        // ...
    }
    
    // Si no hay productos en absoluto, crear ejemplos
    if (this.products.length === 0) {
      await this.createSampleProducts();
      await this.loadProducts();
    }
  }

  // Crear productos de ejemplo
  async createSampleProducts() {
    const sampleProducts = [
      { nombre: 'Bolillo', categoria: 'pan', precio_venta: 2.50, costo_unitario: 1.20 },
      { nombre: 'Telera', categoria: 'pan', precio_venta: 3.00, costo_unitario: 1.50 },
      { nombre: 'Concha Chocolate', categoria: 'pan', precio_venta: 8.00, costo_unitario: 4.00 },
      { nombre: 'Concha Vainilla', categoria: 'pan', precio_venta: 8.00, costo_unitario: 4.00 },
      { nombre: 'Dona Glaseada', categoria: 'reposteria', precio_venta: 12.00, costo_unitario: 6.00 },
      { nombre: 'Pay de Queso', categoria: 'reposteria', precio_venta: 35.00, costo_unitario: 18.00 },
      { nombre: 'Café Americano', categoria: 'bebidas', precio_venta: 15.00, costo_unitario: 5.00 },
      { nombre: 'Chocolate Caliente', categoria: 'bebidas', precio_venta: 20.00, costo_unitario: 8.00 }
    ];

    for (const product of sampleProducts) {
      const prodId = await db.add('productos', product);
      // Inicializar stock en 0 (Opcional: poner stock inicial alto para pruebas)
      // Pongamos 50 para probar
      await db.actualizarInventarioProducto(prodId, 50, 'sumar', 'ajuste', 'inicial'); 
    }
    
    console.log('Productos de ejemplo creados con stock inicial');
  }

  // Renderizar productos en el grid
  renderProducts(filter = '') {
    const productGrid = document.getElementById('productGrid');
    let productsToShow = this.products;

    if (filter) {
      productsToShow = this.products.filter(p => p.categoria === filter);
    }

    if (productsToShow.length === 0) {
      productGrid.innerHTML = '<p class="text-muted text-center">No hay productos disponibles</p>';
      return;
    }

    productGrid.innerHTML = productsToShow.map(product => {
        let stockClass = '';
        let stockLabel = '';

        // Solo mostrar badge si es crítico o bajo, para no ensuciar la UI
        if (product.stock <= 0) {
            stockClass = 'badge-error';
            stockLabel = 'Sin Stock';
        } else if (product.stock < 10) {
            stockClass = 'badge-warning';
            stockLabel = `${product.stock} disp.`;
        } else {
             // Opcional: No mostrar nada si hay suficiente stock
             stockClass = 'badge-success';
             stockLabel = `${product.stock}`;
        }

        return `
          <div class="product-card" onclick="tpv.addToCart(${product.id})">
            ${stockLabel ? `
            <div style="position:absolute; top:8px; right:8px; z-index:2;">
                <span class="badge ${stockClass}" style="font-size:0.7em; padding:2px 6px;">${stockLabel}</span>
            </div>` : ''}
            <div class="product-icon">${this.getProductIcon(product.categoria)}</div>
            <h4>${product.nombre}</h4>
            <p class="product-price">${formatCurrency(product.precio_venta)}</p>
          </div>
        `;
    }).join('');
  }

  // Obtener icono según categoría
  getProductIcon(categoria) {
    const icons = {
      'pan': '🥖',
      'reposteria': '🍰',
      'bebidas': '☕',
      'otros': '📦'
    };
    return icons[categoria] || '📦';
  }

  // Filtrar por categoría
  filterByCategory() {
    const filter = document.getElementById('categoryFilter').value;
    this.renderProducts(filter);
  }

  // Actualizar previo del icono en modal
  updateProductIconPreview() {
      const category = document.getElementById('productCategory').value;
      const icon = this.getProductIcon(category);
      const preview = document.getElementById('productIconPreview');
      if (preview) {
          preview.textContent = icon;
          // Opcional: animar cambio
          preview.style.animation = 'none';
          preview.offsetHeight; /* trigger reflow */
          preview.style.animation = 'fadeIn 0.3s';
      }
  }

  // Agregar producto al carrito
  async addToCart(productId) {
    const product = this.products.find(p => p.id === productId);
    if (!product) return;

    const existingItem = this.cart.find(item => item.id === productId);

    if (existingItem) {
      existingItem.cantidad++;
    } else {
      this.cart.push({
        id: product.id,
        nombre: product.nombre,
        precio: product.precio_venta,
        costo: product.costo_unitario || 0,
        cantidad: 1
      });
    }

    this.updateCartDisplay();
    showToast(`${product.nombre} agregado al carrito`, 'success', 1500);
  }

  // Actualizar visualización del carrito
  updateCartDisplay() {
    const cartItems = document.getElementById('cartItems');
    const btnCobrar = document.getElementById('btnCobrar');

    if (this.cart.length === 0) {
      cartItems.innerHTML = '<p class="text-muted text-center" style="padding: var(--spacing-xl);">No hay productos en el carrito</p>';
      btnCobrar.disabled = true;
      this.updateTotals(0, 0, 0);
      return;
    }

    btnCobrar.disabled = false;

    cartItems.innerHTML = this.cart.map((item, index) => `
      <div class="cart-item">
        <div class="cart-item-info">
          <strong>${item.nombre}</strong>
          <span class="text-secondary" style="font-size: 0.875rem;">${formatCurrency(item.precio)}</span>
        </div>
        <div class="cart-item-controls">
          <button class="btn-qty" onclick="tpv.decreaseQuantity(${index})"><i class="fa-solid fa-minus"></i></button>
          <span class="cart-item-qty">${item.cantidad}</span>
          <button class="btn-qty" onclick="tpv.increaseQuantity(${index})"><i class="fa-solid fa-plus"></i></button>
        </div>
        <div class="cart-item-total">${formatCurrency(item.precio * item.cantidad)}</div>
        <button class="btn-remove" onclick="tpv.removeFromCart(${index})"><i class="fa-solid fa-xmark"></i></button>
      </div>
    `).join('');

    this.calculateTotals();
  }

  // Calcular totales
  calculateTotals() {
    const subtotal = this.cart.reduce((sum, item) => sum + (item.precio * item.cantidad), 0);
    const tax = subtotal * 0.16;
    const total = subtotal + tax;

    this.updateTotals(subtotal, tax, total);
    
    // Actualizar venta actual en stats
    document.getElementById('ventaActual').textContent = formatCurrency(total);
  }

  // Actualizar totales en la UI
  updateTotals(subtotal, tax, total) {
    document.getElementById('subtotal').textContent = formatCurrency(subtotal);
    document.getElementById('tax').textContent = formatCurrency(tax);
    document.getElementById('total').textContent = formatCurrency(total);
  }

  // Aumentar cantidad
  increaseQuantity(index) {
    this.cart[index].cantidad++;
    this.updateCartDisplay();
  }

  // Disminuir cantidad
  decreaseQuantity(index) {
    if (this.cart[index].cantidad > 1) {
      this.cart[index].cantidad--;
      this.updateCartDisplay();
    }
  }

  // Remover del carrito
  removeFromCart(index) {
    this.cart.splice(index, 1);
    this.updateCartDisplay();
  }

  // Limpiar carrito
  clearCart() {
    if (this.cart.length === 0) return;

    showConfirm('¿Desea limpiar el carrito?', () => {
      this.cart = [];
      this.selectedPaymentMethod = null;
      this.updateCartDisplay();
      this.resetPaymentButtons();
      showToast('Carrito limpiado', 'info');
    });
  }

  // Seleccionar método de pago
  selectPaymentMethod(method) {
    this.selectedPaymentMethod = method;
    
    // UI Buttons
    document.querySelectorAll('.payment-methods button').forEach(btn => {
        btn.classList.remove('btn-primary');
        btn.classList.add('btn-outline');
    });
    document.getElementById(`pay${method.charAt(0).toUpperCase() + method.slice(1)}`).classList.remove('btn-outline');
    document.getElementById(`pay${method.charAt(0).toUpperCase() + method.slice(1)}`).classList.add('btn-primary');

    // Inline Cash Section Logic
    const cashSection = document.getElementById('cashInputSection');
    const btnCobrar = document.getElementById('btnCobrar');

    if (method === 'efectivo') {
        cashSection.style.display = 'block';
        document.getElementById('inlineCashReceived').value = '';
        document.getElementById('inlineCashChange').textContent = formatCurrency(0);
        document.getElementById('inlineCashReceived').focus();
        // Disable cobro strictly only if we want to enforce full payment? 
        // User said "don't block". But for cash logic, enabled looks better.
        // Let's keep it enabled but validate on click.
    } else {
        cashSection.style.display = 'none';
    }
  }

  // Calcular cambio inline
  calculateInlineChange() {
      const received = parseFloat(document.getElementById('inlineCashReceived').value) || 0;
      const total = this.cart.reduce((sum, item) => sum + (item.precio * item.cantidad), 0) * 1.16;
      const change = received - total;
      
      document.getElementById('inlineCashChange').textContent = formatCurrency(change > 0 ? change : 0);
      
      // Visual feedback on input border?
      const input = document.getElementById('inlineCashReceived');
      if (received < total && received > 0) {
          input.style.borderColor = 'var(--error)';
      } else {
          input.style.borderColor = '';
      }
  }

  // Resetear botones de pago
  resetPaymentButtons() {
    document.querySelectorAll('.payment-methods button').forEach(btn => {
        btn.classList.remove('btn-primary');
        btn.classList.add('btn-outline');
    });
    document.getElementById('cashInputSection').style.display = 'none';
  }

  // Procesar venta
  async processSale() {
    if (this.cart.length === 0) {
      showToast('El carrito está vacío', 'warning');
      return;
    }

    if (!this.selectedPaymentMethod) {
      showToast('Seleccione una forma de pago', 'warning');
      return;
    }

    // Lógica Específica Efectivo Inline
    if (this.selectedPaymentMethod === 'efectivo') {
        const total = this.cart.reduce((sum, item) => sum + (item.precio * item.cantidad), 0) * 1.16;
        const received = parseFloat(document.getElementById('inlineCashReceived').value) || 0;
        
        // Validación suave: Si no puso nada, asumimos 'pago exacto' para no bloquear?
        // O exigimos? El usuario quiere "input para que ponga con cuanto se pago".
        // Si está vacío, asumimos cambio 0.
        
        // Pero si pone MENOS del total, error.
        if (received > 0 && received < total - 0.5) { // Tolerancia pequeña
            showToast('Monto recibido insuficiente', 'error');
            document.getElementById('inlineCashReceived').focus();
            return;
        }

        const change = received - total;
        
        await this.completeSale({
            monto_recibido: received > 0 ? received : total, // Si es 0, asumimos exacto
            cambio: change > 0 ? change : 0
        });
        return;
    }

    // Para tarjeta y transferencia
    await this.completeSale();
  }

  // Completar venta
  // extraData: { monto_recibido, cambio } u otros
  async completeSale(extraData = {}) {
    try {
      const subtotal = this.cart.reduce((sum, item) => sum + (item.precio * item.cantidad), 0);
      const tax = subtotal * 0.16;
      const total = subtotal + tax;

      // Determinar estatus inicial
      // Transferencia = 'pendiente' (requiere validación)
      // Otros = 'completado'
      const estatusInicial = this.selectedPaymentMethod === 'transferencia' ? 'pendiente' : 'completado';

      // 1. Crear Objeto Venta (Offline First)
      const venta = {
        fecha: getCurrentDate(),
        turno_id: this.activeTurn ? this.activeTurn.id : null, 
        subtotal: round2(subtotal),
        impuesto: round2(tax),
        total: round2(total),
        forma_pago: this.selectedPaymentMethod,
        sincronizado: false,
        estatus: estatusInicial,
        ...extraData // Insertar monto_recibido y cambio si existen
      };

      // Warning si no hay turno (pero NO bloquea)
      if (!this.activeTurn) {
         console.warn("Registrando venta fuera de turno activo");
      }

      // 2. Guardar en IndexedDB
      const ventaId = await db.add('ventas', venta);

      // Guardar detalles
      for (const item of this.cart) {
        const detalle = {
          venta_id: ventaId,
          producto_id: item.id,
          cantidad: item.cantidad,
          precio_unitario: item.precio,
          costo_unitario: item.costo,
          subtotal: round2(item.precio * item.cantidad)
        };
        await db.add('ventas_detalle', detalle);
        
        // Descontar inventario (Registrando movimiento)
        await db.actualizarInventarioProducto(item.id, item.cantidad, 'restar', 'venta', ventaId);
      }
      
      // Recargar productos para actualizar stock visual
      await this.loadProducts();
      this.renderProducts(document.getElementById('categoryFilter').value);

  // 3. Manejo según Estatus
      if (estatusInicial === 'pendiente') {
          // Si es PENDIENTE (Transferencia):
          // Mostrar notificación con acciones
          const actions = `
              <div style="display:flex; gap:10px; margin-top:5px;">
                  <button class="btn btn-sm btn-primary" onclick="tpv.verifySale(${ventaId})">Verificar</button>
                  <button class="btn btn-sm btn-error" onclick="tpv.declineSale(${ventaId})">Declinar</button>
              </div>
          `;
          showToast(`Transferencia #${ventaId} PENDIENTE`, 'info', 30000, actions, `toast-sale-${ventaId}`);
          
      } else {
          // Si es COMPLETADO (Efectivo/Tarjeta):
          // Imprimir Ticket
          this.printTicket(ventaId, venta, this.cart);
          
          // Feedback con opción de cancelar (Declinar) inmediatamente
          const actions = `
              <div style="margin-top:5px;">
                  <button class="btn btn-sm btn-error" onclick="tpv.declineSale(${ventaId})">Cancelar Venta</button>
              </div>
          `;
          
          if (isOnline()) {
            showToast('Venta registrada', 'success', 5000, actions, `toast-sale-${ventaId}`);
            syncManager.syncVentas();
          } else {
            showToast('Venta guardada Offline', 'warning', 5000, actions, `toast-sale-${ventaId}`);
          }
      }

      // 4. Limpiar UI Inmediatamente
      this.cart = [];
      this.selectedPaymentMethod = null;
      this.updateCartDisplay();
      this.resetPaymentButtons();
      await this.loadStatsHoy();

    } catch (error) {
      console.error('CRITICAL: Error al guardar venta localmente:', error);
      showToast('Error CRÍTICO al guardar venta. Intente de nuevo.', 'error');
    }
  }

  // Imprimir ticket wrapper
  printTicket(ventaId, venta, items) {
       // Delegar al TicketManager si existe
       if (typeof ticketManager !== 'undefined') {
          // Mapear items al formato esperado
          const ticketItems = items.map(c => ({
              nombre: c.nombre || c.product?.nombre, // Handle different item structures
              cantidad: c.cantidad || c.qty,
              precio_unitario: c.precio || c.product?.precio,
              total: (c.precio || c.product?.precio) * (c.cantidad || c.qty)
          }));
          ticketManager.printSale({...venta, id: ventaId}, ticketItems);
       }
  }

  // Verificar Venta Pendiente (Transferencia)
  async verifySale(ventaId) {
      try {
          const venta = await db.get('ventas', ventaId);
          if (!venta) return;
          
          // Si ya no es pendiente, salir
          if (venta.estatus !== 'pendiente') {
             showToast('Esta venta ya fue procesada', 'warning');
             return;
          }
          
          // Eliminar Toast Pendiente
          const pendingToast = document.getElementById(`toast-sale-${ventaId}`);
          if (pendingToast) pendingToast.remove();

          venta.estatus = 'completado';
          venta.sincronizado = false; 
          
          await db.update('ventas', venta);
          
          showToast(`Venta #${ventaId} VERIFICADA`, 'success');
          
          // Imprimir Ticket
          const items = await db.getByIndex('ventas_detalle', 'venta_id', ventaId);
          const enrichedItems = [];
          for (const item of items) {
              const prod = await db.get('productos', item.producto_id);
              enrichedItems.push({
                  nombre: prod ? prod.nombre : 'Producto',
                  cantidad: item.cantidad,
                  precio_unitario: item.precio_unitario,
                  total: item.subtotal
              });
          }
          
          this.printTicket(ventaId, venta, enrichedItems);
          
          // Refrescar historial si está abierto
          if (document.getElementById('historyModal').style.display === 'flex') {
              this.loadHistory();
          }
          
          await this.loadStatsHoy(); 
          
      } catch (error) {
          console.error("Error verifying sale:", error);
          showToast('Error al verificar venta', 'error');
      }
  }

  // Declinar / Cancelar Venta
  async declineSale(ventaId) {
      // Eliminar Toast Pendiente si existe (para evitar doble clic)
      const pendingToast = document.getElementById(`toast-sale-${ventaId}`);
      if (pendingToast) pendingToast.remove(); // Removemos visualmente para que no estorbe

      showConfirm(`¿Estás seguro de CANCELAR/DECLINAR la venta #${ventaId}?`, async () => {
          try {
              const venta = await db.get('ventas', ventaId);
              if (!venta) return;
              
              if (venta.estatus === 'cancelado') {
                  showToast('Venta ya cancelada', 'info');
                  return; 
              }

              // Marcar como cancelada
              venta.estatus = 'cancelado';
              venta.sincronizado = false;
              await db.update('ventas', venta);

              // REVERTIR INVENTARIO
              const items = await db.getByIndex('ventas_detalle', 'venta_id', ventaId);
              for (const item of items) {
                  // Sumar al stock (cancelacion venta)
                  await db.actualizarInventarioProducto(item.producto_id, item.cantidad, 'sumar', 'cancelacion_venta', ventaId); 
              }
              
              // Recargar stock visual
              await this.loadProducts();
              this.renderProducts(document.getElementById('categoryFilter').value);

              showToast(`Venta #${ventaId} CANCELADA. Inventario restaurado.`, 'warning');
              
              // Refrescar historial si está abierto
              if (document.getElementById('historyModal').style.display === 'flex') {
                  this.loadHistory();
              }
              
              await this.loadStatsHoy();

          } catch (error) {
              console.error("Error cancelling sale:", error);
              showToast('Error al cancelar venta', 'error');
          }
      });
  }

  // Mostrar modal de agregar producto
  showAddProductModal() {
    document.getElementById('addProductModal').style.display = 'flex';
    document.getElementById('productForm').onsubmit = async (e) => {
      e.preventDefault();
      await this.saveNewProduct();
    };
    this.updateProductIconPreview(); // Set initial icon
  }

  // Cerrar modal de agregar producto
  closeAddProductModal() {
    document.getElementById('addProductModal').style.display = 'none';
    document.getElementById('productForm').reset();
  }

  // Guardar nuevo producto
  async saveNewProduct() {
    const nombre = document.getElementById('productName').value;
    const categoria = document.getElementById('productCategory').value;
    const precio_venta = parseFloat(document.getElementById('productPrice').value);
    const stock_inicial = parseFloat(document.getElementById('productInitialStock').value) || 0;

    if (!nombre || !categoria || !precio_venta) {
      showToast('Complete todos los campos obligatorios', 'warning');
      return;
    }

    try {
      const producto = {
        nombre,
        categoria,
        precio_venta,
        costo_unitario: 0 // Se calculará con el módulo de costeo
      };

      const prodId = await db.add('productos', producto);
      
      // Registrar Stock Inicial
      if (stock_inicial > 0) {
          await db.actualizarInventarioProducto(prodId, stock_inicial, 'sumar', 'ajuste', 'inicial_nuevo_prod');
      }

      await this.loadProducts();
      this.renderProducts();
      this.closeAddProductModal();
      showToast('Producto agregado correctamente', 'success');
    } catch (error) {
      console.error('Error al guardar producto:', error);
      showToast('Error al guardar producto', 'error');
    }
  }

  // Mostrar confirmación de Corte de Caja
  showCorteCajaConfirm() {
    if (!this.activeTurn) {
        showToast('No hay un turno activo para cerrar.', 'warning');
        return;
    }
    
    showConfirm('¿Estás seguro de cerrar el turno de caja actual?', async () => {
        await this.performCorteCaja();
    });
  }

  // Realizar Corte de Caja (Cerrar Turno)
  async performCorteCaja() {
    if (!this.activeTurn) return;

    const turnoId = this.activeTurn.id;
    const fechaCierre = getCurrentDate();

    try {
      // 1. Obtener TODAS las ventas (optimización futura: indexar por turno)
      // Como indexedDB no tiene query compuesto fácil sin cursor, traemos todas y filtramos OR usamos index turno_id
      // Asumimos que se añadió index turno_id en db.js
      const ventasTurno = await db.getByIndex('ventas', 'turno_id', turnoId);
      
      if (!ventasTurno || ventasTurno.length === 0) {
        showToast('No hay ventas en este turno.', 'info');
        // Aún así permitimos cerrar? Sí, para cerrar turnos vacíos.
      }

      // 2. Calcular Totales
      const totales = {
          efectivo: 0,
          tarjeta: 0,
          transferencia: 0,
          total: 0,
          num_ventas: ventasTurno.length
      };

      ventasTurno.forEach(v => {
          if (v.forma_pago === 'efectivo') totales.efectivo += v.total;
          if (v.forma_pago === 'tarjeta') totales.tarjeta += v.total;
          if (v.forma_pago === 'transferencia') totales.transferencia += v.total;
          totales.total += v.total;
      });

      // 3. Crear Registro de Corte
      const corte = {
          turno_id: turnoId,
          fecha: fechaCierre,
          totales: totales,
          usuario: this.activeTurn.usuario
      };
      
      await db.add('cortes_caja', corte);

      // 4. Cerrar Turno en DB
      await db.cerrarTurno(turnoId, fechaCierre);

      // 5. Imprimir Ticket de Corte
      if (typeof ticketManager !== 'undefined') {
          ticketManager.printCorte(corte);
      }

      // 6. Resetear Estado GUI
      this.activeTurn = null;
      this.updateTurnStatusUI();
      
      showToast('Caja cerrada correctamente. Turno finalizado.', 'success');
      
      // Intentar sincronizar corte (futuro)
      // syncManager.syncCortes(); 

    } catch (error) {
      console.error('Error al realizar corte de caja:', error);
      showToast('Error al cerrar caja', 'error');
    }
  }
  // --- Historial de Ventas ---

  showHistoryModal() {
      const modal = document.getElementById('historyModal');
      if (modal) {
          modal.style.display = 'flex';
          this.loadHistory();
      } else {
          console.error("History modal not found");
      }
  }

  closeHistoryModal() {
      const modal = document.getElementById('historyModal');
      if (modal) modal.style.display = 'none';
  }

  async loadHistory(showAll = false) {
      const tbody = document.getElementById('historyTableBody');
      if (!tbody) return;
      
      tbody.innerHTML = '<tr><td colspan="6" class="text-center">Cargando...</td></tr>';

      try {
          let ventas = [];
          
          if (showAll) {
              ventas = await db.getAll('ventas');
          } else if (this.activeTurn) {
              ventas = await db.getByIndex('ventas', 'turno_id', this.activeTurn.id);
          } else {
              // Si no hay turno activo, mostrar las del día
              const all = await db.getAll('ventas');
              const hoy = getDateOnly();
              ventas = all.filter(v => getDateOnly(v.fecha) === hoy);
          }

          if (!ventas || ventas.length === 0) {
              tbody.innerHTML = '<tr><td colspan="6" class="text-center">No hay ventas registradas</td></tr>';
              return;
          }

          // Ordenar descendente (más recientes primero)
          ventas.sort((a, b) => new Date(b.fecha) - new Date(a.fecha));

          tbody.innerHTML = ventas.map(v => {
              const hora = new Date(v.fecha).toLocaleTimeString('es-MX', {hour: '2-digit', minute:'2-digit'});
              const estatusClass = v.estatus === 'pendiente' ? 'badge-warning' : (v.sincronizado ? 'badge-success' : 'badge-error');
              const estatusLabel = v.estatus === 'pendiente' ? 'PENDIENTE' : (v.sincronizado ? 'Sincronizado' : 'Offline');
              const estatusStyle = v.estatus === 'pendiente' ? 'background:#FFF3E0; color:#EF6C00' : '';

              return `
                  <tr style="${estatusStyle}">
                      <td>#${v.id}</td>
                      <td>${hora}</td>
                      <td class="font-bold">${formatCurrency(v.total)}</td>
                      <td>${v.forma_pago}</td>
                      <td><span class="badge ${estatusClass}">${estatusLabel}</span></td>
                      <td>
                          ${v.estatus === 'pendiente' ? 
                              `<button class="btn btn-sm btn-primary" onclick="tpv.verifySale(${v.id})">Verificar</button>` :
                              `<button class="btn btn-sm btn-outline" onclick="ticketManager.printSaleById(${v.id})"><i class="fa-solid fa-print"></i></button>`
                          }
                      </td>
                  </tr>
              `;
          }).join('');

      } catch (error) {
          console.error("Error loading history:", error);
          tbody.innerHTML = '<tr><td colspan="6" class="text-center text-error">Error al cargar historial</td></tr>';
      }
  }

  loadAllHistory() {
      this.loadHistory(true);
  }
}

// Instancia global del TPV
const tpv = new TPV();

// Exportar para uso en otros módulos
if (typeof module !== 'undefined' && module.exports) {
  module.exports = tpv;
}
