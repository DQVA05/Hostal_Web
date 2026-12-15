# Informe v5 — Ajustes del panel, de la reserva y SEO · Casita de Tercera

> **Actualización, 15 de diciembre de 2026:** el servidor que aquí se pedía ya existe. Cómo instalarlo y mantenerlo:
> [instalacion.md](instalacion.md). Este informe se conserva como estaba.

Fecha: 28 de noviembre de 2026 · Rama `frontend-publico` · Sin commit.
Alcance: Parte A (panel), Parte B (web pública), auditoría de diseño y Parte C (casos de
error, revisiones por perfiles e informe). Solo frontend con datos de ejemplo: no se tocó Java,
`pom.xml`, `application*`, seguridad ni base de datos.

**Cómo se comprobó.** `node --check` en los 15 archivos JS. Pruebas de lógica en Node para
`diasModificables`, `listaDias`, el contrato `casita.servicios.v1` y la vuelta automática con
la fecha de hoy fingida. Capturas en Firefox sin ventana (método de la memoria del proyecto)
a 360, 390, 480 y 1024 px, en claro y oscuro, con las plantillas Thymeleaf convertidas a HTML
estático (Spring Boot no se arrancó). Barrido de desbordes a 360 px en las 12 páginas: ninguna
se desplaza en horizontal. **No se probó en teléfonos reales** (iOS/Android) ni con lector de
pantalla: ver §5.

---

## 1. Cambios hechos

### Panel (`static/admin/`)

| Archivo | Cambio |
| --- | --- |
| `comun.js` | Regla pura `calc.diasModificables(rango, accion)`; `fecha.listaDias()` («del 3 al 7 y el 9 de diciembre»); `fecha.diaMes()`; catálogo `SERVICIOS`; capa `Admin.servicios` (leer, dejar/volver a ofrecer, vuelta automática, aviso único, caché, sincroniza pestañas); insignia de avisos en «Más»; comprobaciones de sentido común de importes y tasas. |
| `calendario.js` | Días con reserva y pasados bloqueados (candado, `aria-disabled`, al tocarlos se ve la reserva); la selección solo incluye días que se pueden cambiar; «Activar» y «Desactivar» siempre visibles, apagados con su motivo; diálogo con el resultado exacto; mensaje junto al calendario; ocupación «Sin datos» si todo el mes está desactivado; aviso si la pasadía no se ofrece. |
| `calendario.html` | Leyenda nueva (bloqueado, desactivado con icono propio), explicación del candado, hueco para el mensaje. |
| `reservas.html` / `reservas.js` | Búsqueda por nombre, teléfono, correo o código y «¿Quién está tal día?»; sin tildes ni mayúsculas, por trozos, teléfono solo cifras sin +53; 200 ms de espera; recuento anunciado; estado en la dirección (`?q=&dia=&estado=`); estado vacío con «Ver en Todas»; código `CT-0000` visible en cada tarjeta; tasas plausibles; la búsqueda se quita al crear una reserva para verla. |
| `servicios.html` / `servicios.js` | Sección «Servicios que ofrece»: una frase con SÍ/NO y un botón grande por servicio, sin interruptor ni «Guardar»; diálogo «¿Hasta cuándo?» obligatorio con las reservas afectadas; «Deshacer»; enlace «Ver cómo lo ve el cliente». Los precios siguen debajo con «Guardar precios» y aviso de cambios sin guardar. |
| `inicio.html` / `inicio.js` | Aviso fijo arriba por cada servicio apagado con «Volver a ofrecer»; aviso único «… se vuelve a ofrecer desde hoy»; acceso rápido «Buscar reserva»; «Bloquear días» pasa a «Desactivar días» (misma palabra e icono que el calendario); código en las tarjetas. |
| `datos-ejemplo.js` | Códigos de reserva `CT-0001…` (cortos para dictar por teléfono). |
| `dinero.js` | Importe con tope de sentido común (100 000 USD) y tasa plausible; al borrar un movimiento unido a una reserva, se dice. |
| `informe.js` | Ocupación «Sin datos» cuando todos los días del periodo están desactivados. |
| `*.html` (8) | Aviso de maqueta: «Solo la configuración de servicios se guarda en este navegador.»; cargan `../js/servicios.js` antes de `comun.js`. |
| `admin.css` | Una sola familia de letra; icono `i-cerrado`; candado de días bloqueados; botones `aria-disabled` y su motivo; insignia de navegación; chip de código; buscador; tarjetas de servicio; accesos rápidos en 2 columnas; espacio entre frases de los diálogos. |

### Web pública

| Archivo | Cambio |
| --- | --- |
| `static/js/servicios.js` (nuevo) | Contrato `casita.servicios.v1`, `servicioDisponible(nombre, entradaISO, salidaISO)` y marca `<html data-pasadia/data-transporte="off">` antes de pintar. |
| `static/js/reserva.js` | Servicios evaluados con las fechas de la estancia (y al volver con «Atrás», al volver a la pestaña o si otra pestaña los cambia), borrando sus datos; paso «Personas»; Día/Hora del transporte nuevos; resumen de errores con enlaces; envío con estados (enviando, tiempo agotado, sin red, 409) y sin envíos dobles; borrador en `sessionStorage`; «¿Quiso decir …@gmail.com?». |
| `static/js/contacto.js` | Borrador del mensaje en `sessionStorage`, aviso sin conexión, sin envíos dobles. |
| `static/js/disponibilidad-ejemplo.js` | Fuera `pasadia.activa` y `transporte.activo`: el «se ofrece / no se ofrece» vive solo en el contrato de servicios. |
| `static/css/app.css` | Arreglo del fallo del transporte (ver §2); bloque `.cuando`; fecha nativa igualada; resumen de errores; marcas «(no disponible por ahora)»; una sola familia de letra; fuera `.precio-total` (sin uso). |
| `templates/fragments/head.html` | `servicios.js` sin `defer`; fragmento `seo(titulo, descripcion, ruta)` con título, descripción, canonical y Open Graph (dominio escrito una sola vez). |
| `templates/public/index.html` | Título, H1 y descripción para «hostal en La Habana»; JSON-LD `LodgingBusiness`; extras con «(no disponible por ahora)» y pasadía; texto de portada sin repetir el H1; huecos de foto con nombres descriptivos y `srcset` 400/800. |
| `templates/reserva.html` | SEO, H1, resumen de errores, paso «Personas», `data-servicio`, bloque Día/Hora nuevo, sugerencia de correo, fila «Personas» en resumen, diálogo y confirmación. |
| `templates/sobre-nosotros.html` | Título, H1 («Conozca la Casita de Tercera») y descripción propios. |
| `templates/fragments/error.html` | Título con el patrón «… \| Casita de Tercera». |
| `static/robots.txt`, `static/sitemap.xml` (nuevos) | Rastreo de lo público y mapa de las 3 páginas públicas. El panel no aparece. |
| `static/img/casa/README.md` | Nombres descriptivos, dos tamaños por foto, foto para compartir. |

---

## 2. Causa de los fallos

### Transporte: Día y Hora a la derecha, desiguales y «desaparecen» al validar

Reproducido a 360 px antes del arreglo: la página se desplazaba en horizontal
(`scrollWidth` 635 px); en el regreso, «Día» empezaba en x = 344 y «Hora» en x = 521, fuera de
la pantalla. Cuatro causas que se suman:

1. **Flotado que se escapa.** `app.css` tenía `.grupo legend { float: left; width: 100% }` con
   selector descendiente: también hacía flotar las leyendas de los tramos *dentro* del grupo
   «Transporte». La regla que lo limpiaba, `.grupo legend + * { clear: both }`, solo actuaba
   sobre el hermano inmediato. En el regreso con «llevarme al mismo lugar» ese hermano
   (`.tramo-lugar`) está oculto, nadie limpia el flotado y el bloque siguiente, una rejilla
   (crea su propio contexto de formato), se coloca **al lado** de una leyenda que mide el
   100 %: se va a la derecha y la hora sale de la pantalla.
2. **Columnas desiguales.** `grid-template-columns: 1fr 1fr` equivale a `minmax(auto, 1fr)`:
   el ancho mínimo interno del campo de fecha del navegador (165 px en Firefox) gana y las
   columnas quedan 165/132 px; la fecha se parte por dentro (85 px de alto frente a 48).
3. **El error estira al vecino.** `.campo` es una rejilla cuyas filas se estiran
   (`align-content: normal`). Al aparecer el texto de error bajo «Hora», la fila crece y el
   campo «Día» de al lado se estira de 48 a 85 px: el diseño «se rompe al validar».
4. **Formatos del teléfono.** `type="date"` y `type="time"` se pintan con el idioma del
   sistema (mm/dd/yyyy, --:-- AM/PM), aunque la página diga `lang="es"`.

**Arreglo:** `.grupo > legend` y `.grupo > legend ~ *` (todos los hermanos limpian);
`.campo { align-content: start }`; bloque `.cuando` con la pregunta encima y
`repeat(2, minmax(0, 1fr))` desde 480 px (uno encima del otro por debajo),
`align-items: start`; la fecha se repite en palabras bajo el campo; la hora es un `<select>` de
medias horas (06:00–22:00, «9:00 a. m.», valor «09:00», 09:00 por defecto); el día queda
limitado a la estancia (`min`/`max`) y nunca se cambia a escondidas lo que escribió el cliente.
Comprobado: 360 px apilados (309 × 48 px los dos), 480 y 1024 px lado a lado (207/207 y
447/447 px), sin desplazamiento horizontal, con y sin errores.

### Calendario del panel: días reservados «elegidos» que luego no cambian

La selección se guardaba y se mostraba como un **periodo continuo** [primer día, último día],
y el panel trabajaba sobre el periodo entero: el título contaba todos los días («Elegido: del
3 al 9 (7 días)»), los días con reserva quedaban dentro del tramo resaltado entre dos extremos
rellenos, y la decisión de «qué cambia» estaba repartida en varios bucles del panel y de las
acciones (libres / cerrados / problemas). Con un día reservado en medio, el panel rechazaba el
periodo completo; en ningún caso se decía «estos días sí, estos no, y por qué».

**Arreglo:** una sola regla, `diasModificables` (§7). Los días bloqueados nunca se pintan como
elegidos, llevan candado y `aria-disabled`; el panel enseña qué hay dentro del periodo y cada
botón dice cuántos días cambia; el diálogo dice el resultado exacto («Se desactivarán 8 días:
el 1, el 2, del 5 al 7, el 12, el 13 y el 16 de diciembre. El 3, el 4 y del 8 al 11 de
diciembre no se tocan porque tienen una reserva. El 14 y el 15 de diciembre ya estaban
desactivados.»). Si al confirmar algo cambió, no se guarda y se explica.

### Calendario de la reserva: los días ocupados desaparecían (fallo de v5, ya corregido)

Al elegir «Pasadía», el calendario salta a diciembre y faltaban 14 días: el 3, el 4, del 8 al
11, el 14, el 15, el 17, el 18, el 25 y del 28 al 30 (huecos en blanco). En «Estancia» pasaba
lo mismo (en noviembre faltaban el 29 y el 30), pero se notaba menos.

**Causa:** para el aviso «(no disponible por ahora)» de la portada se añadió en v5 una regla
genérica `.no-disponible { display: none }`. Esa clase ya la usaba `reserva.js` para los días
ocupados o cerrados (`.dia.no-disponible`, tachados). La regla nueva va después en `app.css` y
tiene la misma especificidad que `.dia { display: flex }`: ganaba y ocultaba esos días.

**Arreglo:** el aviso de la portada se marca solo con el atributo `data-servicio-aviso`, sin
clase, y `no-disponible` vuelve a ser solo del calendario. Comprobado: 0 días ocultos en los
dos modos, en claro y oscuro; los ocupados salen tachados y en gris; el aviso de la portada
sigue oculto con los servicios activos y aparece solo en el servicio apagado. Se revisaron las
demás clases que v5 añadió a `app.css`: ninguna choca con una existente. El calendario del
panel no estaba afectado (no carga `app.css`); «Aceptar pasadía» se probó a 360 y 430 px.

---

## 3. Casos de error

«Sí» = resuelto en el frontend. «Parcial» = el frontend hace su parte pero necesita al servidor.

| Caso | Flujo | Frontend | Necesita del backend |
| --- | --- | --- | --- |
| Reservar para hoy | Reserva | Sí: la entrada más temprana es mañana (hora de La Habana); se revisa al enviar y si pasa la medianoche | Rechazar entrada ≤ hoy (La Habana) |
| Salida ≤ entrada | Reserva, alta manual | Sí: el calendario y el formulario lo impiden | Validarlo |
| Periodo con días pendientes, reservados o cerrados | Reserva, alta manual, calendario | Sí: el calendario no deja cruzarlos; el alta manual lista los choques; el panel usa `diasModificables` | Validar disponibilidad con la misma regla |
| Otro cliente reserva las mismas fechas a la vez | Reserva | Parcial: mensaje listo para un 409 (borra las fechas, conserva lo demás); se prueba con `?simular=409` | Responder **409** de forma atómica (transacción o bloqueo) |
| Cliente en el extranjero (otra zona horaria) | Todos | Sí: todas las fechas con `America/Havana` | Usar `America/Havana` también en el servidor |
| Cambio de horario de verano en Cuba | Todos | Sí: los días se cuentan con `Date.UTC`, sin horario de verano | Guardar fechas como `LocalDate` |
| Fin de año y año bisiesto | Todos | Sí: aritmética de días con `Date.UTC` | `LocalDate` |
| Formato del campo de fecha según el teléfono | Transporte, búsqueda | Sí: fecha en palabras bajo el campo y en el resultado de la búsqueda (los formularios del panel siguen con el campo nativo) | — |
| 0 o más de 6 personas | Reserva | Sí: paso «Personas» obligatorio, de 1 a 6 | Validar 1–6 |
| Más de 7 pasajeros | Transporte | Sí: lista de 1 a 7, propuesta con el número de personas | Validar 1–7 |
| 2 habitaciones y muchas personas | Reserva, alta manual | No: falta la regla `[PENDIENTE]` | Aplicarla cuando exista |
| Importe negativo, cero o enorme | Dinero, pagos, pasadía | Sí: mayor que cero y tope de sentido común (100 000 USD; 50 millones de CUP) | Validar con el mismo tope |
| Coma decimal («12,50») | Panel | Sí: se acepta coma y punto | Recibir el número normalizado |
| Tasa CUP vacía, 0 o rara | Panel | Sí: obligatoria, mayor que 0 y plausible (EUR 0,5–2 USD; CUP 1–5000) | Validarla |
| Mes entero desactivado (dividir entre cero) | Calendario, informe | Sí: «Sin datos» en vez de «0 %» | Lo mismo en los informes |
| Servicio apagado con un cliente a mitad de reserva | Reserva | Parcial: se revisa al volver a la pestaña, al volver con «Atrás» y si cambia en otra pestaña; el bloque desaparece y se borra | Rechazar una solicitud con un servicio no ofrecido en esas fechas y decirlo |
| Servicio apagado con reservas que ya lo incluyen | Servicios | Sí: el diálogo las lista por código y dice que se mantienen | Mantenerlas (quizá marcarlas) |
| «Hasta» en el pasado | Servicios | Sí: el campo empieza en hoy y se valida; si ya pasó, vuelve solo y se avisa una vez | Aplicar la misma vuelta (o evaluarla al leer) |
| Envío lento o fallido | Reserva | Sí: «Enviando…», botón desactivado, mensaje y reintento sin perder datos (`?simular=error`) | Códigos de estado claros |
| Tiempo agotado | Reserva | Sí: 15 s y reintento (`?simular=lento`) | Clave de idempotencia para no duplicar al reintentar |
| Sin conexión | Reserva, contacto | Sí: aviso y los datos se quedan (`?simular=sin-red` o sin red real) | — |
| No perder lo escrito | Reserva, contacto | Sí: borrador en `sessionStorage` (solo esa pestaña), se recupera al recargar y se borra al terminar | — |
| Doble toque al enviar | Reserva, contacto | Sí: un envío a la vez; Escape no cierra mientras se envía | Idempotencia |
| Nombres con tildes o ñ | Reserva, panel | Sí (probado «Ñandú Pérez-Gómez»); la búsqueda ignora tildes | UTF-8 en todo; normalizar para buscar |
| Teléfono extranjero | Reserva | Sí: 8–15 cifras con + opcional | Guardar en formato E.164 |
| Correo mal escrito | Reserva | Sí: «¿Quiso decir …?» para dominios frecuentes, también `nauta.cu` | Opcional: correo de verificación |
| Texto muy largo | Todos | Sí: `maxlength` en todos los campos; mensaje de 10 a 1000 | Límites iguales |
| HTML o script en un campo | Todos | Sí: siempre `textContent`; no hay `innerHTML` con datos | Escapar al mostrar (`th:text`) y validar |
| «Atrás» después de enviar | Reserva | Parcial: el navegador conserva la confirmación; el borrador ya se borró | Reconocer un envío duplicado |
| Recargar la confirmación | Reserva | No: la confirmación de la maqueta se pierde | Página de solicitud con código (`GET /reserva/{codigo}`) |
| Reserva pendiente caducada (48 h) | Panel | Sí: aparece «vencida» con qué hacer | Tarea que la caduque y libere las fechas; confirmar las 48 h `[PENDIENTE]` |
| JavaScript desactivado | Todos | Parcial: aviso `noscript`; reglas y precios se leen | Opcional: formulario sin JS |
| Reserva manual que se solapa | Reservas | Sí: se rechaza y solo se ofrecen las habitaciones libres | Validar y responder 409 |
| Cancelar una reserva con pagos | Reservas | Parcial: se dice que lo cobrado sigue anotado | Regla de reembolso `[PENDIENTE]` |
| Borrar un movimiento unido a una reserva | Dinero | Sí: se nombra la reserva y se puede deshacer | Borrado lógico y registro de cambios |
| Dos personas editando a la vez | Panel | No | Bloqueo optimista (versión o ETag) y 409 |
| Caduca la sesión | Panel | No (no hay acceso real) | Autenticación, caducidad y no perder lo escrito |
| «Deshacer» después de salir de la página | Panel | No: el «Deshacer» vive en la página | Deshacer en el servidor o registro de cambios |

---

## 4. Revisiones por perfiles

Ordenadas por impacto. ✅ = arreglado en esta versión.

### 4.1 Diseñador gráfico

1. ✅ Dos familias de letra (Georgia en títulos y la del sistema en el texto). Ahora es una sola, con jerarquía por tamaño y peso; ancho fijo solo para los códigos de reserva.
2. ✅ El bloque Día/Hora rompía la proximidad y la uniformidad (§2).
3. ✅ Mismo icono con dos significados: el candado era «desactivado» y ahora marca «bloqueado». «Desactivado» tiene icono propio (⊖), igual en el botón, el día y el acceso rápido de Inicio.
4. ✅ En la portada, el H1 se repetía en la entradilla y en el subtexto del botón. Ahora cada línea dice algo distinto.
5. Radios distintos (3 px en la web, 6 px en el panel) y dos escalas de espacios. Se ven como dos productos; conviene unificar.
6. La foto de portada es un hueco gris que ocupa media pantalla en el móvil: sin fotos, la primera impresión es de obra.
7. La leyenda del calendario tiene 10 elementos: es mucho para leer de una vez.

### 4.2 Marketing

1. Sin número de WhatsApp ni botón verde: es el canal principal en Cuba. Es lo que más ventas cuesta y está bloqueado por `[PENDIENTE]`.
2. Sin fotos: nadie reserva una casa que no ve. Huecos listos con nombres y tamaños (README).
3. Se rellena todo el formulario y, al final, se dice que la solicitud «todavía no se ha enviado». Mientras no haya servidor, hay que decirlo arriba o cerrar por WhatsApp.
4. ✅ La primera pantalla ya dice qué es (hostal, casa entera), dónde (La Habana, Costamar) y por qué (solo para su grupo, energía solar, WiFi, parqueo).
5. ✅ SEO: título, H1 y descripción por página; JSON-LD con datos ciertos; robots y sitemap. Falta el dominio y la foto para compartir.
6. Faltan señales de confianza: opiniones, historia («Nuestra historia» es `[PENDIENTE]`), dirección confirmada.
7. «Precio a confirmar» en 1 habitación, pasadía y transporte: frena la decisión.

### 4.3 El dueño (unos 70 años, aprendiendo a usar el móvil)

Toques por tarea, desde Inicio:

| Tarea | Toques | Dónde puede dudar |
| --- | --- | --- |
| Encontrar una reserva cuando llama un cliente | 2 + escribir (Buscar reserva → escribir → Ver detalle) | ✅ antes había que bajar por una lista de más de 100 reservas. El campo de fecha sale en el formato del teléfono: el resultado lo repite en palabras |
| Desactivar unos días | 6 (Desactivar días → primer día → último día → Desactivar N días → motivo → Sí); +1 por cada mes que avance | ✅ ya sabe por qué un día no se elige (candado) y qué días cambiarán |
| Anotar un gasto | 6–7 (Anotar gasto → tipo de gasto → cantidad → moneda → Guardar) | Las monedas y las tasas; ✅ ahora se avisa si sobra un cero |
| Dejar de ofrecer el transporte y volver a ofrecerlo | 5 para apagarlo (Más → Servicios y precios → Dejar de ofrecer → hasta cuándo → Sí); 1 para encenderlo desde Inicio | ✅ el aviso de Inicio y el número en «Más» impiden olvidarlo |
| Ver el dinero del mes | 0 (está en Inicio); 1 para el detalle | — |

Pendiente: no hay acceso real con contraseña; un cambio en el calendario no se ve en otras
páginas hasta que exista el servidor (en la maqueta cada página carga sus propios datos); los
precios siguen necesitando «Guardar precios» (con aviso si se sale sin guardar).

### 4.4 Cliente joven cubano (Android de gama media, datos caros, WhatsApp)

1. Sin WhatsApp: no puede preguntar como pregunta siempre.
2. No sabe cómo pagar el anticipo del 50 % (efectivo, transferencia…): `[PENDIENTE]`.
3. Precio en USD sin equivalente en CUP: «tasa vigente» no le dice cuánto paga.
4. Las reglas de música y visitas, clave para un grupo de jóvenes, no están (el texto completo es `[PENDIENTE]`).
5. Sin fotos y sin opiniones, desconfía.
6. ✅ Peso de primera carga, sin fotos: portada 91 KB (25 KB con gzip), reserva 184 KB (49 KB), «Sobre nosotros» 69 KB (19 KB).
7. ✅ No pierde lo escrito si se cae la conexión (borrador) y recibe avisos claros si falla.

---

## 5. Lo que falta o no se pudo cambiar, y por qué

- **Servidor.** Nada se guarda ni se envía de verdad: disponibilidad real, 409, solicitudes, acceso al panel, sesiones e historial dependen del backend.
- **Los servicios son de un solo navegador.** El contrato `casita.servicios.v1` vive en `localStorage`. Si el dueño apaga el transporte en su teléfono, los clientes, en sus teléfonos, **no se enteran** hasta que exista `GET /api/servicios`. Sirve para probar el flujo, no para producción.
- **Cifras de Inicio tras cambiar el calendario.** Se calculan con las mismas funciones, pero en la maqueta cada página carga sus datos de ejemplo (solo los servicios se guardan), así que el cambio no llega a Inicio hasta que haya servidor. Además, hoy Inicio no muestra cifras de días.
- **Compresión y minificado.** Spring Boot no comprime por defecto: con `server.compression.enabled=true` el peso baja unas 3,5 veces (las cifras con gzip de §4.4). No se tocó `application.properties` por las reglas del prompt.
- **Canonical, Open Graph, robots y sitemap** llevan `[PENDIENTE: dominio]`: no son direcciones válidas hasta poner el dominio (en `fragments/head.html`, `robots.txt` y `sitemap.xml`).
- **JSON-LD** sin dirección, teléfono, coordenadas, fotos ni web: están sin confirmar (la dirección del pie lleva un TODO). Se añaden cuando el dueño los confirme.
- **Teléfonos reales y lector de pantalla.** Solo se probó en Firefox sin ventana. Antes de publicar: Safari en iOS (campo de fecha), Chrome en Android y TalkBack o VoiceOver.
- **Pasadía.** Si el dueño la apaga hasta una fecha, el cliente puede elegir días posteriores. Es un ajuste respecto al prompt («antes de elegir fechas, mirar mañana»): mirando solo mañana, nadie podría reservar una pasadía para después de esa fecha.
- **`/public/index`** repite la portada. El canonical lo resuelve; quitar la ruta exige tocar Java.
- **`fragments/layout.html`** está sin uso y tiene texto en inglés («All rights reserved»). Se dejó como estaba.
- **La regla de habitaciones según el número de personas** espera al dueño.

---

## 6. Datos que faltan del dueño `[PENDIENTE]`

1. Dominio de la web.
2. Fotos de la casa (portada, sala, 3 habitaciones, exterior; mejor también piscina y parqueo) y la foto para compartir (1200 × 630). Además, una descripción de cada foto para el `alt`.
3. Número de WhatsApp.
4. Dirección exacta confirmada y enlace del mapa; teléfono confirmado para los datos estructurados.
5. Zona que buscan los clientes (¿Playas del Este? No se añadió).
6. Horas por defecto del transporte (hoy, 09:00 a la ida y a la vuelta).
7. Precio con 1 habitación.
8. Pasadía: precio, horario y máximo de personas.
9. Transporte: precio al aeropuerto y por provincia.
10. Regla de habitaciones según el número de personas.
11. Regla de reembolso al cancelar con pagos hechos.
12. Plazo de respuesta a las solicitudes.
13. Texto completo de las regulaciones (música, visitas, fiestas, horarios).
14. Cómo se paga el anticipo.
15. Política de la tasa en CUP.
16. Si los bebés cuentan en el máximo de 6 personas.
17. Confirmar el plazo de 48 h de las reservas pendientes.
18. «Nuestra historia».

---

## 7. Contrato para el backend

### 7.1 `casita.servicios.v1` → `GET /api/servicios` y `PUT /api/servicios`

```json
{
  "pasadia":    { "activo": true,  "desde": null,         "hasta": null,         "actualizado": "2026-11-28", "reactivado": null },
  "transporte": { "activo": false, "desde": "2026-11-28", "hasta": "2026-12-15", "actualizado": "2026-11-28", "reactivado": null }
}
```

- Fechas `AAAA-MM-DD` en hora de La Habana.
- `desde`: día en que se apagó. `hasta`: **último** día sin el servicio, incluido; `null` + `activo:false` = apagado hasta que el dueño lo vuelva a ofrecer.
- `reactivado` (opcional, solo para el panel): día en que volvió solo. El panel avisa una vez y lo pone a `null`.
- **Vuelta automática:** si `activo` es `false`, `hasta` no es `null` y `hasta` < hoy, el servicio pasa a `activo: true` con `reactivado` = `hasta` + 1 día.
- **Regla de la web**, `servicioDisponible(nombre, entrada, salida)`: no se ofrece si `activo` es `false` y la estancia [entrada, salida] se cruza con [desde, hasta]; si `desde` es `null` se toma el principio de los tiempos, y si `hasta` es `null`, sin fin. Sin fechas, se mira mañana. Una pasadía es un día: entrada = salida.
- **Validar en el PUT:** nombres `pasadia` y `transporte`; `hasta` ≥ hoy; `desde` = hoy al apagar.
- **Al recibir una reserva:** rechazar la que pida un servicio no ofrecido para sus fechas.
- Los **precios** (alojamiento por habitaciones; pasadía con precio, horario y máximo de personas; transporte con aeropuerto y precio por provincia) siguen la forma de `config` en `disponibilidad-ejemplo.js`, con `null` = sin fijar.

### 7.2 Regla `diasModificables(rango, accion)` → validar `PUT /api/bloqueos`

- Entrada: `rango` = lista de días `{ dia, estado, pasado }`, con `estado` ∈ `disponible`, `desactivado`, `pendiente`, `reservado`; `accion` ∈ `desactivar`, `activar`.
- Salida: `{ dias, omitidos: [{ dia, motivo }] }`. Motivos, por prioridad:
  1. `pasado`: un día anterior a hoy (La Habana) nunca cambia.
  2. `reserva`: un día con reserva pendiente o confirmada nunca cambia.
  3. `ya-desactivado`: «desactivar» solo cambia días disponibles.
  4. `ya-disponible`: «activar» solo cambia días desactivados.
- El servidor calcula los estados con **sus** datos y aplica la misma regla. Propuesta: el panel envía `{ accion, desde, hasta, diasEsperados, motivo, nota }`. Si los días que de verdad cambian no coinciden con `diasEsperados`, el servidor responde 409 con `{ dias, omitidos }` y el panel lo explica (el panel ya lo hace en local).

### 7.3 Otros puntos que el panel y la web ya esperan

- `GET /api/reservas?q=&dia=&estado=`:
  - `q` busca en nombre, correo, teléfono y código, sin tildes ni mayúsculas y por palabras. Si `q` son solo cifras, compara cifras sin el prefijo 53 / 0053.
  - `dia` devuelve quién llega, está o se va ese día, sin las canceladas.
- `POST /api/reservas`. Cuerpo según `datosSolicitud()` en `reserva.js`: `tipo`, `entrada`, `salida`, `personas`, `habitaciones`, `transporte` (`trayecto`, `pasajeros`, `tramos[]` con `tramo`, `lugar`, `provincia`, `fecha` y `hora` «HH:MM»), `cliente` (`nombre`, `correo`, `telefono`, `ofertas`) y `aceptaRegulaciones`. Respuestas: 201 creada (con su código) · 409 fechas ya ocupadas · 422 datos no válidos o servicio no ofrecido. Usar una clave de idempotencia para los reintentos.
- Códigos de reserva: `CT-0000`.

---

## 8. Revisión final: jefe, periodista, cliente y juez de software

Lo que cada uno echaría en falta en esta versión alfa (resumen; el detalle está arriba).

- **Jefe:** todavía no entra ni una reserva de verdad. Lo que impide publicar: servidor, WhatsApp, fotos, dominio y la forma de pagar el anticipo. También faltan la política de cancelación y reembolso y un aviso de privacidad completo.
- **Periodista:** la historia es buena (la casa entera, energía solar en tiempos de apagones, Costamar), pero la web no la cuenta: sin historia, sin fotos, sin caras, sin opiniones. Pediría aclarar dónde está: la web dice «Costamar» y el pie, «Alamar, Habana del Este». También, qué cubre exactamente la energía solar.
- **Cliente:** quiere ver la casa, saber el precio en su moneda y cómo pagar, leer las reglas de música y visitas y escribir por WhatsApp. Nada de eso está todavía. Y no quiere enterarse al final de que su solicitud no se envió.
- **Juez de software:** el código cuida la accesibilidad, las fechas de La Habana y los errores, y no depende de librerías. Le falta lo de producción:
  - pruebas automáticas dentro del repositorio;
  - minificado y compresión;
  - el cálculo de «hoy en La Habana» repetido en 5 archivos;
  - archivos muy largos (`reserva.js` tiene unas 2100 líneas);
  - un contrato de servicios en `localStorage` que no sirve entre dispositivos;
  - un panel sin autenticación;
  - pruebas en teléfonos reales.
