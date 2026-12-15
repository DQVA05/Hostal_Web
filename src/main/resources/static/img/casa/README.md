# Fotos de la casa

Huecos preparados en `templates/public/index.html`. Mientras falte un archivo, la página
muestra un marcador «Fotografía pendiente» y no pide la imagen, así que no hay errores 404
ni iconos rotos.

Los nombres describen la foto (ayuda a que Google entienda la imagen) y cada foto de la
galería va en dos tamaños: el móvil descarga la pequeña y ahorra datos.

| Archivo | Uso | Proporción | Tamaño | Peso máximo |
|---|---|---|---|---|
| `casita-de-tercera-portada-640.webp` | Portada, pantallas pequeñas | 4:3 | 640 × 480 px | 60 KB |
| `casita-de-tercera-portada-1280.webp` | Portada, pantallas grandes | 4:3 | 1280 × 960 px | 200 KB |
| `casita-de-tercera-sala-400.webp` / `-800.webp` | Galería: sala | 4:3 | 400 × 300 / 800 × 600 px | 35 / 120 KB |
| `casita-de-tercera-habitacion-1-400.webp` / `-800.webp` | Galería: habitación 1 | 4:3 | 400 × 300 / 800 × 600 px | 35 / 120 KB |
| `casita-de-tercera-habitacion-2-400.webp` / `-800.webp` | Galería: habitación 2 | 4:3 | 400 × 300 / 800 × 600 px | 35 / 120 KB |
| `casita-de-tercera-habitacion-3-400.webp` / `-800.webp` | Galería: habitación 3 | 4:3 | 400 × 300 / 800 × 600 px | 35 / 120 KB |
| `casita-de-tercera-exterior-400.webp` / `-800.webp` | Galería: exterior | 4:3 | 400 × 300 / 800 × 600 px | 35 / 120 KB |
| `casita-de-tercera-compartir.jpg` | Vista previa al compartir el enlace (Open Graph) | 1,91:1 | 1200 × 630 px | 150 KB |

## Notas

- Formato WebP en la página. La foto para compartir va en JPG (WhatsApp y otras redes no
  siempre muestran WebP); su nombre se pone en `fragments/head.html` en lugar de
  `[PENDIENTE: foto]`.
- La portada se recorta a 4:3 en el móvil y a 16:9 en el escritorio (`object-fit: cover`):
  deje el motivo principal en el centro de la foto.
- La portada se carga de inmediato (está en la primera pantalla). El resto lleva
  `loading="lazy"`.
- Fotos que más ayudan a decidir y faltan en la galería: la piscina y el parqueo.

## Cómo activar una foto

1. Copie los archivos en esta carpeta con el nombre exacto de la tabla.
2. En `index.html`, descomente la etiqueta `<img>` que está junto al hueco.
3. Borre el `<div class="foto-marcador">` de ese mismo hueco.
4. Cambie el texto `alt` para que describa lo que se ve en la foto (quite el `[PENDIENTE]`).
