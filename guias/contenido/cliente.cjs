module.exports = {
  titulo: 'Guía del cliente',
  subtitulo: 'Cómo ver tus tickets, enseñar el QR para canjearlos y hablar con tu negocio.',
  rol: 'Para clientes',
  pie: 'valeQR · Guía del cliente · Las pantallas son de una cuenta de prueba; en la tuya aparecerá el nombre de tu negocio.',
  introduccion: [
    'valeQR sirve para que tu negocio te dé **tickets** y para que tú los uses sin papeles: enseñas un código QR en el móvil, un empleado lo escanea y el ticket queda canjeado.',
    'Todo se hace desde el móvil (también funciona en el ordenador). No hace falta descargar nada de ninguna tienda.',
  ],
  pasos: [
    { capitulo: 'Empezar' },
    { t: 'Recibe tu invitación y crea tu cuenta', p: ['Tu negocio te invitará por correo electrónico. Abre el mensaje, pulsa el enlace, elige una contraseña y acepta los términos. Si ya tenías cuenta en valeQR, entrarás directamente.', 'Si no te llega el correo, mira en la carpeta de «no deseado» y, si sigue sin aparecer, pide a tu negocio que te lo vuelva a enviar.'] },
    { t: 'Entra en valeQR', p: ['Escribe tu **correo electrónico** y tu **contraseña** y pulsa **Entrar**.', 'Si es tu móvil o tu ordenador, marca **Recuérdame** para seguir dentro durante 30 días. Si no la marcas, tendrás que volver a entrar al día siguiente. No la marques en un equipo compartido.', 'Si no recuerdas la contraseña, pulsa **¿Has olvidado tu contraseña?** y te enviaremos un enlace para crear otra.'], img: 'c01-entrar', cap: 'Pantalla de entrada' },
    { t: 'Instala valeQR en tu móvil (opcional)', p: ['Así tendrás un icono en la pantalla de inicio, como cualquier app, y recibirás avisos.'], ul: ['**Android:** abre el menú del navegador (⋮) y elige **Instalar aplicación** o **Añadir a pantalla de inicio**.', '**iPhone o iPad:** abre valeQR con **Safari**, pulsa **Compartir**, elige **Añadir a pantalla de inicio** y pulsa **Añadir**.'], consejo: 'En la pantalla de entrada también encontrarás el enlace **Instalar la app** con los pasos.' },

    { capitulo: 'Tus tickets' },
    { t: 'La pantalla «Mis tickets»', p: ['Es lo primero que ves al entrar. Arriba, en verde, está tu **saldo**: cuántos tickets tienes disponibles y de qué tipo.', 'Debajo, las pestañas te dejan ver tus tickets **Activos** (los que puedes usar), **Canjeados**, **Caducados** y **Anulados**.', 'Más abajo, **Tu actividad** muestra cuántos tickets has canjeado en los últimos días, semanas o meses.'], img: 'c02-mis-tickets', cap: 'Mis tickets' },
    { t: 'El menú', p: ['Pulsa las tres rayas (☰) de arriba a la izquierda para abrir el menú:'], ul: ['**Mis tickets**: tu saldo y tus tickets.', '**Canjes**: la lista de lo que ya has canjeado.', '**Contactar**: para escribir a tu negocio.', '**Guías**: para descargar esta guía.'], consejo: 'Si perteneces a más de un negocio, arriba aparece un desplegable para elegir en cuál quieres entrar.', img: 'c03-menu', cap: 'Menú' },
    { t: 'Abre un ticket', p: ['Toca cualquier ticket de la lista para ver sus datos: el **código**, cuándo se emitió y si caduca.', 'Desde aquí puedes enseñar el QR o escribir a tu negocio con **Consultar sobre este ticket**.'], img: 'c04-detalle-ticket', cap: 'Detalle de un ticket' },

    { capitulo: 'Canjear un ticket' },
    { t: 'Enseña el QR en pantalla', ol: ['Abre el ticket que quieras usar.', 'Comprueba que está en la pestaña **En pantalla** y pulsa **Mostrar QR**.', 'Enséñale la pantalla al empleado para que la escanee con su móvil.'], p: ['El código **se renueva solo** cada poco tiempo. Es una medida de seguridad: no sirve hacer una captura de pantalla.'], consejo: 'Sube el brillo del móvil para que el empleado pueda leer el código con facilidad.', img: 'c05-qr-en-pantalla', cap: 'QR en pantalla' },
    { t: 'Aviso «¡Canjeado!»', p: ['En cuanto el empleado confirma el canje, tu móvil te lo avisa con una pantalla verde. Pulsa **Entendido** y el ticket pasará a la pestaña **Canjeados**.', 'Cada ticket solo se puede canjear una vez.'], img: 'c06-canjeado-aviso', cap: 'Ticket canjeado' },
    { t: 'Usa un QR impreso (si tu negocio lo permite)', p: ['En el ticket, abre la pestaña **Impreso**. Verás un QR que no cambia y podrás **Descargar PDF** (hoja A4 o A6) para imprimirlo o guardarlo.', 'Si pierdes la hoja o crees que alguien la ha copiado, pulsa **Regenerar QR impreso**: las hojas anteriores dejarán de valer y tendrás que descargar e imprimir el PDF otra vez.'], aviso: 'Guarda la hoja como si fuera el propio ticket: quien la tenga puede canjearlo.', img: 'c07-qr-impreso', cap: 'QR impreso' },
    { t: 'Consulta lo que ya has canjeado', p: ['En **Canjes** ves el historial: qué ticket, cuándo, en qué sede y quién lo canjeó. Puedes filtrar por fechas o por sede.', 'Si algo no es correcto, pulsa **Reclamar** debajo del canje y se abrirá una conversación con tu negocio.'], img: 'c08-mis-canjes', cap: 'Mis canjes' },

    { capitulo: 'Hablar con tu negocio' },
    { t: 'Empieza una conversación', ol: ['Entra en **Contactar** y pulsa **Nueva conversación**.', 'Elige el **Tipo**: **Consulta** (una duda) o **Reclamación** (algo ha ido mal).', 'Escribe el **Asunto** y pulsa **Crear conversación**.'], consejo: 'Si empiezas desde un ticket o desde un canje, el negocio recibe automáticamente la referencia y no tienes que explicar de cuál hablas.', img: 'c09-nueva-conversacion', cap: 'Nueva conversación' },
    { t: 'Escribe tu mensaje', p: ['Escribe lo que necesites en **Mensaje** y pulsa **Enviar**. Tu negocio recibe un aviso.', 'Cuando el asunto esté resuelto, pulsa **Cerrar conversación**. Podrás reabrirla si lo necesitas.'], img: 'c10-conversacion', cap: 'Tu mensaje enviado' },
    { t: 'Lee la respuesta', p: ['Cuando tu negocio conteste, la respuesta aparece en la misma conversación, debajo de tu mensaje.'], img: 'c12-respuesta', cap: 'Respuesta del negocio' },
    { t: 'Los avisos (la campana)', p: ['La campana de arriba te avisa de novedades: una respuesta a tu mensaje, un ticket canjeado… El número rojo indica cuántos tienes sin leer.', 'Pulsa **Marcar todas como leídas** para limpiarlos.'], consejo: 'Con **Activar avisos** el móvil te avisará aunque no tengas valeQR abierta.', img: 'c13-avisos', cap: 'Avisos' },

    { capitulo: 'Tu cuenta' },
    { t: 'Mis datos y seguridad', p: ['Pulsa tu inicial (arriba a la derecha) y elige **Mi cuenta**. Desde ahí puedes:'], ul: ['Cambiar tu **nombre**, tu **teléfono** y el **idioma**.', 'Cambiar tu **correo electrónico** (te pedirá la contraseña y confirmar el cambio desde el correo nuevo).', 'Cambiar tu **contraseña** (mínimo 12 caracteres).', 'Ver y cerrar tus **sesiones** abiertas en otros dispositivos.', 'Activar la **verificación en dos pasos**, una capa extra de seguridad con una app del móvil.', 'Eliminar tu cuenta. **Es inmediato y no se puede deshacer.**'], img: 'c11-mi-cuenta', cap: 'Mi cuenta' },

    { capitulo: 'Dudas frecuentes' },
    { t: 'Problemas habituales', sinNumero: true, tabla: [
      ['Me pasa…', 'Qué hacer'],
      ['El empleado no puede leer mi QR', 'Sube el brillo, acércalo o aléjalo un poco y comprueba que se ve entero. Si dice que ha caducado, pulsa de nuevo **Mostrar QR**.'],
      ['Dice que el ticket ya se canjeó', 'Revisa la pestaña **Canjeados** y la lista de **Canjes**. Si no lo reconoces, usa **Reclamar**.'],
      ['Mi ticket aparece como caducado o anulado', 'Escribe a tu negocio desde **Contactar** y pregunta el motivo.'],
      ['No veo mis tickets', 'Comprueba arriba que has elegido el negocio correcto.'],
      ['Sin conexión', 'Necesitas internet para ver tus tickets y mostrar el QR. Revisa tu conexión y vuelve a intentarlo.'],
      ['No me llega el correo', 'Mira en «no deseado». Si no está, pide a tu negocio que te reenvíe la invitación.'],
    ] },
  ],
};
