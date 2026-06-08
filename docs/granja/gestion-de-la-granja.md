# Gestión de la granja

<figure><img src="https://criptomachine.com/docs/gitbook/ui/tab-farm.png" alt="Pestaña Granja"><figcaption>La **Granja** con ASIC activas, slots libres y barra de acciones (reclamar / energía).</figcaption></figure>

La **granja** es el centro operativo de Cripto Machine. Aquí vives el ciclo diario de minería.

## Estados de una máquina

| Estado | Descripción | Acción típica |
|--------|-------------|---------------|
| **active** | Minando; energía prepagada | Reclamar MCM |
| **offline** | Sin energía prepagada | Pagar energía |
| **maintenance** | Durabilidad crítica (< 5) | Reparar |
| **broken** | Avería grave | Reparar (coste = 1 día producción) |

## Ciclo de recompensa (24 h)

- El **hash / MCM** se acumula en cada máquina activa  
- Pulsa **Reclamar** para transferirlo a tu balance  
- Cada reclamación consume **durabilidad** (~14.29 puntos; ciclo de reparación = 7 días)

## Ciclo de energía (24 h)

- Cada pago de energía cubre **24 horas** por máquina seleccionada  
- Sin energía → la máquina pasa a **offline** y deja de producir  
- Puedes seleccionar varias máquinas y pagar en lote  

## Selección múltiple

En Granja puedes marcar varias ASIC para:

- Pagar energía conjunta  
- Reclamar en batch  
- Operaciones masivas  

## Meta Bot

Si tienes Meta Bot activo, el servidor puede automatizar (ver capítulo Meta Bot):

1. Reanudar equipos congelados por desastre  
2. Reparar mantenimiento  
3. Pagar energía (cupones primero)  
4. Reclamar recompensas  
5. Cobrar comisión de servicio (5 % producción activa)

## Visitar otras granjas

Panel **Visitar granja** en la pestaña Granja:

- Introduce el **nickname** del jugador  
- Ves su granja en **solo lectura** (máquinas, stats, Meta Bot)  
- No se muestra balance, email ni datos privados  

## Capacidad de espacios

- **4 espacios** iniciales  
- Espacios extra comprables (precio exponencial: 10 × 2^n MCM)  
- Sin espacio libre no puedes comprar ni recibir máquinas  

---

Siguiente: [Energía, reparación y durabilidad](energia-reparacion-y-durabilidad.md)
