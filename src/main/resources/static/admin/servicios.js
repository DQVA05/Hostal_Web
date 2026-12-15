/* Casita de Tercera · Panel · Servicios y precios.
   1) Servicios que ofrece (pasadía y transporte). Pensado para que el dueño no olvide que
      un servicio está apagado: SIN interruptor y SIN botón «Guardar». Cada servicio es una
      frase con su estado (SÍ / NO) y UN botón grande. El cambio se aplica al momento y se
      puede deshacer. «Dejar de ofrecer» pregunta hasta cuándo (obligatorio, nada marcado de
      antemano) y avisa de las reservas que ya lo pidieron.
   2) Precios: alojamiento por habitaciones, pasadía (precio, horario, máximo de personas) y
      transporte (aeropuerto y por provincia). Vacío = sin fijar: la web muestra «a confirmar»
      y nunca inventa uno. En el mismo formulario: porcentaje del depósito y WhatsApp. */
(function () {
  'use strict';

  var A = window.Admin;
  var F = A.fecha;
  var D = A.dinero;
  var h = A.h;
  var SERVICIOS = A.catalogo.SERVICIOS;

  A.iniciar(function (datos) {
    var $ = function (id) { return document.getElementById(id); };
    var el = {
      tarjetas: $('servicios-tarjetas'),
      form: $('form-servicios'),
      sinGuardar: $('sin-guardar'),
      pendientes: $('pendientes'),
      habitaciones: $('precios-habitaciones'),
      pasadiaPrecio: $('pasadia-precio'),
      pasadiaPrecioError: $('pasadia-precio-error'),
      pasadiaHorario: $('pasadia-horario'),
      pasadiaPersonas: $('pasadia-personas'),
      pasadiaPersonasError: $('pasadia-personas-error'),
      transporteAyuda: $('transporte-ayuda'),
      porcentaje: $('deposito-porcentaje'),
      porcentajeError: $('deposito-porcentaje-error'),
      whatsapp: $('whatsapp'),
      whatsappError: $('whatsapp-error'),
      aeropuerto: $('transporte-aeropuerto'),
      aeropuertoError: $('transporte-aeropuerto-error'),
      provincias: $('precios-provincias'),
      desplegable: $('provincias-desplegable')
    };
    var transporte = datos.servicios.transporte;
    var total = datos.negocio.habitacionesTotales;

    function mayuscula(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
    function sola(nombre) { return SERVICIOS[nombre].pronombre === 'la' ? 'sola' : 'solo'; }

    /* =============== 1. Servicios que ofrece =============== */

    /* Detalle de un servicio apagado: desde cuándo y hasta cuándo, en palabras. */
    function textoApagado(nombre, s) {
      var info = SERVICIOS[nombre];
      var desde = s.desde ? 'Desde el ' + F.diaMes(F.deISO(s.desde)) + ' ' : '';
      if (s.hasta) {
        var vuelve = F.deISO(s.hasta) + 1;
        return mayuscula(desde + 'hasta el ' + F.diaMes(F.deISO(s.hasta)) + ' (incluido). Volverá a ofrecerse ' +
          sola(nombre) + ' el ' + F.mediaConAnio(vuelve) + '.');
      }
      return mayuscula((desde ? desde.trim() + ', ' : '') + 'hasta que usted ' + info.pronombre + ' vuelva a ofrecer.');
    }

    function tarjetaServicio(nombre, s) {
      var info = SERVICIOS[nombre];
      var idTitulo = 'servicio-' + nombre;
      var tarjeta = h('article', { class: 'tarjeta servicio ' + (s.activo ? 'servicio-si' : 'servicio-no'),
        'aria-labelledby': idTitulo }, [
        h('h3', { class: 'servicio-titulo', id: idTitulo, tabindex: '-1' }, [A.icono(info.icono), h('span', { text: info.nombre })]),
        h('p', { class: 'servicio-estado' }, [
          info.nombre + ': ',
          h('strong', { class: 'servicio-marca' }, [A.icono(s.activo ? 'check' : 'alerta'), h('span', { text: s.activo ? 'SÍ' : 'NO' })]),
          s.activo ? ' se ofrece. Los clientes pueden pedir' + info.pronombre + ' al reservar.'
            : ' se ofrece. Los clientes no ' + info.pronombre + ' ven al reservar.'
        ]),
        s.activo ? null : h('p', { class: 'servicio-detalle', text: textoApagado(nombre, s) }),
        s.activo
          ? A.boton('Dejar de ofrecer', 'cancelar', 'boton-secundario boton-grande', function () { dejarDeOfrecer(nombre); })
          : A.boton('Volver a ofrecer', 'check', 'boton-principal boton-grande', function () { volverAOfrecer(nombre); })
      ]);
      return tarjeta;
    }

    /* El botón pulsado se repintó: el foco va al título de ese servicio para no perderse. */
    function enfocar(nombre) {
      $('servicio-' + nombre).focus();
    }

    function pintarServicios() {
      var estado = A.servicios.leer();
      A.vaciar(el.tarjetas);
      A.servicios.NOMBRES.forEach(function (nombre) {
        el.tarjetas.appendChild(tarjetaServicio(nombre, estado[nombre]));
      });
    }

    /* Reservas pendientes o confirmadas que ya incluyen el servicio y caen entre hoy y «hasta»
       (hasta null = todas las futuras). Para la pasadía, el día de la pasadía; para el
       transporte, la estancia completa (los trayectos van a la entrada y a la salida). */
    function afectadas(nombre, hastaISO) {
      var hoyISO = F.aISO(F.hoy());
      var fin = hastaISO || '9999-12-31';
      return datos.reservas.filter(function (r) {
        if (r.estado !== 'pendiente' && r.estado !== 'confirmada') { return false; }
        var incluye = nombre === 'pasadia' ? A.calc.esPasadia(r) : Boolean(r.transporte);
        if (!incluye) { return false; }
        var ultimo = A.calc.esPasadia(r) ? r.entrada : r.salida;
        return ultimo >= hoyISO && r.entrada <= fin;
      }).sort(function (a, b) { return a.entrada < b.entrada ? -1 : (a.entrada > b.entrada ? 1 : 0); });
    }

    function textoAfectadas(nombre, lista) {
      if (!lista.length) { return ''; }
      var n = lista.length;
      return (n === 1 ? '1 reserva ya pidió ' : n + ' reservas ya pidieron ') + SERVICIOS[nombre].nombre.toLowerCase() +
        ' (' + lista.map(function (r) { return r.id; }).join(', ') + '). ' +
        (n === 1 ? 'Se mantiene; avísele si no puede cumplir.' : 'Se mantienen; avíseles si no puede cumplir.');
    }

    function dejarDeOfrecer(nombre) {
      var info = SERVICIOS[nombre];
      var anterior = A.servicios.leer()[nombre];
      var marca = 'hasta-' + nombre + '-' + Date.now();
      var hoyISO = F.aISO(F.hoy());

      var avisoReservas = h('div', { class: 'nota nota-aviso', hidden: true }, [A.icono('alerta'), h('p', null)]);
      var fecha = h('input', { type: 'date', id: marca + '-fecha', min: hoyISO, 'aria-describedby': marca + '-vuelve' });
      var vuelve = h('p', { class: 'campo-ayuda', id: marca + '-vuelve' });
      var campoFecha = h('div', { class: 'campo', hidden: true }, [
        h('label', { for: marca + '-fecha', text: '¿Hasta qué día? (incluido)' }),
        fecha,
        vuelve
      ]);
      var opciones = h('div', { class: 'opciones opciones-lista' }, [
        h('label', { class: 'opcion' }, [h('input', { type: 'radio', name: marca, value: 'fecha' }), h('span', { text: 'Hasta una fecha' })]),
        campoFecha,
        h('label', { class: 'opcion' }, [h('input', { type: 'radio', name: marca, value: 'siempre' }),
          h('span', { text: 'Hasta que yo ' + info.pronombre + ' vuelva a ofrecer' })])
      ]);
      var contenido = h('fieldset', null, [h('legend', { text: '¿Hasta cuándo? (obligatorio)' }), opciones]);

      function eleccion() {
        var r = opciones.querySelector('input[name="' + marca + '"]:checked');
        return r ? r.value : '';
      }
      function hastaElegido() {
        return eleccion() === 'fecha' && /^\d{4}-\d{2}-\d{2}$/.test(fecha.value) ? fecha.value : null;
      }
      /* La lista de reservas afectadas cambia con la fecha elegida. */
      function actualizar() {
        campoFecha.hidden = eleccion() !== 'fecha';
        var hasta = hastaElegido();
        vuelve.textContent = hasta && hasta >= hoyISO
          ? 'Volverá a ofrecerse ' + sola(nombre) + ' el ' + F.mediaConAnio(F.deISO(hasta) + 1) + '.' : '';
        var texto = textoAfectadas(nombre, afectadas(nombre, eleccion() === 'fecha' ? hasta || hoyISO : null));
        avisoReservas.hidden = !texto;
        avisoReservas.querySelector('p').textContent = texto;
      }
      opciones.addEventListener('change', function (e) {
        actualizar();
        if (e.target.value === 'fecha' && e.target.checked) { fecha.focus(); }
      });
      fecha.addEventListener('input', actualizar);
      actualizar();

      A.confirmar({
        titulo: '¿Dejar de ofrecer ' + info.articulo + '?',
        texto: [
          h('p', { text: 'Los clientes no verán ' + info.articulo + ' al reservar en la web. Puede volver a ofrecer' +
            info.pronombre + ' cuando quiera.' }),
          avisoReservas
        ],
        contenido: contenido,
        aceptar: 'Sí, dejar de ofrecer',
        icono: 'cancelar',
        validar: function () {
          if (!eleccion()) { return 'Elija hasta cuándo: hasta una fecha o hasta que usted ' + info.pronombre + ' vuelva a ofrecer.'; }
          if (eleccion() === 'fecha') {
            if (!hastaElegido()) { return 'Elija el último día sin ' + info.articulo + '.'; }
            if (hastaElegido() < F.aISO(F.hoy())) { return 'Elija hoy o un día posterior.'; }
          }
          return '';
        }
      }).then(function (ok) {
        if (!ok) { return; }
        var hasta = eleccion() === 'fecha' ? hastaElegido() : null;
        A.servicios.dejarDeOfrecer(nombre, hasta).then(function (guardado) {
          if (!guardado) { return; }
          enfocar(nombre);
          A.aviso('Listo: ' + info.articulo + ' ya no se ofrece' +
            (hasta ? ' hasta el ' + F.diaMes(F.deISO(hasta)) : '') + '. Los clientes no ' + info.pronombre + ' ven.', {
            icono: 'alerta',
            deshacer: function () { return restaurar(nombre, anterior); }
          });
        });
      });
    }

    function volverAOfrecer(nombre) {
      var info = SERVICIOS[nombre];
      var anterior = A.servicios.leer()[nombre];
      A.servicios.volverAOfrecer(nombre).then(function (guardado) {
        if (!guardado) { return; }
        enfocar(nombre);
        A.aviso('Listo: ' + info.articulo + ' se vuelve a ofrecer. Los clientes ya pueden pedir' + info.pronombre + '.', {
          deshacer: function () { return restaurar(nombre, anterior); }
        });
      });
    }

    function restaurar(nombre, anterior) {
      return A.servicios.poner(nombre, anterior).then(function (ok) {
        if (ok) { enfocar(nombre); }
        return ok;
      });
    }

    /* =============== 2. Precios =============== */
    function texto(valor) {
      return valor === null || valor === undefined ? '' : String(valor).replace('.', ',');
    }

    function campoPrecio(id, etiqueta, valor) {
      return h('div', { class: 'campo' }, [
        h('label', { for: id }, [etiqueta + ' ', h('span', { class: 'opcional', text: '(vacío = a confirmar)' })]),
        h('input', { type: 'text', id: id, inputmode: 'decimal', autocomplete: 'off', value: texto(valor),
          'aria-describedby': id + '-error' }),
        h('p', { class: 'error-campo', id: id + '-error' })
      ]);
    }

    function pintarPrecios() {
      A.vaciar(el.habitaciones);
      for (var n = 1; n <= total; n++) {
        el.habitaciones.appendChild(campoPrecio('precio-hab-' + n,
          n + (n === 1 ? ' habitación' : ' habitaciones') + ', cada 24 h (USD)', datos.negocio.precioPorBloque[n]));
      }
      var p = datos.servicios.pasadia;
      el.pasadiaPrecio.value = texto(p.precio);
      el.pasadiaHorario.value = p.horario || '';
      el.pasadiaPersonas.value = texto(p.maxPersonas);

      el.transporteAyuda.textContent = 'Servicio de ' + transporte.vehiculo + '. El precio es por trayecto ' +
        '(solo llegada o solo regreso); llegada y regreso cuentan dos trayectos.';
      el.aeropuerto.value = texto(transporte.precioAeropuerto);
      A.vaciar(el.provincias);
      transporte.provincias.forEach(function (prov, i) {
        el.provincias.appendChild(campoPrecio('precio-prov-' + i, prov, transporte.preciosPorProvincia[prov]));
      });
      el.porcentaje.value = String(datos.negocio.porcentajeDeposito);
      el.whatsapp.value = datos.negocio.whatsapp ? '+' + datos.negocio.whatsapp : '';
      marcarSinGuardar(false);
      pintarPendientes();
    }

    /* Lo que falta por fijar (solo de lo que se ofrece): la web dirá «a confirmar». */
    function pintarPendientes() {
      var faltan = [];
      for (var n = 1; n <= total; n++) {
        if (A.calc.precio(datos, n) === null) { faltan.push('Precio con ' + n + (n === 1 ? ' habitación' : ' habitaciones')); }
      }
      var p = datos.servicios.pasadia;
      if (A.servicios.ofrece('pasadia')) {
        if (!p.precio) { faltan.push('Precio de la pasadía'); }
        if (!p.horario) { faltan.push('Horario de la pasadía'); }
        if (!p.maxPersonas) { faltan.push('Máximo de personas en la pasadía'); }
      }
      if (A.servicios.ofrece('transporte')) {
        if (!transporte.precioAeropuerto) { faltan.push('Transporte desde o hasta el aeropuerto'); }
        var sinPrecio = transporte.provincias.filter(function (prov) { return !transporte.preciosPorProvincia[prov]; });
        if (sinPrecio.length) {
          faltan.push('Transporte por provincia (' + sinPrecio.length + ' de ' + transporte.provincias.length + ' sin precio)');
        }
      }
      if (!datos.negocio.whatsapp) { faltan.push('Su número de WhatsApp'); }
      A.vaciar(el.pendientes);
      if (!faltan.length) {
        el.pendientes.appendChild(h('p', { class: 'nota nota-exito' }, [A.icono('check'),
          h('span', { text: 'No falta nada: todo está fijado.' })]));
        return;
      }
      var lista = h('ul');
      faltan.forEach(function (t) { lista.appendChild(h('li', { text: '• ' + t })); });
      el.pendientes.appendChild(h('div', { class: 'nota nota-aviso' }, [A.icono('alerta'), h('div', null, [
        h('p', { class: 'item-titulo', text: 'Falta por fijar (' + faltan.length + ')' }),
        lista,
        h('p', { text: 'Mientras tanto, la web muestra «a confirmar» en los precios que faltan.' })
      ])]));
    }

    /* Cambios escritos y no guardados: se avisa junto al botón y al salir de la página. */
    var sinGuardar = false;
    function marcarSinGuardar(valor) {
      sinGuardar = valor;
      el.sinGuardar.hidden = !valor;
    }
    el.form.addEventListener('input', function () { marcarSinGuardar(true); });
    window.addEventListener('beforeunload', function (e) {
      if (!sinGuardar) { return; }
      e.preventDefault();
      e.returnValue = '';
    });

    /* Lee un precio: vacío → null; si no es un número mayor que cero → NaN. */
    function leerPrecio(input) {
      var t = input.value.trim();
      if (!t) { return null; }
      var v = D.leer(t);
      return v > 0 && v < 100000 ? D.r2(v) : NaN;
    }

    function guardarPrecios() {
      var primero = null;
      function revisar(input, nodo, valor, mensaje) {
        var malo = typeof valor === 'number' && isNaN(valor);
        A.errorCampo(input, nodo, malo ? mensaje : '');
        if (malo && !primero) { primero = input; }
        return valor;
      }
      var MENSAJE = 'Escriba un número mayor que cero (por ejemplo 25 o 25,50), o déjelo vacío.';
      var precios = {};
      for (var n = 1; n <= total; n++) {
        var input = $('precio-hab-' + n);
        precios[n] = revisar(input, $('precio-hab-' + n + '-error'), leerPrecio(input), MENSAJE);
      }
      var pasadiaPrecio = revisar(el.pasadiaPrecio, el.pasadiaPrecioError, leerPrecio(el.pasadiaPrecio), MENSAJE);
      var personasTexto = el.pasadiaPersonas.value.trim();
      var personas = personasTexto ? (/^\d{1,3}$/.test(personasTexto) && Number(personasTexto) > 0 ? Number(personasTexto) : NaN) : null;
      revisar(el.pasadiaPersonas, el.pasadiaPersonasError, personas, 'Escriba un número entero de personas, por ejemplo 10, o déjelo vacío.');
      var aeropuerto = revisar(el.aeropuerto, el.aeropuertoError, leerPrecio(el.aeropuerto), MENSAJE);
      var porProvincia = {};
      transporte.provincias.forEach(function (prov, i) {
        var inp = $('precio-prov-' + i);
        porProvincia[prov] = revisar(inp, $('precio-prov-' + i + '-error'), leerPrecio(inp), MENSAJE);
      });
      var porcentajeTexto = el.porcentaje.value.trim();
      var porcentaje = revisar(el.porcentaje, el.porcentajeError,
        /^\d{1,3}$/.test(porcentajeTexto) && Number(porcentajeTexto) <= 100 ? Number(porcentajeTexto) : NaN,
        'Escriba un número entero de 0 a 100, por ejemplo 50.');
      var whatsapp = el.whatsapp.value.trim();
      revisar(el.whatsapp, el.whatsappError, !whatsapp || /^\+?\d(?:[ -]?\d){7,14}$/.test(whatsapp) ? null : NaN,
        'Escriba el número completo, por ejemplo +53 5000 0000, o déjelo vacío.');
      if (primero) {
        if (el.desplegable.contains(primero)) { el.desplegable.open = true; }
        primero.focus();
        A.aviso('No se guardó: revise los campos marcados.', { icono: 'alerta' });
        return;
      }

      var antes = preciosActuales();
      enviarPrecios({
        precioPorBloque: precios,
        pasadia: { precio: pasadiaPrecio, horario: el.pasadiaHorario.value.trim() || null, maxPersonas: personas },
        transporte: { precioAeropuerto: aeropuerto, preciosPorProvincia: porProvincia },
        porcentajeDeposito: porcentaje,
        whatsapp: whatsapp
      }).then(function (ok) {
        if (!ok) { return; }
        A.aviso('Precios guardados. La web ya los muestra.', { deshacer: function () { return enviarPrecios(antes); } });
      });
    }

    function preciosActuales() {
      return {
        precioPorBloque: datos.negocio.precioPorBloque,
        pasadia: datos.servicios.pasadia,
        transporte: { precioAeropuerto: transporte.precioAeropuerto, preciosPorProvincia: transporte.preciosPorProvincia },
        porcentajeDeposito: datos.negocio.porcentajeDeposito,
        whatsapp: datos.negocio.whatsapp
      };
    }

    /* Guarda todo el formulario de una vez y deja la página con lo guardado. */
    function enviarPrecios(p) {
      return A.guardar('PUT', '/api/admin/precios', p).then(function (ok) {
        if (!ok) { return false; }
        datos.negocio.precioPorBloque = p.precioPorBloque;
        datos.negocio.porcentajeDeposito = p.porcentajeDeposito;
        // El servidor guarda solo cifras y añade el 53 a los números cubanos de 8.
        var cifras = A.soloDigitos(p.whatsapp);
        datos.negocio.whatsapp = cifras ? (cifras.length === 8 ? '53' + cifras : cifras) : null;
        datos.servicios.pasadia = p.pasadia;
        transporte.precioAeropuerto = p.transporte.precioAeropuerto;
        transporte.preciosPorProvincia = p.transporte.preciosPorProvincia;
        pintarPrecios();
        return true;
      });
    }

    el.form.addEventListener('submit', function (e) {
      e.preventDefault();
      guardarPrecios();
    });

    A.servicios.alCambiar(function () { pintarServicios(); pintarPendientes(); });

    pintarServicios();
    pintarPrecios();
  });
})();
