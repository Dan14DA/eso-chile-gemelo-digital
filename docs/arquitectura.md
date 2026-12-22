# Arquitectura

## Cómo se arma

```
template.html ─┐
vendor/three.min.js, OrbitControls.js ─┤
src/*.js (en el orden de build.py) ─┼─► python3 build.py ─► index.html (≈6 MB, autocontenido)
data/map_geo.json + tools/chile_geo.py ─┘
```

`index.html` se versiona ya armado, así Netlify lo publica sin comando de build. Después de editar `src/` o `template.html`, ejecutar `python3 build.py` y hacer commit de ambos.

## Módulos (`src/`)

| Archivo | Contenido |
|---|---|
| `core.js` | Escena, reloj (tiempo real desde la hora del equipo, botón «Ahora»), sol y cielo, clima en vivo (Open-Meteo) |
| `sources2.js` | Diccionario de fuentes citadas (REAL) |
| `models.js`, `models2.js` | Modelos paramétricos de edificios y telescopios (3,6 m, NTT, VISTA, VST, etc.) |
| `vltdome.js`, `atmodel.js`, `almamodel.js`, `eltmodel.js` | Mallas derivadas de los modelos oficiales de ESO (Int16 cuantizado) |
| `assets.js`, `sites.js` | Activos y disposición de cada complejo: La Silla, Paranal, Armazones (ELT), Chajnantor/ALMA, OSF, CTAO-Sur, Vitacura |
| `app.js` | Selección de activos, animación de cúpulas y puertas, recorridos |
| `carimgs.js` | Imágenes de los carruseles |
| `ui.js` | Paneles, línea de tiempo, HUD, pestaña Logística por sitio, controles móviles |

## Datos

Cada valor se marca en la interfaz como REAL (fuente citada), SIM (simulado) o ESQ (esquemático). No hay servidor ni base de datos; la única llamada externa es Open-Meteo, que falla sin consecuencias si se abre el archivo localmente.

## Hacia un gemelo digital conectado

```
Estación meteorológica de cada sitio ─┐
Sensores en partes críticas ──────────┼─► capa de datos ─► gemelo (reemplaza valores SIM)
Operación · logística · mantención ───┘
```

- **Clima:** comparar Open-Meteo con la estación meteorológica de la instalación y mostrar la diferencia.
- **Sensores:** cúpulas y puertas, monturas, espejos y refrigeración, energía y climatización, antenas y transportadores.
- **Sistemas de negocio:** estado de operación de cada telescopio, abastecimiento y traslados, órdenes de trabajo y planes de mantención.
