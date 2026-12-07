# Volteo

Coloca fichas, encierra las del rival y dales la vuelta. Contra Gatito o a dos jugadores. Sin anuncios. Se instala como app (PWA) y funciona sin conexión.

Juega en: https://acejudo.github.io/volteo-pwa/

## Cómo se juega

Cada jugada coloca una ficha de tu color de forma que encierre en línea recta (horizontal, vertical o diagonal) una o más fichas del rival entre la nueva y otra tuya: las encerradas se dan la vuelta. Si no puedes jugar, pasas. Cuando ninguno puede jugar, gana quien tenga más fichas.

- **Contra Gatito** (el gato de la partida es tu rival): cinco niveles, de Principiante a Experto. Puedes jugar con negras (empiezas) o con blancas.
- **Dos jugadores** en el mismo dispositivo.
- Ayudas en Ajustes: marcar jugadas válidas, contador, deshacer y pista. También se puede quitar el sonido.

## Instalar en el móvil

- **iPhone / iPad**: abre la página en Safari → Compartir → Añadir a pantalla de inicio.
- **Android**: abre la página en Chrome → ⋮ → Instalar app.

## Detalles

- La partida y el récord se guardan en el navegador. No hay anuncios, analítica ni peticiones a terceros.

## Actualizar

Antes de cada publicación ejecuta `node herramientas/preparar-publicacion.mjs`: recalcula la Content-Security-Policy (que autoriza el script y el CSS de `index.html` por hash) y sube la versión de `CACHE` en `sw.js` para que los móviles descarguen la nueva versión. Mientras desarrollas, tras cambiar el script o el CSS basta con `node herramientas/actualizar-csp.mjs`.
