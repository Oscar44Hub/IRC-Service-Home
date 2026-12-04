# Estado del proyecto — Web de IRC Service

> Documento de contexto. Está en el repo a propósito: así cualquier sesión de
> trabajo lo lee al arrancar, esté en este ordenador, en la nube o en el móvil.
> Si cambias algo importante de lo que aquí se cuenta, actualízalo en el mismo
> commit.
>
> Última revisión: 4 de diciembre de 2026.

## Qué es

Web de captación de **IRC Service**, empresa de reformas integrales en Torrejón
de Ardoz (Madrid). Una sola página de aterrizaje más tres páginas legales. El
objetivo del sitio es que entren solicitudes de presupuesto, por formulario,
teléfono o WhatsApp.

No confundir con **`irc-movilhome`**: otro cliente del mismo grupo (casas
móviles prefabricadas), otro repo y otra web. Son proyectos separados.

## Dónde está publicado

| | |
|---|---|
| Dominio principal | https://www.ircservice.es (en Nominalia; `ircservice.es` redirige a `www`) |
| URL de Vercel | https://irc-service-home.vercel.app |
| Proyecto en Vercel | `irc-service-home` |
| Repositorio | `Oscar44Hub/IRC-Service-Home` |
| Rama de producción | `main` |

Cada push a `main` genera un despliegue de producción automáticamente. No hay
que hacer nada más.

### Dos trampas que ya costaron un susto

**La rama de producción la hereda Vercel de GitHub.** Hasta el 19-09-2026 la
rama por defecto del repo era `claude/brave-turing-nk85wn`, un resto de junio,
y Vercel la había copiado como rama de producción al conectarse. Resultado:
todo lo que se empujaba a `main` se desplegaba como *Preview* y la web pública
llevaba tres meses congelada, **sin ningún error a la vista**. Las dos cosas
están corregidas, pero si algún día vuelve a pasar que un push no sale
publicado, mira ahí antes que en el código:

- GitHub → Settings → General → Default branch
- Vercel → Settings → Environments → Production → Branch Tracking
  (no está en Settings → Git, que es donde uno lo busca primero)

**El trabajo repartido entre sesiones.** Una sesión en la nube dejó cuatro
commits en una rama durante más de dos semanas mientras en local se tocaba
`main`. Nadie lo supo hasta que se revisó a mano. Si trabajas desde varios
sitios, fusiona el mismo día y no dejes ramas vivas.

## El dominio

Desde el 4-12-2026 el dominio principal es **`www.ircservice.es`**
(registrado en **Nominalia**, bajo nuestro control); `ircservice.es` redirige a
él con un 308, como lo dejó Vercel por defecto. Los `canonical`, el
`sitemap.xml`, el `robots.txt`, el Open Graph, los datos estructurados y el pie
de página apuntan a `https://www.ircservice.es`. Si algún día se invierte en
Vercel, hay que cambiar también esas URLs.

Para que sirva esta web:

1. Vercel → proyecto `irc-service-home` → Domains: `www.ircservice.es` en
   Producción y `ircservice.es` redirigiendo a `www` (hecho el 4-12-2026).
2. Nominalia → DNS de `ircservice.es`: poner exactamente los registros que
   indique Vercel en esa pantalla (normalmente un `A` para `@` y un `CNAME`
   para `www`). **No tocar los registros `MX` ni `TXT`** si hay correo.

El correo corporativo es **@ircservice.es** y lo gestiona **Dominio
Absoluto** (MX `mx.ircservice.es` → `217.116.0.227`, SPF
`v=spf1 redirect=spf.dominioabsoluto.net`). Sus DNS están en **Gandi**, en una
cuenta de Dominio Absoluto: la de Nominalia tiene los DNS deshabilitados y la
cuenta de Gandi de IRC no ve el dominio. El email que enseña la web es
`info@ircservice.es` (lo lee Carlos Ortiz, el dueño).

`reformasentorrejon.com` es una web secundaria. **Sigue con el WordPress
antiguo**, lo gestiona también Dominio Absoluto y su correo
(`info@reformasentorrejon.com`) vive en ese mismo hosting. Se ha pedido su
traslado a Nominalia (diciembre 2026). El plan es redirigirlo a `ircservice.es`; al hacerlo, tocar solo los
registros de la web, nunca `MX` ni el SPF, o se quedarán sin correo.

Las cabeceras de seguridad están en `vercel.json`. Las de `netlify.toml` no se
aplican: la web no está en Netlify.

## Las reseñas de Google

La nota, el número de reseñas y las reseñas que se ven en la web salen **en
directo de la ficha de Google**, a través de la función `api/reviews.js`
(Vercel). La respuesta se guarda 24 h en la caché de Vercel: Google se
consulta unas pocas veces al día, no una vez por visita.

- Necesita la variable `GOOGLE_PLACES_API_KEY` en Vercel (secreta, sin prefijo
  `VITE_`), de un proyecto de Google Cloud con **Places API (New)** activada.
  Opcional: `GOOGLE_PLACE_ID` para cambiar de ficha sin tocar código.
- Google da como máximo **5 reseñas** y elige él cuáles. La web enseña las de
  4 y 5 estrellas que tengan texto. La nota y el total siempre están al día.
- Si falta la clave o Google no responde, la web no enseña ninguna cifra ni
  reseña: solo un enlace a la ficha. **Nunca** se ponen reseñas ni notas
  escritas a mano (hasta el 4-12-2026 había seis inventadas y un "4,9/5 con 99
  reseñas" fijo, quitados por la ley de consumo).
- `netlify/functions/reviews.js` se borró: la web no está en Netlify y nunca
  llegó a ejecutarse.

## El formulario de contacto y Supabase

El formulario inserta en la tabla `leads` de **Supabase**
(`src/components/landing/ContactForm.tsx`). El cliente se configura en
`src/integrations/supabase/client.ts` a partir de dos variables de entorno,
dadas de alta en Vercel para Production y Preview:

```
VITE_SUPABASE_URL              https://djkohoaszrhbzvdgxpta.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY  sb_publishable_...
```

El proyecto de Supabase se creó el 19-09-2026; antes no existía, y por eso el
formulario nunca había llegado a funcionar. El esquema de la tabla y su
política de RLS están en `supabase/001-tabla-leads.sql`.

Las dos variables son **Config**, no *Secret*, y así debe ser: el prefijo
`VITE_` las incrusta en el JavaScript que descarga cualquier visitante, o sea
que no pueden ser secretas. No pasa nada, porque **la seguridad la da la RLS,
no ocultar la clave**: con la publishable solo se puede insertar un lead, no
leer los de nadie. La `service_role` no debe aparecer jamás por aquí.

### Tres trampas que ya costaron un rato

- **Vite incrusta las variables al construir**, no al cargar la página.
  Guardarlas en Vercel no cambia nada por sí solo: hay que **redesplegar**.
- **En el campo *Value* va solo el valor.** Pegar la línea entera del `.env`
  deja el valor como `VITE_SUPABASE_URL=https://...`, que no es una URL válida.
- **El nombre tiene que ser exacto.** Un `PUBLICSHABLE` en vez de
  `PUBLISHABLE` y el código no la encuentra: cae al valor de reserva sin decir
  nada.

Ninguna de las tres puede ya tumbar el sitio: si la configuración no sirve,
`supabase` vale `null`, la consola explica qué falla y **solo se pierde el
formulario**. El teléfono y el WhatsApp son enlaces directos y funcionan
siempre.

## Cómo levantarlo en local

```bash
npm ci            # limpio, como hace Vercel
npm run dev       # desarrollo en http://localhost:8080
npm run build     # tsc + vite build, deja el resultado en dist/
npm run preview   # sirve el build de producción ya compilado
```

Hay configuraciones listas en `.claude/launch.json` para arrancar tanto el
servidor de desarrollo como el build de producción.

Si `npm run build` falla con un error raro de tipos de `react-hook-form`
(«has no exported member 'useForm'»), es que `node_modules` se ha corrompido:
los `.d.ts` acaban apuntando a una carpeta `src/` que el paquete no publica.
Se arregla con `rm -rf node_modules && npm ci`. No es un problema del código.

## Cómo está montado

Vite + React 18 + TypeScript, Tailwind y React Router. Una sola página compuesta
por secciones en `src/components/landing/`, más las tres páginas legales.

Piezas que conviene conocer antes de tocar nada:

| Fichero | Para qué |
|---|---|
| `src/lib/contact.ts` | Teléfono, email, dirección, valoración. **Punto único**: cámbialo aquí y se propaga a toda la web |
| `src/lib/legal.ts` | Datos de la sociedad para las páginas legales, más la validación del CIF |
| `index.html` | Metadatos, Schema.org y el `<noscript>` de respaldo. Todo el SEO que los bots leen sin ejecutar JavaScript vive aquí |
| `public/robots.txt` | Abierto a propósito a los rastreadores de IA (GPTBot, PerplexityBot, ClaudeBot…) para poder aparecer citados |
| `vercel.json` | El *rewrite* que evita que `/aviso-legal` y compañía den 404 al entrar directamente |

### Sobre las páginas legales

Los datos salen de `src/lib/legal.ts`. Hay dos protecciones para que un dato a
medio rellenar no llegue nunca al visitante:

- `publicable()` omite la fila entera si el valor sigue marcado `[PENDIENTE]`.
- El recuadro de aviso «Borrador pendiente de datos» solo aparece en
  desarrollo; desaparece del build de producción.

**Falta un dato obligatorio:** tomo, folio y hoja del Registro Mercantil de
Madrid, exigidos a las sociedades por el artículo 10.1.a de la LSSI-CE. Están
en la primera hoja de la escritura de constitución. Ahora mismo la fila
simplemente no se muestra.

## Resumen de lo pendiente

1. **Aviso por email de cada lead — a medias.** Los leads se guardan, pero
   nadie se entera de que han entrado: hay que entrar al panel a mirarlos.

   El código ya está escrito y versionado en
   `supabase/functions/aviso-lead/index.ts`. Falta montarlo:

   - Cuenta en **Resend** (gratis: 3.000 emails/mes, 100/día) y clave de API.
   - Desplegar la función desde el panel de Supabase, en Edge Functions →
     Deploy a new function → Via Editor, pegando ese fichero. El editor del
     panel no guarda historial: la copia buena es la del repo.
   - Secretos de la función: `RESEND_API_KEY` y `AVISO_TOKEN` (una cadena
     inventada, `openssl rand -hex 24`). Opcionalmente `AVISO_DESTINO` y
     `AVISO_REMITENTE`.
   - Database Webhook sobre `leads`, evento *Insert*, apuntando a la función,
     con la cabecera `x-aviso-token` con el mismo token.

   **Lo que lo frenó:** Resend exige un dominio verificado para enviar a
   terceros; sin él solo deja mandar a la dirección con la que se registró la
   cuenta. Y no había acceso al DNS de `reformasentorrejon.com`. Dos salidas:

   - Verificar un subdominio de un dominio propio al que sí se tenga acceso
     (`envios.tjsocialmedia.es`, en IONOS, o `envios.obrashub.es`, en
     Nominalia) y avisar ya a `info@reformasentorrejon.com`. Que el remitente
     sea el dominio de la agencia da igual: es una alerta interna, no un
     correo al cliente final.
   - O empezar avisando a la propia dirección de quien cree la cuenta, sin
     tocar ningún DNS.

   Pasar de una a otra es **cambiar dos secretos** en el panel: el
   destinatario y el remitente salen de `AVISO_DESTINO` y `AVISO_REMITENTE`,
   no del código.

   Si algún día se verifica sobre `reformasentorrejon.com`, hacerlo **sobre un
   subdominio**: el SPF del dominio raíz es `v=spf1
   include:_spf.controldeservidor.com -all`, un rechazo duro, y su correo de
   empresa vive en ese mismo hosting. Tocarlo puede dejarles sin correo.
2. **Datos del Registro Mercantil** en `src/lib/legal.ts`.
3. **reformasentorrejon.com**: traslado a Nominalia pedido (dic. 2026), sin
   respuesta de Dominio Absoluto. Falta el código de autorización (EPP). Al
   trasladarlo, copiar antes su zona DNS para no cortar su correo. Después,
   redirigir sus dos dominios en Vercel a `www.ircservice.es`.
4. **ircservice.es en la web (pendiente de Dominio Absoluto).** Pedirles que
   añadan en la zona DNS (Gandi) `A @ 216.198.79.1` y
   `CNAME www ba20e73b0c927fb0.vercel-dns-017.com`, sin tocar el correo.
   Cuando estén, refrescar en Vercel → Domains.
5. **Reseñas de Google (pendiente de consultar con el cliente).** El código
   está publicado; falta crear la clave de Places API (New) en Google Cloud,
   con facturación y alerta de presupuesto, y añadir `GOOGLE_PLACES_API_KEY`
   en Vercel. Verificar el Place ID `ChIJ-wu9DTBgNw0RzLNzb_-yD-g`. Ver la
   sección «Las reseñas de Google».
6. **Mudanza del correo @ircservice.es a Nominalia** (opcional). Delicada: es
   el correo de trabajo. Preparar antes las cuentas, contraseñas e IMAP/POP;
   no dar de baja Dominio Absoluto hasta semanas después. Mejor en festivo
   preparado (Navidad), no con prisas.
7. **Avisos de `npm audit`** (5 altos, 2 moderados, ya existían). La mayoría
   son de herramientas de compilación. `npm audit fix` sube TypeScript a la
   v6 y rompe el build: hacerlo con calma.

## Cosas que conviene no repetir

- `irc-service-demo.zip` (52 MB) es la demo empaquetada para el cliente. Está
  en `.gitignore` y se regenera desde `dist/`. No volver a versionarlo.
- En el panel de Vercel hay un proyecto **`irc-home`** con nombre parecido y
  sin repo conectado. No es este. Tampoco lo son los tres de `movilhome`.
