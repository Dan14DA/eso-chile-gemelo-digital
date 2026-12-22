# Pruebas (Playwright)

```bash
pip install playwright && python -m playwright install chromium
python3 build.py
OUT=/tmp/eso-shots python3 tests/sitios.py
```

Varias pruebas usan `executable_path='/usr/bin/google-chrome'`; cámbialo o bórralo según tu equipo. Abiertas como archivo local, las llamadas a Open-Meteo fallan: esos errores de red son esperados.

| Prueba | Qué revisa |
|---|---|
| `sitios.py` | Carga los 7 complejos sin errores de JavaScript |
| `activos.py` | Selecciona cada activo y toma captura |
| `logistica.py` | La pestaña Logística cambia según el sitio |
| `clima.py` | HUD con clima en vivo |
| `movil_vertical.py`, `movil_carrusel.py`, `movil_seleccion.py` | Diseño móvil, carrusel fijo y desplazamiento al inicio de la ficha |
