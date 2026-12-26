'use strict';

// Skins: cada una define su paleta (índice 0 = null, 1–8 piezas, 9 = bomba),
// un color de grilla opcional y su propia función de dibujo de bloques.
// game.js delega en activeSkin.drawBlock; el emoji de la bomba lo dibuja game.js
// encima, así se mantiene en todas las skins.

function roundRectPath(context, x, y, w, h, r) {
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + w, y, x + w, y + h, r);
  context.arcTo(x + w, y + h, x, y + h, r);
  context.arcTo(x, y + h, x, y, r);
  context.arcTo(x, y, x + w, y, r);
  context.closePath();
}

// patrón 4×4 de sub-píxeles: 1 = luz, -1 = sombra, 0 = color base
const PIXEL_PATTERN = [
  [1, 1, 1, 0],
  [1, 0, 0, -1],
  [1, 0, 0, -1],
  [0, -1, -1, -1],
];

const SKINS = {
  retro: {
    name: 'Retro',
    colors: [null, '#4dd0e1', '#ffd54f', '#ba68c8', '#81c784', '#e57373', '#64b5f6', '#ffb74d', '#d50000', '#424242'],
    drawBlock(context, x, y, color, size) {
      context.fillStyle = color;
      context.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
      context.fillStyle = 'rgba(255,255,255,0.12)';
      context.fillRect(x * size + 1, y * size + 1, size - 2, 4);
    },
  },

  neon: {
    name: 'Neon',
    colors: [null, '#00f0ff', '#fff200', '#ff00ff', '#39ff14', '#ff073a', '#1f6bff', '#ff8c00', '#ff0055', '#8a8a8a'],
    grid: '#10141c',
    drawBlock(context, x, y, color, size) {
      const px = x * size + 3, py = y * size + 3, s = size - 6;
      context.shadowColor = color;
      context.shadowBlur = size * 0.4;
      context.strokeStyle = color;
      context.lineWidth = 2;
      context.strokeRect(px, py, s, s);
      context.shadowBlur = 0;
      context.shadowColor = 'transparent';
      const a = context.globalAlpha;
      context.globalAlpha = a * 0.25;
      context.fillStyle = color;
      context.fillRect(px, py, s, s);
      context.globalAlpha = a;
    },
  },

  pastel: {
    name: 'Pastel',
    colors: [null, '#a8e6f0', '#fff3b0', '#d7b8f3', '#b8e6c1', '#f7b2b7', '#b3d4fc', '#ffd6a5', '#f08a9c', '#9e9aa8'],
    drawBlock(context, x, y, color, size) {
      const px = x * size + 2, py = y * size + 2, s = size - 4, r = size * 0.25;
      roundRectPath(context, px, py, s, s, r);
      context.fillStyle = color;
      context.fill();
      roundRectPath(context, px + 3, py + 3, s - 6, s * 0.35, r * 0.6);
      context.fillStyle = 'rgba(255,255,255,0.35)';
      context.fill();
    },
  },

  pixel: {
    name: 'Pixel art',
    colors: [null, '#29b6f6', '#fdd835', '#ab47bc', '#66bb6a', '#ef5350', '#3f51b5', '#ff9800', '#b71c1c', '#424242'],
    drawBlock(context, x, y, color, size) {
      const px = x * size + 1, py = y * size + 1, s = size - 2;
      context.fillStyle = color;
      context.fillRect(px, py, s, s);
      const n = PIXEL_PATTERN.length;
      const sub = s / n;
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const v = PIXEL_PATTERN[r][c];
          if (!v) continue;
          context.fillStyle = v > 0 ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.3)';
          context.fillRect(Math.floor(px + c * sub), Math.floor(py + r * sub), Math.ceil(sub), Math.ceil(sub));
        }
      }
      // pixel brillante en la esquina
      context.fillStyle = 'rgba(255,255,255,0.6)';
      context.fillRect(Math.floor(px + sub * 0.5), Math.floor(py + sub * 0.5), Math.ceil(sub / 2), Math.ceil(sub / 2));
    },
  },
};

const DEFAULT_SKIN = 'retro';
const skinSelect = document.getElementById('skin-select');
let activeSkinId = DEFAULT_SKIN;
let activeSkin = SKINS[DEFAULT_SKIN];

function setSkin(id, persist = true) {
  if (!SKINS[id]) id = DEFAULT_SKIN;
  activeSkinId = id;
  activeSkin = SKINS[id];
  document.documentElement.dataset.skin = id;
  skinSelect.value = id;
  if (persist) {
    try { localStorage.setItem('skin', id); } catch (e) { /* localStorage no disponible */ }
  }
}

for (const [id, skin] of Object.entries(SKINS)) {
  const opt = document.createElement('option');
  opt.value = id;
  opt.textContent = skin.name;
  skinSelect.appendChild(opt);
}

skinSelect.addEventListener('change', () => {
  setSkin(skinSelect.value);
  skinSelect.blur(); // devolver el teclado al juego
  // con el juego en pausa o terminado no hay RAF: redibujar explícitamente
  if (current && next) { draw(); drawNext(); }
});

// si el select conserva el foco, que flechas/espacio no cambien la skin (las maneja el juego)
skinSelect.addEventListener('keydown', e => {
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
});

let savedSkin = DEFAULT_SKIN;
try { savedSkin = localStorage.getItem('skin') || DEFAULT_SKIN; } catch (e) { /* ignorar */ }
setSkin(savedSkin, false);
