// Gestión de IndexedDB para almacenamiento offline
class DatabaseManager {
  constructor() {
    this.dbName = 'MigaDataDB';
    this.version = 5; // Increment version for schema update
    this.db = null;
  }

  // Inicializar base de datos
  async init() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.version);

      request.onerror = () => {
        console.error('Error al abrir la base de datos:', request.error);
        reject(request.error);
      };

      request.onsuccess = () => {
        this.db = request.result;
        console.log('Base de datos abierta correctamente');
        resolve(this.db);
      };

      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        const transaction = event.target.transaction; // Get transaction for existing stores
        console.log('Actualizando estructura de base de datos...');

        // Tabla: Insumos
        if (!db.objectStoreNames.contains('insumos')) {
          const insumosStore = db.createObjectStore('insumos', { keyPath: 'id', autoIncrement: true });
          insumosStore.createIndex('nombre', 'nombre', { unique: false });
          insumosStore.createIndex('categoria', 'categoria', { unique: false });
        }

        // Tabla: Compras
        if (!db.objectStoreNames.contains('compras')) {
          const comprasStore = db.createObjectStore('compras', { keyPath: 'id', autoIncrement: true });
          comprasStore.createIndex('insumo_id', 'insumo_id', { unique: false });
          comprasStore.createIndex('fecha', 'fecha', { unique: false });
        }

        // Tabla: Recetas
        if (!db.objectStoreNames.contains('recetas')) {
          const recetasStore = db.createObjectStore('recetas', { keyPath: 'id', autoIncrement: true });
          recetasStore.createIndex('producto_id', 'producto_id', { unique: false });
        }

        // Tabla: Productos
        if (!db.objectStoreNames.contains('productos')) {
          const productosStore = db.createObjectStore('productos', { keyPath: 'id', autoIncrement: true });
          productosStore.createIndex('nombre', 'nombre', { unique: false });
          productosStore.createIndex('categoria', 'categoria', { unique: false });
        }

        // Tabla: Ordenes de Producción
        if (!db.objectStoreNames.contains('ordenes_produccion')) {
          const ordenesStore = db.createObjectStore('ordenes_produccion', { keyPath: 'id', autoIncrement: true });
          ordenesStore.createIndex('fecha', 'fecha', { unique: false });
          ordenesStore.createIndex('producto_id', 'producto_id', { unique: false });
        }

        // Tabla: Ventas
        let ventasStore;
        if (!db.objectStoreNames.contains('ventas')) {
          ventasStore = db.createObjectStore('ventas', { keyPath: 'id', autoIncrement: true });
          ventasStore.createIndex('fecha', 'fecha', { unique: false });
          ventasStore.createIndex('sincronizado', 'sincronizado', { unique: false });
          ventasStore.createIndex('forma_pago', 'forma_pago', { unique: false });
        } else {
            ventasStore = transaction.objectStore('ventas');
        }
        
        // Add turno_id index if not exists (Version 2 Update)
        if (!ventasStore.indexNames.contains('turno_id')) {
            ventasStore.createIndex('turno_id', 'turno_id', { unique: false });
        }

        // Add estatus index if not exists (Version 3 Update)
        if (!ventasStore.indexNames.contains('estatus')) {
            ventasStore.createIndex('estatus', 'estatus', { unique: false }); // 'completado', 'pendiente'
        }

        // Tabla: Detalle de Ventas
        if (!db.objectStoreNames.contains('ventas_detalle')) {
            const detalleStore = db.createObjectStore('ventas_detalle', { keyPath: 'id', autoIncrement: true });
            detalleStore.createIndex('venta_id', 'venta_id', { unique: false });
            detalleStore.createIndex('producto_id', 'producto_id', { unique: false });
        }

        // Tabla: Merma (Generic)
        if (!db.objectStoreNames.contains('merma')) {
          const mermaStore = db.createObjectStore('merma', { keyPath: 'id', autoIncrement: true });
          mermaStore.createIndex('fecha', 'fecha', { unique: false });
          mermaStore.createIndex('producto_id', 'producto_id', { unique: false });
        }

        // Tabla: Merma Producción (Specific Requirement v5)
        if (!db.objectStoreNames.contains('merma_produccion')) {
            const mermaProdStore = db.createObjectStore('merma_produccion', { keyPath: 'id', autoIncrement: true });
            mermaProdStore.createIndex('fecha', 'fecha', { unique: false });
            mermaProdStore.createIndex('producto_id', 'producto_id', { unique: false });
        }

        // Tabla: Inventario Insumos
        if (!db.objectStoreNames.contains('inventario_insumos')) {
          const invInsumosStore = db.createObjectStore('inventario_insumos', { keyPath: 'id', autoIncrement: true });
          invInsumosStore.createIndex('insumo_id', 'insumo_id', { unique: true });
        }

        // Tabla: Inventario Productos
        if (!db.objectStoreNames.contains('inventario_productos')) {
          const invProductosStore = db.createObjectStore('inventario_productos', { keyPath: 'id', autoIncrement: true });
          invProductosStore.createIndex('producto_id', 'producto_id', { unique: true });
        }

        // Tabla: Movimientos de Inventario (Version 4 Update)
        if (!db.objectStoreNames.contains('movimientos_inventario')) {
            const movimientosStore = db.createObjectStore('movimientos_inventario', { keyPath: 'id', autoIncrement: true });
            movimientosStore.createIndex('fecha', 'fecha', { unique: false });
            movimientosStore.createIndex('tipo', 'tipo', { unique: false }); // venta, produccion, merma, ajuste
            movimientosStore.createIndex('producto_id', 'producto_id', { unique: false });
            movimientosStore.createIndex('insumo_id', 'insumo_id', { unique: false });
        }

        // Tabla: Configuración
        if (!db.objectStoreNames.contains('configuracion')) {
          db.createObjectStore('configuracion', { keyPath: 'clave' });
        }

        // Tabla: Turnos (Version 2 Update)
        if (!db.objectStoreNames.contains('turnos')) {
            const turnosStore = db.createObjectStore('turnos', { keyPath: 'id', autoIncrement: true });
            turnosStore.createIndex('estado', 'estado', { unique: false }); // 'abierto', 'cerrado'
            turnosStore.createIndex('fecha_inicio', 'fecha_inicio', { unique: false });
        }

        // Tabla: Cortes de Caja (Version 2 Update)
        if (!db.objectStoreNames.contains('cortes_caja')) {
            const cortesStore = db.createObjectStore('cortes_caja', { keyPath: 'id', autoIncrement: true });
            cortesStore.createIndex('turno_id', 'turno_id', { unique: false });
            cortesStore.createIndex('fecha', 'fecha', { unique: false });
        }
      };
    });
  }

  // Método genérico para agregar registros
  async add(storeName, data) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([storeName], 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.add(data);

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  // Método genérico para obtener un registro por ID
  async get(storeName, id) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([storeName], 'readonly');
      const store = transaction.objectStore(storeName);
      const request = store.get(id);

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  // Método genérico para obtener todos los registros
  async getAll(storeName) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([storeName], 'readonly');
      const store = transaction.objectStore(storeName);
      const request = store.getAll();

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  // Método genérico para actualizar un registro
  async update(storeName, data) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([storeName], 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.put(data);

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  // Método genérico para eliminar un registro
  async delete(storeName, id) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([storeName], 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.delete(id);

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  // Obtener registros por índice
  async getByIndex(storeName, indexName, value) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([storeName], 'readonly');
      const store = transaction.objectStore(storeName);
      const index = store.index(indexName);
      const request = index.getAll(value);

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  // Obtener ventas no sincronizadas
  async getVentasNoSincronizadas() {
    return this.getByIndex('ventas', 'sincronizado', false);
  }

  // Marcar venta como sincronizada
  async marcarVentaSincronizada(ventaId) {
    const venta = await this.get('ventas', ventaId);
    if (venta) {
      venta.sincronizado = true;
      venta.fecha_sincronizacion = new Date().toISOString();
      return this.update('ventas', venta);
    }
  }

  // Obtener inventario actual de un insumo
  async getInventarioInsumo(insumoId) {
    const inventarios = await this.getByIndex('inventario_insumos', 'insumo_id', insumoId);
    return inventarios.length > 0 ? inventarios[0] : null;
  }

  // Obtener inventario actual de un producto
  async getInventarioProducto(productoId) {
    const inventarios = await this.getByIndex('inventario_productos', 'producto_id', productoId);
    return inventarios.length > 0 ? inventarios[0] : null;
  }

  // Actualizar inventario de insumo
  async actualizarInventarioInsumo(insumoId, cantidad, operacion = 'restar', tipoMovimiento = 'ajuste', referenciaId = null) {
    let inventario = await this.getInventarioInsumo(insumoId);
    let stockAnterior = 0;
    
    if (!inventario) {
      inventario = {
        insumo_id: insumoId,
        cantidad: 0,
        ultima_actualizacion: new Date().toISOString()
      };
    } else {
        stockAnterior = inventario.cantidad;
    }

    if (operacion === 'sumar') {
      inventario.cantidad += cantidad;
    } else {
      inventario.cantidad -= cantidad;
    }

    inventario.ultima_actualizacion = new Date().toISOString();

    // Guardar Inventario
    if (inventario.id) {
      await this.update('inventario_insumos', inventario);
    } else {
      await this.add('inventario_insumos', inventario);
    }

    // Registrar Movimiento
    try {
        const movimiento = {
            fecha: new Date().toISOString(),
            tipo: tipoMovimiento, // venta, produccion, merma, compra, ajuste
            insumo_id: insumoId,
            cantidad_anterior: stockAnterior,
            cantidad_movimiento: cantidad,
            operacion: operacion,
            cantidad_nueva: inventario.cantidad,
            referencia_id: referenciaId
        };
        await this.add('movimientos_inventario', movimiento);
    } catch (e) {
        console.error("Error registrando movimiento insumo:", e);
    }
  }

  // Actualizar inventario de producto
  async actualizarInventarioProducto(productoId, cantidad, operacion = 'restar', tipoMovimiento = 'venta', referenciaId = null) {
    let inventario = await this.getInventarioProducto(productoId);
    let stockAnterior = 0;
    
    if (!inventario) {
      inventario = {
        producto_id: productoId,
        cantidad: 0,
        ultima_actualizacion: new Date().toISOString()
      };
    } else {
        stockAnterior = inventario.cantidad;
    }

    if (operacion === 'sumar') {
      inventario.cantidad += cantidad;
    } else {
      inventario.cantidad -= cantidad;
    }

    inventario.ultima_actualizacion = new Date().toISOString();

    // Guardar Inventario
    if (inventario.id) {
      await this.update('inventario_productos', inventario);
    } else {
      await this.add('inventario_productos', inventario);
    }

    // Registrar Movimiento
    try {
        const movimiento = {
            fecha: new Date().toISOString(),
            tipo: tipoMovimiento, // venta, produccion, merma, ajuste
            producto_id: productoId,
            cantidad_anterior: stockAnterior,
            cantidad_movimiento: cantidad,
            operacion: operacion,
            cantidad_nueva: inventario.cantidad,
            referencia_id: referenciaId
        };
        await this.add('movimientos_inventario', movimiento);
    } catch (e) {
        console.error("Error registrando movimiento producto:", e);
    }
  }

  // --- GESTIÓN DE TURNOS ---

  // Obtener turno activo
  async getTurnoActivo() {
    // Buscar turnos con estado 'abierto'
    // Como no podemos indexar por valor exacto en standard getAll sin range, usamos getByIndex
    // O simplemente recorremos los abiertos. Lo ideal es que solo haya uno.
    const turnosAbiertos = await this.getByIndex('turnos', 'estado', 'abierto');
    if (turnosAbiertos && turnosAbiertos.length > 0) {
      // Retornar el último abierto por si acaso
      return turnosAbiertos[turnosAbiertos.length - 1];
    }
    return null;
  }

  // Cerrar turno activo
  async cerrarTurno(turnoId, fechaCierre) {
      const turno = await this.get('turnos', turnoId);
      if (turno) {
          turno.estado = 'cerrado';
          turno.fecha_fin = fechaCierre;
          return this.update('turnos', turno);
      }
  }

  // --- MÉTODOS DE UTILIDAD ---

  // Limpiar toda la base de datos (solo para desarrollo)
  async clearAll() {
    const storeNames = ['insumos', 'compras', 'recetas', 'productos', 'ordenes_produccion', 
                        'ventas', 'ventas_detalle', 'merma', 'inventario_insumos', 
                        'inventario_productos', 'configuracion'];
    
    for (const storeName of storeNames) {
      await new Promise((resolve, reject) => {
        const transaction = this.db.transaction([storeName], 'readwrite');
        const store = transaction.objectStore(storeName);
        const request = store.clear();
        
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      });
    }
    console.log('Base de datos limpiada');
  }
}

// Instancia global de la base de datos
const db = new DatabaseManager();

// Exportar para uso en otros módulos
if (typeof module !== 'undefined' && module.exports) {
  module.exports = db;
}
