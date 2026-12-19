/* Casita de Tercera · Panel · código común a todas las páginas.
   - Fechas en hora de La Habana (copiado y ampliado de la web pública, reserva.js).
   - Dinero: formatos, monedas y tasas de cambio.
   - Cálculos de negocio: los MISMOS en todas las páginas para que las cifras coincidan.
   - Interfaz: tema claro/oscuro, menú "Más", diálogos de confirmación, avisos con
     "Deshacer" y estados de carga, vacío y error.
   - Servicios que ofrece (pasadía y transporte): aviso en «Más».
   Los datos vienen de GET /api/admin/datos al abrir la página. Cada cambio se manda con
   Admin.guardar() y solo se enseña cuando el servidor confirma que lo guardó. */
(function () {
  'use strict';

  /* ================= Fechas =================
     Cada día es un número entero (días desde el 1-1-1970), calculado con Date.UTC
     a partir de la fecha DE LA HABANA. Nunca se usa toISOString (pasa a UTC). */
  var MS = 86400000;
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto',
    'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  var DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  var DIAS_CORTOS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

  var formatoHabana = (function () {
    try {
      return new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Havana', year: 'numeric', month: 'numeric', day: 'numeric',
        hour: 'numeric', minute: 'numeric', hourCycle: 'h23'
      });
    } catch (e) {
      return null;
    }
  })();

  function numeroDeDia(anio, mes, dia) {
    return Date.UTC(anio, mes, dia) / MS;
  }

  /* Ahora en La Habana, en minutos (día × 1440 + hora × 60 + minuto). */
  function ahoraMinutos() {
    var ahora = new Date();
    if (formatoHabana && formatoHabana.formatToParts) {
      var p = {};
      formatoHabana.formatToParts(ahora).forEach(function (x) { p[x.type] = x.value; });
      return numeroDeDia(Number(p.year), Number(p.month) - 1, Number(p.day)) * 1440 +
        (Number(p.hour) % 24) * 60 + Number(p.minute);
    }
    return numeroDeDia(ahora.getFullYear(), ahora.getMonth(), ahora.getDate()) * 1440 +
      ahora.getHours() * 60 + ahora.getMinutes();
  }

  function hoy() {
    return Math.floor(ahoraMinutos() / 1440);
  }

  function partes(n) {
    var f = new Date(n * MS);
    return { anio: f.getUTCFullYear(), mes: f.getUTCMonth(), dia: f.getUTCDate(), semana: f.getUTCDay() };
  }

  function diasDelMes(anio, mes) {
    return new Date(Date.UTC(anio, mes + 1, 0)).getUTCDate();
  }

  function sumarMeses(mes, cantidad) {
    var total = mes.anio * 12 + mes.mes + cantidad;
    return { anio: Math.floor(total / 12), mes: ((total % 12) + 12) % 12 };
  }

  function mismoDiaEnOtroMes(n, cantidad) {
    var p = partes(n);
    var destino = sumarMeses({ anio: p.anio, mes: p.mes }, cantidad);
    return numeroDeDia(destino.anio, destino.mes, Math.min(p.dia, diasDelMes(destino.anio, destino.mes)));
  }

  /* Lunes = 0 … domingo = 6. */
  function columna(n) {
    return (partes(n).semana + 6) % 7;
  }

  function dos(n) {
    return (n < 10 ? '0' : '') + n;
  }

  function aISO(n) {
    var p = partes(n);
    return p.anio + '-' + dos(p.mes + 1) + '-' + dos(p.dia);
  }

  function deISO(texto) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(texto || '');
    return m ? numeroDeDia(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : NaN;
  }

  /* 'AAAA-MM-DDTHH:MM' (hora de La Habana) → minutos. */
  function deMomento(texto) {
    var m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(texto || '');
    if (!m) { return NaN; }
    return numeroDeDia(Number(m[1]), Number(m[2]) - 1, Number(m[3])) * 1440 + Number(m[4]) * 60 + Number(m[5]);
  }

  function mayuscula(t) {
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  /* Varios días en palabras, agrupando los seguidos:
     "del 3 al 7 de diciembre" · "el 8 y el 9 de diciembre" ·
     "el 30 de noviembre y del 1 al 3 de diciembre". */
  function listaDias(lista) {
    var dias = lista.slice().sort(function (a, b) { return a - b; })
      .filter(function (d, i, todos) { return i === 0 || d !== todos[i - 1]; });
    if (!dias.length) { return ''; }
    var p0 = partes(dias[0]);
    var pN = partes(dias[dias.length - 1]);
    var unMes = p0.anio === pN.anio && p0.mes === pN.mes;
    function n(d) {
      var p = partes(d);
      return unMes ? String(p.dia) : p.dia + ' de ' + MESES[p.mes];
    }
    var items = [];
    for (var i = 0; i < dias.length;) {
      var j = i;
      while (j + 1 < dias.length && dias[j + 1] === dias[j] + 1) { j += 1; }
      if (j - i >= 2) {
        items.push('del ' + n(dias[i]) + ' al ' + n(dias[j]));
      } else {
        for (var k = i; k <= j; k++) { items.push('el ' + n(dias[k])); }
      }
      i = j + 1;
    }
    var texto = items.length === 1 ? items[0]
      : items.slice(0, -1).join(', ') + ' y ' + items[items.length - 1];
    if (unMes) { texto += ' de ' + MESES[p0.mes]; }
    if (pN.anio !== partes(hoy()).anio) { texto += ' de ' + pN.anio; }
    return texto;
  }

  var fecha = {
    MESES: MESES,
    hoy: hoy,
    ahoraMinutos: ahoraMinutos,
    numeroDeDia: numeroDeDia,
    partes: partes,
    diasDelMes: diasDelMes,
    sumarMeses: sumarMeses,
    mismoDiaEnOtroMes: mismoDiaEnOtroMes,
    columna: columna,
    aISO: aISO,
    deISO: deISO,
    deMomento: deMomento,
    /* "lunes, 1 de diciembre de 2026" */
    larga: function (n) {
      var p = partes(n);
      return DIAS[p.semana] + ', ' + p.dia + ' de ' + MESES[p.mes] + ' de ' + p.anio;
    },
    /* "lunes 1 de diciembre" */
    media: function (n) {
      var p = partes(n);
      return DIAS[p.semana] + ' ' + p.dia + ' de ' + MESES[p.mes];
    },
    /* "lunes 1 de diciembre" (+ "de 2027" si no es el año actual) */
    mediaConAnio: function (n) {
      var p = partes(n);
      var texto = DIAS[p.semana] + ' ' + p.dia + ' de ' + MESES[p.mes];
      return p.anio === partes(hoy()).anio ? texto : texto + ' de ' + p.anio;
    },
    /* "lun 1 dic" (+ año si no es el actual) */
    corta: function (n) {
      var p = partes(n);
      var texto = DIAS_CORTOS[p.semana] + ' ' + p.dia + ' ' + MESES_CORTOS[p.mes];
      return p.anio === partes(hoy()).anio ? texto : texto + ' ' + p.anio;
    },
    /* "1 dic 2026" */
    numerica: function (n) {
      var p = partes(n);
      return p.dia + ' ' + MESES_CORTOS[p.mes] + ' ' + p.anio;
    },
    /* "28 de noviembre" (+ "de 2027" si no es el año actual) */
    diaMes: function (n) {
      var p = partes(n);
      var texto = p.dia + ' de ' + MESES[p.mes];
      return p.anio === partes(hoy()).anio ? texto : texto + ' de ' + p.anio;
    },
    listaDias: listaDias,
    /* "Noviembre de 2026" */
    nombreMes: function (mes) {
      return mayuscula(MESES[mes.mes]) + ' de ' + mes.anio;
    },
    mesCorto: function (mes) {
      return mayuscula(MESES_CORTOS[mes.mes]);
    },
    /* "sábado 28 de noviembre, 16:30" */
    momento: function (minutos) {
      var dia = Math.floor(minutos / 1440);
      var resto = minutos - dia * 1440;
      return fecha.media(dia) + ', ' + dos(Math.floor(resto / 60)) + ':' + dos(resto % 60);
    },
    /* Ahora en La Habana como 'AAAA-MM-DDTHH:MM'. */
    ahoraISO: function () {
      var m = ahoraMinutos();
      var dia = Math.floor(m / 1440);
      var resto = m - dia * 1440;
      return aISO(dia) + 'T' + dos(Math.floor(resto / 60)) + ':' + dos(resto % 60);
    },
    claveMes: function (n) {
      return aISO(n).slice(0, 7);
    },
    mesDeClave: function (clave) {
      return { anio: Number(clave.slice(0, 4)), mes: Number(clave.slice(5, 7)) - 1 };
    },
    claveDeMes: function (mes) {
      return mes.anio + '-' + dos(mes.mes + 1);
    }
  };

  /* ================= Dinero ================= */
  var formatoEntero = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 });
  var formatoDecimal = new Intl.NumberFormat('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  function r2(x) {
    return Math.round((x + Number.EPSILON) * 100) / 100;
  }

  function numero(x) {
    var v = r2(x);
    return Number.isInteger(v) ? formatoEntero.format(v) : formatoDecimal.format(v);
  }

  var dinero = {
    MONEDAS: ['USD', 'EUR', 'CUP'],
    r2: r2,
    numero: numero,
    /* "1250 USD" · "-35,50 USD" */
    usd: function (x) {
      return numero(x) + ' USD';
    },
    monto: function (cantidad, moneda) {
      return numero(cantidad) + ' ' + moneda;
    },
    /* USD → 1; EUR → tasa = USD por 1 EUR; CUP → tasa = CUP por 1 USD. */
    aUSD: function (cantidad, moneda, tasa) {
      if (moneda === 'USD') { return r2(cantidad); }
      if (!tasa) { return 0; }
      return moneda === 'EUR' ? r2(cantidad * tasa) : r2(cantidad / tasa);
    },
    deUSD: function (usd, moneda, tasa) {
      if (moneda === 'USD') { return r2(usd); }
      if (!tasa) { return 0; }
      return moneda === 'EUR' ? r2(usd / tasa) : Math.round(usd * tasa);
    },
    /* "1 EUR = 1,08 USD" · "1 USD = 420 CUP" */
    textoTasa: function (moneda, tasa) {
      if (moneda === 'EUR') { return '1 EUR = ' + numero(tasa) + ' USD'; }
      if (moneda === 'CUP') { return '1 USD = ' + numero(tasa) + ' CUP'; }
      return '';
    },
    preguntaTasa: function (moneda) {
      return moneda === 'EUR' ? '¿Cuántos dólares (USD) vale 1 euro?' : '¿Cuántos pesos (CUP) vale 1 dólar?';
    },
    /* Comprobaciones de sentido común para cazar un cero de más o una tasa mal escrita.
       No son reglas del negocio: solo límites muy anchos. El servidor las repite (Moneda.java). */
    MAXIMO_USD: 100000,
    demasiado: function (cantidad, moneda, tasa) {
      var usd = dinero.aUSD(cantidad, moneda, tasa);
      return !(usd <= dinero.MAXIMO_USD) || (moneda === 'CUP' && cantidad > 50000000);
    },
    textoDemasiado: 'Esa cantidad parece demasiado alta. Revísela: ¿tiene un cero de más?',
    /* EUR: cuántos USD vale 1 EUR (entre 0,5 y 2). CUP: cuántos CUP vale 1 USD (entre 1 y 5000). */
    tasaRara: function (moneda, tasa) {
      if (moneda === 'EUR') { return !(tasa >= 0.5 && tasa <= 2); }
      if (moneda === 'CUP') { return !(tasa >= 1 && tasa <= 5000); }
      return false;
    },
    textoTasaRara: function (moneda) {
      return moneda === 'EUR' ? 'Esa tasa no parece correcta: 1 euro suele valer entre 0,5 y 2 dólares. Revísela.'
        : 'Esa tasa no parece correcta: escriba cuántos pesos (CUP) vale 1 dólar, por ejemplo 420.';
    },
    /* Última tasa que usó el dueño para esa moneda, lista para el campo; '' si nunca la usó. */
    tasaPropuesta: function (datos, moneda) {
      var tasa = datos.tasasVigentes[moneda];
      return tasa ? String(tasa).replace('.', ',') : '';
    },
    /* Acepta "12,50", "12.50", "1.250,50" o "1250". Devuelve NaN si no es un número. */
    leer: function (texto) {
      var t = String(texto || '').replace(/\s/g, '');
      if (!t) { return NaN; }
      var coma = t.lastIndexOf(',');
      var punto = t.lastIndexOf('.');
      if (coma > -1 && punto > -1) {
        t = coma > punto ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
      } else if (coma > -1) {
        t = t.replace(',', '.');
      }
      return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
    }
  };

  /* ================= Catálogos ================= */
  var catalogo = {
    TIPOS: {
      ingreso: { nombre: 'Ingreso', icono: 'ingreso' },
      gasto: { nombre: 'Gasto', icono: 'gasto' },
      perdida: { nombre: 'Pérdida', icono: 'alerta' },
      propina: { nombre: 'Propina', icono: 'propina' }
    },
    CATEGORIAS_INGRESO: [
      ['alquiler', 'Alquiler (servicio general)'],
      ['gastronomia', 'Gastronomía'],
      ['transporte', 'Transporte'],
      ['pasadia', 'Pasadía'],
      ['otro', 'Otro ingreso']
    ],
    CATEGORIAS_GASTO: [
      ['compras', 'Compras'],
      ['mantenimiento', 'Mantenimiento'],
      ['electricidad-agua', 'Electricidad y agua'],
      ['salarios', 'Salarios'],
      ['roturas-danos', 'Roturas y daños'],
      ['otro', 'Otro gasto']
    ],
    ESTADOS: {
      pendiente: { nombre: 'Pendiente', icono: 'reloj' },
      confirmada: { nombre: 'Confirmada', icono: 'check' },
      completada: { nombre: 'Completada', icono: 'bandera' },
      cancelada: { nombre: 'Cancelada', icono: 'cancelar' }
    },
    MOTIVOS: { mantenimiento: 'Mantenimiento', 'uso-propio': 'Uso propio', otro: 'Otro motivo' },
    ORIGENES: { web: 'Página web', telefono: 'Teléfono', whatsapp: 'WhatsApp' },
    TIPOS_RESERVA: { estancia: 'Estancia', pasadia: 'Pasadía' },
    TRAYECTOS: { ida: 'Solo llegada a la casa', vuelta: 'Solo regreso desde la casa', ambos: 'Llegada y regreso' },
    LUGARES: { aeropuerto: 'Aeropuerto José Martí (La Habana)', direccion: 'Dirección exacta', provincia: 'Solo la provincia' },
    CONCEPTOS: { deposito: 'Depósito', resto: 'Resto del pago', pago: 'Pago' },
    /* Servicios que se pueden dejar de ofrecer. "articulo" y "pronombre" para frases
       como «La pasadía no se ofrece… Los clientes no la ven». */
    SERVICIOS: {
      pasadia: { nombre: 'Pasadía', articulo: 'la pasadía', pronombre: 'la', icono: 'sol' },
      transporte: { nombre: 'Transporte', articulo: 'el transporte', pronombre: 'lo', icono: 'auto' }
    },
    categoriasDe: function (tipo) {
      if (tipo === 'ingreso') { return catalogo.CATEGORIAS_INGRESO; }
      if (tipo === 'propina') { return [['propina', 'Propina']]; }
      return catalogo.CATEGORIAS_GASTO;
    },
    nombreCategoria: function (tipo, clave) {
      var lista = catalogo.categoriasDe(tipo);
      for (var i = 0; i < lista.length; i++) {
        if (lista[i][0] === clave) { return lista[i][1]; }
      }
      return clave;
    }
  };

  /* ================= Cálculos de negocio =================
     Todas las páginas usan estas funciones; así las cifras coinciden siempre. */
  var calc = {
    cliente: function (datos, id) {
      for (var i = 0; i < datos.clientes.length; i++) {
        if (datos.clientes[i].id === id) { return datos.clientes[i]; }
      }
      return null;
    },
    reserva: function (datos, id) {
      for (var i = 0; i < datos.reservas.length; i++) {
        if (datos.reservas[i].id === id) { return datos.reservas[i]; }
      }
      return null;
    },
    nombreCliente: function (datos, id) {
      var c = calc.cliente(datos, id);
      return c ? c.nombre : 'Cliente sin ficha';
    },
    bloques: function (r) {
      return deISO(r.salida) - deISO(r.entrada);
    },
    total: function (r) {
      return r2(r.precioPorBloque * calc.bloques(r));
    },
    pagado: function (r) {
      return r2(r.pagos.reduce(function (s, p) { return s + dinero.aUSD(p.monto, p.moneda, p.tasa); }, 0));
    },
    /* Pasadía pedida en la web sin precio fijado: el dueño tiene que acordarlo. */
    sinPrecio: function (r) {
      return r.precioPorBloque === null;
    },
    /* Lo que falta por cobrar, en palabras y con su color. */
    textoSaldo: function (r) {
      if (calc.sinPrecio(r)) { return { texto: 'Precio por acordar', clase: 'negativo' }; }
      var saldo = calc.saldo(r);
      return saldo > 0 ? { texto: 'Falta por cobrar: ' + dinero.usd(saldo), clase: 'negativo' }
        : { texto: 'Pagada por completo', clase: 'positivo' };
    },
    saldo: function (r) {
      var s = r2(calc.total(r) - calc.pagado(r));
      return Math.abs(s) < 0.05 ? 0 : s; // céntimos de redondeo al convertir monedas
    },
    /* Vencimiento provisional de una reserva pendiente (minutos, hora de La Habana). */
    vence: function (datos, r) {
      return deMomento(r.creada) + datos.negocio.horasCaducidadPendiente * 60;
    },
    vencida: function (datos, r) {
      return r.estado === 'pendiente' && ahoraMinutos() > calc.vence(datos, r);
    },
    /* Día → { estado: 'pendiente' | 'reservado', reserva }. Una reserva ocupa de la
       entrada al día anterior a la salida. Las canceladas no ocupan. */
    ocupacion: function (datos) {
      var mapa = new Map();
      datos.reservas.forEach(function (r) {
        if (r.estado === 'cancelada') { return; }
        var desde = deISO(r.entrada);
        var hasta = deISO(r.salida);
        for (var d = desde; d < hasta; d++) {
          mapa.set(d, { estado: r.estado === 'pendiente' ? 'pendiente' : 'reservado', reserva: r });
        }
      });
      return mapa;
    },
    desactivados: function (datos) {
      var mapa = new Map();
      datos.bloqueos.forEach(function (b) { mapa.set(deISO(b.fecha), b); });
      return mapa;
    },
    estadoDia: function (n, ocupacion, desactivados) {
      var o = ocupacion.get(n);
      if (o) { return o.estado; }
      return desactivados.has(n) ? 'desactivado' : 'disponible';
    },
    /* REGLA ÚNICA para «Activar» y «Desactivar» días. Función pura: no lee nada de fuera,
       y el servidor valida exactamente igual (CalendarioService.java).
       rango:  lista de días [{ dia, estado, pasado }], donde
               estado = 'disponible' | 'desactivado' | 'pendiente' | 'reservado'
               pasado = true si el día es anterior a hoy (fecha de La Habana).
       accion: 'desactivar' | 'activar'.
       Devuelve { dias: [días que cambian], omitidos: [{ dia, motivo }] }, en el orden recibido.
       Motivos, por prioridad:
         'pasado'          → un día que ya pasó nunca cambia;
         'reserva'         → un día con reserva pendiente o confirmada nunca cambia;
         'ya-desactivado'  → «desactivar» solo cambia días disponibles;
         'ya-disponible'   → «activar» solo cambia días desactivados. */
    diasModificables: function (rango, accion) {
      if (accion !== 'desactivar' && accion !== 'activar') {
        throw new Error('diasModificables: acción desconocida «' + accion + '»');
      }
      var dias = [];
      var omitidos = [];
      rango.forEach(function (d) {
        var motivo = null;
        if (d.pasado) { motivo = 'pasado'; }
        else if (d.estado === 'pendiente' || d.estado === 'reservado') { motivo = 'reserva'; }
        else if (accion === 'desactivar' && d.estado !== 'disponible') { motivo = 'ya-desactivado'; }
        else if (accion === 'activar' && d.estado !== 'desactivado') { motivo = 'ya-disponible'; }
        if (motivo) { omitidos.push({ dia: d.dia, motivo: motivo }); }
        else { dias.push(d.dia); }
      });
      return { dias: dias, omitidos: omitidos };
    },
    /* Días entre [desde, hasta) que impiden una reserva nueva. */
    conflictos: function (datos, desde, hasta, ignorarId) {
      var ocup = new Map();
      datos.reservas.forEach(function (r) {
        if (r.estado === 'cancelada' || r.id === ignorarId) { return; }
        for (var d = deISO(r.entrada); d < deISO(r.salida); d++) { ocup.set(d, r); }
      });
      var bloq = calc.desactivados(datos);
      var lista = [];
      for (var d = desde; d < hasta; d++) {
        if (ocup.has(d)) {
          var r = ocup.get(d);
          lista.push({ dia: d, motivo: (r.estado === 'pendiente' ? 'pendiente' : 'reservado'), reserva: r });
        } else if (bloq.has(d)) {
          lista.push({ dia: d, motivo: 'desactivado' });
        }
      }
      return lista;
    },
    /* Cuenta días por estado en [desde, hasta]. Ocupación = reservados ÷ (total − desactivados). */
    resumenDias: function (datos, desde, hasta) {
      var ocup = calc.ocupacion(datos);
      var bloq = calc.desactivados(datos);
      var res = { total: 0, disponibles: 0, pendientes: 0, reservados: 0, desactivados: 0, pasadosLibres: 0 };
      var diaHoy = hoy();
      for (var d = desde; d <= hasta; d++) {
        res.total += 1;
        var e = calc.estadoDia(d, ocup, bloq);
        if (e === 'reservado') { res.reservados += 1; }
        else if (e === 'pendiente') { res.pendientes += 1; }
        else if (e === 'desactivado') { res.desactivados += 1; }
        else if (d < diaHoy) { res.pasadosLibres += 1; }
        else { res.disponibles += 1; }
      }
      var base = res.total - res.desactivados;
      res.ocupacion = base > 0 ? res.reservados / base : 0;
      return res;
    },
    /* Libro de dinero completo: lo anotado a mano + los cobros de alquiler que salen de las reservas. */
    movimientos: function (datos) {
      var lista = datos.movimientos.map(function (m) {
        var copia = Object.assign({}, m);
        copia.usd = dinero.aUSD(m.monto, m.moneda, m.tasa);
        copia.derivado = false;
        return copia;
      });
      datos.reservas.forEach(function (r) {
        r.pagos.forEach(function (p, i) {
          lista.push({
            id: 'P-' + r.id + '-' + (i + 1),
            fecha: p.fecha,
            tipo: 'ingreso',
            categoria: 'alquiler',
            monto: p.monto,
            moneda: p.moneda,
            tasa: p.tasa,
            usd: dinero.aUSD(p.monto, p.moneda, p.tasa),
            nota: (catalogo.CONCEPTOS[p.concepto] || 'Pago') + ' de la reserva ' + r.id + ' (' +
              calc.nombreCliente(datos, r.clienteId) + ')',
            reservaId: r.id,
            derivado: true
          });
        });
      });
      lista.sort(function (a, b) {
        if (a.fecha !== b.fecha) { return a.fecha < b.fecha ? 1 : -1; }
        return a.id < b.id ? 1 : -1;
      });
      return lista;
    },
    /* Movimientos con fecha entre desde y hasta (números de día, ambos incluidos). */
    enPeriodo: function (lista, desde, hasta) {
      var a = aISO(desde);
      var b = aISO(hasta);
      return lista.filter(function (m) { return m.fecha >= a && m.fecha <= b; });
    },
    totales: function (lista) {
      var t = {
        alquiler: 0,
        extras: { gastronomia: 0, transporte: 0, pasadia: 0, otro: 0 },
        totalExtras: 0,
        propinas: 0,
        ingresos: 0,      // alquiler + extras + propinas
        gastos: 0,
        perdidas: 0,
        salidas: 0,       // gastos + pérdidas
        neto: 0
      };
      lista.forEach(function (m) {
        if (m.tipo === 'ingreso') {
          if (m.categoria === 'alquiler') { t.alquiler += m.usd; }
          else { t.extras[m.categoria] = (t.extras[m.categoria] || 0) + m.usd; }
        } else if (m.tipo === 'propina') {
          t.propinas += m.usd;
        } else if (m.tipo === 'gasto') {
          t.gastos += m.usd;
        } else if (m.tipo === 'perdida') {
          t.perdidas += m.usd;
        }
      });
      Object.keys(t.extras).forEach(function (k) {
        t.extras[k] = r2(t.extras[k]);
        t.totalExtras += t.extras[k];
      });
      t.alquiler = r2(t.alquiler);
      t.totalExtras = r2(t.totalExtras);
      t.propinas = r2(t.propinas);
      t.gastos = r2(t.gastos);
      t.perdidas = r2(t.perdidas);
      t.ingresos = r2(t.alquiler + t.totalExtras + t.propinas);
      t.salidas = r2(t.gastos + t.perdidas);
      t.neto = r2(t.ingresos - t.salidas);
      return t;
    },
    /* Mes en curso hasta hoy: lo que muestran Inicio, Dinero e Informe. */
    periodoMes: function (mes) {
      var desde = numeroDeDia(mes.anio, mes.mes, 1);
      var hasta = desde + diasDelMes(mes.anio, mes.mes) - 1;
      return { desde: desde, hasta: hasta };
    },
    /* Precio por bloque según habitaciones (datos.negocio). null = sin fijar en «Servicios». */
    precio: function (datos, habitaciones) {
      var v = datos.negocio.precioPorBloque[habitaciones];
      return typeof v === 'number' && v > 0 ? v : null;
    },
    esPasadia: function (r) {
      return r.tipo === 'pasadia';
    },
    /* Habitaciones disponibles un día (0 = cerrado). Los días sin dato tienen todas. */
    habitacionesDia: function (datos, n) {
      var v = datos.habitaciones[aISO(n)];
      return typeof v === 'number' ? v : datos.negocio.habitacionesTotales;
    },
    /* Mínimo de habitaciones disponibles en las noches [desde, hasta). */
    habitacionesLibres: function (datos, desde, hasta) {
      var min = datos.negocio.habitacionesTotales;
      for (var d = desde; d < hasta; d++) { min = Math.min(min, calc.habitacionesDia(datos, d)); }
      return min;
    },
    /* El dueño marcó en el calendario que acepta pasadía ese día. */
    pasadiaMarcada: function (datos, n) {
      return datos.pasadiaDias.indexOf(aISO(n)) > -1;
    },
    /* El cliente puede pedir pasadía ese día: el día está marcado y la pasadía se ofrece
       (no está apagada en «Servicios» para esa fecha). */
    pasadiaPermitida: function (datos, n) {
      return calc.pasadiaMarcada(datos, n) && servicios.ofrece('pasadia', n);
    },
    /* "3 habitaciones · 5 huéspedes" o "Pasadía · 6 personas". */
    textoGrupo: function (r) {
      var personas = r.huespedes + (r.huespedes === 1 ? ' persona' : ' personas');
      if (calc.esPasadia(r)) { return 'Pasadía · ' + personas; }
      return r.habitaciones + (r.habitaciones === 1 ? ' habitación' : ' habitaciones') + ' · ' +
        r.huespedes + (r.huespedes === 1 ? ' huésped' : ' huéspedes');
    },
    /* Un tramo del transporte en una línea: "Aeropuerto José Martí (La Habana), vuelo XX 0000 · sáb 5 dic, 14:30". */
    textoTramo: function (t) {
      if (!t) { return ''; }
      var lugar = catalogo.LUGARES[t.lugar] || t.lugar;
      if (t.lugar === 'aeropuerto' && t.vuelo) { lugar += ', vuelo ' + t.vuelo; }
      if (t.lugar === 'direccion') {
        lugar = [t.direccion, t.entreCalles ? 'entre ' + t.entreCalles : '', t.municipio, t.provincia]
          .filter(Boolean).join(', ');
        if (t.referencia) { lugar += ' (' + t.referencia + ')'; }
      }
      if (t.lugar === 'provincia') {
        lugar = (t.municipio ? t.municipio + ', ' : '') + t.provincia + ' (dirección por WhatsApp)';
      }
      var cuando = t.fecha ? fecha.corta(deISO(t.fecha)) + (t.hora ? ', ' + t.hora : '') : '';
      return lugar + (cuando ? ' · ' + cuando : '');
    }
  };

  /* ================= Guardar en el servidor ================= */
  var guardando = false;

  /* Manda un cambio. La promesa da la respuesta (true si viene vacía) o, si no se guardó, false:
     el aviso con el motivo ya está en pantalla y quien llama no tiene que tocar nada.
     Mientras se guarda un cambio no se admite otro: un doble toque no lo manda dos veces. */
  function guardar(metodo, ruta, cuerpo) {
    if (guardando) { return Promise.resolve(false); }
    guardando = true;
    document.documentElement.classList.add('guardando');
    // Con buena conexión no da tiempo a verlo; con mala, se sabe que está en ello.
    var espera = setTimeout(function () { aviso('Guardando…', { icono: 'reloj' }); }, 700);
    return window.CasitaApi.pedir(metodo, ruta, cuerpo).then(function (datos) {
      return datos === null ? true : datos;
    }, function (e) {
      if (e.estado === 401) {
        aviso('Su sesión caducó y el cambio no se guardó. Entre de nuevo.', { icono: 'alerta', accion: ['Entrar', 'entrar', irAlAcceso] });
        return false;
      }
      aviso(e.mensaje || (e.tipo === 'http' ? 'No se guardó: el servidor tuvo un problema. Inténtelo de nuevo en un momento.'
        : 'No se sabe si se guardó: falló la conexión. Cuando vuelva, inténtelo otra vez.'),
      { icono: 'alerta', accion: e.estado === 409 ? ['Ver los datos de ahora', 'recargar', function () { window.location.reload(); }] : null });
      return false;
    }).then(function (resultado) {
      clearTimeout(espera);
      guardando = false;
      document.documentElement.classList.remove('guardando');
      return resultado;
    });
  }

  /* Vuelve al acceso y recuerda la página para regresar después de entrar. */
  function irAlAcceso() {
    var pagina = window.location.pathname.split('/').pop() + window.location.search;
    window.location.href = 'acceso.html?volver=' + encodeURIComponent(pagina);
  }

  /* ================= Servicios que ofrece (pasadía y transporte) =================
     El estado llega con los datos del panel; la web pública recibe el mismo. Cuando pasa la
     fecha «hasta», el servidor lo vuelve a ofrecer solo y lo apunta en "reactivado". */
  var S = window.CasitaServicios;
  var oyentesServicios = [];

  function ponerServicios(estado) {
    S.poner(estado);
    actualizarInsignia();
    oyentesServicios.forEach(function (fn) { fn(); });
  }

  var servicios = {
    NOMBRES: ['pasadia', 'transporte'],
    /* Copia del estado actual: { pasadia: {...}, transporte: {...} }. */
    leer: function () {
      return JSON.parse(JSON.stringify(S.leer()));
    },
    /* ¿Lo ve el cliente ese día (número de día)? Sin día → mañana, como la web. */
    ofrece: function (nombre, n) {
      var iso = typeof n === 'number' ? aISO(n) : undefined;
      return S.servicioDisponible(nombre, iso, iso);
    },
    /* Servicios apagados ahora mismo (los que generan aviso en «Más» y en Inicio). */
    apagados: function () {
      var e = S.leer();
      return servicios.NOMBRES.filter(function (k) { return !e[k].activo; });
    },
    /* Guarda un servicio. Promesa: false si no se pudo (el aviso ya se mostró). */
    poner: function (nombre, valor) {
      return guardar('PUT', '/api/admin/servicios/' + nombre,
        { activo: valor.activo, desde: valor.desde || null, hasta: valor.hasta || null }).then(function (estado) {
        if (estado) { ponerServicios(estado); }
        return Boolean(estado);
      });
    },
    /* hastaISO = último día sin el servicio (incluido) o null = hasta que lo vuelva a ofrecer. */
    dejarDeOfrecer: function (nombre, hastaISO) {
      return servicios.poner(nombre, { activo: false, hasta: hastaISO });
    },
    volverAOfrecer: function (nombre) {
      return servicios.poner(nombre, { activo: true });
    },
    /* Avisos de «volvió solo» que aún no se enseñaron: [{ nombre, desde: número de día }]. */
    reactivados: function () {
      var e = S.leer();
      return servicios.NOMBRES.filter(function (k) { return e[k].activo && e[k].reactivado; })
        .map(function (k) { return { nombre: k, desde: deISO(e[k].reactivado) }; });
    },
    /* Tras enseñar el aviso en Inicio, se borra para no repetirlo. Si falla, saldrá otra vez: no importa. */
    olvidarReactivados: function () {
      if (servicios.reactivados().length) {
        window.CasitaApi.pedir('POST', '/api/admin/servicios/avisos-vistos').catch(function () { /* nada */ });
      }
    },
    alCambiar: function (fn) {
      oyentesServicios.push(fn);
    }
  };

  /* Número de avisos en «Más» (móvil) y junto a «Servicios y precios» (menú y escritorio). */
  function actualizarInsignia() {
    if (typeof document === 'undefined' || !document.querySelector) { return; }
    var n = servicios.apagados().length;
    [document.querySelector('[data-menu-mas]'), document.querySelector('.menu-mas a[href="servicios.html"]')]
      .forEach(function (destino) {
        if (!destino) { return; }
        var actual = destino.querySelector('.nav-insignia');
        if (actual) { actual.remove(); }
        if (n > 0) {
          destino.appendChild(h('span', { class: 'nav-insignia', role: 'img',
            'aria-label': n === 1 ? '1 aviso' : n + ' avisos', text: String(n) }));
        }
      });
  }

  /* ================= Utilidades de interfaz ================= */
  function anadir(el, hijos) {
    if (hijos === null || hijos === undefined || hijos === false) { return; }
    (Array.isArray(hijos) ? hijos : [hijos]).forEach(function (c) {
      if (c === null || c === undefined || c === false) { return; }
      el.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
    });
  }

  /* h('p', { class: 'x', text: 'hola' }, [hijos]) — siempre con textContent, nunca innerHTML. */
  function h(etiqueta, props, hijos) {
    var el = document.createElement(etiqueta);
    Object.keys(props || {}).forEach(function (k) {
      var v = props[k];
      if (v === null || v === undefined || v === false) { return; }
      if (k === 'class') { el.className = v; }
      else if (k === 'text') { el.textContent = v; }
      else if (k.indexOf('on') === 0 && typeof v === 'function') { el.addEventListener(k.slice(2), v); }
      else if (k === 'dataset') { Object.keys(v).forEach(function (d) { el.dataset[d] = v[d]; }); }
      else if (v === true) { el.setAttribute(k, ''); }
      else { el.setAttribute(k, String(v)); }
    });
    anadir(el, hijos);
    return el;
  }

  function icono(nombre, clase) {
    return h('span', { class: 'icono i-' + nombre + (clase ? ' ' + clase : ''), 'aria-hidden': 'true' });
  }

  /* Botón con icono + palabra (nunca solo icono). */
  function boton(texto, nombreIcono, clase, alPulsar, extra) {
    var props = Object.assign({ type: 'button', class: 'boton ' + (clase || 'boton-secundario') }, extra || {});
    var b = h('button', props, [nombreIcono ? icono(nombreIcono) : null, h('span', { text: texto })]);
    if (alPulsar) { b.addEventListener('click', alPulsar); }
    return b;
  }

  function enlaceBoton(texto, nombreIcono, href, clase) {
    return h('a', { class: 'boton ' + (clase || 'boton-secundario'), href: href },
      [nombreIcono ? icono(nombreIcono) : null, h('span', { text: texto })]);
  }

  function vaciar(el) {
    while (el.firstChild) { el.removeChild(el.firstChild); }
    return el;
  }

  function normalizar(texto) {
    return String(texto || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  }

  function soloDigitos(texto) {
    return String(texto || '').replace(/\D/g, '');
  }

  function insignia(clase, nombreIcono, texto) {
    return h('span', { class: 'insignia insignia-' + clase }, [icono(nombreIcono), h('span', { text: texto })]);
  }

  function insigniaEstado(estado) {
    var e = catalogo.ESTADOS[estado];
    return insignia(estado, e.icono, e.nombre);
  }

  function insigniaTipo(tipo) {
    var t = catalogo.TIPOS[tipo];
    return insignia(tipo, t.icono, t.nombre);
  }

  /* Estado vacío: qué pasa y qué hacer a continuación. */
  function vacio(nombreIcono, titulo, siguiente, accion) {
    return h('div', { class: 'vacio' }, [
      icono(nombreIcono),
      h('p', { class: 'item-titulo', text: titulo }),
      siguiente ? h('p', { class: 'texto-suave', text: siguiente }) : null,
      accion || null
    ]);
  }

  /* Escribe (o borra) el error de un campo y marca aria-invalid. */
  function errorCampo(campo, nodoError, texto) {
    nodoError.textContent = texto || '';
    if (texto) {
      campo.setAttribute('aria-invalid', 'true');
    } else {
      campo.removeAttribute('aria-invalid');
    }
  }

  function parametro(nombre) {
    try {
      return new URLSearchParams(window.location.search).get(nombre);
    } catch (e) {
      return null;
    }
  }

  function descargar(nombreArchivo, contenido, tipo) {
    var blob = new Blob([contenido], { type: tipo || 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = h('a', { href: url, download: nombreArchivo, hidden: true });
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1000);
  }

  /* ---------- Diálogos ---------- */
  function abrirDialogo(dialogo) {
    dialogo._volverA = document.activeElement;
    if (typeof dialogo.showModal === 'function') {
      dialogo.showModal();
    } else {
      dialogo.setAttribute('open', '');
    }
  }

  function cerrarDialogo(dialogo) {
    // Si el aviso estaba dentro de este diálogo, vuelve a la página para que se siga viendo.
    if (region && dialogo.contains(region)) { document.body.appendChild(region); }
    if (typeof dialogo.close === 'function') {
      dialogo.close();
    } else {
      dialogo.removeAttribute('open');
    }
    var volver = dialogo._volverA;
    if (volver && document.contains(volver) && typeof volver.focus === 'function') {
      volver.focus();
    }
  }

  /* Diálogo de confirmación. Devuelve una promesa: true si confirma, false si vuelve.
     opciones: titulo, texto (texto o nodo), aceptar, icono, peligro, contenido (nodo extra),
     validar() → texto de error o '' (para pedir datos dentro del diálogo, p. ej. un motivo). */
  var contadorDialogos = 0;
  function confirmar(opciones) {
    return new Promise(function (resolver) {
      contadorDialogos += 1;
      var idTitulo = 'confirmar-titulo-' + contadorDialogos;
      var idTexto = 'confirmar-texto-' + contadorDialogos;
      var error = h('p', { class: 'error-campo', role: 'alert' });
      var volver = boton(opciones.volver || 'Volver sin cambiar nada', 'anterior', 'boton-secundario');
      var aceptar = boton(opciones.aceptar || 'Sí, continuar', opciones.icono || 'check',
        opciones.peligro ? 'boton-peligro-lleno' : 'boton-principal');
      var dialogo = h('dialog', { class: 'dialogo', 'aria-labelledby': idTitulo, 'aria-describedby': idTexto }, [
        h('div', { class: 'dialogo-cabecera' }, h('h2', { id: idTitulo, text: opciones.titulo })),
        h('div', { class: 'dialogo-cuerpo pila' }, [
          typeof opciones.texto === 'string' ? h('p', { id: idTexto, text: opciones.texto })
            : h('div', { id: idTexto }, opciones.texto),
          opciones.contenido || null,
          error
        ]),
        h('div', { class: 'dialogo-pie' }, [volver, aceptar])
      ]);
      var resuelto = false;
      function terminar(valor) {
        if (resuelto) { return; }
        resuelto = true;
        cerrarDialogo(dialogo);
        dialogo.remove();
        resolver(valor);
      }
      volver.addEventListener('click', function () { terminar(false); });
      aceptar.addEventListener('click', function () {
        var problema = opciones.validar ? opciones.validar() : '';
        error.textContent = problema || '';
        if (!problema) { terminar(true); }
      });
      dialogo.addEventListener('cancel', function (e) { e.preventDefault(); terminar(false); });
      document.body.appendChild(dialogo);
      abrirDialogo(dialogo);
      // Lo destructivo nunca queda enfocado por defecto.
      (opciones.peligro ? volver : aceptar).focus();
    });
  }

  /* ---------- Aviso emergente con "Deshacer" ---------- */
  var region = null;
  var temporizador = null;
  function aviso(texto, opciones) {
    opciones = opciones || {};
    if (!region) { return; }
    clearTimeout(temporizador);
    // Si el foco estaba en el aviso anterior (p. ej. en "Deshacer"), pasa al nuevo para no perderse.
    var teniaFoco = region.contains(document.activeElement);
    vaciar(region);
    // Con un diálogo modal abierto, el resto de la página no se puede tocar:
    // el aviso se coloca dentro del diálogo para que "Deshacer" funcione.
    var abiertos = document.querySelectorAll('dialog[open]');
    var contenedor = abiertos.length ? abiertos[abiertos.length - 1] : document.body;
    if (region.parentNode !== contenedor) { contenedor.appendChild(region); }
    var caja = h('div', { class: 'aviso' }, [
      h('p', { class: 'aviso-texto' }, [icono(opciones.icono || 'check'), h('span', { text: texto })])
    ]);
    if (opciones.deshacer) {
      caja.appendChild(boton('Deshacer', 'deshacer', 'boton-secundario', function () {
        // deshacer() devuelve una promesa. Si da false, ya se mostró por qué no se pudo.
        opciones.deshacer().then(function (ok) {
          if (ok !== false) { aviso('Listo: se deshizo el cambio.', { icono: 'deshacer' }); }
        });
      }));
    }
    if (opciones.accion) {   // [texto, icono, función]
      caja.appendChild(boton(opciones.accion[0], opciones.accion[1], 'boton-secundario', opciones.accion[2]));
    }
    var cerrarAviso = boton('Cerrar', 'cerrar', 'boton-secundario aviso-cerrar', function () {
      vaciar(region);
    });
    caja.appendChild(cerrarAviso);
    region.appendChild(caja);
    if (teniaFoco) { cerrarAviso.focus(); }
    // Se queda 10 s (más si se está usando) y se pausa mientras tiene el foco o el ratón encima.
    function programar() {
      clearTimeout(temporizador);
      temporizador = setTimeout(function () {
        if (!caja.contains(document.activeElement) && !caja.matches(':hover')) { vaciar(region); }
        else { programar(); }
      }, opciones.deshacer || opciones.accion ? 12000 : 8000);
    }
    programar();
  }

  /* ---------- Tema, menú "Más" ---------- */
  var raiz = document.documentElement;

  function temaActual() {
    var elegido = raiz.getAttribute('data-tema');
    if (elegido === 'claro' || elegido === 'oscuro') { return elegido; }
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'claro';
  }

  function prepararTema() {
    document.querySelectorAll('[data-boton-tema]').forEach(function (b) {
      b.addEventListener('click', function () {
        var nuevo = temaActual() === 'oscuro' ? 'claro' : 'oscuro';
        raiz.setAttribute('data-tema', nuevo);
        try { window.localStorage.setItem('tema', nuevo); } catch (e) { /* sin almacenamiento */ }
      });
    });
  }

  function prepararMenuMas() {
    var boton = document.querySelector('[data-menu-mas]');
    var menu = document.getElementById('menu-mas');
    if (!boton || !menu) { return; }
    function abrir(valor) {
      boton.setAttribute('aria-expanded', valor ? 'true' : 'false');
      menu.hidden = !valor;
    }
    boton.addEventListener('click', function () {
      var abierto = boton.getAttribute('aria-expanded') === 'true';
      abrir(!abierto);
      if (!abierto) {
        var primero = menu.querySelector('a');
        if (primero) { primero.focus(); }
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && boton.getAttribute('aria-expanded') === 'true') {
        abrir(false);
        boton.focus();
      }
    });
    document.addEventListener('click', function (e) {
      if (boton.getAttribute('aria-expanded') === 'true' && !menu.contains(e.target) && !boton.contains(e.target)) {
        abrir(false);
      }
    });
    menu.addEventListener('focusout', function (e) {
      if (e.relatedTarget && !menu.contains(e.relatedTarget) && e.relatedTarget !== boton) { abrir(false); }
    });
    // «Salir» cierra la sesión de verdad en el servidor antes de volver al acceso.
    var salir = menu.querySelector('.enlace-salir');
    salir.addEventListener('click', function (e) {
      e.preventDefault();
      guardar('POST', '/admin/salir').then(function (ok) {
        if (ok) { window.location.href = salir.href; }
      });
    });
    if (menu.querySelector('[aria-current="page"]')) {
      boton.classList.add('contiene-actual');
    }
  }

  /* ---------- Carga de datos ---------- */
  function cargarDatos() {
    return window.CasitaApi.pedir('GET', '/api/admin/datos').then(function (datos) {
      ponerServicios(datos.ofrece);
      return datos;
    });
  }

  /* El teléfono deja la pestaña abierta días enteros: al volver tras un buen rato se recarga para
     no enseñar datos viejos, salvo que haya algo a medio escribir. */
  var CADUCA = 10 * 60000;
  function recargarSiEsViejo() {
    var cargada = Date.now();
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible' && Date.now() - cargada > CADUCA && !guardando &&
        !document.querySelector('dialog[open], #sin-guardar:not([hidden])')) {
        window.location.reload();
      }
    });
  }

  function iniciar(alCargar) {
    prepararTema();
    prepararMenuMas();
    region = h('div', { id: 'avisos', class: 'avisos', role: 'status', 'aria-live': 'polite' });
    document.body.appendChild(region);

    var listo = document.querySelector('[data-listo]');
    if (!listo || !alCargar) { return; }
    var carga = h('div', { class: 'estado-carga', role: 'status' }, [
      h('p', { class: 'texto-suave', text: 'Cargando datos…' }),
      h('div', { class: 'esqueleto' }),
      h('div', { class: 'esqueleto esqueleto-alto' }),
      h('div', { class: 'esqueleto' })
    ]);
    listo.hidden = true;
    listo.parentNode.insertBefore(carga, listo);

    function mostrarError() {
      listo.hidden = true;
      var reintentar = boton('Reintentar', 'recargar', 'boton-principal', function () { window.location.reload(); });
      listo.parentNode.insertBefore(h('div', { class: 'pila', role: 'alert' }, [
        h('div', { class: 'nota nota-error' }, [
          icono('alerta'),
          h('div', null, [
            h('p', { class: 'item-titulo', text: 'No se pudieron cargar los datos.' }),
            h('p', { text: 'Compruebe la conexión a internet y pulse «Reintentar».' })
          ])
        ]),
        reintentar
      ]), listo);
    }

    cargarDatos().then(function (datos) {
      carga.remove();
      listo.hidden = false;
      recargarSiEsViejo();
      try {
        alCargar(datos);
      } catch (error) {
        // Un fallo al pintar no deja la página a medias: se ve el mensaje de error.
        if (window.console) { window.console.error(error); }
        mostrarError();
      }
    }, function (e) {
      if (e.estado === 401) {
        irAlAcceso();
        return;
      }
      carga.remove();
      mostrarError();
    });
  }

  window.Admin = {
    fecha: fecha,
    dinero: dinero,
    catalogo: catalogo,
    calc: calc,
    h: h,
    icono: icono,
    boton: boton,
    enlaceBoton: enlaceBoton,
    vaciar: vaciar,
    normalizar: normalizar,
    soloDigitos: soloDigitos,
    insignia: insignia,
    insigniaEstado: insigniaEstado,
    insigniaTipo: insigniaTipo,
    vacio: vacio,
    errorCampo: errorCampo,
    parametro: parametro,
    descargar: descargar,
    abrirDialogo: abrirDialogo,
    cerrarDialogo: cerrarDialogo,
    confirmar: confirmar,
    aviso: aviso,
    guardar: guardar,
    iniciar: iniciar,
    servicios: servicios,
    enlaceReserva: function (id) { return 'reservas.html?id=' + encodeURIComponent(id); }
  };
})();
