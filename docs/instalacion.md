# Instalación y mantenimiento · Casita de Tercera

## 1. En su computadora

1. PostgreSQL con una base `costamar` cuyo dueño sea el usuario `hostal` (ver README).
2. Copie `src/atad.env.ejemplo` como `src/atad.env` y rellene:
   - `DB_PASSWORD`: la contraseña de `hostal` en PostgreSQL.
   - `ADMIN_USUARIO` y `ADMIN_CLAVE`: con lo que se entra al panel (10 caracteres como mínimo).
3. `./mvnw spring-boot:run` y abra <http://localhost:8080> (web) y <http://localhost:8080/admin> (panel).

Las tablas se crean solas la primera vez (Flyway). **Nunca edite una migración que ya se ejecutó**:
para cambiar el esquema, cree `V2__….sql`.

## 2. En el servidor

```bash
./mvnw clean package          # ejecuta las pruebas y deja target/hostal-web-0.0.1-SNAPSHOT.jar
```

Variables de entorno:

| Variable | Para qué |
| --- | --- |
| `SPRING_PROFILES_ACTIVE=prod` | Cookies solo por HTTPS, caché de 1 hora para estilos y scripts, IP real detrás del proxy |
| `SITIO_URL` | Dirección pública sin barra final, p. ej. `https://ejemplo.com`. La usan Google y las redes sociales |
| `CREADOR_URL` | Web del desarrollador para el botón «¿Quiere una web como esta?» del pie. Vacía, el botón no lleva a ninguna parte |
| `DB_URL`, `DB_USUARIO`, `DB_PASSWORD` | Base de datos |
| `ADMIN_USUARIO`, `ADMIN_CLAVE` | Acceso al panel |

La aplicación tiene que ir **detrás de un proxy con HTTPS** (nginx, Caddy…) en el mismo servidor: con el
perfil `prod` no se puede entrar al panel por HTTP. El proxy debe enviar `X-Forwarded-For` y
`X-Forwarded-Proto`; sin el primero, todos los visitantes parecerían el mismo y compartirían el límite de
10 envíos por hora.

## 3. Copias de seguridad

Una copia diaria a las 3:00, guardando los últimos 30 días (`crontab -e` del usuario del servidor, con la
contraseña en `~/.pgpass`):

```cron
0 3 * * * pg_dump -h localhost -U hostal -n public -Fc costamar > ~/copias/costamar-$(date +\%F).dump && find ~/copias -name '*.dump' -mtime +30 -delete
```

Copie esos archivos de vez en cuando **fuera del servidor**. Para recuperar una copia, con la aplicación parada:

```bash
pg_restore -h localhost -U hostal -d costamar --clean --if-exists costamar-2026-12-15.dump
```

## 4. Se olvidó la contraseña del panel

Ponga una nueva en `ADMIN_CLAVE` y reinicie la aplicación: la cambia al arrancar. Tras 8 intentos fallidos
hay que esperar 15 minutos.

## 5. Reglas que conviene recordar

- Una reserva **pendiente ocupa sus fechas** hasta que el dueño la confirma o la cancela. No caduca sola: a
  las 48 h el panel avisa de que venció el plazo.
- El depósito se calcula solo sobre la casa. El transporte se cobra aparte y se anota en «Dinero».
- El panel propone la última tasa de cambio que se usó. No consulta ninguna página externa.
- Las fechas son siempre las de La Habana. Mantenga Java y el sistema actualizados: las reglas del horario
  de verano de Cuba cambian (en el invierno 2026–2027 no se atrasa el reloj).
