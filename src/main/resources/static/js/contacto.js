/* Casita de Tercera: bloque de contacto de la portada.
   - Validación en el navegador: correo obligatorio y mensaje de 10 a 1000 caracteres.
   - Contador de caracteres en vivo (el lector de pantalla lo oye al dejar de escribir).
   - Campo trampa para robots: si viene relleno, el servidor responde bien y no guarda nada.
   - Estado de éxito con foco en su título.
   - Borrador en sessionStorage (solo esta pestaña): si falla la conexión o se recarga la
     página, lo escrito no se pierde. Se borra al enviarse.
   - Sin conexión: avisa y no borra nada. Mientras «envía», el botón no admite otro toque.
   Envío: POST /api/contacto (js/api.js). El dueño lo lee en «Mensajes», en el panel. */
(function () {
  'use strict';

  const $ = function (id) { return document.getElementById(id); };
  const formulario = $('formulario-contacto');
  if (!formulario) {
    return;
  }

  const el = {
    nombre: $('contacto-nombre'),
    correo: $('contacto-correo'),
    correoError: $('contacto-correo-error'),
    mensaje: $('contacto-mensaje'),
    mensajeError: $('contacto-mensaje-error'),
    contador: $('contacto-contador'),
    anuncio: $('contacto-contador-anuncio'),
    ofertas: $('contacto-ofertas'),
    trampa: $('contacto-web'),
    estado: $('contacto-estado'),
    exito: $('contacto-exito'),
    exitoTitulo: $('contacto-exito-titulo'),
    exitoTexto: $('contacto-exito-texto'),
    otro: $('contacto-otro'),
    enviar: formulario.querySelector('button[type="submit"]')
  };

  /* ---------- Borrador (sessionStorage, solo esta pestaña) ---------- */
  const CLAVE_BORRADOR = 'casita.borrador.contacto.v1';
  function guardarBorrador() {
    try {
      window.sessionStorage.setItem(CLAVE_BORRADOR, JSON.stringify({
        nombre: el.nombre.value, correo: el.correo.value, mensaje: el.mensaje.value, ofertas: el.ofertas.checked
      }));
    } catch (e) { /* sin almacenamiento */ }
  }
  function borrarBorrador() {
    try { window.sessionStorage.removeItem(CLAVE_BORRADOR); } catch (e) { /* sin almacenamiento */ }
  }
  (function recuperarBorrador() {
    let b = null;
    try { b = JSON.parse(window.sessionStorage.getItem(CLAVE_BORRADOR) || 'null'); } catch (e) { b = null; }
    if (!b || typeof b !== 'object') { return; }
    if (typeof b.nombre === 'string') { el.nombre.value = b.nombre.slice(0, 80); }
    if (typeof b.correo === 'string') { el.correo.value = b.correo.slice(0, 254); }
    if (typeof b.mensaje === 'string') { el.mensaje.value = b.mensaje.slice(0, 1000); }
    el.ofertas.checked = Boolean(b.ofertas);
  })();
  formulario.addEventListener('input', guardarBorrador);
  formulario.addEventListener('change', guardarBorrador);

  const MINIMO = 10;
  const MAXIMO = 1000;
  // La misma regla de correo que la página de reserva.
  const RE_CORREO = /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)*\.[A-Za-z]{2,}$/;

  /* Escribe (o borra) el error de un campo: icono + texto, aria-invalid y aria-describedby. */
  function mostrarError(campo, nodo, ayuda, texto) {
    nodo.textContent = '';
    if (texto) {
      const prefijo = document.createElement('span');
      prefijo.className = 'solo-lectores';
      prefijo.textContent = 'Error: ';
      nodo.appendChild(prefijo);
      nodo.appendChild(document.createTextNode(texto));
      campo.setAttribute('aria-invalid', 'true');
      campo.setAttribute('aria-describedby', ayuda + ' ' + nodo.id);
    } else {
      campo.removeAttribute('aria-invalid');
      campo.setAttribute('aria-describedby', ayuda);
    }
    nodo.hidden = !texto;
  }

  function errorCorreo() {
    const v = el.correo.value.trim();
    if (!v) { return 'Escriba su correo electrónico para poder responderle.'; }
    if (v.length > 254 || !RE_CORREO.test(v) || v.split('@')[0].length > 64) {
      return 'Revise el correo: debe tener la forma usuario@dominio.com.';
    }
    return '';
  }

  function errorMensaje() {
    const largo = el.mensaje.value.trim().length;
    if (!largo) { return 'Escriba su mensaje.'; }
    if (largo < MINIMO) { return 'El mensaje debe tener al menos ' + MINIMO + ' caracteres (ahora tiene ' + largo + ').'; }
    if (largo > MAXIMO) { return 'El mensaje no puede superar los ' + MAXIMO + ' caracteres.'; }
    return '';
  }

  const campos = [
    { input: el.correo, error: el.correoError, ayuda: 'contacto-correo-ayuda', validar: errorCorreo,
      limpiar: function () { el.correo.value = el.correo.value.trim(); } },
    { input: el.mensaje, error: el.mensajeError, ayuda: 'contacto-mensaje-ayuda contacto-contador', validar: errorMensaje,
      limpiar: function () {} }
  ];

  function validarCampo(c) {
    c.limpiar();
    const texto = c.validar();
    mostrarError(c.input, c.error, c.ayuda, texto);
    return !texto;
  }

  campos.forEach(function (c) {
    c.input.addEventListener('blur', function () {
      // Al salir de un campo vacío que aún no se ha intentado enviar, no se regaña.
      if (c.input.value.trim() || c.input.getAttribute('aria-invalid') === 'true') {
        validarCampo(c);
      }
    });
    c.input.addEventListener('input', function () {
      // Al corregir, el error desaparece en cuanto el dato es válido.
      if (c.input.getAttribute('aria-invalid') === 'true' && !c.validar()) {
        mostrarError(c.input, c.error, c.ayuda, '');
      }
    });
  });

  /* ---------- Contador en vivo ---------- */
  let esperaAnuncio = null;
  function actualizarContador() {
    const largo = el.mensaje.value.length;
    el.contador.textContent = largo + ' de ' + MAXIMO + ' caracteres';
    el.contador.classList.toggle('cerca-del-limite', largo >= MAXIMO - 100);
    // El anuncio para lectores de pantalla espera a que se deje de escribir.
    window.clearTimeout(esperaAnuncio);
    esperaAnuncio = window.setTimeout(function () {
      if (largo === 0) {
        el.anuncio.textContent = '';
      } else if (largo < MINIMO) {
        el.anuncio.textContent = 'Lleva ' + largo + ' caracteres. El mínimo es ' + MINIMO + '.';
      } else if (largo >= MAXIMO) {
        el.anuncio.textContent = 'Ha llegado al máximo de ' + MAXIMO + ' caracteres.';
      } else if (largo >= MAXIMO - 100) {
        el.anuncio.textContent = 'Quedan ' + (MAXIMO - largo) + ' caracteres.';
      } else {
        el.anuncio.textContent = '';
      }
    }, 900);
  }
  el.mensaje.addEventListener('input', actualizarContador);

  /* ---------- Envío ---------- */
  function mostrarExito() {
    const nombre = el.nombre.value.trim().replace(/\s+/g, ' ');
    el.exitoTitulo.textContent = nombre ? '¡Gracias por escribirnos, ' + nombre + '!' : '¡Gracias por escribirnos!';
    el.exitoTexto.textContent = 'Sus ideas nos ayudan a mejorar la casa.' +
      (el.ofertas.checked ? ' Ha pedido recibir ofertas futuras.' : '');
    formulario.hidden = true;
    el.exito.hidden = false;
    el.exitoTitulo.focus();
  }

  formulario.addEventListener('submit', function (evento) {
    evento.preventDefault();
    el.estado.textContent = '';

    const conError = campos.filter(function (c) { return !validarCampo(c); });
    if (conError.length) {
      el.estado.textContent = conError.length === 1 ? 'Hay 1 dato por revisar.' : 'Hay ' + conError.length + ' datos por revisar.';
      conError[0].input.focus();
      return;
    }

    // Mientras llega la respuesta, el botón queda desactivado (sin envíos dobles). Si falla, se
    // avisa y no se pierde nada: lo escrito sigue ahí.
    el.enviar.disabled = true;
    el.estado.textContent = 'Enviando su mensaje…';
    window.CasitaApi.pedir('POST', '/api/contacto', {
      nombre: el.nombre.value.trim(), correo: el.correo.value, mensaje: el.mensaje.value.trim(),
      ofertas: el.ofertas.checked, web: el.trampa ? el.trampa.value : ''
    }).then(function () {
      el.estado.textContent = '';
      borrarBorrador();
      mostrarExito();
    }, function (fallo) {
      el.estado.textContent = fallo.mensaje || (fallo.tipo === 'sin-red'
        ? 'No hay conexión a internet. Su mensaje sigue aquí: cuando vuelva la conexión, pulse «Enviar mensaje» otra vez.'
        : 'No pudimos enviar su mensaje. Sigue aquí: pulse «Enviar mensaje» para intentarlo de nuevo.');
    }).then(function () { el.enviar.disabled = false; });
  });

  el.otro.addEventListener('click', function () {
    formulario.reset();
    campos.forEach(function (c) { mostrarError(c.input, c.error, c.ayuda, ''); });
    actualizarContador();
    el.estado.textContent = '';
    el.exito.hidden = true;
    formulario.hidden = false;
    el.correo.focus();
  });

  actualizarContador();
})();
