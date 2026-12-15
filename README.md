# Moñito

Un árbol en 3D donde tus amigos te dejan regalos con una carta dentro. Solo tú puedes abrirlos, y solo el 25 de diciembre.

## Lo que lo hace distinto
- **Música de fondo.** «Noche de paz» (dominio público) tocada como caja de música con un colchón cálido, generada en el navegador sin archivos de audio. Empieza con el primer toque, baja de volumen mientras lees una carta y se apaga con el botón de sonido.
- **Se abren en Navidad, ni un día antes.** Todos los árboles se abren el 25 de diciembre en la zona horaria del dueño. No hay forma de abrirlos antes: la base de datos no entrega las cartas ni deja marcarlas como abiertas hasta ese día, aunque alguien manipule la página.
- **Tu Navidad, desenvuelta.** Cuando el dueño abre su último regalo aparece un resumen en pantallas tipo historia: cuántos regalos y personas, cuántas palabras le escribieron, quién llegó primero, la carta más larga, la palabra que más se repitió, los colores de su árbol y la lista de gracias. Cada pantalla se ve sobre tu árbol 3D con su propia toma de cámara; las cajas y los nombres se pueden tocar para ver su regalo en el árbol. Al final genera una tarjeta vertical (1080×1920) con una foto de tu árbol, para compartir o descargar. Antes de abrir todo, no existe.
- **Tu árbol, a tu gusto.** Al crearlo eliges forma (clásico, esbelto, frondoso o de pastel), color, punta (estrella, moño, corazón o luna), luces y cielo. Puedes cambiarlo después con "Personalizar mi árbol".
- **Crece con cada regalo.** Empieza pelón y chiquito. Cada regalo le cuelga un adorno con el color y acabado de su caja. A los 3 regalos se encienden las luces, a los 5 aparece la guirnalda dorada, a los 8 se ilumina la punta y a los 12 alcanza su tamaño completo.
- **Moñito, la mascota.** Un moño con ojos que saluda, te avisa cuántos regalos nuevos llegaron, festeja cada etapa y dice algo si lo tocas.
- **Papel picado** colgado alrededor de la isla y sonidos propios.
- **Video para historias.** El dueño genera un video vertical de 12 segundos (720×1280) con su árbol, cuántas personas le dejaron regalo y la invitación a hacer el suyo. Se descarga o se comparte directo en el celular. Sale en MP4 donde el navegador lo permite (Safari, Chrome reciente) y en WebM en los demás.

## Qué hay aquí

| Archivo | Para qué sirve |
|---|---|
| `index.html` | La página: estructura y estilos |
| `js/scene.js` | La escena 3D (Three.js): árbol, nieve, luces, regalos y animaciones |
| `js/app.js` | La lógica: crear árbol, dejar regalo, abrirlo, sonidos y datos |
| `config.js` | La dirección y la clave pública de tu base de datos |
| `supabase/schema.sql` | Tablas y funciones de la base de datos, con la seguridad incluida |

No hay nada que compilar. Son archivos estáticos. Three.js (el 3D), las fuentes Bricolage Grotesque (títulos e interfaz), Newsreader (cartas) y Fraunces (solo el logo), y GSAP 3.13 con sus plugins SplitText, ScrambleText, DrawSVG y CustomWiggle (las animaciones) se cargan desde jsDelivr. Todos son gratis, también para uso comercial.

En celulares se apagan solos el desenfoque de fondo y la aberración cromática para cuidar la batería. Si la persona tiene activado "reducir movimiento", no hay intro de cámara, sacudidas ni ondas.

Para probarlo en tu computadora necesitas un servidor local (los módulos de JavaScript no funcionan abriendo el archivo con doble clic). Por ejemplo, desde la carpeta `monito`:

```bash
python3 -m http.server 8000
```

y abre http://localhost:8000.

## Publicarlo (unos 10 minutos, gratis)

### 1. Base de datos en Supabase
1. Crea una cuenta en https://supabase.com y un proyecto nuevo (el plan gratuito alcanza).
2. Entra a **SQL Editor → New query**, pega todo `supabase/schema.sql` y dale **Run**. Puedes volver a correrlo cuando lo actualices: no borra datos. Si ya lo habías corrido antes, vuelve a correrlo: agrega el diseño del árbol y pasa al 25 de diciembre los árboles que tenían otra fecha.
3. Ve a **Project Settings → API** y copia:
   - **Project URL** (algo como `https://abcd1234.supabase.co`)
   - la clave **publishable** (o **anon public** en proyectos antiguos). Nunca uses la `service_role` / `secret`.
4. Pega los dos valores en `config.js`.

### 2. Subir el sitio
Cualquier hosting estático sirve. Lo más fácil:
- **Netlify**: entra a https://app.netlify.com/drop y arrastra la carpeta `monito`.
- **Vercel** o **Cloudflare Pages**: crea un proyecto nuevo y sube la carpeta (no tiene comando de build).

Después puedes conectar tu propio dominio desde el panel del hosting.

### 3. Probar
Abre el sitio, crea un árbol con la fecha de hoy, abre el enlace de amigo en otro navegador o en modo incógnito, deja un regalo y vuelve como dueño para abrirlo.

## Cómo funciona la seguridad
- Nadie lee ni escribe las tablas directamente: todo pasa por funciones de Postgres (`security definer`).
- Los visitantes solo ven cuántos regalos hay y cómo están envueltos. **Nunca** reciben quién lo mandó ni la carta.
- Al crear un árbol se genera una llave secreta. La base de datos solo guarda su hash SHA-256.
- Con la llave (el "enlace de dueño") se leen las cartas. La función se niega antes de la fecha, salvo que el dueño elija "Abrir antes de tiempo".
- Límites anti-spam: 15 regalos por minuto por árbol, 500 regalos por árbol y 120 árboles nuevos por minuto en todo el sitio.
- El dueño puede borrar cualquier regalo de su árbol.

## Al publicar cambios
Cuando cambies `js/app.js` o `js/scene.js`, sube el número `?v=` en `index.html` (y en el `import` de `scene.js` dentro de `app.js`) para que los navegadores no se queden con la versión vieja.

## Modo de prueba
Mientras `config.js` tenga los valores de ejemplo, el sitio funciona en modo de prueba: los árboles se guardan solo en ese navegador. Sirve para ver el diseño sin conectar nada.

## Ideas para después
- Una imagen `og.png` (1200×630) para que el enlace se vea bonito en WhatsApp. Agrégala con `<meta property="og:image" content="https://tu-dominio/og.png">`.
- Avisar al dueño por correo cuando llega un regalo (Supabase Edge Functions).
- Más temporadas: cumpleaños, San Valentín, despedidas.
