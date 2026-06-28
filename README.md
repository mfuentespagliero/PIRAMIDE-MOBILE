# Pirámide

Juego web mobile-first para 3 a 12 personas que comparten un solo teléfono. La mesa revela una pirámide de 15 cartas desde la base hasta la corona; los jugadores declaran coincidencias, regalan cargas y pueden bluffear.

## Abrir localmente

Los módulos ES requieren un servidor local. Desde la carpeta del proyecto puedes ejecutar `python -m http.server 8000` y abrir `http://localhost:8000`. No hay proceso de compilación ni dependencias.

## Reglas

- **Clásico:** al revelar una carta, una persona declara el mismo valor y elige un objetivo. El objetivo acepta o desafía. Un desafío correcto descubre el bluff; uno incorrecto duplica la carga.
- **Caos:** coincidencia en piso 1, duelo en piso 2, votación en piso 3, regla temporal en piso 4 y evento grupal en la cima.
- **Reglas:** coincidencia/rapidez en la base, memoria, votación, regla grupal y gran final.

La carga depende del piso. Las progresiones incluidas son equilibrada (1–5), doble (1, 2, 4, 8, 16) y personalizada. Una carta real de la mano se gasta tras resolver la declaración, pero permanece visible como usada durante revisiones privadas futuras.

## GitHub Pages

Publica la raíz de la rama principal desde **Settings → Pages**. Todos los enlaces son relativos y no se necesita backend. El manifiesto permite instalar la app; esta versión deliberadamente no registra un service worker.

## Estructura y personalización

- `js/game-state.js`: estado inicial y persistencia.
- `js/deck.js`: valores, pintas, barajas y reparto.
- `js/classic-mode.js`: declaraciones, bluff, poderes y puntuación.
- `js/ui.js`: pantallas, textos de retos, votaciones y reglas temporales.
- `css/styles.css`: paleta y componentes visuales.

Para agregar preguntas o reglas, edita el objeto de dinámicas en `specialPanel()` dentro de `js/ui.js`. Los poderes están definidos en `assignPowers()` dentro de `js/classic-mode.js`. Los colores viven como variables al inicio de `css/styles.css`. Los multiplicadores predeterminados están en `js/game-state.js` y se pueden cambiar desde la configuración.

## Privacidad

Las manos se insertan únicamente mientras se mantiene presionado el control de revelado y se eliminan del DOM al soltar, cambiar de pantalla o confirmar. Al restaurar una partida, la app siempre vuelve al inicio y solicita una acción explícita para continuar.
