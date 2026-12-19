/* Demostración en GitHub Pages: allí no hay servidor. Responde aquí a las llamadas a /api, para poder
   recorrer la reserva y el contacto hasta el final, y avisa arriba de que no se envía nada. */
(function () {
  'use strict';

  var AVISO = {
    es: 'Demostración: esta copia no envía reservas ni mensajes.',
    en: 'Demo: this copy does not send bookings or messages.',
    fr: 'Démonstration : cette copie n’envoie ni réservations ni messages.'
  };
  var RESERVA = { codigo: 'DEMO', total: null, anticipo: null, transportePrecio: null };
  var fetchReal = window.fetch;

  function responder(cuerpo) {
    return Promise.resolve(new Response(cuerpo, { status: 200, headers: { 'Content-Type': 'application/json' } }));
  }

  window.fetch = function (ruta) {
    var api = /\/api\/(csrf|contacto|disponibilidad|reservas)$/.exec(new URL(String(ruta), location.href).pathname);
    if (!api) { return fetchReal.apply(window, arguments); }
    if (api[1] === 'reservas') { return responder(JSON.stringify(RESERVA)); }
    if (api[1] === 'disponibilidad') { return responder(JSON.stringify(window.DISPONIBILIDAD || null)); }
    return responder('');
  };

  document.addEventListener('DOMContentLoaded', function () {
    var aviso = document.createElement('p');
    aviso.className = 'demo-aviso';
    aviso.setAttribute('role', 'note');
    aviso.textContent = AVISO[document.documentElement.lang] || AVISO.es;
    aviso.style.cssText = 'margin:0;padding:.5rem 1rem;text-align:center;font-weight:600;'
      + 'background:var(--principal);color:var(--sobre-principal)';
    document.body.prepend(aviso);
  });
})();
