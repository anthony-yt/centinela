# Centinela

Interfaz local de apoyo a la decisión ante incendios forestales, para Defensa Civil municipal y bomberos. Es el frontend del proyecto de simulación de incendios (autómata celular), que se conectará al modelo en Python.

**Estado:** prototipo. Usa datos históricos reales de Madre de Dios (14 al 18 de agosto de 2024) incrustados en `datos.js`. La propagación que se ve es una simulación ilustrativa en JavaScript, sin calibrar y **no conectada todavía con el modelo**. El inicio de sesión y el envío de alertas son simulados.

## Cómo ejecutarlo

Abre `index.html` con doble clic en Chrome o Edge. No necesita internet ni instalar nada.
Para entrar sin pasar por el login: `index.html?sin=1`. Otros parámetros: `?rol=b` (bomberos), `?v=3` (vista 3D).

Cuenta de demostración: elegir "Cuenta de demostración" (todas las zonas y vistas).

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
| `simulador/simulador.py` | Programa aparte que escribe `datos_vivos.js` cada cierto tiempo |

## Tareas pendientes

- [ ] Borrar el aviso azul "Centinela sugiere" cuando ya no hay puntos en riesgo (queda visible al cambiar de detección).
- [ ] Encuadrar el mapa en los focos al cambiar de detección.
- [ ] Agregar leyenda (zona urbana, agua, focos).
- [ ] Acortar el nombre de la institución en el login (se corta en el selector).
- [ ] Definir el formato de los resultados del modelo (probabilidad y tiempo de llegada por celda) y leerlos en lugar de `datos.js`.
- [ ] Reemplazar la simulación de `app.js` por los resultados del modelo en Python.
- [x] Probar con usuarios reales: [informe de pruebas con usuarios](https://docs.google.com/document/d/15PRdiSBbrim_q5gnHDruJZnr-zBtAFFmzMD3x0Dts7M/edit); los problemas encontrados están en los issues #1 a #16.
- [ ] Corregir los problemas de usabilidad encontrados (issues #1 a #16; primero #1 a #5, los más graves).

## Reglas

- No subir claves ni credenciales.
- Una rama por persona o tarea (`tipo/descripcion`) y cambios a `main` solo por pull request.
- Mensajes de commit: `tipo(ámbito): texto`.
