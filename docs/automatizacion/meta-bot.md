# Meta Bot

![Meta Bot](https://criptomachine.com/docs/gitbook/meta-bot.png)


El **Meta Bot** — operador autónomo licenciado por MCM Ultima.

El **Meta Bot** automatiza tareas diarias de granja a cambio de una comisión.

{% hint style="success" %}
**Activación gratuita:** compra a **0 MCM**, licencia permanente. Ideal para granjas con 5+ ASIC activas.
{% endhint %}

## Activación

| Concepto | Valor |
|----------|-------|
| Coste de compra | **0 MCM** (activación gratuita) |
| Interruptor | Activar/desactivar en la Granja |

## Comisión diaria

```
comisión = 5% × producción diaria total de máquinas activas
```

Se descuenta del balance tras ejecutar el ciclo.

## Orden de operaciones (cada 24 h)

1. **Reanudar** máquinas congeladas por un desastre  
2. **Reparar** equipos en mantenimiento  
3. **Pagar energía** (cupones primero, luego MCM)  
4. **Reclamar** recompensas acumuladas  
5. **Cobrar** la comisión del servicio  

## Cuándo tiene sentido

| Situación | Recomendación |
|-----------|---------------|
| Granja pequeña (1–4 ASIC) | Manual suele bastar |
| Granja mediana/grande | El bot evita perder ciclos |
| Ventisca activa | El bot reanuda tras pagar energía |
| Poca liquidez MCM | Desactiva el bot (comisión 5%) |

## Limitaciones

- No compra máquinas ni evoluciona por sí solo  
- No opera el marketplace  
- Requiere balance/cupones para energía y reparaciones  
- Si falla el pago de energía, las máquinas quedan offline hasta que intervengas  

---

Siguiente: [Patrocinadores y alianzas del protocolo MCM](../ecosistema/patrocinadores-y-alianzas.md)
