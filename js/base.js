/* Base: utilidades, carga de la planilla, carrito, envío y avisos.
   Parte de: todos (cambios con cuidado). Lo carga index.html en este orden: config → medicion → base → vitrina → pedido → app.
   Todos comparten las mismas variables globales (scripts clásicos, sin módulos). */
let ultimo=null, coleccion=new Set();
const SERIES = ["Anime","Pokémon","Harry Potter","Marvel","Mario Bros","Sonic","Disney","Star Wars","Sanrio","Zootopia","Minecraft","Bob Esponja","Los Simpsons"];
/* REGLA DE ENVÍO (Áureo, 4-dic-2026). Solo a domicilio: se sacó el Punto Blue Express (buscar el punto de cada cliente tomaba mucho).
   1. Santiago: gratis desde $20.000 · $2.000 desde $18.000 · $3.000 bajo eso.
   2. Regiones (todas, lleve lo que lleve): gratis desde $50.000 (Áureo, 11-dic-2026; antes $60.000) · $2.000 desde $40.000 · $3.000 bajo eso.
   Ya no hay envío gratis por llevar 2 camisetas ni por ser club de la región: rigen solo los montos.
   REGION_CLUB queda por si se vuelve a usar (hoy no cambia el envío). Cobreloa: solo Calama. */
const REGION_CLUB = {"santiago-wanderers":"Valparaíso","everton":"Valparaíso","san-luis-de-quillota":"Valparaíso","union-la-calera":"Valparaíso","deportes-iquique":"Tarapacá","deportes-iquique-clasico":"Tarapacá","nublense":"Ñuble","huachipato":"Biobío","deportes-concepcion":"Biobío","deportes-concepcion-leon":"Biobío","universidad-de-concepcion":"Biobío","fernandez-vial":"Biobío","lota-schwager":"Biobío","rangers-de-talca":"Maule","curico-unido":"Maule","o-higgins":"O'Higgins","coquimbo-unido":"Coquimbo","deportes-la-serena":"Coquimbo","deportes-temuco":"Araucanía","cobreloa":"Antofagasta|calama","deportes-puerto-montt":"Los Lagos","san-marcos-de-arica":"Arica y Parinacota","deportes-antofagasta":"Antofagasta","malleco-unido-mini":"Araucanía"};
const GRATIS_DESDE = 20000, GRATIS_CHILE = 50000, SANTIAGO_2000 = 18000, REGIONES_2000 = 40000;
/* Región (y comuna) de envío gratis del primer escudo chileno de regiones del pedido, o null. */
function clubRegional(){const x=items().find(x=>esEscudo(x.p)&&REGION_CLUB[ALIAS[x.p.slug]||x.p.slug]);if(!x)return null;const[reg,com]=REGION_CLUB[ALIAS[x.p.slug]||x.p.slug].split("|");return{p:x.p,reg,com}}
/* Texto corto que usan la barra y las ofertas. */
function dondeGratis(){return "en Santiago"}
/* diasEnvio(reg), los plazos por zona, vive en js/plazos.js (lo comparten la web, la bandeja y el Worker). */
const REGIONES = ["Metropolitana","Arica y Parinacota","Tarapacá","Antofagasta","Atacama","Coquimbo","Valparaíso","O'Higgins","Maule","Ñuble","Biobío","Araucanía","Los Ríos","Los Lagos","Aysén","Magallanes"];

function parseCSV(t){const F=[];let f=[],c="",q=false;for(let i=0;i<t.length;i++){const ch=t[i];if(q){if(ch=='"'){if(t[i+1]=='"'){c+='"';i++}else q=false}else c+=ch}else if(ch=='"')q=true;else if(ch==','){f.push(c);c=""}else if(ch=='\n'||ch=='\r'){if(ch=='\r'&&t[i+1]=='\n')i++;f.push(c);F.push(f);f=[];c=""}else c+=ch}if(c!==""||f.length){f.push(c);F.push(f)}return F}
const norm=s=>(s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase().trim();
const slug=s=>norm(s).replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const clp=n=>"$"+Number(n).toLocaleString("es-CL");
const num=s=>{const d=String(s||"").replace(/[^\d]/g,"");return d?Number(d):0};
const esc=s=>String(s||"").replace(/[&<>"]/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[m]));
const sinTildes=s=>String(s||"").normalize("NFD").replace(/[̀-ͯ]/g,"");
function fotoDe(p){const u=(p.foto||"").trim();if(u){const m=u.match(/\/d\/([\w-]{20,})/)||u.match(/[?&]id=([\w-]{20,})/);if(m&&/google/.test(u))return"https://lh3.googleusercontent.com/d/"+m[1]+"=w800";return u}return`fotos/${p.slug}.jpg`}
const img=(p,cls="")=>`<img class="${cls}" src="${esc(fotoDe(p))}" alt="${esc(p.nombre)}" loading="lazy" onerror="this.onerror=null;this.className='ph';this.src='isotipo.svg'">`;

/* Grupos de las figuras que en la planilla van solo como «Figuras 2D» (25-dic-2026): antes caían todas en «Otros».
   Para un diseño nuevo basta escribir en la planilla «Figuras 2D · Arte» o «Figuras 2D · Comidas»; no hace falta tocar esta lista. */
const TEMA_DE={};
Object.entries({
  "Arte":"noche-estrellada mona-lisa la-joven-de-la-perla la-gran-ola lirios van-gogh-con-sombrero cipreses el-beso el-grito los-girasoles terraza-de-cafe fuji-rojo gotico-americano el-sol la-luna",
  "Comidas":"hamburguesa completo pizza taco sandwich ramen huevo-frito panqueques waffle torta-de-frutilla torta-de-chocolate comida-rapida-grande flan mermelada queso sandia platanos",
  "Amor y flores":"corazon-arcoiris corazon-mama palta-enamorada huellita-con-amor girasol tacita-de-cafe ramo-de-rosas ramo-de-lirios ramo-de-calas ramo-de-girasoles ramo-de-tulipanes ramo-de-peonias ramo-de-margaritas ramo-de-flores pucca-y-garu ositos-abrazados flork-corazon",
  "Chile":"metro-de-santiago metro-de-santiago-con-texto",
  "Más animalitos":"patito-de-goma pulpato huesitos-mini",
  "Paw Patrol":"rocky-mini","Música":"los-vasquez",
  "Game of Thrones":"daenerys-mini jon-snow-y-lobo-mini baby-black-dragon-mini","Studio Ghibli":"totoro-mediano","Transformers":"optimus-prime-mediano",
  "Memes":"67-six-seven-azul 67-six-seven-rosado this-is-fine",
  "Fútbol":"cancha-de-futbol","Los Simpson":"lisa-simpson","Disney":"mike-wazowski"
}).forEach(([t,s])=>s.split(" ").forEach(x=>TEMA_DE[x]=t));
/* Títulos principales del menú (cuenta de Aureo, 29-dic-2026), de la A a la Z. Cada serie de la planilla va en un título; la que no esté en
   ninguno cae sola en «Variados». Lo usan la portada (/inicio/) y el catálogo. «Amor y flores» sale solo cuando se apaga la 14f♥. */
const SECCIONES=[
  {id:"g-amor",nom:"Amor y flores",ico:"💐",temas:["Amor y flores"],oculto:catorceVigente()},
  {id:"g-animalitos",nom:"Animalitos",ico:"🐾",temas:["Animalitos"]},
  {id:"g-arte",nom:"Arte",ico:"🎨",temas:["Arte"]},
  {id:"g-autitos",nom:"Autitos",ico:"🚗",temas:["Autitos"]},
  {id:"g-chile",nom:"Chile",ico:"🇨🇱",temas:["Chile"]},
  {id:"g-clasicos",nom:"Clásicos",ico:"⭐",frase:"Los que nunca pasan de moda.",temas:["Chavo del 8","Snoopy","Peanuts","Looney Tunes","Scooby Doo"]},
  {id:"g-comidas",nom:"Comidas",ico:"🍔",frase:"Tus antojos en mini bloques.",temas:["Comidas","Donas","Frutas y verduras"]},
  {id:"g-dibujos",nom:"Dibujos animados",ico:"🖍️",frase:"Los monitos de siempre y los de ahora.",temas:["Los Simpson","Bob Esponja","South Park","Hora de Aventura","Hello Kitty y Kuromi","Coraje el perro cobarde","Paw Patrol","Dibujos animados"]},
  {id:"g-instrumentos",nom:"Instrumentos",ico:"🎸",temas:["Instrumentos"]},
  {id:"g-memes",nom:"Memes",ico:"😂",temas:["Memes"]},
  {id:"g-navidad",nom:"Navidad",ico:"🎄",temas:["Navidad"]},
  {id:"g-peliculas",nom:"Películas",ico:"🎬",frase:"Los personajes de tus películas favoritas.",temas:["Disney","Marvel","DC","Star Wars","Harry Potter","KPop Demon Hunters","Cómo entrenar a tu dragón"]},
  {id:"g-series",nom:"Series y anime",ico:"📺",frase:"Tus series y animes favoritos, para armar.",temas:["Pokémon","Dragon Ball","One Piece","Demon Slayer","Naruto","Jujutsu Kaisen","Attack on Titan","Avatar","Doraemon","Game of Thrones","Studio Ghibli","Transformers","Anime"]},
  {id:"g-videojuegos",nom:"Videojuegos",ico:"🎮",frase:"De la consola a tu repisa.",temas:["Mario Bros","Minecraft","Street Fighter","League of Legends","Videojuegos"]}];
const TEMAS_ICO={"Arte":"🎨","Comidas":"🍔","Memes":"😂","Animalitos":"🐾","Donas":"🍩","Autitos":"🚗","Frutas y verduras":"🍎","Fútbol":"⚽","Pokémon":"⚡","Dragon Ball":"🐉","Naruto":"🍥","Demon Slayer":"⚔️","One Piece":"🏴‍☠️","Marvel":"🦸","Disney":"🏰","Videojuegos":"🎮","Minecraft":"⛏️","Los Simpson":"🍩","Bob Esponja":"🍍","South Park":"❄️","Hello Kitty y Kuromi":"🎀","Harry Potter":"🪄","KPop Demon Hunters":"🎤","Mario Bros":"🍄","DC":"🦇","Anime":"🌸","Jujutsu Kaisen":"👹","Dibujos animados":"📺","Street Fighter":"🥊","League of Legends":"🛡️","Looney Tunes":"🥕","Doraemon":"🔔","Avatar":"🌀","Hora de Aventura":"🗡️","Scooby Doo":"🐶","Snoopy":"🐾","Instrumentos":"🎸","Navidad":"🎄","Chavo del 8":"🛢️","Attack on Titan":"🧱","Cómo entrenar a tu dragón":"🐲","Otros":"🧩","Chile":"🇨🇱","Música":"🎵","Game of Thrones":"⚔️","Studio Ghibli":"🌳","Transformers":"🤖","Paw Patrol":"🐾","Amor y flores":"💐","Peanuts":"🐾","Star Wars":"🌌","Coraje el perro cobarde":"🐕"};
/* Título «Chile» (cuenta de Aureo, 29-dic-2026). Un diseño nuevo entra solo si en la planilla va como «Figuras 2D · Chile» (o 3D).
   CHILE_TAMBIEN = productos que viven en otro título (escudos, comidas, música) y además se muestran aquí. */
const CHILE_TAMBIEN=["federacion-de-chile","federacion-de-chile-grande","completo","los-vasquez"];
/* Serie con que se agrupa una figura. «Más animalitos» = va en la página Animalitos pero no entra en sus packs (esAni). */
const temaDe=p=>p.tema==="Más animalitos"?"Animalitos":p.tema||(/pelota de f[uú]tbol/i.test(p.nombre)?"Fútbol":"Otros");
/* De la A a la Z; «Otros …» al final */
const nomTema=t=>t==="Otros"?"Variados":TEMA_CORTO[t]||t;
const porNombre=(a,b)=>/^Otros/.test(a)-/^Otros/.test(b)||a.localeCompare(b,"es");
/* La 14f♥: primero la lista de config.js y después todo lo que sea «Amor y flores» */
const catorceOrden=()=>[...new Set([...CATORCE_F.productos,...P.filter(p=>p.tema==="Amor y flores").map(p=>p.slug)])];
/* Nombre corto dentro de su título cuando se llaman igual (Videojuegos › Otros videojuegos) */
const TEMA_CORTO={"Videojuegos":"Otros videojuegos","Dibujos animados":"Otros dibujos","Anime":"Otros animes","Comidas":"Comidas y postres","Fútbol":"Figuras de fútbol","Peanuts":"Snoopy en cuadro"};
const seccionDe=t=>(SECCIONES.find(s=>s.temas.includes(t))||{}).id||"";
/* «Lo nuevo»: los agregados al final de la planilla van primero, y uno por grupo (Arte, Comidas, Animalitos…) para que se vea variedad. */
const esNuevo=p=>/nuevo|lanzamiento/i.test(p.etq||"");
function recientes(L,n){const ya=new Set(),uno=[],resto=[];
  L.filter(p=>p.precio&&esNuevo(p)).reverse().forEach(p=>{const g=p.tema||(/^Figuras/.test(p.cat)?"Otros":p.cat);if(ya.has(g))resto.push(p);else{ya.add(g);uno.push(p)}});
  return[...uno,...resto].slice(0,n)}

let P=[];
async function cargar(){
  const r=await fetch(CSV_URL+"&t="+Date.now(),{cache:"no-store"});
  const F=parseCSV(await r.text()).filter(f=>f.some(x=>x.trim()));
  const H=F.shift().map(norm);const col=n=>H.findIndex(h=>h.startsWith(n));
  const K={m:col("mostrar"),c:col("categoria"),n:col("producto"),t:col("tamano"),p:col("precio"),a:col("precio antes"),e:col("etiqueta"),d:col("detalle"),f:col("foto")};
  P=F.map(f=>({mostrar:norm(f[K.m]||"si"),cat:(f[K.c]||"Otros").trim(),nombre:(f[K.n]||"").trim(),tam:(f[K.t]||"").trim(),precio:num(f[K.p]),antes:num(f[K.a]),etq:(f[K.e]||"").trim(),det:(f[K.d]||"").trim(),foto:(f[K.f]||"").trim()}))
    /* Mostrar «Oculto» = no se ve para clientes; en modo equipo (?equipo=javi|caro) sale en gris y marcado «Oculto» (Áureo, 15-dic-2026).
       «No» lo saca la pestaña Catálogo de la planilla (FILTER): ni el equipo lo ve. */
    .map(p=>({...p,oculto:p.mostrar==="oculto"})).filter(p=>p.nombre&&!["no","n","0"].includes(p.mostrar)&&(!p.oculto||EQUIPO)).map(p=>({...p,slug:slug(p.nombre)}))
    /* «Figuras 3D mini · Pokémon» en la planilla = categoría «Figuras 3D mini» + temática «Pokémon» (carpeta dentro de Temáticas). */
    .map(p=>{const m=p.cat.match(/^(.+?)\s+·\s+(.+)$/);return m?{...p,cat:m[1].trim(),tema:m[2].trim()}:p})
    /* Figuras sin serie en la planilla: su grupo sale de TEMA_DE (si la planilla la trae, manda la planilla). */
    .map(p=>(!p.tema||p.tema==="Otros")&&/^Figuras/.test(p.cat)&&TEMA_DE[p.slug]?{...p,tema:TEMA_DE[p.slug]}:p);
  /* Ofertas de camisetas personalizables (Áureo, 18-dic-2026: «no hagas publicaciones aparte»): las filas «Pack 2|3 camisetas
     personalizadas <talla>» de la planilla NO salen como producto; solo dan el precio de la oferta 2 y 3 en la ficha y el carro. */
  PRECIO_PACK_CAM={};P=P.filter(p=>{const m=p.slug.match(/^pack-([23])-camisetas-personalizadas-(mediana|grande|gigante)$/);if(!m)return true;if(p.precio)PRECIO_PACK_CAM[m[2]+m[1]]=p.precio;return false});
  /* Packs de animalitos (Caro, 24-dic-2026): las filas «Pack 4|8 animalitos» solo dan el precio; se eligen en la ficha «Animalitos». */
  PRECIO_PACK_ANI={};P=P.filter(p=>{const m=p.slug.match(/^pack-(\d+)-animalitos$/);if(!m)return true;if(p.precio)PRECIO_PACK_ANI[+m[1]]=p.precio;return false});
  /* Ramos (28-dic-2026: «3 x $22.000»): la fila «Pack 3 ramos» solo da el precio de la oferta; se ve en la ficha de cada ramo y en el carro. */
  PRECIO_PACK_RAMO={};P=P.filter(p=>{const m=p.slug.match(/^pack-(\d+)-ramos$/);if(!m)return true;if(p.precio)PRECIO_PACK_RAMO[+m[1]]=p.precio;return false});
  tamanosSolos();
  P.forEach(p=>{if(of3De(p))p.precio=OFERTA_3D.lista});   /* oferta 3D (config.js): el precio de una sola, igual en todas las pantallas */
}
/* Tamaños automáticos (Áureo, 5-dic-2026: «todos los productos deben ser así, sino salen publicados demasiadas veces»):
   «Cobresal» + «Cobresal Grande» (o «X Mini / Chico / Mediano / Grande / Gigante») = UNA tarjeta, y en la ficha se elige
   el tamaño (cambia foto, medida y precio). Los grupos escritos a mano en VARIANTES (config.js) mandan. El más barato va
   primero (la tarjeta muestra el precio más bajo). El que no dice tamaño toma el que falta según su precio. */
/* Figuras 3D (Áureo, 18-dic-2026: «que salga uno solo publicado, el más grande, y al entrar esté el más pequeño»):
   «Brook mini» + «Brook pequeño mini» = UNA tarjeta con el más grande (más cm de alto); en la ficha se elige «Mini» o «Pequeño».
   Entre categorías (Áureo, 18-dic: «que estén en los mini y que también estén en los grandes»): «Franky pequeño mini» (3D mini)
   + «Franky mediano» (3D grandes) = un grupo, pero cada uno sigue con su tarjeta en su categoría (esVarSec, vitrina.js). */
const TAM_ORDEN=["Mini","Chico","Mediano","Grande","Gigante"];
const altoCm=p=>parseFloat(((p.tam||"").match(/([\d]+(?:[.,]\d+)?)\s*cm/)||[,"0"])[1].replace(",","."));
function tamanosSolos(){
  const yaEsta=s=>VARIANTES.some(g=>g.some(([x])=>x===s)),grupos={};
  P.forEach(p=>{const m=p.nombre.match(/^(.+?)\s+(peque[ñn][oa]\s+mini|mini|chic[oa]|median[oa]|grande|gigante)$/i);if(!m)return;
    const base=m[1].trim(),k=slug(base)+"|"+(/^Figuras 3D/.test(p.cat)?"Figuras 3D":p.cat),l=/^peque/i.test(m[2])?"Pequeño":m[2][0].toUpperCase()+m[2].slice(1).toLowerCase();(grupos[k]=grupos[k]||{base,cat:p.cat,ps:[]}).ps.push([p,l])});
  Object.values(grupos).forEach(g=>{
    const solo=P.find(p=>p.slug===slug(g.base)&&p.cat===g.cat);
    let ms=g.ps.slice();
    if(solo){const usados=ms.map(([,l])=>l.replace(/a$/,"o")),orden=[...ms,[solo,""]].sort((a,b)=>(a[0].precio||0)-(b[0].precio||0)),i=orden.findIndex(([p])=>p===solo);
      const antes=orden.slice(0,i).map(([,l])=>TAM_ORDEN.indexOf(l.replace(/a$/,"o"))),despues=orden.slice(i+1).map(([,l])=>TAM_ORDEN.indexOf(l.replace(/a$/,"o")));
      const min=antes.length?Math.max(...antes)+1:0,max=despues.length?Math.min(...despues)-1:TAM_ORDEN.length-1;
      const libres=TAM_ORDEN.filter((t,j)=>j>=min&&j<=max&&!usados.includes(t));
      ms.push([solo,libres.length?(despues.length&&!antes.length&&libres.includes("Chico")?"Chico":libres[0]):"Normal"])}
    if(ms.length<2||ms.some(([p])=>yaEsta(p.slug)))return;
    if(/^Figuras 3D/.test(g.cat))ms.sort((a,b)=>altoCm(b[0])-altoCm(a[0])||(b[0].precio||0)-(a[0].precio||0));
    else ms.sort((a,b)=>(a[0].precio||0)-(b[0].precio||0));
    VARIANTES.push(ms.map(([p,l])=>[p.slug,l]));
    if(ms[0][0].nombre!==g.base)NOMBRE_VARIANTES[ms[0][0].slug]=g.base;
    ms.slice(1).forEach(([p])=>{if(!ALIAS[p.slug])ALIAS[p.slug]=ALIAS[ms[0][0].slug]||ms[0][0].slug});
  });
}
const esEscudo=p=>p&&p.cat==="Escudos de fútbol"&&!/a pedido/i.test(p.nombre);
const comboFila=()=>P.find(p=>/camiseta/i.test(p.nombre)&&/con escudo/i.test(p.nombre));
const solaFila=()=>P.find(p=>/camiseta/i.test(p.nombre)&&/sola/i.test(p.nombre));
function tramosCombo(){const c=comboFila();if(!c)return null;const n=(c.det.match(/\$[\d.]+/g)||[]).map(num);return{1:c.precio,2:n[0]||c.precio*2,3:n[1]||c.precio*3,extra:n[2]||c.precio}}
function hincha(p){const k=ALIAS[p.slug]||p.slug;return HINCHA[k]||null}
/* Si el producto está oculto (o ya no existe) y es parte de un grupo de VARIANTES, se usa el que sí se ve: los links viejos
   (#p/colo-colo, más vendidos, portada) llevan al que está a la venta. porSlugX = el producto exacto. */
const porSlugX=s=>P.find(p=>p.slug===s);
const porSlug=s=>porSlugX(s)||(VARIANTES.find(g=>g.some(([x])=>x===s))||[]).map(([x])=>porSlugX(x)).find(p=>p&&!p.oculto)||(REEMPLAZO_OCULTO[s]&&porSlugX(REEMPLAZO_OCULTO[s]));

/* ---------- Pedido (solo productos se recuerdan; los datos personales nunca) ---------- */
/* Modo equipo (Áureo, 20-nov-2026): Javi o Caro abren aureocl.github.io/?equipo=javi (o caro) en su celular e ingresan el
   pedido con los datos del cliente. El pedido va directo a la bandeja, sin abrir WhatsApp. Queda recordado en ese navegador;
   ?equipo=salir lo apaga. No da ningún permiso: solo cambia el último paso. */
let EQUIPO="";try{const q=(new URLSearchParams(location.search).get("equipo")||"").toLowerCase();if(q==="salir")localStorage.removeItem("aureo-equipo");else if(q==="javi"||q==="caro")localStorage.setItem("aureo-equipo",q==="javi"?"Javi":"Caro");EQUIPO=localStorage.getItem("aureo-equipo")||""}catch(e){}
let carro=[];try{carro=JSON.parse(localStorage.getItem("aureo-pedido")||"[]")}catch(e){}
/* Camisetas (Áureo, 3-dic-2026): se guardan en el navegador igual que el carro, para que no se pierdan al recargar. */
let PRECIO_PACK_CAM={}, PRECIO_PACK_ANI={}, PRECIO_PACK_RAMO={};
const esAni=p=>!!p&&p.tema==="Animalitos";
const esRamo=p=>!!p&&/^ramo-de-/.test(p.slug);
/* Grupos «a elección» sin pack (Caro, 25-dic-2026: «para elegir por grupo»): las minis de estas series salen en UNA tarjeta y se eligen en
   su ficha (vistaElige, vitrina.js), cada una a su precio. Para sumar una figura basta su fila en la planilla con esa serie y su foto. */
const ELIGE=[{id:"donas",tema:"Donas",nom:"Donas mini: elige las tuyas",tit:"Donas,<br>armadas por ti.",una:"dona",g:"a",tam:"≈ 6 a 8 cm de ancho"},
  {id:"autitos",tema:"Autitos",nom:"Autitos mini: elige los tuyos",tit:"Autitos,<br>armados por ti.",una:"autito",g:"o",tam:"≈ 9 a 20 cm de largo"},
  {id:"frutas-y-verduras",tema:"Frutas y verduras",nom:"Frutas y verduras mini: elige las tuyas",tit:"Frutas y verduras,<br>armadas por ti.",una:"figura",g:"a",tam:"De 3,5 a 12 cm de alto"},
  {id:"comidas-mini",tema:"Comidas",nom:"Comidas mini: elige las tuyas",tit:"Comidas mini,<br>armadas por ti.",una:"figura",g:"a",tam:"≈ 4 a 11 cm de alto"}];
const eligeDe=p=>p&&p.cat==="Figuras 3D mini"?ELIGE.find(g=>g.tema===p.tema):undefined;
const eligeL=g=>P.filter(p=>eligeDe(p)===g&&p.precio&&!p.oculto);
/* Oferta por cantidad de las figuras 3D (OFERTA_3D, config.js). of3On: está vigente (confirmada, o en vista previa) · of3De: la serie de
   LANDING_3D a la que pertenece la figura, si le toca la oferta · of3Tot: lo que se paga por n figuras de la serie. */
const of3On=()=>OFERTA_3D.confirmado||(VISTA_PREVIA&&!/[?&]version=suelta(&|$)/.test(location.search));
const of3De=p=>p&&p.cat==="Figuras 3D mini"&&p.precio&&p.precio<=OFERTA_3D.lista&&of3On()?LANDING_3D.find(s=>s.serie===p.tema&&(s.publica||VISTA_PREVIA)):undefined;
const of3Tot=n=>{const E=OFERTA_3D.escalera;return n<1?0:n<=E.length?E[n-1]:E[E.length-1]+(n-E.length)*OFERTA_3D.extra};
const eligeTarj=g=>{const L=eligeL(g);return L.length?{eli:1,slug:g.id,nombre:g.nom,cat:"Figuras 3D mini",tema:g.tema,precio:Math.min(...L.map(p=>p.precio)),antes:0,etq:"Nuevo",tam:`${L.length} para elegir`,foto:`fotos/grupo-${g.id==="comidas-mini"?"comidas":g.id}.jpg`,det:"",busca:L.map(p=>p.nombre).join(" ")}:null};
let camisetas=[];try{camisetas=JSON.parse(localStorage.getItem("aureo-cams")||"[]");if(!Array.isArray(camisetas))camisetas=[]}catch(e){camisetas=[]}
let minis=0, series="", datos={}, bumps={}, paso=0, vistos={}, mirando=false, mirarCat="";
function regionClub(s,reg,com){const r=REGION_CLUB[ALIAS[s]||s];if(!r)return false;const[rr,cc]=r.split("|");return rr===reg&&(!cc||norm(com)===cc)}
/* ctx (3-dic-2026): el ingreso rápido manda SUS productos y camisetas; sin ctx se usa el carro de la web. */
/* mod queda por compatibilidad (ingreso rápido); ya no cambia el precio. ctx: el ingreso rápido manda sus productos. */
function envio(reg,com,mod,base,ctx){
  if(reg==="Metropolitana"){if(base>=GRATIS_DESDE)return{c:0,porque:"Envío gratis en Santiago (pedido desde $20.000)"};return{c:base>=SANTIAGO_2000?2000:3000,porque:"Desde $20.000 el envío en Santiago es gratis"}}
  if(base>=GRATIS_CHILE)return{c:0,porque:`Envío gratis a todo Chile (pedido desde ${clp(GRATIS_CHILE)})`};
  if(base>=REGIONES_2000)return{c:2000,porque:`Desde ${clp(GRATIS_CHILE)} el envío a regiones es gratis`};
  return{c:3000,porque:`Desde $40.000 el envío a regiones baja a $2.000, y desde ${clp(GRATIS_CHILE)} es gratis`};
}
function guardar(){try{localStorage.setItem("aureo-pedido",JSON.stringify(carro));localStorage.setItem("aureo-cams",JSON.stringify(camisetas))}catch(e){}pintarFlot()}
/* Las filas «Camiseta personalizada (sola)» y «(con escudo)» de la planilla NO van al carro como producto suelto (3-dic-2026:
   el pedido AU-261203-957 se cobró 4 camisetas a precio unitario y sin nombre ni número). Cada una entra a «camisetas»:
   con escudo en el pedido se cobra el pack con escudo; sin escudo, el pack de camisetas solas. Igual que el ingreso rápido. */
const esCamisa=p=>!!p&&/camiseta/i.test(p.nombre)&&/con escudo|sola/i.test(p.nombre);
/* Una línea por producto (Áureo, 18-dic-2026: 3 Medianas salían en 3 líneas y sin la oferta): un código viejo que hoy abre otro
   producto (Messi/Ronaldo/Argentina → Camiseta personalizable del mismo tamaño, REEMPLAZO_OCULTO) se pasa a ese producto y las
   líneas iguales se juntan, así la oferta 2 y 3 se aplica siempre, se agreguen juntas, por separado o desde un link viejo. */
/* Lo que ya no existe en el catálogo (ej. «Pack 2 camisetas…» de prueba, 18-dic) se saca del carro guardado: no salía en el pedido
   pero sí sumaba en el contador del carrito. Solo con el catálogo ya cargado (P con productos). */
function unirCarro(){const m=new Map();let cambio=false;carro.forEach(x=>{const p=porSlug(x.s),s=p?p.slug:x.s;if(!p&&P.length){cambio=true;return}if(s!==x.s)cambio=true;
  if(m.has(s)){m.get(s).c+=x.c;cambio=true}else m.set(s,{...x,s})});if(cambio){carro=[...m.values()];try{localStorage.setItem("aureo-pedido",JSON.stringify(carro))}catch(e){}}}
function pasarCamisetas(){unirCarro();let n=0;carro=carro.filter(x=>{const p=porSlug(x.s);if(esCamisa(p)){n+=x.c;return false}return true});
  if(n){for(let i=0;i<n;i++)camisetas.push({n:"",d:""});guardar()}return n}
function agregar(s,c=1,silencio){const p0=porSlug(s);if(p0)s=p0.slug;
  if(esCamisa(p0)){for(let i=0;i<c;i++)camisetas.push({n:"",d:""});guardar();medir("AddToCart",{content_name:p0.nombre,value:p0.precio*c,currency:"CLP"});
    if(!silencio)toast(`Camiseta agregada: llevas ${camisetas.length}. El nombre y el número los escribes en tu pedido`);return}
  const d0=typeof descPackMR==="function"?descPackMR():0;
  const i=carro.find(x=>x.s===s);i?i.c+=c:carro.push({s,c});guardar();const p=porSlug(s);medir("AddToCart",{content_name:p.nombre,value:p.precio*c,currency:"CLP"});
  /* Pack Messi + Ronaldo (4-dic-2026): al completar el par se avisa el descuento (lo calcula pedido.js). */
  const d1=typeof descPackMR==="function"?descPackMR():0;
  if(!silencio)toast(d1>d0?`${p.nombre} agregado · ${typeof txtPackMR==="function"?txtPackMR():"Pack"}: −${clp(d1-d0)} automático`:`${p.nombre} agregado a tu pedido`)}
const items=()=>(unirCarro(),carro).map(x=>({...x,p:porSlug(x.s)})).filter(x=>x.p);
const subtotal=()=>items().reduce((a,x)=>a+(x.p.precio||0)*x.c,0);
function pintarFlot(){const nc=camisetas.length,n=items().reduce((a,x)=>a+x.c,0)+nc;const cam=nc&&typeof precioCamsTot==="function"?precioCamsTot(nc):0;
  /* Carrito arriba (Áureo, 18-dic-2026: «agrega el carrito arriba para ir rápido»): siempre visible, con la cantidad. */
  const ct=document.getElementById("carroTopN");if(ct){ct.hidden=!n;ct.textContent=n>99?"99+":n}
  const b=document.getElementById("carroFlot");b.classList.toggle("ver",n>0);b.textContent=`Mi pedido · ${n} · ${clp(subtotal()+cam-(typeof descPackMR==="function"?descPackMR():0))}`}
let tt;function toast(t){document.getElementById("toastTxt").textContent=t;const el=document.getElementById("toast");el.classList.add("ver");clearTimeout(tt);tt=setTimeout(()=>el.classList.remove("ver"),3500)}

