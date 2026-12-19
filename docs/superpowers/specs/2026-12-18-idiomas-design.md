# Web pública en español, inglés y francés — diseño

Fecha: 18 de diciembre de 2026 · Estado: hecho (rama `idiomas`) · Continúa la v6 (`docs/auditoria-ux-v6.md` §8).

## Para qué

Que un turista que no lee español pueda **reservar, preguntar y entender cada error en su idioma**,
sin depender del traductor del navegador, que empeora la experiencia (traduce mal fechas y reglas, y
no todos los navegadores lo hacen). Los administradores son hispanohablantes: el panel queda en español.

## Objetivos

- Todas las páginas públicas en es, en y fr: portada (ya hecha en la v6), reserva con su diálogo y su
  confirmación, «Sobre nosotros», formulario de contacto de la portada y páginas de error.
- Todo error que ve el cliente sale en el idioma de la página.
- A quien tiene el navegador en inglés o francés y está en una página en otro idioma, se le **sugiere**
  su idioma con una barra (un toque).

## No objetivos

- El panel de administración.
- Tocar base de datos, servicios, reglas del negocio o la API.
- Traducir en el servidor sus mensajes de error.
- Direcciones traducidas (`/en/booking`): se usa el mismo nombre con prefijo (`/en/reserva`).
- Que el panel muestre en qué idioma escribió el cliente (necesita el backend).
- Sugerir el español a quien está en `/en` o `/fr`.

## Anti-objetivos (sería un fracaso aunque funcione)

- Duplicar plantillas, scripts o funciones por idioma.
- Redirigir solo según el navegador: Google visita con el navegador en inglés y las páginas en
  español podrían salir de las búsquedas; un cubano con el teléfono en inglés acabaría en inglés.
- Que quede texto en español en una página en inglés o francés.

## Enfoques considerados

| Asunto | Opciones | Elegida y por qué |
| --- | --- | --- |
| Cómo traducir | Traductor del navegador · una plantilla por idioma · **una plantilla con claves de texto** | La última: sin duplicar y con traducciones revisadas. Es el patrón de la portada v6 |
| Textos de los scripts | Pasarlos desde `messages*.properties` a la página · archivo `textos.js` aparte · **diccionario es/en/fr al principio de cada script** | El diccionario: sin archivo ni lista intermedia, cada frase junto a sus traducciones |
| Errores que devuelve el servidor | Traducirlos en el servidor · **la página usa sus propios textos** | Lo segundo: no toca las reglas del negocio (decisión del usuario) |
| Idioma del navegador | Redirigir solo · **sugerirlo con una barra** | Sugerir (decisión del usuario): sin riesgo para Google ni para los cubanos |

## Diseño

### Rutas e idioma

- Rutas nuevas, mismas plantillas: `/en/reserva`, `/fr/reserva`, `/en/sobre-nosotros`, `/fr/sobre-nosotros`
  (se añaden a los `@GetMapping` de `HomeController`, al contador de visitas de `WebConfig` y al sitemap
  de `BuscadoresController`).
- `WebConfig.localeResolver`: la ruta que es `/en` o `/fr`, o empieza por `/en/` o `/fr/`, decide el idioma.
  En las páginas de error manda la dirección que falló (atributo `jakarta.servlet.error.request_uri`);
  si no tiene prefijo, el idioma del navegador (`Accept-Language`: en, fr o, si no, es). Lo demás, español.
- Los enlaces internos conservan el idioma: una clave con el prefijo (vacío, `/en`, `/fr`) que usan
  cabecera, pie y botones, igual que hoy `portada.ruta`.
- El selector de idioma (en todas las páginas) lleva a **la misma página** en el otro idioma.
- `head`: `canonical`, `hreflang` (es, en, fr, x-default) y `og:locale` en cada página, como la portada.

### Textos

- Plantillas: `reserva.html`, `sobre-nosotros.html`, `fragments/reglas.html`, `fragments/error.html` y
  `error/*.html` pasan a claves de `messages*.properties`; `<html lang>` según el idioma.
- Scripts que muestran texto (`reserva.js`, `contacto.js`, `app.js`): al principio, `TEXTOS = { es, en, fr }`
  y se elige con `document.documentElement.lang` (español si falta).
- Fechas e importes con `Intl` en el idioma de la página: se borran las listas `MESES` y `DIAS_SEMANA`.
  El español debe decir lo mismo que hoy (se acepta la puntuación de `Intl`, p. ej. «lunes, 22 de diciembre»).
- Regulaciones traducidas, con la línea «Si hay diferencias, vale el texto en español» (**a confirmar con el dueño**).
- Portadas en/fr: fuera el aviso «el formulario está en español» y los «(in Spanish)» del pie; el formulario
  de contacto aparece en los tres idiomas (hoy solo en español), con el teléfono encima.

### Errores en el idioma del cliente

- Reserva y contacto, respuesta del servidor:
  - 409 (fechas ocupadas), 429 (demasiados envíos), sin red, sin respuesta y 5xx: texto propio de la página.
  - 422 (datos rechazados): la página renueva la disponibilidad y vuelve a pasar **su misma función de
    revisión**; si encuentra el problema, lo marca junto al campo; si no, «No pudimos aceptar su solicitud.
    Llámenos o escríbanos».
  - En español se sigue mostrando el mensaje del servidor cuando lo trae (es más concreto).
- Páginas de error 403, 404, 4xx, 500 y 5xx traducidas, con enlaces a la portada de su idioma.

### Barra de sugerencia de idioma

- En `app.js` (ya está en todas las páginas públicas). Si el primer idioma del navegador que sea en o fr
  no es el de la página y la persona no eligió antes, aparece arriba, escrita en ese idioma:
  «This page is also in English · View in English · ✕».
- El enlace sale del `<link rel="alternate" hreflang>` de la página: nada que mantener aparte.
- Cerrarla, usarla o usar el selector guarda la elección en `localStorage` (con `try/catch`; sin él, la
  barra solo vuelve a salir). No roba el foco; el cierre tiene nombre accesible.

## Pruebas

- `PaginasPublicasTest`: cada página pública en es, en y fr (idioma, `hreflang`, `canonical`, sin textos en
  español en en/fr); 404 en `/en/...` en inglés y en `/...` con `Accept-Language: fr` en francés; sitemap.
- Firefox sin ventana (método de la memoria): flujo completo de reserva en en y fr, un 422 simulado que se
  marca junto al campo, contacto, barra de sugerencia, y desbordes a 320 px (el francés es más largo).
- Las 102 pruebas actuales siguen pasando.

## A decidir por quien lo construye

Nombres de las claves, orden de trabajo (primero la reserva) y cómo pasar a cada texto sus cifras.

## Pendiente del dueño

- Confirmar «Si hay diferencias, vale el texto en español».
- ~~El texto completo de las regulaciones~~: hecho; las 11 regulaciones están en es, en y fr.
