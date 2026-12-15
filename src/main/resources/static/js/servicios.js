/* Casita de Tercera · SERVICIOS QUE SE OFRECEN (pasadía y transporte) · compartido.
   Lo cargan la web pública (en el <head>, sin defer, para no mostrar un servicio apagado
   ni un instante) y el panel (admin/*.html, antes de comun.js).

   Contrato TEMPORAL hasta que exista el servidor. localStorage, clave 'casita.servicios.v1':
     {
       "pasadia":    { "activo": true,  "desde": null,         "hasta": null,         "actualizado": "2026-11-28" },
       "transporte": { "activo": false, "desde": "2026-11-28", "hasta": "2026-12-15", "actualizado": "2026-11-28" }
     }
   - Fechas 'AAAA-MM-DD' en hora de La Habana.
   - desde = día en que el dueño lo apagó. hasta = ÚLTIMO día sin el servicio (incluido);
     al día siguiente vuelve solo. activo:false + hasta:null = apagado hasta que el dueño
     lo vuelva a ofrecer.
   - "reactivado" (opcional, solo para el panel): día en que volvió solo porque pasó "hasta".
     El panel lo usa para avisar una vez en Inicio y después lo pone a null.
   - Falta la clave o el JSON está mal → los dos servicios activos + console.warn.
   Es la ÚNICA excepción a «localStorage solo para el tema».
   TODO backend: GET /api/servicios (web y panel) · PUT /api/servicios (panel). */
(function () {
  'use strict';

  var CLAVE = 'casita.servicios.v1';
  var NOMBRES = ['pasadia', 'transporte'];
  var ISO = /^\d{4}-\d{2}-\d{2}$/;
  var MS = 86400000;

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

  function activo() {
    return { activo: true, desde: null, hasta: null, actualizado: null, reactivado: null };
  }

  function porDefecto() {
    return { pasadia: activo(), transporte: activo() };
  }

  function fechaOnull(v) {
    return typeof v === 'string' && ISO.test(v) ? v : null;
  }

  /* Un servicio leído del almacenamiento. Si no tiene la forma esperada → null. */
  function normalizar(s) {
    if (!s || typeof s !== 'object' || typeof s.activo !== 'boolean') { return null; }
    if (s.activo) {
      return { activo: true, desde: null, hasta: null, actualizado: fechaOnull(s.actualizado),
        reactivado: fechaOnull(s.reactivado) };
    }
    return { activo: false, desde: fechaOnull(s.desde), hasta: fechaOnull(s.hasta),
      actualizado: fechaOnull(s.actualizado), reactivado: null };
  }

  var avisados = {};
  function avisar(texto) {
    if (avisados[texto]) { return; }   // una vez por página, no en cada lectura
    avisados[texto] = true;
    if (window.console && window.console.warn) { window.console.warn('[servicios] ' + texto); }
  }

  /* Estado de los dos servicios. Nunca falla: ante cualquier problema, todo activo. */
  function leer() {
    var texto = null;
    try {
      texto = window.localStorage.getItem(CLAVE);
    } catch (e) {
      avisar('No se puede leer el almacenamiento del navegador: se ofrecen los dos servicios.');
      return porDefecto();
    }
    if (texto === null) {
      avisar('No hay configuración guardada (' + CLAVE + '): se ofrecen los dos servicios.');
      return porDefecto();
    }
    var datos;
    try {
      datos = JSON.parse(texto);
    } catch (e) {
      avisar('La configuración guardada no es un JSON válido: se ofrecen los dos servicios.');
      return porDefecto();
    }
    var estado = porDefecto();
    NOMBRES.forEach(function (nombre) {
      var s = normalizar(datos && datos[nombre]);
      if (s) {
        estado[nombre] = s;
      } else {
        avisar('Falta «' + nombre + '» o está mal escrito: se ofrece.');
      }
    });
    return estado;
  }

  /* Guarda el estado completo. Devuelve false si el navegador no deja guardar. */
  function guardar(estado) {
    try {
      window.localStorage.setItem(CLAVE, JSON.stringify(estado));
      return true;
    } catch (e) {
      avisar('No se pudo guardar la configuración en este navegador.');
      return false;
    }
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
  function marcarDocumento(entradaISO, salidaISO) {
    var raiz = document.documentElement;
    var estado = leer();
    NOMBRES.forEach(function (nombre) {
      if (servicioDisponible(nombre, entradaISO, salidaISO, estado)) {
        raiz.removeAttribute('data-' + nombre);
      } else {
        raiz.setAttribute('data-' + nombre, 'off');
      }
    });
  }

  window.CasitaServicios = {
    CLAVE: CLAVE,
    NOMBRES: NOMBRES,
    hoy: hoy,
    sumarDias: sumarDias,
    leer: leer,
    guardar: guardar,
    porDefecto: porDefecto,
    servicioDisponible: servicioDisponible,
    marcarDocumento: marcarDocumento
  };
  // Nombre corto pedido para la web pública.
  window.servicioDisponible = servicioDisponible;

  marcarDocumento();
})();
