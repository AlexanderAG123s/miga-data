// Módulo de sincronización para datos offline

class SyncManager {
  constructor() {
    this.syncInProgress = false;
    this.syncEndpoint = '/api/sync'; // Endpoint futuro para sincronización
    this.setupListeners();
  }

  // Configurar listeners para sincronización automática
  setupListeners() {
    // Escuchar mensajes del Service Worker
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', (event) => {
        if (event.data.type === 'SYNC_VENTAS') {
          this.syncVentas();
        }
        if (event.data.type === 'SYNC_PRODUCCION') {
          this.syncProduccion();
        }
      });
    }

    // Sincronizar cuando se recupera la conexión
    window.addEventListener('online', () => {
      console.log('Conexión restaurada, iniciando sincronización...');
      this.syncAll();
    });
  }

  // Sincronizar todas las entidades pendientes
  async syncAll() {
    if (this.syncInProgress) {
      console.log('Sincronización ya en progreso');
      return;
    }

    this.syncInProgress = true;
    this.updateSyncStatus('Sincronizando...', 'syncing');

    try {
      await this.syncVentas();
      await this.syncProduccion();
      await this.syncCompras();
      
      this.updateSyncStatus('Sincronizado', 'success');
      showToast('Datos sincronizados correctamente', 'success');
    } catch (error) {
      console.error('Error en sincronización:', error);
      this.updateSyncStatus('Error en sincronización', 'error');
      showToast('Error al sincronizar datos', 'error');
    } finally {
      this.syncInProgress = false;
    }
  }

  // Sincronizar ventas pendientes (STRICT FIFO)
  async syncVentas() {
    if (!isOnline()) {
      // Fail silently if offline
      return;
    }

    try {
      let ventasPendientes = await db.getVentasNoSincronizadas();
      
      if (ventasPendientes.length === 0) {
        return;
      }

      // ORDENAMIENTO CRÍTICO: FIFO (Fecha Ascendente)
      ventasPendientes.sort((a, b) => new Date(a.fecha) - new Date(b.fecha));

      console.log(`[SYNC] Iniciando sincronización de ${ventasPendientes.length} ventas (FIFO)...`);

      // Procesamiento SERIADO (Uno por uno)
      for (const venta of ventasPendientes) {
        // Verificar conexión antes de cada intento
        if (!isOnline()) break;

        try {
          // Obtener detalles de la venta
          const detalles = await db.getByIndex('ventas_detalle', 'venta_id', venta.id);
          
          const ventaCompleta = {
            ...venta,
            detalles: detalles
          };

          // TODO: Implementar envío real a API
          // await this.sendToServer('/api/ventas', ventaCompleta);
          
          // Simulación de latencia de red (solo para pruebas locales)
          // await new Promise(r => setTimeout(r, 500)); 

          // IMPORTANTE: Bloque Try/Catch interno para NO detener el bucle por una venta fallida
          // SI fallara una venta real, deberíamos detener la cola para mantener orden FIFO estricto.
          // En este escenario simulado, asumimos éxito.

          // Marcar como sincronizada
          await db.marcarVentaSincronizada(venta.id);
          console.log(`[SYNC] Venta ${venta.id} sincronizada correctamente`);

        } catch (error) {
          // SILENT FAIL: Log error and STOP queue to preserve order
          console.warn(`[SYNC] Error sincronizando venta ${venta.id}. Deteniendo cola.`, error);
          break; // Detener para reintentar luego y mantener orden
        }
      }
    } catch (error) {
      console.error('[SYNC] Error general en proceso de sincronización:', error);
    }
  }

  // Sincronizar órdenes de producción pendientes
  async syncProduccion() {
    if (!isOnline()) {
      console.log('Sin conexión, no se puede sincronizar producción');
      return;
    }

    try {
      const ordenes = await db.getByIndex('ordenes_produccion', 'sincronizado', false);
      
      if (!ordenes || ordenes.length === 0) {
        console.log('No hay órdenes de producción pendientes');
        return;
      }

      console.log(`Sincronizando ${ordenes.length} órdenes de producción...`);

      for (const orden of ordenes) {
        // Aquí iría la llamada al servidor
        // await this.sendToServer('/api/produccion', orden);
        
        // Marcar como sincronizada
        orden.sincronizado = true;
        orden.fecha_sincronizacion = new Date().toISOString();
        await db.update('ordenes_produccion', orden);
      }

      console.log('Producción sincronizada correctamente');
    } catch (error) {
      console.error('Error al sincronizar producción:', error);
      throw error;
    }
  }

  // Sincronizar compras pendientes
  async syncCompras() {
    if (!isOnline()) {
      console.log('Sin conexión, no se puede sincronizar compras');
      return;
    }

    try {
      const compras = await db.getByIndex('compras', 'sincronizado', false);
      
      if (!compras || compras.length === 0) {
        console.log('No hay compras pendientes');
        return;
      }

      console.log(`Sincronizando ${compras.length} compras...`);

      for (const compra of compras) {
        // Aquí iría la llamada al servidor
        // await this.sendToServer('/api/compras', compra);
        
        // Marcar como sincronizada
        compra.sincronizado = true;
        compra.fecha_sincronizacion = new Date().toISOString();
        await db.update('compras', compra);
      }

      console.log('Compras sincronizadas correctamente');
    } catch (error) {
      console.error('Error al sincronizar compras:', error);
      throw error;
    }
  }

  // Enviar datos al servidor (implementación futura)
  async sendToServer(endpoint, data) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
      });

      if (!response.ok) {
        throw new Error(`Error HTTP: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error al enviar datos al servidor:', error);
      throw error;
    }
  }

  // Actualizar indicador visual de sincronización
  updateSyncStatus(message, status) {
    const syncIndicator = document.getElementById('syncStatus');
    if (syncIndicator) {
      syncIndicator.textContent = message;
      syncIndicator.className = `sync-status ${status}`;
    }
  }

  // Registrar sincronización en segundo plano
  async registerBackgroundSync(tag) {
    if ('serviceWorker' in navigator && 'sync' in self.registration) {
      try {
        const registration = await navigator.serviceWorker.ready;
        await registration.sync.register(tag);
        console.log(`Sincronización en segundo plano registrada: ${tag}`);
      } catch (error) {
        console.error('Error al registrar sincronización en segundo plano:', error);
      }
    }
  }

  // Obtener estadísticas de sincronización
  async getSyncStats() {
    const ventasPendientes = await db.getVentasNoSincronizadas();
    const ordenesPendientes = await db.getByIndex('ordenes_produccion', 'sincronizado', false) || [];
    const comprasPendientes = await db.getByIndex('compras', 'sincronizado', false) || [];

    return {
      ventas: ventasPendientes.length,
      produccion: ordenesPendientes.length,
      compras: comprasPendientes.length,
      total: ventasPendientes.length + ordenesPendientes.length + comprasPendientes.length
    };
  }
}

// Instancia global del gestor de sincronización
const syncManager = new SyncManager();

// Exportar para uso en otros módulos
if (typeof module !== 'undefined' && module.exports) {
  module.exports = syncManager;
}
