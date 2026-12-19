/* Casita de Tercera: código común a todas las páginas.
   - Botón de modo claro/oscuro (el tema inicial lo aplica el <head>, sin destello).
   - Esqueletos de carga de las fotos.
   - Barra fija «Reservar» del móvil (portada y «Sobre nosotros»).
   - Barra que sugiere el idioma del navegador (inglés o francés) si la página está en otro.
   JavaScript nativo, sin dependencias. */
(function () {
  'use strict';

  /* Textos en cada idioma. Mismas claves en los tres. Los de la barra van en el idioma que sugiere. */
  const TEXTOS = {
    es: {
      fotoNoDisponible: 'Fotografía no disponible',
      barraTexto: 'Esta página también está en español',
      barraVer: 'Ver en español',
      barraCerrar: 'Cerrar'
    },
    en: {
      fotoNoDisponible: 'Photo not available',
      barraTexto: 'This page is also in English',
      barraVer: 'View in English',
      barraCerrar: 'Close'
    },
    fr: {
      fotoNoDisponible: 'Photo non disponible',
      barraTexto: 'Cette page existe aussi en français',
      barraVer: 'Voir en français',
      barraCerrar: 'Fermer'
    }
  };
  const T = TEXTOS[document.documentElement.lang] || TEXTOS.es;

  /* ---------- Tema ---------- */
  const raiz = document.documentElement;

  function temaActual() {
    const elegido = raiz.getAttribute('data-tema');
    if (elegido === 'claro' || elegido === 'oscuro') {
      return elegido;
    }
    const oscuroSistema = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    return oscuroSistema ? 'oscuro' : 'claro';
  }

  document.querySelectorAll('[data-boton-tema]').forEach(function (boton) {
    boton.addEventListener('click', function () {
      // El texto visible del botón ("Modo oscuro" / "Modo claro") lo cambia la hoja de estilos.
      const nuevo = temaActual() === 'oscuro' ? 'claro' : 'oscuro';
      raiz.setAttribute('data-tema', nuevo);
      try {
        window.localStorage.setItem('tema', nuevo);
      } catch (e) {
        // Sin almacenamiento (modo privado, cuota llena…): el cambio vale solo para esta visita.
      }
    });
  });

  /* ---------- Fotos: esqueleto mientras cargan ----------
     El marco ya tiene la proporción final. Mientras la foto carga se muestra el brillo
     (.cargando + aria-busy); al cargar se retira; si falla, se sustituye por un
     marcador estático con el mismo texto alternativo, sin icono roto. */
  function marcarCargada(marco) {
    marco.classList.remove('cargando');
    marco.removeAttribute('aria-busy');
  }

  function marcarFallida(marco, img) {
    const marcador = document.createElement('div');
    marcador.className = 'foto-marcador';
    marcador.setAttribute('role', 'img');
    marcador.setAttribute('aria-label', img.alt || T.fotoNoDisponible);
    const texto = document.createElement('span');
    texto.setAttribute('aria-hidden', 'true');
    texto.textContent = T.fotoNoDisponible;
    marcador.appendChild(texto);
    img.remove();
    marco.appendChild(marcador);
    marcarCargada(marco);
  }

  /* ---------- Barra fija «Reservar» (móvil) ----------
     Se oculta mientras el pie o una llamada a la acción equivalente ([data-ocultar-barra])
     están en la mitad BAJA de la pantalla, al alcance del pulgar, y mientras hay un campo
     enfocado (teclado abierto). Una llamada arriba, bajo la navegación, no cuenta: con ella
     la barra se escondía y no quedaba ningún botón «Reservar» a mano. */
  const barra = document.querySelector('[data-barra-reservar]');
  if (barra) {
    const visibles = new Set();
    const actualizarBarra = function () {
      const activo = document.activeElement;
      const escribiendo = Boolean(activo && activo.matches && activo.matches('input, textarea, select'));
      barra.classList.toggle('oculta', visibles.size > 0 || escribiendo);
    };
    if ('IntersectionObserver' in window) {
      const observador = new IntersectionObserver(function (entradas) {
        entradas.forEach(function (entrada) {
          if (entrada.isIntersecting) {
            visibles.add(entrada.target);
          } else {
            visibles.delete(entrada.target);
          }
        });
        actualizarBarra();
      }, { rootMargin: '-50% 0px 0px 0px' });
      document.querySelectorAll('.pie, [data-ocultar-barra]').forEach(function (nodo) {
        observador.observe(nodo);
      });
    }
    document.addEventListener('focusin', actualizarBarra);
    document.addEventListener('focusout', function () { window.setTimeout(actualizarBarra, 0); });
  }

  /* ---------- Idioma del navegador ----------
     Si el primer idioma del navegador que tiene la web es inglés o francés y la página está en
     otro, se sugiere con una barra arriba (nunca se cambia solo: Google visita en inglés).
     Usarla, cerrarla o usar el selector se recuerda y ya no vuelve a salir. */
  function idiomaElegido() {
    try { return window.localStorage.getItem('idioma'); } catch (e) { return null; }
  }
  function recordarIdioma(idioma) {
    try { window.localStorage.setItem('idioma', idioma); } catch (e) { /* sin almacenamiento: solo esta visita */ }
  }
  document.querySelectorAll('.idiomas a[hreflang]').forEach(function (enlace) {
    enlace.addEventListener('click', function () { recordarIdioma(enlace.hreflang); });
  });
  (function sugerirIdioma() {
    const pagina = raiz.lang;
    const navegador = (navigator.languages || [navigator.language || ''])
      .map(function (l) { return String(l).slice(0, 2).toLowerCase(); })
      .filter(function (l) { return TEXTOS[l]; })[0];
    const otra = navegador && document.querySelector('link[rel="alternate"][hreflang="' + navegador + '"]');
    if (!otra || navegador === 'es' || navegador === pagina || idiomaElegido()) { return; }
    const t = TEXTOS[navegador];
    const sugerencia = document.createElement('div');
    sugerencia.className = 'barra-idioma';
    sugerencia.lang = navegador;
    sugerencia.setAttribute('role', 'region');
    sugerencia.setAttribute('aria-label', t.barraTexto);
    const texto = document.createElement('p');
    texto.textContent = t.barraTexto;
    const ver = document.createElement('a');
    ver.href = new URL(otra.href).pathname;   // relativo: mismo origen, se conserva el borrador de la reserva
    ver.hreflang = navegador;
    ver.textContent = t.barraVer;
    ver.addEventListener('click', function () { recordarIdioma(navegador); });
    const cerrar = document.createElement('button');
    cerrar.type = 'button';
    cerrar.setAttribute('aria-label', t.barraCerrar);
    cerrar.textContent = '✕';
    cerrar.addEventListener('click', function () {
      recordarIdioma(pagina);
      sugerencia.remove();
    });
    sugerencia.append(texto, ver, cerrar);
    // Tras «Saltar al contenido»: sigue siendo lo primero al tabular.
    const saltar = document.querySelector('.saltar');
    if (saltar) { saltar.after(sugerencia); } else { document.body.prepend(sugerencia); }
  })();

  document.querySelectorAll('.foto-marco img').forEach(function (img) {
    const marco = img.closest('.foto-marco');
    if (img.complete) {
      // Ya terminó antes de que corriera este script (o falló).
      if (img.naturalWidth === 0) {
        marcarFallida(marco, img);
      }
      return;
    }
    marco.classList.add('cargando');
    marco.setAttribute('aria-busy', 'true');
    img.addEventListener('load', function () { marcarCargada(marco); }, { once: true });
    img.addEventListener('error', function () { marcarFallida(marco, img); }, { once: true });
  });
})();
