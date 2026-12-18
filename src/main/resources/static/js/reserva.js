/* Casita de Tercera: página de reserva.
   Tipo de reserva (estancia o pasadía), calendario con la disponibilidad real,
   habitaciones, transporte opcional, datos del cliente, resumen con el precio total,
   diálogo de aceptación de las regulaciones de la casa, pantalla de confirmación y
   botón "Volver arriba".
   La disponibilidad y los precios vienen del servidor: escritos en la página al abrirla
   (window.DISPONIBILIDAD) y renovados con GET /api/disponibilidad. Nunca se inventa un
   precio: lo que no tiene precio fijado aparece «a confirmar».
   Servicios que el dueño ofrece (pasadía, transporte): window.CasitaServicios
   (static/js/servicios.js). Se miran con las fechas de la estancia; lo que no se ofrece
   desaparece del formulario y sus datos se borran para que nunca se envíen.
   Borrador: lo escrito se guarda en sessionStorage (solo esta pestaña; se borra al cerrarla
   o al terminar la solicitud) para no perderlo si falla la conexión o se recarga la página.
   Envío: POST /api/reservas (js/api.js). El servidor repite las validaciones, calcula el precio
   definitivo y responde 409 si las fechas ya no están libres. */
(function () {
  'use strict';

  /* ---------- Textos en cada idioma ----------
     El idioma es el de la página (<html lang>, lo decide la ruta: /reserva, /en/reserva, /fr/reserva).
     Las tres listas tienen las mismas claves; las que llevan datos son funciones. */
  const TEXTOS = {
    es: {
      errorPrefijo: 'Error: ',
      dosPuntos: ': ',
      noches: n => n === 1 ? '1 noche' : `${n} noches`,
      habitaciones: n => n === 1 ? '1 habitación' : `${n} habitaciones`,
      personas: n => n === 1 ? '1 persona' : `${n} personas`,
      pasajeros: n => n === 1 ? '1 pasajero' : `${n} pasajeros`,
      hora: (h, m) => `${h % 12 || 12}:${m} ${h < 12 ? 'a. m.' : 'p. m.'}`,
      habCorto: n => `${n} hab`,
      etiquetaHoy: ', hoy',
      etiquetaNoDisponible: ', no disponible',
      etiquetaQuedan: n => n === 1 ? ', queda 1 habitación libre' : `, quedan ${n} habitaciones libres`,
      etiquetaPasadia: ', día elegido para la pasadía',
      etiquetaEntrada: ', día de entrada',
      etiquetaSalida: ', día de salida',
      etiquetaDentro: ', dentro de la estancia',
      motivoOcupado: ', ocupado o cerrado',
      motivoCruza: ', no se puede elegir como salida: hay días ocupados antes',
      motivoSinPasadia: ', sin pasadía ese día',
      noPuedeSalir: (f, l) => `No puede salir el ${f}: entre su entrada y ese día hay días ocupados. La salida más tardía posible es el ${l}.`,
      sinPasadiaEseDia: f => `El ${f} no ofrecemos pasadía. Elija uno de los días que se pueden pulsar.`,
      ocupadoEseDia: f => `El ${f} está ocupado o cerrado. Elija otro día.`,
      diaYaNoDisponible: f => `Ese día ya no está disponible. La entrada más temprana es ${f}.`,
      pasadiaElegida: f => `Pasadía: ${f}.`,
      horario: h => `Horario: ${h}.`,
      horarioAConfirmar: 'El horario se lo confirmamos.',
      horarioDeA: (a, b) => `de ${a} a ${b}`,
      entradaElegida: (f, l) => `Entrada: ${f}, a las 10:00. Ahora seleccione el día de salida${l ? ` (como muy tarde el ${l})` : ''}.`,
      salidaElegida: (f, n) => `Salida: ${f}, a las 10:00. Estancia de ${n}.`,
      salidaAntes: f => `La salida debe ser posterior a la entrada. Nueva entrada: ${f}. Seleccione el día de salida.`,
      fechaYaNoDisponible: f => `La fecha elegida ya no está disponible: la más temprana es ${f}. Elija de nuevo las fechas.`,
      eligeDiaPasadia: 'Elija el día de la pasadía.',
      seleccioneEntrada: 'Seleccione el día de entrada.',
      fechasBorradas: 'Se han borrado las fechas.',
      diaPasadia: 'Día de la pasadía',
      fechas: 'Fechas',
      ayudaPasadia: 'Elija un solo día. Solo se pueden pulsar los días en que ofrecemos pasadía.',
      ayudaFechas: 'La entrada más temprana es mañana. La salida debe ser posterior a la entrada.',
      leyendaDiaElegido: 'Día elegido',
      leyendaExtremo: 'Entrada y salida',
      dia: 'Día',
      entrada: 'Entrada',
      continuarDia: 'Para continuar, elija el día.',
      continuarFechas: 'Para continuar, elija las fechas.',
      eligeCuantas: 'Elija cuántas',
      casaAdmite: m => `La casa admite hasta ${m} personas.`,
      pasadiaAdmite: m => `La pasadía admite hasta ${m} personas.`,
      siSonMas: m => `Si son más de ${m}, escríbanos y le confirmamos.`,
      cada24h: p => `${p} cada 24 h`,
      precioConsultar: 'Precio a consultar por WhatsApp',
      noHayTantas: 'No hay tantas libres en esas fechas',
      precioOpcion: (p, t, n) => `${p} cada 24 h · ${t} en total (${n})`,
      ayudaHabitaciones: 'Elija primero las fechas. Después verá cuántas habitaciones hay libres y el precio de cada opción.',
      quedanHab: n => n === 1 ? 'En esas fechas queda 1 habitación libre.' : `En esas fechas quedan ${n} habitaciones libres.`,
      todasLibres: n => `En esas fechas están libres las ${n} habitaciones.`,
      eligeCuantasUsara: 'Elija cuántas usará su grupo: la casa es solo para ustedes.',
      sinOpcionEnLinea: 'En esas fechas no hay ninguna opción para reservar en línea. Escríbanos por WhatsApp o elija otras fechas.',
      trayectoAmbos: 'Llegada y regreso',
      trayectoIda: 'Solo la llegada',
      trayectoVuelta: 'Solo el regreso',
      eligeProvinciaOpcion: 'Elija la provincia',
      municipio: 'Municipio',
      opcional: '(opcional)',
      elDia: f => `el ${f}`,
      entreDiasMes: (a, b, mes) => `entre el ${a} y el ${b} de ${mes}`,
      entreFechas: (a, b) => `entre el ${a} y el ${b}`,
      aeropuerto: 'Aeropuerto José Martí',
      conVuelo: v => ` (vuelo ${v})`,
      entreCalles: v => `entre ${v}`,
      direccionIncompleta: 'dirección sin completar',
      provinciaSinElegir: 'provincia sin elegir',
      direccionPorWhatsapp: ' (dirección exacta por WhatsApp)',
      lugarSinElegir: 'lugar sin elegir',
      diaSinElegir: 'día sin elegir',
      no: 'No',
      llegadaRecogemos: (l, c) => `Llegada: le recogemos en ${l}, ${c}`,
      regresoLlevamos: (d, c) => `Regreso: le llevamos ${d}, ${c}`,
      alMismoLugar: 'al mismo lugar',
      aLugar: l => `a ${l}`,
      pasajerosSinIndicar: 'pasajeros sin indicar',
      precioTransporte: p => `Precio: ${p}`,
      aConfirmar: 'a confirmar',
      tituloIda: 'Llegada: ¿dónde le recogemos?',
      tituloVueltaMismo: 'Regreso: le llevamos al mismo lugar donde le recogimos',
      tituloVuelta: 'Regreso: ¿adónde le llevamos?',
      preguntaIda: '¿Qué día y a qué hora le recogemos?',
      preguntaVuelta: '¿Qué día y a qué hora salimos de la casa?',
      precioTransporteTotal: (p, dos) => `Precio del transporte: ${p}${dos ? ' (dos trayectos)' : ''}.`,
      precioTransporteAConfirmar: 'Precio del transporte: a confirmar. Se lo decimos por WhatsApp antes de cerrar la reserva.',
      ayudaTransporte: v => `Le recogemos y le llevamos en ${v}. Se cobra aparte.`,
      autoConChofer: 'auto con chofer',
      autoPlazas: n => `El auto tiene ${n} plazas.`,
      eligeCuantos: 'Elija cuántos',
      prefijoIda: 'Transporte, llegada: ',
      prefijoVuelta: 'Transporte, regreso: ',
      eligeDondeRecogemos: 'Elija dónde le recogemos.',
      eligeAdondeLlevamos: 'Elija adónde le llevamos.',
      eligeProvincia: 'Elija la provincia.',
      escribaMunicipio: 'Escriba el municipio.',
      escribaDireccion: 'Escriba la calle y el número.',
      enlaceMapaMal: 'El enlace debe empezar por https:// (cópielo tal cual de la aplicación de mapas) o déjelo vacío.',
      eligeElDia: l => `Elija el día: ${l}.`,
      eligeUnDia: l => `Elija un día ${l}.`,
      eligeDia: 'Elija el día.',
      diaMasTemprano: f => `El día más temprano es ${f}.`,
      llegadaEsEntrada: l => `La llegada es el día de entrada: elija ${l}.`,
      eligeDiaEstancia: l => `Elija un día ${l} (los días de su estancia).`,
      eligeHora: 'Elija la hora.',
      prefijoTransporte: 'Transporte: ',
      indiquePasajeros: m => `Indique cuántos pasajeros viajan (de 1 a ${m}).`,
      conceptoPasadia: f => `Pasadía · ${f}`,
      conceptoAlojamiento: n => `Alojamiento · ${n}`,
      conceptoTransporte: t => `Transporte · ${t}`,
      eligeDiaPrecio: p => `Elija el día para ver el precio. Pasadía: ${p}.`,
      precioAConfirmar: 'precio a confirmar',
      eligeFechasPrecio: 'Elija las fechas para ver el precio total.',
      eligeHabitaciones: 'Elija las habitaciones',
      AConfirmar: 'A confirmar',
      totalSinConfirmar: 'Total (sin lo que falta por confirmar)',
      total: 'Total',
      anticipoDe: p => `Anticipo del ${p} % de la casa (negociable)`,
      notaAConfirmar: 'Lo que aparece «a confirmar» se lo decimos por WhatsApp antes de cerrar la reserva.',
      precioAConfirmarWhatsapp: 'A confirmar: se lo decimos por WhatsApp.',
      masAConfirmar: ' más lo que está «a confirmar»',
      anticipo: (a, p) => `Anticipo: ${a} (${p} % de la casa, negociable).`,
      sinSeleccionar: 'Sin seleccionar',
      horarioAConfirmarCorto: ' (horario a confirmar)',
      sinElegir: 'Sin elegir',
      pasadiaYaNo: 'La pasadía ya no está disponible. Puede reservar una estancia: seleccione el día de entrada.',
      transporteQuitado: 'El transporte no se ofrece en esas fechas: lo hemos quitado de su solicitud.',
      escribaNombre: 'Escriba su nombre y apellidos.',
      nombreCorto: 'El nombre debe tener al menos 2 caracteres.',
      nombreLargo: 'El nombre no puede superar los 80 caracteres.',
      nombreLetras: 'Use solo letras (con tildes o ñ), espacios, guiones o apóstrofos.',
      escribaCorreo: 'Escriba su correo electrónico.',
      correoLargo: 'El correo no puede superar los 254 caracteres.',
      correoForma: 'Revise el correo: debe tener la forma usuario@dominio.com.',
      escribaTelefono: 'Escriba su número de teléfono.',
      telefonoCaracteres: 'Use solo números, espacios o guiones, con el signo + opcional al inicio.',
      telefonoDigitos: n => `El teléfono debe tener entre 8 y 15 dígitos (ahora tiene ${n}).`,
      eligeEntradaSalida: 'Elija el día de entrada y el de salida.',
      prefijoFecha: 'Fecha: ',
      prefijoFechas: 'Fechas: ',
      eligeCuantasPersonas: 'Elija cuántas personas son.',
      prefijoPersonas: 'Personas: ',
      eligeCuantasHab: 'Elija cuántas habitaciones necesita.',
      sinOpcionCorto: 'En esas fechas no hay ninguna opción para reservar en línea: elija otras fechas o escríbanos.',
      prefijoHabitaciones: 'Habitaciones: ',
      datosPorRevisar: n => n === 1 ? 'Hay 1 dato por revisar' : `Hay ${n} datos por revisar`,
      marqueCasilla: 'Para confirmar, marque la casilla de las regulaciones de la casa.',
      envioSinRed: 'No hay conexión a internet. Sus datos siguen aquí: cuando vuelva la conexión, pulse «Confirmar reserva» otra vez.',
      envioTiempo: 'La conexión está muy lenta y no recibimos respuesta. Sus datos siguen aquí: pulse «Confirmar reserva» para intentarlo de nuevo.',
      envioMuchos: 'Recibimos demasiados envíos seguidos desde su conexión. Espere una hora o llámenos por teléfono.',
      rechazada: 'No pudimos aceptar su solicitud. Llámenos o escríbanos.',
      envioError: 'No pudimos enviar la solicitud. Sus datos siguen aquí: pulse «Confirmar reserva» para intentarlo de nuevo, o llámenos.',
      enviando: 'Enviando…',
      enviandoSolicitud: 'Enviando su solicitud…',
      fechasOcupadasMientras: 'Mientras completaba la solicitud, otra persona reservó esas fechas. Elija otras: el resto de sus datos sigue aquí.',
      fechasAcabanOcuparse: 'Las fechas que eligió acaban de ocuparse. Elija otras: el resto de sus datos sigue aquí.',
      confirmarReserva: 'Confirmar reserva',
      graciasNombre: n => `¡Gracias, ${n}!`,
      gracias: '¡Gracias!',
      tipoPasadia: 'Pasadía (un solo día, sin dormir)',
      tipoEstancia: 'Estancia',
      mensajeWhatsapp: (n, p, pers, c) => `Hola, soy ${n}. Acabo de pedir ${p} para ${pers}. Mi código es ${c}.`,
      pedidoPasadia: f => `una pasadía para el ${f}`,
      pedidoCasa: (a, b) => `la casa del ${a} al ${b}`,
      siOfertas: 'Sí, desea recibirlas',
      llegadaPasadia: h => h ? `El día de la pasadía, la casa es suya en el horario ${h}.` : 'El día de la pasadía, la casa es suya en el horario que le confirmemos.',
      llegadaEstancia: 'El día de entrada, la casa es suya desde las 10:00 hasta las 10:00 del día de salida.',
      suSolicitud: 'Su solicitud de reserva',
      borradorRecuperado: 'Recuperamos lo que había escrito en esta pestaña.',
      borradorFechasOcupadas: 'Las fechas que eligió ya no están libres: elija otras.',
      quisoDecir: c => `¿Quiso decir ${c}?`,
      siCorregir: 'Sí, corregir',
      sinDisponibilidad: 'No se pudo comprobar qué días están libres. Escríbanos por WhatsApp y le confirmamos la disponibilidad.'
    },
    en: {
      errorPrefijo: 'Error: ',
      dosPuntos: ': ',
      noches: n => n === 1 ? '1 night' : `${n} nights`,
      habitaciones: n => n === 1 ? '1 bedroom' : `${n} bedrooms`,
      personas: n => n === 1 ? '1 guest' : `${n} guests`,
      pasajeros: n => n === 1 ? '1 passenger' : `${n} passengers`,
      hora: (h, m) => `${h % 12 || 12}:${m} ${h < 12 ? 'a.m.' : 'p.m.'}`,
      habCorto: n => `${n} rm`,
      etiquetaHoy: ', today',
      etiquetaNoDisponible: ', not available',
      etiquetaQuedan: n => n === 1 ? ', 1 bedroom left' : `, ${n} bedrooms left`,
      etiquetaPasadia: ', day chosen for the day pass',
      etiquetaEntrada: ', check-in day',
      etiquetaSalida: ', check-out day',
      etiquetaDentro: ', within your stay',
      motivoOcupado: ', booked or closed',
      motivoCruza: ', cannot be chosen as check-out: there are booked days before it',
      motivoSinPasadia: ', no day pass that day',
      noPuedeSalir: (f, l) => `You cannot check out on ${f}: there are booked days between your check-in and that day. The latest possible check-out is ${l}.`,
      sinPasadiaEseDia: f => `We do not offer the day pass on ${f}. Choose one of the days you can tap.`,
      ocupadoEseDia: f => `${f} is booked or closed. Choose another day.`,
      diaYaNoDisponible: f => `That day is no longer available. The earliest check-in is ${f}.`,
      pasadiaElegida: f => `Day pass: ${f}.`,
      horario: h => `Hours: ${h}.`,
      horarioAConfirmar: 'We will confirm the hours.',
      horarioDeA: (a, b) => `${a} to ${b}`,
      entradaElegida: (f, l) => `Check-in: ${f}, at 10:00. Now select your check-out day${l ? ` (${l} at the latest)` : ''}.`,
      salidaElegida: (f, n) => `Check-out: ${f}, at 10:00. Stay of ${n}.`,
      salidaAntes: f => `Check-out must be after check-in. New check-in: ${f}. Select your check-out day.`,
      fechaYaNoDisponible: f => `The date you chose is no longer available: the earliest is ${f}. Please choose your dates again.`,
      eligeDiaPasadia: 'Choose the day for your day pass.',
      seleccioneEntrada: 'Select your check-in day.',
      fechasBorradas: 'Dates cleared.',
      diaPasadia: 'Day pass date',
      fechas: 'Dates',
      ayudaPasadia: 'Choose a single day. You can only tap the days when we offer the day pass.',
      ayudaFechas: 'The earliest check-in is tomorrow. Check-out must be after check-in.',
      leyendaDiaElegido: 'Chosen day',
      leyendaExtremo: 'Check-in and check-out',
      dia: 'Day',
      entrada: 'Check-in',
      continuarDia: 'To continue, choose the day.',
      continuarFechas: 'To continue, choose your dates.',
      eligeCuantas: 'Choose how many',
      casaAdmite: m => `The house sleeps up to ${m} guests.`,
      pasadiaAdmite: m => `The day pass is for up to ${m} guests.`,
      siSonMas: m => `If you are more than ${m}, write to us and we will confirm.`,
      cada24h: p => `${p} per 24 h`,
      precioConsultar: 'Price on request by WhatsApp',
      noHayTantas: 'Not that many free on those dates',
      precioOpcion: (p, t, n) => `${p} per 24 h · ${t} in total (${n})`,
      ayudaHabitaciones: 'Choose your dates first. Then you will see how many bedrooms are free and the price of each option.',
      quedanHab: n => n === 1 ? 'On those dates 1 bedroom is free.' : `On those dates ${n} bedrooms are free.`,
      todasLibres: n => `On those dates all ${n} bedrooms are free.`,
      eligeCuantasUsara: 'Choose how many your group will use: the house is just for you.',
      sinOpcionEnLinea: 'There is no option to book online for those dates. Write to us on WhatsApp or choose other dates.',
      trayectoAmbos: 'Arrival and return',
      trayectoIda: 'Arrival only',
      trayectoVuelta: 'Return only',
      eligeProvinciaOpcion: 'Choose the province',
      municipio: 'Municipality',
      opcional: '(optional)',
      elDia: f => f,
      entreDiasMes: (a, b, mes) => `between ${mes} ${a} and ${b}`,
      entreFechas: (a, b) => `between ${a} and ${b}`,
      aeropuerto: 'José Martí Airport',
      conVuelo: v => ` (flight ${v})`,
      entreCalles: v => `between ${v}`,
      direccionIncompleta: 'address not completed',
      provinciaSinElegir: 'province not chosen',
      direccionPorWhatsapp: ' (exact address by WhatsApp)',
      lugarSinElegir: 'place not chosen',
      diaSinElegir: 'day not chosen',
      no: 'No',
      llegadaRecogemos: (l, c) => `Arrival: we pick you up at ${l}, ${c}`,
      regresoLlevamos: (d, c) => `Return: we take you ${d}, ${c}`,
      alMismoLugar: 'back to the same place',
      aLugar: l => `to ${l}`,
      pasajerosSinIndicar: 'passengers not given',
      precioTransporte: p => `Price: ${p}`,
      aConfirmar: 'to be confirmed',
      tituloIda: 'Arrival: where do we pick you up?',
      tituloVueltaMismo: 'Return: we take you back to where we picked you up',
      tituloVuelta: 'Return: where do we take you?',
      preguntaIda: 'What day and time do we pick you up?',
      preguntaVuelta: 'What day and time do we leave the house?',
      precioTransporteTotal: (p, dos) => `Transport price: ${p}${dos ? ' (two trips)' : ''}.`,
      precioTransporteAConfirmar: 'Transport price: to be confirmed. We will tell you by WhatsApp before closing the booking.',
      ayudaTransporte: v => `We pick you up and take you back in ${v}. Charged separately.`,
      autoConChofer: 'a car with a driver',
      autoPlazas: n => `The car has ${n} seats.`,
      eligeCuantos: 'Choose how many',
      prefijoIda: 'Transport, arrival: ',
      prefijoVuelta: 'Transport, return: ',
      eligeDondeRecogemos: 'Choose where we pick you up.',
      eligeAdondeLlevamos: 'Choose where we take you.',
      eligeProvincia: 'Choose the province.',
      escribaMunicipio: 'Enter the municipality.',
      escribaDireccion: 'Enter the street and number.',
      enlaceMapaMal: 'The link must start with https:// (copy it exactly from the map app) or leave it empty.',
      eligeElDia: l => `Choose the day: ${l}.`,
      eligeUnDia: l => `Choose a day ${l}.`,
      eligeDia: 'Choose the day.',
      diaMasTemprano: f => `The earliest day is ${f}.`,
      llegadaEsEntrada: l => `Arrival is on your check-in day: choose ${l}.`,
      eligeDiaEstancia: l => `Choose a day ${l} (the days of your stay).`,
      eligeHora: 'Choose the time.',
      prefijoTransporte: 'Transport: ',
      indiquePasajeros: m => `Say how many passengers are travelling (1 to ${m}).`,
      conceptoPasadia: f => `Day pass · ${f}`,
      conceptoAlojamiento: n => `Accommodation · ${n}`,
      conceptoTransporte: t => `Transport · ${t}`,
      eligeDiaPrecio: p => `Choose the day to see the price. Day pass: ${p}.`,
      precioAConfirmar: 'price to be confirmed',
      eligeFechasPrecio: 'Choose your dates to see the total price.',
      eligeHabitaciones: 'Choose the bedrooms',
      AConfirmar: 'To be confirmed',
      totalSinConfirmar: 'Total (excluding what is still to be confirmed)',
      total: 'Total',
      anticipoDe: p => `${p} % deposit on the house (negotiable)`,
      notaAConfirmar: 'We will tell you anything marked “to be confirmed” by WhatsApp before closing the booking.',
      precioAConfirmarWhatsapp: 'To be confirmed: we will tell you by WhatsApp.',
      masAConfirmar: ' plus anything “to be confirmed”',
      anticipo: (a, p) => `Deposit: ${a} (${p} % of the house, negotiable).`,
      sinSeleccionar: 'Not selected',
      horarioAConfirmarCorto: ' (hours to be confirmed)',
      sinElegir: 'Not chosen',
      pasadiaYaNo: 'The day pass is no longer available. You can book a stay: select your check-in day.',
      transporteQuitado: 'Transport is not offered on those dates: we have removed it from your request.',
      escribaNombre: 'Enter your full name.',
      nombreCorto: 'The name must be at least 2 characters long.',
      nombreLargo: 'The name cannot be longer than 80 characters.',
      nombreLetras: 'Use only letters (accents allowed), spaces, hyphens or apostrophes.',
      escribaCorreo: 'Enter your email address.',
      correoLargo: 'The email cannot be longer than 254 characters.',
      correoForma: 'Check the email: it must look like name@domain.com.',
      escribaTelefono: 'Enter your phone number.',
      telefonoCaracteres: 'Use only numbers, spaces or hyphens, with an optional + at the start.',
      telefonoDigitos: n => `The phone number must have 8 to 15 digits (it now has ${n}).`,
      eligeEntradaSalida: 'Choose your check-in and check-out days.',
      prefijoFecha: 'Date: ',
      prefijoFechas: 'Dates: ',
      eligeCuantasPersonas: 'Choose how many guests you are.',
      prefijoPersonas: 'Guests: ',
      eligeCuantasHab: 'Choose how many bedrooms you need.',
      sinOpcionCorto: 'There is no option to book online for those dates: choose other dates or write to us.',
      prefijoHabitaciones: 'Bedrooms: ',
      datosPorRevisar: n => n === 1 ? '1 detail to check' : `${n} details to check`,
      marqueCasilla: 'To confirm, tick the house rules box.',
      envioSinRed: 'There is no internet connection. Your details are still here: when the connection is back, tap “Confirm booking” again.',
      envioTiempo: 'The connection is very slow and we got no reply. Your details are still here: tap “Confirm booking” to try again.',
      envioMuchos: 'We received too many requests in a row from your connection. Wait an hour or call us.',
      rechazada: 'We could not accept your request. Call us or write to us.',
      envioError: 'We could not send the request. Your details are still here: tap “Confirm booking” to try again, or call us.',
      enviando: 'Sending…',
      enviandoSolicitud: 'Sending your request…',
      fechasOcupadasMientras: 'While you were filling in the request, someone else booked those dates. Choose others: the rest of your details are still here.',
      fechasAcabanOcuparse: 'The dates you chose have just been booked. Choose others: the rest of your details are still here.',
      confirmarReserva: 'Confirm booking',
      graciasNombre: n => `Thank you, ${n}!`,
      gracias: 'Thank you!',
      tipoPasadia: 'Day pass (one day, no overnight stay)',
      tipoEstancia: 'Stay',
      mensajeWhatsapp: (n, p, pers, c) => `Hello, I am ${n}. I have just requested ${p} for ${pers}. My code is ${c}.`,
      pedidoPasadia: f => `a day pass on ${f}`,
      pedidoCasa: (a, b) => `the house from ${a} to ${b}`,
      siOfertas: 'Yes, you would like to receive them',
      llegadaPasadia: h => h ? `On the day of your day pass, the house is yours during the hours ${h}.` : 'On the day of your day pass, the house is yours during the hours we confirm.',
      llegadaEstancia: 'On check-in day, the house is yours from 10:00 until 10:00 on check-out day.',
      suSolicitud: 'Your booking request',
      borradorRecuperado: 'We restored what you had typed in this tab.',
      borradorFechasOcupadas: 'The dates you chose are no longer free: choose others.',
      quisoDecir: c => `Did you mean ${c}?`,
      siCorregir: 'Yes, correct it',
      sinDisponibilidad: 'We could not check which days are free. Write to us on WhatsApp and we will confirm availability.'
    },
    fr: {
      errorPrefijo: 'Erreur : ',
      dosPuntos: ' : ',
      noches: n => n === 1 ? '1 nuit' : `${n} nuits`,
      habitaciones: n => n === 1 ? '1 chambre' : `${n} chambres`,
      personas: n => n === 1 ? '1 personne' : `${n} personnes`,
      pasajeros: n => n === 1 ? '1 passager' : `${n} passagers`,
      hora: (h, m) => `${h} h ${m}`,
      habCorto: n => `${n} ch`,
      etiquetaHoy: ', aujourd’hui',
      etiquetaNoDisponible: ', indisponible',
      etiquetaQuedan: n => n === 1 ? ', 1 chambre libre' : `, ${n} chambres libres`,
      etiquetaPasadia: ', jour choisi pour la journée piscine',
      etiquetaEntrada: ', jour d’arrivée',
      etiquetaSalida: ', jour de départ',
      etiquetaDentro: ', pendant le séjour',
      motivoOcupado: ', réservé ou fermé',
      motivoCruza: ', impossible comme départ : il y a des jours réservés avant',
      motivoSinPasadia: ', pas de journée piscine ce jour-là',
      noPuedeSalir: (f, l) => `Impossible de partir le ${f} : il y a des jours réservés entre votre arrivée et ce jour-là. Le départ le plus tardif possible est le ${l}.`,
      sinPasadiaEseDia: f => `Le ${f}, nous ne proposons pas de journée piscine. Choisissez l’un des jours que vous pouvez toucher.`,
      ocupadoEseDia: f => `Le ${f} est réservé ou fermé. Choisissez un autre jour.`,
      diaYaNoDisponible: f => `Ce jour n’est plus disponible. L’arrivée la plus proche est le ${f}.`,
      pasadiaElegida: f => `Journée piscine : ${f}.`,
      horario: h => `Horaires : ${h}.`,
      horarioAConfirmar: 'Nous vous confirmerons les horaires.',
      horarioDeA: (a, b) => `de ${a} à ${b}`,
      entradaElegida: (f, l) => `Arrivée : ${f}, à 10 h. Sélectionnez maintenant le jour du départ${l ? ` (au plus tard le ${l})` : ''}.`,
      salidaElegida: (f, n) => `Départ : ${f}, à 10 h. Séjour de ${n}.`,
      salidaAntes: f => `Le départ doit être après l’arrivée. Nouvelle arrivée : ${f}. Sélectionnez le jour du départ.`,
      fechaYaNoDisponible: f => `La date choisie n’est plus disponible : la plus proche est le ${f}. Choisissez à nouveau vos dates.`,
      eligeDiaPasadia: 'Choisissez le jour de votre journée piscine.',
      seleccioneEntrada: 'Sélectionnez le jour d’arrivée.',
      fechasBorradas: 'Dates effacées.',
      diaPasadia: 'Date de la journée piscine',
      fechas: 'Dates',
      ayudaPasadia: 'Choisissez un seul jour. Seuls les jours où nous proposons la journée piscine peuvent être touchés.',
      ayudaFechas: 'L’arrivée la plus proche est demain. Le départ doit être après l’arrivée.',
      leyendaDiaElegido: 'Jour choisi',
      leyendaExtremo: 'Arrivée et départ',
      dia: 'Jour',
      entrada: 'Arrivée',
      continuarDia: 'Pour continuer, choisissez le jour.',
      continuarFechas: 'Pour continuer, choisissez vos dates.',
      eligeCuantas: 'Choisissez combien',
      casaAdmite: m => `La maison accueille jusqu’à ${m} personnes.`,
      pasadiaAdmite: m => `La journée piscine accueille jusqu’à ${m} personnes.`,
      siSonMas: m => `Si vous êtes plus de ${m}, écrivez-nous et nous vous confirmerons.`,
      cada24h: p => `${p} par 24 h`,
      precioConsultar: 'Prix sur demande par WhatsApp',
      noHayTantas: 'Pas autant de libres à ces dates',
      precioOpcion: (p, t, n) => `${p} par 24 h · ${t} au total (${n})`,
      ayudaHabitaciones: 'Choisissez d’abord vos dates. Vous verrez ensuite combien de chambres sont libres et le prix de chaque option.',
      quedanHab: n => n === 1 ? 'À ces dates, 1 chambre est libre.' : `À ces dates, ${n} chambres sont libres.`,
      todasLibres: n => `À ces dates, les ${n} chambres sont libres.`,
      eligeCuantasUsara: 'Choisissez combien votre groupe en utilisera : la maison est rien que pour vous.',
      sinOpcionEnLinea: 'Aucune option à réserver en ligne pour ces dates. Écrivez-nous sur WhatsApp ou choisissez d’autres dates.',
      trayectoAmbos: 'Aller et retour',
      trayectoIda: 'Aller seulement',
      trayectoVuelta: 'Retour seulement',
      eligeProvinciaOpcion: 'Choisissez la province',
      municipio: 'Commune',
      opcional: '(facultatif)',
      elDia: f => `le ${f}`,
      entreDiasMes: (a, b, mes) => `entre le ${a} et le ${b} ${mes}`,
      entreFechas: (a, b) => `entre le ${a} et le ${b}`,
      aeropuerto: 'l’aéroport José Martí',
      conVuelo: v => ` (vol ${v})`,
      entreCalles: v => `entre ${v}`,
      direccionIncompleta: 'adresse incomplète',
      provinciaSinElegir: 'province non choisie',
      direccionPorWhatsapp: ' (adresse précise par WhatsApp)',
      lugarSinElegir: 'lieu non choisi',
      diaSinElegir: 'jour non choisi',
      no: 'Non',
      llegadaRecogemos: (l, c) => `Aller : nous venons vous chercher à ${l}, ${c}`,
      regresoLlevamos: (d, c) => `Retour : nous vous emmenons ${d}, ${c}`,
      alMismoLugar: 'au même endroit',
      aLugar: l => `à ${l}`,
      pasajerosSinIndicar: 'passagers non indiqués',
      precioTransporte: p => `Prix : ${p}`,
      aConfirmar: 'à confirmer',
      tituloIda: 'Aller : où venons-nous vous chercher ?',
      tituloVueltaMismo: 'Retour : nous vous ramenons là où nous sommes venus vous chercher',
      tituloVuelta: 'Retour : où vous emmenons-nous ?',
      preguntaIda: 'Quel jour et à quelle heure venons-nous vous chercher ?',
      preguntaVuelta: 'Quel jour et à quelle heure partons-nous de la maison ?',
      precioTransporteTotal: (p, dos) => `Prix du transport : ${p}${dos ? ' (deux trajets)' : ''}.`,
      precioTransporteAConfirmar: 'Prix du transport : à confirmer. Nous vous le dirons par WhatsApp avant de conclure la réservation.',
      ayudaTransporte: v => `Nous venons vous chercher et vous raccompagnons en ${v}. Facturé à part.`,
      autoConChofer: 'voiture avec chauffeur',
      autoPlazas: n => `La voiture a ${n} places.`,
      eligeCuantos: 'Choisissez combien',
      prefijoIda: 'Transport, aller : ',
      prefijoVuelta: 'Transport, retour : ',
      eligeDondeRecogemos: 'Choisissez où nous venons vous chercher.',
      eligeAdondeLlevamos: 'Choisissez où nous vous emmenons.',
      eligeProvincia: 'Choisissez la province.',
      escribaMunicipio: 'Indiquez la commune.',
      escribaDireccion: 'Indiquez la rue et le numéro.',
      enlaceMapaMal: 'Le lien doit commencer par https:// (copiez-le tel quel depuis l’application de cartes) ou laissez-le vide.',
      eligeElDia: l => `Choisissez le jour : ${l}.`,
      eligeUnDia: l => `Choisissez un jour ${l}.`,
      eligeDia: 'Choisissez le jour.',
      diaMasTemprano: f => `Le jour le plus proche est le ${f}.`,
      llegadaEsEntrada: l => `L’aller a lieu le jour de l’arrivée : choisissez ${l}.`,
      eligeDiaEstancia: l => `Choisissez un jour ${l} (les jours de votre séjour).`,
      eligeHora: 'Choisissez l’heure.',
      prefijoTransporte: 'Transport : ',
      indiquePasajeros: m => `Indiquez combien de passagers voyagent (de 1 à ${m}).`,
      conceptoPasadia: f => `Journée piscine · ${f}`,
      conceptoAlojamiento: n => `Hébergement · ${n}`,
      conceptoTransporte: t => `Transport · ${t}`,
      eligeDiaPrecio: p => `Choisissez le jour pour voir le prix. Journée piscine : ${p}.`,
      precioAConfirmar: 'prix à confirmer',
      eligeFechasPrecio: 'Choisissez vos dates pour voir le prix total.',
      eligeHabitaciones: 'Choisissez les chambres',
      AConfirmar: 'À confirmer',
      totalSinConfirmar: 'Total (hors ce qui reste à confirmer)',
      total: 'Total',
      anticipoDe: p => `Acompte de ${p} % sur la maison (négociable)`,
      notaAConfirmar: 'Ce qui est indiqué « à confirmer », nous vous le dirons par WhatsApp avant de conclure la réservation.',
      precioAConfirmarWhatsapp: 'À confirmer : nous vous le dirons par WhatsApp.',
      masAConfirmar: ' plus ce qui est « à confirmer »',
      anticipo: (a, p) => `Acompte : ${a} (${p} % de la maison, négociable).`,
      sinSeleccionar: 'À choisir',
      horarioAConfirmarCorto: ' (horaires à confirmer)',
      sinElegir: 'À choisir',
      pasadiaYaNo: 'La journée piscine n’est plus disponible. Vous pouvez réserver un séjour : sélectionnez le jour d’arrivée.',
      transporteQuitado: 'Le transport n’est pas proposé à ces dates : nous l’avons retiré de votre demande.',
      escribaNombre: 'Indiquez vos nom et prénom.',
      nombreCorto: 'Le nom doit comporter au moins 2 caractères.',
      nombreLargo: 'Le nom ne peut pas dépasser 80 caractères.',
      nombreLetras: 'Utilisez uniquement des lettres (accents compris), des espaces, des tirets ou des apostrophes.',
      escribaCorreo: 'Indiquez votre adresse e-mail.',
      correoLargo: 'L’adresse e-mail ne peut pas dépasser 254 caractères.',
      correoForma: 'Vérifiez l’adresse e-mail : elle doit avoir la forme nom@domaine.com.',
      escribaTelefono: 'Indiquez votre numéro de téléphone.',
      telefonoCaracteres: 'Utilisez uniquement des chiffres, des espaces ou des tirets, avec un + facultatif au début.',
      telefonoDigitos: n => `Le numéro doit comporter de 8 à 15 chiffres (il en a ${n}).`,
      eligeEntradaSalida: 'Choisissez les jours d’arrivée et de départ.',
      prefijoFecha: 'Date : ',
      prefijoFechas: 'Dates : ',
      eligeCuantasPersonas: 'Choisissez combien de personnes vous êtes.',
      prefijoPersonas: 'Personnes : ',
      eligeCuantasHab: 'Choisissez combien de chambres il vous faut.',
      sinOpcionCorto: 'Aucune option à réserver en ligne pour ces dates : choisissez d’autres dates ou écrivez-nous.',
      prefijoHabitaciones: 'Chambres : ',
      datosPorRevisar: n => n === 1 ? '1 information à vérifier' : `${n} informations à vérifier`,
      marqueCasilla: 'Pour confirmer, cochez la case du règlement de la maison.',
      envioSinRed: 'Pas de connexion internet. Vos informations sont toujours là : quand la connexion revient, touchez « Confirmer la réservation » à nouveau.',
      envioTiempo: 'La connexion est très lente et nous n’avons pas reçu de réponse. Vos informations sont toujours là : touchez « Confirmer la réservation » pour réessayer.',
      envioMuchos: 'Nous avons reçu trop d’envois d’affilée depuis votre connexion. Attendez une heure ou appelez-nous.',
      rechazada: 'Nous n’avons pas pu accepter votre demande. Appelez-nous ou écrivez-nous.',
      envioError: 'Nous n’avons pas pu envoyer la demande. Vos informations sont toujours là : touchez « Confirmer la réservation » pour réessayer, ou appelez-nous.',
      enviando: 'Envoi…',
      enviandoSolicitud: 'Envoi de votre demande…',
      fechasOcupadasMientras: 'Pendant que vous remplissiez la demande, quelqu’un d’autre a réservé ces dates. Choisissez-en d’autres : le reste de vos informations est toujours là.',
      fechasAcabanOcuparse: 'Les dates choisies viennent d’être réservées. Choisissez-en d’autres : le reste de vos informations est toujours là.',
      confirmarReserva: 'Confirmer la réservation',
      graciasNombre: n => `Merci, ${n} !`,
      gracias: 'Merci !',
      tipoPasadia: 'Journée piscine (une journée, sans nuitée)',
      tipoEstancia: 'Séjour',
      mensajeWhatsapp: (n, p, pers, c) => `Bonjour, je suis ${n}. Je viens de demander ${p} pour ${pers}. Mon code est ${c}.`,
      pedidoPasadia: f => `une journée piscine le ${f}`,
      pedidoCasa: (a, b) => `la maison du ${a} au ${b}`,
      siOfertas: 'Oui, vous souhaitez les recevoir',
      llegadaPasadia: h => h ? `Le jour de la journée piscine, la maison est à vous aux horaires ${h}.` : 'Le jour de la journée piscine, la maison est à vous aux horaires que nous vous confirmerons.',
      llegadaEstancia: 'Le jour de l’arrivée, la maison est à vous de 10 h jusqu’à 10 h le jour du départ.',
      suSolicitud: 'Votre demande de réservation',
      borradorRecuperado: 'Nous avons récupéré ce que vous aviez saisi dans cet onglet.',
      borradorFechasOcupadas: 'Les dates choisies ne sont plus libres : choisissez-en d’autres.',
      quisoDecir: c => `Vouliez-vous dire ${c} ?`,
      siCorregir: 'Oui, corriger',
      sinDisponibilidad: 'Impossible de vérifier quels jours sont libres. Écrivez-nous sur WhatsApp et nous vous confirmerons la disponibilité.'
    }
  };
  const IDIOMA = TEXTOS[document.documentElement.lang] ? document.documentElement.lang : 'es';
  const T = TEXTOS[IDIOMA];


  /* ---------- Fechas ----------
     Cada día se representa con un número entero: días transcurridos desde el
     1-1-1970. Se obtiene con Date.UTC a partir del año, mes y día DE LA HABANA:
     - "hoy" es la fecha de La Habana, no la del dispositivo (Intl.DateTimeFormat
       con timeZone 'America/Havana'); nunca se usa toISOString, que pasa a UTC
       y puede devolver el día anterior o el siguiente;
     - restar dos días da siempre un número exacto, aunque entre medias haya un
       cambio de horario, porque UTC no tiene horario de verano;
     - fin de mes y fin de año los resuelve Date.UTC (p. ej. 31 dic + 1 = 1 ene). */
  const MS_POR_DIA = 86400000;

  const formatoHabana = (function () {
    try {
      return new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Havana', year: 'numeric', month: 'numeric', day: 'numeric'
      });
    } catch (e) {
      return null; // navegador sin zonas horarias: se usa el respaldo de hoy()
    }
  })();

  function numeroDeDia(anio, mes, dia) {
    return Date.UTC(anio, mes, dia) / MS_POR_DIA;
  }

  /* Hoy en La Habana. */
  function hoy() {
    const ahora = new Date();
    if (formatoHabana && formatoHabana.formatToParts) {
      const p = {};
      formatoHabana.formatToParts(ahora).forEach(function (parte) { p[parte.type] = parte.value; });
      return numeroDeDia(Number(p.year), Number(p.month) - 1, Number(p.day));
    }
    // Respaldo para navegadores muy antiguos: fecha del dispositivo.
    return numeroDeDia(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
  }

  /* La entrada más temprana es mañana: hoy y los días pasados no se pueden elegir. */
  function primerDiaReservable() {
    return hoy() + 1;
  }

  function partes(numero) {
    const f = new Date(numero * MS_POR_DIA);
    return { anio: f.getUTCFullYear(), mes: f.getUTCMonth(), dia: f.getUTCDate(), semana: f.getUTCDay() };
  }

  function diasDelMes(anio, mes) {
    return new Date(Date.UTC(anio, mes + 1, 0)).getUTCDate();
  }

  function sumarMeses(mesVisible, cantidad) {
    const total = mesVisible.anio * 12 + mesVisible.mes + cantidad;
    return { anio: Math.floor(total / 12), mes: ((total % 12) + 12) % 12 };
  }

  /* Mismo día del mes en otro mes; si no existe (31 → febrero), el último día de ese mes. */
  function mismoDiaEnOtroMes(numero, cantidad) {
    const p = partes(numero);
    const destino = sumarMeses({ anio: p.anio, mes: p.mes }, cantidad);
    return numeroDeDia(destino.anio, destino.mes, Math.min(p.dia, diasDelMes(destino.anio, destino.mes)));
  }

  /* Lunes = 0 … domingo = 6 (la semana empieza en lunes). */
  function columna(numero) {
    return (partes(numero).semana + 6) % 7;
  }

  /* Fecha en palabras en el idioma de la página. El número de día ya es UTC: se formatea en UTC. */
  function fecha(numero, opciones) {
    return new Date(numero * MS_POR_DIA).toLocaleDateString(IDIOMA, Object.assign({ timeZone: 'UTC' }, opciones));
  }

  /* "sábado, 19 de diciembre de 2026" */
  function textoFecha(numero) {
    return fecha(numero, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }

  /* "19 de diciembre" (+ " de 2027" si no es el año en curso): para los mensajes de error. */
  function textoFechaSinSemana(numero) {
    return fecha(numero, { day: 'numeric', month: 'long', year: partes(numero).anio !== partes(hoy()).anio ? 'numeric' : undefined });
  }

  /* "sábado, 5 de diciembre" (sin año): para líneas cortas del resumen. */
  function textoFechaCorta(numero) {
    return fecha(numero, { weekday: 'long', day: 'numeric', month: 'long' });
  }

  const textoNoches = T.noches;
  const textoHabitaciones = T.habitaciones;

  function dos(n) {
    return (n < 10 ? '0' : '') + n;
  }

  /* Número de día ↔ 'AAAA-MM-DD' (sin pasar por UTC del dispositivo). */
  function aISO(numero) {
    const p = partes(numero);
    return p.anio + '-' + dos(p.mes + 1) + '-' + dos(p.dia);
  }

  function deISO(texto) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto || '');
    return m ? numeroDeDia(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : NaN;
  }

  const formatoNumero = new Intl.NumberFormat(IDIOMA, { maximumFractionDigits: 2 });
  function usd(cantidad) {
    return formatoNumero.format(cantidad) + ' USD';   // espacio duro: «300 USD» nunca se parte
  }

  /* ---------- Disponibilidad y precios ---------- */
  const DISP = window.DISPONIBILIDAD || null;
  let CONFIG = DISP ? DISP.config : {
    horaCambio: '10:00', habitacionesTotales: 3, maxHuespedes: 6, precioPorBloque: {}, porcentajeDeposito: 50,
    pasadia: {}, transporte: { plazas: 0, provincias: [], preciosPorProvincia: {} }
  };
  const TOTAL_HAB = CONFIG.habitacionesTotales;
  let cargada = 0;              // momento de la última carga
  const ocupados = new Set();   // noches con una reserva (pendiente o confirmada)
  const cerrados = new Set();   // días cerrados por el dueño
  const habPorDia = new Map();  // días con menos habitaciones que el total
  const pasadiaDias = new Set();
  function cargarDisponibilidad(disp) {
    CONFIG = disp.config;
    cargada = Date.now();
    [ocupados, cerrados, habPorDia, pasadiaDias].forEach(function (c) { c.clear(); });
    disp.agenda.forEach(function (a) {
      for (let d = deISO(a.entrada); d < deISO(a.salida); d++) { ocupados.add(d); }
    });
    disp.cerrados.forEach(function (k) { cerrados.add(deISO(k)); });
    Object.keys(disp.habitaciones).forEach(function (k) { habPorDia.set(deISO(k), disp.habitaciones[k]); });
    disp.pasadiaDias.forEach(function (k) { pasadiaDias.add(deISO(k)); });
    if (window.CasitaServicios) { window.CasitaServicios.poner(disp.servicios); }
  }
  if (DISP) { cargarDisponibilidad(DISP); }

  function precioValido(valor) {
    return typeof valor === 'number' && valor > 0 ? valor : null;
  }

  function precioHabitaciones(cantidad) {
    return precioValido(CONFIG.precioPorBloque[cantidad]);
  }

  function habitacionesDia(numero) {
    return habPorDia.has(numero) ? habPorDia.get(numero) : TOTAL_HAB;
  }

  /* Una noche (o un día de pasadía) está libre si nadie la reservó, no está cerrada y queda alguna habitación. */
  function nocheLibre(numero) {
    return !ocupados.has(numero) && !cerrados.has(numero) && habitacionesDia(numero) > 0;
  }

  /* ---------- Servicios que el dueño ofrece ----------
     Se vuelve a leer cada vez que se renueva la disponibilidad. */
  const SERV = window.CasitaServicios || null;
  let estadoServicios = SERV ? SERV.leer() : null;
  function releerServicios() {
    estadoServicios = SERV ? SERV.leer() : null;
  }
  function servicioOfrecido(nombre, desde, hasta) {
    if (!SERV) { return true; }
    return SERV.servicioDisponible(nombre, desde === null || desde === undefined ? undefined : aISO(desde),
      hasta === null || hasta === undefined ? undefined : aISO(hasta), estadoServicios);
  }

  function pasadiaPosible(numero) {
    return pasadiaDias.has(numero) && nocheLibre(numero) && servicioOfrecido('pasadia', numero, numero);
  }

  /* La pasadía se ofrece si hay al menos un día próximo en que se pueda reservar
     (si el dueño la apagó hasta una fecha, los días siguientes siguen valiendo). */
  function pasadiaActiva() {
    const desde = primerDiaReservable();
    for (let d = desde; d < desde + 400; d++) {
      if (pasadiaPosible(d)) { return true; }
    }
    return false;
  }

  /* Transporte: se mira con las fechas elegidas (la pasadía, su día); sin fechas, con mañana. */
  function transporteActivo() {
    if (!DISP || !CONFIG.transporte || !CONFIG.transporte.plazas) { return false; }
    if (estado.entrada === null) { return servicioOfrecido('transporte'); }
    const hasta = esPasadia() || estado.salida === null ? estado.entrada : estado.salida;
    return servicioOfrecido('transporte', estado.entrada, hasta);
  }

  /* Día de salida más tardío posible para una entrada: la mañana de la primera noche no libre. */
  function limiteSalida(entrada) {
    for (let d = entrada; d < entrada + 400; d++) {
      if (!nocheLibre(d)) { return d; }
    }
    return Infinity;
  }

  /* ---------- Elementos ---------- */
  const $ = function (id) { return document.getElementById(id); };
  const el = {
    main: $('contenido'),
    calendario: $('calendario'),
    calendarioError: $('calendario-error'),
    titulo: $('calendario-titulo'),
    dias: $('calendario-dias'),
    anterior: $('mes-anterior'),
    siguiente: $('mes-siguiente'),
    grupoTipo: $('grupo-tipo'),
    fechasTitulo: $('fechas-titulo'),
    fechasAyuda: $('fechas-ayuda'),
    leyendaExtremo: $('leyenda-extremo'),
    leyendaRango: $('leyenda-rango'),
    leyendaPocas: $('leyenda-pocas'),
    seleccionEntradaEtiqueta: $('seleccion-entrada-etiqueta'),
    seleccionEntrada: $('seleccion-entrada'),
    seleccionSalidaFila: $('seleccion-salida-fila'),
    seleccionSalida: $('seleccion-salida'),
    estado: $('estado-fechas'),
    borrar: $('boton-borrar'),
    formulario: $('formulario-reserva'),
    resumenErrores: $('resumen-errores'),
    resumenErroresLista: $('resumen-errores-lista'),
    personas: $('personas'),
    personasAyuda: $('personas-ayuda'),
    personasError: $('personas-error'),
    resumenPersonas: $('resumen-personas'),
    dialogoPersonas: $('dialogo-personas'),
    confirmacionPersonas: $('confirmacion-personas'),
    correo: $('correo'),
    correoSugerencia: $('correo-sugerencia'),
    grupoHab: $('grupo-habitaciones'),
    habAyuda: $('habitaciones-ayuda'),
    habOpciones: $('habitaciones-opciones'),
    habError: $('habitaciones-error'),
    grupoTransporte: $('grupo-transporte'),
    transporteAyuda: $('transporte-ayuda'),
    transporteDetalle: $('transporte-detalle'),
    tramoIda: $('tramo-ida'),
    tramoVuelta: $('tramo-vuelta'),
    mismoLugarCasilla: $('mismo-lugar-casilla'),
    mismoLugar: $('mismo-lugar'),
    pasajeros: $('transporte-pasajeros'),
    pasajerosAyuda: $('transporte-pasajeros-ayuda'),
    pasajerosError: $('transporte-pasajeros-error'),
    transportePrecio: $('transporte-precio'),
    plantillaTramo: $('plantilla-tramo'),
    resumenEntradaEtiqueta: $('resumen-entrada-etiqueta'),
    resumenEntrada: $('resumen-entrada'),
    resumenSalidaFila: $('resumen-salida-fila'),
    resumenSalida: $('resumen-salida'),
    resumenNochesFila: $('resumen-noches-fila'),
    resumenNoches: $('resumen-noches'),
    resumenHabFila: $('resumen-habitaciones-fila'),
    resumenHab: $('resumen-habitaciones'),
    resumenTransporteFila: $('resumen-transporte-fila'),
    resumenTransporte: $('resumen-transporte'),
    desglose: $('desglose'),
    reservar: $('boton-reservar'),
    reservarAyuda: $('reservar-ayuda'),
    estadoFormulario: $('estado-formulario'),
    dialogo: $('dialogo-reglas'),
    dialogoEntradaEtiqueta: $('dialogo-entrada-etiqueta'),
    dialogoEntrada: $('dialogo-entrada'),
    dialogoSalidaFila: $('dialogo-salida-fila'),
    dialogoSalida: $('dialogo-salida'),
    dialogoNochesFila: $('dialogo-noches-fila'),
    dialogoNoches: $('dialogo-noches'),
    dialogoHabFila: $('dialogo-habitaciones-fila'),
    dialogoHab: $('dialogo-habitaciones'),
    dialogoTransporte: $('dialogo-transporte'),
    dialogoPrecio: $('dialogo-precio'),
    mensaje: $('dialogo-mensaje'),
    aceptar: $('acepto-reglas'),
    aceptarError: $('acepto-reglas-error'),
    confirmar: $('boton-confirmar'),
    cancelar: $('boton-cancelar'),
    volver: $('volver-arriba'),
    intro: document.querySelector('.contenedor-reserva > .entradilla'),
    bloqueReglas: $('reglas'),
    confirmacion: $('confirmacion'),
    confirmacionCodigo: $('confirmacion-codigo'),
    confirmacionWhatsapp: $('confirmacion-whatsapp'),
    confirmacionTitulo: $('confirmacion-titulo'),
    confirmacionNombre: $('confirmacion-nombre'),
    confirmacionCorreo: $('confirmacion-correo'),
    confirmacionTelefono: $('confirmacion-telefono'),
    confirmacionTipo: $('confirmacion-tipo'),
    confirmacionEntradaEtiqueta: $('confirmacion-entrada-etiqueta'),
    confirmacionEntrada: $('confirmacion-entrada'),
    confirmacionSalidaFila: $('confirmacion-salida-fila'),
    confirmacionSalida: $('confirmacion-salida'),
    confirmacionNochesFila: $('confirmacion-noches-fila'),
    confirmacionNoches: $('confirmacion-noches'),
    confirmacionHabFila: $('confirmacion-habitaciones-fila'),
    confirmacionHab: $('confirmacion-habitaciones'),
    confirmacionTransporte: $('confirmacion-transporte'),
    confirmacionPrecio: $('confirmacion-precio'),
    confirmacionOfertas: $('confirmacion-ofertas'),
    pasoLlegada: $('paso-llegada'),
    ofertas: $('ofertas')
  };

  if (!el.dias || !el.formulario || !el.dialogo) {
    return;
  }

  const inicio = partes(primerDiaReservable());
  const estado = {
    tipo: 'estancia',   // estancia | pasadia
    mes: { anio: inicio.anio, mes: inicio.mes }, // mes que se está viendo
    entrada: null,
    salida: null,       // en la pasadía, el día siguiente (ocupa un solo día)
    habitaciones: null,
    personas: null,     // cuántas personas son (1 … máximo)
    enviando: false,    // hay un envío en curso: el botón no admite un segundo toque
    aceptado: false,
    foco: null,      // día que recibe el foco del teclado dentro del calendario
    hoyPintado: null // "hoy" con el que se pintó el calendario por última vez
  };

  function esPasadia() {
    return estado.tipo === 'pasadia';
  }

  function seleccionCompleta() {
    return estado.entrada !== null && estado.salida !== null;
  }

  function noches() {
    return seleccionCompleta() ? estado.salida - estado.entrada : 0;
  }

  function radioMarcado(nombre) {
    const r = el.formulario.querySelector('input[name="' + nombre + '"]:checked');
    return r ? r.value : '';
  }

  function anunciar(texto) {
    el.estado.textContent = texto;
  }

  /* Pone un mensaje de error con el prefijo "Error:" para lectores de pantalla
     (a la vista ya lleva el icono "!" y el texto). */
  function escribirError(nodo, texto) {
    nodo.textContent = '';
    if (texto) {
      const prefijo = document.createElement('span');
      prefijo.className = 'solo-lectores';
      prefijo.textContent = T.errorPrefijo;
      nodo.appendChild(prefijo);
      nodo.appendChild(document.createTextNode(texto));
    }
    nodo.hidden = !texto;
  }

  /* ---------- Calendario ---------- */
  const MOTIVOS = { ocupado: T.motivoOcupado, cruza: T.motivoCruza, 'sin-pasadia': T.motivoSinPasadia };

  function pintarCalendario(enfocar) {
    const diaHoy = hoy();
    const primerDia = diaHoy + 1;
    const mesPrimerDia = partes(primerDia);
    const anio = estado.mes.anio;
    const mes = estado.mes.mes;
    const primero = numeroDeDia(anio, mes, 1);
    const ultimo = primero + diasDelMes(anio, mes) - 1;
    const pasadia = esPasadia();
    const eligiendoSalida = !pasadia && estado.entrada !== null && estado.salida === null;
    const limite = eligiendoSalida ? limiteSalida(estado.entrada) : null;
    estado.hoyPintado = diaHoy;

    const tituloMes = fecha(primero, { month: 'long', year: 'numeric' });
    el.titulo.textContent = tituloMes.charAt(0).toUpperCase() + tituloMes.slice(1);
    // No tiene sentido ir a meses anteriores al primer día reservable.
    el.anterior.disabled = anio < mesPrimerDia.anio || (anio === mesPrimerDia.anio && mes <= mesPrimerDia.mes);
    el.siguiente.disabled = false;

    // Un solo día es alcanzable con Tab; las flechas mueven el foco entre días.
    let foco = estado.foco;
    if (foco === null || foco < primero || foco > ultimo || foco < primerDia) {
      const entradaVisible = estado.entrada !== null && estado.entrada >= Math.max(primero, primerDia) &&
        estado.entrada <= ultimo;
      foco = entradaVisible ? estado.entrada : Math.max(primero, primerDia);
    }
    estado.foco = foco;

    const filas = document.createDocumentFragment();
    let fila = null;
    // Siempre 6 semanas (42 celdas): el calendario no cambia de alto al cambiar de mes.
    const desde = primero - columna(primero);
    for (let i = 0; i < 42; i++) {
      if (i % 7 === 0) {
        fila = document.createElement('tr');
        filas.appendChild(fila);
      }
      const dia = desde + i;
      const celda = document.createElement('td');
      fila.appendChild(celda);
      if (dia < primero || dia > ultimo) {
        continue;
      }

      const boton = document.createElement('button');
      boton.type = 'button';
      boton.className = 'dia';
      boton.appendChild(document.createTextNode(String(dia - primero + 1)));
      boton.dataset.dia = String(dia);
      boton.tabIndex = dia === foco ? 0 : -1;

      let etiqueta = textoFecha(dia);
      if (dia === diaHoy) {
        boton.classList.add('es-hoy');
        boton.setAttribute('aria-current', 'date');
        etiqueta += T.etiquetaHoy;
      }

      // Días que no se pueden elegir. Los pasados quedan deshabilitados; los futuros no
      // disponibles siguen enfocables (aria-disabled) para que al pulsarlos se explique por qué.
      let motivo = '';
      if (dia < primerDia) {
        boton.disabled = true;
        etiqueta += T.etiquetaNoDisponible;
      } else if (pasadia) {
        if (!nocheLibre(dia)) { motivo = 'ocupado'; }
        else if (!pasadiaPosible(dia)) { motivo = 'sin-pasadia'; }
      } else if (eligiendoSalida && dia > estado.entrada) {
        if (dia > limite) { motivo = 'cruza'; }
      } else if (!nocheLibre(dia)) {
        motivo = 'ocupado';
      }
      if (motivo) {
        boton.setAttribute('aria-disabled', 'true');
        boton.classList.add(motivo === 'ocupado' ? 'no-disponible' : 'no-elegible');
        boton.dataset.motivo = motivo;
        etiqueta += MOTIVOS[motivo];
      }

      // Quedan menos habitaciones: marca pequeña con número + texto (no depende del color).
      const hab = habitacionesDia(dia);
      if (!pasadia && !motivo && dia >= primerDia && nocheLibre(dia) && hab < TOTAL_HAB) {
        const nota = document.createElement('span');
        nota.className = 'dia-nota';
        nota.setAttribute('aria-hidden', 'true');
        nota.textContent = T.habCorto(hab);
        boton.appendChild(nota);
        etiqueta += T.etiquetaQuedan(hab);
      }

      if (pasadia) {
        if (dia === estado.entrada) {
          boton.classList.add('es-entrada');
          etiqueta += T.etiquetaPasadia;
        }
      } else if (dia === estado.entrada) {
        boton.classList.add('es-entrada');
        etiqueta += T.etiquetaEntrada;
      } else if (dia === estado.salida) {
        boton.classList.add('es-salida');
        etiqueta += T.etiquetaSalida;
      } else if (seleccionCompleta() && dia > estado.entrada && dia < estado.salida) {
        boton.classList.add('en-rango');
        etiqueta += T.etiquetaDentro;
      }
      boton.setAttribute('aria-label', etiqueta);
      celda.appendChild(boton);
    }

    el.dias.textContent = '';
    el.dias.appendChild(filas);
    el.calendario.removeAttribute('aria-busy'); // fuera el esqueleto de carga

    if (enfocar) {
      enfocarDiaActivo();
    }
  }

  function enfocarDiaActivo() {
    const boton = el.dias.querySelector('button[tabindex="0"]');
    if (boton) {
      boton.focus();
    }
  }

  function mostrarErrorCalendario(texto) {
    el.calendario.classList.toggle('con-error', Boolean(texto));
    escribirError(el.calendarioError, texto);
  }

  /* Al pulsar un día no disponible se explica por qué (en vez de no hacer nada). */
  function explicar(dia, motivo) {
    if (motivo === 'cruza') {
      anunciar(T.noPuedeSalir(textoFecha(dia), textoFecha(limiteSalida(estado.entrada))));
    } else if (motivo === 'sin-pasadia') {
      anunciar(T.sinPasadiaEseDia(textoFecha(dia)));
    } else {
      anunciar(T.ocupadoEseDia(textoFecha(dia)));
    }
  }

  /* Estancia: primer clic, entrada; segundo clic, salida (posterior a la entrada y sin
     días ocupados entre medias); tercer clic, selección nueva con ese día como entrada.
     Pasadía: un clic elige el día. */
  function seleccionar(dia) {
    const primerDia = primerDiaReservable();
    if (dia < primerDia) {
      // Pasó la medianoche con la página abierta: se repinta con los días correctos.
      pintarCalendario(true);
      anunciar(T.diaYaNoDisponible(textoFecha(primerDia)));
      return;
    }
    mostrarErrorCalendario('');
    if (esPasadia()) {
      estado.entrada = dia;
      estado.salida = dia + 1;
      anunciar(T.pasadiaElegida(textoFecha(dia)) + ' ' + fraseHorario());
    } else if (estado.entrada === null || estado.salida !== null) {
      estado.entrada = dia;
      estado.salida = null;
      const limite = limiteSalida(dia);
      anunciar(T.entradaElegida(textoFecha(dia), limite - dia <= 31 ? textoFecha(limite) : null));
    } else if (dia > estado.entrada) {
      estado.salida = dia;
      anunciar(T.salidaElegida(textoFecha(dia), textoNoches(estado.salida - estado.entrada)));
    } else {
      estado.entrada = dia;
      anunciar(T.salidaAntes(textoFecha(dia)));
    }
    estado.foco = dia;
    anularAceptacion(); // cambiar las fechas anula la aceptación de las regulaciones
    actualizarTodo();
    pintarCalendario(true);
  }

  /* Vuelve a validar las fechas con el "hoy" actual, por si la página quedó
     abierta pasada la medianoche. Devuelve false si la entrada ya no vale. */
  function comprobarFechas() {
    const primerDia = primerDiaReservable();
    if (estado.entrada !== null && estado.entrada < primerDia) {
      const p = partes(primerDia);
      estado.entrada = null;
      estado.salida = null;
      estado.foco = null;
      estado.mes = { anio: p.anio, mes: p.mes };
      anularAceptacion();
      actualizarTodo();
      pintarCalendario(false);
      mostrarErrorCalendario(T.fechaYaNoDisponible(textoFecha(primerDia)));
      anunciar(esPasadia() ? T.eligeDiaPasadia : T.seleccioneEntrada);
      return false;
    }
    if (estado.hoyPintado !== hoy()) {
      pintarCalendario(el.calendario.contains(document.activeElement));
    }
    return true;
  }

  function cambiarMes(cantidad) {
    const teniaFocoAnterior = document.activeElement === el.anterior;
    estado.mes = sumarMeses(estado.mes, cantidad);
    estado.foco = null;
    pintarCalendario(false);
    // Si "Mes anterior" se deshabilita con el foco encima, el foco no se pierde.
    if (teniaFocoAnterior && el.anterior.disabled) {
      el.siguiente.focus();
    }
  }

  el.dias.addEventListener('click', function (evento) {
    const boton = evento.target.closest('button[data-dia]');
    if (!boton || boton.disabled) {
      return;
    }
    if (boton.getAttribute('aria-disabled') === 'true') {
      explicar(Number(boton.dataset.dia), boton.dataset.motivo);
      return;
    }
    seleccionar(Number(boton.dataset.dia));
  });

  el.dias.addEventListener('keydown', function (evento) {
    const boton = evento.target.closest('button[data-dia]');
    if (!boton) {
      return;
    }
    const actual = Number(boton.dataset.dia);
    let destino;
    switch (evento.key) {
      case 'ArrowLeft': destino = actual - 1; break;
      case 'ArrowRight': destino = actual + 1; break;
      case 'ArrowUp': destino = actual - 7; break;
      case 'ArrowDown': destino = actual + 7; break;
      case 'Home': destino = actual - columna(actual); break;
      case 'End': destino = actual + 6 - columna(actual); break;
      case 'PageUp': destino = mismoDiaEnOtroMes(actual, -1); break;
      case 'PageDown': destino = mismoDiaEnOtroMes(actual, 1); break;
      default: return;
    }
    evento.preventDefault();
    destino = Math.max(destino, primerDiaReservable()); // no se puede ir a hoy ni a días pasados
    const p = partes(destino);
    estado.mes = { anio: p.anio, mes: p.mes };
    estado.foco = destino;
    pintarCalendario(true);
  });

  el.anterior.addEventListener('click', function () { cambiarMes(-1); });
  el.siguiente.addEventListener('click', function () { cambiarMes(1); });

  el.borrar.addEventListener('click', function () {
    estado.entrada = null;
    estado.salida = null;
    estado.foco = null;
    anularAceptacion();
    mostrarErrorCalendario('');
    actualizarTodo();
    pintarCalendario(false);
    anunciar(T.fechasBorradas + ' ' + (esPasadia() ? T.eligeDiaPasadia : T.seleccioneEntrada));
    // "Borrar fechas" queda deshabilitado: el foco pasa al calendario.
    enfocarDiaActivo();
  });

  // Al volver a la pestaña (quizá al día siguiente) se actualizan los días disponibles.
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') {
      comprobarFechas();
    }
  });

  /* ---------- Tipo de reserva: estancia o pasadía ---------- */
  function cambiarTipo(tipo) {
    estado.tipo = tipo;
    estado.entrada = null;
    estado.salida = null;
    estado.foco = null;
    const pasadia = esPasadia();
    // En la pasadía, si el mes visible no tiene ningún día con pasadía, se salta al primero que haya.
    if (pasadia) {
      const desde = primerDiaReservable();
      for (let d = desde; d < desde + 400; d++) {
        if (pasadiaPosible(d)) {
          const p = partes(d);
          const mesVisible = numeroDeDia(estado.mes.anio, estado.mes.mes, 1);
          const finVisible = mesVisible + diasDelMes(estado.mes.anio, estado.mes.mes) - 1;
          let hayEnVisible = false;
          for (let v = Math.max(mesVisible, desde); v <= finVisible; v++) {
            if (pasadiaPosible(v)) { hayEnVisible = true; break; }
          }
          if (!hayEnVisible) { estado.mes = { anio: p.anio, mes: p.mes }; }
          break;
        }
      }
    }
    el.fechasTitulo.textContent = pasadia ? T.diaPasadia : T.fechas;
    el.fechasAyuda.textContent = pasadia ? T.ayudaPasadia + ' ' + fraseHorario() : T.ayudaFechas;
    el.leyendaExtremo.textContent = pasadia ? T.leyendaDiaElegido : T.leyendaExtremo;
    el.leyendaRango.hidden = pasadia;
    el.leyendaPocas.hidden = pasadia;
    el.seleccionEntradaEtiqueta.textContent = pasadia ? T.dia : T.entrada;
    el.seleccionSalidaFila.hidden = pasadia;
    el.reservarAyuda.textContent = pasadia ? T.continuarDia : T.continuarFechas;
    rellenarPersonas();
    anularAceptacion();
    mostrarErrorCalendario('');
    actualizarTodo();
    pintarCalendario(false);
    anunciar(pasadia ? T.eligeDiaPasadia : T.seleccioneEntrada);
  }

  if (el.grupoTipo) {
    el.grupoTipo.hidden = !pasadiaActiva();
    el.grupoTipo.addEventListener('change', function (evento) {
      if (evento.target.name === 'tipo') {
        cambiarTipo(evento.target.value === 'pasadia' ? 'pasadia' : 'estancia');
      }
    });
  }

  /* ---------- Personas ----------
     De 1 al máximo de la casa (6). En la pasadía, el máximo que fije el dueño; mientras no lo
     fije se usa el de la casa y se dice que se confirma. */
  function maxPersonas() {
    if (esPasadia() && precioValido(CONFIG.pasadia.maxPersonas)) { return CONFIG.pasadia.maxPersonas; }
    return CONFIG.maxHuespedes || 6;
  }

  const textoPersonas = T.personas;

  /* Horario de la pasadía tal como lo escribe el dueño, en español («de 10:00 a 18:00»). En inglés y
     francés se rehace con sus dos horas; si no tiene exactamente dos, queda «a confirmar» (null). */
  function horarioPasadia() {
    const h = CONFIG.pasadia.horario;
    if (!h || IDIOMA === 'es') { return h || null; }
    const horas = h.match(/\b\d{1,2}:\d{2}\b/g);
    return horas && horas.length === 2
      ? T.horarioDeA(textoHora(horas[0].padStart(5, '0')), textoHora(horas[1].padStart(5, '0'))) : null;
  }

  /* Para terminar frase: «6:00 p.m.» + «.» no debe quedar «p.m..». */
  function sinPuntoFinal(texto) {
    return texto && texto.replace(/\.$/, '');
  }

  function fraseHorario() {
    const h = horarioPasadia();
    return h ? T.horario(sinPuntoFinal(h)) : T.horarioAConfirmar;
  }

  function rellenarPersonas() {
    if (!el.personas) { return; }
    const max = maxPersonas();
    el.personas.textContent = '';
    const vacia = document.createElement('option');
    vacia.value = '';
    vacia.textContent = T.eligeCuantas;
    el.personas.appendChild(vacia);
    for (let i = 1; i <= max; i++) {
      const opcion = document.createElement('option');
      opcion.value = String(i);
      opcion.textContent = textoPersonas(i);
      el.personas.appendChild(opcion);
    }
    if (estado.personas !== null && estado.personas > max) { estado.personas = null; }
    el.personas.value = estado.personas !== null ? String(estado.personas) : '';
    el.personasAyuda.textContent = !esPasadia() ? T.casaAdmite(max)
      : (precioValido(CONFIG.pasadia.maxPersonas) ? T.pasadiaAdmite(max) : T.siSonMas(max));
  }

  function proponerPasajeros() {
    if (!el.pasajeros || pasajerosEditados || !estado.personas) { return; }
    if (estado.personas <= (CONFIG.transporte.plazas || 7)) { el.pasajeros.value = String(estado.personas); }
  }

  if (el.personas) {
    el.personas.addEventListener('change', function () {
      estado.personas = el.personas.value ? Number(el.personas.value) : null;
      marcarError(el.personas, el.personasError, '');
      proponerPasajeros();
      anularAceptacion();
      actualizarResumen();
    });
  }

  /* ---------- Habitaciones ----------
     Se ofrecen de 1 al total. Solo se pueden elegir las que estén libres en TODAS las
     noches elegidas y tengan precio fijado; las demás dicen por qué no. Las opciones se
     crean una sola vez y luego solo se actualizan (así no se pierde el foco). */
  const opcionesHab = [];
  for (let k = 1; k <= TOTAL_HAB; k++) {
    const label = document.createElement('label');
    label.className = 'eleccion';
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'habitaciones';
    input.value = String(k);
    input.id = 'habitaciones-' + k;
    const texto = document.createElement('span');
    texto.className = 'eleccion-texto';
    const nombre = document.createElement('strong');
    nombre.textContent = textoHabitaciones(k);
    const detalle = document.createElement('span');
    texto.appendChild(nombre);
    texto.appendChild(detalle);
    label.appendChild(input);
    label.appendChild(texto);
    el.habOpciones.appendChild(label);
    opcionesHab.push({ k: k, label: label, input: input, detalle: detalle });
  }

  function maxHabitaciones() {
    if (esPasadia() || !seleccionCompleta()) {
      return null;
    }
    let max = TOTAL_HAB;
    for (let d = estado.entrada; d < estado.salida; d++) {
      max = Math.min(max, habitacionesDia(d));
    }
    return max;
  }

  function actualizarHabitaciones() {
    el.grupoHab.hidden = esPasadia();
    const max = maxHabitaciones();
    const n = noches();
    const validas = [];
    opcionesHab.forEach(function (o) {
      const precio = precioHabitaciones(o.k);
      let vale = false;
      let detalle;
      if (max === null) {
        detalle = precio !== null ? T.cada24h(usd(precio)) : T.precioConsultar;
      } else if (o.k > max) {
        detalle = T.noHayTantas;
      } else if (precio === null) {
        detalle = T.precioConsultar;
      } else {
        vale = true;
        detalle = T.precioOpcion(usd(precio), usd(precio * n), textoNoches(n));
      }
      o.input.disabled = !vale;
      o.label.classList.toggle('eleccion-inactiva', !vale);
      o.detalle.textContent = detalle;
      if (vale) { validas.push(o.k); }
    });
    if (estado.habitaciones !== null && validas.indexOf(estado.habitaciones) === -1) {
      estado.habitaciones = null;
    }
    if (estado.habitaciones === null && validas.length === 1) {
      estado.habitaciones = validas[0]; // solo hay una opción posible: se elige sola
    }
    opcionesHab.forEach(function (o) { o.input.checked = o.k === estado.habitaciones; });

    if (max === null) {
      el.habAyuda.textContent = T.ayudaHabitaciones;
    } else {
      el.habAyuda.textContent = (max < TOTAL_HAB ? T.quedanHab(max) : T.todasLibres(TOTAL_HAB)) + ' ' + T.eligeCuantasUsara;
    }
    if (max !== null && !validas.length) {
      escribirError(el.habError, T.sinOpcionEnLinea);
    } else if (estado.habitaciones !== null || max === null) {
      escribirError(el.habError, '');
    }
  }

  el.habOpciones.addEventListener('change', function (evento) {
    if (evento.target.name === 'habitaciones') {
      estado.habitaciones = Number(evento.target.value);
      escribirError(el.habError, '');
      anularAceptacion();
      actualizarResumen();
    }
  });

  /* ---------- Transporte ----------
     Opcional y paso a paso: ¿lo necesita? → trayecto → dónde (aeropuerto, dirección
     exacta o solo la provincia) → día y hora → pasajeros. El precio es por trayecto y
     sale de la configuración; si no está fijado, «a confirmar». */
  const TRAYECTOS = { ambos: T.trayectoAmbos, ida: T.trayectoIda, vuelta: T.trayectoVuelta };
  const tramos = {};
  let pasajerosEditados = false;   // el cliente eligió los pasajeros a mano: ya no se proponen
  // Hora propuesta para recoger y para salir. [PENDIENTE: confirmar con el dueño las horas por defecto]
  const HORA_POR_DEFECTO = { ida: '09:00', vuelta: '09:00' };

  /* '09:00' → '9:00 a. m.' (es), '9:00 a.m.' (en), '9 h 00' (fr). */
  function textoHora(valor) {
    const m = /^(\d{2}):(\d{2})$/.exec(valor || '');
    return m ? T.hora(Number(m[1]), m[2]) : '';
  }

  /* Medias horas de 06:00 a 22:00: el valor en 24 h ('09:00'), el texto en 12 h ('9:00 a. m.'). */
  function rellenarHoras(select, porDefecto) {
    for (let minutos = 6 * 60; minutos <= 22 * 60; minutos += 30) {
      const valor = dos(Math.floor(minutos / 60)) + ':' + dos(minutos % 60);
      const opcion = document.createElement('option');
      opcion.value = valor;
      opcion.textContent = textoHora(valor);
      select.appendChild(opcion);
    }
    select.value = porDefecto;
  }

  /* "sábado, 19 de diciembre de 2026" bajo el campo de fecha. */
  function escribirFechaEnPalabras(t) {
    const dia = deISO(t.fecha.value);
    t.fechaPalabras.textContent = isNaN(dia) ? '' : textoFecha(dia);
  }

  function crearTramo(clave, contenedor) {
    const copia = el.plantillaTramo.content.cloneNode(true);
    copia.querySelectorAll('[id], [for], [aria-describedby], [name]').forEach(function (nodo) {
      ['id', 'for', 'aria-describedby', 'name'].forEach(function (atributo) {
        const valor = nodo.getAttribute(atributo);
        if (valor && valor.indexOf('TRAMO') > -1) {
          nodo.setAttribute(atributo, valor.split('TRAMO').join(clave));
        }
      });
    });
    const raiz = copia.querySelector('.tramo');
    raiz.setAttribute('data-tramo', clave);
    contenedor.appendChild(copia);

    const provincia = $(clave + '-provincia');
    const vacia = document.createElement('option');
    vacia.value = '';
    vacia.textContent = T.eligeProvinciaOpcion;
    provincia.appendChild(vacia);
    (CONFIG.transporte.provincias || []).forEach(function (nombre) {
      const opcion = document.createElement('option');
      opcion.value = nombre;
      opcion.textContent = nombre;
      provincia.appendChild(opcion);
    });

    const t = {
      clave: clave,
      raiz: raiz,
      titulo: raiz.querySelector('.tramo-titulo'),
      lugarCaja: raiz.querySelector('.tramo-lugar'),
      lugarError: $(clave + '-lugar-error'),
      vuelo: $(clave + '-vuelo'),
      provincia: provincia,
      provinciaError: $(clave + '-provincia-error'),
      municipio: $(clave + '-municipio'),
      municipioEtiqueta: $(clave + '-municipio-etiqueta'),
      municipioError: $(clave + '-municipio-error'),
      direccion: $(clave + '-direccion'),
      direccionError: $(clave + '-direccion-error'),
      entre: $(clave + '-entre'),
      referencia: $(clave + '-referencia'),
      mapa: $(clave + '-mapa'),
      mapaError: $(clave + '-mapa-error'),
      verMapa: $(clave + '-ver-mapa'),
      pregunta: raiz.querySelector('.cuando-pregunta'),
      fecha: $(clave + '-fecha'),
      fechaPalabras: $(clave + '-fecha-palabras'),
      fechaError: $(clave + '-fecha-error'),
      hora: $(clave + '-hora'),
      horaError: $(clave + '-hora-error'),
      fechaEditada: false
    };
    rellenarHoras(t.hora, HORA_POR_DEFECTO[clave]);
    t.fecha.addEventListener('input', function () {
      t.fechaEditada = true;
      escribirFechaEnPalabras(t);
    });
    return t;
  }

  /* Deja el transporte como al principio (sin pedirlo). Se usa cuando el dueño no lo ofrece
     para las fechas elegidas: así ningún dato suyo se queda escondido en el formulario. */
  function limpiarTransporte() {
    marcarRadio('transporte', 'no');
    marcarRadio('trayecto', 'ambos');
    el.mismoLugar.checked = true;
    [tramos.ida, tramos.vuelta].forEach(function (t) {
      t.raiz.querySelectorAll('input[type="radio"]').forEach(function (r) { r.checked = false; });
      [t.vuelo, t.municipio, t.direccion, t.entre, t.referencia, t.mapa, t.fecha].forEach(function (c) {
        c.value = '';
        marcarError(c, null, '');
      });
      t.provincia.value = '';
      marcarError(t.provincia, t.provinciaError, '');
      t.hora.value = HORA_POR_DEFECTO[t.clave];
      marcarError(t.hora, t.horaError, '');
      escribirError(t.lugarError, '');
      t.fechaEditada = false;
      t.fechaPalabras.textContent = '';
    });
    el.pasajeros.value = '';
    pasajerosEditados = false;
    marcarError(el.pasajeros, el.pasajerosError, '');
    el.grupoTransporte.hidden = true;
  }

  function lugarDe(t) {
    const r = t.raiz.querySelector('input[name="' + t.clave + '-lugar"]:checked');
    return r ? r.value : '';
  }

  function trayecto() {
    return radioMarcado('trayecto') || 'ambos';
  }

  function quiereTransporte() {
    return transporteActivo() && radioMarcado('transporte') === 'si';
  }

  function mismoLugar() {
    return trayecto() === 'ambos' && el.mismoLugar.checked;
  }

  /* Muestra en cada tramo solo los campos del lugar elegido. */
  function actualizarTramo(t, conLugar) {
    const lugar = lugarDe(t);
    t.lugarCaja.hidden = !conLugar;
    t.raiz.querySelectorAll('[data-si]').forEach(function (campo) {
      campo.hidden = !conLugar || campo.getAttribute('data-si').split(' ').indexOf(lugar) === -1;
    });
    t.municipioEtiqueta.textContent = T.municipio;
    if (lugar === 'provincia') {
      const opcional = document.createElement('span');
      opcional.className = 'opcional';
      opcional.textContent = ' ' + T.opcional;
      t.municipioEtiqueta.appendChild(opcional);
    }
    actualizarEnlaceMapa(t);
  }

  /* «Comprobar la dirección en el mapa»: enlace que abre la búsqueda en otra pestaña,
     solo si el cliente lo pulsa (no se carga ningún mapa ni script externo). */
  function actualizarEnlaceMapa(t) {
    const partesDireccion = [t.direccion.value.trim(), t.municipio.value.trim(), t.provincia.value, 'Cuba'];
    const util = lugarDe(t) === 'direccion' && t.direccion.value.trim().length >= 3;
    t.verMapa.hidden = !util;
    if (util) {
      t.verMapa.href = 'https://www.google.com/maps/search/?api=1&query=' +
        encodeURIComponent(partesDireccion.filter(Boolean).join(', '));
    }
  }

  /* Días posibles de cada tramo, dentro de la estancia: la llegada, el día de entrada; el
     regreso, entre la entrada y la salida (en la pasadía, su único día). */
  function limitesTramo(t) {
    if (!seleccionCompleta()) { return null; }
    const ultimo = esPasadia() ? estado.entrada : estado.salida;
    return t.clave === 'ida' ? { min: estado.entrada, max: estado.entrada } : { min: estado.entrada, max: ultimo };
  }

  /* Propone el día de cada tramo (llegada = entrada; regreso = salida) y lo limita a la
     estancia. Solo se vuelve a proponer cuando cambia la ESTANCIA: lo que el cliente escribió
     nunca se cambia a escondidas (si queda fuera, el error lo explica junto al campo). */
  function ponerFechasTransporte() {
    [tramos.ida, tramos.vuelta].forEach(function (t) {
      const lim = limitesTramo(t);
      if (!lim) {
        t.fecha.min = aISO(primerDiaReservable());
        t.fecha.removeAttribute('max');
        t.estancia = null;
        escribirFechaEnPalabras(t);
        return;
      }
      t.fecha.min = aISO(lim.min);
      t.fecha.max = aISO(lim.max);
      const estancia = lim.min + '-' + lim.max;
      const actual = deISO(t.fecha.value);
      const cambioEstancia = t.estancia !== estancia;
      t.estancia = estancia;
      if (!t.fechaEditada || isNaN(actual) || (cambioEstancia && (actual < lim.min || actual > lim.max))) {
        t.fecha.value = aISO(t.clave === 'ida' ? lim.min : lim.max);
        t.fechaEditada = false;
      }
      escribirFechaEnPalabras(t);
    });
  }

  /* "el 19 de diciembre" o "entre el 19 y el 21 de diciembre": para los mensajes de error. */
  function textoLimites(lim) {
    if (lim.min === lim.max) { return T.elDia(textoFechaSinSemana(lim.min)); }
    const a = partes(lim.min);
    const b = partes(lim.max);
    return a.mes === b.mes && a.anio === b.anio
      ? T.entreDiasMes(a.dia, b.dia, fecha(lim.max, { month: 'long' }))
      : T.entreFechas(textoFechaSinSemana(lim.min), textoFechaSinSemana(lim.max));
  }

  function precioLugar(t) {
    const lugar = lugarDe(t);
    if (lugar === 'aeropuerto') {
      return precioValido(CONFIG.transporte.precioAeropuerto);
    }
    if ((lugar === 'direccion' || lugar === 'provincia') && t.provincia.value) {
      return precioValido(CONFIG.transporte.preciosPorProvincia[t.provincia.value]);
    }
    return null;
  }

  /* Tramos pedidos y precio (null si alguno no tiene precio fijado o falta elegir el lugar). */
  function calcularTransporte() {
    if (!quiereTransporte()) {
      return null;
    }
    const tipo = trayecto();
    const lista = [];
    if (tipo !== 'vuelta') { lista.push({ clave: 'ida', datos: tramos.ida, lugar: tramos.ida }); }
    if (tipo !== 'ida') { lista.push({ clave: 'vuelta', datos: tramos.vuelta, lugar: mismoLugar() ? tramos.ida : tramos.vuelta }); }
    const precios = lista.map(function (x) { return precioLugar(x.lugar); });
    const conocido = precios.every(function (p) { return p !== null; });
    return {
      trayecto: tipo,
      tramos: lista,
      pasajeros: Number(el.pasajeros.value) || null,
      precio: conocido ? precios.reduce(function (a, b) { return a + b; }, 0) : null
    };
  }

  function textoLugar(t) {
    const lugar = lugarDe(t);
    if (lugar === 'aeropuerto') {
      return T.aeropuerto + (t.vuelo.value.trim() ? T.conVuelo(t.vuelo.value.trim()) : '');
    }
    if (lugar === 'direccion') {
      return [t.direccion.value.trim(), t.entre.value.trim() ? T.entreCalles(t.entre.value.trim()) : '',
        t.municipio.value.trim(), t.provincia.value].filter(Boolean).join(', ') || T.direccionIncompleta;
    }
    if (lugar === 'provincia') {
      return (t.municipio.value.trim() ? t.municipio.value.trim() + ', ' : '') +
        (t.provincia.value || T.provinciaSinElegir) + T.direccionPorWhatsapp;
    }
    return T.lugarSinElegir;
  }

  function textoCuando(t) {
    const dia = deISO(t.fecha.value);
    return (isNaN(dia) ? T.diaSinElegir : textoFechaCorta(dia)) + (t.hora.value ? ', ' + textoHora(t.hora.value) : '');
  }

  /* Texto completo para el diálogo y la confirmación. */
  function textoTransporte() {
    const tr = calcularTransporte();
    if (!tr) {
      return T.no;
    }
    const partesTexto = tr.tramos.map(function (x) {
      if (x.clave === 'ida') {
        return T.llegadaRecogemos(textoLugar(x.datos), textoCuando(x.datos));
      }
      return T.regresoLlevamos(mismoLugar() ? T.alMismoLugar : T.aLugar(textoLugar(x.datos)), textoCuando(x.datos));
    });
    partesTexto.push((tr.pasajeros ? T.pasajeros(tr.pasajeros) : T.pasajerosSinIndicar) +
      '. ' + T.precioTransporte(tr.precio !== null ? usd(tr.precio) : T.aConfirmar));
    return partesTexto.join('. ') + '.';
  }

  function actualizarTransporte() {
    el.grupoTransporte.hidden = !transporteActivo();
    if (!transporteActivo()) {
      return;
    }
    const si = quiereTransporte();
    el.transporteDetalle.hidden = !si;
    const tipo = trayecto();
    const conIda = tipo !== 'vuelta';
    const conVuelta = tipo !== 'ida';
    const mismo = mismoLugar();
    el.tramoIda.hidden = !conIda;
    el.tramoVuelta.hidden = !conVuelta;
    el.mismoLugarCasilla.hidden = !(conIda && conVuelta);
    tramos.ida.titulo.textContent = T.tituloIda;
    tramos.vuelta.titulo.textContent = mismo ? T.tituloVueltaMismo : T.tituloVuelta;
    tramos.ida.pregunta.textContent = T.preguntaIda;
    tramos.vuelta.pregunta.textContent = T.preguntaVuelta;
    actualizarTramo(tramos.ida, true);
    actualizarTramo(tramos.vuelta, !mismo);
    ponerFechasTransporte();
    const tr = calcularTransporte();
    if (!tr) {
      el.transportePrecio.textContent = '';
      return;
    }
    const viajes = tr.tramos.length;
    el.transportePrecio.textContent = tr.precio !== null
      ? T.precioTransporteTotal(usd(tr.precio), viajes === 2)
      : T.precioTransporteAConfirmar;
  }

  function prepararTransporte() {
    if (!el.plantillaTramo || !el.grupoTransporte) {
      return;
    }
    tramos.ida = crearTramo('ida', el.tramoIda);
    tramos.vuelta = crearTramo('vuelta', el.tramoVuelta);
    const plazas = CONFIG.transporte.plazas || 7;
    // El vehículo lo escribe el dueño en español: en inglés y francés se dice con el texto de la página.
    el.transporteAyuda.textContent = T.ayudaTransporte((IDIOMA === 'es' && CONFIG.transporte.vehiculo) || T.autoConChofer);
    el.pasajerosAyuda.textContent = T.autoPlazas(plazas);
    const vacia = document.createElement('option');
    vacia.value = '';
    vacia.textContent = T.eligeCuantos;
    el.pasajeros.appendChild(vacia);
    for (let i = 1; i <= plazas; i++) {
      const opcion = document.createElement('option');
      opcion.value = String(i);
      opcion.textContent = T.pasajeros(i);
      el.pasajeros.appendChild(opcion);
    }
    el.pasajeros.addEventListener('change', function () { pasajerosEditados = Boolean(el.pasajeros.value); });
    function alCambiar(evento) {
      // Al corregir un campo con error, el error desaparece.
      const objetivo = evento.target;
      if (objetivo.getAttribute && objetivo.getAttribute('aria-invalid') === 'true') {
        marcarError(objetivo, null, '');
      }
      if (objetivo.name && /-lugar$/.test(objetivo.name)) {
        escribirError($(objetivo.name + '-error'), '');
      }
      if (objetivo.name === 'transporte' && objetivo.value === 'si') { proponerPasajeros(); }
      anularAceptacion();
      actualizarTransporte();
      actualizarResumen();
    }
    el.grupoTransporte.addEventListener('change', alCambiar);
    el.grupoTransporte.addEventListener('input', function (evento) {
      const t = evento.target.closest('.tramo') ? tramos[evento.target.closest('.tramo').getAttribute('data-tramo')] : null;
      if (t) { actualizarEnlaceMapa(t); }
      if (evento.target.getAttribute('aria-invalid') === 'true') { marcarError(evento.target, null, ''); }
    });
  }

  /* Marca o limpia el error de un campo (borde + mensaje con "Error:" para lectores). */
  function marcarError(campo, nodo, texto) {
    const nodoError = nodo || $(campo.id + '-error');
    if (nodoError) { escribirError(nodoError, texto); }
    if (texto) {
      campo.setAttribute('aria-invalid', 'true');
      if (nodoError && (campo.getAttribute('aria-describedby') || '').indexOf(nodoError.id) === -1) {
        campo.setAttribute('aria-describedby', ((campo.getAttribute('aria-describedby') || '') + ' ' + nodoError.id).trim());
      }
    } else {
      campo.removeAttribute('aria-invalid');
    }
  }

  const RE_URL = /^https?:\/\/[^\s/$.?#].[^\s]*$/i;

  /* Valida el transporte. Cada problema se marca junto a su campo y se anota con
     anotar(campo, texto) para el resumen de errores. Devuelve el primer campo con error. */
  function validarTransporte(anotar) {
    if (!quiereTransporte()) {
      return null;
    }
    let primero = null;
    let prefijo = '';
    function fallo(campo, nodo, texto) {
      marcarError(campo, nodo, texto);
      if (anotar) { anotar(campo, prefijo + texto); }
      if (!primero) { primero = campo; }
    }
    const tipo = trayecto();
    const lista = [];
    if (tipo !== 'vuelta') { lista.push({ t: tramos.ida, conLugar: true }); }
    if (tipo !== 'ida') { lista.push({ t: tramos.vuelta, conLugar: !mismoLugar() }); }
    const minimo = primerDiaReservable();
    lista.forEach(function (x) {
      const t = x.t;
      prefijo = t === tramos.ida ? T.prefijoIda : T.prefijoVuelta;
      if (x.conLugar) {
        const lugar = lugarDe(t);
        if (!lugar) {
          const texto = x.t === tramos.ida ? T.eligeDondeRecogemos : T.eligeAdondeLlevamos;
          escribirError(t.lugarError, texto);
          const opcion = t.raiz.querySelector('input[name="' + t.clave + '-lugar"]');
          if (anotar) { anotar(opcion, prefijo + texto); }
          if (!primero) { primero = opcion; }
        } else {
          escribirError(t.lugarError, '');
        }
        if (lugar === 'direccion' || lugar === 'provincia') {
          if (!t.provincia.value) { fallo(t.provincia, t.provinciaError, T.eligeProvincia); }
        }
        if (lugar === 'direccion') {
          if (t.municipio.value.trim().length < 2) { fallo(t.municipio, t.municipioError, T.escribaMunicipio); }
          if (t.direccion.value.trim().length < 3) { fallo(t.direccion, t.direccionError, T.escribaDireccion); }
          const mapa = t.mapa.value.trim();
          if (mapa && !RE_URL.test(mapa)) {
            fallo(t.mapa, t.mapaError, T.enlaceMapaMal);
          }
        }
      }
      // El día tiene que caer dentro de la estancia (la llegada, el día de entrada).
      const dia = deISO(t.fecha.value);
      const lim = limitesTramo(t);
      if (isNaN(dia)) {
        fallo(t.fecha, t.fechaError, lim ? (lim.min === lim.max ? T.eligeElDia : T.eligeUnDia)(textoLimites(lim)) : T.eligeDia);
      } else if (dia < minimo) {
        fallo(t.fecha, t.fechaError, T.diaMasTemprano(textoFecha(minimo)));
      } else if (lim && (dia < lim.min || dia > lim.max)) {
        fallo(t.fecha, t.fechaError, lim.min === lim.max
          ? T.llegadaEsEntrada(textoLimites(lim))
          : T.eligeDiaEstancia(textoLimites(lim)));
      }
      if (!t.hora.value) { fallo(t.hora, t.horaError, T.eligeHora); }
    });
    prefijo = T.prefijoTransporte;
    if (!el.pasajeros.value) { fallo(el.pasajeros, el.pasajerosError, T.indiquePasajeros(CONFIG.transporte.plazas || 7)); }
    return primero;
  }

  /* ---------- Precio total ---------- */
  function calcularPrecio() {
    if (!seleccionCompleta()) {
      return null;
    }
    const lineas = [];
    if (esPasadia()) {
      lineas.push({ concepto: T.conceptoPasadia(textoFechaCorta(estado.entrada)), valor: precioValido(CONFIG.pasadia.precio) });
    } else {
      const n = noches();
      const k = estado.habitaciones;
      const precio = k ? precioHabitaciones(k) : null;
      lineas.push({
        concepto: T.conceptoAlojamiento(textoNoches(n)) + (k && precio !== null ? ' × ' + usd(precio) + ' (' + textoHabitaciones(k) + ')' : ''),
        // undefined: todavía no eligió las habitaciones; null: precio sin fijar
        valor: !k ? undefined : (precio === null ? null : precio * n)
      });
    }
    const tr = calcularTransporte();
    if (tr) {
      lineas.push({ concepto: T.conceptoTransporte(TRAYECTOS[tr.trayecto].toLowerCase()), valor: tr.precio });
    }
    let total = 0;
    let faltan = 0;
    lineas.forEach(function (l) {
      if (typeof l.valor === 'number') { total += l.valor; } else { faltan += 1; }
    });
    // El anticipo es solo de la casa: el transporte se cobra aparte.
    const casa = typeof lineas[0].valor === 'number' ? lineas[0].valor : 0;
    return { lineas: lineas, total: total, faltan: faltan, anticipo: Math.round(casa * CONFIG.porcentajeDeposito) / 100 };
  }

  function filaDesglose(dl, concepto, valor, clase) {
    const div = document.createElement('div');
    if (clase) { div.className = clase; }
    const dt = document.createElement('dt');
    dt.textContent = concepto;
    const dd = document.createElement('dd');
    dd.textContent = valor;
    div.appendChild(dt);
    div.appendChild(dd);
    dl.appendChild(div);
  }

  function pintarDesglose() {
    el.desglose.textContent = '';
    const c = calcularPrecio();
    if (!c) {
      const p = document.createElement('p');
      p.className = 'desglose-vacio';
      p.textContent = esPasadia()
        ? T.eligeDiaPrecio(precioValido(CONFIG.pasadia.precio) ? usd(CONFIG.pasadia.precio) : T.precioAConfirmar)
        : T.eligeFechasPrecio;
      el.desglose.appendChild(p);
      if (!esPasadia()) {
        const ul = document.createElement('ul');
        ul.className = 'desglose-tarifas';
        for (let k = 1; k <= TOTAL_HAB; k++) {
          const precio = precioHabitaciones(k);
          if (precio === null) { continue; }
          const li = document.createElement('li');
          li.textContent = textoHabitaciones(k) + T.dosPuntos + T.cada24h(usd(precio));
          ul.appendChild(li);
        }
        el.desglose.appendChild(ul);
      }
      return;
    }
    const dl = document.createElement('dl');
    c.lineas.forEach(function (l) {
      filaDesglose(dl, l.concepto, l.valor === undefined ? T.eligeHabitaciones : (l.valor === null ? T.AConfirmar : usd(l.valor)));
    });
    filaDesglose(dl, c.faltan ? T.totalSinConfirmar : T.total, c.total > 0 ? usd(c.total) : '—', 'desglose-total');
    if (c.anticipo > 0) {
      filaDesglose(dl, T.anticipoDe(CONFIG.porcentajeDeposito), usd(c.anticipo), 'desglose-anticipo');
    }
    el.desglose.appendChild(dl);
    if (c.faltan && c.lineas.some(function (l) { return l.valor === null; })) {
      const nota = document.createElement('p');
      nota.className = 'precio-nota';
      nota.textContent = T.notaAConfirmar;
      el.desglose.appendChild(nota);
    }
  }

  /* Precio en una frase, para el diálogo y la confirmación. */
  function textoPrecio() {
    const c = calcularPrecio();
    return c ? frasePrecio(c.total, c.faltan > 0, c.anticipo) : frasePrecio(0);
  }

  function frasePrecio(total, faltan, anticipo) {
    if (!(total > 0)) {
      return T.precioAConfirmarWhatsapp;
    }
    return usd(total) + (faltan ? T.masAConfirmar : '') + '.' +
      (anticipo > 0 ? ' ' + T.anticipo(usd(anticipo), CONFIG.porcentajeDeposito) : '');
  }

  /* ---------- Resumen ---------- */
  function textoEntrada() {
    if (estado.entrada === null) { return T.sinSeleccionar; }
    if (esPasadia()) {
      return textoFecha(estado.entrada) + (horarioPasadia() ? ', ' + horarioPasadia() : T.horarioAConfirmarCorto);
    }
    return textoFecha(estado.entrada) + ', 10:00';
  }

  function textoSalida() {
    return estado.salida !== null && !esPasadia() ? textoFecha(estado.salida) + ', 10:00' : T.sinSeleccionar;
  }

  function actualizarResumen() {
    const pasadia = esPasadia();
    const cantidad = noches();

    el.seleccionEntrada.textContent = textoEntrada();
    el.seleccionSalida.textContent = textoSalida();
    el.resumenEntradaEtiqueta.textContent = pasadia ? T.diaPasadia : T.entrada;
    el.resumenEntrada.textContent = textoEntrada();
    el.resumenSalidaFila.hidden = pasadia;
    el.resumenSalida.textContent = textoSalida();
    el.resumenNochesFila.hidden = pasadia;
    el.resumenNoches.textContent = cantidad && !pasadia ? String(cantidad) : '—';
    el.resumenHabFila.hidden = pasadia;
    el.resumenHab.textContent = estado.habitaciones ? textoHabitaciones(estado.habitaciones) : T.sinElegir;
    if (el.resumenPersonas) { el.resumenPersonas.textContent = estado.personas ? textoPersonas(estado.personas) : T.sinElegir; }
    const tr = calcularTransporte();
    el.resumenTransporteFila.hidden = !tr;
    if (tr) {
      el.resumenTransporte.textContent = TRAYECTOS[tr.trayecto] +
        (tr.pasajeros ? ' · ' + T.pasajeros(tr.pasajeros) : '');
    }
    pintarDesglose();

    // «Reservar» nunca se deshabilita: al pulsarlo, el resumen de errores dice qué falta (fechas incluidas).
    const completa = seleccionCompleta();
    el.reservarAyuda.hidden = completa;
    if (completa) {
      el.reservar.removeAttribute('aria-describedby');
    } else {
      el.reservar.setAttribute('aria-describedby', 'reservar-ayuda');
    }
    el.borrar.disabled = estado.entrada === null;
    guardarBorrador();
  }

  /* Quita del formulario lo que el dueño no ofrece para estas fechas y borra sus datos,
     para que nunca se envíen (también los que el navegador repone al volver con «Atrás»). */
  let aplicandoServicios = false;
  function aplicarServicios() {
    if (aplicandoServicios) { return; }
    aplicandoServicios = true;
    try {
      const raiz = document.documentElement;
      const hayPasadia = pasadiaActiva();
      if (hayPasadia) { raiz.removeAttribute('data-pasadia'); } else { raiz.setAttribute('data-pasadia', 'off'); }
      if (el.grupoTipo) { el.grupoTipo.hidden = !hayPasadia; }
      if (!hayPasadia && esPasadia()) {
        marcarRadio('tipo', 'estancia');
        cambiarTipo('estancia');
        anunciar(T.pasadiaYaNo);
      }
      const hayTransporte = transporteActivo();
      if (hayTransporte) { raiz.removeAttribute('data-transporte'); } else { raiz.setAttribute('data-transporte', 'off'); }
      if (!hayTransporte && tramos.ida) {
        const loPedia = radioMarcado('transporte') === 'si';
        limpiarTransporte();
        if (loPedia) {
          anunciar(T.transporteQuitado);
        }
      }
    } finally {
      aplicandoServicios = false;
    }
  }

  function marcarRadio(nombre, valor) {
    el.formulario.querySelectorAll('input[name="' + nombre + '"]').forEach(function (r) { r.checked = r.value === valor; });
  }

  function actualizarTodo() {
    aplicarServicios();
    actualizarHabitaciones();
    if (tramos.ida) { actualizarTransporte(); }
    actualizarResumen();
  }

  /* ---------- Datos del cliente ----------
     Se recortan los espacios sobrantes y se valida al salir de cada campo y al
     enviar. Al corregir, el error desaparece. */
  const LETRAS = 'A-Za-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u017F'; // incluye tildes, ü, ñ, ç…
  const RE_NOMBRE = new RegExp('^[' + LETRAS + ']+(?:[ \'’-][' + LETRAS + ']+)*$');
  const RE_CORREO = /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)*\.[A-Za-z]{2,}$/;
  const RE_TELEFONO = /^\+?[0-9]+(?:[ -][0-9]+)*$/;

  const campos = [
    {
      input: $('nombre'),
      limpiar: function (v) { return v.trim().replace(/\s+/g, ' '); },
      validar: function (v) {
        if (!v) { return T.escribaNombre; }
        if (v.length < 2) { return T.nombreCorto; }
        if (v.length > 80) { return T.nombreLargo; }
        if (!RE_NOMBRE.test(v)) { return T.nombreLetras; }
        return '';
      }
    },
    {
      input: $('correo'),
      limpiar: function (v) { return v.trim(); },
      validar: function (v) {
        if (!v) { return T.escribaCorreo; }
        if (v.length > 254) { return T.correoLargo; }
        if (!RE_CORREO.test(v) || v.split('@')[0].length > 64) {
          return T.correoForma;
        }
        return '';
      }
    },
    {
      input: $('telefono'),
      limpiar: function (v) { return v.trim().replace(/\s+/g, ' '); },
      validar: function (v) {
        if (!v) { return T.escribaTelefono; }
        if (!RE_TELEFONO.test(v)) {
          return T.telefonoCaracteres;
        }
        const digitos = v.replace(/\D/g, '').length;
        if (digitos < 8 || digitos > 15) {
          return T.telefonoDigitos(digitos);
        }
        return '';
      }
    }
  ].filter(function (c) { return c.input; });

  function mostrarErrorCampo(campo, mensaje) {
    const id = campo.input.id;
    const error = $(id + '-error');
    escribirError(error, mensaje);
    if (mensaje) {
      campo.input.setAttribute('aria-invalid', 'true');
      campo.input.setAttribute('aria-describedby', id + '-ayuda ' + id + '-error');
    } else {
      campo.input.removeAttribute('aria-invalid');
      campo.input.setAttribute('aria-describedby', id + '-ayuda');
    }
  }

  /* Recorta, valida y muestra el resultado. Devuelve true si el campo es válido. */
  function validarCampo(campo) {
    const limpio = campo.limpiar(campo.input.value);
    if (limpio !== campo.input.value) {
      campo.input.value = limpio;
    }
    const mensaje = campo.validar(limpio);
    mostrarErrorCampo(campo, mensaje);
    return !mensaje;
  }

  campos.forEach(function (campo) {
    campo.input.addEventListener('blur', function () {
      validarCampo(campo);
    });
    // Al corregir: si el campo tenía error y ya es válido, el error desaparece.
    campo.input.addEventListener('input', function () {
      if (campo.input.getAttribute('aria-invalid') === 'true' && !campo.validar(campo.limpiar(campo.input.value))) {
        mostrarErrorCampo(campo, '');
      }
    });
  });

  /* Valida todos los campos. Devuelve la lista de campos con error. */
  function validarTodos() {
    return campos.filter(function (campo) { return !validarCampo(campo); });
  }

  /* Revisa TODO lo que falta, en el orden de la página (personas, habitaciones, transporte
     y datos). Cada error se marca junto a su campo, sin mover ni quitar nada, y se devuelve
     la lista [{ campo, texto }] para el resumen de arriba. */
  function revisarFormulario() {
    const problemas = [];
    // «Sección: mensaje», con minúscula tras los dos puntos.
    function anotar(campo, texto) {
      const i = texto.indexOf(': ');
      problemas.push({ campo: campo, texto: i > -1 ? texto.slice(0, i + 2) + texto.charAt(i + 2).toLowerCase() + texto.slice(i + 3) : texto });
    }
    if (!seleccionCompleta()) {
      const texto = esPasadia() ? T.eligeDiaPasadia : T.eligeEntradaSalida;
      mostrarErrorCalendario(texto);
      anotar(el.calendario, (esPasadia() ? T.prefijoFecha : T.prefijoFechas) + texto);
    }
    if (el.personas && !estado.personas) {
      marcarError(el.personas, el.personasError, T.eligeCuantasPersonas);
      anotar(el.personas, T.prefijoPersonas + T.eligeCuantasPersonas);
    }
    // Sin fechas no hay habitaciones que elegir: ya lo dice el error de las fechas.
    if (seleccionCompleta() && !esPasadia() && !estado.habitaciones) {
      const disponible = opcionesHab.filter(function (o) { return !o.input.disabled; })[0];
      const texto = disponible ? T.eligeCuantasHab
        : T.sinOpcionCorto;
      escribirError(el.habError, texto);
      anotar(disponible ? disponible.input : el.grupoHab, T.prefijoHabitaciones + texto);
    }
    validarTransporte(anotar);
    validarTodos().forEach(function (campo) {
      const error = $(campo.input.id + '-error');
      const etiqueta = el.formulario.querySelector('label[for="' + campo.input.id + '"]');
      anotar(campo.input, (etiqueta ? etiqueta.textContent.trim() + T.dosPuntos : '') +
        error.textContent.slice(error.textContent.indexOf(T.errorPrefijo) === 0 ? T.errorPrefijo.length : 0));
    });
    return problemas;
  }

  /* Resumen de errores arriba del formulario: un enlace por error que lleva a su campo.
     El foco va al resumen para que se lea antes que nada. */
  function pintarResumenErrores(problemas) {
    if (!el.resumenErrores) { return; }
    el.resumenErroresLista.textContent = '';
    if (!problemas.length) {
      el.resumenErrores.hidden = true;
      return;
    }
    el.resumenErrores.querySelector('h2').textContent = T.datosPorRevisar(problemas.length);
    problemas.forEach(function (problema, i) {
      if (!problema.campo.id) { problema.campo.id = 'dato-por-revisar-' + (i + 1); }
      const li = document.createElement('li');
      const enlace = document.createElement('a');
      enlace.href = '#' + problema.campo.id;
      enlace.textContent = problema.texto;
      enlace.addEventListener('click', function (evento) {
        evento.preventDefault();
        // Las fechas llevan al día activo del calendario (los botones de los días se repintan).
        (problema.campo === el.calendario ? el.dias.querySelector('button[tabindex="0"]') : problema.campo).focus({ preventScroll: true });
        problema.campo.scrollIntoView({ block: 'center' });
      });
      li.appendChild(enlace);
      el.resumenErroresLista.appendChild(li);
    });
    el.resumenErrores.hidden = false;
    el.resumenErrores.focus({ preventScroll: true });
    el.resumenErrores.scrollIntoView({ block: 'start' });
  }

  /* ---------- Envío y diálogo de las regulaciones de la casa ---------- */
  function anularAceptacion() {
    estado.aceptado = false;
    el.aceptar.checked = false;
    marcarError(el.aceptar, el.aceptarError, '');
    el.mensaje.textContent = '';
  }

  /* Rellena las filas comunes del diálogo y de la confirmación. */
  function rellenarDatosReserva(destino) {
    const pasadia = esPasadia();
    destino.entradaEtiqueta.textContent = pasadia ? T.diaPasadia : T.entrada;
    destino.entrada.textContent = textoEntrada();
    destino.salidaFila.hidden = pasadia;
    destino.salida.textContent = textoSalida();
    destino.nochesFila.hidden = pasadia;
    destino.noches.textContent = String(noches());
    destino.habFila.hidden = pasadia;
    destino.hab.textContent = estado.habitaciones ? textoHabitaciones(estado.habitaciones) : '';
    if (destino.personas) { destino.personas.textContent = estado.personas ? textoPersonas(estado.personas) : ''; }
    destino.transporte.textContent = textoTransporte();
    destino.precio.textContent = textoPrecio();
  }

  function abrirDialogo() {
    anularAceptacion();
    rellenarDatosReserva({
      entradaEtiqueta: el.dialogoEntradaEtiqueta, entrada: el.dialogoEntrada,
      salidaFila: el.dialogoSalidaFila, salida: el.dialogoSalida,
      nochesFila: el.dialogoNochesFila, noches: el.dialogoNoches,
      habFila: el.dialogoHabFila, hab: el.dialogoHab, personas: el.dialogoPersonas,
      transporte: el.dialogoTransporte, precio: el.dialogoPrecio
    });
    if (typeof el.dialogo.showModal === 'function') {
      el.dialogo.showModal();
    } else {
      // Navegadores sin <dialog> modal: se muestra en la página.
      el.dialogo.setAttribute('open', '');
      el.dialogo.scrollIntoView();
      el.aceptar.focus();
    }
    actualizarVolverArriba();
  }

  function cerrarDialogo() {
    if (typeof el.dialogo.close === 'function') {
      el.dialogo.close(); // también dispara "close", pero de forma asíncrona
    } else {
      el.dialogo.removeAttribute('open');
    }
    alCerrarDialogo(); // la aceptación se anula ya, sin esperar al evento
  }

  function alCerrarDialogo() {
    anularAceptacion(); // Cancelar o Escape anulan la aceptación
    actualizarVolverArriba();
  }

  // El formulario no se envía directamente: primero se aceptan las regulaciones en el diálogo.
  el.formulario.addEventListener('submit', function (evento) {
    evento.preventDefault();
    el.estadoFormulario.textContent = '';

    // comprobarFechas() quita la entrada si ya pasó (p. ej., pasó la medianoche) y lo explica.
    if (seleccionCompleta() && !comprobarFechas()) {
      enfocarDiaActivo();
      return;
    }

    const problemas = revisarFormulario();
    pintarResumenErrores(problemas);
    if (problemas.length) {
      return;
    }

    abrirDialogo();
  });

  el.aceptar.addEventListener('change', function () {
    estado.aceptado = el.aceptar.checked;
    if (estado.aceptado) { marcarError(el.aceptar, el.aceptarError, ''); }
    el.mensaje.textContent = '';
  });

  el.confirmar.addEventListener('click', function () {
    // Sin aceptar las regulaciones de la casa no se confirma nada: se dice junto a la casilla.
    if (!estado.aceptado) {
      marcarError(el.aceptar, el.aceptarError, T.marqueCasilla);
      el.aceptar.focus();
      return;
    }
    // Se repiten las comprobaciones: fecha (por si pasó la medianoche) y datos.
    if (!comprobarFechas() || !seleccionCompleta()) {
      cerrarDialogo();
      enfocarDiaActivo();
      return;
    }
    const problemas = revisarFormulario();
    if (problemas.length) {
      cerrarDialogo();
      pintarResumenErrores(problemas);
      return;
    }
    enviar();
  });

  /* ---------- Envío ----------
     POST /api/reservas. Respuestas: 201 creada · 409 las fechas ya no están libres ·
     422 datos no válidos · 429 demasiados envíos (las dos últimas explican el motivo). */
  const MENSAJES_ENVIO = { 'sin-red': T.envioSinRed, tiempo: T.envioTiempo, error: T.envioError };

  function datosSolicitud() {
    const tr = calcularTransporte();
    const texto = function (campo) { return campo.value.trim() || null; };
    return {
      tipo: estado.tipo,
      entrada: aISO(estado.entrada),
      salida: aISO(estado.salida),
      personas: estado.personas,
      habitaciones: esPasadia() ? null : estado.habitaciones,
      transporte: tr ? {
        trayecto: tr.trayecto,
        pasajeros: tr.pasajeros,
        tramos: tr.tramos.map(function (x) {
          const l = x.lugar;
          return { tramo: x.clave, lugar: lugarDe(l),
            vuelo: l === x.datos ? texto(l.vuelo) : null,   // al volver «al mismo lugar», el vuelo es otro
            provincia: texto(l.provincia), municipio: texto(l.municipio), direccion: texto(l.direccion),
            entreCalles: texto(l.entre), referencia: texto(l.referencia), mapa: texto(l.mapa),
            fecha: x.datos.fecha.value, hora: x.datos.hora.value };
        })
      } : null,
      cliente: { nombre: valorDe('nombre'), correo: valorDe('correo'), telefono: valorDe('telefono'),
        ofertas: Boolean(el.ofertas && el.ofertas.checked) },
      aceptaRegulaciones: estado.aceptado
    };
  }

  /* El mismo envío lleva siempre la misma clave, también tras recargar la página: si la respuesta se
     perdió por el camino, el reintento no crea otra reserva. Si cambia algún dato, es otro envío. */
  const CLAVE_ENVIO = 'casita.envio.reserva.v1';
  function enviarSolicitud(datos) {
    const contenido = JSON.stringify(datos);
    let envio = null;
    try { envio = JSON.parse(window.sessionStorage.getItem(CLAVE_ENVIO) || 'null'); } catch (e) { envio = null; }
    if (!envio || envio.contenido !== contenido) {
      envio = { contenido: contenido, clave: window.CasitaApi.clave() };
      try { window.sessionStorage.setItem(CLAVE_ENVIO, JSON.stringify(envio)); } catch (e) { /* sin almacenamiento */ }
    }
    return window.CasitaApi.pedir('POST', '/api/reservas', Object.assign({ clave: envio.clave }, datos));
  }

  function enviar() {
    if (estado.enviando) { return; }   // un segundo toque no envía dos veces
    estado.enviando = true;
    el.confirmar.disabled = true;
    el.confirmar.textContent = T.enviando;
    el.cancelar.disabled = true;
    el.dialogo.setAttribute('aria-busy', 'true');
    el.mensaje.textContent = T.enviandoSolicitud;
    enviarSolicitud(datosSolicitud()).then(function (creada) {
      terminarEnvio();
      borrarBorrador();
      try { window.sessionStorage.removeItem(CLAVE_ENVIO); } catch (e) { /* sin almacenamiento */ }
      mostrarConfirmacion(creada);
    }, function (fallo) {
      terminarEnvio();
      if (fallo.estado === 409) {
        // Otra persona reservó esas fechas mientras tanto: se eligen otras, el resto se conserva.
        cerrarDialogo();
        quitarFechas(T.fechasOcupadasMientras);
        el.calendario.scrollIntoView({ block: 'start' });
        enfocarDiaActivo();
        renovarDisponibilidad();
        return;
      }
      if (fallo.estado === 422) {
        // El servidor no aceptó algún dato: se repasa el formulario con las mismas reglas y la disponibilidad de ahora,
        // para señalar el campo en el idioma del cliente.
        renovarDisponibilidad().then(function () {
          const problemas = revisarFormulario();
          if (problemas.length) {
            cerrarDialogo();
            pintarResumenErrores(problemas);
          } else {
            mostrarFalloEnvio(fallo, T.rechazada);
          }
        });
        return;
      }
      mostrarFalloEnvio(fallo, fallo.estado === 429 ? T.envioMuchos : MENSAJES_ENVIO[fallo.tipo] || MENSAJES_ENVIO.error);
    });
  }

  /* El texto del servidor está en español: solo se muestra en la página en español (es más concreto). */
  function mostrarFalloEnvio(fallo, texto) {
    el.mensaje.textContent = (IDIOMA === 'es' && fallo.mensaje) || texto;
    el.confirmar.focus();
  }

  function quitarFechas(motivo) {
    estado.entrada = null;
    estado.salida = null;
    estado.foco = null;
    anularAceptacion();
    actualizarTodo();
    pintarCalendario(false);
    mostrarErrorCalendario(motivo);
  }

  /* Vuelve a pedir las fechas libres, los precios y los servicios. Si las fechas elegidas ya no
     valen, se dice; si falla la conexión, se sigue con lo que había (el servidor comprueba al enviar). */
  function renovarDisponibilidad() {
    if (!DISP) { return Promise.resolve(); }
    return window.CasitaApi.pedir('GET', '/api/disponibilidad').then(function (disp) {
      cargarDisponibilidad(disp);
      releerServicios();
      const valen = estado.entrada === null || (esPasadia() ? pasadiaPosible(estado.entrada)
        : nocheLibre(estado.entrada) && (estado.salida === null || estado.salida <= limiteSalida(estado.entrada)));
      if (!valen && !estado.enviando && !el.dialogo.open) {
        quitarFechas(T.fechasAcabanOcuparse);
        return;
      }
      actualizarTodo();
      pintarCalendario(el.calendario.contains(document.activeElement));
    }, function () { /* sin conexión: nada que hacer */ });
  }

  function terminarEnvio() {
    estado.enviando = false;
    el.confirmar.textContent = T.confirmarReserva;
    el.confirmar.disabled = false;
    el.cancelar.disabled = false;
    el.dialogo.removeAttribute('aria-busy');
  }

  /* ---------- Pantalla de confirmación (final de la reserva) ----------
     Resumen claro, próximos pasos, contacto y agradecimiento. El código y el precio son los
     que guardó el servidor. */
  function valorDe(id) {
    const campo = $(id);
    return campo ? campo.value.trim() : '';
  }

  function mostrarConfirmacion(creada) {
    if (!el.confirmacion) {
      return;
    }
    const nombre = valorDe('nombre');
    el.confirmacionTitulo.textContent = nombre ? T.graciasNombre(nombre) : T.gracias;
    el.confirmacionNombre.textContent = nombre;
    el.confirmacionCorreo.textContent = valorDe('correo');
    el.confirmacionTelefono.textContent = valorDe('telefono');
    el.confirmacionTipo.textContent = esPasadia() ? T.tipoPasadia : T.tipoEstancia;
    rellenarDatosReserva({
      entradaEtiqueta: el.confirmacionEntradaEtiqueta, entrada: el.confirmacionEntrada,
      salidaFila: el.confirmacionSalidaFila, salida: el.confirmacionSalida,
      nochesFila: el.confirmacionNochesFila, noches: el.confirmacionNoches,
      habFila: el.confirmacionHabFila, hab: el.confirmacionHab, personas: el.confirmacionPersonas,
      transporte: el.confirmacionTransporte, precio: el.confirmacionPrecio
    });
    const conTransporte = quiereTransporte();
    el.confirmacionCodigo.textContent = creada.codigo;
    el.confirmacionPrecio.textContent = frasePrecio((creada.total || 0) + (creada.transportePrecio || 0),
      creada.total === null || (conTransporte && creada.transportePrecio === null), creada.anticipo);
    if (el.confirmacionWhatsapp) {
      el.confirmacionWhatsapp.href += '?text=' + encodeURIComponent(T.mensajeWhatsapp(nombre,
        esPasadia() ? T.pedidoPasadia(textoFecha(estado.entrada)) : T.pedidoCasa(textoFecha(estado.entrada), textoFecha(estado.salida)),
        textoPersonas(estado.personas), creada.codigo));
    }
    el.confirmacionOfertas.textContent = el.ofertas && el.ofertas.checked ? T.siOfertas : T.no;
    if (el.pasoLlegada) {
      el.pasoLlegada.textContent = esPasadia() ? T.llegadaPasadia(sinPuntoFinal(horarioPasadia())) : T.llegadaEstancia;
    }

    cerrarDialogo();
    [el.intro, el.bloqueReglas, el.formulario].forEach(function (nodo) {
      if (nodo) { nodo.hidden = true; }
    });
    document.querySelector('.titulo-pagina').textContent = T.suSolicitud;
    el.confirmacion.hidden = false;
    el.confirmacionTitulo.focus({ preventScroll: true });
    const reducido = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reducido ? 'auto' : 'smooth' });
    actualizarVolverArriba();
  }

  el.cancelar.addEventListener('click', cerrarDialogo);

  // "close" se dispara tanto con "Cancelar" como con la tecla Escape.
  el.dialogo.addEventListener('close', alCerrarDialogo);
  // Mientras se envía, Escape no cierra el diálogo (el resultado se mostraría a medias).
  el.dialogo.addEventListener('cancel', function (evento) {
    if (estado.enviando) { evento.preventDefault(); }
  });

  /* ---------- Volver arriba ----------
     Aparece tras desplazar aproximadamente una pantalla. Se oculta con el diálogo
     abierto, mientras se escribe en un campo y cuando taparía un control. */
  const CONTROLES = 'a[href], button, input, select, textarea, label, summary, [tabindex]:not([tabindex="-1"])';
  let volverPendiente = false;

  function tapaUnControl() {
    if (!document.elementsFromPoint) {
      return false;
    }
    const r = el.volver.getBoundingClientRect();
    const puntos = [
      [r.left + r.width / 2, r.top + r.height / 2],
      [r.left + 4, r.top + 4], [r.right - 4, r.top + 4],
      [r.left + 4, r.bottom - 4], [r.right - 4, r.bottom - 4]
    ];
    return puntos.some(function (punto) {
      return document.elementsFromPoint(punto[0], punto[1]).some(function (nodo) {
        return nodo !== el.volver && !el.volver.contains(nodo) && nodo.matches(CONTROLES);
      });
    });
  }

  function actualizarVolverArriba() {
    volverPendiente = false;
    if (!el.volver) {
      return;
    }
    const activo = document.activeElement;
    let mostrar;
    if (activo === el.volver) {
      mostrar = !el.dialogo.open; // si tiene el foco, no desaparece bajo el teclado
    } else {
      mostrar = window.scrollY > window.innerHeight * 0.9 &&
        !el.dialogo.open &&
        !(activo && activo.matches('input, textarea, select')) &&
        !tapaUnControl();
    }
    el.volver.classList.toggle('es-visible', mostrar);
  }

  function programarVolverArriba() {
    if (!volverPendiente) {
      volverPendiente = true;
      window.requestAnimationFrame(actualizarVolverArriba);
    }
  }

  if (el.volver) {
    el.volver.hidden = false;
    window.addEventListener('scroll', programarVolverArriba, { passive: true });
    window.addEventListener('resize', programarVolverArriba);
    document.addEventListener('focusin', programarVolverArriba);
    document.addEventListener('focusout', programarVolverArriba);

    el.volver.addEventListener('click', function () {
      const reducido = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      // El foco pasa al inicio del contenido; el desplazamiento es suave salvo con movimiento reducido.
      el.main.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: reducido ? 'auto' : 'smooth' });
    });
  }

  /* ---------- Borrador en sessionStorage ----------
     Si falla la conexión, se recarga la página o se vuelve con «Atrás», lo escrito no se
     pierde. Solo en esta pestaña: se borra al cerrarla o al terminar la solicitud. */
  const CLAVE_BORRADOR = 'casita.borrador.reserva.v1';
  let recuperando = false;
  let esperaBorrador = null;

  function datosTramo(t) {
    return { lugar: lugarDe(t), vuelo: t.vuelo.value, provincia: t.provincia.value, municipio: t.municipio.value,
      direccion: t.direccion.value, entre: t.entre.value, referencia: t.referencia.value, mapa: t.mapa.value,
      fecha: t.fecha.value, fechaEditada: t.fechaEditada, hora: t.hora.value };
  }

  function guardarBorrador() {
    if (recuperando) { return; }
    clearTimeout(esperaBorrador);
    esperaBorrador = setTimeout(function () {
      const borrador = {
        tipo: estado.tipo,
        entrada: estado.entrada !== null ? aISO(estado.entrada) : null,
        salida: estado.salida !== null ? aISO(estado.salida) : null,
        personas: estado.personas,
        habitaciones: estado.habitaciones,
        transporte: tramos.ida ? {
          si: radioMarcado('transporte') === 'si', trayecto: trayecto(), mismoLugar: el.mismoLugar.checked,
          ida: datosTramo(tramos.ida), vuelta: datosTramo(tramos.vuelta),
          pasajeros: el.pasajeros.value, pasajerosEditados: pasajerosEditados
        } : null,
        nombre: valorDe('nombre'), correo: valorDe('correo'), telefono: valorDe('telefono'),
        ofertas: Boolean(el.ofertas && el.ofertas.checked)
      };
      try { window.sessionStorage.setItem(CLAVE_BORRADOR, JSON.stringify(borrador)); } catch (e) { /* sin almacenamiento */ }
    }, 300);
  }

  function borrarBorrador() {
    clearTimeout(esperaBorrador);
    try { window.sessionStorage.removeItem(CLAVE_BORRADOR); } catch (e) { /* sin almacenamiento */ }
  }

  function ponerTramo(t, d) {
    if (!d) { return; }
    const radio = t.raiz.querySelector('input[name="' + t.clave + '-lugar"][value="' + d.lugar + '"]');
    if (radio) { radio.checked = true; }
    ['vuelo', 'municipio', 'direccion', 'entre', 'referencia', 'mapa'].forEach(function (k) {
      if (typeof d[k] === 'string') { t[k].value = d[k].slice(0, Number(t[k].getAttribute('maxlength')) || 300); }
    });
    if (d.provincia && t.provincia.querySelector('option[value="' + CSS.escape(d.provincia) + '"]')) { t.provincia.value = d.provincia; }
    if (d.hora && t.hora.querySelector('option[value="' + d.hora + '"]')) { t.hora.value = d.hora; }
    if (d.fechaEditada && /^\d{4}-\d{2}-\d{2}$/.test(d.fecha || '')) { t.fecha.value = d.fecha; t.fechaEditada = true; }
  }

  /* Recupera el borrador de esta pestaña. Las fechas solo vuelven si siguen libres y lo que
     el dueño ya no ofrece no se recupera. */
  function recuperarBorrador() {
    let b = null;
    try { b = JSON.parse(window.sessionStorage.getItem(CLAVE_BORRADOR) || 'null'); } catch (e) { b = null; }
    if (!b || typeof b !== 'object') { return; }
    recuperando = true;
    try {
      if (b.tipo === 'pasadia' && pasadiaActiva()) {
        marcarRadio('tipo', 'pasadia');
        cambiarTipo('pasadia');
      }
      const entrada = deISO(b.entrada || '');
      const salida = deISO(b.salida || '');
      if (!isNaN(entrada) && entrada >= primerDiaReservable()) {
        if (esPasadia() && pasadiaPosible(entrada)) {
          estado.entrada = entrada;
          estado.salida = entrada + 1;
        } else if (!esPasadia() && nocheLibre(entrada) && !isNaN(salida) && salida > entrada && salida <= limiteSalida(entrada)) {
          estado.entrada = entrada;
          estado.salida = salida;
        }
        if (estado.entrada !== null) {
          const p = partes(estado.entrada);
          estado.mes = { anio: p.anio, mes: p.mes };
          estado.foco = estado.entrada;
        }
      }
      if (typeof b.personas === 'number' && b.personas >= 1 && b.personas <= maxPersonas()) {
        estado.personas = b.personas;
        el.personas.value = String(b.personas);
      }
      actualizarTodo();
      if (typeof b.habitaciones === 'number') {
        const opcion = opcionesHab.filter(function (o) { return o.k === b.habitaciones && !o.input.disabled; })[0];
        if (opcion) { estado.habitaciones = b.habitaciones; opcion.input.checked = true; }
      }
      const tr = b.transporte;
      if (tr && tr.si && tramos.ida && transporteActivo()) {
        marcarRadio('transporte', 'si');
        if (TRAYECTOS[tr.trayecto]) { marcarRadio('trayecto', tr.trayecto); }
        el.mismoLugar.checked = tr.mismoLugar !== false;
        ponerTramo(tramos.ida, tr.ida);
        ponerTramo(tramos.vuelta, tr.vuelta);
        if (tr.pasajeros && el.pasajeros.querySelector('option[value="' + tr.pasajeros + '"]')) {
          el.pasajeros.value = tr.pasajeros;
          pasajerosEditados = Boolean(tr.pasajerosEditados);
        }
      }
      ['nombre', 'correo', 'telefono'].forEach(function (id) {
        if (typeof b[id] === 'string' && $(id)) { $(id).value = b[id].slice(0, Number($(id).getAttribute('maxlength')) || 254); }
      });
      if (el.ofertas) { el.ofertas.checked = Boolean(b.ofertas); }
      actualizarTodo();
      anunciar(T.borradorRecuperado + (estado.entrada === null && b.entrada ? ' ' + T.borradorFechasOcupadas : ''));
    } finally {
      recuperando = false;
    }
  }

  el.formulario.addEventListener('input', guardarBorrador);
  el.formulario.addEventListener('change', guardarBorrador);

  /* ---------- Correo: «¿Quiso decir …?» ----------
     Solo propone: el cliente decide con un toque. Errores de escritura frecuentes. */
  const DOMINIOS_CORREGIDOS = {
    'gmial.com': 'gmail.com', 'gmal.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gamil.com': 'gmail.com',
    'gnail.com': 'gmail.com', 'gmail.co': 'gmail.com', 'gmail.con': 'gmail.com', 'gmail.cm': 'gmail.com',
    'hotmial.com': 'hotmail.com', 'hotmal.com': 'hotmail.com', 'hotmai.com': 'hotmail.com',
    'hotmail.co': 'hotmail.com', 'hotmail.con': 'hotmail.com', 'yaho.com': 'yahoo.com', 'yahooo.com': 'yahoo.com',
    'yahoo.con': 'yahoo.com', 'outlok.com': 'outlook.com', 'outlook.con': 'outlook.com',
    'nauta.com': 'nauta.cu', 'nauta.co': 'nauta.cu', 'nuata.cu': 'nauta.cu', 'nauta.cuu': 'nauta.cu'
  };

  function sugerirCorreo() {
    if (!el.correo || !el.correoSugerencia) { return; }
    el.correoSugerencia.textContent = '';
    const valor = el.correo.value.trim();
    const arroba = valor.lastIndexOf('@');
    const bueno = arroba > 0 ? DOMINIOS_CORREGIDOS[valor.slice(arroba + 1).toLowerCase()] : null;
    if (!bueno) { return; }
    const propuesto = valor.slice(0, arroba + 1) + bueno;
    const texto = document.createElement('span');
    texto.textContent = T.quisoDecir(propuesto);
    const corregir = document.createElement('button');
    corregir.type = 'button';
    corregir.className = 'boton boton-texto';
    corregir.textContent = T.siCorregir;
    corregir.addEventListener('click', function () {
      el.correo.value = propuesto;
      el.correoSugerencia.textContent = '';
      el.correo.dispatchEvent(new Event('input', { bubbles: true }));
      el.correo.focus();
    });
    el.correoSugerencia.appendChild(texto);
    el.correoSugerencia.appendChild(corregir);
  }
  if (el.correo) { el.correo.addEventListener('blur', sugerirCorreo); }

  /* ---------- Volver a la página ----------
     Con «Atrás» el navegador puede reponer valores viejos del formulario, y la pestaña puede
     llevar horas abierta: se borra lo que ya no vale y se pide la disponibilidad de ahora. */
  const CADUCA = 60000;
  window.addEventListener('pageshow', function (evento) {
    marcarRadio('tipo', estado.tipo);
    actualizarTodo();
    pintarCalendario(false);
    if (evento.persisted && el.confirmacion.hidden) { renovarDisponibilidad(); }
  });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && el.confirmacion.hidden && Date.now() - cargada > CADUCA) {
      renovarDisponibilidad();
    }
  });

  /* ---------- Inicio ---------- */
  prepararTransporte();
  rellenarPersonas();
  if (!DISP) {
    mostrarErrorCalendario(T.sinDisponibilidad);
  }
  marcarRadio('tipo', estado.tipo);
  actualizarTodo();
  recuperarBorrador();
  pintarCalendario(false);
  actualizarVolverArriba();
})();
