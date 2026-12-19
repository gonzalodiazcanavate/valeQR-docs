/* Capturas reales de la web para las guías (solo desarrollo). Ver README.md.
 * Requisitos: API en :3010 con la semilla (`seed:dev`) y la web en :5174 (proxy a esa API); ver README. */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { chromium } = require(path.resolve(__dirname, '../../valeQR-app/node_modules/@playwright/test'));

const BASE = process.env.GUIAS_WEB || 'http://localhost:5174';
const OUT = process.env.GUIAS_CAPTURAS || path.resolve(__dirname, 'capturas');
const PASS = 'Prueba-dev-1234';
const MOBILE = { width: 390, height: 844 };
const DESKTOP = { width: 1280, height: 800 };
fs.mkdirSync(OUT, { recursive: true });

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function totp(secret) {
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = 0, val = 0;
  const key = [];
  for (const ch of secret) { val = (val << 5) | A.indexOf(ch); bits += 5; if (bits >= 8) { key.push((val >>> (bits - 8)) & 255); bits -= 8; } }
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const h = crypto.createHmac('sha1', Buffer.from(key)).update(buf).digest();
  const o = h[19] & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1e6).padStart(6, '0');
}

let browser;
async function open(viewport, extra = {}) {
  const ctx = await browser.newContext({ viewport, locale: 'es-ES', deviceScaleFactor: 2, ...extra });
  const page = await ctx.newPage();
  return page;
}
async function login(page, email, secret) {
  await page.goto(BASE + '/login');
  await page.getByLabel(/correo/i).fill(email);
  await page.getByLabel(/contraseña/i).fill(PASS);
  return async () => {
    await page.getByRole('button', { name: /entrar|acceder|iniciar/i }).click();
    await wait(2200);
    if (secret) {
      await page.getByLabel(/código de 6/i).fill(totp(secret));
      await page.getByRole('button', { name: 'Verificar' }).click();
      await wait(2200);
    }
  };
}
async function shot(page, name, opts = {}) {
  await wait(opts.wait ?? 700);
  await page.screenshot({ path: path.join(OUT, name + '.png'), style: '[data-dev-box]{display:none !important}', ...opts.shot });
  console.log('captura', name);
}
async function clip(page, name, locator, pad = 12) {
  await wait(600);
  const box = await locator.boundingBox();
  const vp = page.viewportSize();
  const x = Math.max(0, box.x - pad), y = Math.max(0, box.y - pad);
  await page.screenshot({
    path: path.join(OUT, name + '.png'),
    clip: { x, y, width: Math.min(vp.width - x, box.width + pad * 2), height: Math.min(vp.height - y, box.height + pad * 2) },
  });
  console.log('recorte', name);
}
const hideDevBox = (page) =>
  page.evaluate(() => {
    for (const el of document.querySelectorAll('div,form,fieldset')) {
      if (/solo desarrollo/.test(el.textContent || '') && el.querySelector('input') && el.querySelectorAll('input').length === 1 && el.textContent.length < 80) el.setAttribute('data-dev-box', '1');
    }
  });
const dismissBanner = (page) => page.getByRole('button', { name: 'Ahora no' }).first().click({ timeout: 1500 }).catch(() => {});

(async () => {
  browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' });

  if (!process.env.GUIAS_SOLO) {
  // ---------- CLIENTE (móvil) ----------
  const c = await open(MOBILE);
  await c.goto(BASE + '/login');
  await shot(c, 'c01-entrar');
  await (await login(c, 'cliente1@example.test'))();
  const memberships = await c.evaluate(async () => (await (await fetch('/v1/me/memberships')).json()).items);
  const demo = memberships.find((m) => /Demo/.test(m.organization?.name ?? m.org_name ?? JSON.stringify(m)));
  const ORG = demo.organization_id ?? demo.organization?.id ?? demo.org_id;
  console.log('org', ORG);
  await c.goto(`${BASE}/o/${ORG}/tickets/mine`);
  await dismissBanner(c);
  await shot(c, 'c02-mis-tickets');
  await c.getByRole('button', { name: /mostrar u ocultar el menú/i }).click();
  await shot(c, 'c03-menu');
  await c.getByRole('button', { name: /mostrar u ocultar el menú/i }).click();
  await c.goto(`${BASE}/o/${ORG}/tickets/mine`);
  await c.locator('a[href*="tickets/mine/"]').first().click();
  await shot(c, 'c04-detalle-ticket', { wait: 1500 });
  let qrToken = null;
  c.on('response', async (r) => {
    if (/\/tickets\/[^/]+\/qr$/.test(r.url()) && r.request().method() === 'POST') qrToken = (await r.json()).token;
  });
  await c.getByRole('button', { name: 'Mostrar QR' }).click();
  await wait(2000);
  await shot(c, 'c05-qr-en-pantalla');
  if (!qrToken) throw new Error('sin token QR');

  // ---------- EMPLEADO (móvil) ----------
  const e = await open(MOBILE);
  await (await login(e, 'empleado.centro@example.test'))();
  await e.goto(`${BASE}/o/${ORG}/scan`);
  await dismissBanner(e);
  await hideDevBox(e);
  await shot(e, 'e01-escanear');
  // Cámara de pega: sin cámara en esta máquina, se rellena la entrada de desarrollo y se oculta en la captura.
  await e.getByLabel(/contenido del qr/i).fill(qrToken);
  await e.getByRole('button', { name: 'Comprobar' }).click();
  await wait(1500);
  await shot(e, 'e02-ticket-leido');
  await e.getByRole('button', { name: 'Confirmar canje' }).click();
  await wait(1500);
  await shot(e, 'e03-canjeado');
  await shot(c, 'c06-canjeado-aviso');
  await c.getByRole('button', { name: 'Entendido' }).click().catch(() => {});
  await e.getByRole('button', { name: 'Escanear otro' }).click();
  await wait(500);
  await hideDevBox(e);
  await e.getByLabel(/contenido del qr/i).fill(qrToken);
  await e.getByRole('button', { name: 'Comprobar' }).click();
  await wait(1500);
  await shot(e, 'e04-no-canjeado');
  await e.goto(`${BASE}/o/${ORG}/scan`);
  await wait(1500);
  await hideDevBox(e);
  await e.evaluate(() => window.scrollTo(0, 400));
  await shot(e, 'e05-mis-numeros');
  await e.goto(`${BASE}/o/${ORG}/redemptions`);
  await shot(e, 'e06-canjes', { wait: 1500 });
  await e.getByRole('button', { name: /mostrar u ocultar el menú/i }).click();
  await shot(e, 'e07-menu');

  // ---------- CLIENTE (continuación) ----------
  await c.goto(`${BASE}/o/${ORG}/tickets/mine`);
  await c.locator('a[href*="tickets/mine/"]').nth(1).click();
  await wait(1200);
  await c.getByRole('tab', { name: 'Impreso' }).click();
  await shot(c, 'c07-qr-impreso', { wait: 2000 });
  await c.goto(`${BASE}/o/${ORG}/redemptions`);
  await shot(c, 'c08-mis-canjes', { wait: 1500 });
  await c.goto(`${BASE}/o/${ORG}/conversations`);
  await c.getByRole('button', { name: 'Nueva conversación' }).click();
  await wait(500);
  await c.getByLabel('Asunto').fill('No me dieron el lavado completo');
  await c.getByLabel('Tipo').selectOption({ label: 'Reclamación' }).catch(() => {});
  await shot(c, 'c09-nueva-conversacion');
  await c.getByRole('button', { name: 'Crear conversación' }).click();
  await wait(1500);
  await c.getByLabel('Mensaje', { exact: true }).fill('Hola, el viernes pagué un lavado completo y me hicieron el básico. ¿Me lo podéis revisar?');
  await c.getByRole('button', { name: 'Enviar' }).click();
  await wait(1500);
  await shot(c, 'c10-conversacion');
  await c.goto(`${BASE}/account`);
  await shot(c, 'c11-mi-cuenta', { wait: 1200 });

  // ---------- ADMINISTRADOR (escritorio) ----------
  const a = await open(DESKTOP);
  await (await login(a, 'admin@example.test'))();
  await a.goto(`${BASE}/o/${ORG}/stats`);
  await shot(a, 'a01-estadisticas-banner', { wait: 1800 });
  await dismissBanner(a);
  await shot(a, 'a02-estadisticas', { wait: 800 });
  await a.evaluate(() => (document.scrollingElement || document.body).scrollTo(0, 650));
  await shot(a, 'a03-estadisticas-rankings');
  await a.goto(`${BASE}/o/${ORG}/members`);
  await shot(a, 'a04-miembros', { wait: 1500 });
  await a.getByRole('button', { name: 'Nuevo miembro' }).click();
  await a.getByLabel('Correo electrónico').fill('nuevo.cliente@example.test');
  await a.getByLabel('Nombre y apellidos').fill('Nuria Nueva');
  await shot(a, 'a05-nuevo-miembro');
  await a.getByRole('button', { name: 'Cancelar' }).click();
  await a.getByRole('button', { name: 'Gestionar' }).first().click();
  await shot(a, 'a06-gestionar-miembro');
  await a.getByRole('button', { name: 'Cerrar' }).first().click();
  await a.getByRole('tab', { name: 'Invitaciones' }).click();
  await shot(a, 'a07-invitaciones', { wait: 1200 });
  await a.goto(`${BASE}/o/${ORG}/members`);
  await a.getByRole('button', { name: 'Emitir tickets' }).first().click();
  await wait(800);
  await a.getByRole('checkbox').first().check();
  await a.getByLabel('Tipo de ticket').selectOption({ index: 1 });
  await shot(a, 'a08-emitir-tickets');
  await a.keyboard.press('Escape');
  await a.goto(`${BASE}/o/${ORG}/tickets`);
  await shot(a, 'a09-tickets', { wait: 1500 });
  await a.locator('tr', { hasText: 'Activo' }).getByRole('button', { name: 'Ver' }).first().click();
  await shot(a, 'a10-ticket-detalle', { wait: 1500 });
  await a.goto(`${BASE}/o/${ORG}/conversations`);
  await shot(a, 'a11-mensajes', { wait: 1500 });
  await a.locator('a[href*="conversations/"]').first().click();
  await wait(1500);
  await a.getByLabel('Mensaje', { exact: true }).fill('Hola Carla, lo sentimos. Lo hemos revisado y te damos un lavado completo gratis.');
  await shot(a, 'a12-responder');
  await a.getByRole('button', { name: 'Enviar' }).click();
  await wait(1200);
  await a.goto(`${BASE}/o/${ORG}/ticket-types`);
  await shot(a, 'a13-tipos-de-ticket', { wait: 1500 });
  await a.getByRole('button', { name: 'Nuevo tipo' }).click();
  await a.getByLabel('Nombre').fill('Encerado');
  await shot(a, 'a14-nuevo-tipo');
  await a.goto(`${BASE}/o/${ORG}/locations`);
  await shot(a, 'a15-sedes', { wait: 1500 });
  await a.goto(`${BASE}/o/${ORG}/redemptions`);
  await shot(a, 'a16-canjes', { wait: 1500 });
  await a.goto(`${BASE}/o/${ORG}/settings`);
  await shot(a, 'a17-ajustes', { wait: 1800 });
  await a.evaluate(() => (document.scrollingElement || document.body).scrollTo(0, 700));
  await shot(a, 'a18-ajustes-plan');
  await a.goto(`${BASE}/account/mfa`);
  await shot(a, 'a19-verificacion-dos-pasos', { wait: 1200 });

  // ---------- CLIENTE: ve la respuesta ----------
  await c.goto(`${BASE}/o/${ORG}/conversations`);
  await c.locator('a[href*="conversations/"]').first().click();
  await shot(c, 'c12-respuesta', { wait: 1500 });
  await c.goto(`${BASE}/o/${ORG}/tickets/mine`);
  await c.getByRole('button', { name: /avisos|notificaciones/i }).first().click();
  await shot(c, 'c13-avisos', { wait: 1200 });

  }
  // ---------- ADMINISTRADOR DE PLATAFORMA (escritorio) ----------
  const p = await open(DESKTOP);
  // Primer acceso: la cuenta de plataforma tiene que dar de alta la verificación en dos pasos.
  await (await login(p, 'plataforma@example.test'))();
  const secret = (await p.innerText('body')).match(/\b[A-Z2-7]{32}\b/)[0];
  await shot(p, 'p00-alta-dos-pasos', { wait: 1200 });
  await p.getByLabel(/código de 6/i).fill(totp(secret));
  await p.getByRole('button', { name: 'Activar' }).click();
  await wait(2500);
  await shot(p, 'p00b-codigos-recuperacion');
  await p.getByLabel('He guardado los códigos en un lugar seguro').check();
  await p.getByRole('button', { name: 'Continuar' }).click();
  await wait(2000);
  await shot(p, 'p00c-dos-pasos-activados');
  await p.goto(BASE + '/platform/orgs');
  await wait(2000);
  await p.getByRole('button', { name: /menú de perfil/i }).click();
  await p.getByRole('menuitem', { name: /cerrar sesión/i }).click();
  await wait(1500);
  await (await login(p, 'plataforma@example.test'))();
  await p.getByLabel(/código de 6/i).waitFor();
  await shot(p, 'p00d-codigo-al-entrar');
  await p.getByLabel(/código de 6/i).fill(totp(secret));
  await p.getByRole('button', { name: 'Verificar' }).click();
  await wait(2500);
  await shot(p, 'p01-organizaciones', { wait: 1500 });
  await p.getByRole('button', { name: 'Nueva organización' }).click();
  await shot(p, 'p02-nueva-organizacion');
  await p.keyboard.press('Escape');
  await p.goto(`${BASE}/platform/orgs`);
  await p.getByRole('button', { name: 'Invitar organización' }).click();
  await shot(p, 'p03-invitar-organizacion');
  await p.goto(`${BASE}/platform/redemptions`);
  await shot(p, 'p04-canjes');
  const optDemo = await p.locator('option', { hasText: 'Lavadero Demo' }).first().getAttribute('value');
  await p.getByLabel('Organización').selectOption(optDemo);
  await p.getByRole('button', { name: 'Buscar' }).click();
  await shot(p, 'p04b-canjes-resultado', { wait: 1500 });
  await p.getByRole('button', { name: /Revertir/ }).first().click();
  await shot(p, 'p04c-revertir-canje');
  await p.keyboard.press('Escape');
  await p.goto(`${BASE}/platform/users`);
  await shot(p, 'p05-usuarios', { wait: 1500 });
  await p.getByRole('button', { name: 'Ver' }).first().click();
  await shot(p, 'p06-usuario', { wait: 1500 });
  await p.goto(`${BASE}/platform/audit`);
  await shot(p, 'p07-auditoria', { wait: 1500 });

  await browser.close();
})().catch((err) => { console.error(err); process.exit(1); });
