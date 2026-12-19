# Funcionamiento interno del sistema

Cripto Machine es un **simulador de granja ASIC** con economía validada en servidor. Detrás de la interfaz del juego existe un **proyecto secundario de minería cripto real** que ayuda a sostener el ecosistema MCM: captación de fondos, adquisición de capacidad física, operación en pool y retorno de liquidez al juego.

Este capítulo explica, en lenguaje claro, **cómo funciona ese motor interno** y qué papel tienen nuestros socios operativos.

---

## Visión general: ciclo de producción

![Ciclo de producción MCM](https://criptomachine.com/docs/gitbook/ecosistema/ciclo-produccion.png)

El modelo sigue un **ciclo circular** pensado para la sostenibilidad del juego:

| Fase | Qué ocurre | En el juego |
|------|------------|-------------|
| **1. Tesorería del juego** | Los depósitos y la actividad económica alimentan la reserva MCM | Banco, depósitos cripto, balance MCM |
| **2. Adquisición de hardware** | Parte de los fondos se destina a capacidad de minería física (equipos y hosting) | Lore de «máquinas» y producción |
| **3. Operación de minería** | El hashrate real trabaja en pool y genera criptoactivos | Producción MCM, recompensas, ciclo de energía |
| **4. Inyección de liquidez** | La rentabilidad obtenida vuelve a la tesorería del juego | Retiros, recompensas, sostenibilidad del pool MCM |

```
Jugadores → Tesorería MCM → Hardware + hosting → Pool 2Miners → Cripto generada → Refill MCM → Jugadores
```

El diagrama de este ciclo también aparece en las **pantallas de carga** del juego (tras elegir servidor).

---

## Proyecto secundario de minería

![Capas del ecosistema](https://criptomachine.com/docs/gitbook/ecosistema/capas-ecosistema.png)

El juego **no es solo una app aislada**: convive con una operación de minería cripto montada como **proyecto secundario** del ecosistema Cripto Machine.

- **Objetivo:** vincular actividad real de minería con la economía ficticia del protocolo MCM.
- **Alcance:** infraestructura física, pool de minería y conversión de rentabilidad hacia la tesorería del juego.
- **Separación:** la UI del juego (granja, ASIC, fusiones) es la capa de experiencia; el backend económico y la operación minera son la capa de sostenibilidad.

---

## Socios operativos

![Socios operativos: 2Miners, BitRiver y UltraMining](https://criptomachine.com/docs/gitbook/ecosistema/socios-operativos.png)

### 2Miners (pool de minería)

| Campo | Detalle |
|-------|---------|
| **Rol** | Pool de minería donde se concentra el hashrate del proyecto |
| **Función** | Distribución de recompensas de bloque, estadísticas de pool, estabilidad operativa |
| **En el ciclo** | Fase 3 — **operación de minería física** |

El hashrate gestionado en el marco del proyecto se mina a través del **pool 2Miners**, lo que permite monitorizar producción agregada y convertir la actividad minera en flujo económico real.

---

### BitRiver (hosting e infraestructura)

| Campo | Detalle |
|-------|---------|
| **Rol** | Proveedor de **hosting e infraestructura** para equipos de minería |
| **Función** | Energía, refrigeración, emplazamiento y operación de hardware en instalaciones industriales |
| **En el ciclo** | Fase 2 — **adquisición y operación de hardware** |

Los fondos captados en la tesorería del juego pueden destinarse, según planificación operativa, a **capacidad alojada en BitRiver**: equipos conectados, energía y mantenimiento en entorno datacenter.

---

### UltraMining (colaboración menor)

| Campo | Detalle |
|-------|---------|
| **Rol** | **Colaboración complementaria** en el ecosistema minero |
| **Función** | Apoyo puntual en operaciones, know-how o recursos según acuerdos vigentes |
| **En el ciclo** | Refuerzo transversal (consultoría, optimización, soporte) |

La participación de **UltraMining** es **menor** respecto a 2Miners y BitRiver, pero aporta flexibilidad y experiencia adicional al proyecto secundario.

---

## Qué ve el jugador vs. qué ocurre en backend

![Capa jugador vs capa interna](https://criptomachine.com/docs/gitbook/ecosistema/jugador-vs-backend.png)

| Jugador ve | Sistema interno |
|------------|-----------------|
| Compra una ASIC en la tienda | Descuento de MCM validado en servidor |
| Producción y reclamar recompensas | Cálculo de economía según reglas del protocolo |
| Depósito TRX / USDT / BTC | Entrada a tesorería vía NOWPayments |
| Retiro de MCM | Salida desde reservas auditadas |
| Pantalla de carga «Ciclo de producción» | Representación del flujo real tesorería → hardware → pool → refill |

El juego **no expone** dashboards de pool ni facturas de hosting: eso es gestión operativa. El jugador interactúa con **MCM**, energía, máquinas y marketplace; el puente con minería real ocurre en la capa de tesorería.

---

## Sostenibilidad y transparencia

- La economía del juego está **centralizada en servidor** (Firestore + Cloud Functions): no se puede alterar balance ni producción desde el cliente.
- Los depósitos y retiros pasan por **NOWPayments** con webhooks y registros de auditoría.
- El ciclo tesorería → hardware → pool → refill está diseñado para que la **liquidez MCM** tenga respaldo operativo, no solo inflación interna.

Los volúmenes exactos de hashrate, distribución de fondos y calendario de refill pueden variar según fase del proyecto y condiciones de mercado cripto.

---

## Preguntas frecuentes

**¿Estoy minando yo directamente con mi móvil?**  
No. Tu granja es simulación; la minería real es agregada a nivel del **proyecto secundario** (pool + hosting).

**¿Puedo elegir pool o hosting?**  
No desde el juego. La operación es gestionada por el equipo Cripto Machine con los socios indicados.

**¿El MCM es una criptomoneda on-chain?**  
MCM es la **moneda interna del juego**, auditada en servidor. Su valor dentro del ecosistema se relaciona con la economía del protocolo y la tesorería, no con un token público listado por defecto.

---

Anterior: [Patrocinadores y alianzas](patrocinadores-y-alianzas.md) · Siguiente: [Preguntas frecuentes](../faq/preguntas-frecuentes.md)
