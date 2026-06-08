# Fragmentos y cajas sorpresa

## Fragmentos de evolución

Cada serie tiene **5 tipos** de fragmento (pasos 1–5):

```
{serie}-evo-{1|2|3|4|5}
```

Ejemplos: `spark-evo-1`, `andromeda-evo-3`, `genesisprime-evo-5`

### Uso
- **10 fragmentos** del paso correcto para fusionar al siguiente tier  
- Se almacenan en tu perfil (`user.fragments`)  

## Cajas sorpresa

Compra en **Tienda → Cajas sorpresa**. Cada caja suelta **3 fragmentos** aleatorios de su serie.

### Catálogo

| Caja | Precio MCM | Pesos evo 1→5 |
|------|------------|---------------|
| Caja SPARK | 1 | 40, 28, 18, 10, 4 |
| Caja ANDROMEDA | 1.5 | 38, 28, 18, 11, 5 |
| Caja NEBULA | 2.5 | 35, 27, 20, 12, 6 |
| Caja TITAN-GRID | 4 | 34, 26, 21, 13, 6 |
| Caja VOID-RUNNER | 6 | 32, 25, 22, 14, 7 |
| Caja GENESIS-PRIME | 9 | 30, 24, 23, 15, 8 |

Mayor peso = fragmento **más común**. Evo-5 es el más raro.

### Compra en lote

Cantidades permitidas: **1, 3, 5, 10** cajas por transacción.

### Flujo
1. Elige serie y cantidad  
2. Se descuenta MCM  
3. Modal muestra los 3×N fragmentos obtenidos  
4. Inventario actualizado en servidor  

## Probabilidad (concepto)

Para SPARK evo-1: `40 / (40+28+18+10+4) ≈ 40 %` por slot de fragmento.

Cada tirada es independiente; abrir 10 cajas ≠ garantía de evo-5.

## Callable

`buySurpriseBox` — rate limit ~30/min.

## Consejos

1. Compra cajas de la **serie que estás evolucionando**  
2. Acumula **≥10** antes de fusionar  
3. Genesis es la caja más cara pero alimenta la serie final  
4. Bulk ×10 para eventos de tienda o rebalanceo de inventario  

---

Siguiente: [MCM, banco y cupones](../economia/mcm-banco-y-cupones.md)
