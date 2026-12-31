/* Ajustes y datos fijos: FINAL, planilla, WhatsApp, equipos, ofertas (PROP), datos de pago, urgencia.
   Parte de: todos (cambios con cuidado). Lo carga index.html en este orden: config → medicion → base → vitrina → pedido → app.
   Todos comparten las mismas variables globales (scripts clásicos, sin módulos). */
  /* Catálogo Áureo (desde 2026-11-12 la versión con landing y checkout guiado; respaldo de la anterior en catalogo-v1.html).
     FINAL = true oculta las marcas de prueba y los espacios sin material. Precios: planilla «Catálogo Aureo (web)» ← PRECIOS del maestro. */
  const FINAL = true;
  const CSV_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vQpK1e9OMdtPyf5vG9DKsLMx9tUmnhjs_3ckbSN4UnbKXZhn7Jxz86oyfhc9xVWI7ZMDVq_aleGiCwL/pub?gid=390431306&single=true&output=csv";
  const WHATSAPP = "56991412645";
  /* W3 · fase 1 Cloudflare (27-nov-2026): cada pedido también se guarda en la base D1 de Cloudflare, en paralelo a Google.
     Vacío = apagado. La bandeja de siempre sigue leyendo de Google; esto es solo la copia de prueba. */
  const API_BASE = "https://aureocl-github-io-catalogoweb.aureo-clventas.workers.dev/api";
  const API_PEDIDOS = API_BASE + "/pedidos";
  /* Visitas y «ahora mismo» (27-nov-2026): van a Cloudflare (D1), ya no al maestro, para no cargar la planilla de ventas. */
  const VISITAS_URL = API_BASE + "/evento";
  /* Bandeja de pedidos (Apps Script «Aureo · Pedidos web»): cada pedido llega como «Pendiente» y al marcar el pago pasa al maestro. Vacío = apagado. */
  const PEDIDOS_URL = "https://script.google.com/macros/s/AKfycbyJwpVPwnc0EVQPGTlspepBK-zva0MWBjMAvwbXVlOlazQt22XV7UJyCg_qh-M9lYxu/exec";
  /* Píxel de Meta (25-dic-2026): pegar aquí el número del conjunto de datos, ej. "123456789012345". Vacío = apagado.
     Con número, solo se carga si la persona aceptó las cookies, nunca en vista previa ni en modo equipo (js/medicion.js). */
  const PIXEL_META = "";
  /* Candado de vista previa (21-dic-2026): abierta desde un archivo, este computador o la red de la casa (localhost, 127.x, 10.x,
     192.168.x, 172.16-31.x, .local/.localhost/.test) NADA sale: ni pedidos ni N° ni recompra ni visitas (Cloudflare), ni bandeja
     (Google), ni píxel de Meta, ni WhatsApp. Al enviar muestra en pantalla lo que habría salido. En el dominio público es false. */
  const VISTA_PREVIA = location.protocol==="file:"||/^(localhost|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|\[::1\]|::1|0\.0\.0\.0)$|\.(local|localhost|test)$/i.test(location.hostname);
/* ---------- Datos ---------- */
const HINCHA = {"colo-colo":["Albo","2.500"],"universidad-de-chile":["Bullanguero","2.300"],"universidad-catolica":["Cruzado","1.000"],"santiago-wanderers":["Caturro","1.000"],"everton":["Ruletero","2.800"],"san-luis-de-quillota":["Canario","1.400"],"o-higgins":["Celeste","1.600"],"cobreloa":["Loíno","1.500"],"coquimbo-unido":["Pirata","2.500"],"deportes-iquique":["Dragón Celeste","2.800"],"nublense":["Diablo Rojo","1.200"],"huachipato":["Acerero","2.400"],"deportes-concepcion":["Lila","2.400"],"rangers-de-talca":["Rojinegro","2.300"],"curico-unido":["Tortero","2.800"],"deportes-temuco":["Pije","2.500"],"palestino":["Tino-Tino","1.500"],"union-espanola":["Hispano","2.300"],"audax-italiano":["Itálico","2.300"],"magallanes":["Carabelero","2.800"],"deportes-la-serena":["Papayero","2.100"],"deportes-puerto-montt":["Delfín","2.700"],"boca-juniors":["Xeneize","1.600"],"river-plate":["Millonario","2.300"],"barcelona":["Barcelonista",""],"real-madrid":["Merengue","2.600"],"real-betis-chico":["Bético","1.200"],"real-betis-mediano":["Bético","2.000"],"real-betis-grande":["Bético","2.500"],"bayern-munich-chico":["Bávaro","2.100"],"bayern-munich-grande":["Bávaro","3.300"],"san-marcos-de-arica":["Bravo del Morro","2.700"]};
/* Piezas de los productos que no tienen apodo en HINCHA, desde el «total» de su grilla.json / figura.json del repo Aureo.
   Redondeadas hacia abajo: a la centena desde 1.000 piezas, a la cincuentena bajo 1.000 (la ficha dice «+X piezas»). */
const PIEZAS = {"volcan-villarrica-chico":"1.800","volcan-villarrica-grande":"3.100","torreon-valdivia":"1.500","playa-en-bloques":"1.700","quitasol":"400","monitos-enamorados":"950","pepe-triste":"550","flork-corazon":"150","ositos-abrazados":"2.000","pucca-y-garu":"650","ramo-de-rosas":"300","ramo-de-lirios":"450","ramo-de-calas":"400","ramo-de-girasoles":"450","ramo-de-tulipanes":"450","ramo-de-peonias":"400","ramo-de-margaritas":"450","ramo-de-flores":"300","balon-de-basquetbol":"1.200","balon-de-basquetbol-mediano":"2.100","balon-de-basquetbol-grande":"3.200","balon-de-voleibol":"1.200","balon-de-voleibol-mediano":"2.100","balon-de-voleibol-grande":"3.200","carabela-magallanes-grande":"4.300","universitario-de-deportes":"1.200","universidad-de-concepcion":"2.300","fernandez-vial":"2.100","lota-schwager":"2.300","talleres":"2.500","union-la-calera":"1.700","manchester-united":"3.800","arcade-mega-man":"2.300","celeste":"1.800","gengar-mini":"500","homero-mini":"500","mickey-mago-mini":"800","iron-man-mini":"350","hello-kitty-mini-azul":"300","hello-kitty-mini-rosada":"300","pelota-de-futbol-mini":"650","harry-styles-harry-s-house":"1.000","bad-bunny-debi-tirar-mas-fotos-dtmf":"1.000","derpy-el-tigre":"200","naval-de-talcahuano":"1.500","naval-de-talcahuano-grande":"2.800","inter-de-miami":"2.300","inter-de-miami-mini":"1.000","inter-de-miami-mediano":"2.900","inter-de-miami-grande":"6.600","inter-de-miami-gigante":"15.400","goku-mini":"250","stitch-mini":"500","luffy-mini":"500","harry-potter-mini":"300","naruto-mini":"350","rocky-mini":"400","marciano-mini":"500","pokebola-mini":"250","blastoise-mini":"650","kyle-mini":"650","stan-mini":"200","spiderman-mini":"300","pikachu-mini":"300","charmander-mini":"100","kuromi-mini":"400","bob-esponja-mini":"350","gary-mini":"500","chicken-jockey-mini":"700","alex-mini":"500","eevee-mini":"500","eevee-pequeno-mini":"100","vegeta-mini":"1.400","mario-y-luigi":"250","bad-bunny-un-verano-sin-ti":"900","harry-styles-harry-styles":"1.000","arctic-monkeys-am":"1.000","harry-styles-kiss-all-the-time":"1.000","harry-styles-fine-line":"1.000","bad-bunny-x-100pre":"1.000","bad-bunny-el-ultimo-tour-del-mundo":"1.000","67-six-seven-azul":"1.100","67-six-seven-rosado":"1.100","los-vasquez":"1.900","golden-state-warriors":"2.100","noche-estrellada":"2.400","el-beso":"2.100","el-grito":"1.800","los-girasoles":"2.000","terraza-de-cafe":"2.000","fuji-rojo":"1.800","gotico-americano":"1.900","el-sol":"1.500","la-luna":"1.600","hamburguesa":"350","completo":"300","pizza":"200","taco":"200","sandwich":"300","ramen":"600","huevo-frito":"250","panqueques":"350","waffle":"350","torta-de-frutilla":"250","torta-de-chocolate":"250","flan":"250","mermelada":"400","queso":"350","sandia":"250","patito-de-goma":"350","pulpato":"500","platanos":"400","corazon-arcoiris":"850","corazon-mama":"1.200","palta-enamorada":"1.000","huellita-con-amor":"1.100","girasol":"1.100","tacita-de-cafe":"1.000","la-gran-ola":"1.900","lirios":"1.800","van-gogh-con-sombrero":"2.000","cipreses":"1.800","miami-heat":"700","gta-vi":"2.000","cruzeiro":"2.400","maestro-roshi":"1.400","goku-nube-voladora":"1.500","roshi-y-goku":"2.700","deportes-antofagasta":"2.200","pack-huntrix-derpy":"1.000","rumi-cuerpo-entero":"250","mira-cuerpo-entero":"300","zoey-cuerpo-entero":"250","pack-huntrix-chibi":"1.900","rumi-chibi":"600","mira-chibi":"750","zoey-chibi":"600","pack-saja-boys":"3.000","jinu-chibi":"550","abby-chibi":"650","baby-chibi":"600","mystery-chibi":"600","romance-chibi":"550","eevee-2d":"1.000","calamardo-enojado":"1.300","michael-jackson":"800","alien-mr-burns":"1.300","maestro-roshi-manos-arriba-grande":"5.400","maestro-roshi-manos-arriba-mediano":"2.400","messi":"300","dortmund":"2.100","dortmund-grande":"2.400","inter":"1.800","inter-grande":"2.400","argentina":"2.900","snoopy-abrazado":"1.100","cobresal":"2.000","cobresal-grande":"2.800","federacion-de-chile":"2.100","federacion-de-chile-grande":"3.200","coraje":"1.800","calamardo-f-ck-you":"1.900","limache-fc":"3.500","manchester-city":"1.600","manchester-city-mediano":"2.100","manchester-city-grande":"3.200","arsenal":"2.100","arsenal-grande":"2.800","arsenal-gigante":"9.500","stray-kids":"1.200","stray-kids-mediano":"1.700","stray-kids-grande":"2.400","real-betis-chico":"1.200","real-betis-mediano":"2.000","real-betis-grande":"2.500","deportes-vallenar-chico":"2.100","deportes-vallenar-mediano":"2.400","deportes-vallenar-grande":"2.800","seleccion-argentina-afa":"2.900","cancha-de-futbol":"550","limache-fc-mediano":"2.600","limache-fc-mini":"1.900","r2-d2-2d":"1.400","grogu-2d":"1.000","this-is-fine":"4.500","lisa-simpson":"2.100","mike-wazowski":"550","mona-lisa":"450","la-joven-de-la-perla":"750"};
const ALIAS = {"u-de-chile":"universidad-de-chile","uc":"universidad-catolica","barcelona-borde-amarillo":"barcelona","colo-colo-azul-marino":"colo-colo","union-la-calera-azul-marino":"union-la-calera","everton-azul-marino":"everton","inter-azul-marino":"inter","inter-grande-azul-marino":"inter","manchester-city-azul-marino":"manchester-city","manchester-city-mediano-azul-marino":"manchester-city","manchester-city-grande-azul-marino":"manchester-city"};
const ORDEN = ["Escudos de fútbol","Camisetas","Figuras 3D mini","Figuras 3D grandes","Figuras 2D","Música","Deportes","Personalizados"];
/* Camisetas reales hechas para clientes (Laboratorio). En la versión publicada van con marca de agua. */
const CAM_BASE = "proto-camisetas/";
const CAMISETAS = [["manu-30.jpg","MANU 30","Colo-Colo"],["lucho-10.jpg","LUCHO 10","O'Higgins"],["sofi-22.jpg","SOFI 22","Deportes Temuco"],["jimi-18.jpg","JIMI 18","Rangers de Talca"],["agus-30.jpg","AGUS 30","Deportes Iquique"],["trini-2.jpg","TRINI 2","Colo-Colo"],["marce-10.jpg","MARCE 10","Audax Italiano"],["jara-7.jpg","JARA 7","Unión Española"],["xan-23.jpg","XAN 23","Huachipato"],["seba-20.jpg","SEBA 20","Magallanes"],["bruno-19.jpg","BRUNO 19","Deportes Temuco"],["gotti-11.jpg","GOTTI 11","Cobreloa"],["benja-4.jpg","BENJA 4","O'Higgins"],["coni-12.jpg","CONI 12","Rangers de Talca"]];
const carrusel = () => { const c = CAMISETAS.map(([f,n,club])=>`<div class="cam"><img src="${CAM_BASE}${f}" alt="Camiseta ${n}" loading="lazy"><b>${n}</b><span>${club}</span></div>`).join("");
  return `<div class="carrusel"><div class="cinta">${c}${c}</div></div>`; };
/* Propuestas para subir el ticket (D7). Cada una se apaga con false; Áureo decide cuáles quedan. */
/* regaloMinProducto (Áureo, 20-nov-2026): para la mini de regalo solo cuentan productos desde $13.000 (y el pack de camisetas);
   las minis y figuras chicas no suman, y en «Seguir mirando» no aparecen. La meta es lo que llevaba (mínimo $13.000) + regaloMas.
   camRegaloCada: llevando 5 camisetas del pack, la 6.ª va de regalo. */
const PROP = { coleccionDesc:0.2, barra:true, regaloMas:10000, regaloMinProducto:13000, porPoco:true, empaque:2000, descPorEscudo:2000, camRegaloCada:5, prioridad:3000 };
/* Embudo de escudos «una página, un paso» (21-dic-2026). ofertaEnFicha: el cuadro rojo «🔥 Oferta especial» en la página 1 (la
   ficha del escudo con el pedido vacío). Solo en vista previa, ?caja=1 / ?caja=0 en la URL lo fuerza para comparar las dos. */
const EMBUDO = { ofertaEnFicha: false };
/* Diseño a pedido (rama P, 25-dic-2026): abono para empezar a diseñar y «desde» de los escudos/logos. No están en la planilla (el
   escudo a pedido va sin precio); la mascota sí, y su precio sale de ahí. */
const A_PEDIDO = { desde:22000, abono:3000 };
/* Precio de «Tu mascota» en su landing: rango según el tamaño. POR CONFIRMAR (Áureo dio 22.000 a 32.000 como tentativo, 25-dic-2026).
   Con confirmado:false sale en amarillo solo en vista previa; en la web pública se muestra el precio de la planilla. Al confirmarlo: true. */
const MASCOTA_RANGO = { desde:22000, hasta:32000, confirmado:false };
/* Más de una mascota (Áureo, 26-dic-2026: «les cobramos 1000 pesos menos de abono»). POR CONFIRMAR.
   abono: cuánto se abona por la 1.ª, 2.ª, 3.ª y 4.ª mascota. Con confirmado:false el contador funciona igual, pero la rebaja solo sale (en
   amarillo) en vista previa y el mensaje de WhatsApp no dice montos. El abono se descuenta del total: rebajarlo NO baja el precio final.
   descPorMascota: rebaja real en el precio de cada mascota adicional (ej.: 5000). null = no hay y no se muestra. */
const MASCOTA_ESCALERA = { confirmado:false, abono:[A_PEDIDO.abono,2000,2000,2000], descPorMascota:null };
/* Pares «así nos llegó → así quedó» que van rotando arriba en la landing de la mascota (uno cada 3 segundos). Con uno solo no rota.
   Para sumar uno: { foto:"landing/a-pedido/luna-foto.jpg", armada:"landing/a-pedido/luna-armada.jpg", que:"Una gata gris", nombre:"Luna" }
   foto y armada: cuadradas · que: qué es (para quien no ve la imagen) · nombre: opcional. También sirve img con el par ya armado (1000 × 533). */
const MASCOTA_PARES = [
  { img:"landing/a-pedido/par-6.jpg", que:"Un perro blanco y negro", nombre:"Polo" },
];
/* Los 3 diseños que se mandan después del abono. Solo se explican en la landing: se eligen por WhatsApp, con los diseños a la vista. */
const MASCOTA_OPCIONES = [
  { nom:"Simple", txt:"Lo esencial de tu mascota." },
  { nom:"Media", txt:"Más detalle en la cara y el pelaje." },
  { nom:"Con mucho detalle", txt:"La que más se parece a la foto." },
];
/* Fotos reales de la guía «así sí / así no» (landing y última pantalla). Una línea por foto, imagen horizontal 4:3 en landing/a-pedido/:
   { img:"landing/a-pedido/guia-si-1.jpg", txt:"La cara, de frente", ok:true }   ·   ok:true = así sí, ok:false = así no.
   La primera ok:true y hasta 3 ok:false salen también en la última pantalla. El lado que no tenga fotos sigue con los dibujos. */
const MASCOTA_GUIA_FOTO = [];
/* Galería «Mascotas en mini bloques» de la landing. Para sumar una: una línea más, con sus imágenes cuadradas en landing/a-pedido/.
   armada: imagen en mini bloques · foto: la original (opcional) · ejemplo:true = no es de un cliente, sale «Ejemplo de diseño». */
const MASCOTA_EJEMPLOS = [
  { nombre:"Polo", armada:"landing/a-pedido/polo-armada.jpg", foto:"landing/a-pedido/polo-foto.jpg", ejemplo:false },
];
/* Pares «así nos llegó → así quedó» de la landing del escudo/logo, en este orden. img: 1000 × 533 px en landing/a-pedido/ · que: qué es. */
const LOGO_EJEMPLOS = [
  { img:"landing/a-pedido/par-2.jpg", que:"Escudo de una escuela de fútbol" },
  { img:"landing/a-pedido/par-3.jpg", que:"Escudo de un club" },
  { img:"landing/a-pedido/par-4.jpg", que:"Escudo de un equipo de amigos" },
  { img:"landing/a-pedido/par-5.jpg", que:"Escudo de un club" },
  { img:"landing/a-pedido/par-1.jpg", que:"Escudo de una escuela" },
];
/* Landing y embudo de las Figuras 3D, por serie (27-dic-2026). Una entrada por serie; con esto basta para sumar otra (no se toca código).
   Sale por cualquier camino (anuncio, link, menú, catálogo, buscador), salvo con algo en el pedido o en modo equipo: ahí va la ficha de siempre.
   serie: igual que en la planilla («Figuras 3D mini · Pokémon») · figuras: las que abren la landing (sus tamaños entran solos, máximo 3)
   sugeridas: en qué orden se ofrecen en «¿Le sumas otra?»; la primera sale destacada (después van las demás de la serie)
   piezas: redondeadas hacia abajo, como en PIEZAS (nunca la cifra exacta). Sin dato = no se muestra
   fotos: fotos reales, { img:"landing/figuras-3d/x.jpg", txt:"En la mano" }. Vacío = no sale nada en la web pública.
   titulos (opcional): { propio:["…","…"], regalo:["…","…"] } = [título, bajada] si la serie necesita los suyos. {n} = nombre de la figura.
   publica: false = la landing sale solo en vista previa y en la web pública esas figuras siguen con la ficha de siempre. Para publicarla: true. */
const LANDING_3D = [
  { serie:"Pokémon", figuras:["charizard-mini"], sugeridas:["gengar-mini","pikachu-mini","eevee-mini","mewtwo-mini","snorlax-mini","blastoise-mini","lucario-mini","umbreon-mini","charmander-mini","psyduck-mini","greninja-mini"],
    piezas:{"charizard-mini":"850","charizard-pequeno-mini":"200"}, fotos:[], publica:false },
];
/* Oferta por cantidad de las figuras 3D mini de esas series («arma tu equipo», 27-dic-2026). NÚMEROS DE PROPUESTA, SIN CONFIRMAR por Áureo.
   lista: precio de una figura suelta (reemplaza el de la planilla) · escalera: total por llevar 1, 2, 3, 4… · extra: cada figura después de la
   última · regaloDesde: con ese monto en estas figuras se gana la mini sorpresa. Es precio por cantidad: no se muestra «antes» ni «ahorras».
   confirmado:false = existe solo en vista previa, en amarillo; en la web pública nada cambia (ni precios, ni fichas, ni carrito). En vista
   previa, ?version=suelta muestra la landing de una sola figura con los precios de hoy, para comparar. */
const OFERTA_3D = { confirmado:false, lista:7000, escalera:[7000,13000,18000,20000], extra:5000, regaloDesde:25000 };
/* Lo mismo para todas las series. titulo: "propio" (la arma para sí) o "regalo" (la regala); en vista previa, ?titulo=regalo o ?titulo=propio
   muestra la otra. POR CONFIRMAR (Áureo): tiempo = cuánto demora armarla (ej.: "2 horas") · edad = desde qué edad (ej.: "8 años") · firme =
   true si queda firme y se puede desarmar y volver a armar. En null/false sale en amarillo solo en vista previa y en la web pública no se dice. */
const FIGURA_3D = { titulo:"propio", tiempo:null, edad:null, firme:false };
/* Fuera de las ofertas del pedido (Áureo, 6-dic-2026: «estamos muy cortos de blanco y negro»): estos productos siguen en el
   catálogo, pero nunca se ofrecen en el checkout (minis «por poco», colección). Slug del producto; se saca de aquí cuando vuelva el stock. */
const SIN_STOCK = ["pelota-de-futbol-mini"];
const tag = l => FINAL ? "" : `<span class="prop">Propuesta ${l}</span><br>`;
/* Camiseta de ejemplo por equipo (AUREO 10, del Laboratorio): lo que ve el cliente al elegir el equipo de cada camiseta. */
const EQUIPOS_CAM = [["Colo-Colo","ej-colo-colo-local.jpg"],["Colo-Colo (visita)","ej-colo-colo-visita.jpg"],["U de Chile","ej-universidad-de-chile-local.jpg"],["Audax Italiano","ej-audax-italiano-local.jpg"],["Cobreloa","ej-cobreloa-local.jpg"],["Deportes Concepción","ej-deportes-concepcion-local.jpg"],["Deportes Iquique","ej-deportes-iquique-local.jpg"],["Deportes Temuco","ej-deportes-temuco-local.jpg"],["Huachipato","ej-huachipato-local.jpg"],["Magallanes","ej-magallanes-local.jpg"],["O'Higgins","ej-o-higgins-local.jpg"],["Rangers de Talca","ej-rangers-de-talca-local.jpg"],["River Plate","ej-river-plate-local.jpg"],["San Luis de Quillota","ej-san-luis-local.jpg"],["Santiago Wanderers","ej-santiago-wanderers-local.jpg"],["Unión Española","ej-union-espanola-local.jpg"]];
EQUIPOS_CAM.push(["Coquimbo Unido","par/coquimbo-unido-local/papa-1.jpg"],["Fernández Vial","par/fernandez-vial-local/papa-1.jpg"],["San Marcos de Arica","par/san-marcos-de-arica-local/papa-1.jpg"],["Universidad de Concepción","par/universidad-de-concepcion-local/papa-1.jpg"],["UC","par/personalizada-dudu-8-v1/papa-1.jpg"],["Barcelona","par/barcelona-local/papa-1.jpg"],["Boca Juniors","par/boca-juniors-local/papa-1.jpg"],["Everton","par/everton-local/papa-1.jpg"],["Ñublense","par/nublense-local/papa-1.jpg"],["Palestino","par/palestino-local/papa-1.jpg"],["Real Madrid","par/real-madrid-local/papa-1.jpg"],["Real Betis","par/real-betis-local/papa-1.jpg"],["Bayern Múnich","par/bayern-munich-local/papa-1.jpg"],["Curicó Unido","par/curico-unido-local/papa-1.jpg"],["Deportes Puerto Montt","par/deportes-puerto-montt-local/papa-1.jpg"],["Deportes La Serena","par/deportes-la-serena-local/papa-1.jpg"],["Universitario de Deportes","par/universitario-de-deportes-local/papa-1.jpg"],["Lota Schwager","par/lota-schwager-local/papa-1.jpg"],["Talleres","par/talleres-local/papa-1.jpg"],["Unión La Calera","par/union-la-calera-local/papa-1.jpg"]);
/* Par de camisetas del MISMO equipo (Áureo, 21-nov-2026): sale destacado en rojo junto al escudo (ficha y paso del pack),
   para no mostrarle al de la U una camiseta del Colo. Las arma `Aureo/catalogo-web/camisetas_par.py` desde los modelos del
   Laboratorio: proto-camisetas/par/<modelo>/papa-1.jpg y hijo-10.jpg. Clave = slug del escudo (o su ALIAS); valor = modelos
   (la 1.ª camiseta sale del primero y la 2.ª del último). Equipo sin modelo = la oferta sale sin fotos de camisetas.
   21-nov: los 14 que faltaban (modelos nuevos en `Aureo/grillas-equipos/camisetas-catalogo/`; la UC usa su modelo con franja). */
const CAM_PAR = {"colo-colo":["colo-colo-local","colo-colo-visita"],"universidad-de-chile":["universidad-de-chile-local"],"audax-italiano":["audax-italiano-local"],"cobreloa":["cobreloa-local"],"coquimbo-unido":["coquimbo-unido-local"],"deportes-concepcion":["deportes-concepcion-local"],"deportes-iquique":["deportes-iquique-local"],"deportes-temuco":["deportes-temuco-local"],"fernandez-vial":["fernandez-vial-local"],"huachipato":["huachipato-local"],"magallanes":["magallanes-local"],"o-higgins":["o-higgins-local"],"rangers-de-talca":["rangers-de-talca-local"],"river-plate":["river-plate-local"],"san-luis-de-quillota":["san-luis-local"],"san-marcos-de-arica":["san-marcos-de-arica-local"],"santiago-wanderers":["santiago-wanderers-local"],"union-espanola":["union-espanola-local"],"universidad-de-concepcion":["universidad-de-concepcion-local"],"universidad-catolica":["personalizada-dudu-8-v1"],"barcelona":["barcelona-local"],"boca-juniors":["boca-juniors-local"],"everton":["everton-local"],"nublense":["nublense-local"],"palestino":["palestino-local"],"real-madrid":["real-madrid-local"],"real-betis-chico":["real-betis-local"],"real-betis-mediano":["real-betis-local"],"real-betis-grande":["real-betis-local"],"bayern-munich-chico":["bayern-munich-local"],"bayern-munich-grande":["bayern-munich-local"],"curico-unido":["curico-unido-local"],"deportes-puerto-montt":["deportes-puerto-montt-local"],"deportes-la-serena":["deportes-la-serena-local"],"universitario-de-deportes":["universitario-de-deportes-local"],"lota-schwager":["lota-schwager-local"],"talleres":["talleres-local"],"union-la-calera":["union-la-calera-local"],"carabela-magallanes-grande":["magallanes-local"]};
const parCam = p => { const m = p && CAM_PAR[ALIAS[p.slug]||p.slug]; return m ? [CAM_BASE+"par/"+m[0]+"/papa-1.jpg", CAM_BASE+"par/"+m[m.length-1]+"/hijo-10.jpg"] : []; };
const OTRO_EQ = "Otro equipo (lo vemos por WhatsApp)";
const fotoEq = eq => { const e = EQUIPOS_CAM.find(x=>x[0]===eq); return e ? CAM_BASE+e[1] : "isotipo.svg"; };
/* Landing piloto con material real (Drive «5 Imágenes…/Colo Colo» y Estudio). Fotos a 500 px con marca de agua. */
const LANDING_BASE = "landing/";
const PILOTO = {"colo-colo": {
  carpeta: "colo-colo/", galeria: ["../../fotos/colo-colo","pared","detalle","caja","armando","real"],
  pared: "pared", armando: "armando", caja: "caja", real: "real",
  clientes: [["cliente1","Ya en la pared de un Albo"],["cliente2","«Muy entretenido, y eso que soy malo para las manualidades»"],["real","Así queda armado, de verdad"]],
  cita: "Ya armé el escudo del más grande. Gracias, fue muy entretenido, y eso que soy malo para las manualidades.",
  hincha: "Desde 1925, el Cacique. En 1991, el primer equipo chileno campeón de América.",
}};
const fp = (pl, k) => LANDING_BASE + pl.carpeta + k + ".jpg";
/* Cuentas para transferir (Áureo, 20-nov-2026): salen en la pantalla «Paga y envía» antes de WhatsApp, con botón Copiar.
   LAS ESCRIBE ÁUREO (o Caro), no Claude. Formato de cada cuenta:
   { quien:"Javi", datos:[["Banco","…"],["Tipo de cuenta","…"],["N° de cuenta","…"],["RUT","…"],["Nombre","…"],["Correo","…"]] }
   Una cuenta con «datos» vacío no se muestra. Si ninguna tiene datos, la página dice «te mandamos los datos por WhatsApp». */
const CUENTAS = [
  { quien:"Javi", datos:[] },
  { quien:"Caro", datos:[] },
];
/* Urgencia real (Navidad): se muestra hasta la fecha de corte (Áureo, 11-dic-2026: Santiago y regiones hasta el 15;
   las zonas extremas ya no llegan antes de Navidad). «fuera» = nombres de REGIONES (base.js) a las que ya no llega. */
const URGENCIA = { hasta:"2026-12-15", dia:"15 de diciembre",
  texto:"🎄 Pide hasta el 15 de diciembre y llega antes de Navidad. Si no lo encargas ahora, no te llega antes del 24",
  fuera:["Arica y Parinacota","Aysén","Magallanes"], fueraTxt:"A Arica, Aysén y Magallanes ya no alcanza a llegar" };
const navidadVigente = () => typeof URGENCIA!=="undefined" && new Date()<=new Date(URGENCIA.hasta+"T23:59:59-03:00");
/* Oferta única del paso 2: completar la colección del club con descuento. Lo «próximo» se muestra solo como ejemplo. */
const PROXIMOS = {}; /* ej. {"colo-colo":[["Copa del Cacique","Próximamente"]]} */
/* «Los más vendidos» (Áureo, 20-nov-2026): sale arriba en la portada (Todo, sin búsqueda), en este orden.
   Slug = nombre del producto en la planilla, en minúsculas, sin tildes y con guiones. Vacío = no sale la sección. */
const MAS_VENDIDOS = ["colo-colo","u-de-chile","uc","santiago-wanderers"];
/* Sección «14f♥» (el «<3» va como corazón; 14 de febrero, 29-dic-2026): sale en la portada (/inicio/), en el menú y en su página #c/14f, en este orden (los 8 primeros
   van en la portada; en celular, 4). Se apaga sola al pasar la fecha «hasta». Los precios salen de la planilla; un producto oculto o sin precio no aparece. */
const CATORCE_F = {hasta:"2027-02-14",titulo:"14f♥︎",aviso:"Adelanta tus compras para este 14 de febrero",frase:"Flores que no se marchitan, abrazos y corazones para armar de a dos.",
  productos:["monitos-enamorados","ositos-abrazados","pucca-y-garu","snoopy-abrazado","ramo-de-rosas","flork-corazon","palta-enamorada","corazon-arcoiris","mickey-y-minnie-mini",
    "el-beso","ramo-de-tulipanes","ramo-de-peonias","ramo-de-girasoles","ramo-de-lirios","ramo-de-margaritas","ramo-de-calas","ramo-de-flores","girasol","huellita-con-amor"]};
const catorceVigente = () => new Date()<=new Date(CATORCE_F.hasta+"T23:59:59-03:00");
const INSTAGRAM = "https://www.instagram.com/aureo.cl/";
/* Tamaños o versiones de un mismo producto (Áureo, 19-nov-2026). Si las etiquetas son Chico/Mediano/Grande dice
   «Elige el tamaño»; si no, «Elige la versión». Cada grupo: [slug, etiqueta, piezas redondeadas hacia abajo (opcional;
   si falta, el primero usa las de HINCHA)]. El primero es el que sale
   en el catálogo; los demás se eligen dentro de su ficha (cambian foto, medida y precio). Cada uno sigue siendo su propia
   fila en la planilla. El slug es el nombre del producto en minúsculas, sin tildes y con guiones. */
const VARIANTES = [
  [["boca-juniors","Chico"],["boca-juniors-mediano","Mediano","1.900"],["boca-juniors-grande","Grande","2.500"],["boca-juniors-gigante","Gigante","2.900"]],
  [["as-roma","Mediano","2.500"],["as-roma-grande","Grande","3.000"]],
  [["deportivo-tachira","Sin borde","2.300"],["deportivo-tachira-borde-negro","Borde negro","2.800"]],
  [["metro-de-santiago","Solo logo","1.400"],["metro-de-santiago-con-texto","Con texto","2.100"]],
  [["deportes-iquique","Actual"],["deportes-iquique-clasico","Clásico","3.000"]],
  [["deportes-concepcion","Actual"],["deportes-concepcion-leon","León","2.100"]],
  [["san-marcos-de-arica","Mediano","2.700"],["san-marcos-de-arica-grande","Grande","4.700"]],
  [["barcelona-borde-amarillo","Borde amarillo","2.400"],["barcelona","Borde café","2.400"]],
  /* Colo-Colo: a la venta el azul de siempre (24-dic-2026, Caro: el azul marino ya no está disponible). El azul marino (AZM-01,
     principal del 15 al 24-dic) va con Mostrar «Oculto» en la planilla: oculto a clientes, en gris en modo equipo. */
  [["colo-colo","Azul","2.500"],["colo-colo-azul-marino","Azul marino","2.500"]],
  /* La Calera, Everton, Inter y Manchester City: a la venta las originales (24-dic-2026, Caro: azul marino no disponible). Las
     azul marino (AZM-01, principales del 15 al 24-dic) van con Mostrar «Oculto». Inter y Manchester City originales se agrupan
     solos por tamaño (base.js); los links a una azul marino oculta: REEMPLAZO_OCULTO. */
  [["union-la-calera","Azul","1.700"],["union-la-calera-azul-marino","Azul marino","1.700"]],
  [["everton","Azul","2.400"],["everton-azul-marino","Azul marino","2.400"]],
  [["inter-azul-marino","Chico","1.800"],["inter-grande-azul-marino","Grande","2.400"]],
  [["manchester-city-azul-marino","Chico","1.600"],["manchester-city-mediano-azul-marino","Mediano","2.100"],["manchester-city-grande-azul-marino","Grande","3.200"]],
  [["chelsea","Chico","1.900"],["chelsea-grande","Grande","2.800"]],
  [["malleco-unido-mini","Mini","2.200"],["malleco-unido-chico","Chico","2.800"],["malleco-unido-mediano","Mediano","5.000"],["malleco-unido","Grande","8.400"]],
  [["liverpool-mini","Mini","1.900"],["liverpool-chico","Chico","2.200"],["liverpool-mediano","Mediano","2.700"],["liverpool-grande","Grande","4.800"],["liverpool-gigante","Gigante","8.100"]],
  /* Camisetas: una sola escalera de tamaños, Mini · Mediana · Grande · Gigante (Áureo, 9-dic-2026). La Mini es la camiseta
     personalizada de siempre (pack, nombre hasta 5 letras); Mediana, Grande y Gigante entran al carro como producto y el nombre y
     número se escriben en «Lo que llevas» (pedido.js, camsG). Messi y Ronaldo: la Chica pasó a Grande y la Grande a Gigante.
     El descuento al llevar Messi + Ronaldo sueltas lo hace pedido.js (PACK_MR). */
  /* Camiseta personalizable, UNA tarjeta por tamaño (Áureo, 18-dic-2026: «todas son personalizables… cada una por separada»):
     grupos de uno solo, para que el agrupado automático (base.js) no las vuelva a juntar. Foto de ejemplo: Mini = las de clientes,
     Mediana = Messi, Grande = Ronaldo, Gigante = Mbappé. Los nombres de la planilla no cambian (los slugs los usa la bandeja). */
  [["camiseta-personalizada-sola","Mini"]],[["camiseta-personalizada-mediana","Mediana","1.500"]],[["camiseta-personalizada-grande","Grande","2.100"]],[["camiseta-personalizada-gigante","Gigante","2.700"]],
  [["camiseta-messi-barcelona-mediana","Mediana","1.400"],["camiseta-messi-barcelona-grande","Grande","2.300"],["camiseta-messi-barcelona-gigante","Gigante","3.200"]],
  [["camiseta-ronaldo-portugal-mediana","Mediana","1.400"],["camiseta-ronaldo-portugal-grande","Grande","2.300"],["camiseta-ronaldo-portugal-gigante","Gigante","3.200"]],
  /* Camiseta Argentina Messi 10 (11-dic-2026): misma escalera que Messi Barcelona. */
  [["camiseta-argentina-messi-10-mediana","Mediana","1.400"],["camiseta-argentina-messi-10-grande","Grande","2.300"],["camiseta-argentina-messi-10-gigante","Gigante","3.200"]],
  [["pack-messi-ronaldo-medianas","Medianas","2.900"],["pack-messi-ronaldo-grandes","Grandes","4.700"],["pack-messi-ronaldo-gigantes","Gigantes","6.500"]],
];
/* Nombre del grupo en la tarjeta y en el título de la ficha cuando el primero del grupo tiene otro nombre en la planilla
   (Áureo, 29-nov-2026: «una sola que diga Malleco Unido»; sale el Mini primero para que la tarjeta muestre el precio más bajo). */
/* Orden en «Destacados» (18-dic-2026): las camisetas personalizables primero y juntas, de la más chica a la más grande. */
const CAM_PRIMERO = ["camiseta-personalizada-sola","camiseta-personalizada-con-escudo","camiseta-personalizada-mediana","camiseta-personalizada-grande","camiseta-personalizada-gigante"];
const NOMBRE_VARIANTES = {"colo-colo-azul-marino":"Colo-Colo","union-la-calera-azul-marino":"Unión La Calera","everton-azul-marino":"Everton","inter-azul-marino":"Inter","manchester-city-azul-marino":"Manchester City","camiseta-personalizada-sola":"Camiseta personalizable Mini","camiseta-personalizada-con-escudo":"Camiseta personalizable Mini con escudo","camiseta-personalizada-mediana":"Camiseta personalizable Mediana","camiseta-personalizada-grande":"Camiseta personalizable Grande","camiseta-personalizada-gigante":"Camiseta personalizable Gigante","malleco-unido-mini":"Malleco Unido","liverpool-mini":"Liverpool","camiseta-messi-barcelona-mediana":"Camiseta Messi Barcelona","camiseta-argentina-messi-10-mediana":"Camiseta Argentina Messi 10","camiseta-ronaldo-portugal-mediana":"Camiseta Ronaldo Portugal","pack-messi-ronaldo-medianas":"Pack Messi + Ronaldo"};
/* Original oculta → su reemplazo, para que un link viejo (#p/inter) abra la versión a la venta (15-dic-2026). */
/* 18-dic-2026 (Áureo: «Sí, ocúltalas»): Messi, Ronaldo, Argentina y el pack van con Mostrar «Oculto»; sus links (anuncios)
   abren la Camiseta personalizable del mismo tamaño. */
const REEMPLAZO_OCULTO = {"torreon-los-canelos":"torreon-valdivia","deportes-vallenar":"deportes-vallenar-chico","camiseta-messi-barcelona-mediana":"camiseta-personalizada-mediana","camiseta-messi-barcelona-grande":"camiseta-personalizada-grande","camiseta-messi-barcelona-gigante":"camiseta-personalizada-gigante","camiseta-ronaldo-portugal-mediana":"camiseta-personalizada-mediana","camiseta-ronaldo-portugal-grande":"camiseta-personalizada-grande","camiseta-ronaldo-portugal-gigante":"camiseta-personalizada-gigante","camiseta-argentina-messi-10-mediana":"camiseta-personalizada-mediana","camiseta-argentina-messi-10-grande":"camiseta-personalizada-grande","camiseta-argentina-messi-10-gigante":"camiseta-personalizada-gigante","pack-messi-ronaldo-medianas":"camiseta-personalizada-mediana","pack-messi-ronaldo-grandes":"camiseta-personalizada-grande","pack-messi-ronaldo-gigantes":"camiseta-personalizada-gigante","inter-azul-marino":"inter","inter-grande-azul-marino":"inter-grande","manchester-city-azul-marino":"manchester-city","manchester-city-mediano-azul-marino":"manchester-city-mediano","manchester-city-grande-azul-marino":"manchester-city-grande"};
VARIANTES.forEach(g=>g.slice(1).forEach(([s])=>{if(!ALIAS[s])ALIAS[s]=ALIAS[g[0][0]]||g[0][0]}));
