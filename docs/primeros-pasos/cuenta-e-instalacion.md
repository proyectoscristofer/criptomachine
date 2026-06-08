# Cuenta, registro e instalación

![Cripto Machine PWA](https://criptomachine.com/docs/gitbook/app-icon.png)


Instala **Cripto Machine** en tu móvil como app nativa (PWA).

## Crear cuenta

1. Abre **https://criptomachine.com**
2. Elige idioma (primera visita)
3. Elige modo de dispositivo: **tablet** (interfaz completa) o **smartphone** (interfaz compacta)
4. Inicia sesión con **correo electrónico** (Firebase Auth) o modo local en desarrollo
5. Completa tu **nickname** (3–16 caracteres: letras, números, guión bajo)

Tu nickname es público: otros jugadores pueden visitar tu granja y usarlo como código de referido.

{% hint style="info" %}
**Enlace directo:** [criptomachine.com](https://criptomachine.com) — el nickname que elijas será tu código de referido público.
{% endhint %}

## Instalación PWA (móvil)

En producción, el juego en móvil requiere instalarse como **PWA** (Progressive Web App):

| Paso | Acción |
|------|--------|
| 1 | Abre criptomachine.com en Chrome/Safari |
| 2 | Pulsa «Añadir a pantalla de inicio» / «Instalar app» |
| 3 | Abre el juego desde el icono instalado |

**Orientación:** el manifest está configurado para **landscape** (horizontal) en móvil.

### Excepciones

- **Escritorio:** juego permitido sin PWA (salvo `VITE_MOBILE_ONLY`)
- **Desarrollo:** bypass de puerta PWA con variables de entorno

## Código de referido al registrarte

Si llegas con enlace `?ref=NICKNAME`, al comprar tu **primera máquina** el referidor recibe:

- **+1 punto** de referidos
- **+3 cupones de energía**

El nickname del referidor se valida en servidor; no puedes referirte a ti mismo.

## Perfil y cuenta

| Campo | Descripción |
|-------|-------------|
| Nickname | Identificador público único |
| Balance MCM | Moneda principal |
| Cupones | Descuento 1:1 en coste energético |
| Puntos referidos | Acumulables; 4 puntos = Spark gratis |
| Espacios granja | 4 base + comprables |

## Primer tutorial

Tras registrarte, el juego guía por áreas:

1. **Banco** — balance y economía  
2. **Tienda** — primera compra  
3. **Granja** — energía y reclamar  
4. **Fusión** — evolucionar  
5. **Marketplace** — compraventa  

### Vista previa por pestaña

| Área | Captura |
|------|---------|
| Banco | ![Pestaña Banco](https://criptomachine.com/docs/gitbook/ui/tab-bank.png) |
| Tienda | ![Pestaña Tienda](https://criptomachine.com/docs/gitbook/ui/tab-shop.png) |
| Granja | ![Pestaña Granja](https://criptomachine.com/docs/gitbook/ui/tab-farm.png) |
| Fusión | ![Pestaña Fusión](https://criptomachine.com/docs/gitbook/ui/tab-fusion.png) |
| Marketplace | ![Pestaña Marketplace](https://criptomachine.com/docs/gitbook/ui/tab-marketplace.png) |

{% hint style="success" %}
**Tip:** empieza en **Tienda** comprando una **Spark-V1** (18 MCM), luego ve a **Granja** → **Pagar energía** → **Reclamar**.
{% endhint %}

---

Siguiente: [Navegación e interfaz del juego](navegacion-del-juego.md)
