/* Casita de Tercera · DISPONIBILIDAD Y SERVICIOS DE EJEMPLO (maqueta compartida).
   La leen la web pública (reserva.html) y el panel (admin/*.html, antes de datos-ejemplo.js).
   Es el ÚNICO sitio donde se escriben las fechas de las reservas actuales y próximas,
   los días cerrados, las habitaciones disponibles por día, los días con pasadía y los
   precios. El panel le añade los datos privados (cliente, pagos, notas) en datos-ejemplo.js.

   SIN DATOS PERSONALES: solo fechas, habitaciones, estados y precios.

   Cuando exista el backend, este archivo se sustituye por:
     GET /api/servicios                       → config
     GET /api/disponibilidad?desde=&hasta=    → agenda (sin cliente), cerrados, habitaciones, pasadiaDias
   y el panel escribirá con:
     PUT /api/servicios · PUT /api/disponibilidad/habitaciones · PUT /api/disponibilidad/pasadia · PUT /api/bloqueos

   Formatos:
   - Fechas 'AAAA-MM-DD' en hora de La Habana, calculadas respecto a HOY para que la
     maqueta parezca viva cualquier día. Nunca se usa toISOString (pasa a UTC).
   - Una estancia ocupa desde el día de entrada hasta el día anterior a la salida
     (bloques de 24 h, de 10:00 a 10:00). Una pasadía ocupa un solo día (salida = día siguiente).
   - Precios en USD. null = [PENDIENTE]: el dueño todavía no lo ha fijado; la web nunca
     inventa un precio y muestra «a confirmar» o «consulte por WhatsApp».
   - Transporte: el precio es por trayecto (solo ida o solo vuelta); ida y vuelta = 2 trayectos.
   - Si la pasadía y el transporte se ofrecen o no NO está aquí: lo decide el dueño en
     «Servicios y precios» y se guarda en 'casita.servicios.v1' (ver servicios.js).

   Nada se guarda: lo que el dueño cambie en el panel vive en memoria y todavía no llega
   a la web pública (hace falta el servidor). */
(function () {
  'use strict';

  var MS = 86400000;

  function hoyHabana() {
    var ahora = new Date();
    try {
      var p = {};
      new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Havana', year: 'numeric', month: 'numeric', day: 'numeric'
      }).formatToParts(ahora).forEach(function (x) { p[x.type] = x.value; });
      return Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day)) / MS;
    } catch (e) {
      return Date.UTC(ahora.getFullYear(), ahora.getMonth(), ahora.getDate()) / MS;
    }
  }

  var HOY = hoyHabana();

  function dos(n) { return (n < 10 ? '0' : '') + n; }
  function iso(n) {
    var d = new Date(n * MS);
    return d.getUTCFullYear() + '-' + dos(d.getUTCMonth() + 1) + '-' + dos(d.getUTCDate());
  }
  function f(desplazamiento) { return iso(HOY + desplazamiento); }

  // Las 15 provincias de Cuba y el municipio especial Isla de la Juventud.
  var PROVINCIAS = ['Pinar del Río', 'Artemisa', 'La Habana', 'Mayabeque', 'Matanzas', 'Cienfuegos',
    'Villa Clara', 'Sancti Spíritus', 'Ciego de Ávila', 'Camagüey', 'Las Tunas', 'Holguín', 'Granma',
    'Santiago de Cuba', 'Guantánamo', 'Isla de la Juventud'];

  var preciosPorProvincia = {};
  PROVINCIAS.forEach(function (p) { preciosPorProvincia[p] = null; }); // [PENDIENTE] todos

  // Días en que el dueño limitó las habitaciones (por ejemplo, una en reparación).
  // Los días que no aparecen tienen todas (habitacionesTotales). 0 = cerrado.
  var habitaciones = {};
  habitaciones[f(8)] = 2;
  habitaciones[f(9)] = 2;
  habitaciones[f(36)] = 1;
  habitaciones[f(37)] = 1;
  habitaciones[f(52)] = 2;
  habitaciones[f(53)] = 2;

  window.DISPONIBILIDAD_EJEMPLO = {
    config: {
      horaCambio: '10:00',
      habitacionesTotales: 3,
      maxHuespedes: 6,
      precioPorBloque: { 1: null, 2: 100, 3: 150 },   // USD por cada 24 h; 1 habitación: [PENDIENTE]
      porcentajeDeposito: 50,                          // negociable en cada reserva
      pasadia: {             // los días en que se acepta se eligen en el calendario (pasadiaDias)
        precio: null,        // [PENDIENTE] USD por la pasadía
        horario: null,       // [PENDIENTE] texto, p. ej. el que fije el dueño
        maxPersonas: null    // [PENDIENTE]
      },
      transporte: {
        vehiculo: 'auto de 7 plazas con chofer',
        plazas: 7,
        precioAeropuerto: null,                 // [PENDIENTE] USD por trayecto
        preciosPorProvincia: preciosPorProvincia, // [PENDIENTE] USD por trayecto
        provincias: PROVINCIAS
      }
    },

    // Reservas actuales y próximas: solo fechas. "ref" une cada una con su ficha privada del panel.
    agenda: [
      { ref: 'a01', tipo: 'estancia', entrada: f(-2), salida: f(0), habitaciones: 3, estado: 'confirmada' },
      { ref: 'a02', tipo: 'estancia', entrada: f(0), salida: f(3), habitaciones: 2, estado: 'confirmada' },
      { ref: 'a03', tipo: 'estancia', entrada: f(5), salida: f(7), habitaciones: 3, estado: 'pendiente' },
      { ref: 'a04', tipo: 'estancia', entrada: f(10), salida: f(14), habitaciones: 2, estado: 'confirmada' },
      { ref: 'a05', tipo: 'estancia', entrada: f(19), salida: f(21), habitaciones: 2, estado: 'pendiente' },
      { ref: 'a06', tipo: 'estancia', entrada: f(24), salida: f(26), habitaciones: 3, estado: 'cancelada' },
      { ref: 'a07', tipo: 'pasadia', entrada: f(27), salida: f(28), habitaciones: null, estado: 'confirmada' },
      { ref: 'a08', tipo: 'estancia', entrada: f(30), salida: f(33), habitaciones: 3, estado: 'confirmada' },
      { ref: 'a09', tipo: 'estancia', entrada: f(45), salida: f(47), habitaciones: 2, estado: 'pendiente' },
      { ref: 'a10', tipo: 'estancia', entrada: f(60), salida: f(64), habitaciones: 3, estado: 'confirmada' }
    ],

    // Días cerrados por el dueño (desde hoy). El detalle privado está en el panel.
    cerrados: [
      { fecha: f(16), motivo: 'mantenimiento' },
      { fecha: f(17), motivo: 'mantenimiento' },
      { fecha: f(40), motivo: 'uso-propio' }
    ],

    habitaciones: habitaciones,

    // Días libres en que el dueño acepta pasadía (solo cuentan si la pasadía se ofrece).
    pasadiaDias: [f(4), f(8), f(15), f(18), f(22), f(23), f(27), f(29), f(35)]
  };
})();
