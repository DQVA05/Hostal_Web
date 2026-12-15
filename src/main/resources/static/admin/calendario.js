/* Casita de Tercera · Panel · Calendario.
   Mes a mes, semana de lunes a domingo, fecha de La Habana.
   Estados: disponible, pendiente, reservado, desactivado (icono + patrón + texto).
   Los días con reserva (pendiente o confirmada) y los que ya pasaron están BLOQUEADOS:
   llevan candado, aria-disabled="true", nunca entran en una selección y al tocarlos se ve
   el resumen de su reserva. Tocar un día libre o desactivado lo elige; tocar otro forma un
   periodo. Si el periodo cruza días bloqueados, solo cambian los demás, y se dice cuáles.
   La regla está en una sola función pura: Admin.calc.diasModificables(rango, accion).
   Para los días libres elegidos también se puede indicar cuántas habitaciones hay
   disponibles (la web solo ofrece esas) y si se acepta pasadía ese día.
   Cada cambio se guarda en el servidor (POST/PUT /api/admin/dias/…), que aplica la misma
   regla que A.calc.diasModificables. */
(function () {
  'use strict';

  var A = window.Admin;
  var F = A.fecha;
  var h = A.h;

  A.iniciar(function (datos) {
    var el = {
      titulo: document.getElementById('calendario-titulo'),
      dias: document.getElementById('calendario-dias'),
      anterior: document.getElementById('mes-anterior'),
      siguiente: document.getElementById('mes-siguiente'),
      mensaje: document.getElementById('calendario-mensaje'),
      panel: document.getElementById('panel'),
      contadores: document.getElementById('contadores')
    };

    var diaHoy = F.hoy();
    var pHoy = F.partes(diaHoy);
    var estado = {
      mes: { anio: pHoy.anio, mes: pHoy.mes },
      desde: null,      // primer día tocado
      hasta: null,      // segundo día tocado (puede ser anterior al primero)
      consulta: null,   // día bloqueado (reserva o pasado) que se está consultando
      foco: null
    };
    var paramMes = A.parametro('mes');
    if (/^\d{4}-\d{2}$/.test(paramMes || '')) {
      estado.mes = F.mesDeClave(paramMes);
    }
    var guia = A.parametro('accion') === 'bloquear';

    var ocupacion;
    var desactivados;
    function recalcular() {
      ocupacion = A.calc.ocupacion(datos);
      desactivados = A.calc.desactivados(datos);
    }

    function estadoDe(n) {
      return A.calc.estadoDia(n, ocupacion, desactivados);
    }

    /* Bloqueado = no se puede elegir nunca: ya pasó o tiene reserva. */
    function bloqueado(n) {
      var e = estadoDe(n);
      return n < F.hoy() || e === 'pendiente' || e === 'reservado';
    }

    function seleccion() {
      if (estado.desde === null) { return null; }
      var b = estado.hasta === null ? estado.desde : estado.hasta;
      return { desde: Math.min(estado.desde, b), hasta: Math.max(estado.desde, b) };
    }

    /* Los días del periodo elegido con su estado: la entrada de diasModificables(). */
    function rangoDe(sel) {
      var lista = [];
      var diaActual = F.hoy();
      for (var d = sel.desde; d <= sel.hasta; d++) {
        lista.push({ dia: d, estado: estadoDe(d), pasado: d < diaActual });
      }
      return lista;
    }

    function textoDias(n) {
      return n + (n === 1 ? ' día' : ' días');
    }

    function textoPeriodo(sel) {
      if (sel.desde === sel.hasta) { return 'el ' + F.media(sel.desde); }
      return 'del ' + F.media(sel.desde) + ' al ' + F.media(sel.hasta);
    }

    /* "El 8 y el 9 de diciembre no se tocan porque tienen una reserva." */
    var POR_QUE = {
      reserva: ['no se toca porque tiene una reserva.', 'no se tocan porque tienen una reserva.'],
      pasado: ['no se toca porque ya pasó.', 'no se tocan porque ya pasaron.'],
      'ya-desactivado': ['ya estaba desactivado.', 'ya estaban desactivados.'],
      'ya-disponible': ['ya estaba disponible.', 'ya estaban disponibles.']
    };
    function frasesOmitidos(omitidos) {
      var grupos = {};
      omitidos.forEach(function (o) { (grupos[o.motivo] = grupos[o.motivo] || []).push(o.dia); });
      return ['reserva', 'pasado', 'ya-desactivado', 'ya-disponible'].filter(function (m) { return grupos[m]; })
        .map(function (m) {
          var lista = F.listaDias(grupos[m]);
          return lista.charAt(0).toUpperCase() + lista.slice(1) + ' ' + POR_QUE[m][grupos[m].length === 1 ? 0 : 1];
        });
    }

    var NOMBRES = { disponible: 'disponible', pendiente: 'reserva pendiente', reservado: 'reservado', desactivado: 'desactivado' };
    var ICONOS = { pendiente: 'reloj', reservado: 'check', desactivado: 'cerrado' };

    /* ---------- Calendario ---------- */
    function pintar(enfocar) {
      var mes = estado.mes;
      var primero = F.numeroDeDia(mes.anio, mes.mes, 1);
      var ultimo = primero + F.diasDelMes(mes.anio, mes.mes) - 1;
      el.titulo.textContent = F.nombreMes(mes);

      var foco = estado.foco;
      if (foco === null || foco < primero || foco > ultimo) {
        foco = (diaHoy >= primero && diaHoy <= ultimo) ? diaHoy : primero;
      }
      estado.foco = foco;

      var sel = seleccion();
      var filas = document.createDocumentFragment();
      var fila = null;
      var desde = primero - F.columna(primero);
      for (var i = 0; i < 42; i++) {   // siempre 6 semanas: el alto no cambia
        if (i % 7 === 0) {
          fila = h('tr');
          filas.appendChild(fila);
        }
        var dia = desde + i;
        var celda = h('td');
        fila.appendChild(celda);
        if (dia < primero || dia > ultimo) { continue; }

        var est = estadoDe(dia);
        var pasado = dia < diaHoy;
        var cerrado = bloqueado(dia);
        var elegido = !cerrado && sel !== null && dia >= sel.desde && dia <= sel.hasta;

        var etiqueta = F.larga(dia);
        if (dia === diaHoy) { etiqueta += ', hoy'; }
        etiqueta += ', ' + NOMBRES[est];
        var o = ocupacion.get(dia);
        if (o) {
          etiqueta += ': ' + (A.calc.esPasadia(o.reserva) ? 'pasadía ' : 'reserva ') + o.reserva.id + ' de ' +
            A.calc.nombreCliente(datos, o.reserva.clienteId);
        } else if (est === 'desactivado') {
          etiqueta += ' (' + A.catalogo.MOTIVOS[desactivados.get(dia).motivo] + ')';
        }
        var libre = !pasado && est === 'disponible';
        var hab = A.calc.habitacionesDia(datos, dia);
        var limitado = libre && hab < datos.negocio.habitacionesTotales;
        var conPasadia = libre && A.calc.pasadiaPermitida(datos, dia);
        if (limitado) { etiqueta += ', solo ' + hab + (hab === 1 ? ' habitación disponible' : ' habitaciones disponibles'); }
        if (conPasadia) { etiqueta += ', acepta pasadía'; }
        if (pasado) { etiqueta += ', ya pasó'; }
        if (cerrado) { etiqueta += '. Bloqueado: no se puede elegir' + (o ? '; pulse para ver la reserva' : ''); }
        if (elegido) { etiqueta += ', elegido'; }

        var clases = 'dia dia-' + est + (pasado ? ' dia-pasado' : '') + (dia === diaHoy ? ' dia-hoy' : '') +
          (cerrado ? ' dia-bloqueado' : '');
        var boton = h('button', {
          type: 'button',
          class: clases,
          'data-dia': String(dia),
          tabindex: dia === foco ? '0' : '-1',
          'aria-label': etiqueta,
          'aria-pressed': cerrado ? null : (elegido ? 'true' : 'false'),
          'aria-disabled': cerrado ? 'true' : null,
          'aria-current': dia === diaHoy ? 'date' : null
        }, [
          cerrado ? h('span', { class: 'dia-candado', 'aria-hidden': 'true' }, A.icono('candado')) : null,
          h('span', { class: 'dia-numero', 'aria-hidden': 'true', text: String(dia - primero + 1) }),
          ICONOS[est] ? A.icono(ICONOS[est]) : null,
          limitado || conPasadia ? h('span', { class: 'dia-marcas', 'aria-hidden': 'true' }, [
            conPasadia ? A.icono('sol') : null,
            limitado ? h('span', { class: 'dia-hab', text: hab + ' hab' }) : null
          ]) : null
        ]);
        celda.appendChild(boton);
      }
      A.vaciar(el.dias).appendChild(filas);
      if (enfocar) {
        var activo = el.dias.querySelector('button[tabindex="0"]');
        if (activo) { activo.focus(); }
      }
      pintarContadores();
    }

    /* ---------- Contadores del mes visible ---------- */
    function pintarContadores() {
      var p = A.calc.periodoMes(estado.mes);
      var r = A.calc.resumenDias(datos, p.desde, p.hasta);
      function cifra(etiqueta, valor, nota, ancha) {
        return h('div', { class: 'cifra' + (ancha ? ' cifra-ancha' : '') }, [
          h('span', { class: 'cifra-etiqueta', text: etiqueta }),
          h('span', { class: 'cifra-valor', text: valor }),
          nota ? h('span', { class: 'cifra-nota', text: nota }) : null
        ]);
      }
      var menos = 0;
      var conPasadia = 0;
      for (var d = Math.max(p.desde, diaHoy); d <= p.hasta; d++) {
        if (estadoDe(d) !== 'disponible') { continue; }
        if (A.calc.habitacionesDia(datos, d) < datos.negocio.habitacionesTotales) { menos += 1; }
        if (A.calc.pasadiaPermitida(datos, d)) { conPasadia += 1; }
      }
      var base = r.total - r.desactivados;
      A.vaciar(el.contadores);
      [
        cifra('Disponibles', String(r.disponibles), 'desde hoy'),
        cifra('Con menos habitaciones', String(menos), 'días libres con 1 o 2'),
        cifra('Aceptan pasadía', String(conPasadia), 'días libres'),
        cifra('Pendientes', String(r.pendientes)),
        cifra('Reservados', String(r.reservados)),
        cifra('Desactivados', String(r.desactivados)),
        // Si todo el mes está desactivado no hay base: se dice en vez de dividir entre cero.
        cifra('Ocupación', base > 0 ? Math.round(r.ocupacion * 100) + ' %' : 'Sin datos',
          base > 0 ? 'Días reservados ÷ (días del mes − desactivados). Días pasados sin reserva: ' + r.pasadosLibres + '.'
            : 'Todos los días del mes están desactivados.', true)
      ].forEach(function (c) { el.contadores.appendChild(c); });
    }

    /* ---------- Mensaje junto al calendario (role="status": se anuncia solo) ----------
       verlo: además lo trae a la vista (cuando nace de algo que el dueño no esperaba). */
    function mensaje(texto, verlo) {
      A.vaciar(el.mensaje);
      if (!texto) { return; }
      el.mensaje.appendChild(h('p', { class: 'nota nota-aviso' }, [A.icono('alerta'), h('span', { text: texto })]));
      if (verlo && el.mensaje.scrollIntoView) { el.mensaje.scrollIntoView({ block: 'nearest' }); }
    }

    /* ---------- Panel bajo el calendario ---------- */
    function pintarPanel() {
      A.vaciar(el.panel);

      if (estado.consulta !== null) {
        el.panel.appendChild(panelConsulta(estado.consulta));
        return;
      }

      var sel = seleccion();
      if (!sel) {
        el.panel.appendChild(h('div', { class: 'tarjeta pila' }, [
          guia ? h('p', { class: 'nota nota-aviso' }, [A.icono('cerrado'),
            h('span', { text: 'Para desactivar días: pulse el primer día y después el último. Luego pulse «Desactivar».' })])
            : null,
          h('p', { text: 'Ningún día elegido. Pulse en el calendario un día disponible o desactivado.' })
        ]));
        return;
      }

      var rango = rangoDe(sel);
      var paraDesactivar = A.calc.diasModificables(rango, 'desactivar');
      var paraActivar = A.calc.diasModificables(rango, 'activar');
      var libres = paraDesactivar.dias;
      var cerrados = paraActivar.dias;
      var conReserva = paraDesactivar.omitidos.filter(function (o) { return o.motivo === 'reserva'; })
        .map(function (o) { return o.dia; });
      var pasados = paraDesactivar.omitidos.filter(function (o) { return o.motivo === 'pasado'; })
        .map(function (o) { return o.dia; });

      var tarjeta = h('div', { class: 'tarjeta pila' }, [
        h('p', { class: 'item-titulo', text: 'Ha elegido ' + textoPeriodo(sel) + '.' })
      ]);

      // Qué hay dentro, en una lista corta (solo las líneas que tienen días).
      var resumen = h('ul', { class: 'resumen-eleccion' });
      if (libres.length) { resumen.appendChild(h('li', { text: 'Libres: ' + textoDias(libres.length) })); }
      if (cerrados.length) {
        var texto = 'Desactivados: ' + textoDias(cerrados.length);
        if (sel.desde === sel.hasta) {
          var b = desactivados.get(cerrados[0]);
          texto += ' (motivo: ' + A.catalogo.MOTIVOS[b.motivo].toLowerCase() + (b.nota ? ' — ' + b.nota : '') + ')';
        }
        resumen.appendChild(h('li', { text: texto }));
      }
      if (conReserva.length) {
        resumen.appendChild(h('li', null, [A.icono('candado', 'icono-peq'), ' ',
          h('span', { text: 'Con reserva: ' + F.listaDias(conReserva) + '. No se tocan.' })]));
      }
      if (pasados.length) {
        resumen.appendChild(h('li', null, [A.icono('candado', 'icono-peq'), ' ',
          h('span', { text: 'Ya pasaron: ' + F.listaDias(pasados) + '. No se tocan.' })]));
      }
      tarjeta.appendChild(resumen);
      if (estado.hasta === null) {
        tarjeta.appendChild(h('p', { class: 'texto-suave', text: 'Si quiere elegir un periodo, pulse ahora el último día.' }));
      }

      // Las dos acciones siempre en el mismo sitio. La que no sirve queda apagada y dice por qué.
      var botones = h('div', { class: 'botones-columna' });
      var principalUsado = false;
      function accion(texto, icono, dias, porQueNo, alPulsar) {
        var vale = dias.length > 0;
        var idMotivo = 'motivo-' + icono;
        var clase = vale && !principalUsado ? 'boton-principal boton-grande' : 'boton-secundario';
        if (vale && !principalUsado) { principalUsado = true; }
        var b = A.boton(vale ? texto + ' ' + textoDias(dias.length) : texto, icono, clase, function () {
          if (b.getAttribute('aria-disabled') === 'true') {
            mensaje(porQueNo);
            return;
          }
          alPulsar(sel);
        }, vale ? null : { 'aria-disabled': 'true', 'aria-describedby': idMotivo });
        botones.appendChild(h('div', { class: 'accion' }, [
          b,
          vale ? null : h('p', { class: 'motivo-boton', id: idMotivo }, [A.icono('info', 'icono-peq'), h('span', { text: porQueNo })])
        ]));
      }
      accion('Desactivar', 'cerrado', libres, cerrados.length && !conReserva.length
        ? 'No se puede desactivar: los días elegidos ya están desactivados.'
        : 'No se puede desactivar: no hay días libres en lo que eligió.', desactivar);
      accion('Activar', 'check', cerrados,
        'No se puede activar: no hay días desactivados en lo que eligió.', activar);
      botones.appendChild(A.boton('Quitar selección', 'cerrar', 'boton-secundario', quitarSeleccion));
      tarjeta.appendChild(botones);
      if (libres.length) {
        tarjeta.appendChild(bloqueHabitaciones(libres));
        tarjeta.appendChild(bloquePasadia(libres));
      }
      el.panel.appendChild(tarjeta);
    }

    /* Habitaciones disponibles en los días libres elegidos. La web solo ofrece esas. */
    function bloqueHabitaciones(libres) {
      var total = datos.negocio.habitacionesTotales;
      var valores = libres.map(function (d) { return A.calc.habitacionesDia(datos, d); });
      var iguales = valores.every(function (v) { return v === valores[0]; });
      var opciones = h('div', { class: 'filtros' });
      for (var k = 1; k <= total; k++) {
        (function (k) {
          var actual = iguales && valores[0] === k;
          opciones.appendChild(h('button', {
            type: 'button',
            class: 'filtro',
            'aria-pressed': actual ? 'true' : 'false',
            onclick: function () { if (!actual) { cambiarHabitaciones(libres, k); } }
          }, [A.icono('check'), h('span', { text: k + (k === 1 ? ' habitación' : ' habitaciones') })]));
        })(k);
      }
      return h('div', { class: 'pila subseccion' }, [
        h('h3', { class: 'subseccion-titulo' }, [A.icono('cama'), h('span', { text: 'Habitaciones disponibles' })]),
        h('p', { class: 'ayuda', text: 'Si alguna habitación no se puede usar (por ejemplo, está en reparación), ' +
          'indíquelo aquí. La web solo ofrecerá las que queden. Solo cambia los días libres.' }),
        iguales ? null : h('p', { class: 'texto-suave', text: 'Ahora los días libres elegidos no tienen todos lo mismo.' }),
        opciones
      ]);
    }

    /* Pasadía: alquilar la casa para un solo día, sin dormir. */
    function bloquePasadia(libres) {
      var titulo = h('h3', { class: 'subseccion-titulo' }, [A.icono('sol'), h('span', { text: 'Pasadía' })]);
      var ayuda = h('p', { class: 'ayuda', text: 'Pasadía: el cliente alquila la casa para un solo día, sin dormir. ' +
        'Elija si la acepta en estos días.' });
      var apagada = libres.filter(function (d) { return !A.servicios.ofrece('pasadia', d); });
      var nota = apagada.length ? h('div', { class: 'nota nota-aviso' }, [A.icono('alerta'), h('div', null, [
        h('p', { text: 'Ahora la pasadía no se ofrece' + (apagada.length === libres.length ? ' en estos días'
          : ' ' + F.listaDias(apagada)) + ': los clientes no la ven, aunque marque el día aquí.' }),
        A.enlaceBoton('Ir a Servicios y precios', 'ajustes', 'servicios.html', 'boton-secundario')
      ])]) : null;
      var si = libres.filter(function (d) { return A.calc.pasadiaMarcada(datos, d); });
      var no = libres.filter(function (d) { return !A.calc.pasadiaMarcada(datos, d); });
      var botones = h('div', { class: 'botones-columna' });
      if (no.length) {
        botones.appendChild(A.boton('Aceptar pasadía (' + textoDias(no.length) + ')', 'sol', 'boton-secundario',
          function () { cambiarPasadia(no, true); }));
      }
      if (si.length) {
        botones.appendChild(A.boton('No aceptar pasadía (' + textoDias(si.length) + ')', 'cerrar', 'boton-secundario',
          function () { cambiarPasadia(si, false); }));
      }
      var estadoTexto = !si.length ? 'Ninguno de estos días acepta pasadía.'
        : (!no.length ? 'Todos estos días aceptan pasadía.' : si.length + ' de ' + libres.length + ' días aceptan pasadía.');
      return h('div', { class: 'pila subseccion' }, [titulo, ayuda, nota, h('p', { text: estadoTexto }), botones]);
    }

    function panelConsulta(dia) {
      var est = estadoDe(dia);
      var o = ocupacion.get(dia);
      var tarjeta = h('div', { class: 'tarjeta pila' });
      if (o) {
        var r = o.reserva;
        var saldo = A.calc.saldo(r);
        tarjeta.appendChild(h('div', { class: 'item-cabecera' }, [
          h('p', { class: 'item-titulo', text: F.media(dia) }),
          A.insigniaEstado(r.estado)
        ]));
        var pasadia = A.calc.esPasadia(r);
        tarjeta.appendChild(h('dl', { class: 'datos' }, [
          fila('Reserva', r.id),
          fila('Tipo', A.catalogo.TIPOS_RESERVA[r.tipo] || 'Estancia'),
          fila('Cliente', A.calc.nombreCliente(datos, r.clienteId)),
          pasadia ? fila('Día', F.corta(F.deISO(r.entrada))) : fila('Entrada', F.corta(F.deISO(r.entrada)) + ', ' + datos.negocio.horaCambio),
          pasadia ? null : fila('Salida', F.corta(F.deISO(r.salida)) + ', ' + datos.negocio.horaCambio),
          fila('Grupo', A.calc.textoGrupo(r)),
          r.transporte ? fila('Transporte', 'Pedido (vea la reserva)') : null,
          fila('Total', A.calc.sinPrecio(r) ? 'Por acordar' : A.dinero.usd(A.calc.total(r))),
          A.calc.sinPrecio(r) ? null : fila('Falta por cobrar', saldo > 0 ? A.dinero.usd(saldo) : 'Nada, está pagada')
        ]));
        if (r.estado === 'pendiente') {
          var vencida = A.calc.vencida(datos, r);
          tarjeta.appendChild(h('p', { class: 'nota nota-aviso' }, [A.icono('reloj'), h('span', {
            text: (vencida ? 'Venció el ' : 'Vence el ') + F.momento(A.calc.vence(datos, r)) +
              ' (plazo provisional de ' + datos.negocio.horasCaducidadPendiente + ' h).'
          })]));
        }
        tarjeta.appendChild(h('p', { class: 'nota' }, [A.icono('candado'), h('span', {
          text: dia < F.hoy() ? 'Este día ya pasó: no se puede cambiar.'
            : 'Este día tiene una reserva: no se puede desactivar ni elegir. Para liberarlo, cancele antes la reserva en «Reservas».'
        })]));
        tarjeta.appendChild(h('div', { class: 'botones-columna' }, [
          A.enlaceBoton('Ver la reserva', 'ver', A.enlaceReserva(r.id), 'boton-principal boton-grande'),
          A.boton('Cerrar este resumen', 'cerrar', 'boton-secundario', cerrarConsulta)
        ]));
      } else {
        tarjeta.appendChild(h('p', { class: 'item-titulo', text: F.media(dia) }));
        var texto = 'Este día ya pasó. Los días pasados no se pueden cambiar.';
        if (est === 'desactivado') {
          var b = desactivados.get(dia);
          texto += ' Estuvo desactivado por: ' + A.catalogo.MOTIVOS[b.motivo] + (b.nota ? ' — ' + b.nota : '') + '.';
        }
        tarjeta.appendChild(h('p', { class: 'nota' }, [A.icono('candado'), h('span', { text: texto })]));
        tarjeta.appendChild(A.boton('Cerrar', 'cerrar', 'boton-secundario boton-bloque', cerrarConsulta));
      }
      return tarjeta;
    }

    function fila(dt, dd) {
      return h('div', null, [h('dt', { text: dt }), h('dd', { text: dd })]);
    }

    /* ---------- Interacción ---------- */
    function tocar(dia) {
      estado.foco = dia;
      mensaje('');
      if (bloqueado(dia)) {
        // Nunca se elige: se enseña su reserva (o que ya pasó). La selección no cambia.
        estado.consulta = dia;
      } else {
        estado.consulta = null;
        if (estado.desde === null || estado.hasta !== null) {
          estado.desde = dia;
          estado.hasta = null;
        } else if (dia === estado.desde) {
          estado.desde = null;    // tocar otra vez el mismo día lo quita
        } else {
          estado.hasta = dia;
        }
      }
      pintar(true);
      pintarPanel();
    }

    function quitarSeleccion() {
      estado.desde = null;
      estado.hasta = null;
      mensaje('');
      pintar(false);
      pintarPanel();
      enfocarCalendario();
    }

    function cerrarConsulta() {
      estado.consulta = null;
      pintarPanel();
      enfocarCalendario();
    }

    function enfocarCalendario() {
      var activo = el.dias.querySelector('button[tabindex="0"]');
      if (activo) { activo.focus(); }
    }

    /* Aplica en pantalla un cambio que el servidor ya guardó.
       restaurar(): lo deshace en el servidor y aquí; devuelve una promesa (para «Deshacer»).
       mantener: la selección sigue (cambios de habitaciones o pasadía, que se pueden encadenar). */
    function aplicarCambio(restaurar, texto, mantener) {
      recalcular();
      if (!mantener) {
        estado.desde = null;
        estado.hasta = null;
      }
      pintar(!mantener);   // el foco vuelve al día en el calendario
      pintarPanel();
      if (mantener) {
        // El botón pulsado se repintó: el foco pasa al panel para no perderse.
        el.panel.setAttribute('tabindex', '-1');
        el.panel.focus({ preventScroll: true });
      }
      A.aviso(texto, {
        icono: 'check',
        deshacer: function () {
          return restaurar().then(function (ok) {
            recalcular();
            pintar(false);
            pintarPanel();
            return ok;
          });
        }
      });
    }

    /* Manda el cambio y, si el servidor lo guarda, deja los datos como dice alGuardar(). */
    function guardar(metodo, ruta, cuerpo, alGuardar) {
      return A.guardar(metodo, '/api/admin/dias/' + ruta, cuerpo).then(function (ok) {
        if (ok) { alGuardar(); }
        return Boolean(ok);
      });
    }

    /* Vuelve a comprobar justo antes de guardar (por si pasó la medianoche o cambió algo):
       los días tienen que seguir siendo libres (habitaciones, pasadía). */
    function siguenLibres(dias) {
      var diaActual = F.hoy();
      return dias.every(function (d) { return d >= diaActual && estadoDe(d) === 'disponible'; });
    }

    function noSeGuardo(texto) {
      recalcular();
      pintar(false);
      pintarPanel();
      mensaje(texto, true);
    }

    function cambiarHabitaciones(dias, cantidad) {
      if (!siguenLibres(dias)) {
        noSeGuardo('No se guardó: algún día ya no está libre. Revise la selección.');
        return;
      }
      var antes = Object.assign({}, datos.habitaciones);
      var copia = Object.assign({}, datos.habitaciones);
      dias.forEach(function (d) {
        if (cantidad >= datos.negocio.habitacionesTotales) { delete copia[F.aISO(d)]; }
        else { copia[F.aISO(d)] = cantidad; }
      });
      var nuevas = {};
      var viejas = {};
      dias.forEach(function (d) {
        nuevas[F.aISO(d)] = cantidad;
        viejas[F.aISO(d)] = A.calc.habitacionesDia(datos, d);
      });
      guardar('PUT', 'habitaciones', nuevas, function () {
        datos.habitaciones = copia;
        aplicarCambio(function () {
          return guardar('PUT', 'habitaciones', viejas, function () { datos.habitaciones = antes; });
        }, 'Listo: ' + cantidad + (cantidad === 1 ? ' habitación disponible' : ' habitaciones disponibles') +
          ' en ' + textoDias(dias.length) + '.', true);
      });
    }

    function cambiarPasadia(dias, aceptar) {
      if (!siguenLibres(dias)) {
        noSeGuardo('No se guardó: algún día ya no está libre. Revise la selección.');
        return;
      }
      var antes = datos.pasadiaDias.slice();
      var claves = dias.map(F.aISO);
      guardar('PUT', 'pasadia', { dias: claves, acepta: aceptar }, function () {
        datos.pasadiaDias = aceptar
          ? antes.concat(claves.filter(function (c) { return antes.indexOf(c) === -1; }))
          : antes.filter(function (c) { return claves.indexOf(c) === -1; });
        aplicarCambio(function () {
          return guardar('PUT', 'pasadia', { dias: claves, acepta: !aceptar }, function () { datos.pasadiaDias = antes; });
        }, (aceptar ? 'Listo: acepta pasadía en ' : 'Listo: ya no acepta pasadía en ') + textoDias(dias.length) + '.', true);
      });
    }

    /* Texto del diálogo: el resultado exacto, en palabras. */
    function textoResultado(verbo, resultado) {
      var n = resultado.dias.length;
      var parrafos = [(n === 1 ? 'Se ' + verbo + ' 1 día: ' : 'Se ' + verbo + 'n ' + n + ' días: ') +
        F.listaDias(resultado.dias) + '.'];
      return parrafos.concat(frasesOmitidos(resultado.omitidos));
    }

    function mismosDias(a, b) {
      return a.length === b.length && a.every(function (d, i) { return d === b[i]; });
    }

    function desactivar(sel) {
      var resultado = A.calc.diasModificables(rangoDe(sel), 'desactivar');
      if (!resultado.dias.length) {
        // Nada que cambiar: no se abre el diálogo; se explica junto al calendario.
        noSeGuardo('No hay días libres para desactivar en lo que eligió. ' + frasesOmitidos(resultado.omitidos).join(' '));
        return;
      }
      var nombre = 'motivo-' + Date.now();
      var opciones = h('div', { class: 'opciones opciones-lista' });   // texto largo: una por fila
      Object.keys(A.catalogo.MOTIVOS).forEach(function (clave) {
        opciones.appendChild(h('label', { class: 'opcion' }, [
          h('input', { type: 'radio', name: nombre, value: clave }),
          h('span', { text: A.catalogo.MOTIVOS[clave] })
        ]));
      });
      var idNota = nombre + '-nota';
      var nota = h('input', { type: 'text', id: idNota, maxlength: '120', autocomplete: 'off' });
      var contenido = h('div', { class: 'formulario' }, [
        h('fieldset', null, [h('legend', { text: 'Motivo (obligatorio)' }), opciones]),
        h('div', { class: 'campo' }, [
          h('label', { for: idNota }, ['Detalle ', h('span', { class: 'opcional', text: '(obligatorio si elige «Otro motivo»)' })]),
          nota
        ])
      ]);
      function elegido() {
        var marcado = opciones.querySelector('input:checked');
        return marcado ? marcado.value : '';
      }
      var parrafos = textoResultado('desactivará', resultado)
        .concat(['Mientras estén desactivados nadie podrá reservarlos.']);
      A.confirmar({
        titulo: 'Desactivar ' + textoDias(resultado.dias.length),
        texto: parrafos.map(function (t) { return h('p', { text: t }); }),
        aceptar: 'Sí, desactivar ' + textoDias(resultado.dias.length),
        icono: 'cerrado',
        contenido: contenido,
        validar: function () {
          if (!elegido()) { return 'Elija un motivo para poder desactivar los días.'; }
          if (elegido() === 'otro' && !nota.value.trim()) { return 'Escriba el motivo en «Detalle».'; }
          return '';
        }
      }).then(function (ok) {
        if (!ok) { return; }
        recalcular();
        var ahora = A.calc.diasModificables(rangoDe(sel), 'desactivar');
        if (!mismosDias(ahora.dias, resultado.dias)) {
          noSeGuardo('No se guardó: algún día cambió mientras decidía. Revise la selección y vuelva a intentarlo.');
          return;
        }
        var antes = datos.bloqueos.slice();
        var motivo = elegido();
        var nuevos = resultado.dias.map(function (d) {
          return { fecha: F.aISO(d), motivo: motivo, nota: nota.value.trim() };
        });
        guardar('POST', 'desactivar', nuevos, function () {
          datos.bloqueos = datos.bloqueos.concat(nuevos);
          aplicarCambio(function () {
            return guardar('POST', 'activar', resultado.dias.map(F.aISO), function () { datos.bloqueos = antes; });
          }, 'Listo: se desactivaron ' + textoDias(resultado.dias.length) + ' (' + F.listaDias(resultado.dias) + ').');
        });
      });
    }

    function activar(sel) {
      var resultado = A.calc.diasModificables(rangoDe(sel), 'activar');
      if (!resultado.dias.length) {
        noSeGuardo('No hay días desactivados para activar en lo que eligió. ' + frasesOmitidos(resultado.omitidos).join(' '));
        return;
      }
      var parrafos = textoResultado('activará', resultado)
        .concat(['Volverán a estar disponibles para reservar.']);
      A.confirmar({
        titulo: 'Activar ' + textoDias(resultado.dias.length),
        texto: parrafos.map(function (t) { return h('p', { text: t }); }),
        aceptar: 'Sí, activar ' + textoDias(resultado.dias.length),
        icono: 'check'
      }).then(function (ok) {
        if (!ok) { return; }
        recalcular();
        var ahora = A.calc.diasModificables(rangoDe(sel), 'activar');
        if (!mismosDias(ahora.dias, resultado.dias)) {
          noSeGuardo('No se guardó: algún día cambió mientras decidía. Revise la selección y vuelva a intentarlo.');
          return;
        }
        var antes = datos.bloqueos.slice();
        var quitar = new Set(resultado.dias.map(F.aISO));
        guardar('POST', 'activar', Array.from(quitar), function () {
          datos.bloqueos = datos.bloqueos.filter(function (b) { return !quitar.has(b.fecha); });
          aplicarCambio(function () {
            // Vuelven con el motivo y el detalle que tenía cada uno.
            return guardar('POST', 'desactivar', antes.filter(function (b) { return quitar.has(b.fecha); }),
              function () { datos.bloqueos = antes; });
          }, 'Listo: se activaron ' + textoDias(resultado.dias.length) + ' (' + F.listaDias(resultado.dias) + '). Ya se pueden reservar.');
        });
      });
    }

    el.dias.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-dia]');
      if (b) { tocar(Number(b.getAttribute('data-dia'))); }
    });

    el.dias.addEventListener('keydown', function (e) {
      var b = e.target.closest('button[data-dia]');
      if (!b) { return; }
      var actual = Number(b.getAttribute('data-dia'));
      var destino;
      switch (e.key) {
        case 'ArrowLeft': destino = actual - 1; break;
        case 'ArrowRight': destino = actual + 1; break;
        case 'ArrowUp': destino = actual - 7; break;
        case 'ArrowDown': destino = actual + 7; break;
        case 'Home': destino = actual - F.columna(actual); break;
        case 'End': destino = actual + 6 - F.columna(actual); break;
        case 'PageUp': destino = F.mismoDiaEnOtroMes(actual, -1); break;
        case 'PageDown': destino = F.mismoDiaEnOtroMes(actual, 1); break;
        default: return;
      }
      e.preventDefault();
      var p = F.partes(destino);
      estado.mes = { anio: p.anio, mes: p.mes };
      estado.foco = destino;
      pintar(true);
    });

    function cambiarMes(cantidad) {
      estado.mes = F.sumarMeses(estado.mes, cantidad);
      estado.foco = null;
      pintar(false);
    }
    el.anterior.addEventListener('click', function () { cambiarMes(-1); });
    el.siguiente.addEventListener('click', function () { cambiarMes(1); });

    // Si cambian los servicios (p. ej. en otra pestaña), el sol de la pasadía se pone al día.
    A.servicios.alCambiar(function () { pintar(false); pintarPanel(); });

    recalcular();
    pintar(false);
    pintarPanel();
    if (guia) { enfocarCalendario(); }
  });
})();
