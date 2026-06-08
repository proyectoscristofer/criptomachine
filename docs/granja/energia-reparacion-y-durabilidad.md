# Energía, reparación y durabilidad

## Energía

### Coste
Cada máquina tiene un **coste energético diario** según su tier (escala con evolución). El coste de series de entrada se ajusta al precio de compra.

### Pago
- Cubre **24 horas** de operación  
- **Cupones** se aplican primero (1 cupón = 1 MCM de descuento)  
- El resto se descuenta del balance MCM  

### Multiplicadores
- **Nevada (blizzard):** energía × **2** mientras dura el evento  
- Tormenta eléctrica: no altera energía, solo producción  

## Reparación

| Concepto | Valor |
|----------|-------|
| Coste | **1 día de producción** del tier actual |
| Cuándo | Durabilidad < 5 (mantenimiento) o estado broken |
| Efecto colateral | −5 % beneficio neto acumulado; −5 % durabilidad máxima |

### Sprite sucio
Cuando faltan **≤2 días** para necesitar reparación, la máquina muestra sprite **dirty** (visual de desgaste).

## Durabilidad

| Parámetro | Valor |
|-----------|-------|
| Máximo inicial | 100 |
| Desgaste por reclamación | ~100/7 por ciclo |
| Ciclo reparación | 7 días (referencia diseño) |
| Umbral mantenimiento | < 5 |

## Reactivar máquina offline

Si una máquina está **offline** solo por falta de energía:

1. Paga energía → vuelve a **active**  
2. Si fue congelada por **nevada** (`disasterPaused`), usa **Reanudar minería** tras pagar  

## Fórmulas de beneficio neto (tier entrada)

```
neto_diario ≈ precio_compra / 35 días
producción = f(neto, energía, reparación)
reparación = producción (1 día)
```

Constantes: `ENTRY_TIER_PAYBACK_DAYS = 35`, `REPAIR_CYCLE_DAYS = 7`.

## Consejos operativos

1. Paga energía **antes** de que expire el prepago  
2. Repara antes de que la durabilidad caiga en picado  
3. Usa **cupones** en días de alto coste (nevada ×2)  
4. Meta Bot automatiza si no puedes entrar cada 24 h  

---

Siguiente: [Desastres naturales](desastres-naturales.md)
