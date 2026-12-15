/* Casita de Tercera · Panel · Reservas.
   - Filtro por estado, ordenadas por fecha de entrada.
   - Detalle: cliente, fechas, bloques, habitaciones, huéspedes, total, pagado,
     saldo, moneda, tasa y extras vendidos.
   - Cambio de estado con confirmación; cancelar libera las fechas.
   - Pendientes: plazo de 48 h (provisional).
   - Alta manual (teléfono/WhatsApp) de una estancia o una pasadía; rechaza fechas ocupadas
     o desactivadas y solo ofrece las habitaciones disponibles en esas fechas.
   - Detalle del transporte pedido por el cliente (si lo pidió).
   - Búsqueda para cuando llama un cliente: nombre, teléfono, correo o código (CT-0007),
     sin mayúsculas ni tildes, por trozos; el teléfono compara solo cifras (sin espacios,
     guiones ni +53). «¿Quién está tal día?» encuentra quién llega, está o se va ese día.
     Se combina con el filtro de estado y se guarda en la dirección (?q=&dia=&estado=),
     así «Atrás» y recargar la mantienen.
   Parámetros: ?id=CT-0000 abre el detalle, ?nueva=1 abre el alta, ?cliente=C00 elige
   el cliente, ?estado=pendiente|confirmada|completada|cancelada (antes ?filtro=),
   ?q=texto, ?dia=AAAA-MM-DD, ?buscar=1 pone el cursor en «Buscar reserva». */
(function () {
  'use strict';

  var A = window.Admin;
  var F = A.fecha;
  var D = A.dinero;
  var h = A.h;
  var POR_PAGINA = 30;
  var FILTROS = [
    ['todas', 'Todas'],
    ['pendiente', 'Pendientes'],
    ['confirmada', 'Confirmadas'],
    ['completada', 'Completadas'],
    ['cancelada', 'Canceladas']
  ];

  A.iniciar(function (datos) {
    var $ = function (id) { return document.getElementById(id); };
    var el = {
      nueva: $('boton-nueva'),
      buscar: $('buscar'),
      buscarDia: $('buscar-dia'),
      buscarResultado: $('buscar-resultado'),
      buscarBorrar: $('buscar-borrar'),
      filtros: $('filtros'),
      lista: $('lista'),
      detalle: $('dialogo-detalle'),
      detalleTitulo: $('detalle-titulo'),
      detalleCuerpo: $('detalle-cuerpo'),
      detalleCerrar: $('detalle-cerrar'),
      dNueva: $('dialogo-nueva'),
      fNueva: $('form-nueva'),
      grupoExistente: $('grupo-existente'),
      grupoNuevo: $('grupo-nuevo'),
      cliente: $('nueva-cliente'),
      clienteError: $('nueva-cliente-error'),
      nombre: $('nueva-nombre'),
      nombreError: $('nueva-nombre-error'),
      telefono: $('nueva-telefono'),
      telefonoError: $('nueva-telefono-error'),
      email: $('nueva-email'),
      emailError: $('nueva-email-error'),
      ofertas: $('nueva-ofertas'),
      entrada: $('nueva-entrada'),
      entradaEtiqueta: $('nueva-entrada-etiqueta'),
      entradaError: $('nueva-entrada-error'),
      salidaCampo: $('nueva-salida-campo'),
      habGrupo: $('nueva-habitaciones-grupo'),
      habAyuda: $('nueva-habitaciones-ayuda'),
      habError: $('nueva-habitaciones-error'),
      precioPasadiaCampo: $('nueva-precio-pasadia-campo'),
      precioPasadia: $('nueva-precio-pasadia'),
      precioPasadiaAyuda: $('nueva-precio-pasadia-ayuda'),
      precioPasadiaError: $('nueva-precio-pasadia-error'),
      huespedesEtiqueta: $('nueva-huespedes-etiqueta'),
      salida: $('nueva-salida'),
      salidaError: $('nueva-salida-error'),
      fechasError: $('nueva-fechas-error'),
      habitaciones: $('nueva-habitaciones'),
      huespedes: $('nueva-huespedes'),
      precio: $('nueva-precio'),
      tasaCampo: $('nueva-tasa-campo'),
      tasaEtiqueta: $('nueva-tasa-etiqueta'),
      tasa: $('nueva-tasa'),
      tasaError: $('nueva-tasa-error'),
      deposito: $('nueva-deposito'),
      depositoError: $('nueva-deposito-error'),
      estadoAyuda: $('nueva-estado-ayuda'),
      nota: $('nueva-nota'),
      nuevaCancelar: $('nueva-cancelar'),
      dPago: $('dialogo-pago'),
      fPago: $('form-pago'),
      pagoResumen: $('pago-resumen'),
      pagoMonto: $('pago-monto'),
      pagoMontoError: $('pago-monto-error'),
      pagoTasaCampo: $('pago-tasa-campo'),
      pagoTasaEtiqueta: $('pago-tasa-etiqueta'),
      pagoTasa: $('pago-tasa'),
      pagoTasaError: $('pago-tasa-error'),
      pagoEquivalente: $('pago-equivalente'),
      pagoFecha: $('pago-fecha'),
      pagoFechaError: $('pago-fecha-error'),
      pagoCancelar: $('pago-cancelar')
    };

    var filtro = 'todas';
    var paramFiltro = A.parametro('estado') || A.parametro('filtro');
    FILTROS.forEach(function (f) { if (f[0] === paramFiltro) { filtro = paramFiltro; } });
    var busqueda = {
      q: (A.parametro('q') || '').slice(0, 80),
      dia: /^\d{4}-\d{2}-\d{2}$/.test(A.parametro('dia') || '') ? A.parametro('dia') : ''
    };
    var mostrar = POR_PAGINA;
    var abierta = null;          // id de la reserva en el detalle
    var depositoEditado = false; // el dueño cambió el depósito a mano
    var reservaPago = null;      // reserva a la que se anota un pago
    var envioNueva = null;       // claves de los formularios: si se reintentan, no se guardan dos veces
    var envioPago = null;

    function radio(form, nombre) {
      var r = form.querySelector('input[name="' + nombre + '"]:checked');
      return r ? r.value : '';
    }

    function marcar(form, nombre, valor) {
      form.querySelectorAll('input[name="' + nombre + '"]').forEach(function (r) { r.checked = r.value === valor; });
    }

    function textoDinero(usd, moneda, tasa) {
      var texto = D.usd(usd);
      if (moneda && moneda !== 'USD' && tasa) { texto += ' (≈ ' + D.monto(D.deUSD(usd, moneda, tasa), moneda) + ')'; }
      return texto;
    }

    function fila(dt, dd, clase) {
      return h('div', { class: clase || null }, [h('dt', { text: dt }), h('dd', { text: dd })]);
    }

    /* ---------- Búsqueda ----------
       Texto: sin mayúsculas ni tildes (normalize('NFD')), por trozos; todas las palabras
       tienen que aparecer en el nombre, el correo, el teléfono o el código.
       Teléfono: si lo escrito son solo cifras (y espacios, guiones, +, puntos o paréntesis),
       se comparan solo las cifras, sin el prefijo de Cuba (+53 / 0053). */
    function claveTelefono(texto) {
      var d = A.soloDigitos(texto);
      if (d.indexOf('0053') === 0) { return d.slice(4); }
      if (d.indexOf('53') === 0 && d.length > 8) { return d.slice(2); }
      return d;
    }

    function pareceTelefono(q) {
      return /^[\d\s()+.\-]+$/.test(q) && A.soloDigitos(q).length >= 3;
    }

    function coincideTexto(r, q) {
      if (!q) { return true; }
      var c = A.calc.cliente(datos, r.clienteId);
      if (pareceTelefono(q)) {
        var cifras = claveTelefono(q);
        if (c && claveTelefono(c.telefono).indexOf(cifras) > -1) { return true; }
        return A.soloDigitos(r.id).indexOf(A.soloDigitos(q)) > -1;   // «0007» encuentra CT-0007
      }
      var donde = A.normalizar([r.id, r.id.replace('-', ''), c ? c.nombre : '', c ? c.email : '',
        c ? c.telefono : ''].join(' '));
      return A.normalizar(q).split(/\s+/).every(function (palabra) { return donde.indexOf(palabra) > -1; });
    }

    /* Quién está ese día: llega, está alojado o se va (las canceladas no ocupan). */
    function relacionConDia(r, diaISO) {
      if (r.estado === 'cancelada') { return null; }
      if (A.calc.esPasadia(r)) { return r.entrada === diaISO ? 'pasadia' : null; }
      if (r.entrada === diaISO) { return 'llega'; }
      if (r.salida === diaISO) { return 'sale'; }
      return r.entrada < diaISO && diaISO < r.salida ? 'esta' : null;
    }

    function buscando() {
      return Boolean(busqueda.q.trim() || busqueda.dia);
    }

    /* Reservas que encajan con la búsqueda (sin mirar el filtro de estado). */
    function encontradas() {
      var q = busqueda.q.trim();
      return datos.reservas.filter(function (r) {
        return coincideTexto(r, q) && (!busqueda.dia || relacionConDia(r, busqueda.dia) !== null);
      });
    }

    function deEstado(lista, clave) {
      return clave === 'todas' ? lista : lista.filter(function (r) { return r.estado === clave; });
    }

    /* La búsqueda y el filtro viven en la dirección: «Atrás» y recargar los conservan. */
    function guardarEnDireccion() {
      if (!window.history || !window.history.replaceState) { return; }
      var url = new URL(window.location.href);
      ['q', 'dia', 'estado', 'filtro', 'buscar', 'id', 'nueva', 'cliente'].forEach(function (k) { url.searchParams.delete(k); });
      if (busqueda.q.trim()) { url.searchParams.set('q', busqueda.q.trim()); }
      if (busqueda.dia) { url.searchParams.set('dia', busqueda.dia); }
      if (filtro !== 'todas') { url.searchParams.set('estado', filtro); }
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    }

    function textoBusqueda() {
      var partes = [];
      if (busqueda.q.trim()) { partes.push('con «' + busqueda.q.trim() + '»'); }
      if (busqueda.dia) { partes.push('el ' + F.media(F.deISO(busqueda.dia))); }
      return partes.join(' ');
    }

    function borrarBusqueda() {
      busqueda.q = '';
      busqueda.dia = '';
      el.buscar.value = '';
      el.buscarDia.value = '';
      mostrar = POR_PAGINA;
      actualizarBusqueda();
      el.buscar.focus();
    }

    function actualizarBusqueda() {
      guardarEnDireccion();
      el.buscarBorrar.hidden = !buscando();
      pintarFiltros();
      pintarLista();
    }

    /* ---------- Filtros y lista ---------- */
    function pintarFiltros() {
      A.vaciar(el.filtros);
      var base = buscando() ? encontradas() : datos.reservas;
      FILTROS.forEach(function (f) {
        var n = deEstado(base, f[0]).length;
        var b = h('button', { type: 'button', class: 'filtro', 'aria-pressed': filtro === f[0] ? 'true' : 'false' }, [
          A.icono('check'),
          h('span', { text: f[1] }),
          h('span', { class: 'filtro-cuenta', text: '(' + n + ')' })
        ]);
        b.addEventListener('click', function () {
          filtro = f[0];
          mostrar = POR_PAGINA;
          guardarEnDireccion();
          pintarFiltros();
          pintarLista();
          el.filtros.querySelector('[aria-pressed="true"]').focus();
        });
        el.filtros.appendChild(b);
      });
    }

    function porEntrada(asc) {
      return function (a, b) {
        if (a.entrada === b.entrada) { return 0; }
        return (a.entrada < b.entrada ? -1 : 1) * (asc ? 1 : -1);
      };
    }

    function pintarLista() {
      A.vaciar(el.lista);
      if (!datos.reservas.length) {
        el.buscarResultado.textContent = '';
        el.lista.appendChild(A.vacio('reservas', 'Todavía no hay reservas.',
          'Las reservas de la web aparecerán aquí. Para anotar una que le hicieron por teléfono o WhatsApp, pulse «Nueva reserva».',
          A.boton('Nueva reserva', 'sumar', 'boton-principal', function () { abrirNueva(); })));
        return;
      }
      var base = buscando() ? encontradas() : datos.reservas;
      var visibles = deEstado(base, filtro);
      if (buscando()) {
        // El día va en palabras: el campo de fecha muestra el formato del idioma del teléfono.
        el.buscarResultado.textContent = (!visibles.length ? 'Ninguna reserva encontrada'
          : (visibles.length === 1 ? '1 reserva encontrada' : visibles.length + ' reservas encontradas')) +
          (busqueda.dia ? ' el ' + F.media(F.deISO(busqueda.dia)) : '') + '.';
        if (!visibles.length) {
          pintarSinResultados(base);
          return;
        }
      } else {
        el.buscarResultado.textContent = '';
      }
      var hoyISO = F.aISO(F.hoy());
      if (filtro === 'todas') {
        var proximas = visibles.filter(function (r) { return r.salida > hoyISO; }).sort(porEntrada(true));
        var anteriores = visibles.filter(function (r) { return r.salida <= hoyISO; }).sort(porEntrada(false));
        el.lista.appendChild(grupo('Próximas y en curso', 'De la entrada más cercana a la más lejana.', proximas,
          'No hay reservas próximas.', proximas.length));
        el.lista.appendChild(grupo('Anteriores', 'De la más reciente a la más antigua.', anteriores,
          'No hay reservas anteriores.', mostrar));
        return;
      }
      var asc = filtro === 'pendiente' || filtro === 'confirmada';
      var lista = visibles.slice().sort(porEntrada(asc));
      var nombre = FILTROS.filter(function (f) { return f[0] === filtro; })[0][1].toLowerCase();
      el.lista.appendChild(grupo(null, asc ? 'Ordenadas por entrada: la más cercana primero.'
        : 'Ordenadas por entrada: la más reciente primero.', lista, 'No hay reservas ' + nombre + '.', mostrar));
    }

    /* Nada encontrado: qué se buscó, qué probar y cómo salir. */
    function pintarSinResultados(base) {
      var q = busqueda.q.trim();
      var titulo = 'No encontramos reservas ' + textoBusqueda() + '.';
      var siguiente = q ? 'Revise cómo lo escribió o pruebe con el teléfono.'
        : 'Ese día no llega, no está ni se va nadie.';
      var acciones = h('div', { class: 'botones-columna', style: 'margin-top: 0.75rem' });
      if (filtro !== 'todas' && base.length) {
        // Hay resultados en otro estado: un toque para verlos.
        acciones.appendChild(A.boton('Ver en «Todas» (' + base.length + ')', 'ver', 'boton-principal', function () {
          filtro = 'todas';
          guardarEnDireccion();
          pintarFiltros();
          pintarLista();
        }));
      }
      acciones.appendChild(A.boton('Borrar búsqueda', 'cerrar', 'boton-secundario', borrarBusqueda));
      el.lista.appendChild(A.vacio('buscar', titulo, siguiente, acciones));
    }

    function grupo(titulo, ayuda, lista, textoVacio, limite) {
      var cont = h('div', { class: titulo ? 'seccion' : null });
      if (titulo) { cont.appendChild(h('h3', { text: titulo + ' (' + lista.length + ')' })); }
      cont.appendChild(h('p', { class: 'ayuda', style: 'margin-bottom: 0.75rem', text: ayuda }));
      if (!lista.length) {
        cont.appendChild(h('p', { class: 'vacio', text: textoVacio }));
        return cont;
      }
      var ul = h('ul', { class: 'lista-items' });
      lista.slice(0, limite).forEach(function (r) { ul.appendChild(tarjeta(r)); });
      cont.appendChild(ul);
      if (lista.length > limite) {
        cont.appendChild(h('div', { class: 'seccion' }, A.boton('Ver ' + Math.min(POR_PAGINA, lista.length - limite) +
          ' reservas más', 'siguiente', 'boton-secundario boton-bloque', function () {
          mostrar += POR_PAGINA;
          pintarLista();
        })));
      }
      return cont;
    }

    var CONTEXTO_DIA = {
      llega: ['entrar', 'Ese día llega (entrada a las '],
      sale: ['salir', 'Ese día se va (salida a las '],
      esta: ['casa', 'Ese día está alojado'],
      pasadia: ['sol', 'Ese día tiene la pasadía']
    };

    function tarjeta(r) {
      var saldo = A.calc.textoSaldo(r);
      var bloques = A.calc.bloques(r);
      var relacion = busqueda.dia ? relacionConDia(r, busqueda.dia) : null;
      var li = h('li', { class: 'item' }, [
        h('div', { class: 'item-cabecera' }, [
          h('span', { class: 'item-titulo', text: A.calc.nombreCliente(datos, r.clienteId) }),
          A.insigniaEstado(r.estado)
        ]),
        relacion ? h('p', { class: 'item-linea item-contexto' }, [A.icono(CONTEXTO_DIA[relacion][0], 'icono-peq'),
          h('span', { text: CONTEXTO_DIA[relacion][1] + (relacion === 'llega' || relacion === 'sale'
            ? datos.negocio.horaCambio + ')' : '') })]) : null,
        h('p', { class: 'item-linea' }, [
          h('span', { class: 'codigo', text: r.id }), ' ',
          A.calc.esPasadia(r) ? 'Pasadía el ' + F.corta(F.deISO(r.entrada))
            : 'Entrada ' + F.corta(F.deISO(r.entrada)) + ' · Salida ' + F.corta(F.deISO(r.salida))
        ]),
        h('p', { class: 'item-linea texto-suave', text: (A.calc.esPasadia(r) ? ''
          : bloques + (bloques === 1 ? ' bloque' : ' bloques') + ' de 24 h · ') + A.calc.textoGrupo(r) +
          (r.transporte ? ' · con transporte' : '') }),
        r.estado !== 'cancelada' ? h('p', { class: 'item-linea' }, [
          A.calc.sinPrecio(r) ? null : 'Total ' + D.usd(A.calc.total(r)) + ' · ',
          h('span', { class: saldo.clase, text: saldo.texto })
        ]) : null
      ]);
      if (r.estado === 'pendiente') {
        var vencida = A.calc.vencida(datos, r);
        li.appendChild(h('p', { class: 'item-linea' + (vencida ? ' negativo' : '') }, [
          A.icono('reloj', 'icono-peq'), ' ',
          (vencida ? 'Plazo vencido el ' : 'Plazo hasta el ') + F.momento(A.calc.vence(datos, r)) + ' (provisional)'
        ]));
      }
      li.appendChild(h('div', { class: 'item-acciones' },
        A.boton('Ver detalle', 'ver', 'boton-secundario', function () { abrirDetalle(r.id); })));
      return li;
    }

    /* ---------- Detalle ---------- */
    function abrirDetalle(id) {
      if (!A.calc.reserva(datos, id)) {
        A.aviso('No se encontró la reserva ' + id + '.', { icono: 'alerta' });
        return;
      }
      abierta = id;
      pintarDetalle();
      if (!el.detalle.open) { A.abrirDialogo(el.detalle); }
      el.detalleTitulo.focus();
    }

    function pintarDetalle() {
      var r = A.calc.reserva(datos, abierta);
      if (!r) { return; }
      var c = A.calc.cliente(datos, r.clienteId);
      var total = A.calc.total(r);
      var pagado = A.calc.pagado(r);
      var saldo = A.calc.saldo(r);
      var bloques = A.calc.bloques(r);
      var diaHoy = F.hoy();
      el.detalleTitulo.textContent = 'Reserva ' + r.id;
      el.detalleTitulo.setAttribute('tabindex', '-1');
      var cuerpo = A.vaciar(el.detalleCuerpo);

      cuerpo.appendChild(h('div', { class: 'item-cabecera' }, [
        h('p', { class: 'item-titulo', text: c ? c.nombre : 'Cliente sin ficha' }),
        A.insigniaEstado(r.estado)
      ]));

      if (r.estado === 'pendiente') {
        var vencida = A.calc.vencida(datos, r);
        cuerpo.appendChild(h('p', { class: 'nota nota-aviso seccion', style: 'margin-top: 0.75rem' }, [A.icono('reloj'), h('span', {
          text: (vencida ? 'El plazo para pagar el depósito venció el ' : 'Tiene hasta el ') +
            F.momento(A.calc.vence(datos, r)) + ' para pagar el depósito (plazo provisional de ' +
            datos.negocio.horasCaducidadPendiente + ' h).' +
            (vencida ? ' Confírmela si ya pagó, o cancélela para liberar las fechas.' : '')
        })]));
      } else if (r.estado === 'cancelada') {
        cuerpo.appendChild(h('p', { class: 'nota', style: 'margin-top: 0.75rem' }, [A.icono('info'),
          h('span', { text: 'Reserva cancelada: sus fechas están libres en el calendario.' })]));
      }

      var pasadia = A.calc.esPasadia(r);
      cuerpo.appendChild(h('h3', { class: 'seccion', style: 'margin-top: 1rem', text: pasadia ? 'Pasadía' : 'Estancia' }));
      cuerpo.appendChild(h('dl', { class: 'datos' }, [
        fila('Tipo', pasadia ? 'Pasadía (un solo día, sin dormir)' : 'Estancia (bloques de 24 h)'),
        fila('Teléfono', c ? c.telefono : '—'),
        fila('Correo', c && c.email ? c.email : 'No dejó correo'),
        pasadia ? fila('Día', F.mediaConAnio(F.deISO(r.entrada)) +
          (datos.servicios.pasadia.horario ? ', ' + datos.servicios.pasadia.horario : ''))
          : fila('Entrada', F.mediaConAnio(F.deISO(r.entrada)) + ', ' + datos.negocio.horaCambio),
        pasadia ? null : fila('Salida', F.mediaConAnio(F.deISO(r.salida)) + ', ' + datos.negocio.horaCambio),
        pasadia ? null : fila('Bloques de 24 h', String(bloques)),
        pasadia ? null : fila('Habitaciones', String(r.habitaciones)),
        fila(pasadia ? 'Personas' : 'Huéspedes', String(r.huespedes)),
        fila('Reservó por', A.catalogo.ORIGENES[r.origen] || r.origen),
        fila('Fecha de la reserva', F.momento(F.deMomento(r.creada)))
      ]));

      cuerpo.appendChild(h('h3', { class: 'seccion', style: 'margin-top: 1rem', text: 'Dinero' }));
      var porcentaje = total ? Math.round(r.deposito / total * 100) : 0;
      var sinPrecio = A.calc.sinPrecio(r);
      if (sinPrecio) {
        cuerpo.appendChild(h('p', { class: 'nota nota-aviso' }, [A.icono('alerta'), h('span', {
          text: 'El cliente pidió la pasadía sin precio fijado. Acuérdelo con él y pulse «Anotar el precio acordado».' })]));
      }
      cuerpo.appendChild(sinPrecio ? h('p', { text: 'Precio por acordar.' }) : h('dl', { class: 'datos' }, [
        fila(pasadia ? 'Precio acordado' : 'Precio por bloque', D.usd(r.precioPorBloque)),
        fila('Total', textoDinero(total, r.moneda, r.tasa)),
        fila('Depósito acordado', D.usd(r.deposito) + ' (' + porcentaje + ' %)'),
        fila('Pagado', D.usd(pagado)),
        fila('Moneda', r.moneda),
        r.moneda !== 'USD' ? fila('Tasa de cambio', D.textoTasa(r.moneda, r.tasa)) : null,
        h('div', { class: 'total' }, [
          h('dt', { text: 'Falta por cobrar' }),
          h('dd', { class: saldo > 0 && r.estado !== 'cancelada' ? 'negativo' : 'positivo',
            text: r.estado === 'cancelada' ? 'Nada (cancelada)' : (saldo > 0 ? textoDinero(saldo, r.moneda, r.tasa) : 'Nada') })
        ])
      ]));

      if (r.transporte) {
        var t = r.transporte;
        cuerpo.appendChild(h('h3', { class: 'seccion', style: 'margin-top: 1rem' }, [A.icono('auto'), ' Transporte pedido']));
        cuerpo.appendChild(h('dl', { class: 'datos' }, [
          fila('Trayecto', A.catalogo.TRAYECTOS[t.trayecto] || t.trayecto),
          t.ida ? fila('Recogida (llegada)', A.calc.textoTramo(t.ida)) : null,
          t.vuelta ? fila('Destino (regreso)', A.calc.textoTramo(t.vuelta)) : null,
          fila('Pasajeros', String(t.pasajeros)),
          fila('Precio que vio el cliente', t.precio ? D.usd(t.precio) : 'A confirmar: todavía no se lo dijo'),
          t.ida && t.ida.mapa ? fila('Mapa (llegada)', t.ida.mapa) : null,
          t.vuelta && t.vuelta.mapa ? fila('Mapa (regreso)', t.vuelta.mapa) : null
        ]));
        cuerpo.appendChild(h('p', { class: 'texto-suave', text: 'Cuando cobre el transporte, anótelo como extra para que sume en «Dinero».' }));
      }

      cuerpo.appendChild(h('h3', { class: 'seccion', style: 'margin-top: 1rem', text: 'Pagos recibidos' }));
      if (!r.pagos.length) {
        cuerpo.appendChild(h('p', { class: 'texto-suave', text: 'Todavía no hay pagos anotados.' }));
      } else {
        var ulPagos = h('ul', { class: 'datos' });
        r.pagos.forEach(function (p) {
          var usd = D.aUSD(p.monto, p.moneda, p.tasa);
          ulPagos.appendChild(h('li', null, [
            h('span', { text: F.corta(F.deISO(p.fecha)) + ' · ' + (A.catalogo.CONCEPTOS[p.concepto] || 'Pago') }),
            h('strong', { text: D.monto(p.monto, p.moneda) + (p.moneda !== 'USD' ? ' = ' + D.usd(usd) : '') })
          ]));
        });
        cuerpo.appendChild(ulPagos);
      }

      var extras = datos.movimientos.filter(function (m) {
        return m.reservaId === r.id && (m.tipo === 'ingreso' || m.tipo === 'propina');
      });
      cuerpo.appendChild(h('h3', { class: 'seccion', style: 'margin-top: 1rem', text: 'Extras vendidos' }));
      if (!extras.length) {
        cuerpo.appendChild(h('p', { class: 'texto-suave', text: 'No hay extras anotados (comida, transporte, pasadía o propinas).' }));
      } else {
        var ulExtras = h('ul', { class: 'datos' });
        var sumaExtras = 0;
        extras.forEach(function (m) {
          var usd = D.aUSD(m.monto, m.moneda, m.tasa);
          sumaExtras += usd;
          ulExtras.appendChild(h('li', null, [
            h('span', { text: A.catalogo.nombreCategoria(m.tipo, m.categoria) + ' · ' + F.corta(F.deISO(m.fecha)) }),
            h('strong', { text: D.monto(m.monto, m.moneda) + (m.moneda !== 'USD' ? ' = ' + D.usd(usd) : '') })
          ]));
        });
        ulExtras.appendChild(h('li', { class: 'total' }, [h('span', { text: 'Total de extras' }),
          h('strong', { text: D.usd(D.r2(sumaExtras)) })]));
        cuerpo.appendChild(ulExtras);
      }
      if (r.estado !== 'cancelada') {
        cuerpo.appendChild(h('div', { class: 'item-acciones' }, A.enlaceBoton('Anotar un extra (comida, transporte…)', 'sumar',
          'dinero.html?nuevo=ingreso&reserva=' + encodeURIComponent(r.id))));
      }

      if (r.nota) {
        cuerpo.appendChild(h('p', { class: 'nota seccion', style: 'margin-top: 1rem' }, [A.icono('editar'),
          h('span', { text: 'Nota: ' + r.nota })]));
      }

      // Acciones: una principal según el estado; cancelar va aparte.
      var acciones = h('div', { class: 'botones-columna seccion', style: 'margin-top: 1.5rem' });
      if (sinPrecio && r.estado === 'pendiente') {
        acciones.appendChild(A.boton('Anotar el precio acordado', 'dinero', 'boton-principal boton-grande',
          function () { cambiarAcuerdo(r); }));
      } else if (r.estado === 'pendiente') {
        acciones.appendChild(A.boton('Confirmar reserva', 'check', 'boton-principal boton-grande',
          function () { cambiarEstado(r, 'confirmada'); }));
        acciones.appendChild(A.boton('Anotar pago', 'pago', 'boton-secundario', function () { abrirPago(r); }));
      } else if (r.estado === 'confirmada') {
        var debe = saldo > 0;
        acciones.appendChild(A.boton('Anotar pago', 'pago', debe ? 'boton-principal boton-grande' : 'boton-secundario',
          function () { abrirPago(r); }));
        if (F.deISO(r.entrada) <= diaHoy) {
          acciones.appendChild(A.boton('Marcar como completada', 'bandera', debe ? 'boton-secundario' : 'boton-principal boton-grande',
            function () { cambiarEstado(r, 'completada'); }));
        } else {
          acciones.appendChild(h('p', { class: 'campo-ayuda', text: 'Podrá marcarla como completada cuando el grupo haya llegado.' }));
        }
      } else if (r.estado === 'completada' && saldo > 0) {
        acciones.appendChild(A.boton('Anotar pago', 'pago', 'boton-principal boton-grande', function () { abrirPago(r); }));
      }
      if (!sinPrecio && (r.estado === 'pendiente' || r.estado === 'confirmada')) {
        acciones.appendChild(A.boton('Cambiar precio o depósito', 'editar', 'boton-secundario', function () { cambiarAcuerdo(r); }));
      }
      var p = F.partes(F.deISO(r.entrada));
      acciones.appendChild(A.enlaceBoton('Ver en el calendario', 'calendario',
        'calendario.html?mes=' + F.claveDeMes({ anio: p.anio, mes: p.mes })));
      if (c) {
        acciones.appendChild(A.enlaceBoton('Ver la ficha del cliente', 'usuario',
          'clientes.html?id=' + encodeURIComponent(c.id)));
      }
      cuerpo.appendChild(acciones);

      if (r.estado === 'pendiente' || r.estado === 'confirmada') {
        cuerpo.appendChild(h('div', { class: 'zona-peligro' }, [
          A.boton('Cancelar reserva', 'cancelar', 'boton-peligro boton-bloque', function () { cambiarEstado(r, 'cancelada'); }),
          h('p', { class: 'campo-ayuda', text: 'Las fechas quedarán libres para otras reservas.' })
        ]));
      }
    }

    function repintar() {
      pintarFiltros();
      pintarLista();
      if (abierta && el.detalle.open) {
        pintarDetalle();
        el.detalleTitulo.focus();
      }
    }

    /* Guarda un cambio de la reserva y la deja como respondió el servidor. */
    function guardarReserva(r, metodo, ruta, cuerpo) {
      return A.guardar(metodo, '/api/admin/reservas/' + r.id + ruta, cuerpo).then(function (guardada) {
        if (guardada) {
          Object.assign(r, guardada);
          repintar();
        }
        return Boolean(guardada);
      });
    }

    /* Precio y depósito negociados con el cliente. */
    function cambiarAcuerdo(r) {
      var pasadia = A.calc.esPasadia(r);
      function campo(id, etiqueta, valor, ayuda) {
        return h('div', { class: 'campo' }, [
          h('label', { for: id, text: etiqueta }),
          h('input', { type: 'text', id: id, inputmode: 'decimal', autocomplete: 'off',
            value: valor === null ? '' : String(valor).replace('.', ',') }),
          ayuda ? h('p', { class: 'campo-ayuda', text: ayuda }) : null
        ]);
      }
      var contenido = h('div', { class: 'formulario' }, [
        campo('acuerdo-precio', pasadia ? 'Precio de la pasadía (USD)' : 'Precio por cada 24 horas (USD)', r.precioPorBloque,
          pasadia ? '' : 'La estancia es de ' + A.calc.bloques(r) + (A.calc.bloques(r) === 1 ? ' bloque' : ' bloques') + ' de 24 h.'),
        campo('acuerdo-deposito', 'Depósito acordado (USD)', A.calc.sinPrecio(r) ? null : r.deposito, 'Escriba 0 si no le pide depósito.')
      ]);
      function leer(id) { return D.leer(contenido.querySelector('#' + id).value); }
      A.confirmar({
        titulo: 'Precio de la reserva ' + r.id,
        texto: 'Escriba lo que acordó con el cliente. Los precios de la web no cambian.',
        contenido: contenido,
        aceptar: 'Guardar',
        volver: 'Volver sin cambiar nada',
        validar: function () {
          var precio = leer('acuerdo-precio');
          var deposito = leer('acuerdo-deposito');
          if (!(precio > 0)) { return 'Escriba el precio en dólares, por ejemplo 60.'; }
          if (D.demasiado(precio, 'USD', 1)) { return D.textoDemasiado; }
          if (!(deposito >= 0)) { return 'Escriba el depósito en dólares, o 0 si no pide ninguno.'; }
          if (deposito > precio * A.calc.bloques(r)) {
            return 'El depósito no puede ser mayor que el total (' + D.usd(precio * A.calc.bloques(r)) + ').';
          }
          return '';
        }
      }).then(function (ok) {
        if (!ok) { return; }
        var antes = { precio: r.precioPorBloque, deposito: r.deposito };
        guardarReserva(r, 'PUT', '/acuerdo', { precio: D.r2(leer('acuerdo-precio')), deposito: D.r2(leer('acuerdo-deposito')) })
          .then(function (guardado) {
            if (!guardado) { return; }
            A.aviso('Guardado: total ' + D.usd(A.calc.total(r)) + ', depósito ' + D.usd(r.deposito) + '.', {
              icono: 'dinero',
              deshacer: antes.precio === null ? null : function () { return guardarReserva(r, 'PUT', '/acuerdo', antes); }
            });
          });
      });
    }

    function cambiarEstado(r, nuevo) {
      var saldo = A.calc.saldo(r);
      var pagado = A.calc.pagado(r);
      var fechas = 'del ' + F.media(F.deISO(r.entrada)) + ' al ' + F.media(F.deISO(r.salida));
      var textos = {
        confirmada: {
          titulo: '¿Confirmar la reserva ' + r.id + '?',
          texto: 'Las fechas (' + fechas + ') quedarán reservadas. ' +
            (pagado < r.deposito ? 'Todavía no hay depósito anotado: si ya lo recibió, anótelo después con «Anotar pago».' : ''),
          aceptar: 'Sí, confirmar',
          icono: 'check',
          hecho: 'Reserva ' + r.id + ' confirmada.'
        },
        completada: {
          titulo: '¿Marcar la reserva ' + r.id + ' como completada?',
          texto: 'Indica que el grupo ya terminó su estancia.' +
            (saldo > 0 ? ' Atención: todavía falta cobrar ' + D.usd(saldo) + '.' : ''),
          aceptar: 'Sí, está completada',
          icono: 'bandera',
          hecho: 'Reserva ' + r.id + ' marcada como completada.'
        },
        cancelada: {
          titulo: '¿Cancelar la reserva ' + r.id + '?',
          texto: 'Las fechas ' + fechas + ' quedarán libres para otras reservas.' +
            (pagado > 0 ? ' Lo que ya cobró (' + D.usd(pagado) + ') sigue anotado en «Dinero».' : ''),
          aceptar: 'Sí, cancelar la reserva',
          volver: 'No, mantener la reserva',
          icono: 'cancelar',
          peligro: true,
          hecho: 'Reserva ' + r.id + ' cancelada. Sus fechas quedan libres.'
        }
      }[nuevo];
      A.confirmar(textos).then(function (ok) {
        if (!ok) { return; }
        var anterior = r.estado;
        guardarReserva(r, 'PUT', '/estado', { estado: nuevo }).then(function (guardado) {
          if (!guardado) { return; }
          A.aviso(textos.hecho, {
            icono: nuevo === 'cancelada' ? 'cancelar' : 'check',
            // Si era una cancelación y las fechas ya se ocuparon, el servidor no deja y lo explica.
            deshacer: function () { return guardarReserva(r, 'PUT', '/estado', { estado: anterior }); }
          });
        });
      });
    }

    /* ---------- Nueva reserva ---------- */
    function rellenarClientes(elegido) {
      A.vaciar(el.cliente);
      el.cliente.appendChild(h('option', { value: '', text: 'Elija un cliente' }));
      datos.clientes.slice().sort(function (a, b) {
        return a.nombre.localeCompare(b.nombre, 'es', { numeric: true });
      }).forEach(function (c) {
        el.cliente.appendChild(h('option', { value: c.id, text: c.nombre + ' · ' + c.telefono }));
      });
      el.cliente.value = elegido || '';
    }

    function tipoNueva() {
      return radio(el.fNueva, 'tipo-reserva') === 'pasadia' ? 'pasadia' : 'estancia';
    }

    /* Fechas elegidas en el alta. En una pasadía la salida es el día siguiente (ocupa un día). */
    function fechasNueva() {
      var entrada = F.deISO(el.entrada.value);
      var salida = tipoNueva() === 'pasadia' ? entrada + 1 : F.deISO(el.salida.value);
      if (isNaN(entrada) || isNaN(salida) || salida <= entrada) { return null; }
      return { entrada: entrada, salida: salida };
    }

    /* Solo se pueden elegir las habitaciones disponibles en TODAS las noches y con precio fijado. */
    function actualizarHabitaciones() {
      var total = datos.negocio.habitacionesTotales;
      var f = fechasNueva();
      var libres = f ? A.calc.habitacionesLibres(datos, f.entrada, f.salida) : total;
      var elegida = Number(radio(el.fNueva, 'habitaciones'));
      A.vaciar(el.habitaciones);
      var validas = [];
      for (var n = 1; n <= total; n++) {
        var precio = A.calc.precio(datos, n);
        var cabe = n <= libres;
        var nombre = n + (n === 1 ? ' habitación' : ' habitaciones');
        var texto = !cabe ? nombre + ' · no disponibles en esas fechas'
          : (precio === null ? nombre + ' · precio sin fijar (vea «Servicios y precios»)' : nombre + ' · ' + D.usd(precio) + ' cada 24 h');
        var vale = cabe && precio !== null;
        if (vale) { validas.push(n); }
        el.habitaciones.appendChild(h('label', { class: 'opcion' + (vale ? '' : ' opcion-inactiva') }, [
          h('input', { type: 'radio', name: 'habitaciones', value: String(n), disabled: !vale }),
          h('span', { text: texto })
        ]));
      }
      // Se mantiene la elegida si sigue valiendo; si no, la mayor que valga.
      var marcar = validas.indexOf(elegida) > -1 ? elegida : (validas.length ? validas[validas.length - 1] : null);
      if (marcar !== null) {
        el.fNueva.querySelector('input[name="habitaciones"][value="' + marcar + '"]').checked = true;
      }
      el.habAyuda.textContent = f && libres < total
        ? 'En esas fechas solo hay ' + libres + (libres === 1 ? ' habitación disponible.' : ' habitaciones disponibles.')
        : 'La casa tiene ' + total + ' habitaciones.';
      A.errorCampo(el.habGrupo, el.habError, validas.length ? '' :
        'En esas fechas no hay ninguna opción con precio fijado. Fije el precio en «Servicios y precios» o elija otras fechas.');
    }

    function rellenarHuespedes() {
      var pasadia = tipoNueva() === 'pasadia';
      var max = pasadia && datos.servicios.pasadia.maxPersonas ? datos.servicios.pasadia.maxPersonas : datos.negocio.maxHuespedes;
      var antes = el.huespedes.value || '2';
      A.vaciar(el.huespedes);
      for (var i = 1; i <= max; i++) {
        el.huespedes.appendChild(h('option', { value: String(i),
          text: i + (pasadia ? (i === 1 ? ' persona' : ' personas') : (i === 1 ? ' huésped' : ' huéspedes')) }));
      }
      el.huespedes.value = Number(antes) <= max ? antes : String(max);
      el.huespedesEtiqueta.textContent = pasadia ? 'Personas' : 'Huéspedes';
    }

    /* Estancia o pasadía: muestra solo los campos que corresponden. */
    function tipoReserva() {
      var pasadia = tipoNueva() === 'pasadia';
      el.salidaCampo.hidden = pasadia;
      el.habGrupo.hidden = pasadia;
      el.precioPasadiaCampo.hidden = !pasadia;
      el.entradaEtiqueta.textContent = pasadia ? 'Día de la pasadía' : 'Día de entrada (a las ' + datos.negocio.horaCambio + ')';
      var precioGeneral = datos.servicios.pasadia.precio;
      el.precioPasadiaAyuda.textContent = precioGeneral
        ? 'Precio general de la pasadía: ' + D.usd(precioGeneral) + '. Cámbielo si acordó otro.'
        : 'El precio general de la pasadía no está fijado en «Servicios y precios»: escriba el que acordó con el cliente.';
      if (pasadia && !el.precioPasadia.value && precioGeneral) {
        el.precioPasadia.value = String(precioGeneral).replace('.', ',');
      }
      rellenarHuespedes();
      actualizarHabitaciones();
    }

    function primerDiaLibre(desde) {
      var d = desde;
      while (A.calc.conflictos(datos, d, d + 1).length && d < desde + 365) { d += 1; }
      return d;
    }

    function calculoNueva() {
      var f = fechasNueva();
      if (!f) { return null; }
      var bloques = f.salida - f.entrada;
      if (tipoNueva() === 'pasadia') {
        var acordado = D.leer(el.precioPasadia.value);
        if (!(acordado > 0)) { return null; }
        return { tipo: 'pasadia', entrada: f.entrada, salida: f.salida, bloques: 1, precio: D.r2(acordado),
          total: D.r2(acordado), habitaciones: null };
      }
      var hab = Number(radio(el.fNueva, 'habitaciones'));
      var precio = hab ? A.calc.precio(datos, hab) : null;
      if (!hab || precio === null || hab > A.calc.habitacionesLibres(datos, f.entrada, f.salida)) { return null; }
      return { tipo: 'estancia', entrada: f.entrada, salida: f.salida, bloques: bloques, precio: precio,
        total: precio * bloques, habitaciones: hab };
    }

    function actualizarNueva() {
      var calc = calculoNueva();
      var moneda = radio(el.fNueva, 'nueva-moneda') || 'USD';
      var tasa = moneda === 'USD' ? 1 : D.leer(el.tasa.value);
      A.vaciar(el.precio);
      el.precio.appendChild(A.icono('dinero'));
      if (!calc) {
        el.precio.appendChild(h('p', { text: tipoNueva() === 'pasadia'
          ? 'Elija el día y escriba el precio acordado para ver el total.'
          : 'Elija las fechas y las habitaciones para ver el precio.' }));
      } else {
        el.precio.appendChild(h('div', null, [
          h('p', { class: 'item-titulo', text: 'Total: ' + D.usd(calc.total) +
            (moneda !== 'USD' && tasa > 0 ? ' (≈ ' + D.monto(D.deUSD(calc.total, moneda, tasa), moneda) + ')' : '') }),
          h('p', { class: 'texto-suave', text: (calc.tipo === 'pasadia' ? 'Pasadía de un día. '
            : calc.bloques + (calc.bloques === 1 ? ' bloque' : ' bloques') + ' de 24 h × ' + D.usd(calc.precio) + '. ') +
            'Los extras se cobran aparte.' })
        ]));
        if (!depositoEditado) {
          el.deposito.value = String(D.r2(calc.total * datos.negocio.porcentajeDeposito / 100)).replace('.', ',');
        }
      }
      var pagado = radio(el.fNueva, 'pagado') === 'si';
      el.estadoAyuda.textContent = pagado
        ? 'La reserva quedará confirmada y el depósito se anotará como cobrado hoy.'
        : 'La reserva quedará pendiente. Tiene ' + datos.negocio.horasCaducidadPendiente + ' h (plazo provisional) para pagar el depósito.';
    }

    function comprobarFechas() {
      var campoFechas = tipoNueva() === 'pasadia' ? el.entrada : el.salida;
      A.errorCampo(el.salida, el.fechasError, '');
      A.errorCampo(el.entrada, el.fechasError, '');
      var calc = fechasNueva();
      if (!calc) { return true; }
      var conflictos = A.calc.conflictos(datos, calc.entrada, calc.salida);
      if (!conflictos.length) { return true; }
      var motivos = { pendiente: 'reserva pendiente', reservado: 'reservado', desactivado: 'desactivado' };
      var lista = conflictos.slice(0, 3).map(function (c) {
        return F.corta(c.dia) + ' (' + motivos[c.motivo] + (c.reserva ? ' ' + c.reserva.id : '') + ')';
      }).join(', ');
      A.errorCampo(campoFechas, el.fechasError, (tipoNueva() === 'pasadia' ? 'Ese día no está libre: ' : 'Esas fechas no están libres: ') + lista +
        (conflictos.length > 3 ? ' y ' + (conflictos.length - 3) + ' días más' : '') + '. Elija otras fechas.');
      return false;
    }

    function actualizarMonedaNueva(ponerTasa) {
      var moneda = radio(el.fNueva, 'nueva-moneda') || 'USD';
      el.tasaCampo.hidden = moneda === 'USD';
      if (moneda !== 'USD') {
        el.tasaEtiqueta.textContent = D.preguntaTasa(moneda);
        if (ponerTasa) { el.tasa.value = D.tasaPropuesta(datos, moneda); }
      }
      actualizarNueva();
    }

    function tipoCliente() {
      var nuevo = radio(el.fNueva, 'tipo-cliente') === 'nuevo';
      el.grupoNuevo.hidden = !nuevo;
      el.grupoExistente.hidden = nuevo;
    }

    function limpiarErroresNueva() {
      [[el.cliente, el.clienteError], [el.nombre, el.nombreError], [el.telefono, el.telefonoError],
        [el.email, el.emailError], [el.entrada, el.entradaError], [el.salida, el.salidaError],
        [el.salida, el.fechasError], [el.entrada, el.fechasError], [el.tasa, el.tasaError], [el.deposito, el.depositoError],
        [el.habGrupo, el.habError], [el.precioPasadia, el.precioPasadiaError]]
        .forEach(function (p) { A.errorCampo(p[0], p[1], ''); });
    }

    function abrirNueva(clienteInicial) {
      envioNueva = window.CasitaApi.clave();
      el.fNueva.reset();
      limpiarErroresNueva();
      depositoEditado = false;
      rellenarClientes(clienteInicial || '');
      marcar(el.fNueva, 'tipo-cliente', 'existente');
      tipoCliente();
      var diaHoy = F.hoy();
      var libre = primerDiaLibre(diaHoy);
      el.entrada.min = F.aISO(diaHoy);
      el.salida.min = F.aISO(diaHoy + 1);
      el.entrada.value = F.aISO(libre);
      el.salida.value = F.aISO(libre + 1);
      marcar(el.fNueva, 'tipo-reserva', 'estancia');
      el.precioPasadia.value = '';
      el.huespedes.value = '2';
      tipoReserva();
      marcar(el.fNueva, 'habitaciones', '2');
      actualizarHabitaciones();
      el.huespedes.value = '2';
      marcar(el.fNueva, 'nueva-moneda', 'USD');
      marcar(el.fNueva, 'pagado', 'no');
      marcar(el.fNueva, 'origen', 'telefono');
      actualizarMonedaNueva(true);
      comprobarFechas();
      A.abrirDialogo(el.dNueva);
      (clienteInicial ? el.entrada : el.fNueva.querySelector('input[name="tipo-cliente"]')).focus();
    }

    function validarNueva() {
      limpiarErroresNueva();
      var primero = null;
      function error(campo, nodo, texto) {
        A.errorCampo(campo, nodo, texto);
        if (!primero) { primero = campo; }
      }
      var esNuevo = radio(el.fNueva, 'tipo-cliente') === 'nuevo';
      if (!esNuevo && !el.cliente.value) { error(el.cliente, el.clienteError, 'Elija el cliente, o marque «Cliente nuevo».'); }
      if (esNuevo) {
        if (!el.nombre.value.trim()) { error(el.nombre, el.nombreError, 'Escriba el nombre del cliente.'); }
        if (!/^\+?\d(?:[ -]?\d){7,14}$/.test(el.telefono.value.trim().replace(/\s+/g, ' '))) {
          error(el.telefono, el.telefonoError, 'Escriba el teléfono completo: de 8 a 15 números, con + delante si quiere.');
        }
        var email = el.email.value.trim();
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          error(el.email, el.emailError, 'El correo no parece correcto. Revíselo o déjelo vacío.');
        }
      }
      var diaHoy = F.hoy();
      var entrada = F.deISO(el.entrada.value);
      var salida = F.deISO(el.salida.value);
      if (isNaN(entrada)) { error(el.entrada, el.entradaError, 'Elija el día de entrada.'); }
      else if (entrada < diaHoy) { error(el.entrada, el.entradaError, 'La entrada no puede ser un día que ya pasó.'); }
      var pasadia = tipoNueva() === 'pasadia';
      if (!pasadia) {
        if (isNaN(salida)) { error(el.salida, el.salidaError, 'Elija el día de salida.'); }
        else if (!isNaN(entrada) && salida <= entrada) {
          error(el.salida, el.salidaError, 'La salida tiene que ser después de la entrada (al menos un día).');
        }
      }
      if (!primero && !comprobarFechas()) { primero = pasadia ? el.entrada : el.salida; }
      if (pasadia) {
        if (!(D.leer(el.precioPasadia.value) > 0)) {
          error(el.precioPasadia, el.precioPasadiaError, 'Escriba el precio que acordó, en dólares. Por ejemplo: 60.');
        } else if (D.demasiado(D.leer(el.precioPasadia.value), 'USD', 1)) {
          error(el.precioPasadia, el.precioPasadiaError, D.textoDemasiado);
        }
      } else if (!primero && fechasNueva()) {
        var habElegida = Number(radio(el.fNueva, 'habitaciones'));
        var habLibres = A.calc.habitacionesLibres(datos, fechasNueva().entrada, fechasNueva().salida);
        if (!habElegida || habElegida > habLibres || A.calc.precio(datos, habElegida) === null) {
          error(el.habGrupo, el.habError, 'Elija cuántas habitaciones (en esas fechas hay ' + habLibres + ' disponibles).');
          primero = el.fNueva.querySelector('input[name="habitaciones"]:not(:disabled)') || el.entrada;
        }
      }
      var moneda = radio(el.fNueva, 'nueva-moneda') || 'USD';
      var tasa = 1;
      if (moneda !== 'USD') {
        tasa = D.leer(el.tasa.value);
        if (!(tasa > 0)) { error(el.tasa, el.tasaError, 'Escriba la tasa de cambio.'); }
        else if (D.tasaRara(moneda, tasa)) { error(el.tasa, el.tasaError, D.textoTasaRara(moneda)); }
      }
      var calc = calculoNueva();
      var deposito = D.leer(el.deposito.value);
      if (!(deposito >= 0)) { error(el.deposito, el.depositoError, 'Escriba el depósito en dólares, por ejemplo 150.'); }
      else if (calc && deposito > calc.total) {
        error(el.deposito, el.depositoError, 'El depósito no puede ser mayor que el total (' + D.usd(calc.total) + ').');
      }
      var huespedes = Number(el.huespedes.value);
      if (primero || !calc) {
        if (primero) { primero.focus(); }
        return null;
      }
      return {
        esNuevo: esNuevo,
        calc: calc,
        huespedes: huespedes,   // la lista ya solo ofrece de 1 al máximo
        moneda: moneda,
        tasa: tasa,
        deposito: D.r2(deposito),
        pagado: radio(el.fNueva, 'pagado') === 'si',
        origen: radio(el.fNueva, 'origen') || 'telefono'
      };
    }

    function guardarNueva(v) {
      A.guardar('POST', '/api/admin/reservas', {
        clave: envioNueva,
        tipo: v.calc.tipo,
        clienteId: v.esNuevo ? null : el.cliente.value,
        clienteNuevo: v.esNuevo ? { nombre: el.nombre.value.trim(), telefono: el.telefono.value.trim().replace(/\s+/g, ' '),
          correo: el.email.value.trim(), ofertas: el.ofertas.checked } : null,
        entrada: F.aISO(v.calc.entrada),
        salida: F.aISO(v.calc.salida),
        habitaciones: v.calc.habitaciones,
        personas: v.huespedes,
        precioPasadia: v.calc.tipo === 'pasadia' ? v.calc.precio : null,
        moneda: v.moneda,
        tasa: v.tasa,
        deposito: v.deposito,
        pagado: v.pagado,
        origen: v.origen,
        nota: el.nota.value.trim()
      }).then(function (alta) {
        if (alta) { altaGuardada(alta.reserva, alta.cliente); }
      });
    }

    function altaGuardada(r, cliente) {
      var esNuevo = !A.calc.cliente(datos, cliente.id);
      datos.reservas = datos.reservas.concat([r]);
      if (esNuevo) { datos.clientes = datos.clientes.concat([cliente]); }
      A.cerrarDialogo(el.dNueva);
      if (filtro !== 'todas' && filtro !== r.estado) { filtro = 'todas'; }
      // La reserva nueva tiene que verse en la lista: se quita la búsqueda que hubiera.
      busqueda.q = '';
      busqueda.dia = '';
      el.buscar.value = '';
      el.buscarDia.value = '';
      guardarEnDireccion();
      el.buscarBorrar.hidden = true;
      repintar();
      var pasadia = A.calc.esPasadia(r);
      var entrada = F.corta(F.deISO(r.entrada));
      A.aviso((pasadia ? 'Pasadía ' : 'Reserva ') + r.id + ' guardada (' + A.catalogo.ESTADOS[r.estado].nombre.toLowerCase() + '): ' +
        (pasadia ? entrada : entrada + ' – ' + F.corta(F.deISO(r.salida))) + ', ' + D.usd(A.calc.total(r)) + '.', {
        deshacer: function () {
          return A.guardar('DELETE', '/api/admin/reservas/' + r.id).then(function (ok) {
            if (!ok) { return false; }
            datos.reservas = datos.reservas.filter(function (x) { return x.id !== r.id; });
            if (esNuevo) { datos.clientes = datos.clientes.filter(function (c) { return c.id !== cliente.id; }); }
            if (abierta === r.id && el.detalle.open) { A.cerrarDialogo(el.detalle); abierta = null; }
            repintar();
            return true;
          });
        }
      });
    }

    /* ---------- Anotar pago ---------- */
    function sugerenciaPago(r, concepto) {
      var pagado = A.calc.pagado(r);
      return concepto === 'deposito' ? Math.max(0, D.r2(r.deposito - pagado)) : A.calc.saldo(r);
    }

    var montoTocado = false;
    function ponerMontoSugerido() {
      if (montoTocado || !reservaPago) { return; }
      var moneda = radio(el.fPago, 'pago-moneda') || 'USD';
      var tasa = moneda === 'USD' ? 1 : D.leer(el.pagoTasa.value);
      var usd = sugerenciaPago(reservaPago, radio(el.fPago, 'concepto'));
      el.pagoMonto.value = usd > 0 && tasa > 0 ? String(D.deUSD(usd, moneda, tasa)).replace('.', ',') : '';
    }

    function actualizarPago(ponerTasa) {
      var moneda = radio(el.fPago, 'pago-moneda') || 'USD';
      el.pagoTasaCampo.hidden = moneda === 'USD';
      if (moneda !== 'USD') {
        el.pagoTasaEtiqueta.textContent = D.preguntaTasa(moneda);
        if (ponerTasa) { el.pagoTasa.value = D.tasaPropuesta(datos, moneda); }
      }
      ponerMontoSugerido();
      equivalentePago();
    }

    function equivalentePago() {
      var moneda = radio(el.fPago, 'pago-moneda') || 'USD';
      var monto = D.leer(el.pagoMonto.value);
      var tasa = moneda === 'USD' ? 1 : D.leer(el.pagoTasa.value);
      el.pagoEquivalente.textContent = monto > 0 && tasa > 0
        ? (moneda === 'USD' ? 'Se anotará: ' + D.usd(monto) : 'Equivale a ' + D.usd(D.aUSD(monto, moneda, tasa)) + '.')
        : 'Escriba la cantidad recibida.';
    }

    function abrirPago(r) {
      reservaPago = r;
      envioPago = window.CasitaApi.clave();
      montoTocado = false;
      el.fPago.reset();
      [[el.pagoMonto, el.pagoMontoError], [el.pagoTasa, el.pagoTasaError], [el.pagoFecha, el.pagoFechaError]]
        .forEach(function (p) { A.errorCampo(p[0], p[1], ''); });
      var saldo = A.calc.saldo(r);
      el.pagoResumen.textContent = 'Reserva ' + r.id + ' · ' + A.calc.nombreCliente(datos, r.clienteId) +
        '. Falta por cobrar: ' + textoDinero(saldo, r.moneda, r.tasa) + '.';
      marcar(el.fPago, 'concepto', A.calc.pagado(r) < r.deposito ? 'deposito' : 'resto');
      marcar(el.fPago, 'pago-moneda', r.moneda);
      el.pagoFecha.max = F.aISO(F.hoy());
      el.pagoFecha.value = F.aISO(F.hoy());
      actualizarPago(true);
      A.abrirDialogo(el.dPago);
      el.pagoMonto.focus();
    }

    function guardarPago() {
      var r = reservaPago;
      var errores = [];
      [[el.pagoMonto, el.pagoMontoError], [el.pagoTasa, el.pagoTasaError], [el.pagoFecha, el.pagoFechaError]]
        .forEach(function (p) { A.errorCampo(p[0], p[1], ''); });
      var moneda = radio(el.fPago, 'pago-moneda') || 'USD';
      var tasa = moneda === 'USD' ? 1 : D.leer(el.pagoTasa.value);
      var monto = D.leer(el.pagoMonto.value);
      if (moneda !== 'USD' && tasa > 0 && D.tasaRara(moneda, tasa)) {
        A.errorCampo(el.pagoTasa, el.pagoTasaError, D.textoTasaRara(moneda));
        errores.push(el.pagoTasa);
      }
      if (moneda !== 'USD' && !(tasa > 0)) {
        A.errorCampo(el.pagoTasa, el.pagoTasaError, 'Escriba la tasa de cambio.');
        errores.push(el.pagoTasa);
      }
      if (!(monto > 0)) {
        A.errorCampo(el.pagoMonto, el.pagoMontoError, 'Escriba la cantidad recibida, por ejemplo 150.');
        errores.unshift(el.pagoMonto);
      } else if (tasa > 0 && D.aUSD(monto, moneda, tasa) > A.calc.saldo(r) + 0.01) {
        A.errorCampo(el.pagoMonto, el.pagoMontoError, 'Es más de lo que falta por cobrar (' + D.usd(A.calc.saldo(r)) +
          '). Los extras se anotan en «Dinero».');
        errores.unshift(el.pagoMonto);
      }
      var fecha = F.deISO(el.pagoFecha.value);
      if (isNaN(fecha) || fecha > F.hoy()) {
        A.errorCampo(el.pagoFecha, el.pagoFechaError, 'Elija la fecha del pago (hoy o antes).');
        errores.push(el.pagoFecha);
      }
      if (errores.length) {
        errores[0].focus();
        return;
      }
      var pago = { fecha: el.pagoFecha.value, monto: D.r2(monto), moneda: moneda, tasa: tasa,
        concepto: radio(el.fPago, 'concepto') || 'pago', clave: envioPago };
      var antes = r.pagos.map(function (p) { return p.id; });
      guardarReserva(r, 'POST', '/pagos', pago).then(function (guardado) {
        if (guardado) { pagoGuardado(r, pago, antes); }
      });
    }

    function pagoGuardado(r, pago, antes) {
      var moneda = pago.moneda;
      var tasa = pago.tasa;
      var nuevo = r.pagos.filter(function (p) { return antes.indexOf(p.id) === -1; })[0];
      A.cerrarDialogo(el.dPago);
      repintar();
      var saldo = A.calc.saldo(r);
      A.aviso('Pago anotado: ' + D.monto(pago.monto, moneda) + (moneda !== 'USD' ? ' (' + D.usd(D.aUSD(pago.monto, moneda, tasa)) + ')' : '') +
        '. ' + (saldo > 0 ? 'Falta ' + D.usd(saldo) + '.' : 'Ya está pagada por completo.') +
        (r.estado === 'pendiente' ? ' Ahora puede confirmar la reserva.' : ''), {
        icono: 'pago',
        deshacer: nuevo ? function () { return guardarReserva(r, 'DELETE', '/pagos/' + nuevo.id); } : null
      });
    }

    /* ---------- Eventos ---------- */
    el.nueva.addEventListener('click', function () { abrirNueva(); });
    function cerrarDetalle() {
      abierta = null;
      A.cerrarDialogo(el.detalle);
      guardarEnDireccion();   // quita ?id= para que recargar no lo vuelva a abrir
    }
    el.detalleCerrar.addEventListener('click', cerrarDetalle);
    el.detalle.addEventListener('cancel', function (e) { e.preventDefault(); cerrarDetalle(); });

    // Búsqueda en vivo: espera 200 ms desde la última tecla para no repintar en cada letra.
    var esperaBusqueda = null;
    el.buscar.addEventListener('input', function () {
      clearTimeout(esperaBusqueda);
      esperaBusqueda = setTimeout(function () {
        busqueda.q = el.buscar.value.slice(0, 80);
        mostrar = POR_PAGINA;
        actualizarBusqueda();
      }, 200);
    });
    // Intro en el móvil ("Buscar"): busca ya, sin esperar.
    el.buscar.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        clearTimeout(esperaBusqueda);
        busqueda.q = el.buscar.value.slice(0, 80);
        actualizarBusqueda();
      }
    });
    el.buscarDia.addEventListener('change', function () {
      busqueda.dia = /^\d{4}-\d{2}-\d{2}$/.test(el.buscarDia.value) ? el.buscarDia.value : '';
      mostrar = POR_PAGINA;
      actualizarBusqueda();
    });
    el.buscarBorrar.addEventListener('click', borrarBusqueda);

    el.nuevaCancelar.addEventListener('click', function () { A.cerrarDialogo(el.dNueva); });
    el.dNueva.addEventListener('cancel', function (e) { e.preventDefault(); A.cerrarDialogo(el.dNueva); });
    el.fNueva.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = validarNueva();
      if (v) { guardarNueva(v); }
    });
    el.fNueva.addEventListener('change', function (e) {
      var n = e.target.name;
      if (n === 'tipo-cliente') { tipoCliente(); }
      if (n === 'nueva-moneda') { actualizarMonedaNueva(true); return; }
      if (n === 'tipo-reserva') {
        tipoReserva();
        actualizarNueva();
        comprobarFechas();
        return;
      }
      if (e.target === el.entrada) {
        // Si la salida queda antes de la entrada, se propone una noche más.
        var ent = F.deISO(el.entrada.value);
        if (!isNaN(ent) && !(F.deISO(el.salida.value) > ent)) { el.salida.value = F.aISO(ent + 1); }
        if (!isNaN(ent)) { el.salida.min = F.aISO(ent + 1); }
      }
      if (e.target === el.entrada || e.target === el.salida || n === 'habitaciones') {
        if (n !== 'habitaciones') { actualizarHabitaciones(); }
        actualizarNueva();
        comprobarFechas();
        return;
      }
      actualizarNueva();
    });
    el.tasa.addEventListener('input', actualizarNueva);
    el.precioPasadia.addEventListener('input', actualizarNueva);
    el.deposito.addEventListener('input', function () { depositoEditado = true; });

    el.pagoCancelar.addEventListener('click', function () { A.cerrarDialogo(el.dPago); });
    el.dPago.addEventListener('cancel', function (e) { e.preventDefault(); A.cerrarDialogo(el.dPago); });
    el.fPago.addEventListener('submit', function (e) { e.preventDefault(); guardarPago(); });
    el.fPago.addEventListener('change', function (e) {
      if (e.target.name === 'pago-moneda') { actualizarPago(true); }
      if (e.target.name === 'concepto') { ponerMontoSugerido(); equivalentePago(); }
    });
    el.pagoMonto.addEventListener('input', function () { montoTocado = true; equivalentePago(); });
    el.pagoTasa.addEventListener('input', function () { ponerMontoSugerido(); equivalentePago(); });

    /* ---------- Arranque ---------- */
    rellenarHuespedes();
    actualizarHabitaciones();
    el.buscar.value = busqueda.q;
    el.buscarDia.value = busqueda.dia;
    el.buscarBorrar.hidden = !buscando();
    pintarFiltros();
    pintarLista();
    var idParam = A.parametro('id');
    if (idParam) {
      abrirDetalle(idParam);
    } else if (A.parametro('nueva')) {
      el.nueva.focus();
      abrirNueva(A.parametro('cliente') || '');
    } else if (A.parametro('buscar')) {
      // Desde «Buscar reserva» en Inicio: el cursor ya está donde hay que escribir.
      el.buscar.focus();
      guardarEnDireccion();   // quita ?buscar=1: recargar no vuelve a saltar
    }
  });
})();
