---
name: clima
description: Muestra el clima actual y el pronóstico corto de una ciudad (por defecto Rosario, Santa Fe, Argentina). Usar cuando el usuario pregunte por el clima, la temperatura, si llueve, o invoque /clima. Acepta una ciudad como argumento.
---

# Clima local

Consulta el clima con wttr.in (sin API key) y responde en español, breve.

## Ubicación

- Si hay argumento (ej. `/clima Córdoba`), usar esa ciudad.
- Si no, usar `Rosario,Santa+Fe,Argentina`.
- Reemplazar espacios por `+` en la URL.

## Consulta

Clima actual (PowerShell):

```powershell
(Invoke-WebRequest -UseBasicParsing "https://wttr.in/<UBICACION>?format=%l:+%t+%C+(sensación+%f),+humedad+%h,+viento+%w,+lluvia+%p&lang=es" -TimeoutSec 15).Content
```

Si el usuario pide pronóstico, usar `?format=j1&lang=es` y resumir hoy y mañana desde `weather[]` (`mintempC`, `maxtempC`, `hourly[].chanceofrain`, `hourly[].lang_es[0].value`).

## Respuesta

- Una línea: temperatura, estado, sensación térmica, humedad, viento.
- Agregar pronóstico solo si se pidió.
- Si la consulta falla o tarda más de 15 s, decirlo; no inventar datos.
- Mencionar la fuente (wttr.in).
