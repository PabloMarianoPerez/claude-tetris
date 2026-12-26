# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

Vanilla JS Tetris (HTML5 Canvas + CSS). No dependencies, no `package.json`, no build, no tests, no linter. UI text and README are in Spanish — keep user-facing strings in Spanish.

## Run

Open `index.html` directly, or serve statically (preferred):

```bash
python -m http.server 8000   # then http://localhost:8000
```

## Architecture

- `index.html` — DOM: `#board` canvas (300×600), side panel (`#score`, `#lines`, `#level`, `#next-canvas` 120×120), `#overlay` for GAME OVER and a separate `#pause-menu` overlay (both toggled via `.hidden` class).
- `pause-menu.js` — pause menu (`PauseMenu.open/close/getStartLevel`). Loaded **before** `game.js` so its capture-phase `window` keydown listener runs first: while open it swallows every key except `S` (↑↓ select, Enter activates (Space deliberately does not), ←→ change start level, `P`/`Esc` resume); after closing it also drops auto-repeat keydowns until the next keyup. Only touches `game.js` globals (`init`, `togglePause`, `paused`) at event time. Start level 1–10 persisted in `localStorage.startLevel`.
- `game.js` — all logic, global mutable state (`board`, `current`, `next`, `score`, `lines`, `level`, `paused`, `gameOver`, `dropInterval`, `animId`…). Script loads at end of `<body>` and calls `init()` immediately; `init()` is also the restart handler.
- `style.css` — dark/retro theme.

Key mechanics in `game.js`:
- Board is `ROWS×COLS` matrix; cell = `0` or piece type index 1–9 (1–8 random pieces, 9 = `BOMB` power-up: 1×1, spawned via `BOMB_CHANCE` / guaranteed by `BOMB_GUARANTEE` in `randomPiece`, `R` → `detonate()` clears 5×5; an undetonated bomb is discarded in `lockPiece`), which indexes both `PIECES` and `COLORS` (index 0 is `null`). Piece shape matrices store their type index as the cell value.
- `collide(shape, x, y)` is the single collision check used for movement, rotation, ghost, spawn (spawn collision → `endGame()`).
- Rotation: `rotateCW` (clockwise only) + `tryRotate` with simple horizontal kicks `[0,-1,1,-2,2]` (not SRS).
- Loop: `requestAnimationFrame` accumulating `dt` into `dropAccum` vs `dropInterval`. Pause (`P`/`Esc`, `togglePause` → `PauseMenu.open/close`; no-op on game over) and game over cancel the RAF via `animId`; resume resets `lastTime` and `dropAccum` and calls `loop` directly.
- Lock flow: `lockPiece()` → `merge()` → `clearLines()` (updates score/level/speed) → `spawn()`.
- Scoring: `LINE_SCORES[n] * level`; soft drop +1/row, hard drop +2/cell. `init()` reads `startLevel = PauseMenu.getStartLevel()`; Level = `max(startLevel, floor(lines/10)+1)`; `dropInterval = speedFor(level)` = `max(100, 1000 - (level-1)*90)`.

## Gotcha

Changing `COLS`, `ROWS` or `BLOCK` requires updating `width`/`height` of `<canvas id="board">` in `index.html` to `COLS*BLOCK` × `ROWS*BLOCK`. `drawNext` assumes a 4×4 grid of 30px blocks matching `#next-canvas`.
