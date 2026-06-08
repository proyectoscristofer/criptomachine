# Evolución, fusión y combinaciones

## Regla fundamental

Para evolucionar necesitas:

1. **2 máquinas activas del mismo tier** (misma serie y mismo V)  
2. **MCM** suficiente (coste de fusión)  
3. **10 fragmentos** del paso correspondiente (validado en cliente; ver nota servidor)  
4. **Espacio:** el resultado ocupa 1 slot (se consumen 2, aparece 1)

## Fórmula de producción

```
producción_nueva = 1.05 × (2 × producción_anterior)
                 = 2.1 × producción_anterior
```

La **energía** escala igual que la producción. La **reparación** = 1 día de producción del tier nuevo.

## Coste de fusión en MCM

```
coste_fusión = 50 % × producción_diaria_tier_nuevo
```

Constante: `EVOLUTION_FUSE_COST_RATE = 0.5`

## Precio de catálogo por tier

```
precio_tier_n = precio_base × 1.2^n
```

Constante: `EVOLUTION_COST_MULTIPLIER = 1.2`

## Mapa de combinaciones (ejemplos)

### SPARK
```
V1 + V1 → V2
V2 + V2 → V3
V3 + V3 → V4
V4 + V4 → V5 (máximo)
```

### ANDROMEDA
```
V0 + V0 → V1
V1 + V1 → V2
…
V4 + V4 → V5
```

### Todas las series
Misma lógica: `getEvolutionTarget(tier)` en configuración de serie.

## Fragmentos requeridos

| Fusión hacia | Fragmento ID |
|--------------|--------------|
| Spark V2 | `spark-evo-1` |
| Spark V3 | `spark-evo-2` |
| … | … |
| Genesis V5 | `genesisprime-evo-5` |

**Cantidad:** 10 por fusión (`FRAGMENTS_REQUIRED_FOR_EVOLUTION`)

> **Nota servidor:** `fuseMachines` en Cloud Functions valida balance y máquinas; el **consumo de fragmentos en servidor** puede estar pendiente de despliegue. El cliente y modo dev sí lo exigen.

## Combinaciones inválidas

| Intento | Resultado |
|---------|-----------|
| 2 tiers distintos | Rechazado |
| 2 series distintas | Rechazado |
| 1 sola máquina | Rechazado |
| Máquina offline/rota | Rechazado (deben estar activas) |
| Tier máximo (V5) | No evoluciona más |

## Estrategia

1. **Compra 2× tier entrada** → fusiona pronto para saltar producción  
2. **Farmea fragmentos** con cajas antes de fusiones altas  
3. **Calcula coste fusión** vs comprar otra unidad en marketplace  
4. Tras fusionar, **enfriamiento venta sistema:** 24 h antes de revender al sistema  

## Legacy → moderno

| Legacy | Fusión normalizada |
|--------|-------------------|
| AntMiner-Alpha | Andromeda-V0 |
| WhatsMiner-Beta | Nebula-V1 |

---

Siguiente: [Fragmentos y cajas sorpresa](fragmentos-y-cajas-sorpresa.md)
