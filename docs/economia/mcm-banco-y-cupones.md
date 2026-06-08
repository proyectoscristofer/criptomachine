# MCM, banco y cupones de energía

## ¿Qué es MCM?

**MCM** (Meta Crypto Machine) es la moneda nativa del juego.

| Propiedad | Valor |
|-----------|-------|
| Peg depósito/retiro | **1 MCM = 1 USD** |
| Uso principal | Comprar máquinas, energía, cajas, slots, marketplace |
| Origen | Producción minera (reclamar hash) |

## Pestaña Banco

<figure><img src="https://criptomachine.com/docs/gitbook/ui/tab-bank.png" alt="Pestaña Banco"><figcaption>Balance MCM, cupones, depósitos, retiros e historial unificado.</figcaption></figure>

### Balance
Muestra MCM disponible. Todas las operaciones pasan por Cloud Functions.

### Cupones de energía
- **1 cupón = 1 MCM** de descuento al pagar energía  
- Se consumen **antes** que el balance  
- Meta Bot también usa cupones primero  

### Fuentes de cupones

| Evento | Cupones al referidor |
|--------|---------------------|
| Referido compra 1.ª máquina | **+3** |
| Referido completa 1.º depósito cripto | **+2** |

### Historial de transacciones
Panel unificado con filtros:

- Retiros  
- Depósitos  
- Compras marketplace  
- Ventas marketplace  

## Operaciones del banco

| Acción | Descripción |
|--------|-------------|
| Depositar cripto | NOWPayments → MCM acreditado |
| Retirar | MCM → wallet cripto (comisión 10 %) |
| Copiar enlace referido | `?ref=nickname` |
| Reclamar Spark | 4 puntos referidos → Spark-V1 gratis |

## Modo desarrollo

En dev puede existir botón de recarga MCM de prueba (no disponible en producción).

---

Siguiente: [Depósitos y retiros](depositos-y-retiros.md)
