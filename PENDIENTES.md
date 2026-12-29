# Pendientes de la página web

Tablero común de los dos PCs. Antes de tomar algo, revisar que nadie lo tenga «en curso».
Formato: `hilo · qué · quién · estado` (estado: por hacer · en curso · espera a Áureo · listo).

## En curso
- W3 · **Tablero de proyectos en vivo** (`bandeja/proyectos.html` + ruta `/api/proyectos` en `api/worker.js` + link «Proyectos» en `negocio/menu.js` y en el menú del panel): PC Windows (Áureo, Claude), 29-dic · en curso
- W1/W2 · **Embudo de escudos «una página, un paso»** (Áureo, 21-dic): se trabaja en una rama aparte, `embudo-escudos`, solo en el PC Windows, sin publicar; se publica por partes con el sí de Áureo. **Si el otro PC va a tocar la ficha (`vistaFicha` en `js/vitrina.js`) o los pasos del pedido (`js/pedido.js`), avisar aquí antes**, para no chocar. Lo demás (fotos, planilla, bandeja, productos nuevos) sigue normal · Áureo (Windows) · en curso
- W3 · **Fase 2** (Áureo dijo «parte», 4-dic). Paso 1 listo: Cloudflare es la entrada y pasa cada pedido a Google con reintentos. Siguen: paso 2 la bandeja lee de Cloudflare (más rápida) · paso 3 las acciones (pagó, empacado, enviado) se guardan en Cloudflare y Google solo recibe VENTAS y manda los correos · paso 4 entrar con código al correo en vez de la clave · en pausa hasta que Áureo diga (6-dic: «más adelante»)

## Por hacer
- W3 · **Bandeja: mostrar nombre y número de las camisetas Mediana/Grande/Gigante** (vienen en `items[].det` del pedido desde el 9-dic; hoy solo llegan por WhatsApp). Cambiar `Codigo.gs` (sanear `det` y mostrarlo en el resumen y en «Qué preparar») e instalar versión nueva · por hacer
- W1/W2 · **A futuro: «haz la tuya»** (Áureo, 6-dic): el cliente ve una camiseta de cierto tamaño y pide la suya con su equipo, nombre y número. No antes de tener más camisetas en esos tamaños. Borrador ya probado (configurador + mensaje de WhatsApp) en la historia de PROGRESS del repo privado, 6-dic · por hacer
- W1/W2/W3 · Renombrar los tamaños de las camisetas a Chica · Mediana · Grande · Gigante (hoy Promo · Chica · Mediana · Grande): planilla web, PRECIOS y bandeja en el mismo cambio (la bandeja cruza por nombre) · espera a Áureo
- W2/W3 · Región con número + comuna en desplegable (6-dic, Áureo): subido; en la bandeja se perdió el 7-dic y se repuso el 8-dic (junto con la dirección en 4 casillas). Falta mirar la bandeja con la clave y pedidos reales (el aviso «Comuna escrita a mano» y la lista de comunas en Editar / + Manual) · Áureo · espera a Áureo
- W3 · Bandeja: pegar `Codigo.gs` nuevo en Apps Script (Implementar → Nueva versión) para que lea `descPack` (descuento Pack Messi + Ronaldo del carrito) y lo reparta en las camisetas; mientras no se pegue, esos pedidos salen con el aviso «los productos suman… pero el total fue…» y el total igual está bien · Áureo · espera a Áureo

### Juntado el 4-dic-2026 desde los chats de {AUREO} PÁGINA WEB (Windows) y lo que subió el Mac
- W3 · Bandeja (Apps Script `Codigo.gs`): rotula «Camiseta con escudo» aunque el pedido no tenga escudo (el total va bien) · por hacer
- W3 · Bandeja: 2 casos de camisetas cobradas mal del 28-nov y 3-dic (detalle en PROGRESS del repo privado): corregir un total y decidir si se devuelve la diferencia del otro · Áureo/Caro · espera a Áureo
- W2 · Envío Santiago desde $18.000 a domicilio $2.000 (regla nueva de Caro, ya en la web): falta que Áureo la vea y **pegar los textos nuevos del asistente en la app de Meta** · Áureo · espera a Áureo
- W1 · Categorías: escribir « · Fútbol» en la categoría de la Pelota de fútbol en la planilla «Catálogo Aureo (web)» · Áureo · espera a Áureo
- W1 · Categorías: juntar Dragon Ball, Naruto y One Piece en «Anime», ponerle otro nombre a «Otros» y sumar «Mamá» en regalos por persona · por hacer
- W1/W2 · Landing de escudo (Colo-Colo): aprobar el copy «Lo que se vive armándolo» · texto de hincha de Lota (no hay ficha de fandom) · de dónde sale el stock real («Solo quedan 5» es ejemplo) · pantallas 2, 3 y 4 del funnel · después usarla de plantilla · Áureo · espera a Áureo
- W2 · Misión Áureo (landing de reseña y reventa): decidir el precio de cliente (−$3.000, −$4.000 o −$5.000 por escudo) y si aplica solo a escudos o también a figuras · Áureo · espera a Áureo
- W4 · Píxel + API de conversiones: el primer paso es de Áureo (crear el píxel en Meta y pasar su número); después el token de Meta como clave secreta en Cloudflare · Áureo · espera a Áureo
- W3 · Estudio dentro de la bandeja (selector Tienda | Estudio, solo link, sin app instalable): partir después del 4-dic · por hacer
- W2 · Borrador sin publicar del botón «Enviar por WhatsApp» como link común (27-nov) en `web/borradores/` del repo privado: decidir si se retoma o se bota · espera a Áureo
- W2 · Probar el salto a WhatsApp en un celular real desde Instagram (pendiente desde el 19 y 27-nov) · Áureo · espera a Áureo

### Lo que ya estaba
- W3 · Bandeja: instalar en Apps Script el `Codigo.gs` nuevo (repo Aureo, 4-dic) para que se vea la tarjeta «De / Para» · Áureo · espera a Áureo
- W2 · Escribir las cuentas de Javi y Caro en `CUENTAS` (`js/config.js`): mientras estén vacías, la pantalla de pago dice «te mandamos los datos por WhatsApp» · Áureo/Caro · espera a Áureo
- W2 · Oferta única por equipo: cada club con su complemento (escudo clásico, estandarte, pelota…) en vez de la pelota mini para todos · por hacer (Áureo, 20-nov)
- W1/W2 · Pack de camisetas: mejor montaje de la imagen (escudo + camisetas), partiendo por la landing de Colo-Colo · por hacer (Áureo, 20-nov)
- W4 · Comprar dominio (aureocl.cl o tiendaaureo.cl) y conectarlo a Cloudflare · Áureo · espera a Áureo
- W4 · Píxel «Aureo web» en Meta + verificar dominio + aviso de cookies · por hacer
- Todos · Pasar este repo a privado y dejar aureocl.github.io redirigiendo al dominio nuevo · espera a Áureo

## Listo
- W1 + Comunes · **Sección «14f♥», títulos del menú y colores café y dorado** · Claude (Mac) · listo (29-dic)
- W1 · **Buscador: camiseta con tu nombre junto a cada escudo** (`conCamisetas` en `js/vitrina.js`) · Claude (Mac) · listo (9-dic)
- W1 · **Landing de camiseta de jugador: Ronaldo** (`vistaCamJug`, `LANDING_CAM`), ya con los tamaños Mediana · Grande · Gigante · Áureo (PC Windows) · listo (9-dic). Falta sumar Messi (una entrada en `LANDING_CAM`)
- Comunes + W1 · **Enter en el buscador = página con todas las coincidencias** (`/#b/<texto>`; portada `/inicio/` y catálogo) · Claude (Mac) · listo (9-dic)
- W1 · Inter e Inter de Miami en Escudos internacionales (lista `INTL` de `js/vitrina.js`) · Claude (PC Windows) · listo (5-dic)
- Comunes + W1 · **Tamaños automáticos**: «X» y «X Grande / Chico / Mini…» salen en una sola tarjeta y se elige el tamaño en la ficha (Cobresal, Inter, Dortmund, Maestro Roshi) · Claude (PC Windows) · listo (5-dic)
- W1 + W2 + Común · Camisetas Messi Barcelona y Ronaldo Portugal (4 tamaños), pack Messi + Ronaldo y descuento automático en el carrito al llevar las dos · Claude (PC Windows) · listo (4-dic)
- W2 + Común · **Sin Punto Blue** (solo domicilio; regiones gratis desde $60.000, $2.000 desde $40.000), sin envío gratis por camisetas, tarjeta **De / Para** en regalo sin empaque, colección = solo oferta del 2.º escudo · Áureo · 4-dic-2026 · falta: textos del asistente de Meta, premio de `/armar`, Punto Blue del ingreso rápido
- W2 · **Camisetas siempre a precio de pack**: las agregadas desde el catálogo ya no se cobran sueltas; sin escudo, pack de solas con envío gratis desde 2 y paso «Tus camisetas» con equipo, nombre y número · Áureo · 3-dic-2026 · falta: que la bandeja (Apps Script) no las rotule «Camiseta con escudo» cuando no hay escudo
- W1 · **Música por artista**: menú Música con Bad Bunny, Harry Styles, Arctic Monkeys, Michael Jackson; página por artista (`#c/musica-bad-bunny`…) y `#c/musica` con una sección por artista · Áureo · 2-dic-2026
- W1 + Comunes · **Categorías nuevas**: menú Fútbol · Básquetbol · Música · Temáticas · «¿No sabes qué elegir?» (reemplaza a Regalos) · Personalizados; temática Fútbol (`#c/tema-futbol`) con figuras + escudos + camisetas; `#c/elegir`; Figuras 3D/2D por serie con leyenda; filtro 3D/2D en cada serie; home solo con ☰ Categorías y buscador por serie · Áureo · 2-dic-2026 · falta: Pelota de fútbol con « · Fútbol» en la planilla (hoy va por código)
- W1 (+ Comunes y W4) · **Home v2 oficial** en `/inicio/` (la raíz redirige si no hay `#…`; fichas, categorías, carrito y modo equipo igual) · Áureo · 1-dic-2026 · falta: Quiénes somos (foto de Javi y Caro), pack hincha, confirmar el +300, píxel de Meta
- W3 · Pestaña **Colaboraciones** de la bandeja (creadores por pasos, guardado en Cloudflare D1): `bandeja/colaboraciones.html` + `/api/colabs` · Áureo · 1-dic-2026 · falta: «Crear envío» que arme el pedido en Pedidos y «¿Cómo nos conoció?» en cada pedido (fase 2)
- W1 · Sello «2D» / «3D» en cada tarjeta (arriba a la derecha de la foto) y dato «🖼️ 2D, para colgar» / «🧊 Figura 3D, de pie» en la ficha; personalizados a pedido sin sello · Áureo · 30-nov-2026
- W1 + Común · Malleco Unido en una sola ficha con 4 tamaños (`VARIANTES` + `NOMBRE_VARIANTES`) · Áureo · 29-nov-2026
- W2 · Salto a WhatsApp arreglado: app directa en celular (sin la página «Descargar»), WhatsApp Web en computador, y en «Pedido listo» aviso + botones de respaldo (abrir, otra forma, copiar pedido y número) · Áureo · 27-nov-2026 · **falta probarlo en un celular real desde Instagram**
- W1 + Común · Home nueva «Arma lo que amas», menú desplegable / ☰ Menú y página por categoría (`#c/…`) · Áureo · 26-nov-2026 · falta: direcciones para Google (`/musica/`), packs por tramos de precio, fotos de clientes y de Javi y Caro
- W4 + W3 · Pestaña **Visitas** en la bandeja con datos reales: la página anota cada visita (anónima) en VISITAS del maestro · Áureo · 25-nov-2026 · script instalado en Google como versión 17 (primera visita registrada)
- W4 · Pestaña «Visitas» de prueba (estilo Shopify, números de ejemplo): aureocl.github.io/bandeja/visitas-prueba.html · Áureo · 25-nov-2026
- W3 · Bandeja: gasto diario de Meta (pestaña ADS) + «¿Estamos ganando?» con metas diarias y gráficos estilo Shopify · Áureo · 25-nov-2026
- Común + W1 · Envío gratis a punto Blue en todo Chile desde $40.000 (a domicilio en regiones $3.000) · Áureo · 24-nov-2026
- W3 · Bandeja con **Inicio** (vendido hoy, lo que hay que hacer, últimos 7 días y pedidos) y **Ventas** (hoy, 7 y 30 días, mes: ventas, pedidos, ticket, margen estimado, por día, día de la semana, hora, del pedido al despacho, lo más vendido, ofertas, regiones, cuentas). La tarjeta del pedido muestra «Dice que transfirió a Javi/Caro» · Áureo · 24-nov-2026
- W1 · Portada de presentación a pantalla completa + categorías con ejemplos que avanzan solos · Áureo · 23-nov-2026
- W1 · Piezas en la ficha de todos los escudos (Real Madrid y 8 que no tenían) · Áureo · 22-nov-2026
- W2 · Mini de regalo con confirmación (no automática) + Ingreso rápido interno con descuentos (`#rapido`) · Áureo · 21-nov-2026
- W1/W2 · Oferta especial en rojo en la ficha de cada escudo: escudo + 2 camisetas DEL MISMO EQUIPO (PAPA 1 / HIJO 10), botón «Lo quiero con camisetas»; el paso del pack ya no muestra camisetas de otro club · Áureo · 21-nov-2026
- W3 · Bandeja en página propia `aureocl.github.io/bandeja` (funciona en celulares con varias cuentas de Google) · Áureo · 20-nov-2026
- Común + W2 · Catálogo se actualiza solo con versión nueva + modo equipo (`?equipo=javi|caro`, guarda directo en la bandeja) · Áureo · 20-nov-2026
- W1 · Página `/armar` del QR de la tarjeta de regalo: armar 2D, 3D, trucos, colgar y Tu misión Áureo (plazo de la misión: 1 mes desde que llega el pedido, por confirmar) · Áureo · 20-nov-2026
- W2 · Checkout: mini de regalo solo con productos desde $13.000, 5 camisetas = la 6.ª de regalo, sin campo de fecha, mensaje corto, pantalla «Paga por transferencia» con las cuentas de Javi y Caro antes de WhatsApp · Áureo · 20-nov-2026
- W2 + W3 · Cada pedido web queda guardado con su AU-… y hay bandeja para Áureo y Caro (Pagó a Javi/Caro → VENTAS). Va con Apps Script + el maestro en vez de Cloudflare D1 y `/admin` · Áureo · 20-nov-2026
- W1 · Sección «Los más vendidos» en oferta (Colo-Colo, U de Chile, UC, Wanderers) · Áureo · 20-nov-2026
- W2 · Datos de transferencia: van por WhatsApp (DATOS_PAGO vacío; así los copian y pegan) · Áureo · 19-nov-2026
- W1 · Precio antiguo tachado en rojo + etiqueta «Oferta» + «Ahorras $X» (12 escudos que bajaron el 19-nov) · Áureo · 19-nov-2026
- W2 + Común · Regla de envío gratis (Santiago + punto Blue en la región del club chileno; extranjeros solo Santiago), salto directo a WhatsApp y pedido que no se pierde · Áureo · 19-nov-2026 · **falta probarlo desde Instagram en un celular real**
- W2 · Oferta «Completa la colección» (20 %, hoy con la Pelota mini): **se deja** aunque tape la del 2.º escudo (Áureo) · 17-nov-2026 · *(4-dic: apagada; 6-dic: pelota en `SIN_STOCK`, sin blanco y negro)*
- W2 + Común · Descuento $1.000 por cada escudo desde 2; teléfono y correo obligatorios; «esperamos tu transferencia»; UC/Wanderers pagan envío bajo $20.000 · Áureo · 17-nov-2026
- Común · Aviso de Navidad al 10 de diciembre · Áureo · 13-nov-2026
- Fase 0 · Página dividida en partes (css/ y js/ por hilo), CLAUDE.md, PENDIENTES.md y CAMBIOS.md · Áureo · 13-nov-2026
