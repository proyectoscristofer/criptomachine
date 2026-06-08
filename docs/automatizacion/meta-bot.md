# Meta Bot

El **Meta Bot** es el operador autónomo licenciado por MCM Ultima. Automatiza tareas diarias de granja a cambio de una comisión.

## Activación

| Concepto | Valor |
|----------|-------|
| Coste compra | **0 MCM** (activación gratuita) |
| Licencia | Permanente (`META_BOT_PERMANENT_EXPIRY`) |
| Toggle | Activar/desactivar en Granja |

Callables: `purchaseMetaBot`, `setMetaBotEnabled`, `syncMetaBot`

## Comisión diaria

```
fee = 5 % × producción_diaria_total_máquinas_activas
```

Constante: `META_BOT_DAILY_FEE_RATE = 0.05`

Se descuenta del balance tras ejecutar el ciclo.

## Orden de operaciones (cada 24 h)

1. **Reanudar** máquinas congeladas por desastre (`disasterPaused`)  
2. **Reparar** equipos en mantenimiento  
3. **Pagar energía** (cupones primero, luego MCM)  
4. **Reclamar** recompensas acumuladas  
5. **Cobrar** comisión de servicio  

## Scheduler servidor

`processMetaBot` — función programada **cada hora**; ejecuta como máximo **1 ciclo/24 h** por usuario.

## Cuándo conviene

| Situación | Recomendación |
|-----------|---------------|
| Granja pequeña (1–4 ASIC) | Manual suele bastar |
| Granja media-grande | Bot evita perder ciclos |
| Nevada activa | Bot reanuda tras pagar energía |
| Poca liquidez MCM | Desactiva bot (fee 5 %) |

## Limitaciones

- No compra máquinas ni evoluciona solo  
- No opera marketplace  
- Requiere balance/cupones para energía y reparaciones  
- Si falla pago energía, máquinas quedan offline hasta tu intervención  

---

Siguiente: [Patrocinadores y alianzas](../ecosistema/patrocinadores-y-alianzas.md)
