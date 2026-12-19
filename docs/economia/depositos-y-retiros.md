# Depósitos y retiros

## Depósitos cripto (NOWPayments)

### Límites

| Parámetro | Valor |
|-----------|-------|
| Mínimo | 3 USD (fallback proveedor 10 USD) |
| Máximo | 5 000 USD |
| Expiración invoice | 1 hora |
| Depósitos pendientes | Máx. 1 activo |

### Activos soportados
- TRX  
- USDT (TRC20)  
- USDT (BSC)  
- BTC  

### Flujo
1. Banco → Depositar  
2. Elige activo y monto  
3. Paga invoice NOWPayments  
5. Aparece en historial  

### Referido en primer depósito

## Retiros

### Límites

| Parámetro | Valor |
|-----------|-------|
| Mínimo | 15 MCM |
| Máximo | 50 000 MCM |
| Comisión | **10 %** |
| Tiempo procesamiento | ~2 h (prod) / 15 s (dev) |
| Cuentas nuevas | Retiros bloqueados **3 días** desde el registro |

### Redes de payout
TRC20, BEP20, BTC, TRX — configura dirección y red en panel retiros.

### Flujo
1. Banco → Retirar  
2. Indica monto (neto tras comisión)  
3. Solicitud → estado pendiente  
5. Historial en panel  

## Custodia (admin)

El panel admin compara MCM en circulación vs balance NOWPayments (custodia). Alerta si liquidez baja.

## Seguridad

- Depósitos/retiros **solo vía servidor**  

---

Siguiente: [Marketplace entre jugadores](marketplace.md)
