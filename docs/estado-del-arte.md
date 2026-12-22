# Qué hace ESO hoy (según fuentes públicas)

Resumen de lo que ESO y ALMA han publicado sobre gemelos digitales, mantenimiento predictivo, repuestos y monitoreo del clima. Revisado en diciembre de 2026. Lo interno de ESO puede estar más avanzado que lo publicado.

## Gemelo digital

- **«A path to build Digital Twins for Observatory Systems through 3D models»** (C. Fiedler, M. Jaeger, ESO, agosto de 2025; ANID IDEA I+D 2026). Propone construir gemelos digitales a partir de modelos BIM de la infraestructura de Paranal (VLT, campamento base, ELT), avanzando por niveles: sombra digital, gemelo informativo, predictivo y autónomo. Se enmarca en el Integrated Operations Program (IOP) y su visión de operación basada en datos.
  https://www.eso.org/sci/meetings/2025/ELT/CFiedler.pdf

## Mantenimiento predictivo

- **Paranal DataLab** (C. Stephan, EIROforum 2020). Primeros pasos hacia monitoreo avanzado: las herramientas de entonces visualizaban datos y la interpretación era humana; plantea usar los datos para mantenimiento predictivo, detección automática de anomalías y «operaciones predictivas».
  https://indico.cern.ch/event/881752/contributions/4006550/attachments/2133442/3593065/Stephan_EIROForum_2020.pdf
- **Propuestas de mantenimiento 2025** (M. Ortega, ESO). Monitoreo predictivo de motores DC y paso a paso de instrumentos con aprendizaje automático sobre telemetría (corriente, tiempos de actuación); medición de polvo en plataformas y espejos; y optimización de la gestión de herramientas, consumibles y repuestos con un piloto de seguimiento de materiales en un telescopio.
  https://www.hq.eso.org/sci/meetings/2025/ELT/MOrtega.pdf
- **ALMA.** Con años de datos de monitoreo de sus 66 antenas, los equipos de ingeniería implementaron detección de fallas basada en modelos y en aprendizaje automático; un estudio sobre 132 componentes y siete años de datos reporta más de 70 % de acierto.
  https://spiedigitallibrary.org/profile/José.Ortiz-6824
- **Mantenimiento en Paranal** (SPIE 2018 y 2024). Metodología de mantención en condición operacional, métricas de mantenimiento correctivo, nuevo marco de mantención (mejora, preventiva, correctiva y operacional) para el ELT y gestión de obsolescencia.

## Repuestos y logística

- **Modelo estocástico de disponibilidad del ELT** (G. Verzichelli, ESO, SPIE 2016): FMEA, diagramas de influencia y redes bayesianas, dentro de los desafíos de confiabilidad (RAM) y soporte logístico integrado (ILS) del ELT.
  https://www.eso.org/sci/libraries/SPIE2016/9911-32.pdf
- **Operación integrada VLT + ELT:** apoyo general desde Paranal y el departamento de Logística e Instalaciones, con provisión de materiales técnicos, consumibles y repuestos (ESO Long Term Perspectives).
  https://arxiv.org/pdf/1701.01249

**No se encontró publicado** un modelo que una sensores, predicción de fallas y abastecimiento de repuestos (qué tener, dónde y cuándo pedir) en un solo sistema. Ese es el espacio que este proyecto explora.

## Clima

- **Astronomical Site Monitor (ASM) de Paranal:** instrumentos de monitoreo meteorológico y atmosférico para seguridad, trabajos de ingeniería y planificación de observaciones.
  https://www.eso.org/sci/facilities/paranal/astroclimate.html
- **Ambient Conditions Database:** datos públicos de La Silla, Paranal y Chajnantor (APEX). Es la referencia natural para comparar el clima de Open-Meteo que usa hoy el gemelo.
  https://archive.eso.org/cms/eso-data/ambient-conditions.html

## Qué aporta este proyecto

| ESO (publicado) | Este gemelo |
|---|---|
| Gemelo desde BIM, interno | Gemelo web abierto, en un solo archivo, de todos los sitios en Chile |
| Detección de fallas por subsistema | Propuesta de unir sensores, fallas y repuestos en una sola vista |
| Gestión de repuestos como proceso | Modelo predictivo de repuestos por sitio con tiempos de traslado (pendiente) |
| Específico de observatorios | Mismo esquema aplicable a minería y otras industrias |
