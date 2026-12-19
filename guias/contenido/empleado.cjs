module.exports = {
  titulo: 'Guía del empleado',
  subtitulo: 'Cómo escanear el QR de un cliente, confirmar el canje de su ticket y revisar lo que has hecho.',
  rol: 'Para empleados',
  pie: 'valeQR · Guía del empleado · Las pantallas son de una cuenta de prueba; en la tuya aparecerá el nombre de tu negocio.',
  introduccion: [
    'Como **empleado** tu trabajo en valeQR es **canjear los tickets** de los clientes: el cliente te enseña su QR, tú lo escaneas con el móvil y confirmas el canje.',
    'Además de eso, puedes hacer todo lo que hace un cliente (ver tus propios tickets, cambiar tus datos…). Esa parte está explicada en la **Guía del cliente**, que también puedes descargar desde **Guías**.',
    'Todo se hace desde el móvil, sin instalar nada de ninguna tienda (aunque puedes instalar valeQR como una app, como se explica en la Guía del cliente).',
  ],
  pasos: [
    { capitulo: 'Antes de empezar' },
    { t: 'Entra en valeQR', p: ['Tu administrador te dará de alta y recibirás un correo con un enlace para elegir tu contraseña. Después, entra con tu **correo electrónico** y tu **contraseña**.', 'Al entrar verás directamente la pantalla de **Escanear**: es tu pantalla principal.'], consejo: 'Tu administrador te asigna una o varias **sedes** (los sitios donde trabajas). Solo podrás canjear en esas sedes. Si al canjear te dice que no tienes ninguna sede asignada, pídesela a tu administrador.' },
    { t: 'El menú del empleado', p: ['Pulsa las tres rayas (☰) para abrir el menú:'], ul: ['**Escanear**: para canjear tickets.', '**Canjes**: los canjes que has hecho tú.', '**Mis tickets**: tus propios tickets, como cliente.', '**Guías**: para descargar esta guía y la del cliente.'], img: 'e07-menu', cap: 'Menú del empleado' },

    { capitulo: 'Canjear un ticket' },
    { t: 'Pantalla «Escanear»', p: ['Pulsa el botón grande **Escanear QR**. El móvil te pedirá permiso para usar la **cámara**: pulsa **Permitir**.', 'Pide al cliente que te enseñe su QR en el móvil, o que te dé su ticket impreso.'], img: 'e01-escanear', cap: 'Pantalla de escanear', consejo: 'Si el navegador no deja usar la cámara, entra en los ajustes del navegador, busca los permisos del sitio y activa la cámara. Si no funciona, comprueba que ninguna otra aplicación la esté usando.' },
    { t: 'Apunta al código', p: ['Coloca la cámara frente al QR del cliente, con el código entero dentro de la imagen y sin moverte demasiado. Se lee solo, no hay que pulsar nada.', 'Si el cliente enseña el QR en la pantalla, pídele que suba el brillo.'] },
    { t: 'Revisa los datos del ticket', p: ['Antes de canjear verás una ficha con el **nombre del cliente**, el **tipo de ticket**, su **saldo** (cuántos tickets le quedan, contando este), el **código**, si **caduca** y qué tipo de **QR** es (de pantalla o impreso).', 'Si trabajas en varias sedes, elige la **Sede del canje** donde estás en ese momento.'], img: 'e02-ticket-leido', cap: 'Ficha del ticket' },
    { t: 'Confirma el canje', p: ['Si todo está bien, pulsa **Confirmar canje**. Verás una pantalla verde con **Canjeado**. El cliente recibe el aviso en su móvil en el mismo momento.', 'Para atender al siguiente cliente, pulsa **Escanear otro**. Con **Volver** regresas a la pantalla principal.'], aviso: 'Pulsa **Confirmar canje** una sola vez. Un ticket solo se puede canjear una vez: si repites por error, valeQR no gastará otro.', img: 'e03-canjeado', cap: 'Canje hecho' },
    { t: 'Si no se puede canjear', p: ['Si algo falla verás una pantalla roja con **No canjeado** y el motivo. No des el servicio y explícale al cliente qué ocurre.'], img: 'e04-no-canjeado', cap: 'Canje rechazado' },
    { t: 'Qué significa cada mensaje', sinNumero: true, tabla: [
      ['Mensaje', 'Qué hacer'],
      ['Este código no es un QR de valeQR válido', 'No es un ticket de valeQR. Pide al cliente que abra su ticket y te enseñe el QR de la aplicación.'],
      ['El QR ha caducado', 'El QR de pantalla se renueva solo. Pide al cliente que vuelva a pulsar **Mostrar QR** y escanea otra vez.'],
      ['El ticket ya se ha canjeado', 'Ese ticket ya se usó. No des el servicio con él.'],
      ['El ticket no está activo (anulado o caducado) o el cliente está de baja', 'No se puede canjear. El cliente puede consultarlo con su negocio.'],
      ['El ticket es de otra organización', 'Ese ticket pertenece a otro negocio.'],
      ['No puedes canjear tus propios tickets', 'Por seguridad, otro empleado tiene que canjearlo.'],
      ['El QR impreso ya no vale', 'El cliente ha regenerado su QR o el negocio no permite el impreso. Pídele el QR de la aplicación.'],
      ['No se sabe si se ha canjeado', 'Se ha perdido la conexión. Pulsa **Reintentar**: no se gastará más de un ticket. Si lo descartas, comprueba el ticket en **Canjes** antes de dar el servicio.'],
    ] },

    { capitulo: 'Revisar tu trabajo' },
    { t: 'Tus números', p: ['Debajo del botón **Escanear QR** tienes **Tus canjes hechos**: cuántos has canjeado en los últimos 7 días, 30 días, 12 semanas o 12 meses, con una gráfica y los **clientes con más canjes**.'], img: 'e05-mis-numeros', cap: 'Tus canjes hechos' },
    { t: 'El historial de canjes', p: ['En **Canjes** ves la lista de los canjes que has hecho: ticket, cliente, sede y fecha. Puedes filtrar por **fechas**, **sede** y **cliente**.'], img: 'e06-canjes', cap: 'Historial de canjes' },
    { t: 'Me he equivocado, ¿qué hago?', sinNumero: true, p: ['Un canje confirmado **no se puede deshacer desde la aplicación**, ni siquiera por tu administrador. Avisa a tu administrador: si el canje fue un error, él lo comunicará al equipo de valeQR, que es quien puede corregirlo.'] },

    { capitulo: 'Consejos' },
    { t: 'Para trabajar con tranquilidad', sinNumero: true, ul: ['Comprueba siempre en la ficha que el **cliente** y el **ticket** son los que esperas antes de confirmar.', 'Necesitas conexión a internet para escanear y canjear.', 'Cierra la sesión (menú de tu inicial → **Cerrar sesión**) si usas un móvil compartido.', 'No compartas tu contraseña. Todo lo que hagas queda registrado a tu nombre.', 'Si ves cosas raras, avisa a tu administrador.'] },
  ],
};
