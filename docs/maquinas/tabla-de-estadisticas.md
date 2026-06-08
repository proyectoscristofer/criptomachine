# Tabla completa de estadísticas

Valores calculados por el motor de balance (`machineBalance.ts`). **Producción** y **reparación** en MCM/día; **energía** en MCM/día.

## SPARK

| Tier | Precio | Prod/d | Energía/d | Reparación |
|------|--------|--------|-----------|------------|
| V1 | 18 | 1.13 | 0.461 | 1.13 |
| V2 | 22 | 2.37 | 0.968 | 2.37 |
| V3 | 26 | 4.98 | 2.033 | 4.98 |
| V4 | 31 | 10.46 | 4.269 | 10.46 |
| V5 | 37 | 21.97 | 8.965 | 21.97 |

## ANDROMEDA

| Tier | Precio | Prod/d | Energía/d | Reparación |
|------|--------|--------|-----------|------------|
| V0 | 50 | 3.16 | 1.28 | 3.16 |
| V1 | 60 | 6.64 | 2.688 | 6.64 |
| V2 | 72 | 13.94 | 5.645 | 13.94 |
| V3 | 86 | 29.27 | 11.855 | 29.27 |
| V4 | 104 | 61.47 | 24.896 | 61.47 |
| V5 | 124 | 129.09 | 52.282 | 129.09 |

## NEBULA

| Tier | Precio | Prod/d | Energía/d | Reparación |
|------|--------|--------|-----------|------------|
| V1 | 95 | 4.66 | 1.28 | 4.66 |
| V2 | 114 | 9.79 | 2.688 | 9.79 |
| V3 | 137 | 20.56 | 5.645 | 20.56 |
| V4 | 164 | 43.18 | 11.855 | 43.18 |
| V5 | 197 | 90.68 | 24.896 | 90.68 |

## TITAN-GRID

| Tier | Precio | Prod/d | Energía/d | Reparación |
|------|--------|--------|-----------|------------|
| V1 | 150 | 9.49 | 3.84 | 9.49 |
| V2 | 180 | 19.93 | 8.064 | 19.93 |
| V3 | 216 | 41.85 | 16.934 | 41.85 |
| V4 | 259 | 87.89 | 35.561 | 87.89 |
| V5 | 311 | 184.57 | 74.678 | 184.57 |

## VOID-RUNNER

| Tier | Precio | Prod/d | Energía/d | Reparación |
|------|--------|--------|-----------|------------|
| V1 | 220 | 11.82 | 3.84 | 11.82 |
| V2 | 264 | 24.82 | 8.064 | 24.82 |
| V3 | 317 | 52.12 | 16.934 | 52.12 |
| V4 | 380 | 109.45 | 35.561 | 109.45 |
| V5 | 456 | 229.85 | 74.678 | 229.85 |

## GENESIS-PRIME

| Tier | Precio | Prod/d | Energía/d | Reparación |
|------|--------|--------|-----------|------------|
| V1 | 300 | 17.47 | 6.40 | 17.47 |
| V2 | 360 | 36.69 | 13.44 | 36.69 |
| V3 | 432 | 77.05 | 28.224 | 77.05 |
| V4 | 518 | 161.81 | 59.27 | 161.81 |
| V5 | 622 | 339.80 | 124.467 | 339.80 |

## Cómo leer la tabla

```
beneficio_neto ≈ producción − energía − (reparación / 7)
ROI_entrada ≈ precio_tier1 / beneficio_neto_tier1 ≈ 35 días
```

Los tiers superiores se calculan por evolución (+5 % vs suma de 2 anteriores), no por ROI fijo.

---

Siguiente: [Evolución, fusión y combinaciones](evolucion-fusion-y-combinaciones.md)
