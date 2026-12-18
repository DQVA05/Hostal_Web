# Fotos de la casa

Las usan `templates/public/index.html` (portada y galería) y `fragments/head.html` (vista previa al
compartir). Si una foto no carga, `js/app.js` muestra un marcador en su lugar, sin icono roto.

Los nombres describen la foto (ayuda a que Google entienda la imagen) y cada foto de la
galería va en dos tamaños: el móvil descarga la pequeña y ahorra datos.

| Archivo | Uso | Proporción | Tamaño | Peso máximo |
|---|---|---|---|---|
| `casita-de-tercera-portada-640.webp` / `-1280.webp` | Portada: el patio | 4:3 | 640 × 480 / 1280 × 960 px | 60 / 200 KB |
| `casita-de-tercera-piscina-400.webp` / `-800.webp` | Galería: piscina | 4:3 | 400 × 300 / 800 × 600 px | 35 / 120 KB |
| `casita-de-tercera-patio-400.webp` / `-800.webp` | Galería: comedor del patio | 4:3 | ídem | ídem |
| `casita-de-tercera-habitacion-1-400.webp` / `-800.webp` | Galería: habitación 1 | 4:3 | ídem | ídem |
| `casita-de-tercera-habitacion-2-400.webp` / `-800.webp` | Galería: habitación 2 | 4:3 | ídem | ídem |
| `casita-de-tercera-tv-400.webp` / `-800.webp` | Galería: TV | 4:3 | ídem | ídem |
| `casita-de-tercera-caja-de-seguridad-400.webp` / `-800.webp` | Galería: caja de seguridad | 4:3 | ídem | ídem |
| `casita-de-tercera-compartir.jpg` | Vista previa al compartir el enlace (Open Graph) | 1,91:1 | 1200 × 630 px | 150 KB |

## Notas

- Salen de las fotos del local de diciembre de 2026, recortadas y sin datos EXIF (pueden llevar
  la ubicación GPS). Formato WebP en la página. La foto para compartir va en JPG porque WhatsApp
  y otras redes no siempre muestran WebP.
- La portada se recorta a 4:3 en el móvil y a 16:9 en el escritorio (`object-fit: cover`):
  deje el motivo principal en el centro de la foto.
- La portada se carga de inmediato (está en la primera pantalla). El resto lleva
  `loading="lazy"`.
- Faltan fotos de la sala, la habitación 3, la fachada y el parqueo.

## Cambiar o añadir una foto

1. Copie los archivos en esta carpeta con el nombre exacto de la tabla (o uno nuevo con el mismo patrón).
2. Para una foto nueva, copie una `<figure>` de la galería en `index.html` y cambie su nombre.
3. El texto alternativo (`foto.*` en `messages*.properties`, en los tres idiomas) describe lo que se ve.
