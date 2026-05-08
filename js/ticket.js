class TicketManager {
    constructor() {
        this.printFrameId = 'ticket-print-frame';
        this.ensurePrintFrame();
    }

    // Asegurar que existe el iframe oculto
    ensurePrintFrame() {
        if (!document.getElementById(this.printFrameId)) {
            const iframe = document.createElement('iframe');
            iframe.id = this.printFrameId;
            iframe.style.position = 'fixed';
            iframe.style.right = '0';
            iframe.style.bottom = '0';
            iframe.style.width = '0';
            iframe.style.height = '0';
            iframe.style.border = '0';
            document.body.appendChild(iframe);
        }
    }

    // Imprimir venta directamente
    async printSale(sale, items) {
        const html = this.generateSaleHTML(sale, items);
        this._print(html);
    }

    // Reimprimir venta por ID (busca en DB)
    async printSaleById(saleId) {
        try {
            const sale = await db.get('ventas', saleId);
            if (!sale) {
                console.error('Venta no encontrada para imprimir');
                return;
            }
            const items = await db.getByIndex('ventas_detalle', 'venta_id', saleId);
            await this.printSale(sale, items || []);
        } catch (error) {
            console.error('Error al reimprimir venta:', error);
        }
    }

    // Imprimir Corte de Caja
    printCorte(corte) {
        const html = this.generateCorteHTML(corte);
        this._print(html);
    }

    // Generar HTML de Venta
    generateSaleHTML(sale, items) {
        const fecha = new Date(sale.fecha);
        const fechaStr = fecha.toLocaleDateString('es-MX');
        const horaStr = fecha.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
        const syncStatus = sale.sincronizado ? 'SINCRONIZADO' : '* MODO OFFLINE *';
        
        // Formato para items del ticket
        let itemsHTML = items.map(item => `
            <div class="ticket-item">
                <span class="ticket-item-name">${item.nombre || 'Producto'}</span>
                <div class="ticket-item-data">
                    <span>${item.cantidad} x ${formatCurrency(item.precio_unitario)}</span>
                    <span class="bold">${formatCurrency(item.total)}</span>
                </div>
            </div>
        `).join('');

        return `
            <div class="ticket-container">
                <div class="ticket-header text-center">
                    <h2 style="margin:0; font-size: 1.5em;">MigaData</h2>
                    <p style="margin:5px 0;">Punto de Venta</p>
                    <br>
                    <div class="ticket-row">
                        <span>Folio:</span>
                        <span class="bold">#${sale.id || '---'}</span>
                    </div>
                    <div class="ticket-row">
                        <span>Fecha:</span>
                        <span>${fechaStr} ${horaStr}</span>
                    </div>
                    <div class="ticket-row">
                        <span>Turno:</span>
                        <span>${sale.turno_id ? '#' + sale.turno_id : 'S/A'}</span>
                    </div>
                </div>
                
                <div class="ticket-body">
                    ${itemsHTML}
                </div>

                <div class="ticket-footer">
                    <div class="ticket-row ticket-total">
                        <span>TOTAL:</span>
                        <span>${formatCurrency(sale.total)}</span>
                    </div>
                    
                    ${sale.monto_recibido ? `
                    <div class="ticket-row">
                        <span>Recibido:</span>
                        <span>${formatCurrency(sale.monto_recibido)}</span>
                    </div>
                    <div class="ticket-row">
                        <span>Cambio:</span>
                        <span>${formatCurrency(sale.cambio || 0)}</span>
                    </div>
                    <br>
                    ` : ''}

                    <div class="ticket-row">
                        <span>Pago:</span>
                        <span>${(sale.forma_pago || 'Efectivo').toUpperCase()}</span>
                    </div>
                    <div class="ticket-row">
                        <span>Items:</span>
                        <span>${items.length}</span>
                    </div>
                    
                    ${!sale.sincronizado ? `<div class="offline-badge">${syncStatus}</div>` : ''}
                    
                    <br>
                    <p class="text-center">*** Gracias por su compra ***</p>
                </div>
            </div>
        `;
    }

    // Generar HTML de Corte
    generateCorteHTML(corte) {
        const fecha = new Date(corte.fecha);
        
        return `
            <div class="ticket-container">
                <div class="ticket-header text-center">
                    <h3 class="bold">CORTE DE CAJA</h3>
                    <p>Turno #${corte.turno_id}</p>
                    <p>${fecha.toLocaleDateString()} ${fecha.toLocaleTimeString()}</p>
                </div>

                <div class="ticket-body">
                    <p class="bold">Resumen Financiero</p>
                    <div class="ticket-row">
                        <span>Ventas Totales:</span>
                        <span>${corte.totales.num_ventas}</span>
                    </div>
                    <div class="ticket-row">
                        <span>Efectivo:</span>
                        <span>${formatCurrency(corte.totales.efectivo)}</span>
                    </div>
                    <div class="ticket-row">
                        <span>Tarjeta:</span>
                        <span>${formatCurrency(corte.totales.tarjeta)}</span>
                    </div>
                    <div class="ticket-row">
                        <span>Transferencia:</span>
                        <span>${formatCurrency(corte.totales.transferencia)}</span>
                    </div>
                </div>

                <div class="ticket-footer">
                    <div class="ticket-row bold" style="font-size: 14px;">
                        <span>TOTAL CAJA:</span>
                        <span>${formatCurrency(corte.totales.total)}</span>
                    </div>
                    <br>
                    <p class="text-center">Firma Cajero:</p>
                    <br><br>
                    <div style="border-bottom: 1px solid black; width: 80%; margin: 0 auto;"></div>
                </div>
            </div>
        `;
    }

    // Método privado interno de impresión
    _print(contentHTML) {
        const iframe = document.getElementById(this.printFrameId);
        const doc = iframe.contentWindow.document;

        // Estilos CSS inyectados directamente para asegurar carga inmediata
        const cssStyles = `
            body { 
                margin: 0; 
                padding: 10px; 
                font-family: 'Courier New', Courier, monospace; 
                font-size: 12px; 
                color: black; 
                background: white; 
            }
            .ticket-container {
                width: 100%;
                max-width: 58mm; /* Estándar térmico */
                margin: 0 auto;
            }
            .text-center { text-align: center; }
            .text-right { text-align: right; }
            .bold { font-weight: bold; }
            
            .ticket-header {
                margin-bottom: 15px;
                border-bottom: 1px dashed black;
                padding-bottom: 10px;
            }
            
            .ticket-item {
                margin-bottom: 8px;
            }
            
            .ticket-item-name {
                display: block;
                font-size: 1.1em;
                margin-bottom: 2px;
            }
            
            .ticket-item-data {
                display: flex;
                justify-content: space-between;
            }
            
            .ticket-footer {
                border-top: 1px dashed black;
                padding-top: 10px;
                margin-top: 15px;
            }
            
            .ticket-total {
                font-size: 1.4em;
                font-weight: bold;
                margin: 10px 0;
            }
            
            .ticket-row {
                display: flex;
                justify-content: space-between;
                margin-bottom: 4px;
            }

            .offline-badge {
                margin-top: 15px;
                padding: 4px;
                border: 2px double black;
                text-align: center;
                font-weight: bold;
            }

            @media print {
                @page { margin: 0; }
                body { margin: 5px; }
            }
        `;

        // Escribir contenido en el iframe
        doc.open();
        doc.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Ticket</title>
                <style>${cssStyles}</style>
            </head>
            <body>
                ${contentHTML}
            </body>
            </html>
        `);
        doc.close();

        // Esperar un momento seguro para el renderizado
        setTimeout(() => {
            try {
                // Focus necesario para algunos navegadores
                iframe.contentWindow.focus();
                iframe.contentWindow.print();
            } catch (e) {
                console.error("Error al imprimir:", e);
            }
        }, 500);
    }
}

// Export global instance
const ticketManager = new TicketManager();
window.ticketManager = ticketManager;
