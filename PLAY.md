# Cómo jugar Meta Crypto Machine

## 1. Configurar Firebase (una sola vez)

1. Crea un proyecto en [Firebase Console](https://console.firebase.google.com).
2. Activa **Authentication** → **Correo/Contraseña** y **Google**.
3. Crea **Firestore** en modo producción.
4. En Project Settings → Web app, copia las credenciales a `.env.local` (usa `.env.example` como plantilla).
5. Instala Firebase CLI: `npm install -g firebase-tools`
6. `firebase login` y enlaza el proyecto: `firebase use --add`

## 2. Desplegar backend

```bash
cd functions
npm install
npm run build
cd ..
firebase deploy --only functions,firestore:rules
```

Debes ver 7 funciones: `buyAsic`, `repairAsic`, `payEnergy`, `claimRewards`, `initializeUser`, `claimWelcomeBonus`, `fuseMachines`.

## 3. Ejecutar el juego en local

```bash
npm install
npm run dev
```

Abre http://localhost:5173 — el juego funciona en **PC y móvil** (en móvil sigue recomendándose instalar la PWA).

### Simulador de pantalla móvil (opcional, desactivado por defecto)

1. En `.env.local`: `VITE_DEV_MOBILE_SIMULATOR=true`
2. `npm run dev` y pulsa **📱 Abrir vista móvil horizontal** (o `VITE_MOBILE_PREVIEW=true` para abrirlo al arrancar).
3. Elige dispositivo; el iframe usa el viewport real (p. ej. iPhone 15 → 844×390px).

Sin esa variable no verás barra ni iframe del simulador.

## 4. Abrir en Nox Player (emulador Android)

### Opción A — Publicada en Firebase (más fácil)

1. En Nox, abre **Chrome**.
2. Ve a: **https://criptomachine.com**
3. Gira Nox a **horizontal** (botón de rotación en la barra lateral).
4. Menú ⋮ → **Instalar aplicación** (o «Añadir a pantalla de inicio»).
5. Abre el juego desde el **icono** en el escritorio de Nox.

### Opción B — Desarrollo en tu PC (`npm run dev`)

1. En el PC, en la carpeta del proyecto:
   ```bash
   npm run dev:nox
   ```
2. En la terminal verás algo como `Network: http://192.168.x.x:5173/` — copia esa IP.
   O ejecuta: `npm run lan:url`
3. En Nox → Chrome → pega `http://192.168.x.x:5173` (la IP de tu PC, no `localhost`).
4. Si no carga: permite el puerto **5173** en el **Firewall de Windows** para Node/Vite.

`localhost` dentro de Nox **no** es tu PC; siempre usa la IP de la red (ej. `192.168.1.50`).

## 5. Instalar el juego en Android e iOS

**Enlace oficial:** https://criptomachine.com

El juego es una **PWA** (aplicación web instalable). Debes añadirla al inicio del teléfono **una sola vez**. Después ábrela **desde el icono**, no desde el navegador, y juega con el dispositivo en **horizontal**.

---

### Android (recomendado: Google Chrome)

| Paso | Qué hacer |
|------|-----------|
| 1 | Abre **Chrome** (no Firefox ni el navegador del fabricante si da problemas). |
| 2 | Escribe o pega: `https://criptomachine.com` |
| 3 | Espera a que cargue la pantalla **«Instala el juego»** (o el menú de Chrome). |
| 4 | Toca **⋮** (menú arriba a la derecha) → **Instalar aplicación** o **Añadir a pantalla de inicio**. |
| 5 | Si aparece el botón **«Instalar ahora»** en la página, también puedes usarlo. |
| 6 | Confirma el nombre **Cripto Machine** y pulsa **Instalar**. |
| 7 | Busca el icono en tu escritorio o cajón de apps y ábrelo desde ahí. |
| 8 | Gira el teléfono en **modo horizontal** (apaisado). |

**Samsung / Xiaomi / otros:** si no ves «Instalar», prueba Chrome → menú → **Añadir a pantalla de inicio**.

---

### iPhone y iPad (solo Safari)

Apple **no permite** instalar PWAs desde Chrome en iOS. Debes usar **Safari**.

| Paso | Qué hacer |
|------|-----------|
| 1 | Abre **Safari** (si estás en Chrome, copia el enlace y pégalo en Safari). |
| 2 | Ve a: `https://criptomachine.com` |
| 3 | Toca **Compartir** (icono de cuadrado con flecha hacia arriba, abajo en la pantalla). |
| 4 | Baja en el menú y elige **Añadir a pantalla de inicio**. |
| 5 | Opcional: edita el nombre a **Cripto Machine** y pulsa **Añadir**. |
| 6 | En el inicio del iPhone aparecerá un icono; ábrelo desde ahí. |
| 7 | Gira el dispositivo en **horizontal** para jugar. |

**iPad:** mismos pasos en Safari. Puedes fijar el icono en la pantalla de inicio o en el dock.

---

### Después de instalar

- **Entra siempre desde el icono** de la app, no desde una pestaña del navegador.
- El juego pide **orientación horizontal**; si ves «Gira tu dispositivo», rota el teléfono.
- La primera vez puede pedir **iniciar sesión** (correo, Google o modo local).

---

### Problemas frecuentes

**No aparece «Instalar aplicación» (Android)**  
- Usa Chrome actualizado.  
- Recarga la página (F5 o tirar hacia abajo).  
- Chrome → ⋮ → **Información del sitio** → **Borrar datos** → vuelve a entrar al enlace.  
- Comprueba que tienes espacio libre en el teléfono.

**En iPhone no sale «Añadir a pantalla de inicio»**  
- Confirma que estás en **Safari**, no en Chrome.  
- El botón Compartir está en la **barra inferior** (iPhone) o superior (iPad antiguo).

**Al instalar sale otro nombre (p. ej. «Technology Agenda»)**  
- Es una instalación antigua o caché del navegador.  
- Desinstala el icono viejo del inicio.  
- Borra datos del sitio en Chrome/Safari.  
- Vuelve a instalar desde `https://criptomachine.com`.

**Instalé pero sigo viendo la pantalla de «Instala el juego»**  
- Cierra Chrome/Safari por completo.  
- Abre solo desde el **icono** en el inicio.  
- Si persiste: desinstala el icono, borra datos del sitio e instala de nuevo.

**Google no inicia sesión en móvil**  
- En Firebase → **Authentication → Dominios autorizados**, añade:  
  `criptomachine.com`, `studio-504420323-4ac72.web.app` y `studio-504420323-4ac72.firebaseapp.com`.  
- En móvil, Google usa redirección (no ventana emergente).

---

### Jugar en PC (sin instalar)

En escritorio puedes abrir el enlace en el navegador sin instalar. Para exigir solo móvil: `VITE_MOBILE_ONLY=true` en `.env.local` y vuelve a compilar.

## 6. Flujo de juego

1. **Registrarse** con correo y contraseña, o **iniciar sesión** con Google.
2. **Banco** → Reclamar bono de bienvenida (+200 MCM).
3. **Tienda** → Comprar AntMiner-Alpha (150 MCM).
4. **Granja** → Reclamar recompensas (cada 24 h por máquina).
5. **Granja** → Pagar energía cuando quieras (cupones primero).
6. Compra una segunda máquina igual → **Fusión** para nivel 2.
7. Si durabilidad &lt; 5 % → estado mantenimiento → **Reparar**.

## 7. Referidos

Comparte: `https://criptomachine.com?ref=TU_NICKNAME`

(Tu nickname es el apodo que elegiste al completar el perfil, p. ej. `https://criptomachine.com?ref=CryptoKing`)

Si un amigo compra su primera máquina con ese enlace, recibes 2 cupones de energía.

## 8. Emuladores (opcional, sin desplegar)

```bash
firebase emulators:start
```

En `src/config/firebase.ts` puedes conectar a emuladores con `connectFunctionsEmulator` y `connectFirestoreEmulator` si desarrollas sin cloud.

## Próximos pasos del producto

- Pagos reales (Stripe) en lugar del bono de bienvenida
- Panel de administración
- Hosting en Firebase Hosting: `npm run build` + `firebase deploy --only hosting`
