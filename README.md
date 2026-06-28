# Pirámide

Juego web mobile-first para 3 a 12 personas que comparten un solo teléfono. La mesa revela una pirámide de 15 cartas desde la base hasta la corona; los jugadores declaran coincidencias, regalan cargas y pueden bluffear.

## Abrir localmente

Puedes abrir `index.html` directamente con doble clic. Para desarrollo también puedes usar cualquier servidor estático, por ejemplo `python -m http.server 8000`, y abrir `http://localhost:8000`. No hay proceso de compilación ni dependencias.

## Reglas

- **Simple:** solo pide cantidad y nombres. Muestra la pirámide, un botón para revelar y las manos públicas. Las coincidencias se iluminan y el panel indica “Regala o recibe”; la app no asigna cargas ni consume cartas.
- **Clásico:** al revelar una carta, una persona declara el mismo valor y elige un objetivo. El objetivo acepta o desafía. Un desafío correcto descubre el bluff; uno incorrecto duplica la carga.
- **Caos:** coincidencia en piso 1, duelo en piso 2, votación en piso 3, regla temporal en piso 4 y evento grupal en la cima.
- **Reglas:** coincidencia/rapidez en la base, memoria, votación, regla grupal y gran final.

La carga depende del piso. Las progresiones incluidas son equilibrada (1–5), doble (1, 2, 4, 8, 16) y personalizada. Todas las manos son públicas y permanecen visibles durante la partida. Las cartas que coinciden con el valor revelado se iluminan; una carta utilizada queda marcada y no puede repetirse.

## GitHub Pages

Publica la raíz de la rama principal desde **Settings → Pages**. Todos los enlaces son relativos y no se necesita backend. El manifiesto permite instalar la app; esta versión deliberadamente no registra un service worker.

## Estructura y personalización

- `js/game-state.js`: estado inicial y persistencia.
- `js/deck.js`: valores, pintas, barajas y reparto.
- `js/classic-mode.js`: declaraciones, bluff, poderes y puntuación.
- `js/ui.js`: pantallas, textos de retos, votaciones y reglas temporales.
- `css/styles.css`: paleta y componentes visuales.

Para agregar preguntas o reglas, edita el objeto de dinámicas en `specialPanel()` dentro de `js/ui.js`. Los poderes están definidos en `assignPowers()` dentro de `js/classic-mode.js`. Los colores viven como variables al inicio de `css/styles.css`. Los multiplicadores predeterminados están en `js/game-state.js` y se pueden cambiar desde la configuración.

## Mesa abierta

Las manos se muestran constantemente bajo la pirámide. La iluminación de coincidencias se conserva hasta revelar la siguiente carta, lo que permite jugar sin memorizar ni ocultar información.
