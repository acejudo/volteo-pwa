// Deja el proyecto listo para publicar con un solo comando:
//   node herramientas/preparar-publicacion.mjs
// 1. Comprueba que los archivos de texto tienen saltos de línea LF (los hashes de la CSP dependen de ello).
// 2. Recalcula la Content-Security-Policy de index.html (herramientas/actualizar-csp.mjs).
// 3. Comprueba que todos los archivos de FILES en sw.js existen.
// 4. Sube la versión de CACHE en sw.js si hay cambios publicados desde el último commit y todavía no se ha subido.
// No hace commit ni push: al final muestra los comandos.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const rel = f => path.join(root, f);
const git = (...args) => { try { return execFileSync('git', ['-C', root, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return null; } };
let ok = true;
const fail = msg => { console.error('✗ ' + msg); ok = false; };

// 1. LF
for (const f of ['index.html', 'sw.js', 'manifest.webmanifest']) {
  if (fs.existsSync(rel(f)) && fs.readFileSync(rel(f), 'utf8').includes('\r\n')) fail(`${f} tiene saltos de línea CRLF: guárdalo con LF.`);
}
if (!ok) process.exit(1);

// 2. CSP
try { execFileSync(process.execPath, [rel('herramientas/actualizar-csp.mjs')], { stdio: ['ignore', 'pipe', 'inherit'] }); console.log('✓ CSP al día'); }
catch { fail('No se pudo actualizar la CSP.'); process.exit(1); }

// 3. FILES de sw.js
let sw = fs.readFileSync(rel('sw.js'), 'utf8');
const files = (sw.match(/const FILES = \[([^\]]*)\]/) || [, ''])[1].match(/'([^']+)'/g)?.map(s => s.slice(1, -1)) || [];
for (const f of files) if (f !== './' && !fs.existsSync(rel(f))) fail(`sw.js lista ${f}, pero no existe.`);
if (ok) console.log(`✓ ${files.length} archivos de la caché presentes`);

// 4. CACHE
const m = sw.match(/const CACHE = '([^']*?)v(\d+)';/);
if (!m) { fail("No encuentro const CACHE = '…-vN'; en sw.js."); process.exit(1); }
const [, prefix, n] = m;
const headSw = git('show', 'HEAD:sw.js');
if (headSw === null) {
  console.log(`· Sin commits previos: se publica con ${prefix}v${n}.`);
} else {
  const headN = (headSw.match(/const CACHE = '[^']*?v(\d+)';/) || [])[1];
  // Cambios en archivos que llegan al jugador (no cuentan la documentación ni las herramientas).
  const changed = (git('status', '--porcelain') || '').split('\n').filter(Boolean).map(l => l.slice(3).trim())
    .filter(f => !/^(CLAUDE\.md|README\.md|herramientas\/|\.gitignore|\.gitattributes)/.test(f) && f !== 'sw.js');
  const swCode = s => s.replace(/const CACHE = '[^']*';/, '');
  const swChanged = swCode(sw) !== swCode(headSw);
  if (!changed.length && !swChanged) console.log(`· Sin cambios publicados: CACHE sigue en ${prefix}v${n}.`);
  else if (String(headN) !== n) console.log(`✓ CACHE ya subida (${prefix}v${headN} → ${prefix}v${n})`);
  else {
    const next = `${prefix}v${Number(n) + 1}`;
    sw = sw.replace(m[0], `const CACHE = '${next}';`);
    fs.writeFileSync(rel('sw.js'), sw);
    console.log(`✓ CACHE subida: ${prefix}v${n} → ${next}`);
  }
}

if (!ok) process.exit(1);
console.log('\nListo para publicar:\n  git add -A\n  git commit -m "…"\n  git push');
