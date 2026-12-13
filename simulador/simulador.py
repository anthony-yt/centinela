"""Simulador de datos de Centinela.

Cada cierto tiempo reescribe ../datos_vivos.js con el estado "actual" de una zona,
como lo haría un sensor o el modelo al recibir datos nuevos:
  - el viento real (ERA5) de la hora siguiente del caso guardado en datos.js;
  - los focos activos, que pueden crecer o aparecer nuevos a favor del viento.

La interfaz (index.html) lee ese archivo cada 5 segundos y se actualiza sola.
Se escribe un .js y no un .json porque el navegador no deja leer un .json local
cuando se abre index.html con doble clic.

Uso (desde la carpeta del proyecto):
    python simulador/simulador.py                 # Madre de Dios, cada 10 s
    python simulador/simulador.py --zona uca --cada 5
    python simulador/simulador.py --veces 3       # escribe 3 veces y termina
Ctrl+C para detenerlo.
"""
import argparse
import json
import math
import os
import random
import time
from datetime import datetime, timedelta

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(AQUI)
NO_ARDE = {"0", "6", "8"}  # agua, zona urbana, sin datos


def cargar_datos():
    with open(os.path.join(RAIZ, "datos.js"), encoding="utf-8") as f:
        texto = f.read()
    return json.loads(texto[texto.index("{"):texto.rindex("}") + 1])


def foco_inicial(region):
    """La detección con el foco más intenso, la misma que muestra la interfaz al abrir."""
    mejor, mfrp = None, -1
    for p in region["pasadas"]:
        focos = [f for f in p["focos"] if f["dentro"]]
        if focos and max(f["frp"] for f in focos) > mfrp:
            mejor, mfrp = p, max(f["frp"] for f in focos)
    focos = [{"x": round(f["x"]), "y": round(f["y"]), "frp": round(f["frp"], 2)}
             for f in mejor["focos"] if f["dentro"]]
    hora = datetime.strptime(mejor["fecha"] + mejor["hora"][:2], "%Y-%m-%d%H")
    return focos, hora


def viento_en(region, hora):
    """Registro horario de viento más cercano a esa hora (vuelve al inicio al terminar)."""
    inicio = datetime.strptime(region["viento"][0][4], "%Y-%m-%dT%H:%M")
    i = int((hora - inicio).total_seconds() // 3600) % len(region["viento"])
    v = region["viento"][i]
    return {"vel": v[0], "dir": v[1], "hr": v[2]}


def avanzar_focos(region, focos, viento, rng):
    """Los focos cambian de intensidad y a veces aparece uno nuevo a favor del viento."""
    W, H, cls = region["W"], region["H"], region["cls"]
    for f in focos:
        f["frp"] = round(max(0.3, f["frp"] * rng.uniform(0.85, 1.3)), 2)
    if rng.random() < 0.6:
        base = rng.choice(focos)
        hacia = math.radians((viento["dir"] + 180) % 360)  # el viento viene de "dir" y empuja hacia el lado contrario
        dx = round(math.sin(hacia) * rng.uniform(1, 2.5) + rng.uniform(-1, 1))
        dy = round(-math.cos(hacia) * rng.uniform(1, 2.5) + rng.uniform(-1, 1))
        x, y = base["x"] + dx, base["y"] + dy
        ocupado = any(f["x"] == x and f["y"] == y for f in focos)
        if 0 <= x < W and 0 <= y < H and cls[y * W + x] not in NO_ARDE and not ocupado:
            focos.append({"x": x, "y": y, "frp": round(rng.uniform(0.5, 4), 2)})
    return focos[-12:]  # no más de 12 focos para que el mapa siga legible


def escribir(ruta, datos):
    """Escribe en un archivo temporal y lo reemplaza: la interfaz nunca lee un archivo a medias."""
    tmp = ruta + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        f.write("// Archivo generado por simulador/simulador.py. No editar a mano.\n")
        f.write("window.CENTINELA_VIVO = " + json.dumps(datos, ensure_ascii=False) + ";\n")
    os.replace(tmp, ruta)


def main():
    ap = argparse.ArgumentParser(description="Simulador de datos que cambian en el tiempo para Centinela.")
    ap.add_argument("--zona", default="mdd", help="mdd (Madre de Dios), uca (Ucayali) o sm (San Martín)")
    ap.add_argument("--cada", type=float, default=10, help="segundos entre escrituras (por defecto 10)")
    ap.add_argument("--veces", type=int, default=0, help="cuántas veces escribir; 0 = sin fin")
    ap.add_argument("--salida", default=os.path.join(RAIZ, "datos_vivos.js"))
    a = ap.parse_args()

    datos = cargar_datos()
    region = next((r for r in datos["regiones"] if r["id"] == a.zona), None)
    if region is None:
        raise SystemExit("Zona desconocida: " + a.zona + ". Usa: " + ", ".join(r["id"] for r in datos["regiones"]))

    rng = random.Random(7)
    focos, hora = foco_inicial(region)
    n = 0
    print(f"Simulador de Centinela · zona {region['nombre']} · escribe {a.salida} cada {a.cada:g} s (Ctrl+C para salir)")
    try:
        while True:
            n += 1
            viento = viento_en(region, hora)
            if n > 1:
                focos = avanzar_focos(region, focos, viento, rng)
            escribir(a.salida, {
                "formato": 1,
                "zona": region["id"],
                "secuencia": n,
                "hora_dato": hora.strftime("%Y-%m-%dT%H:%M"),  # hora UTC del dato, como en datos.js
                "escrito": datetime.now().isoformat(timespec="seconds"),
                "viento": viento,
                "focos": focos,
            })
            hora_peru = (hora - timedelta(hours=5)).strftime("%d/%m %H:%M")
            print(f"#{n} · dato de {hora_peru} (hora de Perú) · viento {viento['vel']} m/s desde {viento['dir']}° · {len(focos)} focos")
            if a.veces and n >= a.veces:
                break
            hora += timedelta(hours=1)
            time.sleep(a.cada)
    except KeyboardInterrupt:
        print("\nSimulador detenido.")


if __name__ == "__main__":
    main()
