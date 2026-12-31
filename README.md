# Cólera Buey — Landing de lanzamiento (`www.colerabuey.ar`)

Implementación estática, accesible, endurecida y adaptable de la landing de lanzamiento de **Cólera Buey** (edición 24, sin sección de Proyectos).

## Estructura del proyecto

- `index.html` — Estructura semántica completa en `es-AR` (legible incluso sin JavaScript), metadatos Open Graph / Twitter / canonical y carga de tipografías desde **Google Fonts** (`Space Grotesk 700`, `Oswald 700`, `Inter 400/500/700`).
- `404.html` — Página de error 404 alineada con la identidad visual y CSP estricta.
- `css/tokens.css` — Paleta oficial en uso, tipografías y tokens de ritmo y tiempos.
- `css/styles.css` — Maquetación adaptable (`320 px` a `1920 px`, vistas maestras `1440 px` y `414 px`, soporte `prefers-reduced-motion` y autocompletado CSS).
- `css/404.css` — Estilos dedicados para `404.html`.
- `js/boot.js` — Script mínimo externo para alternar `no-js → js` y evitar parpadeo en la apertura sin requerir `'unsafe-inline'` en CSP.
- `js/config.js` — Configuración de runtime (`instagram`, `linkedin`, `destinoFormulario`, `timeoutEnvioMs`).
- `js/main.js` — Menú móvil accesible (`inert` en fondo), navegación exacta por anclas, telones de color por cambio de sección con pausa de lectura (`1–2` scrolls) y ascenso continuo amortiguado, acordeón exclusivo de servicios (`inert` en paneles cerrados), escenas narrativas (`SIEMPRE`, `FUIMOS`, `Globo y ladrillo` sobre blanco puro, brisa orgánica de 3 ondas en la flor) y formulario de seis estados con contador progresivo (`750 / 1000`), contrato JSON endurecido y honeypot anti-spam.
- `assets/` — Solo recursos activos de producción: favicons (`16/32/48/180 px` + `.ico`), SVGs de marca en uso, tarjeta Open Graph (`1200×630`), fotografías WebP optimizadas desde originales y capas de movimiento.
- `.htaccess` — Cabeceras de seguridad (CSP estricta con Google Fonts, HSTS, `nosniff`, `Referrer-Policy`, `Permissions-Policy`), caché diferenciada, compresión Gzip y `ErrorDocument 404`.
- `robots.txt` y `sitemap.xml` — Preparados para `https://www.colerabuey.ar/`.

## Cómo ejecutar localmente

El sitio no requiere compilación ni dependencias de build. Desde esta carpeta:

```powershell
python -m http.server 8080 --bind 127.0.0.1
```

Luego abrí `http://127.0.0.1:8080/` en el navegador.

## Configuración antes de publicar en `www.colerabuey.ar`

1. **Enlace de LinkedIn:** actualizar `linkedin` en [`js/config.js`](js/config.js), en el enlace estático de `index.html` y en `sameAs` del JSON-LD una vez creado el perfil definitivo del estudio (**Instagram** ya apunta a `https://www.instagram.com/colerabuey`).
2. **Redirección HTTPS + `www`:** descomentar el bloque `RewriteRule` en [`.htaccess`](.htaccess) una vez que el certificado SSL esté activo en `www.colerabuey.ar`.
3. **Endpoint real de contacto (`destinoFormulario`):** configurar la ruta del backend en [`js/config.js`](js/config.js) (idealmente en el mismo origen, p. ej. `'/api/contacto'`, para evitar CORS y no abrir `connect-src` en CSP).
4. **Rotación de caché en futuros cambios:** al editar CSS o JS después de publicar, incrementar `?v=1 → ?v=2` en `index.html` y `404.html` para invalidar la caché de 7 días en clientes existentes.

### Contrato endurecido del backend de contacto (`POST`)

- **Método y encabezados:** `POST` con `Content-Type: application/json` y `Accept: application/json`.
- **Cuerpo JSON enviado:**
  ```json
  {
    "nombre": "Nombre (máx. 80 caracteres)",
    "proyecto": "Proyecto opcional (máx. 100 caracteres, puede ser cadena vacía)",
    "correo": "persona@ejemplo.com (máx. 254 caracteres)",
    "mensaje": "Texto del mensaje (máx. 1000 caracteres)",
    "origen": "https://www.colerabuey.ar/",
    "website": ""
  }
  ```
- **Confirmación obligatoria:** el frontend **solo** muestra `"Llegó."` cuando el servidor responde **HTTP `2xx`**, `Content-Type: application/json` y cuerpo JSON `{ "ok": true }`. Si recibe HTML, `4xx/5xx`, timeout o `destinoFormulario: null`, conserva todo lo escrito y muestra el estado de falla con `"Reintentar"`.
- **Requisitos mínimos en el servidor:**
  1. Verificar `Origin` / `Referer` permitido (`https://www.colerabuey.ar`).
  2. Descartar silenciosamente si `website` (honeypot) viene con contenido.
  3. Validar tipos, obligatoriedad (`nombre`, `correo`, `mensaje`) y longitudes máximas (`80 / 100 / 254 / 1000`).
  4. Aplicar *rate limiting* por IP (p. ej. máx. 5 envíos cada 15 min → HTTP `429`).
  5. Enviar correo mediante API transaccional (Resend / Postmark / SMTP autenticado del hosting con SPF, DKIM y DMARC) usando `Reply-To` con el correo del visitante y credenciales **exclusivamente** en variables de entorno del servidor.
  6. Si el endpoint corre en otro dominio, habilitar CORS solo para `https://www.colerabuey.ar` y agregar ese origen a `connect-src` en `.htaccess`.

## Nota sobre hosting Nginx / Cloudflare Pages

Si el hosting contratado usa **Nginx** o **Cloudflare Pages** en lugar de Apache, replicar las cabeceras de `.htaccess` en la configuración del servidor (`add_header` en Nginx o archivo `_headers` en Cloudflare Pages) manteniendo la misma CSP:

```text
default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests
```
