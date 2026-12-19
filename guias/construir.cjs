/* Construye un PDF de guía a partir de un fichero de contenido (`contenido/*.cjs`) y las capturas.
 * Uso: node construir.cjs <contenido.cjs> <salida.pdf> [carpeta-de-capturas] */
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require(path.resolve(__dirname, '../../valeQR-app/node_modules/@playwright/test'));

const [contenidoArg, salidaArg, capturasArg] = process.argv.slice(2);
if (!contenidoArg || !salidaArg) { console.error('Uso: node construir.cjs <contenido.cjs> <salida.pdf> [capturas]'); process.exit(1); }
const g = require(path.resolve(contenidoArg));
const capturas = path.resolve(capturasArg || path.join(__dirname, 'capturas'));
const logo = fs.readFileSync(path.resolve(__dirname, '../assets/logo.svg'), 'utf8');
const css = fs.readFileSync(path.join(__dirname, 'estilos.css'), 'utf8');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
// **negrita** para nombres de botones y menús, solo en los textos de la guía.
const fmt = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<span class="boton">$1</span>');

let n = 0;
function paso(p) {
  if (p.capitulo) return `<h2 class="cap ${p.salto ? 'salto' : ''}">${fmt(p.capitulo)}</h2>`;
  n += 1;
  const img = (name) => {
    const file = path.join(capturas, name + '.png');
    if (!fs.existsSync(file)) throw new Error('Falta la captura ' + name);
    return pathToFileURL(file).href;
  };
  const texto = [
    ...(p.p || []).map((x) => `<p>${fmt(x)}</p>`),
    p.ul ? `<ul>${p.ul.map((x) => `<li>${fmt(x)}</li>`).join('')}</ul>` : '',
    p.ol ? `<ol>${p.ol.map((x) => `<li>${fmt(x)}</li>`).join('')}</ol>` : '',
    p.tabla ? `<table><tr>${p.tabla[0].map((h) => `<th>${fmt(h)}</th>`).join('')}</tr>${p.tabla.slice(1).map((r) => `<tr>${r.map((c) => `<td>${fmt(c)}</td>`).join('')}</tr>`).join('')}</table>` : '',
    p.consejo ? `<div class="consejo"><b>Consejo</b>${fmt(p.consejo)}</div>` : '',
    p.aviso ? `<div class="aviso"><b>Ojo</b>${fmt(p.aviso)}</div>` : '',
  ].join('');
  const imgs = (p.img ? (Array.isArray(p.img) ? p.img : [p.img]) : []);
  const num = p.sinNumero ? '' : `<span class="n">${n}</span>`;
  const cab = `<h3>${num}${fmt(p.t)}</h3>`;
  if (p.ancho) return `<section class="paso ancha ${p.salto ? 'salto' : ''}">${cab}${texto}${imgs.map((i) => `<figure class="fig"><img src="${img(i)}"><figcaption>${fmt(p.cap || '')}</figcaption></figure>`).join('')}</section>`;
  if (imgs.length) return `<section class="paso movil ${p.salto ? 'salto' : ''}"><div>${cab}${texto}</div><div>${imgs.map((i) => `<figure class="fig"><img src="${img(i)}"><figcaption>${fmt(p.cap || '')}</figcaption></figure>`).join('')}</div></section>`;
  return `<section class="paso ${p.salto ? 'salto' : ''}">${cab}${texto}</section>`;
}

const indice = g.pasos.filter((p) => p.capitulo).map((p) => `<li>${fmt(p.capitulo)}</li>`).join('');
const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${esc(g.titulo)}</title><style>${css}</style></head><body>
<div class="portada"><div class="logo">${logo}</div><h1>${fmt(g.titulo)}</h1><div class="sub">${fmt(g.subtitulo)}</div>
<div style="margin-top:12mm"><span class="rol">${fmt(g.rol)}</span></div>
<div class="pie">${fmt(g.pie)}</div></div>
<div class="contenido"><div class="indice"><h2 class="cap">Qué encontrarás aquí</h2><ol>${indice}</ol>${g.introduccion ? g.introduccion.map((x) => `<p>${fmt(x)}</p>`).join('') : ''}</div>
${g.pasos.map(paso).join('\n')}</div></body></html>`;

(async () => {
  const tmp = path.join(__dirname, `.tmp-${path.basename(salidaArg)}.html`);
  fs.writeFileSync(tmp, html);
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' });
  const page = await b.newPage();
  await page.goto(pathToFileURL(tmp).href);
  await page.waitForLoadState('networkidle');
  await page.pdf({
    path: path.resolve(salidaArg), format: 'A4', printBackground: true, displayHeaderFooter: true,
    headerTemplate: '<span></span>',
    footerTemplate: `<div style="width:100%;font-size:8pt;color:#64748b;padding:0 20mm;display:flex;box-sizing:border-box;justify-content:space-between"><span>valeQR · ${esc(g.rol)}</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`,
    preferCSSPageSize: true,
  });
  await b.close();
  fs.unlinkSync(tmp);
  console.log('PDF', salidaArg);
})();
