/* Casita de Tercera · SERVICIOS QUE SE OFRECEN (pasadía y transporte) · compartido.
   Lo cargan la web pública (en el <head>, sin defer, para no mostrar un servicio apagado
   ni un instante) y el panel (admin/*.html, antes de comun.js).

   El estado lo decide el dueño en «Servicios y precios» y lo manda el servidor:
     {
       "pasadia":    { "activo": true,  "desde": null,         "hasta": null,         … },
       "transporte": { "activo": false, "desde": "2026-11-28", "hasta": "2026-12-15", … }
     }
   - La web pública lo recibe escrito en la página (window.CASITA_SERVICIOS) y lo renueva con
     GET /api/disponibilidad; el panel, con GET /api/admin/datos. Los dos llaman a poner().
   - Fechas 'AAAA-MM-DD' en hora de La Habana.
   - desde = día en que el dueño lo apagó. hasta = ÚLTIMO día sin el servicio (incluido);
     al día siguiente vuelve solo. hasta null = apagado hasta que el dueño lo vuelva a ofrecer.
   - Sin datos: se ofrecen los dos. El servidor lo comprueba otra vez al recibir la reserva. */
(function () {
  'use strict';

  var NOMBRES = ['pasadia', 'transporte'];
  var ISO = /^\d{4}-\d{2}-\d{2}$/;
  var MS = 86400000;
  var actual = window.CASITA_SERVICIOS || {};

  function dos(n) { return (n < 10 ? '0' : '') + n; }

  function aISO(n) {
    var d = new Date(n * MS);
    return d.getUTCFullYear() + '-' + dos(d.getUTCMonth() + 1) + '-' + dos(d.getUTCDate());
  }

  function numero(iso) {
    return Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10))) / MS;
  }

  /* Hoy en La Habana como 'AAAA-MM-DD' (nunca toISOString: pasa a UTC). */
  function hoy() {
    var ahora = new Date();
    try {
      var p = {};
      new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Havana', year: 'numeric', month: 'numeric', day: 'numeric'
      }).formatToParts(ahora).forEach(function (x) { p[x.type] = x.value; });
      return aISO(Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day)) / MS);
    } catch (e) {
      return aISO(Date.UTC(ahora.getFullYear(), ahora.getMonth(), ahora.getDate()) / MS);
    }
  }

  function sumarDias(iso, cantidad) {
    return aISO(numero(iso) + cantidad);
  }

  function leer() {
    var estado = {};
    NOMBRES.forEach(function (n) {
      estado[n] = actual[n] || { activo: true, desde: null, hasta: null, actualizado: null, reactivado: null };
    });
    return estado;
  }

  function poner(estado) {
    actual = estado || {};
  }

  /* ¿Se ofrece el servicio para una estancia? Se compara con LAS FECHAS DE LA ESTANCIA:
     no se ofrece si está apagado y la estancia [entrada, salida] se cruza con [desde, hasta]
     (hasta null = sin fin). Sin fechas → se mira mañana (la primera fecha que se puede reservar).
     Una pasadía es un solo día: entrada = salida. */
  function servicioDisponible(nombre, entradaISO, salidaISO, estado) {
    var s = (estado || leer())[nombre];
    if (!s || s.activo) { return true; }
    var a = ISO.test(entradaISO || '') ? entradaISO : sumarDias(hoy(), 1);
    var b = ISO.test(salidaISO || '') ? salidaISO : a;
    if (b < a) { var t = a; a = b; b = t; }
    var desde = s.desde || '0000-01-01';
    var hasta = s.hasta || '9999-12-31';
    return !(a <= hasta && b >= desde);
  }

  /* Marca <html data-pasadia="off" data-transporte="off"> antes de pintar: el CSS oculta lo
     que no se ofrece y muestra «(no disponible por ahora)». Sin fechas: se mira mañana. */
  function marcarDocumento() {
    var raiz = document.documentElement;
    NOMBRES.forEach(function (nombre) {
      if (servicioDisponible(nombre)) {
        raiz.removeAttribute('data-' + nombre);
      } else {
        raiz.setAttribute('data-' + nombre, 'off');
      }
    });
  }

  window.CasitaServicios = { leer: leer, poner: poner, servicioDisponible: servicioDisponible };

  marcarDocumento();
})();
