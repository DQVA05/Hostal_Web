/* Casita de Tercera · Panel · Acceso.
   Envía el usuario y la contraseña a POST /admin/entrar (Spring Security) y vuelve a la página
   que se quería ver (?volver=reservas.html?…) o a Inicio. */
(function () {
  'use strict';

  var A = window.Admin;
  A.iniciar(null); // tema y avisos; esta página no carga datos

  var form = document.getElementById('form-acceso');
  var usuario = document.getElementById('usuario');
  var clave = document.getElementById('clave');
  var usuarioError = document.getElementById('usuario-error');
  var claveError = document.getElementById('clave-error');
  var ver = document.getElementById('ver-clave');
  var error = document.getElementById('acceso-error');
  var entrar = form.querySelector('button[type="submit"]');

  /* Solo páginas del panel: nunca se sale a otra dirección. */
  function destino() {
    var volver = A.parametro('volver') || '';
    return /^[a-z]+\.html(\?[^#]*)?$/.test(volver) && volver.indexOf('acceso') !== 0 ? volver : 'inicio.html';
  }

  ver.addEventListener('click', function () {
    var mostrar = clave.type === 'password';
    clave.type = mostrar ? 'text' : 'password';
    ver.setAttribute('aria-pressed', mostrar ? 'true' : 'false');
    ver.querySelector('.icono').className = 'icono ' + (mostrar ? 'i-ojo-no' : 'i-ojo');
    ver.querySelector('span:last-child').textContent = mostrar ? 'Ocultar' : 'Mostrar';
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    A.errorCampo(usuario, usuarioError, usuario.value.trim() ? '' : 'Escriba su usuario.');
    A.errorCampo(clave, claveError, clave.value ? '' : 'Escriba su contraseña.');
    var primero = !usuario.value.trim() ? usuario : (!clave.value ? clave : null);
    if (primero) {
      primero.focus();
      return;
    }
    entrar.disabled = true;
    error.textContent = '';
    window.CasitaApi.pedir('POST', '/admin/entrar', new URLSearchParams({ usuario: usuario.value.trim(), clave: clave.value }))
      .then(function () {
        window.location.href = destino();
      }, function (fallo) {
        entrar.disabled = false;
        error.textContent = fallo.estado === 401 ? 'El usuario o la contraseña no son correctos. Revíselos: las mayúsculas cuentan.'
          : (fallo.estado === 429 ? 'Demasiados intentos. Espere 15 minutos y vuelva a probar.'
            : (fallo.tipo === 'http' ? 'El servidor tuvo un problema. Inténtelo de nuevo en un momento.'
              : 'No hay conexión con el servidor. Compruebe internet e inténtelo de nuevo.'));
        clave.select();
        clave.focus();
      });
  });

  [usuario, clave].forEach(function (campo) {
    campo.addEventListener('input', function () {
      A.errorCampo(campo, campo === usuario ? usuarioError : claveError, '');
    });
  });
})();
