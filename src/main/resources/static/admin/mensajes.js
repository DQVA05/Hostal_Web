/* Casita de Tercera · Panel · Mensajes.
   Lo que escriben los visitantes en «¿Tiene una idea o sugerencia?», los nuevos primero.
   Se responde por correo; marcarlo como leído quita el aviso de Inicio. */
(function () {
  'use strict';

  var A = window.Admin;
  var F = A.fecha;
  var h = A.h;

  A.iniciar(function (datos) {
    var resumen = document.getElementById('resumen');
    var lista = document.getElementById('lista');

    function tarjeta(m) {
      var titulo = h('h2', { class: 'item-titulo', tabindex: '-1', text: m.nombre || 'Sin nombre' });
      var acciones = h('div', { class: 'item-acciones' },
        A.enlaceBoton('Responder por correo', 'correo', 'mailto:' + encodeURIComponent(m.correo) +
          '?subject=' + encodeURIComponent('Su mensaje a la Casita de Tercera'), m.leido ? 'boton-secundario' : 'boton-principal'));
      if (!m.leido) {
        acciones.appendChild(A.boton('Marcar como leído', 'check', 'boton-secundario', function () {
          A.guardar('PUT', '/api/admin/mensajes/' + m.id + '/leido').then(function (ok) {
            if (!ok) { return; }
            m.leido = true;
            pintar(m.id);
          });
        }));
      }
      return h('li', { class: 'item', id: 'mensaje-' + m.id }, [
        h('div', { class: 'item-cabecera' }, [titulo,
          m.leido ? A.insignia('completada', 'check', 'Leído') : A.insignia('pendiente', 'mensaje', 'Nuevo')]),
        h('p', { class: 'item-linea texto-suave', text: m.correo + ' · ' + F.momento(F.deMomento(m.creado)) }),
        h('p', { class: 'mensaje-texto', text: m.texto }),
        m.ofertas ? h('p', { class: 'item-linea texto-suave', text: 'Quiere recibir ofertas en su correo.' }) : null,
        acciones
      ]);
    }

    function pintar(enfocar) {
      A.vaciar(lista);
      if (!datos.mensajes.length) {
        resumen.textContent = '';
        lista.appendChild(A.vacio('mensaje', 'Todavía no hay mensajes.', 'Cuando alguien le escriba desde la web, aparecerá aquí.'));
        return;
      }
      var nuevos = datos.mensajes.filter(function (m) { return !m.leido; }).length;
      resumen.textContent = nuevos ? (nuevos === 1 ? 'Tiene 1 mensaje nuevo.' : 'Tiene ' + nuevos + ' mensajes nuevos.')
        : 'No tiene mensajes nuevos.';
      var ul = h('ul', { class: 'lista-items' });
      datos.mensajes.slice().sort(function (a, b) { return Number(a.leido) - Number(b.leido); })
        .forEach(function (m) { ul.appendChild(tarjeta(m)); });
      lista.appendChild(ul);
      if (enfocar) { document.querySelector('#mensaje-' + enfocar + ' .item-titulo').focus(); }
    }

    pintar();
  });
})();
