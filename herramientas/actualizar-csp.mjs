// Recalcula la Content-Security-Policy de index.html a partir de los hashes de su <script> y su <style>.
// Ejecútalo después de cualquier cambio en el script o en el CSS de index.html:
//   node herramientas/actualizar-csp.mjs              (actualiza la etiqueta <meta>)
//   node herramientas/actualizar-csp.mjs --comprobar  (solo comprueba; sale con código 1 si no coincide)
// No necesita dependencias. Los hashes dependen de cada byte, incluidos los saltos de línea:
// el repositorio fuerza LF con .gitattributes para que lo publicado sea idéntico a lo local.
import fs from 'node:fs';
import crypto from 'node:crypto';

const file = new URL('../index.html', import.meta.url);
const html = fs.readFileSync(file, 'utf8');
if (html.includes('\r\n')) { console.error('index.html tiene saltos de línea CRLF: guárdalo con LF.'); process.exit(1); }

const sha = s => `'sha256-${crypto.createHash('sha256').update(s, 'utf8').digest('base64')}'`;
const blocks = (re) => [...html.matchAll(re)].map(m => sha(m[1]));
const scripts = blocks(/<script>([\s\S]*?)<\/script>/g);
const styles = blocks(/<style>([\s\S]*?)<\/style>/g);
if (/<script\s+src=/.test(html)) { console.error('Hay un <script src>: añade su origen a script-src a mano.'); process.exit(1); }

const csp = [
  "default-src 'self'",
  `script-src ${scripts.join(' ')}`,
  `style-src ${styles.join(' ')}`,
  "font-src 'self'",
  "img-src 'self'",
  "manifest-src 'self'",
  "worker-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');
const tag = `<meta http-equiv="Content-Security-Policy" content="${csp}">`;

const re = /<meta http-equiv="Content-Security-Policy" content="[^"]*">/;
if (!re.test(html)) { console.error('No encuentro la etiqueta <meta http-equiv="Content-Security-Policy"> en index.html.'); process.exit(1); }
const current = html.match(re)[0];

if (process.argv.includes('--comprobar')) {
  if (current === tag) { console.log('CSP correcta.'); process.exit(0); }
  console.error('La CSP no coincide con el script o el CSS actuales. Ejecuta: node herramientas/actualizar-csp.mjs');
  process.exit(1);
}
if (current === tag) { console.log('La CSP ya estaba al día.'); }
else { fs.writeFileSync(file, html.replace(re, tag)); console.log('CSP actualizada. Recuerda subir la versión de CACHE en sw.js.'); }
