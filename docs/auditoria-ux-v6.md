# Auditoría UX v6 — Web pública · Casita de Tercera

Fecha: 18 de diciembre de 2026 · Rama `backend` · Sin commit.

**Objetivo.** Que reservar la casa sea fácil: flujo, arquitectura de la información, función de
cada elemento, móvil (zonas del pulgar) sin olvidar el escritorio, patrones de diseño, errores
accesibles (también para quien no distingue todos los colores), desbordes y SEO en español,
inglés y francés. Además, un botón «¿Quiere una web como esta?» para captar clientes de software.

**Cómo se midió.** Servidor real (`./mvnw spring-boot:run`) y Firefox 155 sin ventana, manejado
desde Node con WebDriver BiDi (sin dependencias nuevas). Cada cifra sale del mismo script, antes y
después de los cambios. Para ver todos los estados del calendario se añadieron, solo en el
navegador de prueba, dos días cerrados (24 y 25 de diciembre) y dos con pocas habitaciones (27 y
28). El envío final de la reserva se simuló en el navegador (respuesta 201 con el código
`CT-9999`): **no se escribió nada en la base de datos**. El envío real lo cubren las 34 pruebas
de `ReservaPublicaTest`.

Capturas: [`docs/auditoria/antes/`](auditoria/antes) y [`docs/auditoria/despues/`](auditoria/despues).
Cifras en bruto: `resultados.json` de cada carpeta.

---

## 1. Resultado en cifras

| Medida (móvil 390 × 844 salvo que se diga) | Antes | Después |
| --- | --- | --- |
| Dónde empieza el calendario en la página de reserva | 1254 px (1,5 pantallas más abajo) | **661 px** (primera pantalla) |
| Alto del bloque de regulaciones antes del calendario | 672 px | **136 px** |
| Alto total de la página de reserva | 5245 px | 4798 px |
| «Reservar» sin fechas | Botón deshabilitado, no dice nada al pulsarlo | Resumen «Hay 5 datos por revisar», fechas incluidas, con el foco en él |
| «Confirmar» sin aceptar las regulaciones | Botón deshabilitado | Error junto a la casilla: «Para confirmar, marque la casilla…» |
| Llamadas a reservar en la portada | 4 textos distintos | 1 texto: «Ver fechas y reservar · Sin pagar nada ahora» |
| La piscina en la primera pantalla de la portada | No | Sí (título y entradilla) |
| Barra «Reservar» al bajar a «La casa» | Oculta: el único botón quedaba arriba, en zona difícil | Visible, en la zona fácil del pulgar |
| Casos de desborde horizontal (páginas × 5 anchos × 2 temas × letra 100/200 %) | 48 (4 páginas) | **0** (6 páginas, con `/en` y `/fr`) |
| Desborde con letra normal | Sí: reserva a 320 y 360 px con fechas y el resumen abierto (364 px de ancho) | No |
| Idiomas de la portada | Español | Español, inglés (`/en`) y francés (`/fr`) |
| Pruebas automáticas | 97 | 102, todas pasan |

Flujo completo comprobado de principio a fin: portada → «Ver fechas y reservar» → «Reservar»
sin fechas (resumen) → entrada y salida → personas, habitación y datos → «Reservar» → «Confirmar»
sin casilla (error) → casilla → «Confirmar» → «Solicitud recibida» con su código. Son 12 toques y
3 campos de texto, los mismos que antes. Lo que cambia: ningún botón queda muerto, todo lo que
falta se dice de una vez y hay casi una pantalla menos que recorrer antes de elegir fechas.

---

## 2. Flujo de reserva

| Paso | Problema encontrado | Arreglo |
| --- | --- | --- |
| Llegar al calendario | Las 4 regulaciones ocupaban 672 px antes del calendario, y el diálogo final las vuelve a mostrar enteras | Se avisan con su título y quedan plegadas en un `<details>` nativo: «Hay que aceptarlas para reservar: leerlas». Entradilla más corta |
| Pulsar «Reservar» | Deshabilitado hasta elegir fechas. Un botón gris no dice qué falta, y el lector de pantalla no llega a él | Siempre activo. Las fechas entran en el resumen de errores con un enlace que lleva al día activo del calendario. Sin fechas ya no se pide «elija habitaciones», que no se pueden elegir todavía |
| Aceptar las regulaciones | Botón-interruptor «Acepto» (`aria-pressed`) y «Confirmar» deshabilitado. En el móvil, «Confirmar» quedaba en medio de tres botones apilados | Casilla nativa «He leído y acepto las regulaciones de la casa». «Confirmar reserva» siempre activo y abajo; si falta la casilla, el error sale junto a ella |
| Precio | A 320 px, «Elija las habitaciones» no podía partirse (`white-space: nowrap`) y ensanchaba todo el formulario 60 px | El texto se parte; los importes siguen unidos con un espacio duro («300 USD») |
| Botón final | Subtexto «La casa entera solo para su grupo» | «Sin pagar nada ahora»: lo que de verdad frena a quien duda |

Lo que ya estaba bien y se conserva: validación al salir de cada campo (no mientras se escribe),
error que desaparece al corregir, borrador en `sessionStorage`, aviso de 409 que solo quita las
fechas y lo explica, sugerencia «¿Quiso decir …@gmail.com?», teclado en el calendario.

---

## 3. Arquitectura de la información: cada elemento y su fin

| Elemento | Para qué está | ¿Lo cumplía? | Cambio |
| --- | --- | --- | --- |
| Cabecera móvil (marca + 4 enlaces) | Orientarse y saltar a secciones | Sí | Textos en el idioma de la portada |
| «Reservar» de la cabecera en escritorio | Acción principal (en escritorio no hay barra fija) | No: parecía un enlace más | Botón con el color de acento desde 640 px |
| Selector de idioma | Que un extranjero encuentre su idioma | No existía | «Español · English · Français» arriba a la derecha de la portada y en el pie, cada nombre en su idioma (`lang`) |
| Título y entradilla de la portada | Qué es, dónde y para quién | A medias: faltaba la piscina | «Hostal con piscina en La Habana: la casa entera para su grupo» |
| Llamadas a reservar (portada, beneficios, precios, barra) | Llevar a la reserva | A medias: 4 textos para lo mismo; subtextos que no hablaban de la acción | Un solo texto y un subtexto cierto |
| Destacados | Lo diferencial de un vistazo | A medias | Tercer destacado: «Piscina · solo para su grupo» |
| «La casa» (datos) | Capacidad, horario… | Faltaba **dónde** está (solo en «Sobre nosotros») y la salida | «Entrada y salida a las 10:00» y «Ubicación: Costamar, Alamar, Habana del Este · Cómo llegar» |
| Precios, extras | Precio claro antes de reservar | «Por un módico precio» no dice que son extras | «Servicios extra»; «Pasadía con piscina» |
| Contacto de la portada | Resolver dudas antes de reservar | No: pedía «ideas o sugerencias» | «¿Tiene preguntas? Escríbanos», con el teléfono (y WhatsApp si el dueño lo pone) encima del formulario |
| «Sobre nosotros» | Confianza y cómo llegar | Sí; historia aún `[PENDIENTE]` | Ancla `#como-llegar` para el enlace de la portada; mismo texto de llamada |
| Pie | Datos de contacto y salidas | Sí | Idiomas y botón «¿Quiere una web como esta?» |

---

## 4. Patrones de diseño y patrones hostiles

Revisado con las 10 heurísticas de Nielsen y con las pautas de NN/g sobre mensajes de error
hostiles y botones deshabilitados.

| Patrón | Estado antes | Ahora |
| --- | --- | --- |
| Error que aparece mientras se escribe | No ocurre: se valida al salir del campo | — |
| Mensaje que culpa o no dice qué hacer | No: «Escriba su correo electrónico», «Elija cuántas personas son» | — |
| Error lejos del campo | No: junto al campo y en un resumen con enlaces | Las fechas también entran en el resumen |
| Borrar lo que escribió el usuario | No: borrador; el 409 solo quita las fechas y lo explica | — |
| Información solo por color | No: icono «!», «Error:» para lectores de pantalla y borde de 2 px | Comprobado con simulación (§6) |
| **Botón deshabilitado sin explicación** | **Sí, dos veces** («Reservar» y «Confirmar») | Arreglado: siempre activos, con el error en su sitio |
| Control no estándar | Botón-interruptor para aceptar | Casilla nativa |
| Consistencia (heurística 4) | 4 etiquetas para la misma acción | 1 etiqueta |
| Diseño minimalista (heurística 8) | 672 px de texto antes de la tarea principal | 136 px |
| Casilla de ofertas premarcada | No: sin marcar y junto a su aviso | — |

---

## 5. Móvil: zonas del pulgar

Modelo aproximado de Hoober y Hurff: distancia al punto de apoyo del pulgar, en la esquina
inferior del lado de la mano. **Verde**, fácil (0,3–0,9 × ancho de pantalla); **amarillo**,
incómodo (más cerca o hasta 1,4 × ancho); **rojo**, difícil. Se midió para la mano derecha y
la izquierda. Imágenes `pulgar-*-derecha.png` y `pulgar-*-izquierda.png` de cada carpeta.

| Escena (390 × 844) | Antes | Después |
| --- | --- | --- |
| Portada, primera pantalla | «Ver fechas libres» en zona incómoda; «Conocer la casa» en la fácil | «Ver fechas y reservar» y «Conocer la casa» en la fácil (las dos manos) |
| Portada, en «La casa» | Ningún «Reservar» al alcance: la barra se ocultaba porque el botón de beneficios asomaba arriba, bajo la navegación | La barra solo se oculta si el botón equivalente está en la **mitad baja** de la pantalla: aparece en la zona fácil |
| Reserva, primera pantalla | Solo títulos y regulaciones | Cabecera del calendario visible; «mes siguiente» en la zona fácil |
| Diálogo | «Confirmar» entre «Acepto» y «Cancelar» | Casilla, «Confirmar reserva» y «Cancelar», en ese orden, en la zona fácil |

![Portada en «La casa», antes y después](auditoria/comparar-portada-la-casa-derecha.png)
![Primera pantalla de la reserva, antes y después](auditoria/comparar-reserva-arriba-derecha.png)

Lo que queda en zona difícil, a propósito: la navegación y el selector de idioma (arriba; se usan
una vez) y las flechas de mes cuando el calendario está en lo alto de la pantalla (al bajarlo un
poco quedan a mano). La zona izquierda y la derecha dan el mismo resultado en las acciones
principales: la barra y los botones ocupan todo el ancho.

**Escritorio (1280 px):** una fila con marca, navegación, «Reservar» como botón y modo oscuro;
idiomas arriba a la derecha de la portada. Capturas `escritorio-*.png`.

---

## 6. Daltonismo

Se aplicaron las matrices de Machado et al. (2009, severidad máxima, en RGB lineal) a las capturas
del calendario y de un formulario con errores: protanopía, deuteranopía, tritanopía y acromatopsia
(sin color). Tiras completas en `daltonismo-*-tira.png`.

- **Calendario:** entrada y salida (relleno oscuro), estancia (relleno claro con banda de borde),
  hoy (recuadro), ocupado o cerrado (tachado) y pocas habitaciones («2 hab») se distinguen en los
  cinco casos sin depender del color.
- **Errores:** el rojo se vuelve oliva o gris, pero el error se reconoce por el icono «!», el
  texto y el borde de 2 px (1 px en un campo correcto). Cumple WCAG 1.4.1.

![Calendario con las cuatro simulaciones](auditoria/despues/daltonismo-calendario-tira.png)
![Errores con las cuatro simulaciones](auditoria/despues/daltonismo-errores-tira.png)

---

## 7. Desbordes

Barrido de `/`, `/en`, `/fr`, `/reserva`, `/sobre-nosotros` y una página 404 a 320, 360, 390,
768 y 1280 px, en tema claro y oscuro, con la letra normal y al 200 % (como el ajuste de tamaño de
letra de un teléfono Android). En la reserva, además, con el transporte abierto y todos los
errores a la vista. Un caso es cualquier elemento que se sale del ancho sin estar recortado.

| Causa | Dónde | Arreglo |
| --- | --- | --- |
| `white-space: nowrap` en el desglose del precio | Reserva a 320 y 360 px, **con letra normal** | El texto se parte; espacio duro en «300 USD» |
| Palabras largas que ensanchan rejillas (`overflow-wrap: break-word` no cuenta para el ancho mínimo) | Portada, reserva, «Sobre nosotros» con letra grande | `overflow-wrap: anywhere` en `body`: una palabra solo se parte si no cabe en su línea |
| Columnas `1fr` (= `minmax(auto, 1fr)`) | Navegación, destacados, tarifas, galería, lo incluido, fechas | `minmax(0, 1fr)` |
| `minmax(11rem, 1fr)` en lo incluido | 1280 px con letra grande | `minmax(min(11rem, 100%), 1fr)` |
| Alto fijo en la cabecera | Botón de tema fuera de pantalla con letra grande | La fila puede partirse (`flex-wrap`, `min-height`) |

Antes: 48 casos en 4 páginas (4 con letra normal). Después: **0** en 6 páginas.

---

## 8. SEO y palabras clave

**Portadas en tres idiomas** con la misma plantilla (`public/index.html`) y los textos en
`messages.properties`, `messages_en.properties` y `messages_fr.properties`. El idioma lo decide la
ruta (`WebConfig.localeResolver`). Cada portada lleva su `canonical`, sus `hreflang` (es, en, fr y
x-default), su `og:locale`, su JSON-LD traducido y su lugar en `sitemap.xml`. La reserva y «Sobre
nosotros» siguen solo en español; las portadas en inglés y francés lo avisan junto al botón y
ofrecen el teléfono.

| Idioma | Público | Palabras clave usadas | Dónde |
| --- | --- | --- | --- |
| Español | Cubanos e hispanohablantes | hostal en La Habana · hostal con piscina · casa particular · renta de casa con piscina · casa completa para un solo grupo · pasadía con piscina · Costamar · Alamar · Habana del Este | Título, descripción, H1, entradilla, destacados, ubicación, extras, JSON-LD |
| Inglés | Turistas | casa particular in Havana · Havana house rental with pool · whole house for your group · pool day pass | Título, descripción, H1, entradilla, extras |
| Francés | Turistas | casa particular à La Havane · location de maison entière avec piscine · maison entière pour un seul groupe · journée piscine | Título, descripción, H1, entradilla, extras |

Reglas que se siguieron: solo datos ciertos, nada oculto ni repetido para engañar a Google
(la etiqueta `keywords` no se usa: Google la ignora), título ≤ 60 caracteres y descripción ≤ 155.
**No hay datos de volumen de búsqueda** (no se contó con ninguna herramienta para medirlos): tras
publicar, conviene ver en Google Search Console qué búsquedas traen visitas y ajustar los textos.
«Playas del Este» sigue fuera hasta que el dueño lo confirme.

---

## 9. Botón «¿Quiere una web como esta?»

En el pie de todas las páginas, centrado bajo una línea, como enlace subrayado (sin recuadro ni
color de acento: ese queda solo para reservar). Abre en otra pestaña y lo anuncia a los lectores de pantalla.
Traducido en `/en` («Want a website like this?») y `/fr`.

**Para activarlo**, ponga su web en `src/atad.env`:

```properties
CREADOR_URL=https://su-web.com
```

y reinicie el servidor. El enlace añade `utm_source=casitadetercera&utm_medium=pie` para contar
en sus estadísticas cuántos clientes llegan desde aquí. **Mientras `CREADOR_URL` esté vacía, el
botón no lleva a ninguna parte**: hay que rellenarla antes de publicar la web.

---

## 10. Archivos cambiados

| Archivo | Cambio |
| --- | --- |
| `templates/reserva.html` | Regulaciones plegadas; «Reservar» sin `disabled`; casilla de aceptación; entradilla corta |
| `static/js/reserva.js` | Fechas en el resumen de errores; habitaciones solo con fechas; casilla en vez de botón-interruptor; espacio duro en los importes |
| `static/js/app.js` | La barra fija solo se oculta por lo que está en la mitad baja de la pantalla |
| `static/js/contacto.js` | Mensaje de éxito acorde con «preguntas» |
| `static/css/app.css` | Desbordes (§7), `details`, casilla, «Reservar» de escritorio, idiomas, botón del pie; fuera los estilos del botón-interruptor |
| `templates/public/index.html` | Textos por idioma, piscina, llamada única, ubicación, contacto para preguntas, JSON-LD traducido, idiomas |
| `templates/fragments/{head,header,footer,incluido}.html` | `og:locale`, `hreflang`, textos por idioma, «Reservar» con clase propia, idiomas, botón del pie |
| `templates/sobre-nosotros.html` | Ancla `#como-llegar`, misma llamada |
| `messages.properties`, `messages_en.properties`, `messages_fr.properties` | Textos de la portada, cabecera, pie y lo incluido |
| `config/WebConfig.java` | Idioma por ruta; visitas también en `/en` y `/fr` |
| `controller/HomeController.java`, `controller/BuscadoresController.java` | Rutas `/en` y `/fr`; sitemap |
| `application.properties`, `src/atad.env.ejemplo` | `CREADOR_URL`; `spring.messages.fallback-to-system-locale=false` |
| `PaginasPublicasTest.java` | 3 pruebas nuevas y 2 casos más en la del canonical: `/en` y `/fr` (idioma, `hreflang`, sin textos sin traducir), portada española con el servidor en inglés, botón del pie, sitemap |

---

## 11. Lo que falta y riesgos

- **No se probó en teléfonos reales ni con lector de pantalla** (TalkBack, VoiceOver): solo Firefox sin ventana. Antes de publicar, al menos Chrome en Android y Safari en iOS.
- **La reserva, el diálogo y la confirmación solo están en español.** Un turista que no lea español depende del aviso y del teléfono. Es la fase 2 (unas 2100 líneas de `reserva.js`).
- **`CREADOR_URL`** vacía: el botón del pie no lleva a ninguna parte (§9).
- **Las zonas del pulgar son un modelo**, no datos de uso. Si se quiere un mapa de calor de toques reales, haría falta recogerlos (con aviso de privacidad).
- Siguen pendientes del dueño (`docs/informe-v5.md` §6): fotos (la primera pantalla aún muestra un hueco), WhatsApp, dominio (`SITIO_URL`), foto para compartir (`og:image`), texto completo de las regulaciones e historia.
- Palabras clave sin datos de volumen: validarlas en Search Console tras publicar.
