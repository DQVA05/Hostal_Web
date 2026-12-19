/* Casita de Tercera · llamadas al servidor · compartido por la web pública y el panel.
   CasitaApi.pedir('POST', '/api/…', datos) → promesa con la respuesta (null si viene vacía).
   Si falla, se rechaza con un error que dice qué pasó:
     tipo: 'sin-red' (no hay conexión) · 'tiempo' (el servidor no contestó) · 'http' (respondió con error)
     estado: código HTTP (0 si no hubo respuesta) · mensaje: texto del servidor para la persona, o ''. */
(function () {
  'use strict';

  var TIEMPO_MAXIMO = 20000;

  function cookie(nombre) {
    var m = new RegExp('(?:^|; )' + nombre + '=([^;]*)').exec(document.cookie);
    return m ? decodeURIComponent(m[1]) : '';
  }

  function fallo(tipo, estado, mensaje) {
    var e = new Error(tipo + (estado ? ' ' + estado : ''));
    e.tipo = tipo;
    e.estado = estado || 0;
    e.mensaje = mensaje || '';
    return e;
  }

  function llamar(metodo, ruta, cuerpo) {
    var control = new AbortController();
    var limite = setTimeout(function () { control.abort(); }, TIEMPO_MAXIMO);
    var opciones = { method: metodo, credentials: 'same-origin', cache: 'no-store', signal: control.signal,
      headers: { Accept: 'application/json' } };
    if (metodo !== 'GET') { opciones.headers['X-XSRF-TOKEN'] = cookie('XSRF-TOKEN'); }
    if (cuerpo instanceof URLSearchParams) {
      opciones.body = cuerpo;
    } else if (cuerpo !== undefined) {
      opciones.headers['Content-Type'] = 'application/json';
      opciones.body = JSON.stringify(cuerpo);
    }
    return fetch(ruta, opciones).then(function (r) {
      return r.text().then(function (texto) {
        clearTimeout(limite);
        var datos = null;
        try { datos = texto ? JSON.parse(texto) : null; } catch (e) { datos = null; }
        if (!r.ok) { throw fallo('http', r.status, datos && datos.mensaje); }
        return datos;
      });
    }).catch(function (e) {
      clearTimeout(limite);
      if (e.tipo) { throw e; }
      throw fallo(e.name === 'AbortError' ? 'tiempo' : 'sin-red');
    });
  }

  /* El servidor exige devolverle la cookie XSRF-TOKEN. Falta si la página salió de la caché y
     cambia al entrar o salir del panel: entonces se pide otra y se repite UNA vez. */
  function pedir(metodo, ruta, cuerpo) {
    if (metodo === 'GET') { return llamar(metodo, ruta); }
    var preparar = cookie('XSRF-TOKEN') ? Promise.resolve() : llamar('GET', '/api/csrf');
    return preparar.then(function () {
      return llamar(metodo, ruta, cuerpo);
    }).catch(function (e) {
      if (e.estado !== 403) { throw e; }
      return llamar('GET', '/api/csrf').then(function () { return llamar(metodo, ruta, cuerpo); });
    });
  }

  /* Identificador de un envío: si se reintenta con el mismo, el servidor no lo guarda dos veces. */
  function clave() {
    var b = window.crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 0x0f) | 0x40;
    b[8] = (b[8] & 0x3f) | 0x80;
    var h = Array.prototype.map.call(b, function (x) { return (x + 256).toString(16).slice(1); }).join('');
    return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].join('-');
  }

  window.CasitaApi = { pedir: pedir, clave: clave };
})();
