# Manual oficial de Cripto Machine

**Versión del manual:** 1.0  
**Juego:** [Cripto Machine](https://criptomachine.com)  
**Última revisión:** junio 2026

---

## ¿Qué es Cripto Machine?

**Cripto Machine** es un juego de estrategia y gestión de granjas mineras ASIC en la nube. Compras máquinas, pagas energía, reparas equipos, evolucionas tiers, operas en el marketplace y gestionas una economía real basada en **MCM** (Meta Crypto Machine).

Todas las operaciones que afectan al balance, a la granja o al marketplace se validan en **servidor** mediante Cloud Functions de Firebase. El cliente muestra el estado; no puede alterar la economía directamente.

---

## A quién va dirigido este manual

| Perfil | Secciones recomendadas |
|--------|------------------------|
| Jugador nuevo | Primeros pasos → Granja → Máquinas (Spark) → Economía |
| Jugador intermedio | Evolución/fusión, cajas, marketplace, referidos |
| Jugador avanzado | Tabla de stats, Meta Bot, desastres, seguridad |
| Community / lore | Historia del universo, patrocinadores |

---

## Convenciones

| Símbolo | Significado |
|---------|-------------|
| **MCM** | Moneda del juego. Peg 1 MCM = 1 USD en depósitos/retiros |
| **Tier / V** | Nivel de evolución dentro de una serie (V1…V5, Andromeda incluye V0) |
| **Gen** | Generación de serie (0 = Spark … 5 = Genesis-Prime) |
| **ROI** | Retorno de inversión en días según beneficio neto diario del tier de entrada |

---

## Estructura del manual

Este manual está organizado por **categorías** para publicarse en GitBook:

1. **Introducción** — Lore e historia del protocolo MCM  
2. **Primeros pasos** — Registro, PWA, interfaz  
3. **La granja** — Ciclo diario, energía, desastres  
4. **Máquinas** — Series, stats, fusión, cajas  
5. **Economía** — Banco, crypto, marketplace, referidos  
6. **Automatización** — Meta Bot  
7. **Ecosistema** — Patrocinadores y alianzas  
8. **Referencia técnica** — Seguridad y servidor  
9. **Apéndices** — FAQ y glosario

---

**English manual:** [docs/en/](../en/README.md) · [LANGUAGES.md](../LANGUAGES.md)

---

> **Nota:** Algunas mecánicas descritas (desastres naturales en producción, consumo de fragmentos en fusión servidor) pueden estar en fase de despliegue. Cada capítulo indica el estado cuando aplica.
