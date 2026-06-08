# Marketplace entre jugadores

El **Marketplace** permite comprar y vender ASIC **entre jugadores** con el mismo formato visual que la Tienda.

## Publicar venta (listar)

1. Elige máquina de tu granja  
2. La máquina **sale de la granja** hasta vender o cancelar  
3. Indica precio dentro del **rango sugerido**  

### Precio sugerido (servidor)

```
base = precio_catálogo × (0.55 + condición×0.25) + min(ganado×0.08, catálogo×0.35)
mínimo = 0.5 × sugerido
máximo = 2.5 × sugerido
```

`condición` refleja desgaste/estado del equipo.

## Comprar listing

- Pagas MCM al vendedor (servidor)  
- La máquina entra en tu granja (requiere espacio)  
- Se registra en historial (compra/venta)  

## Venta al sistema (buyback)

Vende directamente al protocolo sin esperar comprador:

| Parámetro | Valor |
|-----------|-------|
| Descuento base | 30 % sobre valor calculado |
| Tope catálogo | 85 % del precio de catálogo |
| Cooldown | 24 h tras compra/fusión antes de revender |

## Cancelar publicación

Recuperas la máquina en tu granja sin coste adicional.

## Transferencia directa

`transferAsic` — envía a otro UID/nickname con comisión **10 %** catálogo.

## Comisiones marketplace (listado)

Al publicar puede aplicarse comisión del **fee %** del precio catálogo (ver UI al listar).

## Consejos

1. Compara **ROI** y tier antes de comprar usado  
2. Listar tras evolucionar puede capturar prima de tier  
3. Revisa **cooldown** antes de flip al sistema  
4. Historial te ayuda a auditar flujos  

---

Siguiente: [Programa de referidos](programa-de-referidos.md)
