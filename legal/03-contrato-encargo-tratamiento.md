# Contrato de encargo del tratamiento (art. 28 RGPD)

*Versión de 23 de diciembre de 2026.*

**Responsable del tratamiento** (la "Organización"):

- Nombre o razón social: ______________________________
- NIF: ______________________________
- Domicilio: ______________________________
- Correo para notificaciones: ______________________________

**Encargado del tratamiento** (el "Encargado"): valeQR S.L., teléfono 640 510 290, titular de la plataforma valeQR.

## 1. Objeto
El Encargado trata datos personales por cuenta de la Organización para prestarle el servicio valeQR (emisión, canje y estadística de tickets con QR y mensajería con sus clientes).

## 2. Descripción del tratamiento
| Elemento | Detalle |
|---|---|
| Naturaleza y finalidad | Alojamiento, almacenamiento, consulta, envío de notificaciones y emisión de informes sobre la actividad de tickets |
| Tipos de datos | Identificativos y de contacto (nombre, email, teléfono opcional), actividad de tickets y canjes, mensajes, datos técnicos de acceso |
| Categorías de interesados | Clientes (mayores de 14 años), empleados y administradores de la Organización |
| Categorías especiales | No se tratan |
| Duración | La del servicio, más el plazo de devolución o supresión de la cláusula 3.7 |

## 3. Obligaciones del Encargado
1. Tratar los datos solo siguiendo las instrucciones documentadas de la Organización, incluidas las transferencias internacionales; informar si una instrucción infringe la normativa.
2. Garantizar la confidencialidad de las personas autorizadas.
3. Aplicar las medidas de seguridad del Anexo I.
4. No recurrir a otros encargados sin autorización; la Organización autoriza con carácter general los subencargados del Anexo II y será informada de altas o cambios con antelación para poder oponerse. Los subencargados asumen las mismas obligaciones.
5. Asistir a la Organización en el ejercicio de derechos de los interesados (acceso, rectificación, supresión, etc.), ofreciendo funciones en la aplicación y respondiendo en plazo razonable.
6. Asistir en la seguridad, notificación de brechas y evaluaciones de impacto. **Notificará las brechas a la Organización sin dilación indebida y, en todo caso, en menos de 48 horas desde que tenga constancia**.
7. Al terminar el servicio, a elección de la Organización, devolverle los datos (exportación) y suprimirlos o anonimizarlos:
   - Si la Organización pide la supresión, se hará en un máximo de 30 días; las copias de seguridad caducan en los 30 días siguientes.
   - Si no pide nada, los datos personales se suprimirán o anonimizarán a los 5 años de la baja.
   - Los registros de canjes y de auditoría se conservan sin identificar a las personas, y lo que exija una obligación legal, durante el plazo que esta marque.
8. Poner a disposición la información necesaria para demostrar el cumplimiento y permitir auditorías razonables, con preaviso.
9. Llevar un registro de las actividades de tratamiento realizadas por cuenta de la Organización.

## 4. Obligaciones de la Organización
1. Contar con base legal para tratar los datos de sus clientes y empleados e informarles (la política de privacidad de valeQR, publicada en `https://app.valeqr.es/legal/privacy`, ayuda, pero no sustituye sus obligaciones).
2. No dar de alta a menores de 14 años.
3. Gestionar correctamente los roles y accesos de su personal y mantener seguras las credenciales.
4. Atender los derechos de los interesados en su condición de responsable.

## 5. Responsabilidad y duración
El contrato dura lo que el servicio. Cada parte responde conforme a la normativa de protección de datos y a las condiciones de la relación comercial entre ambas.

## 6. Ley aplicable
Ley española y RGPD. Serán competentes los juzgados y tribunales que correspondan conforme a la ley.

---

## Anexo I — Medidas de seguridad
- Cifrado en tránsito (TLS 1.2 o superior).
- Contraseñas con argon2id; sesiones revocables; segundo factor obligatorio para el administrador de la plataforma y opcional (recomendado) para administradores y empleados de la Organización.
- Aislamiento entre Organizaciones (Row Level Security y pruebas automáticas de aislamiento).
- Registros de canjes y de auditoría inalterables; reversiones solo por el administrador de la plataforma con motivo registrado.
- Copia de seguridad diaria cifrada de la base de datos, conservada 30 días.
- Base de datos no expuesta a internet.
- Control de acceso mínimo, registro de acciones de administración y actualizaciones de seguridad.
- Procedimiento de respuesta a incidentes.

## Anexo II — Subencargados autorizados
| Proveedor | Servicio | Ubicación |
|---|---|---|
| Clouding | Alojamiento del servidor, la base de datos y las copias de seguridad | España |
| Brevo | Envío de correos transaccionales | Unión Europea |
| Servicios push del navegador de cada usuario (p. ej. Google, Mozilla o Apple) | Entrega de notificaciones push web, solo si el usuario las activa; reciben el aviso cifrado | Posible transferencia fuera del EEE con las garantías del proveedor del navegador |

---

## Firmas

En ______________________, a ____ de ______________ de ______.

| | Por la Organización | Por valeQR S.L. |
|---|---|---|
| Nombre | | |
| Cargo | | |
| Firma | | |
