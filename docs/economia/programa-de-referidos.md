# Programa de referidos

## Enlace de referido

```
https://criptomachine.com?ref=TUNICKNAME
```

Compártelo desde Banco o panel de perfil. El nickname debe ser **único** y válido (`^[a-zA-Z0-9_]{3,16}$`).

## Recompensas para el referidor

| Evento del referido | Recompensa |
|---------------------|------------|
| Compra **1.ª máquina** (con tu código) | +1 punto + **3 cupones** |
| Completa **1.º depósito** cripto | **+2 cupones** |

Solo **una vez** por referido (flag `referralFirstMachineCouponRewardGranted`).

## Canjear puntos

| Concepto | Valor |
|----------|-------|
| Puntos por referido | 1 |
| Puntos para reclamar | **4** |
| Recompensa | **Spark-V1** gratis |

Callable: `claimReferralReward` — requiere espacio en granja.

## Reglas y límites

- No auto-referido (mismo nickname/UID)  
- Referidor debe existir en base de datos  
- Nickname duplicado → error  
- Rate limit en callables de economía  

## Visitar granja del referido

Puedes ver la granja pública de cualquier nickname (no solo referidos).

## Estrategia

1. Comparte enlace en redes con contexto (tutorial paso a paso)  
2. Cupones ayudan en días de nevada (energía ×2)  
3. 4 referidos activos = Spark extra sin coste  
4. Combina con contenido Instagram / GitBook para conversión  

---

Siguiente: [Meta Bot](../automatizacion/meta-bot.md)
