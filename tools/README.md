# Herramientas

- `chile_geo.py`: posiciones de los complejos de ESO (usado por `build.py` para el mapa).
- `elt-step/`: scripts de referencia con los que se convirtió el modelo STEP del ELT de ESO a la malla cuantizada de `src/eltmodel.js`:
  `stepinfo.py` (inspección), `stepmesh.py` (teselado), `procelt.py` (limpieza y cuantización), `occ.py`, `shells.py` y `mkshell.py` (cúpula y puertas como cáscaras suavizadas).

Los scripts de `elt-step/` se ejecutaron una sola vez en un entorno de trabajo: tienen rutas fijas que hay que ajustar y requieren `numpy`, `trimesh` y una librería de lectura STEP. El archivo STEP original de ESO no se versiona; se descarga desde la página citada en [CREDITS.md](../CREDITS.md).
