// Módulo de Costeo Dinámico

class CosteoManager {
  constructor() {
    this.insumos = [];
    this.recetas = [];
  }

  // Inicializar módulo de costeo
  async init() {
    await this.loadInsumos();
    await this.loadRecetas();
  }

  // Cargar insumos
  async loadInsumos() {
    this.insumos = await db.getAll('insumos');
    
    // Si no hay insumos, crear algunos de ejemplo
    if (this.insumos.length === 0) {
      await this.createSampleInsumos();
      this.insumos = await db.getAll('insumos');
    }
  }

  // Crear insumos de ejemplo
  async createSampleInsumos() {
    const sampleInsumos = [
      { nombre: 'Harina de Trigo', categoria: 'harinas', unidad: 'kg', precio_unitario: 15.00, stock_actual: 50 },
      { nombre: 'Harina de Maíz', categoria: 'harinas', unidad: 'kg', precio_unitario: 12.00, stock_actual: 30 },
      { nombre: 'Azúcar', categoria: 'endulzantes', unidad: 'kg', precio_unitario: 18.00, stock_actual: 25 },
      { nombre: 'Sal', categoria: 'condimentos', unidad: 'kg', precio_unitario: 8.00, stock_actual: 20 },
      { nombre: 'Levadura', categoria: 'fermentos', unidad: 'kg', precio_unitario: 45.00, stock_actual: 5 },
      { nombre: 'Mantequilla', categoria: 'grasas', unidad: 'kg', precio_unitario: 85.00, stock_actual: 10 },
      { nombre: 'Huevo', categoria: 'proteinas', unidad: 'kg', precio_unitario: 35.00, stock_actual: 15 },
      { nombre: 'Leche', categoria: 'lacteos', unidad: 'litro', precio_unitario: 22.00, stock_actual: 20 },
      { nombre: 'Chocolate en Polvo', categoria: 'saborizantes', unidad: 'kg', precio_unitario: 65.00, stock_actual: 8 },
      { nombre: 'Vainilla', categoria: 'saborizantes', unidad: 'litro', precio_unitario: 120.00, stock_actual: 2 }
    ];

    for (const insumo of sampleInsumos) {
      await db.add('insumos', insumo);
    }
  }

  // Cargar recetas
  async loadRecetas() {
    this.recetas = await db.getAll('recetas');
  }

  // Crear o actualizar receta
  async saveReceta(productoId, componentesMasa, componentesRelleno, componentesCobertura) {
    try {
      // Eliminar recetas existentes del producto
      const recetasExistentes = await db.getByIndex('recetas', 'producto_id', productoId);
      for (const receta of recetasExistentes) {
        await db.delete('recetas', receta.id);
      }

      // Guardar componentes de masa
      for (const comp of componentesMasa) {
        await db.add('recetas', {
          producto_id: productoId,
          insumo_id: comp.insumo_id,
          tipo_componente: 'masa',
          cantidad: comp.cantidad,
          unidad: comp.unidad
        });
      }

      // Guardar componentes de relleno
      for (const comp of componentesRelleno) {
        await db.add('recetas', {
          producto_id: productoId,
          insumo_id: comp.insumo_id,
          tipo_componente: 'relleno',
          cantidad: comp.cantidad,
          unidad: comp.unidad
        });
      }

      // Guardar componentes de cobertura
      for (const comp of componentesCobertura) {
        await db.add('recetas', {
          producto_id: productoId,
          insumo_id: comp.insumo_id,
          tipo_componente: 'cobertura',
          cantidad: comp.cantidad,
          unidad: comp.unidad
        });
      }

      // Recalcular costo del producto
      await this.recalcularCostoProducto(productoId);

      return true;
    } catch (error) {
      console.error('Error al guardar receta:', error);
      throw error;
    }
  }

  // Calcular costo de un producto basado en su receta
  async calcularCostoProducto(productoId) {
    try {
      const recetas = await db.getByIndex('recetas', 'producto_id', productoId);
      
      if (recetas.length === 0) {
        return 0;
      }

      let costoTotal = 0;

      for (const receta of recetas) {
        const insumo = await db.get('insumos', receta.insumo_id);
        if (insumo) {
          const costoInsumo = insumo.precio_unitario * receta.cantidad;
          costoTotal += costoInsumo;
        }
      }

      return round2(costoTotal);
    } catch (error) {
      console.error('Error al calcular costo de producto:', error);
      return 0;
    }
  }

  // Recalcular y actualizar costo de un producto
  async recalcularCostoProducto(productoId) {
    try {
      const costoNuevo = await this.calcularCostoProducto(productoId);
      const producto = await db.get('productos', productoId);
      
      if (producto) {
        producto.costo_unitario = costoNuevo;
        await db.update('productos', producto);
      }

      return costoNuevo;
    } catch (error) {
      console.error('Error al recalcular costo:', error);
      throw error;
    }
  }

  // Recalcular costos de todos los productos que usan un insumo
  async recalcularProductosPorInsumo(insumoId) {
    try {
      const recetas = await db.getByIndex('recetas', 'insumo_id', insumoId);
      const productosAfectados = new Set();

      for (const receta of recetas) {
        productosAfectados.add(receta.producto_id);
      }

      for (const productoId of productosAfectados) {
        await this.recalcularCostoProducto(productoId);
      }

      return productosAfectados.size;
    } catch (error) {
      console.error('Error al recalcular productos por insumo:', error);
      throw error;
    }
  }

  // Obtener desglose de costo de un producto
  async getDesgloseCosto(productoId) {
    try {
      const recetas = await db.getByIndex('recetas', 'producto_id', productoId);
      const desglose = {
        masa: [],
        relleno: [],
        cobertura: [],
        costoMasa: 0,
        costoRelleno: 0,
        costoCobertura: 0,
        costoTotal: 0
      };

      for (const receta of recetas) {
        const insumo = await db.get('insumos', receta.insumo_id);
        if (insumo) {
          const costoItem = round2(insumo.precio_unitario * receta.cantidad);
          const item = {
            insumo: insumo.nombre,
            cantidad: receta.cantidad,
            unidad: receta.unidad,
            precio_unitario: insumo.precio_unitario,
            costo: costoItem
          };

          if (receta.tipo_componente === 'masa') {
            desglose.masa.push(item);
            desglose.costoMasa += costoItem;
          } else if (receta.tipo_componente === 'relleno') {
            desglose.relleno.push(item);
            desglose.costoRelleno += costoItem;
          } else if (receta.tipo_componente === 'cobertura') {
            desglose.cobertura.push(item);
            desglose.costoCobertura += costoItem;
          }
        }
      }

      desglose.costoMasa = round2(desglose.costoMasa);
      desglose.costoRelleno = round2(desglose.costoRelleno);
      desglose.costoCobertura = round2(desglose.costoCobertura);
      desglose.costoTotal = round2(desglose.costoMasa + desglose.costoRelleno + desglose.costoCobertura);

      return desglose;
    } catch (error) {
      console.error('Error al obtener desglose de costo:', error);
      throw error;
    }
  }

  // Obtener margen de utilidad de un producto
  async getMargenUtilidad(productoId) {
    try {
      const producto = await db.get('productos', productoId);
      if (!producto) return null;

      const costo = producto.costo_unitario || 0;
      const precio = producto.precio_venta || 0;
      const utilidad = precio - costo;
      const margenPorcentaje = costo > 0 ? ((utilidad / costo) * 100) : 0;

      return {
        costo: round2(costo),
        precio: round2(precio),
        utilidad: round2(utilidad),
        margenPorcentaje: round2(margenPorcentaje)
      };
    } catch (error) {
      console.error('Error al calcular margen:', error);
      return null;
    }
  }
}

// Instancia global del gestor de costeo
const costeoManager = new CosteoManager();

// Exportar para uso en otros módulos
if (typeof module !== 'undefined' && module.exports) {
  module.exports = costeoManager;
}
