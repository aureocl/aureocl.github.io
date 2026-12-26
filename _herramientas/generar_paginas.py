# -*- coding: utf-8 -*-
"""Genera las páginas que Google y las IA leen SIN JavaScript, desde el catálogo vivo.

  python _herramientas/generar_paginas.py              -> sobre/index.html, llms.txt y sitemap.xml
  python _herramientas/generar_paginas.py --muestra    -> además 3 páginas de producto de ejemplo en sobre/_muestra/ (noindex)
  python _herramientas/generar_paginas.py --csv X.csv  -> usa un CSV ya bajado en vez de la planilla publicada

sobre/index.html, llms.txt y sitemap.xml NO se editan a mano: los textos están aquí abajo.
Correrlo cuando cambien precios, envíos o preguntas. Los precios salen solo de la planilla.
"""
import csv, html, io, json, re, sys, unicodedata, urllib.request
from datetime import date
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
BASE = "https://aureocl.github.io"          # cambiar aquí el día que haya dominio propio
TIENDA = BASE + "/"                         # catálogo; las fichas son /#p/slug
WA = "56991412645"
WA_TXT = "+56 9 9141 2645"
IG = "https://www.instagram.com/aureo.cl/"
HOY = date.today()
MESES = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split()
FECHA = f"{HOY.day} de {MESES[HOY.month-1]} de {HOY.year}"
e = html.escape
clp = lambda n: "$" + f"{n:,}".replace(",", ".")


# ---------- catálogo (mismas reglas que js/base.js) ----------
def slug(s):
    s = "".join(c for c in unicodedata.normalize("NFD", s) if not unicodedata.combining(c)).lower().strip()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def leer_catalogo(ruta=None):
    if ruta:
        texto = Path(ruta).read_text(encoding="utf-8-sig")
    else:
        conf = (RAIZ / "js/config.js").read_text(encoding="utf-8")
        url = re.search(r'CSV_URL\s*=\s*"([^"]+)"', conf).group(1)
        texto = urllib.request.urlopen(url, timeout=60).read().decode("utf-8-sig")
    filas = [f for f in csv.reader(io.StringIO(texto)) if any(c.strip() for c in f)]
    if len(filas) < 50:
        sys.exit("El catálogo llegó vacío o cortado: no se genera nada.")
    P = []
    for f in filas[1:]:
        f = f + [""] * (9 - len(f))
        mostrar, cat, nombre, tam, precio, antes = (x.strip() for x in f[:6])
        if not nombre or slug(mostrar or "si") in ("no", "n", "0", "oculto"):
            continue
        s = slug(nombre)
        if re.match(r"^pack-[23]-camisetas-personalizadas-", s) or re.match(r"^pack-\d+-animalitos$", s):
            continue                                    # solo dan el precio de la oferta
        cat, _, tema = (x.strip() for x in cat.partition(" · "))
        num = lambda t: int(re.sub(r"\D", "", t) or 0)
        P.append(dict(cat=cat, tema=tema, nombre=nombre, tam=tam, precio=num(precio), antes=num(antes), slug=s))
    return P


def rango(P, f):
    ps = [p["precio"] for p in P if p["precio"] and f(p)]
    if not ps:
        sys.exit("Una línea de producto quedó sin precios: revisar los nombres de categoría de la planilla.")
    return min(ps), max(ps)


def txt_rango(r):
    return clp(r[0]) if r[0] == r[1] else f"{clp(r[0])} a {clp(r[1])}"


def lineas(P):
    """(nombre, qué es, tamaños, rango, ruta en la tienda)"""
    cat = lambda *c: (lambda p: p["cat"] in c)
    cc = next((p["tam"] for p in P if p["slug"] == "colo-colo"), "46 × 43 cm")
    masc = lambda p: "mascota" in p["nombre"].lower()
    return [
        ("Escudos de fútbol", "Clubes chilenos e internacionales, y selecciones. Planos, para colgar.",
         f"El de Colo-Colo mide {cc}; el más chico, 23 × 32 cm. Varios clubes tienen más de un tamaño.",
         rango(P, cat("Escudos de fútbol")), "#c/escudos-chilenos"),
        ("Camisetas personalizadas", "Camiseta de tu equipo en mini bloques, con el nombre y el número que quieras. Es un cuadro para colgar, no es ropa. La Mini cuesta menos si va con un escudo.",
         "4 tamaños: Mini, Mediana, Grande y Gigante (25 a 49 cm).", rango(P, cat("Camisetas")), "#c/camisetas"),
        ("Cuadros de música", "Discos y artistas: Bad Bunny, Harry Styles, Arctic Monkeys, Michael Jackson, Stray Kids.",
         "22 a 42 cm.", rango(P, cat("Música")), "#c/musica"),
        ("Figuras 3D mini", "Personajes de anime, videojuegos, series y películas, animalitos, donas, autitos, frutas y comidas. Quedan de pie.",
         "La mayoría mide entre 5 y 12 cm de alto.", rango(P, cat("Figuras 3D mini")), "#c/figuras-3d-mini"),
        ("Figuras 3D grandes", "Personajes y objetos en 3D, para el escritorio o la repisa.",
         "Hasta 18 cm de alto.", rango(P, cat("Figuras 3D grandes")), "#c/figuras-3d-grandes"),
        ("Figuras 2D", "Personajes planos, como cuadro para colgar en la pared.",
         "Según el diseño; la medida está en cada ficha.", rango(P, cat("Figuras 2D")), "#c/figuras-2d"),
        ("Básquetbol", "Escudos de equipos de la NBA.", "28 a 38 cm.", rango(P, cat("Básquetbol")), "#c/basquetbol"),
        ("Balones para colgar", "Balón de básquetbol y balón de vóleibol, planos.", "30, 39 y 48 cm.", rango(P, cat("Deportes")), "#c/deportes"),
        ("Tu mascota en píxel", "Mandas la foto de tu mascota y la diseñamos en mini bloques.",
         "Según la mascota (ejemplo: 30 × 54 cm).", rango(P, masc), "#c/mascotas"),
    ]


ESCUDOS_CL = ["Colo-Colo", "Universidad de Chile", "Universidad Católica", "Santiago Wanderers", "Everton", "Coquimbo Unido",
              "Cobreloa", "Palestino", "Unión Española", "Audax Italiano", "O'Higgins", "Huachipato", "Ñublense",
              "Deportes Concepción", "Deportes Iquique", "Deportes Temuco", "Deportes La Serena", "Rangers de Talca", "Magallanes"]
ALIAS_CL = {"Universidad de Chile": "u-de-chile", "Universidad Católica": "uc"}
ESCUDOS_INT = ["Boca Juniors", "River Plate", "Real Madrid", "Barcelona", "Manchester United", "Manchester City", "Liverpool Mini",
               "Arsenal", "Chelsea", "Inter", "AS Roma", "Inter de Miami"]
TEMAS = ["Pokémon", "Dragon Ball", "One Piece", "Demon Slayer", "Jujutsu Kaisen", "Attack on Titan", "Mario Bros", "Minecraft",
         "Marvel", "DC", "Disney", "Star Wars", "Harry Potter", "Hello Kitty y Kuromi", "KPop Demon Hunters", "Snoopy", "South Park"]


def existen(P, L):
    """Solo nombra lo que hoy está a la venta."""
    S = {p["slug"] for p in P}
    return [n for n in L if ALIAS_CL.get(n, slug(n)) in S]


PLAZOS = [("Santiago (Región Metropolitana)", "1 a 3 días hábiles"), ("Valparaíso a Biobío", "2 a 4 días hábiles"),
          ("Norte (Arica a Coquimbo) y sur (Araucanía a Los Lagos)", "3 a 6 días hábiles"), ("Aysén y Magallanes", "5 a 10 días hábiles")]
COSTOS = [("Santiago", "gratis desde $20.000 · $2.000 desde $18.000 · $3.000 bajo eso"),
          ("Regiones", "gratis desde $50.000 · $2.000 desde $40.000 · $3.000 bajo eso")]


def preguntas(R):
    return [
        ("¿Qué es Áureo?", "Áureo es una tienda chilena de escudos de fútbol, camisetas con nombre, cuadros de música y figuras en mini bloques para armar. La atienden Javi y Caro, que diseñan los escudos pieza por pieza y empacan cada pedido."),
        ("¿Viene armado?", "No: lo armas tú, esa es la gracia. Llega en caja, con las piezas separadas por color, piezas de más y el instructivo impreso."),
        ("¿Es difícil armarlo?", "Si sabes seguir colores, lo armas. El instructivo va fila por fila y, si te trabas, te ayudamos por WhatsApp."),
        ("¿Cuánto se demora uno en armarlo?", "Un escudo como el de Colo-Colo toma 2 a 3 horas. Se puede armar solo, en pareja o en familia."),
        ("¿Cómo se cuelga?", "Con un gancho que se arma con las mismas piezas. La caja trae una tarjeta que enseña a hacerlo."),
        ("¿Cuánto cuesta?", f"Las figuras 3D mini parten en {clp(R['Figuras 3D mini'][0])}, los cuadros de música en {clp(R['Cuadros de música'][0])} y los escudos de fútbol en {clp(R['Escudos de fútbol'][0])}. El precio exacto está en la ficha de cada producto."),
        ("¿Cuánto demora en llegar?", "Desde que se confirma el pago: Santiago 1 a 3 días hábiles; Valparaíso a Biobío 2 a 4; norte y sur 3 a 6; Aysén y Magallanes 5 a 10. Siempre con número de seguimiento."),
        ("¿Cuánto cuesta el envío?", "En Santiago es gratis desde $20.000 y en regiones desde $50.000. Bajo esos montos cuesta $2.000 o $3.000, según el total del pedido."),
        ("¿Cómo se paga?", "Por transferencia. Haces el pedido en la web, lo confirmas por WhatsApp con Javi o Caro y ahí transfieres."),
        ("¿Se puede mandar de regalo?", "Sí, directo a quien lo recibe. Se marca al completar los datos del pedido."),
        ("¿Qué pasa si falta una pieza?", "Siempre van piezas de más. Y si en 30 días te falta una, te la mandamos."),
        ("¿Hacen diseños a pedido?", "Sí. Si no está tu equipo, tu banda o tu personaje, mandas la imagen por WhatsApp y te decimos si se puede. El diseño cuesta $3.000 y el precio final depende del tamaño."),
    ]


# ---------- piezas de HTML ----------
CSS = """:root{--oro:#B8924A;--texto:#141210;--suave:#504b45;--linea:#e7e4de;--banda:#f6f5f2;--osc:#5E1A26;--cta:#1b8745}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:#fff;color:var(--texto);font:400 17px/1.6 Manrope,system-ui,sans-serif;overflow-wrap:break-word}
a{color:#7a5a1e}img{max-width:100%;height:auto;display:block}
.cab{background:#0b0b0b;border-bottom:1px solid #222}.cab div{max-width:860px;margin:auto;padding:12px 20px;display:flex;justify-content:space-between;align-items:center;gap:12px}
.cab a{color:#f3eee4;text-decoration:none;font-weight:700;font-size:15px}
main{max-width:860px;margin:auto;padding:32px 20px 48px}
h1,h2{font-family:Anton,Impact,sans-serif;font-weight:400;text-transform:uppercase;line-height:1.1;text-wrap:balance}
h1{font-size:clamp(32px,7vw,52px);margin:0 0 14px}h2{font-size:clamp(25px,5vw,34px);margin:44px 0 10px}h3{font-size:18px;margin:22px 0 4px}
p{margin:0 0 14px}ul,ol{margin:0 0 14px;padding-left:22px}li{margin:5px 0}.intro{font-size:19px}.nota{color:var(--suave);font-size:15px}
.btn{display:inline-block;background:var(--cta);color:#fff;font-weight:800;text-decoration:none;padding:13px 22px;margin:4px 8px 4px 0}
.btn.b{background:none;color:var(--texto);box-shadow:inset 0 0 0 1.5px var(--texto)}
table{width:100%;border-collapse:collapse;margin:0 0 14px;font-size:16px}th,td{text-align:left;vertical-align:top;padding:11px 10px 11px 0;border-bottom:1px solid var(--linea)}
thead th{font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:var(--suave)}.pr{font-weight:800;white-space:nowrap}
footer{background:#0b0b0b;color:#b5aea2;font-size:14px;text-align:center;padding:24px 16px}footer a{color:#f3eee4}
.ficha{display:grid;grid-template-columns:1fr 1fr;gap:28px;align-items:start}.precio{font-size:30px;font-weight:800;margin:0 0 6px}.precio s{font-size:18px;font-weight:500;color:var(--suave)}
@media(max-width:640px){.ficha{grid-template-columns:1fr}
.lineas thead{position:absolute;left:-9999px}.lineas tr{display:block;padding:14px 0;border-bottom:1px solid var(--linea)}.lineas th,.lineas td{display:block;border:0;padding:1px 0}.lineas th{font-size:18px}}"""


def ld(obj):
    return '<script type="application/ld+json">\n' + json.dumps(obj, ensure_ascii=False, indent=1).replace("</", "<\\/") + "\n</script>"


def pagina(titulo, desc, url, cuerpo, datos, imagen, noindex=False, tipo="website"):
    return f"""<!doctype html>
<html lang="es-CL">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<!-- Página generada por _herramientas/generar_paginas.py. No editar a mano. -->
<title>{e(titulo)}</title>
<meta name="description" content="{e(desc)}">
{'<meta name="robots" content="noindex">' if noindex else f'<link rel="canonical" href="{url}">'}
<meta property="og:site_name" content="Áureo"><meta property="og:type" content="{tipo}"><meta property="og:locale" content="es_CL">
<meta property="og:title" content="{e(titulo)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{imagen}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/isotipo.svg">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Anton&amp;family=Manrope:wght@400;700;800&amp;display=swap" rel="stylesheet">
<style>{CSS}</style>
{ld(datos)}
</head>
<body>
<header class="cab"><div><a href="/inicio/"><img src="/logo.svg" alt="Áureo" width="110" height="30" style="height:30px;width:auto"></a><a href="/#c/todo">Ver el catálogo →</a></div></header>
<main>
{cuerpo}
</main>
<footer>Precios en pesos chilenos · Pago por transferencia, coordinado por WhatsApp<br><a href="/inicio/">Inicio</a> · <a href="/sobre/">Sobre Áureo</a> · <a href="{IG}">@aureo.cl</a>{legales()}</footer>
</body>
</html>
"""


def publicada(d):
    """Privacidad y términos se enlazan solo cuando dejan de ser borrador (existen y no tienen noindex)."""
    f = RAIZ / d / "index.html"
    return f.exists() and "noindex" not in f.read_text(encoding="utf-8")


def legales():
    return "".join(f' · <a href="/{d}/">{t}</a>' for d, t in (("privacidad", "Privacidad"), ("terminos", "Términos"))
                   if publicada(d))


def tienda_ld():
    return {"@type": "OnlineStore", "@id": BASE + "/#tienda", "name": "Áureo", "alternateName": ["Aureo", "aureo.cl"],
            "url": BASE + "/inicio/", "logo": BASE + "/isotipo.svg", "image": BASE + "/img/vista-previa.jpg",
            "description": "Tienda chilena de escudos de fútbol, camisetas con nombre, cuadros de música y figuras en mini bloques para armar. Envío a todo Chile.",
            "telephone": "+" + WA, "sameAs": [IG], "areaServed": {"@type": "Country", "name": "Chile"},
            "contactPoint": {"@type": "ContactPoint", "contactType": "customer service", "telephone": "+" + WA,
                             "url": "https://wa.me/" + WA, "availableLanguage": "es", "areaServed": "CL"}}


def migas(*pasos):
    return {"@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": n, "item": u} for i, (n, u) in enumerate(pasos)]}


def sobre(P):
    L = lineas(P)
    R = {n: r for n, _, _, r, _ in L}
    Q = preguntas(R)
    url = BASE + "/sobre/"
    titulo = "Sobre Áureo: escudos y figuras en mini bloques para armar | Chile"
    desc = (f"Qué es Áureo, qué vende y cómo se compra: escudos de fútbol desde {clp(R['Escudos de fútbol'][0])}, camisetas con tu nombre, "
            f"cuadros de música y figuras en mini bloques. Envío a todo Chile.")
    lista = lambda xs: ", ".join(xs[:-1]) + " y " + xs[-1]
    filas = "\n".join(f'<tr><th scope="row"><a href="/{u}">{e(n)}</a></th><td>{e(q)}</td><td>{e(t)}</td><td class="pr">{txt_rango(r)}</td></tr>'
                      for n, q, t, r, u in L)
    par = lambda T: "\n".join(f'<tr><th scope="row">{e(a)}</th><td>{e(b)}</td></tr>' for a, b in T)
    cl, it, te = existen(P, ESCUDOS_CL), [n.replace(" Mini", "") for n in existen(P, ESCUDOS_INT)], [t for t in TEMAS if any(p["tema"] == t for p in P)]
    cuerpo = f"""<h1>Áureo: escudos de fútbol y figuras en mini bloques para armar</h1>
<p class="intro"><strong>Áureo es una tienda chilena que vende escudos de fútbol, camisetas con tu nombre, cuadros de música y figuras en mini bloques para armar.</strong> No viene armado: te llega la caja con las piezas separadas por color y el instructivo impreso, lo armas tú y lo cuelgas en la pared o lo dejas en la repisa. Se compra en la web, se confirma por WhatsApp y se envía a todo Chile.</p>
<p><a class="btn" href="/#c/todo">Ver el catálogo</a><a class="btn b" href="https://wa.me/{WA}">Escribir por WhatsApp</a></p>

<h2>Áureo en pocas líneas</h2>
<ul>
<li><strong>Qué es:</strong> tienda en línea de diseños en mini bloques para armar.</li>
<li><strong>Quiénes son:</strong> Javi y Caro. Diseñan los escudos pieza por pieza, empacan los pedidos y atienden por WhatsApp.</li>
<li><strong>Dónde vende:</strong> en todo Chile, con envío a domicilio.</li>
<li><strong>Precios:</strong> desde {clp(min(r[0] for r in R.values()))} (figuras 3D mini); escudos de fútbol desde {clp(R['Escudos de fútbol'][0])}.</li>
<li><strong>Experiencia:</strong> más de 700 personas ya armaron el suyo.</li>
<li><strong>Contacto:</strong> WhatsApp <a href="https://wa.me/{WA}">{WA_TXT}</a> e Instagram <a href="{IG}">@aureo.cl</a>.</li>
</ul>

<h2>Qué vende y cuánto cuesta</h2>
<table class="lineas">
<thead><tr><th scope="col">Producto</th><th scope="col">Qué es</th><th scope="col">Tamaño</th><th scope="col">Precio</th></tr></thead>
<tbody>
{filas}
</tbody></table>
<p class="nota">Precios en pesos chilenos, tomados del catálogo el {FECHA}. El precio vigente es el de la ficha de cada producto.</p>
<h3>Escudos de clubes chilenos</h3>
<p>Entre otros: {e(lista(cl))}. <a href="/#c/escudos-chilenos">Ver todos los escudos chilenos</a>.</p>
<h3>Escudos internacionales</h3>
<p>Entre otros: {e(lista(it))}. <a href="/#c/escudos-internacionales">Ver los escudos internacionales</a>.</p>
<h3>Figuras y personajes</h3>
<p>Hay figuras de {e(lista(te))}, entre otras temáticas. <a href="/#c/tematicas">Ver todas las temáticas</a>.</p>

<h2>Para quién es</h2>
<ul>
<li><strong>Hinchas</strong> que quieren el escudo de su club en la pared.</li>
<li><strong>Quien busca un regalo</strong> para el papá hincha, la pareja, los niños o un amigo fan. Se envía directo a quien lo recibe.</li>
<li><strong>Fans</strong> de la música, el anime, los videojuegos y las series.</li>
<li><strong>Quien tiene mascota</strong> y la quiere en mini bloques.</li>
<li><strong>Familias y parejas</strong> que buscan un panorama sin pantallas para una tarde.</li>
</ul>

<h2>Cómo se compra</h2>
<ol>
<li>Eliges el diseño en el <a href="/#c/todo">catálogo</a> y lo agregas a tu pedido.</li>
<li>Completas tus datos de entrega y envías el pedido por WhatsApp.</li>
<li>Javi o Caro lo confirman contigo y pagas por transferencia.</li>
<li>Te llega la caja a tu casa, con número de seguimiento.</li>
<li>Lo armas fila por fila, siguiendo los colores, y lo cuelgas.</li>
</ol>

<h2>Envíos a todo Chile</h2>
<table><thead><tr><th scope="col">Zona</th><th scope="col">Plazo desde que se confirma el pago</th></tr></thead><tbody>
{par(PLAZOS)}
</tbody></table>
<table><thead><tr><th scope="col">Destino</th><th scope="col">Costo según el total del pedido</th></tr></thead><tbody>
{par(COSTOS)}
</tbody></table>

<h2>Garantías</h2>
<ul>
<li><strong>Piezas completas:</strong> siempre van piezas de más. Y si en 30 días te falta una, te la mandamos.</li>
<li><strong>Llega bien:</strong> si algo llega dañado, te lo solucionamos.</li>
<li><strong>Seguimiento:</strong> te mandamos el número apenas sale tu pedido.</li>
<li><strong>Ayuda para armarlo:</strong> si te trabas, nos escribes por WhatsApp y te guiamos.</li>
</ul>

<h2>Diseños a pedido y mascotas</h2>
<p>Si no está tu equipo, tu banda o tu personaje, mandas la imagen por WhatsApp y te decimos si se puede. El diseño cuesta $3.000 y el precio final depende del tamaño. Tu mascota en píxel se hace con su foto y cuesta {txt_rango(R['Tu mascota en píxel'])}.</p>

<h2>Preguntas frecuentes</h2>
{chr(10).join(f'<h3>{e(q)}</h3>{chr(10)}<p>{e(a)}</p>' for q, a in Q)}

<h2>Contacto</h2>
<ul>
<li>WhatsApp: <a href="https://wa.me/{WA}">{WA_TXT}</a></li>
<li>Instagram: <a href="{IG}">@aureo.cl</a></li>
<li>Web: <a href="/inicio/">{BASE.replace("https://", "")}</a></li>
</ul>
<p class="nota">Página actualizada el {FECHA}.</p>"""
    datos = {"@context": "https://schema.org", "@graph": [
        tienda_ld() | {"hasOfferCatalog": {"@type": "OfferCatalog", "name": "Catálogo de Áureo", "itemListElement": [
            {"@type": "OfferCatalog", "name": n, "description": f"{q} Precio: {txt_rango(r)} CLP.", "url": TIENDA + u} for n, q, t, r, u in L]}},
        {"@type": "AboutPage", "@id": url + "#pagina", "url": url, "name": titulo, "description": desc, "inLanguage": "es-CL",
         "dateModified": HOY.isoformat(), "about": {"@id": BASE + "/#tienda"}},
        {"@type": "FAQPage", "@id": url + "#preguntas", "inLanguage": "es-CL", "mainEntity": [
            {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in Q]},
        migas(("Áureo", BASE + "/inicio/"), ("Sobre Áureo", url))]}
    return pagina(titulo, desc, url, cuerpo, datos, BASE + "/img/vista-previa.jpg"), L


def llms(L):
    legal = "".join(f"- [{t}]({BASE}/{d}/)\n" for d, t in (("privacidad", "Política de privacidad"), ("terminos", "Términos y condiciones"))
                    if publicada(d))
    return f"""# Áureo

> Tienda chilena de escudos de fútbol, camisetas con tu nombre, cuadros de música y figuras en mini bloques para armar. Se compra en la web, se confirma por WhatsApp y se envía a todo Chile.

El producto no viene armado: llega en caja con las piezas separadas por color, piezas de más e instructivo impreso. Pago por transferencia. Envío gratis en Santiago desde $20.000 y en regiones desde $50.000. Precios en pesos chilenos al {FECHA}.

## Información del negocio

- [Sobre Áureo]({BASE}/sobre/): qué vende, precios, tamaños, cómo se compra, envíos, garantías y preguntas frecuentes (HTML sin JavaScript)
- [Inicio]({BASE}/inicio/): portada de la tienda
{legal}
## Productos

El catálogo se dibuja con JavaScript; los datos principales están en la página «Sobre Áureo».

{chr(10).join(f"- [{n}]({TIENDA}{u}): {txt_rango(r)}. {q}" for n, q, t, r, u in L)}
- [Diseño a pedido]({TIENDA}#c/a-pedido): el diseño cuesta $3.000; el precio final depende del tamaño

## Contacto

- [WhatsApp {WA_TXT}](https://wa.me/{WA})
- [Instagram @aureo.cl]({IG})
"""


def sitemap():
    rutas = ["inicio", "sobre"] + [d for d in ("privacidad", "terminos") if publicada(d)]
    return ('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
            + "".join(f"  <url><loc>{BASE}/{r}/</loc>" + (f"<lastmod>{HOY.isoformat()}</lastmod>" if r == "sobre" else "") + "</url>\n" for r in rutas)
            + "</urlset>\n")


# ---------- muestra de página por producto ----------
MUESTRA = {
    "colo-colo": ("Escudo de Colo-Colo en mini bloques para armar", "El escudo de Colo-Colo en mini bloques, para armar fila por fila y colgar en la pared.", "Escudos chilenos", "#c/escudos-chilenos", "¿Cuánto se demora uno en armarlo?"),
    "bad-bunny-un-verano-sin-ti": ("Cuadro Bad Bunny «Un Verano Sin Ti» en mini bloques", "El disco «Un Verano Sin Ti» de Bad Bunny como cuadro en mini bloques, para armar y colgar.", "Cuadros de música", "#c/musica", None),
    "gengar-mini": ("Figura de Gengar en mini bloques para armar", "Gengar en 3D, en mini bloques, para armar y dejar de pie en la repisa o el escritorio.", "Figuras 3D mini", "#c/figuras-3d-mini", None),
}


def muestra(P):
    por = {p["slug"]: p for p in P}
    Q = dict(preguntas({n: r for n, _, _, r, _ in lineas(P)}))
    for s, (h1, frase, cat, ucat, extra) in MUESTRA.items():
        p = por.get(s)
        if not p or not p["precio"] or not (RAIZ / f"fotos/{s}.jpg").exists():
            print("  sin muestra (no está a la venta o no tiene foto):", s)
            continue
        ficha, foto = f"/#p/{s}", f"{BASE}/fotos/{s}.jpg"
        url = f"{BASE}/p/{s}/"                          # la dirección que tendría la página real
        qs = [q for q in ("¿Viene armado?", "¿Es difícil armarlo?", extra, "¿Cuánto demora en llegar?", "¿Cómo se paga?", "¿Qué pasa si falta una pieza?") if q]
        desc = f"{frase} {p['tam']}, {clp(p['precio'])}. Envío a todo Chile."
        antes = f"<s>{clp(p['antes'])}</s> " if p["antes"] > p["precio"] else ""
        cuerpo = f"""<p class="nota"><a href="/inicio/">Inicio</a> › <a href="/{ucat}">{e(cat)}</a> › {e(p['nombre'])}</p>
<div class="ficha"><img src="/fotos/{s}.jpg" alt="{e(h1)}">
<div><h1 style="font-size:clamp(28px,6vw,40px)">{e(h1)}</h1>
<p>{e(frase)}</p>
<p class="precio">{antes}{clp(p['precio'])}</p>
<ul><li>Medida: {e(p['tam'])}</li><li>No viene armado: lo armas tú, con el instructivo impreso</li><li>Piezas separadas por color, y piezas de más</li><li>Envío a todo Chile, con seguimiento</li></ul>
<p><a class="btn" href="{ficha}">Lo quiero</a></p></div></div>
<h2>Preguntas</h2>
{chr(10).join(f'<h3>{e(q)}</h3>{chr(10)}<p>{e(Q[q])}</p>' for q in qs)}"""
        datos = {"@context": "https://schema.org", "@graph": [
            {"@type": "Product", "@id": url + "#producto", "name": h1, "description": desc, "image": [foto], "sku": s,
             "category": cat, "brand": {"@type": "Brand", "name": "Áureo"}, "size": p["tam"],
             "offers": {"@type": "Offer", "url": url, "price": p["precio"], "priceCurrency": "CLP",
                        "itemCondition": "https://schema.org/NewCondition", "seller": {"@id": BASE + "/#tienda"}}},
            tienda_ld(), migas(("Áureo", BASE + "/inicio/"), (cat, TIENDA + ucat), (p["nombre"], url))]}
        d = RAIZ / "sobre/_muestra" / s
        d.mkdir(parents=True, exist_ok=True)
        escribir(d / "index.html", pagina(f"{h1} | Áureo", desc, url, cuerpo, datos, foto, noindex=True, tipo="product"))


def escribir(ruta, texto):
    ruta.parent.mkdir(parents=True, exist_ok=True)
    ruta.write_text(texto, encoding="utf-8", newline="\n")
    print("  ", ruta.relative_to(RAIZ))


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    a = sys.argv[1:]
    P = leer_catalogo(a[a.index("--csv") + 1] if "--csv" in a else None)
    print(len(P), "filas a la venta")
    pag, L = sobre(P)
    escribir(RAIZ / "sobre/index.html", pag)
    escribir(RAIZ / "llms.txt", llms(L))
    escribir(RAIZ / "sitemap.xml", sitemap())
    if "--muestra" in a:
        muestra(P)
