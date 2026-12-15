/* Casita de Tercera · Panel · Inicio.
   Arriba del todo, si algún servicio no se ofrece: un aviso con «Volver a ofrecer» (que no
   se olvide). Si un servicio volvió solo porque pasó su fecha, se dice UNA vez.
   Los mensajes nuevos de la web también avisan arriba.
   "Hoy": entradas, salidas, cobros pendientes y reservas por confirmar.
   "Este mes": entró, salió y balance (mismas cuentas que Dinero e Informe). */
(function () {
  'use strict';

  var A = window.Admin;
  var F = A.fecha;
  var D = A.dinero;
  var h = A.h;

  A.iniciar(function (datos) {
    var diaHoy = F.hoy();
    var hoyISO = F.aISO(diaHoy);
    var minutos = F.ahoraMinutos() % 1440;
    var saludo = minutos < 12 * 60 ? 'Buenos días' : (minutos < 19 * 60 ? 'Buenas tardes' : 'Buenas noches');
    document.getElementById('saludo').textContent = saludo + '. Hoy es ' + F.larga(diaHoy) + '.';

    var activas = datos.reservas.filter(function (r) { return r.estado !== 'cancelada'; });
    var llegan = activas.filter(function (r) { return r.entrada === hoyISO; });
    // Una pasadía empieza y termina el mismo día: solo aparece en «Llegan hoy».
    var salen = activas.filter(function (r) { return r.salida === hoyISO && !A.calc.esPasadia(r); });
    // Cobros pendientes: reservas confirmadas con saldo, en curso o que llegan en los próximos 7 días.
    var cobros = activas.filter(function (r) {
      return r.estado === 'confirmada' && A.calc.saldo(r) > 0 && F.deISO(r.entrada) <= diaHoy + 7;
    }).sort(porEntrada);
    // Por confirmar: todas las pendientes, también las que acaban de llegar de la web.
    var porConfirmar = activas.filter(function (r) { return r.estado === 'pendiente'; }).sort(function (a, b) { return A.calc.vence(datos, a) - A.calc.vence(datos, b); });

    function porEntrada(a, b) { return a.entrada < b.entrada ? -1 : (a.entrada > b.entrada ? 1 : 0); }

    /* ---------- Servicios que no se ofrecen ---------- */
    var cajaServicios = document.getElementById('avisos-servicios');
    function mayus(t) { return t.charAt(0).toUpperCase() + t.slice(1); }

    function pintarAvisosServicios() {
      A.vaciar(cajaServicios);
      var estado = A.servicios.leer();
      // Volvió solo porque pasó su fecha «hasta»: se dice una vez y se olvida.
      A.servicios.reactivados().forEach(function (v) {
        var info = A.catalogo.SERVICIOS[v.nombre];
        cajaServicios.appendChild(h('p', { class: 'nota nota-exito' }, [A.icono('check'), h('span', {
          text: mayus(info.articulo) + ' se vuelve a ofrecer desde ' +
            (v.desde >= diaHoy ? 'hoy' : 'el ' + F.diaMes(v.desde)) + '. Los clientes ya pueden pedir' + info.pronombre + '.'
        })]));
      });
      A.servicios.olvidarReactivados();
      A.servicios.apagados().forEach(function (nombre) {
        var s = estado[nombre];
        var info = A.catalogo.SERVICIOS[nombre];
        var sola = info.pronombre === 'la' ? 'sola' : 'solo';
        cajaServicios.appendChild(h('div', { class: 'nota nota-aviso aviso-servicio' }, [
          A.icono('alerta'),
          h('div', null, [
            h('p', { class: 'item-titulo', text: mayus(info.articulo) + ' no se ofrece' +
              (s.desde ? ' desde el ' + F.diaMes(F.deISO(s.desde)) : '') + '. Los clientes no ' + info.pronombre + ' ven.' }),
            h('p', { text: s.hasta ? 'Volverá a ofrecerse ' + sola + ' el ' + F.mediaConAnio(F.deISO(s.hasta) + 1) + '.'
              : 'Seguirá así hasta que usted ' + info.pronombre + ' vuelva a ofrecer.' }),
            A.boton('Volver a ofrecer', 'check', 'boton-secundario', function () { volverAOfrecer(nombre); })
          ])
        ]));
      });
    }

    function volverAOfrecer(nombre) {
      var info = A.catalogo.SERVICIOS[nombre];
      var anterior = A.servicios.leer()[nombre];
      A.servicios.volverAOfrecer(nombre).then(function (ok) {   // al cambiar, el aviso se repinta solo
        if (!ok) { return; }
        document.getElementById('contenido').focus({ preventScroll: true });   // el botón ya no existe
        A.aviso('Listo: ' + info.articulo + ' se vuelve a ofrecer. Los clientes ya pueden pedir' + info.pronombre + '.', {
          deshacer: function () { return A.servicios.poner(nombre, anterior); }
        });
      });
    }

    var sinLeer = datos.mensajes.filter(function (m) { return !m.leido; }).length;
    if (sinLeer) {
      document.getElementById('avisos-mensajes').appendChild(h('div', { class: 'nota nota-aviso aviso-servicio' }, [
        A.icono('mensaje'),
        h('div', null, [
          h('p', { class: 'item-titulo', text: sinLeer === 1 ? 'Tiene 1 mensaje nuevo de la web.' : 'Tiene ' + sinLeer + ' mensajes nuevos de la web.' }),
          A.enlaceBoton('Leer mensajes', 'mensaje', 'mensajes.html', 'boton-secundario')
        ])
      ]));
    }

    pintarAvisosServicios();
    A.servicios.alCambiar(pintarAvisosServicios);

    function cifra(etiqueta, valor, nota, clase) {
      return h('div', { class: 'cifra' + (clase ? ' ' + clase : '') }, [
        h('span', { class: 'cifra-etiqueta', text: etiqueta }),
        h('span', { class: 'cifra-valor', text: valor }),
        nota ? h('span', { class: 'cifra-nota', text: nota }) : null
      ]);
    }

    var sumaCobros = cobros.reduce(function (s, r) { return s + A.calc.saldo(r); }, 0);
    var sumaDepositos = porConfirmar.reduce(function (s, r) { return s + Math.max(0, D.r2(r.deposito - A.calc.pagado(r))); }, 0);
    var cifrasHoy = document.getElementById('hoy-cifras');
    [
      cifra('Llegan hoy', String(llegan.length), llegan.length === 1 ? 'grupo' : 'grupos'),
      cifra('Se van hoy', String(salen.length), salen.length === 1 ? 'grupo' : 'grupos'),
      cifra('Cobros pendientes', D.usd(D.r2(sumaCobros)), cobros.length + (cobros.length === 1 ? ' reserva' : ' reservas')),
      cifra('Por confirmar', String(porConfirmar.length), 'Depósitos por cobrar: ' + D.usd(D.r2(sumaDepositos)))
    ].forEach(function (c) { cifrasHoy.appendChild(c); });

    function tarjetaReserva(r, extra) {
      var saldo = A.calc.textoSaldo(r);
      return h('li', { class: 'item' }, [
        h('div', { class: 'item-cabecera' }, [
          h('span', { class: 'item-titulo', text: A.calc.nombreCliente(datos, r.clienteId) }),
          A.insigniaEstado(r.estado)
        ]),
        h('p', { class: 'item-linea' }, [h('span', { class: 'codigo', text: r.id }), ' ',
          h('span', { class: 'texto-suave', text: A.calc.textoGrupo(r) + ' · ' +
            (A.calc.esPasadia(r) ? F.corta(F.deISO(r.entrada))
              : F.corta(F.deISO(r.entrada)) + ' – ' + F.corta(F.deISO(r.salida))) })]),
        extra ? h('p', { class: 'item-linea', text: extra }) : null,
        h('p', { class: 'item-linea ' + saldo.clase, text: saldo.texto }),
        h('div', { class: 'item-acciones' }, A.enlaceBoton('Ver la reserva', 'ver', A.enlaceReserva(r.id)))
      ]);
    }

    function bloque(titulo, lista, vacioTexto, extra) {
      var cont = h('div', { class: 'subseccion' }, [h('h3', { text: titulo })]);
      if (!lista.length) {
        cont.appendChild(h('p', { class: 'texto-suave', text: vacioTexto }));
        return cont;
      }
      var ul = h('ul', { class: 'lista-items' });
      lista.forEach(function (r) { ul.appendChild(tarjetaReserva(r, extra ? extra(r) : '')); });
      cont.appendChild(ul);
      return cont;
    }

    var listas = document.getElementById('hoy-listas');
    listas.appendChild(bloque('Llegan hoy (entrada a las ' + datos.negocio.horaCambio + ')', llegan,
      'Hoy no llega nadie.'));
    listas.appendChild(bloque('Se van hoy (salida a las ' + datos.negocio.horaCambio + ')', salen,
      'Hoy no se va nadie.'));
    listas.appendChild(bloque('Cobros pendientes', cobros,
      'No hay nada pendiente de cobrar en los próximos 7 días.', function (r) {
        var d = F.deISO(r.entrada);
        return d < diaHoy ? 'Alojados desde el ' + F.corta(d) + '.' : (d === diaHoy ? 'Llegan hoy.' : 'Llegan el ' + F.corta(d) + '.');
      }));
    listas.appendChild(bloque('Reservas por confirmar', porConfirmar,
      'No hay reservas pendientes.', function (r) {
        var vence = A.calc.vence(datos, r);
        var falta = D.r2(r.deposito - A.calc.pagado(r));
        return (A.calc.sinPrecio(r) ? '' : (falta > 0 ? 'Depósito: ' + D.usd(falta) + '. ' : 'Depósito pagado: ya puede confirmarla. ')) + (A.calc.vencida(datos, r) ? 'El plazo venció el ' : 'Plazo hasta el ') +
          F.momento(vence) + ' (provisional).';
      }));

    if (!datos.reservas.length) {
      listas.appendChild(h('div', { class: 'seccion' }, A.vacio('reservas', 'Todavía no hay reservas.',
        'Cuando alguien reserve por la web, por teléfono o por WhatsApp, aparecerá aquí. Para anotar una, pulse «Nueva reserva».')));
    }

    /* Este mes (del 1 a hoy): mismas funciones que Dinero e Informe. */
    var pHoy = F.partes(diaHoy);
    var mes = { anio: pHoy.anio, mes: pHoy.mes };
    var p = A.calc.periodoMes(mes);
    var t = A.calc.totales(A.calc.enPeriodo(A.calc.movimientos(datos), p.desde, diaHoy));
    document.getElementById('mes-titulo').textContent = F.nombreMes(mes);
    document.getElementById('mes-ayuda').textContent = 'Del 1 al ' + pHoy.dia + ' de ' + F.MESES[pHoy.mes] + ', en dólares (USD).';
    var cifrasMes = document.getElementById('mes-cifras');
    [
      cifra('Entró', D.usd(t.ingresos), 'Alquiler, extras y propinas'),
      cifra('Salió', D.usd(t.salidas), 'Gastos y pérdidas'),
      cifra('Balance', (t.neto < 0 ? '− ' : '') + D.usd(Math.abs(t.neto)), t.neto >= 0 ? 'Ganancia' : 'Pérdida',
        'cifra-ancha ' + (t.neto >= 0 ? 'positivo' : 'negativo'))
    ].forEach(function (c) { cifrasMes.appendChild(c); });
  });
})();
