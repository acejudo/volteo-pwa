# Volteo: contexto del proyecto

Juego de fichas que se voltean en un tablero 8×8 (reglas del reversi clásico), contra el móvil con 5 niveles o a dos jugadores en el mismo dispositivo. Proyecto personal **sin anuncios, sin dependencias y sin paso de compilación**. Se publica en GitHub Pages y se instala como PWA.

No usar el nombre «Othello» (marca registrada) en el juego: se llama **Volteo**.

## Principios (no romperlos)

- **Simple**: HTML + CSS + JS plano en un único `index.html`. Sin frameworks, sin npm, sin bundler.
- **Táctil primero**: móvil, vertical, una sola pantalla sin scroll. Las casillas miden unos 40 px a 360 px de ancho (inevitable con 8×8); los botones, 44 px.
- **Funciona solo**: `index.html` funciona aunque se abra sin el resto de archivos. El resto sirve para la PWA.
- **Sin anuncios, analítica ni peticiones a terceros.** Sin fuente alojada: usa la del sistema.
- Textos de la interfaz en **español**.
- Ayudas por defecto: marcar jugadas válidas **sí**, contador de fichas **sí**, deshacer **sí**, pista **no** (se activa en Ajustes), mascota **sí**, sonido **sí**. La primera partida es contra Gatito en nivel 1 (Principiante), con negras.

## Archivos

| Archivo | Qué es |
|---|---|
| `index.html` | Todo el juego: CSP, estilos, marcado y lógica. Al final del script registra el service worker. |
| `sw.js` | Service worker: caché para jugar sin conexión. Constante `CACHE` con la versión. |
| `manifest.webmanifest` | Manifiesto PWA. |
| `icon.svg`, `icon-192.png`, `icon-512.png` | Iconos. Los PNG se generan desde el SVG (`scripts/iconos.mjs` de la skill juego-web-pwa). |
| `herramientas/actualizar-csp.mjs` | Recalcula la CSP de `index.html`. |
| `herramientas/preparar-publicacion.mjs` | Antes de publicar: LF, CSP, `FILES` y subida de `CACHE` si hace falta. |
| `.gitattributes`, `.gitignore` | LF obligatorio (hashes de la CSP) y archivos locales ignorados. |

**Antes de publicar: `node herramientas/preparar-publicacion.mjs`** (sube `CACHE` en `sw.js` solo si hace falta; no editarla a mano). Si se añade un archivo, inclúyelo en `FILES`. La instalación usa `cache: 'reload'`; no quitarlo. Al activarse borra solo las cachés con su prefijo `volteo-`: el almacén de cachés lo comparten todos los juegos de `usuario.github.io`.

## Seguridad: Content-Security-Policy por hash

- **Después de cualquier cambio en el `<script>` o el `<style>`: `node herramientas/actualizar-csp.mjs`** (y `--comprobar` antes de un commit). Si no, el juego sale en blanco.
- Solo un `<script>` y un `<style>` en línea. Nada de `onclick=`, `style="…"` ni HTML como texto: `createElement`, `textContent` y `el.style` / `style.setProperty` (el retraso de cada volteo va por `style.animationDelay`).
- Saltos de línea LF siempre.
- Lo que se carga de `localStorage` (`volteo-v1`) se valida en `check()` y se reconstruye.
- Todo lo que cambie `S` empieza con `if(busy)return;`. `busy` cubre la animación de la jugada **y** el turno de la IA.
- Live Server: su recarga automática queda bloqueada por la CSP; recargar a mano.

## Estructura de `index.html`

Secciones del script marcadas con `/* ---------- … ---------- */`:

- **reglas**: tablero de 64 casillas (`fila*8+col`; 0 vacía, 1 negra, 2 blanca; empiezan negras). `RAYS` precalcula los rayos de cada casilla. `flips`, `legal`, `moves`, `mobility`, `apply`, `count`, `over`. Funciones puras.
- **IA**: `evaluate` (tabla de valores `W` con esquinas, penalización de casillas junto a esquina vacía, movilidad y, al final, fichas). `search` es negamax alfa-beta en el sitio con corte por tiempo (`throw TIME`); `deep` hace profundización iterativa y, con pocas casillas libres, intenta resolver el final exacto. `choose(b,p,nivel)`:
  1. Principiante: al azar.
  2. Fácil: la que más voltea (25 % al azar).
  3. Normal: un paso con `evaluate` y ruido.
  4. Difícil: profundidad 4 (350 ms), final exacto con ≤8 libres (500 ms).
  5. Experto: hasta profundidad 12 en 650 ms, final exacto con ≤12 libres (900 ms).
  La pista usa el nivel 4. Corre en el hilo principal (un Worker desde blob lo bloquearía la CSP); los límites de tiempo acotan el bloqueo.
- **estado y guardado**: `S = {b, t, l (última jugada), m, hist, mode, lv, hu, cfg, done, opts, st}`. `cfg` es la configuración de la *siguiente* partida; `mode/lv/hu` la de la actual. `st[nivel-1] = [ganadas, perdidas, empates]`. `done` evita contar dos veces un resultado. `hist` guarda `{b,t,l,m}` antes de cada jugada (los pasos de turno no).
- **dibujo**: `render(anim)` rehace las 64 casillas; con `anim` anima la ficha nueva (`.new`) y las volteadas (`.toB/.toW`, retraso según distancia). Marcador en `.bar`. `fit()` de la plantilla.
- **sonido**: Web Audio sintetizado, sin archivos. `unlock()` crea o reanuda el `AudioContext` en `pointerdown`/`pointerup`/`keydown` (en táctil el gesto válido es al levantar el dedo). `sfx(kind, retrasos)`: `place` (golpe + un clic por ficha volteada, sincronizado con la mitad del giro, máximo 12, escala ascendente), `bad`, `pass`, `win`, `lose`, `draw`, y la voz del gato con `cat()` (sierra por paso banda): `meow` al tocarlo (receta de la skill) y `giggle` («jijiji») cuando se burla, al acabar de girar las fichas. Todo pasa por la salida común `OUT` (ganancia 0,9); pico medido ≤0,3 (límite ~0,5). Solo suena si `S.opts.snd` y el contexto está `running`; así la IA que juega al cargar la página no acumula sonidos.
- **partida**: `doMove` (jugada + animación), `advance` (juega la IA, aplica pasos de turno con aviso, detecta el final), `play` (toque humano), `kick` (arranca la IA si le toca al cargar o en partida nueva), `newGame`. Deshacer contra el móvil retrocede hasta la jugada anterior del jugador; desactivado con la partida terminada.
- **reacciones del gato**: `react()` tras cada jugada: esquina, gran volteo (>4; con ≥8 cara de fiesta y dice cuántas), «ya casi», ánimo cada 5–8 jugadas; esquina de la IA → preocupado; volteo de >4 de la IA → cara `tease` (guiño y lengua) y «¡Jijiji!».
- **final de partida**: `finish(justNow)` apunta el récord, tarjeta `#win` con marcador y récord del nivel, explosión de fichas si gana el jugador.
- **ajustes**: modo, dificultad y color. Si no hay progreso, cambiar uno empieza partida nueva al momento; si lo hay, queda pendiente y aparece «Nueva partida con estos cambios» (doble toque).

## Probar

- Local: Live Server o `python -m http.server`. El service worker solo se registra en https.
- Motor en Node: extraer el código entre `/* ---------- reglas` y `/* ---------- estado` con `new Function` y enfrentar niveles. Medido (PC): cada nivel gana con claridad al anterior; nivel 5 tarda ≤0,7 s por jugada.
- Casos apretados: 360 px con el botón de pista activado (4 botones + gato + título); Ajustes en 360 px hace scroll dentro de la tarjeta.

## Despliegue

Repositorio [`acejudo/volteo-pwa`](https://github.com/acejudo/volteo-pwa), Pages desde `main` en la raíz: `https://acejudo.github.io/volteo-pwa/`.

## Decisiones tomadas

- Nombre «Volteo» en lugar de «Othello» (marca registrada).
- El rival de la IA se llama **Gatito** en la interfaz («Contra Gatito», marcador, «Gana Gatito»), no «el móvil».
- La pista viene desactivada por decisión del usuario.
- Reiniciar arma con el primer toque solo si el jugador ya ha movido y la partida no ha terminado.
- Sin RNG con semilla: no hay niveles que reproducir; la IA usa `Math.random` para variar.

## Ideas pendientes

- Estadísticas más completas (rachas) o revisar la partida jugada a jugada.
- IA en un Worker propio (`worker.js` en `FILES`) si el nivel 5 se nota lento en móviles antiguos.
