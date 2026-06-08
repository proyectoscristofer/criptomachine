# Desastres naturales

Los **desastres naturales** son eventos que alteran las condiciones de tu granja. Forman parte del lore de riesgo operativo del protocolo MCM.

> **Estado actual:** La lógica completa está implementada en cliente/modo desarrollo. En **producción** el scheduler global puede no estar activo aún. Los efectos descritos son los definidos en el código del juego.

## Tipos de desastre

### Nevada (Blizzard)

| Efecto | Detalle |
|--------|---------|
| Congelación | Máquinas **activas** pasan a offline con flag `disasterPaused` |
| Re-congelación | Cada **8 horas** vuelve a congelar activas |
| Energía | Coste × **2** (`BLIZZARD_ENERGY_MULTIPLIER`) |
| Recuperación | **Reanudar minería** tras pagar energía |

### Tormenta eléctrica (Storm)

| Efecto | Detalle |
|--------|---------|
| Producción | **−50 %** (`STORM_PRODUCTION_MULTIPLIER = 0.5`) |
| Durabilidad | Sin cambio directo |

### Tormenta de arena (Sandstorm)

| Efecto al activar | Durabilidad → **20 %** del máximo (equipos encendidos) |
| Efecto periódico | Cada **3 h** fuerza **mantenimiento** en equipos minando |
| Recuperación | Reparar repetidamente |

### Tornado

| Efecto | Detalle |
|--------|---------|
| Instantáneo | **−30 %** durabilidad en equipos activos/mantenimiento |
| Consecuencia | Puede forzar mantenimiento si durabilidad < 5 |

## Tabla comparativa

| Desastre | Producción | Energía | Durabilidad | Frecuencia |
|----------|------------|---------|-------------|------------|
| Nevada | Pausa (offline) | ×2 | — | Re-freeze 8 h |
| Tormenta | −50 % | Normal | — | Continuo |
| Arena | Normal | Normal | 20 % + repair 3 h | Periódico |
| Tornado | Normal | Normal | −30 % instant | Una vez |

## Cómo proteger tu granja

1. **Reserva de cupones** para nevadas (doble energía)  
2. **Repara pronto** tras tormenta de arena o tornado  
3. **Meta Bot** puede reanudar y reparar en tu ausencia  
4. **No ignores** máquinas en `disasterPaused`: requieren reanudación manual o bot  

## Desactivar (modo desarrollo)

En entorno dev puede existir opción de desactivar el desastre activo para pruebas.

---

Siguiente: [Espacios de granja y visitas](espacios-y-visitas.md)
