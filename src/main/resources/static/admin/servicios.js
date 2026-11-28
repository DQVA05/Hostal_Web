/* Casita de Tercera · Panel (maqueta) · Servicios y precios.
   Precio por habitaciones, pasadía (sí/no, precio, horario, máximo de personas) y
   transporte (sí/no, aeropuerto y precio por provincia). Precio vacío = sin fijar:
   la web pública muestra «a confirmar» y nunca inventa uno.
   Nada se guarda: los cambios viven en memoria. TODO backend: GET/PUT /api/servicios. */
(function () {
  'use strict';

  var A = window.Admin;
  var D = A.dinero;
  var h = A.h;

  A.iniciar(function (datos) {
    var $ = function (id) { return document.getElementById(id); };
    var el = {
      form: $('form-servicios'),
      pendientes: $('pendientes'),
      habitaciones: $('precios-habitaciones'),
      pasadiaPrecio: $('pasadia-precio'),
      pasadiaPrecioError: $('pasadia-precio-error'),
      pasadiaHorario: $('pasadia-horario'),
      pasadiaPersonas: $('pasadia-personas'),
      pasadiaPersonasError: $('pasadia-personas-error'),
      transporteAyuda: $('transporte-ayuda'),
      aeropuerto: $('transporte-aeropuerto'),
      aeropuertoError: $('transporte-aeropuerto-error'),
      provincias: $('precios-provincias'),
      desplegable: $('provincias-desplegable')
    };
    var transporte = datos.servicios.transporte;
    var total = datos.negocio.habitacionesTotales;

    function texto(valor) {
      return valor === null || valor === undefined ? '' : String(valor).replace('.', ',');
    }

    function marcar(nombre, valor) {
      el.form.querySelectorAll('input[name="' + nombre + '"]').forEach(function (r) { r.checked = r.value === valor; });
    }

    function radio(nombre) {
      var r = el.form.querySelector('input[name="' + nombre + '"]:checked');
      return r ? r.value : '';
    }

    function campoPrecio(id, etiqueta, valor) {
      return h('div', { class: 'campo' }, [
        h('label', { for: id }, [etiqueta + ' ', h('span', { class: 'opcional', text: '(vacío = a confirmar)' })]),
        h('input', { type: 'text', id: id, inputmode: 'decimal', autocomplete: 'off', value: texto(valor),
          'aria-describedby': id + '-error' }),
        h('p', { class: 'error-campo', id: id + '-error' })
      ]);
    }

    /* ---------- Pintar el formulario con los datos actuales ---------- */
    function pintar() {
      A.vaciar(el.habitaciones);
      for (var n = 1; n <= total; n++) {
        el.habitaciones.appendChild(campoPrecio('precio-hab-' + n,
          n + (n === 1 ? ' habitación' : ' habitaciones') + ', cada 24 h (USD)', datos.negocio.precioPorBloque[n]));
      }
      var p = datos.servicios.pasadia;
      marcar('pasadia-activa', p.activa ? 'si' : 'no');
      el.pasadiaPrecio.value = texto(p.precio);
      el.pasadiaHorario.value = p.horario || '';
      el.pasadiaPersonas.value = texto(p.maxPersonas);

      el.transporteAyuda.textContent = 'Servicio de ' + transporte.vehiculo + '. El precio es por trayecto ' +
        '(solo llegada o solo regreso); llegada y regreso cuentan dos trayectos.';
      marcar('transporte-activo', transporte.activo ? 'si' : 'no');
      el.aeropuerto.value = texto(transporte.precioAeropuerto);
      A.vaciar(el.provincias);
      transporte.provincias.forEach(function (prov, i) {
        el.provincias.appendChild(campoPrecio('precio-prov-' + i, prov, transporte.preciosPorProvincia[prov]));
      });
      pintarPendientes();
    }

    /* Lista de lo que falta por fijar: la web dirá «a confirmar» en esos casos. */
    function pintarPendientes() {
      var faltan = [];
      for (var n = 1; n <= total; n++) {
        if (A.calc.precio(datos, n) === null) { faltan.push('Precio con ' + n + (n === 1 ? ' habitación' : ' habitaciones')); }
      }
      var p = datos.servicios.pasadia;
      if (p.activa) {
        if (!p.precio) { faltan.push('Precio de la pasadía'); }
        if (!p.horario) { faltan.push('Horario de la pasadía'); }
        if (!p.maxPersonas) { faltan.push('Máximo de personas en la pasadía'); }
      }
      if (transporte.activo) {
        if (!transporte.precioAeropuerto) { faltan.push('Transporte desde o hasta el aeropuerto'); }
        var sinPrecio = transporte.provincias.filter(function (prov) { return !transporte.preciosPorProvincia[prov]; });
        if (sinPrecio.length) {
          faltan.push('Transporte por provincia (' + sinPrecio.length + ' de ' + transporte.provincias.length + ' sin precio)');
        }
      }
      A.vaciar(el.pendientes);
      if (!faltan.length) {
        el.pendientes.appendChild(h('p', { class: 'nota nota-exito' }, [A.icono('check'),
          h('span', { text: 'Todos los precios están fijados.' })]));
        return;
      }
      var lista = h('ul');
      faltan.forEach(function (t) { lista.appendChild(h('li', { text: '• ' + t })); });
      el.pendientes.appendChild(h('div', { class: 'nota nota-aviso' }, [A.icono('alerta'), h('div', null, [
        h('p', { class: 'item-titulo', text: 'Falta por fijar (' + faltan.length + ')' }),
        lista,
        h('p', { text: 'Mientras tanto, la web muestra «a confirmar» y el cliente le consulta por WhatsApp.' })
      ])]));
    }

    /* ---------- Guardar ---------- */
    /* Lee un precio: vacío → null; si no es un número mayor que cero → NaN. */
    function leerPrecio(input) {
      var t = input.value.trim();
      if (!t) { return null; }
      var v = D.leer(t);
      return v > 0 ? D.r2(v) : NaN;
    }

    function guardar() {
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
      if (primero) {
        if (el.desplegable.contains(primero)) { el.desplegable.open = true; }
        primero.focus();
        A.aviso('No se guardó: revise los campos marcados.', { icono: 'alerta' });
        return;
      }

      var antes = JSON.parse(JSON.stringify({ precios: datos.negocio.precioPorBloque, servicios: datos.servicios }));
      datos.negocio.precioPorBloque = precios;
      datos.servicios.pasadia = {
        activa: radio('pasadia-activa') === 'si',
        precio: pasadiaPrecio,
        horario: el.pasadiaHorario.value.trim() || null,
        maxPersonas: personas
      };
      transporte.activo = radio('transporte-activo') === 'si';
      transporte.precioAeropuerto = aeropuerto;
      transporte.preciosPorProvincia = porProvincia;
      pintar();
      A.aviso('Cambios guardados (solo en esta maqueta).', {
        deshacer: function () {
          datos.negocio.precioPorBloque = antes.precios;
          datos.servicios = antes.servicios;
          transporte = datos.servicios.transporte;
          pintar();
        }
      });
    }

    el.form.addEventListener('submit', function (e) {
      e.preventDefault();
      guardar();
    });

    pintar();
  });
})();
