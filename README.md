# Gemelo digital · ESO Chile

🔗 **Demo en vivo:** [https://eso-chile-gemelo-digital.netlify.app/](https://eso-chile-gemelo-digital.netlify.app/)

Gemelo digital 3D, en un solo archivo HTML, de las instalaciones del Observatorio Europeo Austral (ESO) en Chile: La Silla, Paranal (VLT), Cerro Armazones (ELT), Chajnantor (ALMA/APEX), ALMA OSF, CTAO-Sur y las oficinas de Vitacura. Funciona en PC y celular, sin instalación.

> **Importante:** proyecto personal, no oficial de ESO. Cada dato se marca como **REAL** (fuente pública citada), **SIM** (simulado) o **ESQ** (esquemático). Modelos 3D derivados de ESO, crédito ESO, CC BY 4.0. Ver [NOTICE.md](NOTICE.md) y [CREDITS.md](CREDITS.md).

## Propósito

Este gemelo es parte de una serie de **gemelos digitales de distintas industrias** (minería, astronomía y otras), hechos para explorar el potencial de los gemelos digitales en el **mantenimiento y la logística**: anticipar fallas, saber qué repuestos tener, dónde y cuándo, y planificar traslados y trabajos con datos en vez de intuición.

ESO es un buen caso de estudio: instalaciones aisladas en el desierto y a gran altura, equipos únicos con décadas de vida útil, ventanas de mantención acotadas por la operación nocturna y una logística larga desde Santiago y Europa. Es probable que ESO ya maneje internamente varias de estas ideas (ver [Qué hace ESO hoy](docs/estado-del-arte.md)); el objetivo aquí no es reemplazar eso, sino mostrar el concepto de punta a punta con datos públicos y simulados, y llevarlo a otras industrias.

## Qué incluye

| Función | Detalle |
|---|---|
| **Mapa de Chile** | Los 7 complejos sobre un mapa real (Natural Earth); clic para abrir cada gemelo. |
| **Escena 3D por sitio** | Telescopios, cúpulas, edificios, caminos y vehículos; modelos oficiales de ESO para VLT, Telescopios Auxiliares, ALMA y ELT. |
| **Reloj y cielo** | Tiempo real desde la hora del equipo, día y noche con sol y cielo estrellado, cúpulas que abren de noche. |
| **Clima en vivo** | Viento, temperatura, humedad y más desde Open-Meteo (cuando se abre desde Netlify). |
| **Fichas de activos** | Datos técnicos con fuente, carrusel de imágenes, despiece y rayos X. |
| **Línea de tiempo** | Hitos históricos de cada sitio. |
| **Logística** | Flujo de abastecimiento, accesos y servicios distintos para cada complejo. |
| **Recorrido guiado y capturas** | Tour automático y exportación de imagen. |

## Qué falta para que sea un gemelo digital

Hoy es una **maqueta digital** con datos públicos, simulados y esquemáticos. Para ser un gemelo digital de verdad, el modelo tiene que estar conectado al estado real de las instalaciones:

1. **Clima comparado con la estación meteorológica del observatorio.** El clima en vivo actual viene de Open-Meteo (modelo global). Debería contrastarse con la estación meteorológica de cada instalación (viento, temperatura, humedad, seeing) y mostrar la diferencia.
2. **Sensores en las partes críticas** de los observatorios y telescopios: cúpulas y puertas, monturas y ejes, espejos y su refrigeración, sistemas de energía y climatización, antenas y transportadores en ALMA.
3. **Conexión con la operación, la logística y la mantención:** estado de cada telescopio (observando, cerrado, en mantención), abastecimiento y traslados, y órdenes de trabajo y planes de mantención, para que el gemelo refleje y anticipe lo que ocurre en terreno.

4. **Modelos predictivos de repuestos:** a partir de la telemetría y del historial de fallas, estimar la vida remanente de cada componente crítico y traducirla en qué repuestos tener en bodega, en qué sitio y con cuánta anticipación pedirlos, considerando los tiempos de traslado a cada observatorio.

Mientras eso no exista, los valores marcados **SIM** ocupan el lugar de esos datos. Lo que ESO ya publica sobre estos temas está resumido en [docs/estado-del-arte.md](docs/estado-del-arte.md).

## Capturas

![Mapa de Chile](docs/img/01-mapa-chile.jpg)
**Mapa:** los complejos de ESO en Chile.

![Paranal de día](docs/img/02-paranal-15h.jpg)
![Paranal de noche](docs/img/03-paranal-23h.jpg)
**Paranal:** VLT y telescopios auxiliares, de día y de noche con las cúpulas abiertas.

![ELT en Armazones](docs/img/04-armazones-14h.jpg)
**Cerro Armazones:** el ELT a partir del modelo STEP de ESO.

![ALMA en Chajnantor](docs/img/05-chajnantor-14h.jpg)
**Chajnantor:** antenas de ALMA sobre sus pads y caminos.

![La Silla](docs/img/06-lasilla-15h.jpg)
**La Silla.**

![Ficha de un activo](docs/img/07-ficha-activo.jpg)
**Ficha de activo:** UT1 Antu con datos REAL y su fuente.

<img src="docs/img/08-movil.jpg" width="300" alt="Versión móvil">

**Versión móvil (vertical).**

## Cómo ejecutarlo

1. Abrir `index.html` en Chrome, Edge o Safari (el clima en vivo solo funciona desde un sitio web).
2. Netlify: este repositorio está conectado; cada `push` a `main` se publica solo. Sin comando de build, publicación desde `.` (ver `netlify.toml`).

## Cómo modificarlo

```bash
# editar src/*.js o template.html
python3 build.py          # regenera index.html
git add -A && git commit -m "..." && git push
```

## Estructura del repositorio

```
index.html            La aplicación armada (lo que publica Netlify)
template.html         HTML y CSS base (incluye los estilos móviles)
src/                  Código JavaScript por módulo (ver docs/arquitectura.md)
vendor/               three.js r147 y OrbitControls (MIT)
data/map_geo.json     Contorno de Chile (Natural Earth 50 m)
build.py              Arma index.html
tools/                Posiciones de sitios y scripts de conversión del modelo del ELT
tests/                Pruebas de Playwright (escritorio y móvil)
docs/                 Arquitectura, estado del arte en ESO, historial y capturas
NOTICE.md, CREDITS.md Aviso y créditos (ESO CC BY 4.0, Open-Meteo, Natural Earth)
```

## Hoja de ruta

- [x] Siete complejos con escena 3D, fichas, línea de tiempo y logística.
- [x] Modelos oficiales de ESO (VLT, AT, ALMA, ELT).
- [x] Reloj en tiempo real y clima en vivo.
- [x] Versión móvil.
- [ ] Modelos más detallados de VISTA, VST y el telescopio de 3,6 m.
- [ ] Comparar el clima con la estación meteorológica de cada instalación.
- [ ] Sensores en las partes críticas de observatorios y telescopios.
- [ ] Conexión con operación, logística y mantención.
- [ ] Modelo predictivo de repuestos (vida remanente → stock por sitio y fecha de pedido).
- [ ] Llevar el mismo esquema a gemelos de otras industrias.

## Autor

Danny Contreras · Santiago, Chile.
