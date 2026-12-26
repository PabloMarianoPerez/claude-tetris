'use strict';

// Menú de pausa. Se carga ANTES de game.js: así su listener de teclado (fase de
// captura en window) corre antes que el de game.js y puede bloquear los inputs del
// juego. Sólo usa globals de game.js (init, togglePause, paused, gameOver) en tiempo
// de evento, cuando ya existen.
const PauseMenu = (() => {
  const MIN_LEVEL = 1;
  const MAX_LEVEL = 10;

  const menuEl = document.getElementById('pause-menu');
  const resumeBtn = document.getElementById('pm-resume');
  const restartBtn = document.getElementById('pm-restart');
  const controlsBtn = document.getElementById('pm-controls');
  const controlsList = document.getElementById('pm-controls-list');
  const levelItem = document.getElementById('pm-level');
  const levelValue = document.getElementById('pm-level-value');
  const levelDec = document.getElementById('pm-level-dec');
  const levelInc = document.getElementById('pm-level-inc');

  const items = [resumeBtn, restartBtn, controlsBtn, levelItem];
  let selected = 0;
  let isOpen = false;
  let blockRepeat = false; // tras cerrar, ignora el auto-repeat de una tecla mantenida

  function clampLevel(n) {
    n = parseInt(n, 10);
    if (!Number.isFinite(n)) return MIN_LEVEL;
    return Math.min(MAX_LEVEL, Math.max(MIN_LEVEL, n));
  }

  let startLevel = MIN_LEVEL;
  try { startLevel = clampLevel(localStorage.getItem('startLevel')); } catch (e) { /* localStorage no disponible */ }

  function getStartLevel() { return startLevel; }

  function setStartLevel(n) {
    startLevel = clampLevel(n);
    levelValue.textContent = startLevel;
    levelDec.disabled = startLevel <= MIN_LEVEL;
    levelInc.disabled = startLevel >= MAX_LEVEL;
    try { localStorage.setItem('startLevel', String(startLevel)); } catch (e) { /* localStorage no disponible */ }
  }

  function select(i) {
    selected = (i + items.length) % items.length;
    items.forEach((el, idx) => el.classList.toggle('selected', idx === selected));
    items[selected].focus({ preventScroll: true });
  }

  function toggleControls() {
    const show = controlsList.classList.toggle('hidden') === false;
    controlsBtn.textContent = show ? 'Ocultar controles' : 'Ver controles';
    controlsBtn.setAttribute('aria-expanded', String(show));
  }

  function open() {
    isOpen = true;
    menuEl.classList.remove('hidden');
    select(0);
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    blockRepeat = true;
    menuEl.classList.add('hidden');
    if (menuEl.contains(document.activeElement)) document.activeElement.blur();
  }

  function activate() {
    const el = items[selected];
    if (el === levelItem) return; // el nivel se cambia con ←/→
    el.click();
  }

  resumeBtn.addEventListener('click', () => { if (paused) togglePause(); });
  restartBtn.addEventListener('click', () => { init(); });
  controlsBtn.addEventListener('click', toggleControls);
  levelDec.addEventListener('click', e => { e.stopPropagation(); setStartLevel(startLevel - 1); select(3); });
  levelInc.addEventListener('click', e => { e.stopPropagation(); setStartLevel(startLevel + 1); select(3); });
  items.forEach((el, idx) => el.addEventListener('mouseenter', () => { if (isOpen) select(idx); }));

  window.addEventListener('keydown', e => {
    if (!isOpen) {
      if (blockRepeat && e.repeat) { e.stopImmediatePropagation(); e.preventDefault(); return; }
      blockRepeat = false;
      return;
    }
    // menú abierto: ninguna tecla llega al juego (salvo S = tema, que es inofensiva)
    if (e.code === 'KeyS') return;
    e.stopImmediatePropagation();
    e.preventDefault();
    if (e.repeat && (e.code === 'KeyP' || e.code === 'Escape' || e.code === 'Enter')) return;
    switch (e.code) {
      case 'KeyP':
      case 'Escape':
        if (paused) togglePause();
        break;
      case 'ArrowUp':
        select(selected - 1);
        break;
      case 'ArrowDown':
        select(selected + 1);
        break;
      case 'ArrowLeft':
        if (items[selected] === levelItem) setStartLevel(startLevel - 1);
        break;
      case 'ArrowRight':
        if (items[selected] === levelItem) setStartLevel(startLevel + 1);
        break;
      case 'Enter':
      case 'NumpadEnter':
        // Space NO activa: es la tecla de hard drop y un toque por costumbre reanudaría el juego
        activate();
        break;
    }
  }, true);

  window.addEventListener('keyup', () => { blockRepeat = false; }, true);

  setStartLevel(startLevel);

  return { open, close, getStartLevel };
})();
