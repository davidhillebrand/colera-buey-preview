/**
 * Configuración de runtime — Cólera Buey (www.colerabuey.ar)
 *
 * PENDIENTES ANTES DE PUBLICAR:
 * 1) Reemplazar `linkedin` cuando exista el perfil definitivo del estudio.
 * 2) Configurar `destinoFormulario` con el endpoint real del backend
 *    (p. ej. '/api/contacto' en el mismo dominio o URL HTTPS).
 * No incluir credenciales, claves privadas ni tokens en este archivo público.
 */
window.CB_CONFIG = {
  instagram: 'https://www.instagram.com/colerabuey',
  linkedin: 'https://www.linkedin.com',
  /**
   * Endpoint real que recibe consultas vía POST JSON:
   *   { nombre, proyecto, correo, mensaje, origen, website }
   * Debe responder HTTP 2xx con Content-Type: application/json y cuerpo { "ok": true }
   * únicamente cuando el mensaje fue efectivamente recibido.
   * Mientras sea `null`, el formulario conserva todo lo escrito y muestra el estado
   * de falla con opción de reintento; nunca simula confirmación ("Llegó.").
   */
  destinoFormulario: null,
  /** Timeout máximo en milisegundos para la solicitud de envío */
  timeoutEnvioMs: 12000
};
