# Centinela

Interfaz local de apoyo a la decisión ante incendios forestales, para Defensa Civil municipal y bomberos. Es el frontend del proyecto de simulación de incendios (autómata celular), que se conectará al modelo en Python.

**Estado:** prototipo. Usa datos históricos reales de Madre de Dios (14 al 18 de agosto de 2024) incrustados en `datos.js`. Usa una simulación ilustrativa o lee un archivo con resultados precalculados. El inicio de sesión y el envío de alertas son simulados.

## Cómo ejecutarlo

Abre `index.html` con doble clic en Chrome o Edge. No necesita internet ni instalar nada.
Para entrar sin pasar por el login: `index.html?sin=1`. Otros parámetros: `?rol=b` (bomberos), `?v=3` (vista 3D).

Cuenta de demostración: elegir "Cuenta de demostración" (todas las zonas y vistas).

## Resultados precalculados (tarea 7)

Abre `index.html` y entra a Tambopata o con la cuenta de demostración. En **Detección → Cargar resultados del modelo**, elige `resultados.json`, que trae la salida del modelo para Madre de Dios. Selecciona la detección del **14 de agosto a las 13:05** (hora de Perú). El mapa, los tiempos y la prioridad de los lugares pasan a usar ese archivo. **Quitar resultados** vuelve a la simulación local.

Para cargar el archivo automáticamente, ejecuta `python -m http.server 8000 --bind 127.0.0.1` en la raíz y abre `http://127.0.0.1:8000/`. Al abrir con doble clic, se usa el selector de archivos.

`resultados.json` se genera a partir del archivo que exporta el [autómata celular](https://github.com/anthony-yt/wildfire-cellular-automata) (celdas de 100 m):

```
python simulador/convertir_resultados.py RUTA/AL/resultados.json
```

El modelo simula desde un solo foco (el primero del 14 de agosto) y en una ventana de 10 × 10 km. Por eso, al cargarlo, un aviso fijo indica cuántos focos se simularon, y los lugares cuyo foco más cercano no se simuló aparecen como «No simulado» (en la lista, el detalle y la alerta), igual que la etiqueta junto a esos focos en el mapa. Su ajuste con lo observado es bajo (IoU 0,071).

El formato admite un resultado por zona y detección:

| Campo | Formato |
|---|---|
| `version`, `origen` | `1` y `"ejemplo"` o `"modelo"` |
| `zona`, `deteccion_utc` | ID de zona (`mdd`, `uca` o `sm`) y fecha de la detección en UTC, p. ej. `2024-08-18T18:31:00Z` |
| `grilla` | `ancho`, `alto` y `celda_km` de la grilla de esa zona |
| `focos_simulados` | Opcional. Lista de celdas `{x, y}` de los focos desde los que simuló el modelo. Los demás focos de la detección se marcan como «No simulado» |
| `celdas` | Lista de celdas únicas con `x` e `y` enteros desde la esquina superior izquierda, `probabilidad` de 0 a 1 y `llegada_min` entera de 0 a 360 desde la detección (`null` cuando la probabilidad es 0) |

Las celdas omitidas tienen probabilidad 0. El mapa muestra la probabilidad de cada celda a partir de su minuto de llegada. Para un lugar, se usa la celda combustible cercana de mayor probabilidad y, en caso de empate, la de llegada más temprana. El terreno, el viento histórico y los focos de la detección siguen viniendo de `datos.js`. Otra zona o detección, el foco manual, los parámetros de prueba y los datos en vivo usan la simulación local.

## Datos que cambian en el tiempo (simulador)

`simulador/simulador.py` hace de fuente de datos en vivo: cada cierto tiempo reescribe `datos_vivos.js` con el viento real de la hora siguiente y los focos activos (que crecen o aparecen nuevos a favor del viento). Solo usa Python, sin instalar nada.

```
python simulador/simulador.py              # Madre de Dios, cada 10 s
python simulador/simulador.py --zona uca --cada 5
```

Con el simulador corriendo, abre `index.html`: arriba aparece "En vivo" y el mapa, los tiempos y la alerta se recalculan solos con cada dato nuevo. "Pausar" congela la pantalla; elegir una detección guardada también la pausa. Si el simulador no está corriendo, la interfaz funciona igual que antes.

Se usa un `.js` y no un `.json` porque el navegador no deja leer un `.json` local al abrir `index.html` con doble clic. `datos_vivos.js` se genera y no se sube al repositorio.

## Estructura

| Archivo | Contenido |
|---|---|
| `index.html` | Estructura de la pantalla |
| `estilos.css` | Estilos |
| `app.js` | Lógica de la interfaz y simulación ilustrativa |
| `datos.js` | Datos del caso (grilla, vegetación, relieve, viento, focos, lugares críticos) |
| `resultados.js` y `resultados.json` | Lector y resultados precalculados del modelo |
| `simulador/simulador.py` | Programa aparte que escribe `datos_vivos.js` cada cierto tiempo |
| `simulador/convertir_resultados.py` | Pasa la salida del modelo a la grilla de Centinela |

## Tareas pendientes

- [ ] Borrar el aviso azul "Centinela sugiere" cuando ya no hay puntos en riesgo (queda visible al cambiar de detección).
- [ ] Encuadrar el mapa en los focos al cambiar de detección.
- [ ] Agregar leyenda (zona urbana, agua, focos).
- [ ] Acortar el nombre de la institución en el login (se corta en el selector).
- [x] Definir un formato inicial y leer probabilidades y tiempos de llegada desde `resultados.json`.
- [x] Conectar el modelo en Python para que genere `resultados.json` con datos reales.
- [x] Probar con usuarios reales: [informe de pruebas con usuarios](https://docs.google.com/document/d/15PRdiSBbrim_q5gnHDruJZnr-zBtAFFmzMD3x0Dts7M/edit); los problemas encontrados están en los issues #1 a #16.
- [ ] Corregir los problemas de usabilidad encontrados (issues #1 a #16; primero #1 a #5, los más graves).

## Reglas

- No subir claves ni credenciales.
- Una rama por persona o tarea (`tipo/descripcion`) y cambios a `main` solo por pull request.
- Mensajes de commit: `tipo(ámbito): texto`.
