# JN TV

## Qué incluye
- `public/index.html`: reproductor web responsive para Android móvil y Android TV.
- `public/admin.html`: panel exterior para publicar listas M3U.
- `public/intro.mp4`: intro original de 7.9 segundos suministrada.
- `public/jntv-icon.png`: icono JN TV creado a partir de la estética del video.
- `server.js`: servidor Node.js que guarda la lista publicada en `data.json`.

## Desplegar en Render
1. Sube esta carpeta a un repositorio GitHub.
2. En Render crea un servicio **Web Service** conectado al repositorio.
3. Build Command: `npm install` (no necesita dependencias).
4. Start Command: `npm start`.
5. En Environment agrega `ADMIN_KEY` con una contraseña larga propia.
6. En Render agrega un disco persistente y configura el servicio para guardar `data.json` en un disco si quieres conservar la lista tras reinicios/despliegues. Para un despliegue sencillo, el archivo se guarda en el directorio del servicio, pero el almacenamiento efímero de Render puede perderse.

## Direcciones
- App: `https://TU-SERVICIO.onrender.com/`
- Panel exterior: `https://TU-SERVICIO.onrender.com/admin.html`

## Dispositivos
La misma web se adapta a teléfonos Android y Android TV. En TV incluye foco visible y atajos básicos de mando. Esto todavía no es un APK nativo: para publicar APK/AAB se necesita empaquetar la web en un proyecto Android (por ejemplo, Capacitor/Android Studio) y compilarlo.

## MAC y KEY
Los navegadores no permiten leer la dirección MAC física. Por privacidad, la app genera un identificador virtual `JN-...` y una KEY local por instalación. No son una MAC real ni constituyen un sistema de activación seguro por sí solos.

## Formato de listas
El panel acepta archivos `.m3u`, `.m3u8` o `.txt` con contenido `#EXTM3U`, y también permite importar una URL pública. Usa únicamente listas y enlaces para los que tengas autorización.
