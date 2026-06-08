# Espacios de granja y visitas

## Espacios de granja

Cada máquina ocupa **1 espacio**. Sin espacio libre no puedes:

- Comprar en tienda  
- Recibir recompensa de referidos (Spark)  
- Comprar en marketplace  
- Recibir transferencias  

### Capacidad base

| Concepto | Valor |
|----------|-------|
| Espacios iniciales | **4** |
| Compra adicional | Callable `purchaseFarmSlot` |

### Precio del siguiente espacio

```
precio = 10 × 2^(espacios_extra_ya_comprados) MCM
```

Ejemplos:

| Espacio extra # | Precio MCM |
|-----------------|------------|
| 1.º | 10 |
| 2.º | 20 |
| 3.º | 40 |
| 4.º | 80 |
| 5.º | 160 |

## Visitar granjas (nickname)

Función **Visitar granja** en pestaña Granja:

### Qué puedes ver (público)
- Nickname del jugador  
- Máquinas: tipo, tier, estado, durabilidad, producción, energía  
- Capacidad de espacios usados  
- Meta Bot activo/inactivo  
- Totales de producción y energía  

### Qué NO se expone
- Email, UID, balance MCM  
- Cupones, fragmentos, retiros  
- Cuentas bloqueadas (respuesta genérica)  

### Búsqueda
- Case-insensitive por nickname  
- Rate limit: ~30 búsquedas/minuto  

## Transferencia entre jugadores

Puedes transferir una ASIC a otro usuario (callable `transferAsic`):

- Comisión: **10 %** del precio de catálogo  
- Requiere espacio libre en destino  

---

Siguiente: [Catálogo de series](../maquinas/catalogo-de-series.md)
