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

  /* Textos en cada idioma (el de la página: <html lang>). Mismas claves en los tres. */
  const TEXTOS = {
    es: {
      errorPrefijo: 'Error: ',
      escribaCorreo: 'Escriba su correo electrónico para poder responderle.',
      correoForma: 'Revise el correo: debe tener la forma usuario@dominio.com.',
      escribaMensaje: 'Escriba su mensaje.',
      mensajeCorto: (min, n) => `El mensaje debe tener al menos ${min} caracteres (ahora tiene ${n}).`,
      mensajeLargo: max => `El mensaje no puede superar los ${max} caracteres.`,
      contador: (n, max) => `${n} de ${max} caracteres`,
      anuncioMinimo: (n, min) => `Lleva ${n} caracteres. El mínimo es ${min}.`,
      anuncioMaximo: max => `Ha llegado al máximo de ${max} caracteres.`,
      anuncioQuedan: n => `Quedan ${n} caracteres.`,
      graciasNombre: n => `¡Gracias por escribirnos, ${n}!`,
      gracias: '¡Gracias por escribirnos!',
      respondemos: 'Le responderemos lo antes posible.',
      pidioOfertas: 'Ha pedido recibir ofertas futuras.',
      datosPorRevisar: n => n === 1 ? 'Hay 1 dato por revisar.' : `Hay ${n} datos por revisar.`,
      enviando: 'Enviando su mensaje…',
      sinRed: 'No hay conexión a internet. Su mensaje sigue aquí: cuando vuelva la conexión, pulse «Enviar mensaje» otra vez.',
      error: 'No pudimos enviar su mensaje. Sigue aquí: pulse «Enviar mensaje» para intentarlo de nuevo.',
      muchos: 'Recibimos demasiados envíos seguidos desde su conexión. Espere una hora o llámenos por teléfono.',
      rechazado: 'No pudimos aceptar su mensaje. Llámenos o escríbanos por WhatsApp.'
    },
    en: {
      errorPrefijo: 'Error: ',
      escribaCorreo: 'Enter your email address so we can reply.',
      correoForma: 'Check the email: it must look like name@domain.com.',
      escribaMensaje: 'Write your message.',
      mensajeCorto: (min, n) => `The message must be at least ${min} characters long (it now has ${n}).`,
      mensajeLargo: max => `The message cannot be longer than ${max} characters.`,
      contador: (n, max) => `${n} of ${max} characters`,
      anuncioMinimo: (n, min) => `${n} characters so far. The minimum is ${min}.`,
      anuncioMaximo: max => `You have reached the maximum of ${max} characters.`,
      anuncioQuedan: n => `${n} characters left.`,
      graciasNombre: n => `Thank you for writing to us, ${n}!`,
      gracias: 'Thank you for writing to us!',
      respondemos: 'We will reply as soon as possible.',
      pidioOfertas: 'You asked to receive future offers.',
      datosPorRevisar: n => n === 1 ? '1 detail to check.' : `${n} details to check.`,
      enviando: 'Sending your message…',
      sinRed: 'There is no internet connection. Your message is still here: when the connection is back, tap “Send message” again.',
      error: 'We could not send your message. It is still here: tap “Send message” to try again.',
      muchos: 'We received too many messages in a row from your connection. Wait an hour or call us.',
      rechazado: 'We could not accept your message. Call us or message us on WhatsApp.'
    },
    fr: {
      errorPrefijo: 'Erreur : ',
      escribaCorreo: 'Indiquez votre adresse e-mail pour que nous puissions vous répondre.',
      correoForma: 'Vérifiez l’adresse e-mail : elle doit avoir la forme nom@domaine.com.',
      escribaMensaje: 'Écrivez votre message.',
      mensajeCorto: (min, n) => `Le message doit comporter au moins ${min} caractères (il en a ${n}).`,
      mensajeLargo: max => `Le message ne peut pas dépasser ${max} caractères.`,
      contador: (n, max) => `${n} sur ${max} caractères`,
      anuncioMinimo: (n, min) => `${n} caractères pour l’instant. Le minimum est de ${min}.`,
      anuncioMaximo: max => `Vous avez atteint le maximum de ${max} caractères.`,
      anuncioQuedan: n => `Il reste ${n} caractères.`,
      graciasNombre: n => `Merci de nous avoir écrit, ${n} !`,
      gracias: 'Merci de nous avoir écrit !',
      respondemos: 'Nous vous répondrons dès que possible.',
      pidioOfertas: 'Vous avez demandé à recevoir de futures offres.',
      datosPorRevisar: n => n === 1 ? '1 information à vérifier.' : `${n} informations à vérifier.`,
      enviando: 'Envoi de votre message…',
      sinRed: 'Pas de connexion internet. Votre message est toujours là : quand la connexion revient, touchez « Envoyer le message » à nouveau.',
      error: 'Nous n’avons pas pu envoyer votre message. Il est toujours là : touchez « Envoyer le message » pour réessayer.',
      muchos: 'Nous avons reçu trop de messages d’affilée depuis votre connexion. Attendez une heure ou appelez-nous.',
      rechazado: 'Nous n’avons pas pu accepter votre message. Appelez-nous ou écrivez-nous sur WhatsApp.'
    }
  };
  const IDIOMA = TEXTOS[document.documentElement.lang] ? document.documentElement.lang : 'es';
  const T = TEXTOS[IDIOMA];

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
      prefijo.textContent = T.errorPrefijo;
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
    if (!v) { return T.escribaCorreo; }
    if (v.length > 254 || !RE_CORREO.test(v) || v.split('@')[0].length > 64) {
      return T.correoForma;
    }
    return '';
  }

  function errorMensaje() {
    const largo = el.mensaje.value.trim().length;
    if (!largo) { return T.escribaMensaje; }
    if (largo < MINIMO) { return T.mensajeCorto(MINIMO, largo); }
    if (largo > MAXIMO) { return T.mensajeLargo(MAXIMO); }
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
    el.contador.textContent = T.contador(largo, MAXIMO);
    el.contador.classList.toggle('cerca-del-limite', largo >= MAXIMO - 100);
    // El anuncio para lectores de pantalla espera a que se deje de escribir.
    window.clearTimeout(esperaAnuncio);
    esperaAnuncio = window.setTimeout(function () {
      if (largo === 0) {
        el.anuncio.textContent = '';
      } else if (largo < MINIMO) {
        el.anuncio.textContent = T.anuncioMinimo(largo, MINIMO);
      } else if (largo >= MAXIMO) {
        el.anuncio.textContent = T.anuncioMaximo(MAXIMO);
      } else if (largo >= MAXIMO - 100) {
        el.anuncio.textContent = T.anuncioQuedan(MAXIMO - largo);
      } else {
        el.anuncio.textContent = '';
      }
    }, 900);
  }
  el.mensaje.addEventListener('input', actualizarContador);

  /* ---------- Envío ---------- */
  function mostrarExito() {
    const nombre = el.nombre.value.trim().replace(/\s+/g, ' ');
    el.exitoTitulo.textContent = nombre ? T.graciasNombre(nombre) : T.gracias;
    el.exitoTexto.textContent = T.respondemos + (el.ofertas.checked ? ' ' + T.pidioOfertas : '');
    formulario.hidden = true;
    el.exito.hidden = false;
    el.exitoTitulo.focus();
  }

  /* Valida todos los campos; si alguno falla, lo dice y pone el foco en el primero. */
  function revisar() {
    const conError = campos.filter(function (c) { return !validarCampo(c); });
    if (conError.length) {
      el.estado.textContent = T.datosPorRevisar(conError.length);
      conError[0].input.focus();
    }
    return !conError.length;
  }

  formulario.addEventListener('submit', function (evento) {
    evento.preventDefault();
    el.estado.textContent = '';

    if (!revisar()) {
      return;
    }

    // Mientras llega la respuesta, el botón queda desactivado (sin envíos dobles). Si falla, se
    // avisa y no se pierde nada: lo escrito sigue ahí.
    el.enviar.disabled = true;
    el.estado.textContent = T.enviando;
    window.CasitaApi.pedir('POST', '/api/contacto', {
      nombre: el.nombre.value.trim(), correo: el.correo.value, mensaje: el.mensaje.value.trim(),
      ofertas: el.ofertas.checked, web: el.trampa ? el.trampa.value : ''
    }).then(function () {
      el.estado.textContent = '';
      borrarBorrador();
      mostrarExito();
    }, function (fallo) {
      // 422: se repasan los campos con las mismas reglas para señalar el dato en el idioma del cliente.
      if (fallo.estado === 422 && !revisar()) { return; }
      const propio = fallo.estado === 422 ? T.rechazado : fallo.estado === 429 ? T.muchos : fallo.tipo === 'sin-red' ? T.sinRed : T.error;
      // El texto del servidor está en español: solo se muestra en la página en español.
      el.estado.textContent = (IDIOMA === 'es' && fallo.mensaje) || propio;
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
