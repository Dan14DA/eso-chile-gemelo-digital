# Créditos y fuentes

Lista completa de fuentes (con enlace) dentro de la app: botón **Fuentes**. Se definen en `src/sources2.js`.

## Modelos 3D de ESO (CC BY 4.0, crédito ESO)

| Modelo | Uso en el gemelo | Fuente |
|---|---|---|
| Cúpula del VLT (3dmodel_003) | Recinto de las UT, puertas y cúpula | https://www.eso.org/public/products/models3d/3dmodel_003/ |
| Telescopio Auxiliar (3dmodel_007) | AT1 a AT4 de Paranal | https://www.eso.org/public/products/models3d/3dmodel_007/ |
| Antena de ALMA (3dmodel_010) | Antenas en Chajnantor | https://www.eso.org/public/products/3dmodels/3dmodel_010/ |
| ELT 3D Model (STEP, maqueta 1:200) | ELT en Cerro Armazones | https://www.eso.org/public/products/models3d/ELT-3D-Print-model/ |

Los modelos se convierten con los scripts de `tools/elt-step/` (y equivalentes) a mallas cuantizadas en Int16 (base64) dentro de `src/*model.js`.

## Otros datos

- **Mapa de Chile:** Natural Earth 50 m (dominio público), en `data/map_geo.json`.
- **Clima en vivo:** [Open-Meteo](https://open-meteo.com/) (CC BY 4.0).
- **Datos técnicos, historia y logística:** páginas públicas de ESO, ALMA y CTAO citadas en la app junto a cada dato marcado REAL.
- **three.js r147** y OrbitControls (MIT), en `vendor/`.
