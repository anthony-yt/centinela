"""Convierte los resultados del autómata celular (celdas de 100 m) a la grilla de Centinela.

Lee el resultados.json que exporta el repositorio wildfire-cellular-automata y
reescribe ../resultados.json en el formato que carga la interfaz (celdas de 400 m).
Solo usa Python, sin instalar nada.

Uso (desde la carpeta del proyecto):
    python simulador/convertir_resultados.py RUTA_AL_resultados.json_DEL_MODELO

Reglas de la conversión:
  - Cada celda de 100 m cuenta en la celda de Centinela que contiene su centro.
  - Una celda de Centinela arde en una réplica si arde alguna de sus celdas de 100 m.
  - focos_simulados indica desde qué focos simuló el modelo; Centinela marca los demás
    como «No simulado».
  - El tiempo se cuenta desde la primera detección y se corta en 6 h, que es lo
    que muestra la interfaz. La probabilidad es la fracción de réplicas que llegan
    dentro de ese plazo, y llegada_min es la mediana de esas réplicas.
"""
import argparse
import json
import math
import os
from datetime import datetime
from statistics import median

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HORIZONTE_MIN = 360  # PASOS * MIN_PASO en app.js


def utm_a_latlon(x, y, zona=19):
    """Inversa de UTM WGS84 para el hemisferio sur (series de Snyder)."""
    a, f, k0 = 6378137.0, 1 / 298.257223563, 0.9996
    e2 = f * (2 - f)
    ep2 = e2 / (1 - e2)
    mu = (y - 1e7) / k0 / (a * (1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256))
    e1 = (1 - math.sqrt(1 - e2)) / (1 + math.sqrt(1 - e2))
    lat1 = (mu + (3 * e1 / 2 - 27 * e1 ** 3 / 32) * math.sin(2 * mu)
            + (21 * e1 ** 2 / 16 - 55 * e1 ** 4 / 32) * math.sin(4 * mu)
            + (151 * e1 ** 3 / 96) * math.sin(6 * mu)
            + (1097 * e1 ** 4 / 512) * math.sin(8 * mu))
    c1 = ep2 * math.cos(lat1) ** 2
    t1 = math.tan(lat1) ** 2
    n1 = a / math.sqrt(1 - e2 * math.sin(lat1) ** 2)
    r1 = a * (1 - e2) / (1 - e2 * math.sin(lat1) ** 2) ** 1.5
    d = (x - 500000) / (n1 * k0)
    lat = lat1 - (n1 * math.tan(lat1) / r1) * (
        d ** 2 / 2
        - (5 + 3 * t1 + 10 * c1 - 4 * c1 ** 2 - 9 * ep2) * d ** 4 / 24
        + (61 + 90 * t1 + 298 * c1 + 45 * t1 ** 2 - 252 * ep2 - 3 * c1 ** 2) * d ** 6 / 720)
    lon = (d - (1 + 2 * t1 + c1) * d ** 3 / 6
           + (5 - 2 * c1 + 28 * t1 - 3 * c1 ** 2 + 8 * ep2 + 24 * t1 ** 2) * d ** 5 / 120) / math.cos(lat1)
    return math.degrees(lat), math.degrees(lon) + zona * 6 - 183


def region_mdd():
    with open(os.path.join(RAIZ, "datos.js"), encoding="utf-8") as f:
        texto = f.read()
    datos = json.loads(texto[texto.index("{"):texto.rindex("}") + 1])
    return next(r for r in datos["regiones"] if r["id"] == "mdd")


def georreferencia(region):
    """El mismo ajuste que coord() en app.js: un entero es el centro de una celda."""
    sitios = [s for s in region["sitios"] if "lat" in s]
    n = len(sitios)
    mx, my = sum(s["x"] for s in sitios) / n, sum(s["y"] for s in sitios) / n
    ml, mt = sum(s["lon"] for s in sitios) / n, sum(s["lat"] for s in sitios) / n
    kx = sum((s["x"] - mx) * (s["lon"] - ml) for s in sitios) / sum((s["x"] - mx) ** 2 for s in sitios)
    ky = sum((s["y"] - my) * (s["lat"] - mt) for s in sitios) / sum((s["y"] - my) ** 2 for s in sitios)
    return lambda lat, lon: (mx + (lon - ml) / kx, my + (lat - mt) / ky)


def convertir(modelo, region):
    sim = modelo["simulacion"]
    if modelo["version_esquema"] != 1 or sim["crs"] != "EPSG:32719":
        raise ValueError("Se espera la versión 1 del modelo, en EPSG:32719")
    inicio = datetime.fromisoformat(sim["inicio_utc"])
    deteccion = datetime.fromisoformat(sim["primera_deteccion_utc"])
    desfase = (deteccion - inicio).total_seconds() / 60
    a_celda = georreferencia(region)
    bbox, lado = sim["bbox_utm_m"], sim["tamano_celda_m"]

    destino = {}  # índice de la celda del modelo -> (x, y) en Centinela
    for fila in range(sim["filas"]):
        for col in range(sim["columnas"]):
            lat, lon = utm_a_latlon(bbox["xmin"] + (col + 0.5) * lado, bbox["ymax"] - (fila + 0.5) * lado)
            x, y = (math.floor(v + 0.5) for v in a_celda(lat, lon))
            # La ventana del modelo sobresale un poco por el sur de la grilla de Centinela.
            if 0 <= x < region["W"] and 0 <= y < region["H"]:
                destino[fila * sim["columnas"] + col] = (x, y)

    llegadas = {}  # (x, y) -> minutos de la primera llegada en cada réplica que llegó
    for replica in modelo["replicas"]:
        primeras = {}
        for indice, paso in replica["llegadas"]:
            minuto = max(0.0, paso * sim["horas_por_paso"] * 60 - desfase)
            if minuto <= HORIZONTE_MIN:
                if indice not in destino:
                    raise ValueError("El fuego llega a una zona que no está en la grilla de Centinela")
                celda = destino[indice]
                primeras[celda] = min(minuto, primeras.get(celda, minuto))
        for celda, minuto in primeras.items():
            llegadas.setdefault(celda, []).append(minuto)

    total = len(modelo["replicas"])
    celdas = [
        {"x": x, "y": y, "probabilidad": round(len(ms) / total, 4), "llegada_min": int(median(ms) + 0.5)}
        for (x, y), ms in sorted(llegadas.items(), key=lambda par: (par[0][1], par[0][0]))
    ]
    return {
        "version": 1,
        "origen": "modelo",
        "zona": "mdd",
        "deteccion_utc": deteccion.strftime("%Y-%m-%dT%H:%M:00Z"),
        "grilla": {"ancho": region["W"], "alto": region["H"], "celda_km": region["celdaKm"]},
        # Centinela marca como «No simulado» los demás focos de la detección.
        "focos_simulados": [
            dict(zip("xy", destino[fila * sim["columnas"] + col])) for fila, col in sim["focos_iniciales"]
        ],
        "celdas": celdas,
    }


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("modelo", help="resultados.json exportado por wildfire-cellular-automata")
    ap.add_argument("--salida", default=os.path.join(RAIZ, "resultados.json"))
    a = ap.parse_args()

    with open(a.modelo, encoding="utf-8") as f:
        resultado = convertir(json.load(f), region_mdd())

    celdas = resultado.pop("celdas")
    cabecera = ",\n".join(f"  {json.dumps(k)}: {json.dumps(v)}" for k, v in resultado.items())
    cuerpo = ",\n".join("    " + json.dumps(c) for c in celdas)
    with open(a.salida, "w", encoding="utf-8", newline="\n") as f:
        f.write(f'{{\n{cabecera},\n  "celdas": [\n{cuerpo}\n  ]\n}}\n')
    print(f"{a.salida}: {len(celdas)} celdas, detección {resultado['deteccion_utc']}")


if __name__ == "__main__":
    main()
