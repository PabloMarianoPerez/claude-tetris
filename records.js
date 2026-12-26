'use strict';

// Tabla de records local (localStorage 'records').
// Se carga DESPUÉS de game.js: usa init() de game.js para el botón Jugar y
// game.js llama a Records.onNewGame() / Records.onGameOver() en tiempo de ejecución.
window.Records = (() => {
  const KEY = 'records';
  const TOP_N = 5;
  const NAME_MAX = 12;

  const startScreen = document.getElementById('start-screen');
  const playBtn = document.getElementById('play-btn');
  const startTable = document.getElementById('start-records');
  const startStats = document.getElementById('start-stats');
  const startResetBtn = document.getElementById('start-reset-btn');
  const goSection = document.getElementById('gameover-records');
  const goMsg = document.getElementById('record-msg');
  const goForm = document.getElementById('record-form');
  const nameInput = document.getElementById('record-name');
  const saveBtn = document.getElementById('record-save-btn');
  const goTable = document.getElementById('gameover-records-table');
  const goStats = document.getElementById('gameover-stats');
  const goResetBtn = document.getElementById('gameover-reset-btn');

  let pending = null;      // entrada de la partida actual aún no guardada
  let highlight = null;    // entrada a resaltar en la tabla de game over

  function num(v) {
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
  }

  function cleanName(v) {
    return String(v ?? '').trim().slice(0, NAME_MAX);
  }

  function load() {
    let data = null;
    try { data = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* JSON inválido o sin localStorage */ }
    if (!data || typeof data !== 'object') data = {};
    const top = Array.isArray(data.top) ? data.top : [];
    return {
      top: top
        .filter(r => r && typeof r === 'object')
        .map(r => ({
          name: cleanName(r.name) || 'Jugador',
          score: num(r.score),
          lines: num(r.lines),
          combo: num(r.combo),
          date: typeof r.date === 'string' ? r.date : '',
        }))
        .sort((a, b) => b.score - a.score)
        .slice(0, TOP_N),
      bestCombo: num(data.bestCombo),
      maxLines: num(data.maxLines),
      lastName: cleanName(data.lastName),
    };
  }

  function save(data) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* localStorage no disponible */ }
  }

  function insertIndex(top, score) {
    if (score <= 0) return -1;
    let i = top.findIndex(r => r.score < score);
    if (i === -1) i = top.length;
    return i < TOP_N ? i : -1;
  }

  // filas: array de entradas; hl: entrada a resaltar (por identidad)
  function renderTable(table, rows, hl) {
    table.replaceChildren();
    const head = table.createTHead().insertRow();
    for (const h of ['#', 'Nombre', 'Pts', 'Lín', 'Combo']) {
      const th = document.createElement('th');
      th.textContent = h;
      head.appendChild(th);
    }
    const body = table.createTBody();
    if (!rows.length) {
      const cell = body.insertRow().insertCell();
      cell.colSpan = 5;
      cell.className = 'records-empty';
      cell.textContent = 'Sin records todavía';
      return;
    }
    rows.forEach((r, i) => {
      const tr = body.insertRow();
      if (r === hl) tr.className = 'records-current';
      for (const v of [i + 1, r.name, r.score.toLocaleString(), r.lines, r.combo]) {
        tr.insertCell().textContent = v;
      }
    });
  }

  function renderStats(el, data, newCombo, newLines) {
    el.replaceChildren();
    const items = [
      ['Mejor combo', data.bestCombo, newCombo],
      ['Líneas máx.', data.maxLines, newLines],
    ];
    for (const [label, value, isNew] of items) {
      const span = document.createElement('span');
      span.textContent = `${label}: ${value}${isNew ? ' ★' : ''}`;
      if (isNew) span.className = 'records-new';
      el.appendChild(span);
    }
  }

  function renderStart() {
    const data = load();
    renderTable(startTable, data.top, null);
    renderStats(startStats, data, false, false);
  }

  function renderGameOver(newCombo, newLines) {
    const data = load();
    let rows = data.top;
    const idx = pending ? insertIndex(data.top, pending.score) : -1;
    if (pending && idx === -1) {
      // el top cambió (p.ej. otra pestaña guardó records): ya no entra
      pending = null;
      showNoRecord();
    }
    if (pending) {
      // vista previa: la partida actual insertada en su puesto
      goMsg.textContent = `¡Nuevo récord! Puesto #${idx + 1}`;
      rows = data.top.slice();
      rows.splice(idx, 0, pending);
      rows = rows.slice(0, TOP_N);
      highlight = pending;
    } else if (highlight) {
      highlight = rows.find(r => r.date === highlight.date && r.score === highlight.score) || null;
    }
    renderTable(goTable, rows, highlight);
    renderStats(goStats, data, newCombo, newLines);
  }

  function showNoRecord() {
    goMsg.textContent = 'No entraste en el top 5';
    goMsg.classList.remove('records-new');
    goForm.classList.add('hidden');
  }

  function commitPending() {
    if (!pending) return;
    const data = load();
    const idx = insertIndex(data.top, pending.score);
    pending.name = cleanName(nameInput.value) || data.lastName || 'Jugador';
    if (idx !== -1) {
      data.top.splice(idx, 0, pending);
      data.top = data.top.slice(0, TOP_N);
    }
    data.lastName = pending.name;
    save(data);
    highlight = pending;
    pending = null;
  }

  function onSave() {
    if (!pending) return;
    const entry = pending;
    commitPending();
    goForm.classList.add('hidden');
    goMsg.textContent = `¡Guardado, ${entry.name}!`;
    nameInput.blur();
    saveBtn.blur();
    renderGameOver(goStats.dataset.newCombo === '1', goStats.dataset.newLines === '1');
  }

  function onGameOver(stats) {
    const data = load();
    const entry = {
      name: '',
      score: num(stats.score),
      lines: num(stats.lines),
      combo: num(stats.combo),
      date: new Date().toISOString(),
    };
    // mejor combo y líneas máximas: globales, se actualizan siempre
    const newCombo = entry.combo > data.bestCombo;
    const newLines = entry.lines > data.maxLines;
    if (newCombo) data.bestCombo = entry.combo;
    if (newLines) data.maxLines = entry.lines;
    if (newCombo || newLines) save(data);
    goStats.dataset.newCombo = newCombo ? '1' : '0';
    goStats.dataset.newLines = newLines ? '1' : '0';

    highlight = null;
    const idx = insertIndex(data.top, entry.score);
    if (idx !== -1) {
      pending = entry;
      entry.name = data.lastName || 'Jugador';
      goMsg.classList.add('records-new');
      nameInput.value = data.lastName;
      goForm.classList.remove('hidden');
      // sin select(): teclas de juego que lleguen tarde no deben reemplazar el nombre
      setTimeout(() => {
        if (pending === entry) { nameInput.focus(); nameInput.setSelectionRange(nameInput.value.length, nameInput.value.length); }
      }, 300);
    } else {
      pending = null;
      showNoRecord();
    }
    renderGameOver(newCombo, newLines);
    goSection.classList.remove('hidden');
  }

  function onNewGame() {
    // si se reinicia sin pulsar Guardar, el record se guarda con el nombre por defecto
    commitPending();
    highlight = null;
    nameInput.blur();
    goSection.classList.add('hidden');
    startScreen.classList.add('hidden');
  }

  function resetRecords() {
    if (!confirm('¿Borrar todos los records?')) return;
    const { lastName } = load();
    // la partida recién terminada sigue contando para mejor combo / líneas máx.
    const gameOverOpen = !goSection.classList.contains('hidden');
    const cur = gameOverOpen ? (pending || highlight) : null;
    save({ top: [], bestCombo: cur ? cur.combo : 0, maxLines: cur ? cur.lines : 0, lastName });
    if (gameOverOpen && !pending && highlight) {
      // el record ya guardado se borró: no resaltar nada
      highlight = null;
      showNoRecord();
    }
    renderStart();
    if (gameOverOpen) renderGameOver(false, false);
  }

  nameInput.maxLength = NAME_MAX;
  nameInput.addEventListener('keydown', e => {
    // auto-repeat de una tecla de juego mantenida (p.ej. Space) no escribe en el nombre
    if (e.repeat) { e.preventDefault(); return; }
    if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); onSave(); }
  });
  saveBtn.addEventListener('click', onSave);
  startResetBtn.addEventListener('click', () => { resetRecords(); startResetBtn.blur(); });
  goResetBtn.addEventListener('click', () => { resetRecords(); goResetBtn.blur(); });
  playBtn.addEventListener('click', () => { playBtn.blur(); init(); });
  // cerrar/recargar con un record sin guardar: guardarlo con el nombre por defecto
  window.addEventListener('pagehide', commitPending);

  renderStart();
  startScreen.classList.remove('hidden');
  playBtn.focus();

  return { onGameOver, onNewGame };
})();
