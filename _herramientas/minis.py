#!/usr/bin/env python3
"""Fotos livianas para la portada (/inicio/): <carpeta>/mini/<foto>.webp, 720 px.

Solo rehace las que cambiaron (compara la huella de la foto original, en mini/origen.json) y borra las que sobran.
Lo corre solo GitHub al subir fotos (.github/workflows/minis.yml). A mano: python3 _herramientas/minis.py
Si una foto no tiene mini, la portada muestra la original: nunca queda en blanco."""
import hashlib, json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image

RAIZ = Path(__file__).resolve().parents[1]
CARPETAS = ["fotos", "landing/colo-colo"]
LADO, CALIDAD = 720, 78


def hacer(foto):
    destino = foto.parent / "mini" / (foto.stem + ".webp")
    with Image.open(foto) as im:
        im = im.convert("RGB")
        im.thumbnail((LADO, LADO), Image.LANCZOS)
        im.save(destino, "WEBP", quality=CALIDAD, method=5)


for c in CARPETAS:
    dir_ = RAIZ / c
    mini = dir_ / "mini"
    mini.mkdir(exist_ok=True)
    reg = mini / "origen.json"
    antes = json.loads(reg.read_text()) if reg.exists() else {}
    fotos = sorted(dir_.glob("*.jpg"))
    ahora = {f.stem: hashlib.sha1(f.read_bytes()).hexdigest()[:12] for f in fotos}
    faltan = [f for f in fotos if antes.get(f.stem) != ahora[f.stem] or not (mini / (f.stem + ".webp")).exists()]
    with ThreadPoolExecutor(4) as ex:
        list(ex.map(hacer, faltan))
    for w in mini.glob("*.webp"):
        if w.stem not in ahora:
            w.unlink()
    if ahora != antes:
        reg.write_text(json.dumps(ahora, indent=0, sort_keys=True, ensure_ascii=False) + "\n")
    print(f"{c}: {len(fotos)} fotos, {len(faltan)} minis hechas")
