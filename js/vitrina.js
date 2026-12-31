/* Vitrina: portada, catálogo por categoría y ficha/landing de cada producto.
   Parte de: W1 · Vitrina. Lo carga index.html en este orden: config → medicion → base → vitrina → pedido → app.
   Todos comparten las mismas variables globales (scripts clásicos, sin módulos). */
/* ---------- Vistas ---------- */
/* Pedidos que se muestran (Áureo, 25-nov-2026): se sube de 50 en 50 cuando corresponda (+400, +450…; +600 el 18-dic-2026, Áureo: «ya van más de 600 clientes»; +700 el 23-dic-2026). */
const PEDIDOS="+700";
let cat="Todo";
/* Tamaños/versiones (VARIANTES en config.js): solo el primero de cada grupo sale en el catálogo. */
const grupoDe=s=>VARIANTES.find(g=>g.some(([x])=>x===s));
/* Grupo con productos de distintas categorías (figuras 3D mini + grandes): cada categoría muestra su primero del grupo. */
const esVarSec=p=>{const g=grupoDe(p.slug);if(!g||g[0][0]===p.slug)return false;const ps=g.map(([s])=>porSlugX(s)).filter(Boolean);
  if(ps.some(x=>x.cat!==ps[0].cat)){const f=ps.find(x=>x.cat===p.cat);return!!(f&&f.slug!==p.slug)}return!!porSlug(g[0][0])};
const textoVar=p=>{if(p.busca)return p.busca;const g=grupoDe(p.slug);return g?g.map(([s,l])=>((porSlug(s)||{}).nombre||"")+" "+l).join(" "):""};
const esTam=g=>g.some(([,l])=>/^(mini|chic[oa]s?|median[oa]s?|grandes?|gigantes?|promo)$/i.test(l));
/* Buscador sin signos (Áureo, 24-nov-2026): «ohiggins», «o higgins» y «o'higgins» encuentran O'Higgins; «colocolo» encuentra Colo-Colo.
   Sin tildes, mayúsculas, apóstrofes, guiones ni puntos, en lo que se escribe y en el producto. */
const plano=s=>norm(s).replace(/[^a-z0-9\s]/g,"");
const coincide=(texto,q)=>{const h=norm(texto).replace(/[^a-z0-9\s]/g," ")+" "+plano(texto)+" "+plano(texto).replace(/\s+/g,"");return plano(q).split(/\s+/).filter(Boolean).every(w=>h.includes(w))};
let scrollVar=null;
function modo(m,titulo=""){document.body.className=m+(FINAL?" final":"");document.getElementById("top").classList.toggle("en-ficha",m!=="en-catalogo");document.getElementById("titulo").textContent=titulo;document.getElementById("cab").style.display=m==="en-catalogo"?"":"none";embFranja()}

/* 2D o 3D en cada producto (Áureo, 30-nov-2026): sello en la tarjeta y dato en la ficha.
   3D = categoría «Figuras 3D…» o «3D» en el nombre. Los personalizados a pedido van sin sello (pueden ser cualquiera). */
const dimension=p=>/3d/i.test(p.cat+" "+p.nombre)?"3D":(p.cat==="Personalizados"&&!/mascota/i.test(p.nombre))?"":"2D";
const selloDim=p=>{const d=dimension(p);return d?`<span class="dim dim-${d.toLowerCase()}">${d}</span>`:""};
function tarjeta(p){
  const tc=tramosCombo();if(esEscudo(p)&&p.precio&&embOferta())return tarjetaOferta(p);
  return `<article class="card${p.oculto?" oculto":""}" data-ir="${p.slug}">
    <div class="foto">${img(p)}${p.oculto?`<span class="etq etq-oculto">Oculto</span>`:""}${p.etq&&!p.oculto?`<span class="etq">${esc(p.etq)}</span>`:""}${selloDim(p)}</div>
    <div class="info"><div class="nombre">${esc(NOMBRE_VARIANTES[p.slug]||p.nombre)}</div>${p.tam?`<div class="tam">${esc(p.tam)}${grupoDe(p.slug)&&!esVarSec(p)&&grupoDe(p.slug).filter(([s])=>porSlugX(s)).length>1?` · ${grupoDe(p.slug).filter(([s])=>porSlugX(s)).length} ${esTam(grupoDe(p.slug))?"tamaños":"versiones"}`:""}</div>`:""}
    ${p.precio?`<div class="precio">${p.antes>p.precio?`<s>${clp(p.antes)}</s>`:""}${p.eli?"Desde ":""}${clp(p.precio)}${p.antes>p.precio?(/lanzamiento/i.test(p.etq)?`<span class="nota-lanz">Precio de lanzamiento · después ${clp(p.antes)}</span>`:`<span class="nota-lanz">Ahorras ${clp(p.antes-p.precio)}</span>`):""}</div>`:`<div class="precio consultar">${esc(p.det||"Precio a consultar")}</div>`}
    ${p.ani?Object.keys(PRECIO_PACK_ANI).map(k=>`<div class="nota-lanz">${k} por ${clp(PRECIO_PACK_ANI[k])}</div>`).join("")+`<button class="btn-agregar" data-ir="animalitos">Elegir los míos</button>`:p.eli?`<button class="btn-agregar" data-ir="${p.slug}">Elegir</button>`:p.precio?`<button class="btn-agregar" data-add="${p.slug}">+ Agregar</button>`:""}</div></article>`;
}
const masVendidos=()=>(typeof MAS_VENDIDOS!=="undefined"?MAS_VENDIDOS:[]).map(porSlug).filter(p=>p&&p.precio);
function vistaCatalogo(){
  /* Inicio nuevo (26-nov-2026): sin búsqueda = Inicio; con búsqueda = página de resultados. */
  if(cat==="buscar"||(typeof PAGS!=="undefined"&&PAGS[cat]))cat="Todo";
  if(norm(document.getElementById("buscar").value)){vistaCategoria("buscar");return}
  if(cat==="Todo"){vistaInicio();return}
  modo("en-catalogo");
  const cats=[...new Set(P.map(p=>p.cat))].sort((a,b)=>{const i=ORDEN.indexOf(a),j=ORDEN.indexOf(b);return(i<0?99:i)-(j<0?99:j)});
  const q=norm(document.getElementById("buscar").value);
  const L=P.filter(p=>!esVarSec(p)&&(cat==="Todo"||p.cat===cat)&&(!q||coincide(p.nombre+" "+p.cat+" "+(p.tema||"")+" "+textoVar(p),q)));
  const tc=tramosCombo(),c=comboFila(),s=solaFila();
  document.getElementById("vista").innerHTML=`
  <nav class="chips">${["Todo",...cats].map(x=>`<button class="chip${x===cat?" activa":""}" data-cat="${esc(x)}">${x==="Todo"?"🏠 Inicio":esc(x)}</button>`).join("")}</nav>
  <div class="wrap">${L.length?cats.filter(x=>L.some(p=>p.cat===x)).map(x=>{const ps=L.filter(p=>p.cat===x);
    return `<section><h2 class="sec">${esc(x)}<small>${ps.length}</small></h2>
    <div class="grilla">${ps.map(tarjeta).join("")}</div></section>`}).join(""):`<div class="a-pedido"><p class="serif" style="font-size:26px;margin:0">¿No está «${esc(q)}»?</p><p>Lo diseñamos a pedido: nos mandas la imagen, te decimos si se puede y te damos el precio.</p><a class="btn-grande wa" style="display:flex;align-items:center;justify-content:center;text-decoration:none" target="_blank" href="https://wa.me/${WHATSAPP}?text=${encodeURIComponent("Hola Áureo! Quiero un escudo a pedido de: "+q)}">Pedir el mío por WhatsApp</a></div>`}</div>
  <footer><a class="avisame" target="_blank" href="https://wa.me/${WHATSAPP}?text=${encodeURIComponent("Hola Áureo! Quiero que me avisen cuando lancen escudos y figuras nuevas.")}">🔔 Avísame de los lanzamientos</a><br><br>Precios en pesos chilenos · Pago por transferencia, coordinado por WhatsApp.</footer>`;
  restaurar();
}

/* ---------- Inicio «Arma lo que amas» + menú + página por categoría (Áureo, 26-nov-2026) ----------
   Reemplaza la portada con franjas del 22-nov. Prueba aprobada en Aureo/web/04-diseno/home-prueba/.
   · Portada con fotos de distintas líneas que van cambiando, y una frase dorada que cambia con ellas.
   · Menú desplegable bajo el buscador (computador) y ☰ Menú lateral (celular), armado solo desde la planilla.
   · Cada categoría tiene su página: #c/<id> (sirve para anuncios, WhatsApp e Instagram). Fútbol y Básquetbol van aparte.
   · Escudos internacionales = lista INTL; todo escudo que no esté ahí cuenta como chileno.
   · Una categoría nueva de la planilla que no calce con ninguna página aparece sola en el menú, con su página. */
const waLink=t=>`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(t)}`;
const INTL=["barcelona","boca-juniors","real-madrid","real-betis","river-plate","universitario-de-deportes","talleres","manchester-united","manchester-city","cruzeiro","chelsea","inter","inter-de-miami","liverpool","dortmund","bayern-munich","as-roma","arsenal","deportivo-tachira","seleccion-argentina-afa"];
const esIntl=p=>INTL.some(s=>p.slug===s||p.slug.startsWith(s+"-"));
const esEsc=p=>p.cat==="Escudos de fútbol";
const esMascota=p=>/mascota/i.test(p.nombre);
const esFigura=p=>/^Figuras/.test(p.cat);
/* Camisetas de jugador (Messi, Ronaldo y su pack): en la planilla van en «Figuras 2D · Fútbol», pero se muestran con las camisetas (6-dic-2026). */
const esCamJug=p=>/^(camiseta-(messi|ronaldo)-|pack-messi-ronaldo-)/.test(p.slug);
const TEMAS_ORDEN=["Fútbol","Chile","Arte","Comidas","Pokémon","Dragon Ball","Naruto","Demon Slayer","One Piece","Marvel","Disney","Videojuegos","Mario Bros","Minecraft","DC","Anime","Jujutsu Kaisen","Dibujos animados","Los Simpson","Bob Esponja","South Park","Hello Kitty y Kuromi","Harry Potter","KPop Demon Hunters"];
const TEMAS_FRASE={"Arte":"Las grandes obras, para armar y colgar en tu pared.","Comidas":"Tus antojos en mini bloques, para armar y colgar.","Memes":"Los memes que todos conocen, para armar y colgar.","Otros":"Más figuras para armar."};
/* Animalitos (Caro, 24-dic-2026: «con los animalitos a elección»): los 20 salen en UNA tarjeta; se eligen en su ficha (vistaAnimalitos). */
const tarjAni=()=>{const L=P.filter(p=>esAni(p)&&p.precio&&!p.oculto);return L.length?[{ani:1,slug:"animalitos",nombre:"Animalitos: arma tu pack",cat:"Figuras 3D mini",tema:"Animalitos",precio:Math.min(...L.map(p=>p.precio)),antes:0,etq:"Nuevo",
  tam:`${L.length} para elegir · ≈ 5 a 7 cm`,foto:"fotos/animalitos.jpg",det:"",busca:L.map(p=>p.nombre).join(" ")}]:[]};
const visibles=()=>[...P.filter(p=>!esAni(p)&&!eligeDe(p)&&!esVarSec(p)),...tarjAni(),...ELIGE.map(eligeTarj).filter(Boolean)];
/* Serie de una figura (planilla: «Figuras 3D mini · Pokémon»). La Pelota de fútbol va en Fútbol aunque la planilla no lo diga. */
/* 2D o 3D para filtrar y agrupar figuras (mismo criterio que el sello) */
const esFig3=p=>esFigura(p)&&dimension(p)==="3D",esFig2=p=>esFigura(p)&&dimension(p)==="2D";
const PAGS={
  "escudos-chilenos":{nom:"Escudos chilenos",ico:"🏟️",frase:"Tu club chileno, pieza por pieza.",f:p=>esEsc(p)&&!esIntl(p),rep:"colo-colo"},
  "escudos-internacionales":{nom:"Escudos internacionales",ico:"🌎",frase:"Los grandes del mundo, en tu pared.",f:p=>esEsc(p)&&esIntl(p),rep:"boca-juniors"},
  "camisetas":{nom:"Camisetas",ico:"👕",frase:"Con el nombre y el número que quieras: el tuyo, o el de Messi, Ronaldo o Mbappé. En 4 tamaños: Mini, Mediana, Grande y Gigante.",f:p=>/^Camisetas/.test(p.cat),img:()=>parCam(porSlug("colo-colo"))[0]},
  "basquetbol":{nom:"Básquetbol",ico:"🏀",frase:"Tu equipo de la NBA, en tu pared.",f:p=>p.cat==="Básquetbol"},
  "musica":{nom:"Cuadros de música",ico:"🎵",frase:"Tu disco favorito, en tu pared.",f:p=>p.cat==="Música"||p.tema==="Música"},
  "figuras-3d":{nom:"Figuras 3D",ico:"🧸",corto:"Figuras 3D (de pie)",frase:"Figuras de pie, para la repisa o el escritorio.",f:esFig3,porTema:1},
  "figuras-3d-mini":{nom:"Figuras 3D mini",ico:"🧸",frase:"Tus personajes, chiquititos y para la repisa.",f:p=>p.cat==="Figuras 3D mini",porTema:1},
  "figuras-3d-grandes":{nom:"Figuras 3D grandes",ico:"🎮",frase:"Para el escritorio o la repisa.",f:p=>p.cat==="Figuras 3D grandes",porTema:1},
  "figuras-2d":{nom:"Figuras 2D",ico:"🖼️",corto:"Figuras 2D (planas)",frase:"Planas, como cuadro para colgar en la pared.",f:esFig2,porTema:1},
  "mascotas":{nom:"Tu mascota en píxel",ico:"🐶",frase:"Nos mandas la foto y la armamos en mini bloques.",f:esMascota},
  "a-pedido":{nom:"Diseño a pedido",ico:"✨",frase:"¿No está el tuyo? Lo diseñamos para ti.",f:p=>p.cat==="Personalizados"&&!esMascota(p)}};
const PERSONAS=[["regalo-papa","⚽","Para el papá hincha","Papá hincha",p=>esEsc(p)||p.cat==="Básquetbol"],["regalo-pareja","❤️","Para tu pareja","Tu pareja",p=>["Música","Figuras 2D"].includes(p.cat)||esMascota(p)],["regalo-ninos","🧒","Para los niños","Los niños",p=>p.cat==="Figuras 3D mini"],["regalo-fan","🎮","Para el amigo fan","El amigo fan",p=>["Figuras 3D grandes","Figuras 3D mini","Figuras 2D"].includes(p.cat)],["regalo-mascota","🐶","Para quien tiene mascota","Quien tiene mascota",esMascota]];
const TRAMOS=[["hasta-10000","Hasta $10.000",0,10000],["hasta-20000","Hasta $20.000",10001,20000],["hasta-30000","Hasta $30.000",20001,30000],["sobre-30000","Más de $30.000",30001,1e9]];
PERSONAS.forEach(([id,ico,nom,corto,f])=>PAGS[id]={nom,ico,corto,frase:"Ideas de regalo. Te lo mandamos directo a quien lo recibe.",f,regalo:1});
TRAMOS.forEach(([id,nom,a,b])=>PAGS[id]={nom:"Regalos: "+nom.toLowerCase(),ico:"💸",corto:nom,frase:"Ideas de regalo para tu presupuesto.",f:p=>p.precio>=a&&p.precio<=b,regalo:1});
const GRUPOS=[
  {id:"futbol",nom:"Fútbol",ico:"⚽",frase:"Escudos de tu club y camisetas con tu nombre.",subs:["escudos-chilenos","escudos-internacionales","camisetas"]},
  {id:"basquetbol",nom:"Básquetbol",ico:"🏀",subs:["basquetbol"]},
  {id:"musica",nom:"Música",ico:"🎵",frase:"Tus artistas favoritos, en tu pared.",subs:[]},
  /* Películas, Series, Dibujos animados… (SECCIONES, base.js); Variados queda para lo que no encaja en ninguno */
  ...SECCIONES.map(s=>({id:s.id,nom:s.nom,ico:s.ico,frase:s.frase,subs:[],carpeta:s.temas.length>1?1:0,oculto:s.oculto})),
  {id:"g-variados",nom:"Variados",ico:"🧩",subs:[]},
  /* Áureo, 2-dic-2026: para el que no viene a buscar algo puntual (el 80 % compra para regalar). Reemplaza a «Regalos». */
  {id:"elegir",nom:"¿No sabes qué elegir?",ico:"💡",frase:"Ideas para regalar y todo lo que hacemos.",subs:[...PERSONAS.map(x=>x[0]),...TRAMOS.map(x=>x[0]),"figuras-3d","figuras-2d"],ayuda:1},
  {id:"personalizados",nom:"Personalizados",ico:"✨",frase:"Tu mascota o el diseño que quieras.",subs:["mascotas","a-pedido"]}];
/* «14f<3» (14 de febrero): lista y fecha en CATORCE_F (config.js) */
if(catorceVigente()){PAGS["14f"]={nom:CATORCE_F.titulo,ico:"",frase:CATORCE_F.frase,f:p=>CATORCE_F.productos.includes(p.slug)||p.tema==="Amor y flores",rep:"pucca-y-garu",get orden(){return catorceOrden()},regalo:1,literal:1};
  GRUPOS.unshift({id:"14f",nom:CATORCE_F.titulo,ico:"",subs:["14f"],cls:"m14"})}
/* Colección de verano (js/verano.js): lee P directo, porque las frutas y comidas mini van agrupadas en una sola tarjeta en el resto de la web */
if(veranoVigente()){PAGS.verano={nom:VERANO.titulo,ico:"",frase:VERANO.frase,f:p=>veranoSlugs().includes(p.slug),directo:1,regalo:1,rep:"sandia",get orden(){return veranoSlugs()},
    secciones:VERANO.secciones.map(([t,L])=>[t,null,p=>L.includes(p.slug)])};
  GRUPOS.unshift({id:"verano",nom:VERANO.titulo,ico:"☀️",subs:["verano"],cls:"sol"})}
let TEMA_ID={};
let paginasListas=false;
function armarPaginas(){
  if(paginasListas)return;paginasListas=true;
  /* Temáticas (antes «Figuras»): una carpeta por serie o personaje. La serie va en la planilla después de « · » en la
     categoría (ej. «Figuras 3D mini · Pokémon»); las figuras sin serie quedan en «Otros». */
  const temas=[...new Set(visibles().filter(esFigura).map(temaDe))].filter(t=>t!=="Música").sort((a,b)=>porNombre(nomTema(a),nomTema(b)));
  TEMA_ID["Música"]="musica";
  temas.forEach(t=>{const id=PAGS[slug(t)]||GRUPOS.some(g=>g.id===slug(t))?"tema-"+slug(t):slug(t);TEMA_ID[t]=id;const fig=p=>esFigura(p)&&!esCamJug(p)&&temaDe(p)===t;
    PAGS[id]={nom:t==="Fútbol"?"Figuras de fútbol":t==="Otros"?"Variados":t,corto:TEMA_CORTO[t],ico:TEMAS_ICO[t]||"🎬",frase:TEMAS_FRASE[t]||`Figuras de ${t} para armar.`,f:fig,tema:1};
  });
  if(PAGS.chile){const f=PAGS.chile.f;Object.assign(PAGS.chile,{f:p=>f(p)||CHILE_TAMBIEN.includes(p.slug),rep:"metro-de-santiago",frase:"Lo más nuestro, para armar y colgar."})}
  /* Cada serie a su título; las figuras de fútbol, dentro de Fútbol */
  GRUPOS.forEach(g=>{const s=SECCIONES.find(x=>x.id===g.id);if(s)g.subs=temas.filter(t=>s.temas.includes(t)).map(t=>TEMA_ID[t])});
  if(TEMA_ID["Fútbol"])GRUPOS.find(g=>g.id==="futbol").subs.push(TEMA_ID["Fútbol"]);
  const vs=GRUPOS.find(g=>g.id==="g-variados");vs.subs=temas.filter(t=>t!=="Fútbol"&&!seccionDe(t)).map(t=>TEMA_ID[t]);if(vs.subs.length>1){vs.carpeta=1;vs.frase="Lo que no cabe en ningún otro título."}
  /* Música por artista (Áureo, 2-dic-2026): el artista es lo que va antes de « · » en el nombre («Bad Bunny · X 100pre»);
     sin « · », el nombre entero (Michael Jackson). De la A a la Z. */
  const artistaDe=p=>p.nombre.split(" · ")[0].trim(),esMus=PAGS.musica.f;
  const arts=[...new Set(visibles().filter(esMus).map(artistaDe))];
  arts.sort((a,b)=>a.localeCompare(b,"es"));
  const idsMus=arts.map(a=>{const id="musica-"+slug(a);PAGS[id]={nom:a,ico:"🎤",frase:`Los discos de ${a}, para armar y colgar.`,f:p=>esMus(p)&&artistaDe(p)===a};return id});
  GRUPOS.find(g=>g.id==="musica").subs=idsMus.length?idsMus:["musica"];
  if(idsMus.length>1)PAGS.musica.secciones=idsMus.map(id=>["🎤 "+PAGS[id].nom,id,PAGS[id].f]);
  const base=Object.keys(PAGS).filter(k=>!PAGS[k].regalo&&!PAGS[k].porTema);
  [...new Set(visibles().filter(p=>!base.some(k=>PAGS[k].f(p))).map(p=>p.cat))].forEach(c=>{const id=slug(c);
    const ico=c==="Deportes"?"🏐":"🧩";PAGS[id]={nom:c,ico,frase:"Lo nuevo de Áureo.",f:p=>p.cat===c,nueva:1};GRUPOS.splice(GRUPOS.length-1,0,{id,nom:c,ico,subs:[id]})});
  /* Menú de la A a la Z: la 14f♥ primero y la ayuda al final. #c/tematicas (links viejos) sigue mostrando todas las colecciones, fuera del menú. */
  const lugarG=g=>g.id==="verano"?-1:g.id==="14f"?0:g.ayuda?2:1;GRUPOS.sort((a,b)=>lugarG(a)-lugarG(b)||a.nom.localeCompare(b.nom,"es"));
  GRUPOS.push({id:"tematicas",nom:"Todas las colecciones",ico:"🧩",frase:"Todas nuestras figuras, por serie y personaje.",subs:temas.map(t=>TEMA_ID[t]),carpeta:1,oculto:1});
  GRUPOS.forEach(g=>{if((g.subs.length>1||g.carpeta)&&!PAGS[g.id])PAGS[g.id]={nom:g.nom,ico:g.ico,frase:g.frase,f:p=>g.subs.some(s=>PAGS[s].f(p)),grupo:1}});
  if(PAGS.elegir)PAGS.elegir.f=()=>true;
  PAGS.todo={nom:"Todo el catálogo",ico:"🧩",frase:"Todo lo que puedes armar con Áureo.",f:()=>true};
}
const grupoDePag=id=>GRUPOS.find(g=>g.id===id||g.subs.includes(id));
const prods=id=>(PAGS[id].directo?veranoSlugs().map(porSlugX).filter(p=>p&&!p.oculto):visibles()).filter(p=>PAGS[id].f(p)&&(!PAGS[id].regalo||p.precio));
const desdeDe=id=>{const v=prods(id).map(p=>p.precio).filter(Boolean);return v.length?Math.min(...v):0};
const fotoPag=id=>{const g=PAGS[id];if(g.img)return g.img();const r=(g.rep&&porSlug(g.rep))||prods(id).find(p=>p.precio)||prods(id)[0];return r?fotoDe(r):"isotipo.svg"};
const subsCon=g=>g.subs.filter(s=>PAGS[s]&&prods(s).length);

/* ---------- Menú: desplegable (computador) y lateral (celular), dentro de la barra de arriba ---------- */
let menuListo=false;
function armarMenu(){
  if(menuListo)return;menuListo=true;armarPaginas();
  const top=document.getElementById("top"),gs=GRUPOS.filter(g=>!g.oculto&&subsCon(g).length);
  top.insertAdjacentHTML("afterbegin",`<button type="button" class="mg-hamb" id="mgHamb" aria-label="Abrir menú" aria-expanded="false" aria-controls="mgCajon">☰</button>`);
  top.insertAdjacentHTML("beforeend",`<nav class="mg-menu" aria-label="Categorías"><div class="mg-fila">`+
    gs.map((g,i)=>{const ss=subsCon(g),todo=i===gs.filter(x=>x.cls).length?`<div class="mg-grupo"><a href="#c/todo">Todo</a></div>`:"";
    if(ss.length===1&&!g.frase)return todo+`<div class="mg-grupo${g.cls?" "+g.cls:""}" data-g="${g.id}"><a href="#c/${ss[0]}">${g.ico} ${esc(g.nom)}</a></div>`;
    const ver=!PAGS[g.id]?"":g.ayuda?`<a class="mg-ver" href="#c/${g.id}">Ver todas las ideas →</a>`:`<a class="mg-ver" href="#c/${g.id}">Ver todo ${esc(g.nom)} →</a>`;
    return todo+`<div class="mg-grupo" data-g="${g.id}"><button type="button" aria-expanded="false">${g.ico} ${esc(g.nom)}</button>
      <div class="mg-panel"><div class="mg-panel-in"><div class="mg-lista">${ss.map(s=>`<a href="#c/${s}"><b>${PAGS[s].ico} ${esc(PAGS[s].corto||PAGS[s].nom)}</b><small>${prods(s).length}${desdeDe(s)?" · desde "+clp(desdeDe(s)):""}</small></a>`).join("")}</div>${ver}
      <a class="mg-foto" href="#c/${ss[0]}"><img src="${esc(fotoPag(ss[0]))}" alt="" loading="lazy"><span>${esc(g.frase||PAGS[ss[0]].frase)}</span></a></div></div></div>`}).join("")+`</div></nav>`);
  document.body.insertAdjacentHTML("beforeend",`<div class="mg-fondo" id="mgFondo" hidden></div><aside class="mg-cajon" id="mgCajon" aria-label="Menú" hidden><div class="mg-cajon-top"><b>Categorías</b><button type="button" id="mgX" aria-label="Cerrar menú">✕</button></div>
    `+gs.map((g,i)=>{const ss=subsCon(g),ini=i===gs.filter(x=>x.cls).length?`<a class="mg-solo" href="#">🏠 Inicio</a><a class="mg-solo" href="#c/todo">🧩 Todo el catálogo</a>`:"";
    if(ss.length===1&&!g.frase)return ini+`<a class="mg-solo${g.cls?" "+g.cls:""}" href="#c/${ss[0]}">${g.ico} ${esc(g.nom)}</a>`;
    return ini+`<details data-g="${g.id}"><summary>${g.ico} ${esc(g.nom)}</summary><div class="mg-sub">${ss.map(s=>`<a href="#c/${s}">${esc(PAGS[s].corto||PAGS[s].nom)}<small>${prods(s).length}</small></a>`).join("")}${PAGS[g.id]?`<a class="mg-sub-ver" href="#c/${g.id}">${g.ayuda?"Ver todas las ideas":"Ver todo "+esc(g.nom)}</a>`:""}</div></details>`}).join("")+`</aside>`);
  top.querySelectorAll(".mg-grupo").forEach(gr=>{const b=gr.querySelector("button");if(!b)return;
    const abrir=v=>{if(v)gr.querySelector(".mg-panel").style.top=(gr.offsetTop+gr.offsetHeight)+"px";if(v)top.querySelectorAll(".mg-grupo.abierto").forEach(x=>{if(x!==gr){x.classList.remove("abierto");x.querySelector("button").setAttribute("aria-expanded",false)}});gr.classList.toggle("abierto",v);b.setAttribute("aria-expanded",v)};
    let t;gr.addEventListener("mouseenter",()=>{clearTimeout(t);abrir(true)});gr.addEventListener("mouseleave",()=>{t=setTimeout(()=>abrir(false),150)});
    b.addEventListener("click",()=>abrir(!gr.classList.contains("abierto")))});
  document.getElementById("mgHamb").onclick=()=>cajonMenu(true);
  document.getElementById("mgX").onclick=()=>cajonMenu(false);
  document.getElementById("mgFondo").onclick=()=>cajonMenu(false);
  addEventListener("keydown",e=>{if(e.key==="Escape")cerrarMenus()});
  addEventListener("hashchange",cerrarMenus);
  /* Buscar desde una página de categoría: vuelve a la vista del catálogo, que muestra los resultados. */
  document.getElementById("buscar").addEventListener("input",()=>{if(location.hash.startsWith("#c/"))location.hash=""});
}
function cajonMenu(v){document.getElementById("mgCajon").hidden=!v;document.getElementById("mgFondo").hidden=!v;document.getElementById("mgHamb").setAttribute("aria-expanded",v);document.body.style.overflow=v?"hidden":""}
function cerrarMenus(){document.querySelectorAll(".mg-grupo.abierto").forEach(x=>{x.classList.remove("abierto");const b=x.querySelector("button");if(b)b.setAttribute("aria-expanded",false)});if(document.getElementById("mgCajon"))cajonMenu(false)}
function marcarMenu(id){const g=id&&grupoDePag(id);document.querySelectorAll(".mg-grupo").forEach(x=>x.classList.toggle("activo",!!g&&x.dataset.g===g.id))}

/* Cuenta regresiva real hasta el corte de Navidad (URGENCIA), dentro del aviso de arriba. */
(()=>{const u=document.getElementById("urgencia");if(!u||typeof URGENCIA==="undefined")return;const fin=new Date(URGENCIA.hasta+"T23:59:59-03:00");
  const pinta=()=>{const ms=fin-new Date();let r=u.querySelector(".h-reloj");if(ms<=0){if(r)r.remove();return}
    if(!r){r=document.createElement("span");r.className="h-reloj";u.append(" ",r)}const d=Math.floor(ms/864e5),h=Math.floor(ms/36e5)%24,m=Math.floor(ms/6e4)%60;
    r.innerHTML=`<span>${d} d</span><span>${String(h).padStart(2,"0")} h</span><span>${String(m).padStart(2,"0")} min</span>`};
  /* app.js escribe el texto del aviso después; por eso se agrega un rato más tarde y se repasa cada 30 s. */
  setTimeout(pinta,1200);setInterval(pinta,30000)})();

const ENVIO_TXT=`🚚 Envío gratis a domicilio: <b>Santiago desde ${clp(GRATIS_DESDE)}</b> · <b>todo Chile desde ${clp(GRATIS_CHILE)}</b>`;
const GARANTIAS=`<div class="h-gar"><i>🧩</i><b>Piezas completas</b><span>Siempre van piezas de más. Y si en 30 días te falta una, te la mandamos.</span></div>
  <div class="h-gar"><i>🚚</i><b>Envío gratis</b><span>A domicilio en Santiago desde ${clp(GRATIS_DESDE)} y en todo Chile desde ${clp(GRATIS_CHILE)}.</span></div>
  <div class="h-gar"><i>📦</i><b>Seguimiento</b><span>Te mandamos el número apenas sale tu pedido.</span></div>
  <div class="h-gar"><i>💬</i><b>Te ayudamos a armarlo</b><span>Si te trabas, nos escribes por WhatsApp y te guiamos.</span></div>`;
/* Clientes: las fotos reales que hay hoy. Entre comillas solo lo que dijo un cliente. */
const CLIENTES={regalo:[["landing/colo-colo/cliente1.jpg","Ya en la pared de un Albo"],["landing/colo-colo/real.jpg","Así queda armado, de verdad"]],
  propio:[["landing/colo-colo/cliente2.jpg","«Muy entretenido, y eso que soy malo para las manualidades»"],["landing/colo-colo/real.jpg","Así queda armado, de verdad"]]};
const pintaClientes=k=>CLIENTES[k].map(([f,t])=>`<figure class="h-hist"><img src="${f}" alt="" loading="lazy"><figcaption>${esc(t)}</figcaption></figure>`).join("")
  +(FINAL?"":[1,2,3].map(()=>`<div class="h-hist h-falta">[Video o foto de cliente, con permiso]</div>`).join(""));

function vistaInicio(){
  armarMenu();marcarMenu(null);
  modo("en-catalogo");document.body.classList.add("en-inicio");document.getElementById("cab").style.display="none";
  const mv=masVendidos(),rep=c=>visibles().find(p=>p.cat===c&&p.precio),cc=porSlug("colo-colo");
  const nuevosT=visibles().filter(p=>p.precio&&/nuevo|lanzamiento/i.test(p.etq||"")&&!esEsc(p)),nuevos=[],vistas=new Set();
  nuevosT.forEach(p=>{if(!vistas.has(p.cat)){vistas.add(p.cat);nuevos.push(p)}});nuevosT.forEach(p=>{if(nuevos.length<8&&!nuevos.includes(p))nuevos.push(p)});
  const tiles=[...new Set(GRUPOS.filter(g=>!g.oculto&&!g.ayuda&&g.id!=="14f"&&g.id!=="verano"&&subsCon(g).length).flatMap(g=>g.id==="futbol"?["escudos-chilenos","escudos-internacionales","camisetas"]:PAGS[g.id]?[g.id]:[subsCon(g)[0]]))].filter(id=>PAGS[id]&&prods(id).length)
    .map(id=>{const d=desdeDe(id);return `<a class="h-cat" href="#c/${id}"><div class="h-cat-ft"><img src="${esc(fotoPag(id))}" alt="" loading="lazy"></div><div class="h-cat-tx"><b>${PAGS[id].ico} ${esc(PAGS[id].nom)}</b><small>${esc(PAGS[id].frase)}</small>${d?`<span>Desde ${clp(d)}</span>`:""}</div></a>`}).join("");
  const ce=comboFila(),so=solaFila(),cams=cc?parCam(cc):[];
  const collage=["Escudos de fútbol","Música","Figuras 3D mini","Figuras 2D"].map(rep).filter(Boolean);
  const temporadaRegalo=new Date()<=new Date("2026-12-25T23:59:59");
  document.getElementById("vista").innerHTML=`
  <div class="h-envio">${ENVIO_TXT}</div>
  <section class="h-hero"><div class="h-wrap h-hero-in">
    <div class="h-hero-tx">
      <h1>Arma lo que amas.</h1>
      <p class="h-rota" aria-live="polite"><span id="hRota">Tu equipo, en tu pared.</span></p>
      <p class="h-bajada">Escudos de fútbol, cuadros de música, figuras de tus personajes, camisetas con tu nombre y hasta tu mascota, en mini bloques. Te llega la caja, lo armas en una tarde y te queda para siempre.</p>
      <div class="h-btns"><a class="h-btn oro" href="#categorias" data-bajar="categorias">Elige el tuyo ↓</a><a class="h-btn borde" href="#c/regalo-papa" data-bajar="regalo">🎁 Regalos</a></div>
      <div class="h-prueba">⭐ <b>${PEDIDOS} pedidos</b> · despachamos a <b>todo Chile</b></div>
    </div>
    <figure class="h-hero-foto" id="hFoto"><figcaption><a id="hLink" href="#p/colo-colo"><span id="hCap">Escudo de Colo-Colo</span> →</a></figcaption><div class="h-puntos" id="hPuntos" aria-hidden="true"></div></figure>
  </div></section>
  <div class="h-sellos"><div class="h-wrap">
    <div><i>🧩</i><span><b>Siempre van piezas de más.</b> Y si te falta una, te la mandamos.</span></div>
    <div><i>🚚</i><span><b>Con número de seguimiento.</b> Santiago 1 a 3 días hábiles.</span></div>
    <div><i>💬</i><span><b>Te atendemos Javi y Caro</b> por WhatsApp, de persona a persona.</span></div>
  </div></div>
  <section class="h-bloque" id="categorias"><div class="h-wrap">
    <h2 class="h-t">¿Qué quieres armar?</h2><p class="h-sub">Toca una categoría para ver todo lo que hay.</p>
    <div class="h-cinta" id="hCinta">${tiles}${tiles}</div>
  </div></section>
  ${mv.length?`<section class="h-bloque h-pt0"><div class="h-wrap"><h2 class="h-t">🔥 Los más vendidos</h2><p class="h-sub">Los que más se están llevando, en oferta.</p><div class="grilla">${mv.map(tarjeta).join("")}</div></div></section>`:""}
  ${nuevos.length?`<section class="h-bloque h-pt0"><div class="h-wrap"><h2 class="h-t">✨ Lo nuevo</h2><p class="h-sub">Lo último que salió del taller: no todo es fútbol.</p><div class="grilla">${nuevos.slice(0,8).map(tarjeta).join("")}</div></div></section>`:""}
  ${cc&&cams.length?`<section class="h-bloque h-osc"><div class="h-wrap h-pack">
    <div class="h-pack-fotos"><img src="${esc(fotoDe(cc))}" alt="Escudo de Colo-Colo">${cams.map((s,i)=>`<img src="${s}" alt="Camiseta de Colo-Colo ${i?"HIJO 10":"PAPA 1"}" loading="lazy">`).join("")}</div>
    <div><span class="h-tag">🔥 Oferta para hinchas</span><h2 class="h-t">Tu escudo + camisetas de tu equipo</h2>
      <p class="h-sub">Arma el escudo y súmale camisetas en mini bloques con el nombre y el número que quieras: el tuyo, el de tu hijo o el de tu pareja.</p>
      <ul><li>Camisetas con los colores de tu club</li>${ce&&so&&ce.precio<so.precio?`<li>Con tu escudo, cada camiseta sale desde ${clp(ce.precio)} (sola, ${clp(so.precio)})</li>`:""}${PROP.camRegaloCada?`<li>Con ${PROP.camRegaloCada} camisetas, la ${PROP.camRegaloCada+1}.ª va de regalo 🎁</li>`:""}</ul>
      <a class="h-btn oro" href="#p/colo-colo">Ver el pack de Colo-Colo</a></div>
  </div></section>`:""}
  <section class="h-bloque" id="regalo"><div class="h-wrap">
    <h2 class="h-t">¿Buscas regalo? Te ayudamos a elegir</h2><p class="h-sub">${navidadVigente()?`🎄 Pide hasta el ${URGENCIA.dia} y llega antes de Navidad. ${URGENCIA.fueraTxt}. `:""}Te lo mandamos directo a quien lo recibe.</p>
    <div class="h-regalo"><div><h3>¿Para quién es?</h3><div class="h-pills">${PERSONAS.map(([id,ico,,corto])=>`<a class="h-pill" href="#c/${id}">${ico} ${corto}</a>`).join("")}</div></div>
      <div><h3>¿Cuánto quieres gastar?</h3><div class="h-pills">${TRAMOS.map(([id,nom])=>`<a class="h-pill" href="#c/${id}">${nom}</a>`).join("")}</div></div></div>
  </div></section>
  <section class="h-bloque h-suave"><div class="h-wrap">
    <h2 class="h-t">Así de fácil</h2><p class="h-sub">Una tarde de panorama: solo, en familia o con amigos.</p>
    <div class="h-pasos">
      <div class="h-paso"><div class="h-collage">${collage.map(p=>`<img src="${esc(fotoDe(p))}" alt="${esc(p.nombre)}" loading="lazy">`).join("")}</div><div><b>Eliges tu diseño</b><p>Lo pides aquí y lo confirmas con nosotros por WhatsApp.</p></div></div>
      <div class="h-paso"><img src="landing/colo-colo/caja.jpg" alt="La caja abierta con las piezas por color" loading="lazy"><div><b>Te llega la caja</b><p>Piezas separadas por color, grilla de armado y piezas de más.</p></div></div>
      <div class="h-paso"><img src="landing/colo-colo/armando.jpg" alt="Armando el escudo" loading="lazy"><div><b>Lo armas y lo cuelgas</b><p>Fila por fila, y el gancho lo armas con las mismas piezas.</p></div></div>
    </div>
    <div class="h-nota">Si sabes seguir colores, lo armas. Y si te trabas, nos escribes y te ayudamos.</div>
  </div></section>
  <section class="h-bloque h-osc"><div class="h-wrap">
    <h2 class="h-t">Para regalar… o para regalonearte</h2><p class="h-sub">Fotos de clientes reales.</p>
    <div class="h-filtro" role="group" aria-label="Elegir fila"><button type="button" aria-pressed="${temporadaRegalo}" data-hist="regalo">🎁 Lo regalaron</button><button type="button" aria-pressed="${!temporadaRegalo}" data-hist="propio">🏠 Se lo autorregalaron</button></div>
    <div class="h-historias" id="hHist">${pintaClientes(temporadaRegalo?"regalo":"propio")}</div>
  </div></section>
  <section class="h-bloque"><div class="h-wrap"><h2 class="h-t">Nuestras garantías</h2><p class="h-sub">Para que compres tranquilo.</p><div class="h-garantias">${GARANTIAS}</div></div></section>
  <section class="h-bloque h-pt0"><div class="h-wrap h-quienes${FINAL?" sin-foto":""}">
    ${FINAL?"":`<div class="h-falta-foto">[Aquí va una foto real de Javi y Caro armando o empacando]</div>`}
    <div><h2 class="h-t">Somos Javi y Caro</h2><p>Diseñamos cada escudo pieza por pieza, lo empacamos nosotros y te atendemos por WhatsApp, de persona a persona.</p>
    <p><a href="${INSTAGRAM}" target="_blank" rel="noopener" class="h-link">Míranos en Instagram @aureo.cl →</a></p></div>
  </div></section>
  <section class="h-bloque h-pt0"><div class="h-wrap"><div class="h-pedido">
    <div><h2 class="h-t">¿No está tu equipo, tu banda o tu personaje?</h2><p>Lo diseñamos para ti. Nos mandas la imagen, te decimos si se puede y te damos el precio.</p></div>
    <a class="h-btn wa" target="_blank" rel="noopener" href="${waLink("Hola Áureo! Quiero un diseño a pedido de: ")}">Pedir el mío por WhatsApp</a>
  </div></div></section>
  <section class="h-bloque h-pt0 h-faq"><div class="h-wrap">
    <h2 class="h-t">Preguntas</h2>
    <details open><summary>¿Viene armado?</summary><p>No: lo armas tú, esa es la gracia. Llega con todo lo necesario, incluida la grilla de armado.</p></details>
    <details><summary>¿Es difícil?</summary><p>Si sabes seguir colores, lo armas. La grilla va fila por fila, y si te trabas te ayudamos por WhatsApp.</p></details>
    <details><summary>¿Cuánto demora en llegar?</summary><p>Santiago 1 a 3 días hábiles. Regiones de Valparaíso a Biobío 2 a 4, norte y sur 3 a 6, Aysén y Magallanes 5 a 10. Siempre con número de seguimiento.</p></details>
    <details><summary>¿Cómo pago?</summary><p>Por transferencia. Haces tu pedido aquí, lo confirmamos contigo por WhatsApp y ahí transfieres.</p></details>
    <details><summary>¿Se puede mandar de regalo?</summary><p>Sí, directo a quien lo recibe. Márcalo al completar tus datos.</p></details>
    <p style="text-align:center;margin-top:36px"><a class="h-btn oro" href="#c/todo">Ver todo el catálogo →</a></p>
  </div></section>
  <footer><a class="avisame" target="_blank" href="${waLink("Hola Áureo! Quiero que me avisen cuando lancen escudos y figuras nuevas.")}">🔔 Avísame de los lanzamientos</a><br><br>Precios en pesos chilenos · Pago por transferencia, coordinado por WhatsApp.</footer>`;
  const V=document.getElementById("vista");
  V.querySelectorAll("[data-bajar]").forEach(a=>a.onclick=e=>{e.preventDefault();document.getElementById(a.dataset.bajar).scrollIntoView({behavior:"smooth"})});
  V.querySelectorAll("[data-hist]").forEach(b=>b.onclick=()=>{V.querySelectorAll("[data-hist]").forEach(x=>x.setAttribute("aria-pressed",x===b));document.getElementById("hHist").innerHTML=pintaClientes(b.dataset.hist)});
  /* Portada: fotos de distintas líneas que van cambiando. */
  const L=[[{nombre:"Escudo de Colo-Colo",slug:"colo-colo"},"landing/colo-colo/pared.jpg","Tu equipo, en tu pared."],
    [rep("Música"),null,"Tu disco favorito, en tu pared."],
    [rep("Figuras 3D mini"),null,"Tus personajes, en tu repisa."],
    [cc&&cams.length?{nombre:"Camiseta con tu nombre",slug:"colo-colo"}:null,cams[0],"Tu nombre y tu número, en bloques."],
    [visibles().find(p=>esMascota(p)&&fotoDe(p)),null,"Tu mascota, en píxel."],
    [rep("Figuras 2D"),null,"Tu cuadro favorito, armado por ti."],
    [rep("Básquetbol"),null,"Tu equipo de la NBA, también."]].filter(([p])=>p).map(([p,src,frase])=>({p,src:src||fotoDe(p),frase}));
  const fig=document.getElementById("hFoto");
  L.forEach((s,i)=>{const im=new Image();im.src=s.src;im.alt=s.p.nombre;if(i)im.loading="lazy";else im.className="on";im.onerror=()=>im.remove();fig.insertBefore(im,fig.firstChild)});
  document.getElementById("hPuntos").innerHTML=L.map((_,i)=>`<i class="${i?"":"on"}"></i>`).join("");
  restaurar();animarInicio(L);
}

/* Página de cada categoría (#c/<id>), también «Todo el catálogo» y los resultados del buscador. */
let ordenCat="destacados",dimCat="";
const posTema=t=>{const i=TEMAS_ORDEN.indexOf(t);return t==="Otros"?999:i<0?500:i};
const idTema=t=>TEMA_ID[t]||"";
/* «¿No sabes qué elegir?» (Áureo, 2-dic-2026): primero para quién y cuánto (el que regala), después 3D/2D y lo que más se llevan. */
function vistaElegir(){
  armarMenu();cat="elegir";modo("en-catalogo");document.getElementById("cab").style.display="none";marcarMenu("elegir");
  const caja=(href,ico,t,s)=>`<a class="el-op" href="${href}"><i>${ico}</i><b>${esc(t)}</b>${s?`<small>${esc(s)}</small>`:""}</a>`;
  const tipo=(id,dim,txt)=>{const n=prods(id).length,f=prods(id).find(p=>/goku|pikachu|mario|stitch/i.test(p.nombre))||prods(id)[0];
    return `<a class="h-cat el-tipo" href="#c/${id}"><div class="h-cat-ft"><img src="${esc(f?fotoDe(f):"isotipo.svg")}" alt="" loading="lazy"><span class="dim dim-${dim.toLowerCase()}">${dim}</span></div><div class="h-cat-tx"><b>Figuras ${dim}</b><small>${txt}</small><span>${n} figuras${desdeDe(id)?" · desde "+clp(desdeDe(id)):""}</span></div></a>`};
  const mv=masVendidos(),nuevos=recientes(visibles().filter(p=>!mv.includes(p)),8),top=[...mv,...nuevos].slice(0,8);
  document.getElementById("vista").innerHTML=`<div class="h-envio">${ENVIO_TXT}</div>
  <div class="pc-top"><div class="h-wrap pc-top-in"><div><div class="pc-migas"><a href="#">Inicio</a> › ¿No sabes qué elegir?</div>
    <h1>💡 ¿No sabes qué elegir?</h1><p>Te ayudamos. Y si es regalo, se lo mandamos directo a quien lo recibe.</p></div></div></div>
  <section class="h-bloque h-pt0"><div class="h-wrap">
    <h2 class="pc-sec-t el-t">🎁 ¿Para quién es?</h2><div class="el-ops">${PERSONAS.map(([id,ico,,corto])=>caja("#c/"+id,ico,corto,prods(id).length+" ideas")).join("")}${caja("#c/todo","🙋","Para mí","Mira todo")}</div>
    <h2 class="pc-sec-t el-t">💸 ¿Cuánto quieres gastar?</h2><div class="el-ops el-tramos">${TRAMOS.map(([id,nom])=>caja("#c/"+id,"",nom,prods(id).length+" ideas")).join("")}</div>
    <h2 class="pc-sec-t el-t">🧩 Mira por tipo de figura</h2><div class="el-tipos">${tipo("figuras-3d","3D","De pie, para la repisa o el escritorio")}${tipo("figuras-2d","2D","Planas, como cuadro para colgar")}</div>
    <div class="pc-sec"><h2 class="pc-sec-t">⭐ Lo que más se llevan</h2><a class="pc-sec-ver" href="#c/todo">Ver todo el catálogo →</a></div>
    <div class="grilla">${top.map(tarjeta).join("")}</div>
    <div class="h-garantias pc-gar">${GARANTIAS}</div>
  </div></section>
  <footer><a class="avisame" target="_blank" href="${waLink("Hola Áureo! Quiero que me avisen cuando lancen escudos y figuras nuevas.")}">🔔 Avísame de los lanzamientos</a><br><br>Precios en pesos chilenos · Pago por transferencia, coordinado por WhatsApp.</footer>`;
  window.scrollTo({top:0,behavior:"instant"});transiciones();
}
/* Buscador: junto a cada escudo de fútbol, la camiseta con tu nombre de ese equipo (Áureo, 9-dic-2026: «cuando escriba Colo Colo,
   que al lado salga la opción de las camisetas personalizadas»). Con la foto de la camiseta del club si la hay (CAM_PAR); si no, la genérica.
   Con más de 4 escudos en los resultados (ej. «escudo») va UNA tarjeta de camiseta tras el primero, para no duplicar la página. */
function tarjetaCamClub(e){const s=solaFila();if(!s)return"";const f=e?parCam(e)[0]:"",eq=e?(NOMBRE_VARIANTES[e.slug]||e.nombre).replace(/ \(.*\)$/,""):"";
  let h=tarjeta(s).replace('<article class="card"','<article class="card card-cam"').replace(/<div class="nombre">.*?<\/div>/,`<div class="nombre">Camiseta ${eq?"de "+esc(eq):"de tu equipo"} con tu nombre</div>`);
  return f?h.replace(/src="[^"]*"/,`src="${esc(f)}"`):h}
function conCamisetas(L){const s=solaFila(),E=L.filter(esEscudo);if(!s||!E.length||L.some(p=>p.slug===s.slug))return L.map(tarjeta).join("");
  const uno=E.length>4;let puesta=false;
  return L.map(p=>{let h=tarjeta(p);if(esEscudo(p)&&(!uno||!puesta)){h+=tarjetaCamClub(uno?null:p);puesta=true}return h}).join("")}
function ordenar(L){const nuevo=p=>/nuevo|lanzamiento/i.test(p.etq||"")?0:1,mv=typeof MAS_VENDIDOS!=="undefined"?MAS_VENDIDOS:[];
  if(ordenCat==="menor")return[...L].sort((a,b)=>(a.precio||1e9)-(b.precio||1e9));
  if(ordenCat==="mayor")return[...L].sort((a,b)=>(b.precio||0)-(a.precio||0));
  if(ordenCat==="az")return[...L].sort((a,b)=>a.nombre.localeCompare(b.nombre,"es"));
  if(ordenCat==="nuevo")return[...L].reverse().sort((a,b)=>nuevo(a)-nuevo(b));
  const fijo=PAGS[cat]&&PAGS[cat].orden;if(fijo)return[...L].sort((a,b)=>fijo.indexOf(a.slug)-fijo.indexOf(b.slug));
  const cp=p=>(typeof CAM_PRIMERO!=="undefined"?CAM_PRIMERO.indexOf(p.slug)+1:0)||99;
  return[...L].sort((a,b)=>((mv.indexOf(a.slug)+1||99)-(mv.indexOf(b.slug)+1||99))||(cp(a)-cp(b))||((b.antes>b.precio)-(a.antes>a.precio)))}
function vistaCategoria(id){
  armarMenu();
  if(id==="regalos")id="elegir"; /* links viejos */
  const q=document.getElementById("buscar").value.trim();let pg=PAGS[id],L;
  if(id==="elegir"&&pg)return vistaElegir();
  if(id==="buscar"){pg={nom:`Resultados para «${q}»`,ico:"🔎",frase:"Lo que encontramos en el catálogo."};L=visibles().filter(p=>coincide(p.nombre+" "+p.cat+" "+(p.tema||"")+" "+textoVar(p),q))}
  else if(!pg){location.hash="";return}else L=prods(id);
  const of=embOferta();if(of)L=L.filter(embVende);   /* catálogo en modo oferta (embudo, paso 3): solo escudos */
  if(cat!==id){ordenCat="destacados";dimCat=""}cat=id;
  modo("en-catalogo");document.getElementById("cab").style.display="none";marcarMenu(id==="buscar"||id==="todo"?null:id);
  const g=id==="buscar"||id==="todo"?null:grupoDePag(id),herm=g?subsCon(g).filter(s=>!of||/^escudos-/.test(s)):[],esGrupo=!!g&&g.id===id&&(g.subs.length>1||g.carpeta);
  const migas=`<a href="#">Inicio</a> › `+(!g||(g.subs.length===1&&!g.carpeta)?esc(pg.nom):g.id===id?esc(g.nom):`${PAGS[g.id]?`<a href="#c/${g.id}">${esc(g.nom)}</a>`:esc(g.nom)} › ${esc(pg.nom)}`);
  const chips=id==="todo"?GRUPOS.filter(x=>subsCon(x).length&&!x.ayuda&&!x.oculto).map(x=>`<a class="h-chip" href="#c/${PAGS[x.id]&&(x.subs.length>1||x.carpeta)?x.id:subsCon(x)[0]}">${x.ico} ${esc(x.nom)}</a>`).join("")
    :(herm.length>1||(g&&g.carpeta))?(PAGS[g.id]&&!g.ayuda&&!of?`<a class="h-chip" href="#c/${g.id}" aria-current="${esGrupo}">Todo ${esc(g.nom)}</a>`:"")+herm.map(s=>`<a class="h-chip" href="#c/${s}" aria-current="${s===id}">${esc(PAGS[s].corto||PAGS[s].nom)}</a>`).join(""):"";
  /* Sello 2D/3D explicado + filtro 3D/2D en cada serie que tenga de los dos (Áureo, 2-dic-2026) */
  const figs=L.filter(esFigura),n3=figs.filter(esFig3).length,n2=figs.length-n3,conFiltro=!!pg.tema&&n3>0&&n2>0;
  if(!conFiltro)dimCat="";
  const leyenda=figs.length&&!(esGrupo&&g.carpeta)?`<div class="pc-leyenda"><span><span class="dim dim-3d">3D</span> Figura de pie, para la repisa</span><span><span class="dim dim-2d">2D</span> Plana, como cuadro para colgar</span></div>`:"";
  const filtro=conFiltro?`<div class="h-chips pc-dim">${[["","Todas",figs.length],["3D","3D",n3],["2D","2D",n2]].map(([v,t,n])=>`<button type="button" class="h-chip" data-dim="${v}" aria-current="${dimCat===v}">${t} (${n})</button>`).join("")}</div>`:"";
  const lista=ordenar(dimCat?L.filter(p=>!esFigura(p)||dimension(p)===dimCat):L),d=id==="buscar"||of?0:desdeDe(id);
  const enGrilla=M=>`<div class="grilla">${M.map(tarjeta).join("")}</div>`;
  const cuerpo=pg.secciones?pg.secciones.map(([t,s,f])=>{const M=lista.filter(f);if(!M.length)return"";const muchos=s&&M.length>8;
      return `<div class="pc-sec"><h2 class="pc-sec-t">${esc(t)} <small>(${M.length})</small></h2>${s?`<a class="pc-sec-ver" href="#c/${s}">Ver todos →</a>`:""}</div>${enGrilla(muchos?M.slice(0,8):M)}${muchos?`<a class="pc-ver-mas" href="#c/${s}">Ver los ${M.length} ${esc(PAGS[s].nom.toLowerCase())} →</a>`:""}`}).join("")
    :pg.porTema?(()=>{const T=[...new Set(lista.map(temaDe))].sort((a,b)=>posTema(a)-posTema(b));
      return T.map(t=>{const M=lista.filter(p=>temaDe(p)===t),tid=idTema(t);return `<div class="pc-sec"><h2 class="pc-sec-t">${TEMAS_ICO[t]||"🎬"} ${esc(t)} <small>(${M.length})</small></h2>${tid?`<a class="pc-sec-ver" href="#c/${tid}">Ver todo ${esc(t)} →</a>`:""}</div>${enGrilla(M)}`}).join("")})()
    :id==="buscar"?`<div class="grilla">${conCamisetas(lista)}</div>`:enGrilla(lista);
  document.getElementById("vista").innerHTML=`<div class="h-envio">${ENVIO_TXT}</div>
  <div class="pc-top${id==="14f"?" m14":id==="verano"?" ver":""}"><div class="h-wrap pc-top-in"><div><div class="pc-migas">${migas}</div>
    <h1${pg.literal?` class="literal"`:""}>${pg.ico} ${esc(pg.nom)}</h1><p>${esc(pg.frase||"")}</p><span class="pc-cuenta">${esGrupo&&g.carpeta?`${herm.length} ${herm.length===1?"colección":"colecciones"}`:`${L.length} ${L.length===1?"producto":"productos"}`}${d?" · desde "+clp(d):""}</span></div>
    ${id==="buscar"?"":id==="verano"?`<div class="ver-arte"><img class="ver-q" src="inicio/verano/quitasol.svg" alt=""><img class="ver-s" src="inicio/verano/sandia.webp" alt="Sandía en mini bloques"></div>`:`<img src="${esc(fotoPag(id))}" alt="">`}</div></div>
  <section class="h-bloque h-pt0"><div class="h-wrap">
    <div class="pc-barra"><div class="h-chips">${chips}</div>
      <label class="pc-orden"${esGrupo&&g.carpeta?` style="display:none"`:""}>Ordenar <select id="pcOrden"><option value="destacados">Destacados</option><option value="menor">Menor precio</option><option value="mayor">Mayor precio</option><option value="nuevo">Lo nuevo</option><option value="az">De la A a la Z</option></select></label></div>
    ${esGrupo&&g.carpeta?`<div class="pc-temas">${herm.map(s=>{const d=desdeDe(s);return `<a class="h-cat" href="#c/${s}"><div class="h-cat-ft"><img src="${esc(fotoPag(s))}" alt="" loading="lazy"></div><div class="h-cat-tx"><b>${PAGS[s].ico} ${esc(PAGS[s].nom)}</b><small>${prods(s).length} ${prods(s).length===1?"producto":"productos"}</small>${d?`<span>Desde ${clp(d)}</span>`:""}</div></a>`}).join("")}</div>`:lista.length?f3Aviso(id)+filtro+leyenda+cuerpo:`<div class="a-pedido"><p class="serif" style="font-size:26px;margin:0">¿No está «${esc(q)}»?</p><p>Lo diseñamos a pedido: nos mandas la imagen, te decimos si se puede y te damos el precio.</p><a class="btn-grande wa" style="display:flex;align-items:center;justify-content:center;text-decoration:none" target="_blank" rel="noopener" href="${waLink("Hola Áureo! Quiero un diseño a pedido de: "+q)}">Pedir el mío por WhatsApp</a><p class="sin-res">${id==="buscar"?`Revisa cómo lo escribiste o prueba con otra palabra (equipo, personaje, «camiseta», «escudo»). `:""}<a href="#c/todo">Ver todo el catálogo</a> · <a href="/inicio/">Volver al inicio</a></p></div>`}
    ${lista.length?`<div class="h-pedido pc-pedido"><div><h2 class="h-t">¿No está el tuyo?</h2><p>Lo diseñamos para ti. Nos mandas la imagen, te decimos si se puede y te damos el precio.</p></div>
      <a class="h-btn wa" target="_blank" rel="noopener" href="${waLink("Hola Áureo! Quiero un diseño a pedido de: ")}">Pedir el mío por WhatsApp</a></div>`:""}
    <div class="h-garantias pc-gar">${GARANTIAS}</div>
  </div></section>
  <footer><a class="avisame" target="_blank" href="${waLink("Hola Áureo! Quiero que me avisen cuando lancen escudos y figuras nuevas.")}">🔔 Avísame de los lanzamientos</a><br><br>Precios en pesos chilenos · Pago por transferencia, coordinado por WhatsApp.</footer>`;
  const sel=document.getElementById("pcOrden");sel.value=ordenCat;sel.onchange=()=>{ordenCat=sel.value;vistaCategoria(id)};
  document.querySelectorAll(".pc-dim [data-dim]").forEach(b=>b.onclick=()=>{dimCat=b.dataset.dim;const y=scrollY;vistaCategoria(id);scrollTo({top:y,behavior:"instant"})});
  if(retorno&&retorno.cat===id)restaurar();else window.scrollTo({top:0,behavior:"instant"});
  transiciones();
}

let animId=0;
function animarInicio(L){
  const id=++animId,quieto=matchMedia("(prefers-reduced-motion: reduce)").matches;
  /* Portada: cambia de foto cada 3,8 s y la frase dorada cambia con ella. */
  const fig=document.getElementById("hFoto"),cap=document.getElementById("hCap"),lnk=document.getElementById("hLink"),txt=document.getElementById("hRota"),pts=document.getElementById("hPuntos");let k=0;
  const t=setInterval(()=>{if(id!==animId||!document.body.contains(fig)){clearInterval(t);return}if(document.hidden)return;
    const ims=[...fig.querySelectorAll("img")];if(ims.length<2)return;const n=(k+1)%L.length,im=ims.find(x=>x.alt===L[n].p.nombre);
    ims.forEach(x=>x.classList.remove("on"));if(im)im.classList.add("on");[...pts.children].forEach((x,i)=>x.classList.toggle("on",i===n));k=n;
    cap.textContent=L[k].p.nombre;lnk.href="#p/"+L[k].p.slug;txt.classList.add("sale");setTimeout(()=>{txt.textContent=L[k].frase;txt.classList.remove("sale")},300)},3800);
  transiciones();
  if(quieto)return;
  /* Categorías: avanzan solas; se detienen al pasar el mouse o al tocarlas y siguen a los 4 s. */
  const c=document.getElementById("hCinta");let pausa=0,x=0;
  ["pointerdown","wheel","touchstart","focusin"].forEach(e=>c.addEventListener(e,()=>{if(pausa!==Infinity)pausa=Date.now()+4000},{passive:true}));
  c.addEventListener("mouseenter",()=>pausa=Infinity);c.addEventListener("mouseleave",()=>pausa=Date.now()+800);
  (function paso(){if(id!==animId||!document.body.contains(c))return;if(Date.now()<pausa)x=c.scrollLeft;else{x+=0.5;const m=c.scrollWidth/2;if(x>=m)x-=m;c.scrollLeft=x}requestAnimationFrame(paso)})();
}
/* Transiciones suaves al bajar: cada bloque aparece cuando entra en pantalla (sin «reducir movimiento»). */
function transiciones(){
  if(matchMedia("(prefers-reduced-motion: reduce)").matches||!("IntersectionObserver" in window))return;
  const V=document.getElementById("vista");V.classList.add("h-anim");
  V.querySelectorAll(".h-bloque .h-t, .h-bloque .h-sub, .h-pack>*, .h-pedido, .h-quienes>*, .h-nota, .h-faq details").forEach(e=>e.classList.add("rv"));
  V.querySelectorAll(".h-bloque .grilla, .h-pasos, .h-garantias, .h-regalo, .h-historias, .h-sellos .h-wrap").forEach(e=>e.classList.add("rv-h"));
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}}),{rootMargin:"0px 0px -6% 0px"});
  V.querySelectorAll(".rv,.rv-h").forEach(e=>io.observe(e));
}

/* Oferta especial en rojo junto al escudo (Áureo, 21-nov-2026): el escudo + camisetas DEL MISMO EQUIPO (parCam en config.js).
   Parte en 2 camisetas y abajo se elige cuántas (1 a 5; con 5 va 1 de regalo, PROP.camRegaloCada). «Lo quiero con camisetas»
   agrega el escudo y deja esa cantidad elegida para el paso del pack. */
const PACK_N=2;let packN=PACK_N;
function ofertaCam(p){
  if(!tramosCombo())return"";
  const n=packN,R=PROP.camRegaloCada,cams=parCam(p).slice(0,Math.min(n,2)),eq=p.nombre.replace(/ \(.*\)$/,""),antes=p.precio+solasPrecio(n),ahora=p.precio+precioCams(n);
  return `<div class="oferta-cam"><div class="oc-tag">🔥 Oferta especial</div>
    <div class="oc-montaje">${img(p)}<span class="mas">+</span>${cams.length?cams.map(s=>`<img src="${s}" alt="Camiseta de ${esc(eq)} con nombre y número" loading="lazy">`).join(""):`<div class="oc-sin">👕<small>Con los colores de tu equipo</small></div>`}</div>
    <b class="oc-tit">Tu escudo + ${n} camiseta${n>1?"s":""} ${parCam(p).length?"de tu "+esc(eq):"de tu equipo"}${R&&n>=R?" + 1 de regalo 🎁":""}</b>
    <p>${n>1?"Cada una":"Con"} el nombre y el número que quieras. ${n>1?"Las":"La"} eliges en el paso siguiente.</p>
    <div class="oc-cuantas"><span>¿Cuántas camisetas?</span><div>${[1,2,3,4,5].map(k=>`<button class="${k===n?"sel":""}" data-pn="${k}">${R&&k===R?`${k}+1🎁`:k}</button>`).join("")}</div></div>
    <div class="oc-precio">${antes>ahora?`<s>${clp(antes)}</s>`:""}<b>${clp(ahora)}</b>${antes>ahora?`<span>Ahorras ${clp(antes-ahora)}</span>`:""}</div>
    <button class="btn-grande oc-btn" data-pack>Lo quiero con ${n>1?n+" camisetas":"1 camiseta"}</button></div>`;
}
/* Enciende los botones de la oferta (cantidad y «Lo quiero»); al cambiar la cantidad se redibuja solo el recuadro. */
function ofertaCamBotones(p,cant){
  const box=document.querySelector(".oferta-cam:not(.of-cam-talla)");if(!box)return;
  box.querySelectorAll("[data-pn]").forEach(b=>b.onclick=()=>{packN=+b.dataset.pn;box.outerHTML=ofertaCam(p);ofertaCamBotones(p,cant)});
  box.querySelector("[data-pack]").onclick=()=>{if(enEmbudo(p))carro=carro.filter(x=>x.s!==embS);   /* página 1: el escudo que dejó el embudo no se duplica */
    agregar(p.slug,cant(),true);camisetas=Array.from({length:packN},(_,i)=>camisetas[i]||{n:"",d:""});medir("OfertaAceptada",{oferta:"pack-ficha",camisetas:packN});fijarMeta();embApaga();paso=0;location.hash="#pedido"};
}
/* Volver al mismo lugar (Áureo, 23-nov-2026): al entrar a un producto desde el inicio o una categoría se guarda dónde ibas
   (scroll de la página y de cada franja); al volver atrás se deja todo igual. */
let retorno=null;
const lugar=()=>({cat,q:document.getElementById("buscar").value,y:window.scrollY,fr:[...document.querySelectorAll(".franja")].map(f=>f.scrollLeft)});
function restaurar(){const r=retorno;retorno=null;if(!r||r.cat!==cat||r.q!==document.getElementById("buscar").value)return;
  document.querySelectorAll(".franja").forEach((f,i)=>{if(r.fr[i]!=null)f.scrollLeft=r.fr[i]});
  window.scrollTo({top:r.y,behavior:"instant"});requestAnimationFrame(()=>window.scrollTo({top:r.y,behavior:"instant"}))}
/* Camisetas: el botón muestra el precio de pack (2 = $22.000…), no el unitario por la cantidad (3-dic-2026). */
/* Oferta 1 · 2 · 3 en la ficha de la camiseta personalizable Mediana/Grande/Gigante (Áureo, 18-dic-2026: «al seleccionar 2 o 3 se
   hagan los descuentos y que se marquen como oferta, como la oferta del escudo»). Foto: el ejemplo de 2 o 3 camisetas. */
function ofertaTalla(p,n){const t=tallaCam(p),u=p.precio,ahora=precioTallaN(t,n),antes=u*n,fotos={2:`fotos/pack-2-camisetas-personalizadas-${t}.jpg`,3:`fotos/pack-3-camisetas-personalizadas-${t}.jpg`};
  return `<div class="oferta-cam of-cam-talla"><div class="oc-tag">🔥 Oferta especial</div>
    ${n>1?`<div class="oc-montaje"><img class="oc-pack" src="${fotos[n]}" alt="${n} camisetas personalizables" loading="lazy"></div>`:""}
    <b class="oc-tit">${n>1?`Llévate ${n} camisetas ${esc(t[0].toUpperCase()+t.slice(1))}`:`1 camiseta ${esc(t[0].toUpperCase()+t.slice(1))}`}</b>
    <p>${n>1?"Cada una con el nombre y el número que quieras":"Con el nombre y el número que quieras"}: ${n>1?"los escribes":"lo escribes"} en el paso siguiente.</p>
    <div class="oc-cuantas"><span>¿Cuántas camisetas?</span><div>${[1,2,3].map(k=>`<button class="${k===n?"sel":""}" data-tn="${k}">${k}</button>`).join("")}</div></div>
    <div class="oc-cuantas-ofs">${[2,3].filter(k=>PRECIO_PACK_CAM[t+k]).map(k=>`<span>${k} por <b>${clp(PRECIO_PACK_CAM[t+k])}</b></span>`).join("")}</div>
    <div class="oc-precio">${antes>ahora?`<s>${clp(antes)}</s>`:""}<b>${clp(ahora)}</b>${antes>ahora?`<span>Ahorras ${clp(antes-ahora)}</span>`:""}</div>
    <button class="btn-grande oc-btn" data-tpack="${n}">Lo quiero con ${n>1?n+" camisetas":"1 camiseta"}</button></div>`}
function ofertaTallaBotones(p,set){const box=document.getElementById("ofTalla");if(!box)return;
  box.querySelectorAll("[data-tn]").forEach(b=>b.onclick=()=>set(+b.dataset.tn));
  box.querySelector("[data-tpack]").onclick=()=>{const n=+box.querySelector("[data-tpack]").dataset.tpack;agregar(p.slug,n,true);medir("OfertaAceptada",{oferta:"camisetas-"+tallaCam(p),camisetas:n});fijarMeta();embApaga();paso=0;location.hash="#pedido"}}
/* ---------- Embudo de escudos: una pantalla, una decisión (21 y 25-dic-2026) ----------
   Página 1 = la ficha de un escudo con precio, con el pedido vacío y sin modo equipo: un solo botón «Quiero mi escudo». De ahí:
   camisetas → oferta única (2.º escudo) → mini de regalo (solo si la ganó) → tus datos → pago. Las pantallas las dibuja pedido.js.
   EMB = estado del embudo en esta pestaña (sessionStorage «aureo-emb-st»; nunca datos personales), para que refrescar siga en el
   mismo paso: on, paso (etapa), n (cuántos escudos iguales eligió en la página 1), seg (el escudo que agregó la oferta única),
   meta (de la mini), mini, series, camReg, anim (ya vio la entrada de las camisetas), cat y k (catálogo en modo oferta, más abajo).
   Entrar al pedido por el carrito, el catálogo u otra ficha apaga el embudo (embApaga) y queda el pedido de siempre. */
let embS="";try{embS=sessionStorage.getItem("aureo-emb")||""}catch(e){}
let EMB={on:false};try{EMB=JSON.parse(sessionStorage.getItem("aureo-emb-st")||"null")||{on:false}}catch(e){EMB={on:false}}
let embVivo=false,embVista="";   /* embVivo: el estado ya está en memoria (no recién recargado) · embVista: última pantalla medida */
/* Abrir #pedido desde otra página (el carrito de la portada) no es venir del embudo; refrescar sí lo conserva. */
try{if(location.hash==="#pedido"&&performance.navigation&&performance.navigation.type===0)EMB.on=false}catch(e){}
const embGuardar=()=>{try{sessionStorage.setItem("aureo-emb-st",JSON.stringify(EMB))}catch(e){}};
function embApaga(){if(EMB.on||EMB.cat){EMB.on=false;EMB.cat=false;embGuardar()}}
/* Activo solo si el carro es exactamente lo que puso el embudo: su escudo (los que eligió) y, si dijo que sí, el de la oferta única. */
function embActivo(){if(!EMB.on||EQUIPO||!embS)return false;if(emb3D())return f3Cuadra();const c=s=>carro.filter(x=>x.s===s).reduce((a,x)=>a+x.c,0),seg=EMB.seg||"";
  return c(embS)===(EMB.n||1)+(seg===embS?1:0)&&(!seg||seg===embS||c(seg)===1)&&carro.length===(seg&&seg!==embS?2:1)}
function embQuitaSeg(){const s=EMB.seg;if(!s)return;const it=carro.find(x=>x.s===s);if(it){it.c-=1;if(it.c<1)carro=carro.filter(x=>x!==it)}EMB.seg="";guardar();embGuardar()}
const embPasos=gana=>["camisetas","segundo",...(gana?["regalo"]:[]),"entrega","pago"];
/* La meta de la mini parte siempre del escudo de la página 1 (igual que fijarMeta con el carro recién empezado). */
const embMeta=(p,n)=>Math.max(sumaRegalo(p)?p.precio*n:0,PROP.regaloMinProducto)+PROP.regaloMas;
const embTotal=(p,n)=>1+embPasos(!!PROP.barra&&camisetas.length>0&&(sumaRegalo(p)?p.precio*n:0)+precioCamsTot(camisetas.length)>=embMeta(p,n)).length;
/* Recién recargada la página: vuelve lo que no se guarda en otra parte. */
function embRecupera(){if(embVivo)return;embVivo=true;if(!EMB.on)return;
  if(EMB.mini!==undefined&&EMB.mini!==null)datos.miniSi=EMB.mini;if(EMB.series)datos.series=EMB.series;if(EMB.camReg)datos.camReg=EMB.camReg}
const embMismo=p=>{const g=grupoDe(p.slug);return embS===p.slug||!!(g&&g.some(([s])=>s===embS))};
const soloEmb=p=>{if(embActivo()&&embMismo(p))return true;if(camisetas.length)return false;if(!carro.length)return true;
  return carro.length===1&&carro[0].c===(EMB.n||1)&&carro[0].s===embS&&embMismo(p)};
const enEmbudo=p=>!EQUIPO&&esEscudo(p)&&!!p.precio&&soloEmb(p);
const cajaEnFicha=()=>{if(VISTA_PREVIA){const m=location.search.match(/[?&]caja=([01])(&|$)/);if(m)return m[1]==="1"}return!!(typeof EMBUDO!=="undefined"&&EMBUDO.ofertaEnFicha)};
/* Botón de la página 1: el total real, con el descuento por escudo extra de siempre (descEscudos, pedido.js). */
const txtEmb=(p,n)=>n>1?`Quiero mis ${n} escudos · <span>${clp(p.precio*n-descEscudos(n))}</span>${descEscudos(n)?`<small>Ahorras ${clp(descEscudos(n))}</small>`:""}`:`Quiero mi escudo · ${clp(p.precio)}`;
let embCant=1;   /* cantidad elegida en la página 1: se conserva al cambiar de tamaño */
function embudoSigue(p,n){
  const vio=EMB.on&&embS===p.slug&&!!EMB.anim;
  embRecupera();if(embActivo())embQuitaSeg();
  carro=carro.filter(x=>x.s!==embS);agregar(p.slug,n,true);embS=p.slug;try{sessionStorage.setItem("aureo-emb",embS)}catch(e){}
  medir("EmbudoDecision",{paso:1,pantalla:"escudo",decision:"sigue",cantidad:n,rama:"E",producto:p.nombre});
  metaRegalo=embMeta(p,n);EMB={on:true,paso:"camisetas",n,seg:"",anim:vio,meta:metaRegalo,mini:datos.miniSi,series:datos.series,camReg:datos.camReg};embGuardar();
  embVista="";paso=0;location.hash="#pedido"}
/* ---------- Catálogo en modo oferta (25-dic-2026, Áureo: «la opción de ir al catálogo y que ya aparezca el precio oferta») ----------
   Desde el paso 3 (oferta única) se puede elegir el escudo extra en el catálogo: EMB.cat=true. Solo escudos, con el precio de oferta y
   una franja fija para volver. Se apaga al volver, al sumar un escudo o al salir a otra página; fuera de eso nadie lo ve.
   EMB.k = cuántas páginas se alejó del pedido, para volver a esa misma entrada del historial (y que ‹ siga funcionando). */
try{if(EMB.cat&&performance.navigation&&performance.navigation.type===0)EMB.cat=false}catch(e){}
const embOferta=()=>!!(EMB.on&&EMB.cat&&!EMB.seg)&&/^#[cp]\//.test(location.hash)&&embActivo();
const embVende=p=>esEscudo(p)&&!!p.precio&&!p.oculto&&!SIN_STOCK.includes(p.slug);
const embDesc=()=>descEscudos(nEscudos()+1)-descEscudos(nEscudos());   /* lo que baja el pedido al sumar un escudo más */
const embOrd=n=>n+(n===1||n===3?".er":".º");
function embRuta(h){if(!EMB.cat)return;
  const p=h.startsWith("#p/")?porSlug(h.slice(3)):null;
  if(!(/^#c\/escudos-(chilenos|internacionales)$/.test(h)||(p&&embVende(p)))||!embActivo()){EMB.cat=false;embGuardar();return}
  const k=history.state&&history.state.embK;if(k)EMB.k=k;else{EMB.k=(EMB.k||0)+1;try{history.replaceState({embK:EMB.k},"")}catch(e){}}embGuardar()}
/* Cambiar de página sin sumar una al historial (tamaños). */
function embReemplaza(h){if(embOferta())EMB.k--;location.replace(h)}
function embCatalogo(p){EMB.cat=true;EMB.k=0;embGuardar();location.hash=esIntl(p)?"#c/escudos-internacionales":"#c/escudos-chilenos"}
function embVuelve(){const k=EMB.k||0;EMB.cat=false;EMB.k=0;embGuardar();if(k)history.go(-k);else location.hash="#pedido";
  setTimeout(()=>{if(location.hash!=="#pedido")location.hash="#pedido"},900)}
function embSuma(s){const x=porSlug(s);if(!x||!embOferta())return;embCarga();
  medir("EmbudoDecision",{paso:3,pantalla:"segundo",decision:x.slug===embS?"si":"otro-equipo",rama:"E",producto:x.nombre,desde:"catalogo"});
  agregar(x.slug,1,true);EMB.seg=x.slug;const S=pasos();paso=S.indexOf("segundo")+1;EMB.paso=S[paso];embVuelve()}
function embFranja(){let f=document.getElementById("embFranja");if(!embOferta()){if(f)f.parentNode.removeChild(f);return}
  document.body.classList.add("embudo","emb-cat");if(!f){f=document.createElement("div");f.id="embFranja";document.body.insertBefore(f,document.getElementById("vista"))}
  f.innerHTML=`<a class="mg-logo" href="#" aria-label="Áureo, ir al inicio"><img src="logo.svg" alt="Áureo"></a><button type="button">‹ Volver a mi pedido</button><p>Elige tu ${embOrd(nEscudos()+1)} escudo: <b>llevas ${clp(embDesc())} de descuento</b></p>`;f.querySelector("button").onclick=embVuelve}
function tarjetaOferta(p){const d=embDesc();return `<article class="card" data-ir="${p.slug}">
    <div class="foto">${img(p)}${selloDim(p)}</div>
    <div class="info"><div class="nombre">${esc(NOMBRE_VARIANTES[p.slug]||p.nombre)}</div>${p.tam?`<div class="tam">${esc(p.tam)}</div>`:""}
    <div class="precio"><s>${clp(p.precio)}</s>${clp(p.precio-d)}</div><button class="btn-agregar" data-oseg="${p.slug}">+ Sumar</button></div></article>`}
const precioFicha=(p,n)=>tallaCam(p)?precioTallaN(tallaCam(p),n):esCamisa(p)?precioCamsTot(camisetas.length+n)-precioCamsTot(camisetas.length):of3De(p)?precio3Mas(p,n):p.precio*n-(esRamo(p)?descRamoN(nRamo()+n)-descRamoN(nRamo()):0);
/* Oferta de ramos en su ficha (28-dic-2026: «a elección… si llevas 2 más te baja el precio», como la de camisetas): este ramo + los que
   faltan para 3, elegidos ahí mismo entre todos, iguales o distintos. ramoSel = los elegidos aparte de este; los que ya van en el pedido
   también cuentan. Los botones − y + de la barra suman o quitan de la misma lista. */
let ramoSel=[];
const ramosVenta=()=>P.filter(x=>esRamo(x)&&x.precio&&!x.oculto);
const imgRamo=x=>`<img src="fotos/mini/${x.slug}.webp" alt="${esc(x.nombre)}" loading="lazy" onerror="this.onerror=null;this.src='${esc(fotoDe(x))}'">`;
const ramoFalta=()=>{const k=kRamo();return k-nRamo()%k-1};
function ofertaRamo(p){const k=kRamo();if(!descRamoN(k))return"";
  const f=ramoFalta(),ya=nRamo()%k,q=f-ramoSel.length,pack=PRECIO_PACK_RAMO[k],u=uRamo(),n=1+ramoSel.length,gratis=pack>=GRATIS_DESDE;
  const nom=x=>esc(x.nombre.replace(/^Ramo de /,"").replace(/^./,c=>c.toUpperCase()));
  const hueco=i=>{const x=porSlug(ramoSel[i]);return x?`<button class="or-hueco lleno" data-rq="${i}" aria-label="Quitar ${esc(x.nombre)}">${imgRamo(x)}<i>✕</i></button>`:`<span class="or-hueco">+<small>Elige</small></span>`};
  const m=ya?k:Math.max(k,n),tot=ya?pack:u*m-descRamoN(m),tit=f?`Lleva ${f} ramo${f>1?"s":""} más y los ${k} te quedan en ${clp(pack)}`:`Con este completas ${k} ramos por ${clp(pack)}`;
  return `<div class="oferta-cam of-ramo"><div class="oc-tag">🔥 Oferta especial</div>
    <b class="oc-tit">${tit}</b>
    <p>${ya?`Ya llevas ${ya} en tu pedido. `:""}${f?"A tu elección, iguales o distintos":"Se descuenta solo"}${gratis?`, y con <b>envío gratis en Santiago</b>`:""}.</p>
    <div class="or-fila"><span class="or-hueco lleno">${imgRamo(p)}</span>${Array.from({length:f},(_,i)=>`<em>+</em>${hueco(i)}`).join("")}</div>
    ${f?`<div class="or-grilla">${ramosVenta().map(x=>{const c=ramoSel.filter(s=>s===x.slug).length;return `<button class="${c?"sel":""}" data-re="${x.slug}" aria-label="Elegir ${esc(x.nombre)}">${imgRamo(x)}<span>${nom(x)}</span>${c?`<i>${c>1?c:"✓"}</i>`:""}</button>`}).join("")}</div>`:""}
    <div class="oc-precio"><s>${clp(u*m)}</s><b>${clp(tot)}</b><span>Ahorras ${clp(u*m-tot)}</span></div>
    <button class="btn-grande oc-btn" data-rpack${q>0?" disabled":""}>${q>0?(ramoSel.length?`Te falta${q>1?"n":""} ${q} ramo${q>1?"s":""}`:`Elige ${q} ramo${q>1?"s":""} más`):ya?`Agregar ${n>1?`estos ${n}`:"este"} · ${clp(precioFicha(p,n))}`:n>k?`Quiero los ${n} · ${clp(precioFicha(p,n))}`:`Quiero los ${k} por ${clp(pack)}`}</button></div>`}
function ofertaRamoBotones(p){const box=document.getElementById("ofRamo");if(!box)return;ramoSel=[];
  const pinta=()=>{const n=1+ramoSel.length,pr=clp(precioFicha(p,n));box.innerHTML=ofertaRamo(p);
    document.querySelectorAll("[data-cantn]").forEach(x=>x.textContent=n);
    const b=document.getElementById("agregarF");if(b)b.textContent=`Agregar ${n>1?`${n} ramos`:"al pedido"} · ${pr}`;
    document.querySelectorAll(".cta-medio[data-cta]").forEach(x=>x.textContent=n>1?`Quiero los ${n} · ${pr}`:`Lo quiero · ${pr}`);
    box.querySelectorAll("[data-re]").forEach(x=>x.onclick=()=>{if(ramoSel.length>=ramoFalta())ramoSel.pop();ramoSel.push(x.dataset.re);pinta()});
    box.querySelectorAll("[data-rq]").forEach(x=>x.onclick=()=>{ramoSel.splice(+x.dataset.rq,1);pinta()});
    const r=box.querySelector("[data-rpack]");if(r)r.onclick=()=>{medir("OfertaAceptada",{oferta:"ramos",ramos:1+ramoSel.length});lleva()}};
  const lleva=()=>{const L=[p.slug,...ramoSel];[...new Set(L)].forEach(s=>agregar(s,L.filter(x=>x===s).length,true));ramoSel=[];fijarMeta();embApaga();paso=0;location.hash="#pedido"};
  document.querySelectorAll("[data-mas1]").forEach(x=>x.onclick=()=>{ramoSel.push(p.slug);pinta()});
  document.querySelectorAll("[data-menos]").forEach(x=>x.onclick=()=>{if(ramoSel.length){ramoSel.pop();pinta()}});
  document.querySelectorAll("[data-cta]").forEach(x=>x.onclick=lleva);pinta()}
/* Lo que suben n figuras más de la serie, con las que ya van en el pedido (OFERTA_3D). */
const precio3Mas=(p,n)=>{const g=grupos3D().find(x=>x.s===of3De(p)),k=g?g.n:0;return of3Tot(k+n)-of3Tot(k)};
function vistaFicha(s){
  if(/en-catalogo/.test(document.body.className))retorno=lugar();
  const p=porSlug(s);if((s==="animalitos"&&tarjAni().length)||esAni(p))return vistaAnimalitos(p);
  const ge=eligeDe(p)||ELIGE.find(g=>g.id===s);if(ge&&eligeL(ge).length)return vistaElige(ge,p);
  if(!p){location.hash="";return}
  if(p.slug!==s){embReemplaza("#p/"+p.slug);return}   // oculto → el que se vende
  if(landingCam(p))return vistaCamJug(p);
  const of=embOferta()&&embVende(p);   /* catálogo en modo oferta: esta ficha suma el escudo extra */
  const emb=!of&&enEmbudo(p);embVista="";   /* embudo de escudos: esta ficha es la página 1 */
  const sv=scrollVar;scrollVar=null;let cant=1;if(emb)cant=embCant=sv!=null?embCant:carro.length?EMB.n||1:1;   /* al volver, la cantidad que ya había elegido */
  modo("en-ficha",emb?`Paso 1 de ${embTotal(p,cant)} · Tu escudo`:p.nombre);if(emb)document.body.classList.add("embudo");if(sv==null)window.scrollTo({top:0,behavior:"instant"});medir("ViewContent",{content_name:p.nombre,value:p.precio,currency:"CLP"});
  if(emb)medir("EmbudoPaso",{paso:1,pantalla:"escudo",rama:"E",producto:p.nombre});
  /* Material real (PILOTO): también para la versión que hoy se vende (Colo-Colo azul marino → «colo-colo», vía ALIAS; 21-dic-2026) */
  const h=esEscudo(p)?hincha(p):null, pl=PILOTO[p.slug]||PILOTO[ALIAS[p.slug]]||null;
  const grp=grupoDe(p.slug),base=grp&&porSlug(grp[0][0])||p;
  const pz=(grp&&(grp.find(([s])=>s===p.slug)||[])[2])||(h&&!esVarSec(p)?h[1]:null)||PIEZAS[p.slug]||null;
  const nombreCorto=(NOMBRE_VARIANTES[base.slug]||base.nombre).replace(/ \(.*\)$/,"");
  const titulo=esEscudo(p)?`Tu ${esc(nombreCorto)},<br>armado por ti.`:`${esc(nombreCorto)},<br>pieza por pieza.`;
  /* Los textos de escudo solo van en los escudos; las figuras 3D son de pie, no se cuelgan (28-dic-2026) */
  const es3=dimension(p)==="3D",nDis=Math.floor(visibles().filter(x=>x.precio).length/10)*10;
  const otros=P.filter(x=>x.cat===p.cat&&x.slug!==p.slug&&x.precio&&!esVarSec(x)&&!(grp&&grp.some(([s])=>s===x.slug))).slice(0,10);
  if(esRamo(p))otros.unshift(...P.filter(x=>esRamo(x)&&x.slug!==p.slug&&x.precio&&!x.oculto)),otros.splice(0,otros.length,...[...new Set(otros)].slice(0,10));
  const nEsc=P.filter(esEscudo).length;
  const txtOf=of?`Sumar a mi pedido · <span>${clp(p.precio-embDesc())}</span>`:"";
  const fotoO=(k,ph,ratio="1/1")=>pl&&pl[k]?`<img class="foto-bloque" src="${fp(pl,pl[k])}" alt="" loading="lazy">`:`<div class="placeholder" style="aspect-ratio:${ratio}">${ph}</div>`;
  const conMas=b=>`<div class="cant"><button data-menos aria-label="Uno menos">−</button><span data-cantn>${cant}</span><button data-mas1 aria-label="Uno más">+</button></div>${b}`;
  packN=PACK_N;
  document.getElementById("vista").innerHTML=`${p.oculto?`<div class="aviso-oculto">👁️ Oculto para clientes (Mostrar «Oculto» en la planilla). Solo lo ve el equipo.</div>`:""}<div class="ficha${esEscudo(p)?" ancha":""}${p.oculto?" ficha-oculta":""}">
  <div class="f-top">
    <div class="f-galeria">${pl?`<img class="principal" id="fotoP" src="${fp(pl,pl.galeria[0])}" alt="${esc(p.nombre)}">
      <div class="miniaturas">${pl.galeria.map((k,i)=>`<img src="${fp(pl,k)}" data-gal="${fp(pl,k)}" class="${i?"":"sel"}" alt="">`).join("")}</div>`:`<div class="f-hero">${img(p)}</div>`}</div>
    <div class="f-info">
      <div class="eyebrow">${h?`Para el ${esc(h[0])}`:esc(p.tema||p.cat)}</div>
      <h1 class="serif${nombreCorto.length>20?" largo":""}">${titulo}</h1>
      ${pl?`<div class="prueba-corta"><img src="${fp(pl,"cliente2")}" alt="">«${esc((pl.cita.split(",")[1]||"").trim()||pl.cita)}…»</div>`:""}
      <div class="datos">${dimension(p)?`<span class="dato dato-dim">${dimension(p)==="3D"?"🧊 Figura 3D, de pie":"🖼️ 2D, para colgar"}</span>`:""}${p.tam?`<span class="dato">📏 ${esc(p.tam)}</span>`:""}${pz?`<span class="dato">🧩 +${pz} piezas</span>`:""}${esEscudo(p)?`<span class="dato">⏳ 2 a 3 horas</span>`:""}</div>
      ${grp&&grp.filter(([s])=>porSlugX(s)).length>1?`<div class="variantes"><div class="v-tit">${esTam(grp)?"Elige el tamaño":"Elige la versión"}</div><div class="v-ops">${grp.map(([s,l])=>{const v=porSlugX(s);return v?`<button class="v-op${s===p.slug?" sel":""}${v.oculto?" oculto":""}" data-var="${s}"><b>${esc(l)}${v.oculto?" · Oculto":""}</b>${v.tam?`<span>${esc(v.tam)}</span>`:""}${v.precio?`<span class="v-precio">${of?`<s>${clp(v.precio)}</s> ${clp(v.precio-embDesc())}`:clp(v.precio)}</span>`:""}</button>`:""}).join("")}</div></div>`:""}
      ${of?`<div class="f-precio"><s>${clp(p.precio)}</s><b>${clp(p.precio-embDesc())}</b><span>${clp(embDesc())} de descuento por ser tu ${embOrd(nEscudos()+1)} escudo · va en el mismo envío</span></div>`:p.precio?`<div class="f-precio">${p.antes>p.precio?`<s>${clp(p.antes)}</s>`:""}<b>${clp(p.precio)}</b><span>${p.precio>=GRATIS_DESDE?"Envío gratis en Santiago":"Envío gratis en Santiago desde $20.000"} · a todo Chile desde ${clp(GRATIS_CHILE)}</span></div>`:`<div class="f-precio"><b style="font-size:20px">${esc(p.det||"Precio a consultar")}</b></div>`}
      ${of?`<div class="cta-info"><button class="btn-grande" data-cta>${txtOf}</button></div>
      <button type="button" class="emb-otro emb-mas-esc" data-of-atras>‹ Ver los otros escudos</button>`:emb?`<div class="cta-info">${conMas(`<button class="btn-grande" data-cta>${txtEmb(p,cant)}</button>`)}</div>
      <a class="emb-otro" href="#c/${esIntl(p)?"escudos-internacionales":"escudos-chilenos"}" data-otro-eq>¿No es tu equipo?</a>`
      :p.precio?`<div class="cta-info"><div class="cant"><button data-menos>−</button><span data-cantn>1</span><button data-mas1>+</button></div><button class="btn-grande" data-cta>Agregar al pedido</button></div>`:""}
      ${esEscudo(p)&&p.precio&&!of&&(!emb||cajaEnFicha())?ofertaCam(p):""}${tallaCam(p)&&p.precio?`<div id="ofTalla">${ofertaTalla(p,1)}</div>`:""}${esRamo(p)&&p.precio&&!of?`<div id="ofRamo"></div>`:""}
      <ul class="confianza"><li>📦 Llega en caja, con las piezas separadas por color</li><li>🧩 Siempre van piezas de más</li><li>🚚 Santiago 1 a 3 días hábiles · regiones 2 a 6 (Aysén y Magallanes 5 a 10)</li><li>💬 Confirmas y pagas por WhatsApp, con Javi y Caro</li></ul>
    </div>
  </div>
  ${esEscudo(p)?`
  <div class="bloque historia"><div><h3>La camiseta la usas.<br><em>La pared está esperando.</em></h3>
    <p>Llevas años alentando ${h?`como buen ${esc(h[0])}`:"a tu equipo"}: en el estadio, en la casa, en el grupo de WhatsApp. La camiseta, la bufanda y el gorro te acompañan a todas partes.</p>
    <p>Pero en tu pieza, en el living o en la oficina, ¿dónde se ve que eres de ${esc(nombreCorto)}?</p></div></div>
  <div class="bloque split"><div>${fotoO("armando","[Foto armándolo]")}</div><div><h3>La idea: lo armas tú</h3>
    <p>No te lo mandamos armado, y es a propósito. Lo que uno arma con sus manos lo quiere más: cada fila es tuya, y cuando lo cuelgas sabes lo que te costó dejarlo perfecto.</p>
    <p>No es un cuadro que compraste: <b>es uno que hiciste</b>.</p>
    <button class="btn-grande oro cta-medio" data-cta>${of?txtOf:emb?txtEmb(p,cant):`Lo quiero · ${p.precio?clp(p.precio):""}`}</button></div></div>
  <div class="bloque split inv"><div>${fotoO("pared","[Foto: el escudo colgado en una pared]")}</div><div><h3>Del porte de un póster</h3><p>${p.tam?`Armado mide <b>${esc(p.tam)}</b>${pz?`, con más de ${pz} piezas`:""}.`:""} Se ve desde la puerta, en tu pieza, el living o la oficina.</p></div></div>
  <div class="bloque split"><div>${pl?`<div class="placeholder video" style="aspect-ratio:1/1">[Aquí va el timelapse del armado, 15 a 20 s, sin sonido. Ya existe en los reels de Colo-Colo]</div>`:`<div class="placeholder video">[Video corto del armado, 15 a 20 s, vertical]</div>`}</div><div><h3>Una tarde de panorama</h3><p>Son 2 a 3 horas: solo, en familia o con amigos. Vas fila por fila con la grilla de armado y ves cómo aparece tu escudo.</p></div></div>
  <div class="bloque"><h3>¿Para quién es?</h3><div class="quien">
    <div><i>⚽</i><b>Para ti, hincha</b>Tu escudo en tu pieza, armado con tus manos.</div>
    <div><i>🎁</i><b>Para regalar</b>Al papá, la pareja o el amigo más ${h?esc(h[0]):"hincha"}. Se lo mandamos directo.</div>
    <div><i>👨‍👧</i><b>Para armar juntos</b>Una tarde con tus hijos sin pantallas, y algo que queda colgado.</div>
    <div><i>🏆</i><b>Para tu colección</b>Escudo, camisetas con nombre y figuras, todo en un envío.</div></div></div>`:""}
  <div class="bloque split inv"><div>${fotoO("caja","[Foto de la caja abierta]")}</div><div><h3>Lo que llega en la caja</h3><div class="caja">
    <div><b>🎨</b>Piezas separadas por color</div><div><b>📄</b>Tu grilla: sigue el patrón y ármalo</div>
    <div><b>➕</b>Piezas de repuesto, por si acaso</div><div><b>🎁</b>Por correo: guía para armar${es3?"":" y colgar"} + misiones con premio</div></div></div></div>
  ${h&&(pl||!FINAL)?`<div class="bloque"><h3>Para el ${esc(h[0])}</h3><p>${pl?esc(pl.hincha):"[2 o 3 líneas para el hincha: un recuerdo, una gesta, lo que se siente.]"}</p></div>`:""}
  <div class="bloque"><h3>Ya lo armaron</h3>
    <div class="contador"><div><b>${PEDIDOS}</b>pedidos a todo Chile</div><div>${esEscudo(p)?`<b>${nEsc}</b>escudos para elegir`:`<b>+${nDis}</b>diseños para elegir`}</div><div><b>Todo Chile</b>despachamos a todas las regiones</div></div>
    ${pl?`<div class="clientes">${pl.clientes.map(([k,txt])=>`<figure><img src="${fp(pl,k)}" alt="" loading="lazy"><figcaption>${esc(txt)}</figcaption></figure>`).join("")}</div>
      <p class="cita-grande">«${esc(pl.cita)}»<small>Cliente de Áureo, por WhatsApp</small></p>`:
      `<div class="clientes"><div class="placeholder">[Foto cliente 1]</div><div class="placeholder">[Foto cliente 2]</div><div class="placeholder">[Foto cliente 3]</div></div><p class="cita">[Frase real de un cliente, con su permiso]</p>`}</div>
  <div class="bloque obj"><h3>¿Y si…?</h3>
    <details open><summary>¿Y si no sé armarlo?</summary><p>Si sabes seguir colores, lo armas. La grilla va ${es3?"capa por capa":"fila por fila"}. Y si te trabas, nos escribes por WhatsApp y te ayudamos.</p></details>
    <details><summary>¿Llega a tiempo?</summary><p>Desde que confirmamos el pago: Santiago 1 a 3 días hábiles, Valparaíso a Biobío 2 a 4, norte y sur 3 a 6, Aysén y Magallanes 5 a 10. Te mandamos el número de seguimiento. ¿Apurado? Al final puedes pasar tu pedido adelante en la fila de despacho.</p></details>
    <details><summary>¿Es seguro pagar por transferencia?</summary><p>Confirmas tu pedido por WhatsApp con nosotros, Javi y Caro. Te mandamos los datos y, cuando sale, el número de seguimiento.</p></details></div>
  <div class="bloque"><h3>Nuestras garantías</h3><div class="garantias">
    <div><i>🧩</i><b>Piezas de más</b>Siempre enviamos piezas de repuesto. Y si igual te falta alguna, te la mandamos.</div>
    <div><i>💬</i><b>Te ayudamos a armarlo</b>Si te trabas, nos escribes y te guiamos.</div>
    <div><i>📦</i><b>Seguimiento</b>Te mandamos el número apenas sale.</div>
    <div><i>🛠️</i><b>Llega bien</b>Si algo llega dañado, te lo solucionamos.</div></div>
    ${p.precio?`<button class="btn-grande oro cta-medio" style="max-width:420px" data-cta>${of?txtOf:emb?txtEmb(p,cant):`Lo quiero · ${clp(p.precio)}`}</button>`:""}</div>
  <div class="bloque quienes"><div class="placeholder foto">[Foto de Javi y Caro armando o empacando]</div><div><h3>Quiénes somos</h3>
    <p>Somos Javi y Caro. ${esEscudo(p)?"Diseñamos cada escudo":"Preparamos cada diseño"} pieza por pieza, lo empacamos nosotros y te atendemos por WhatsApp, de persona a persona.</p>
    <p><a href="${INSTAGRAM}" target="_blank" rel="noopener">Míranos en Instagram @aureo.cl →</a></p>
    <a class="avisame" target="_blank" href="https://wa.me/${WHATSAPP}?text=${encodeURIComponent("Hola Áureo! Quiero que me avisen cuando lancen escudos y figuras nuevas.")}">🔔 Avísame de los lanzamientos</a></div></div>
  <div class="bloque faq"><h3>Preguntas</h3>
    <details><summary>¿Viene armado?</summary><p>No: lo armas tú. Esa es la gracia. Llega con todo lo necesario.</p></details>
    ${es3?`<details><summary>¿Dónde la pongo?</summary><p>Se para sola: en tu repisa, el escritorio o el velador.</p></details>`:`<details><summary>¿Cómo se cuelga?</summary><p>Con un gancho que armas con las mismas piezas. La guía te llega por correo.</p></details>`}
    <details><summary>¿Cuánto demora en llegar?</summary><p>Desde que confirmamos el pago: Santiago 1 a 3 días hábiles, Valparaíso a Biobío 2 a 4, norte (Arica a Coquimbo) y sur (Araucanía a Los Lagos) 3 a 6, Aysén y Magallanes 5 a 10.</p></details>
    <details><summary>¿Cómo pago?</summary><p>Por transferencia. Al enviar tu pedido por WhatsApp te mandamos los datos.</p></details>
    <details><summary>¿Es para regalo?</summary><p>Lo mandamos directo a quien lo recibe. Márcalo al completar tus datos.</p></details></div>
  ${otros.length&&!emb?`<div class="bloque"><h3>${esEscudo(p)?"Otros escudos":"También te puede gustar"}</h3><div class="otros">${otros.map(tarjeta).join("")}</div></div>`:""}
  </div>
  ${of?`<div class="barra-fija"><button class="btn-grande" data-cta id="agregarF">${txtOf}</button></div>`:emb?`<div class="barra-fija">${conMas(`<button class="btn-grande" data-cta id="agregarF">${txtEmb(p,cant)}</button>`)}</div>`:p.precio?`<div class="barra-fija"><div class="cant"><button data-menos>−</button><span data-cantn>1</span><button data-mas1>+</button></div>
    <button class="btn-grande" data-cta id="agregarF">Agregar al pedido · ${clp(p.precio)}</button></div>`:
    `<div class="barra-fija"><a class="btn-grande wa" style="display:flex;align-items:center;justify-content:center;text-decoration:none" target="_blank" href="https://wa.me/${WHATSAPP}?text=${encodeURIComponent("Hola Áureo, me interesa: "+p.nombre+". ¿Me cuentas más?")}">Preguntar por WhatsApp</a></div>`}`;
  document.querySelectorAll("[data-var]").forEach(b=>b.onclick=()=>{if(b.dataset.var!==p.slug){scrollVar=window.scrollY;embReemplaza("#p/"+b.dataset.var)}});
  if(sv!=null)window.scrollTo(0,sv);
  document.querySelectorAll("[data-gal]").forEach(m=>m.onclick=()=>{document.getElementById("fotoP").src=m.dataset.gal;document.querySelectorAll("[data-gal]").forEach(x=>x.classList.toggle("sel",x===m))});
  if(p.precio){
    const upd=()=>{document.querySelectorAll("[data-cantn]").forEach(n=>n.textContent=cant);if(emb){embCant=cant;document.querySelectorAll("[data-cta]").forEach(b=>b.innerHTML=txtEmb(p,cant));document.getElementById("titulo").textContent=`Paso 1 de ${embTotal(p,cant)} · Tu escudo`;return}const b=document.getElementById("agregarF");if(b)b.textContent=`Agregar al pedido · ${clp(precioFicha(p,cant))}`};
    document.querySelectorAll("[data-menos]").forEach(x=>x.onclick=()=>{if(cant>1){cant--;upd()}});
    document.querySelectorAll("[data-mas1]").forEach(x=>x.onclick=()=>{cant++;upd()});if(esCamisa(p))upd();
    document.querySelectorAll("[data-cta]").forEach(x=>x.onclick=()=>{if(of){embSuma(p.slug);return}if(emb){embudoSigue(p,cant);return}agregar(p.slug,cant,true);fijarMeta();embApaga();paso=0;location.hash="#pedido"});
    ofertaCamBotones(p,()=>cant);ofertaRamoBotones(p);
    if(emb)setTimeout(()=>[fotoDe(p),...parCam(p)].forEach(u=>{new Image().src=u}),900);   /* las fotos del paso 2, listas para su entrada */
    const oa=document.querySelector("[data-of-atras]");if(oa)oa.onclick=()=>history.back();
    const oe=document.querySelector("[data-otro-eq]");if(oe)oe.addEventListener("click",()=>medir("EmbudoDecision",{paso:1,decision:"otro-equipo",rama:"E",producto:p.nombre}));
    if(tallaCam(p)){const of=document.getElementById("ofTalla"),set=k=>{cant=k;upd();of.innerHTML=ofertaTalla(p,Math.min(3,Math.max(1,k)));ofertaTallaBotones(p,set)};
      document.querySelectorAll("[data-menos]").forEach(x=>x.onclick=()=>{if(cant>1)set(cant-1)});document.querySelectorAll("[data-mas1]").forEach(x=>x.onclick=()=>set(cant+1));
      ofertaTallaBotones(p,set);upd()}
  }
}

/* ---------- Landing de camiseta de jugador (Áureo, 6-dic-2026) ----------
   «Cada camiseta va a ser independiente, en distintas medidas; por ahora la landing solo de Ronaldo para ir viendo.»
   Reemplaza la ficha corta en los productos de LANDING_CAM (todos sus tamaños). Va al carrito como siempre; el par con la
   otra camiseta tiene el descuento automático de PACK_MR (pedido.js). Imágenes: landing/camisetas/ (las arma
   Aureo/grillas-equipos/camisetas-barca-real/_borrador/landing_web.py). Para sumar otra camiseta: una entrada aquí + sus imágenes.
   A futuro (no ahora): «haz la tuya» con tu equipo, nombre y número, cuando haya más camisetas en estos tamaños. */
const LANDING_CAM={
  "camiseta-ronaldo-portugal-":{k:"ronaldo",ceja:"Para el fan de CR7",titulo:"La 7 de Portugal,<br>armada por ti.",
    version:"Es la del Mundial 2022: roja, con la diagonal verde y RONALDO 7 en amarillo. Sin logos ni parches.",
    hist:["El 7 que todos conocen.","<em>Ahora en tu pared.</em>"],
    histTx:["Cinco Balones de Oro, campeón de la Euro 2016 con Portugal y el goleador más grande de la historia de las selecciones. Su camiseta la reconoce cualquiera.",
      "Esta no se compra hecha: la armas tú, fila por fila, y queda colgada en tu pieza, el living o la oficina."],
    quien:[["⚽","Para el fan de CR7","Su camiseta en la pared, armada con sus manos."],["🎁","Para regalar","Al hijo, al sobrino o al amigo que grita «SIUUU». Se la mandamos directo."],
      ["👨‍👦","Para armar juntos","Una tarde sin pantallas, y algo que queda colgado."],["🏆","Con la de Messi","Las dos leyendas, una al lado de la otra. Llevando las dos, $5.000 menos."]],
    par:"camiseta-messi-barcelona-",parNom:"Messi"}};
const landingCam=p=>{const k=Object.keys(LANDING_CAM).find(x=>p.slug.startsWith(x));return k?LANDING_CAM[k]:null};
const PACK_TAM={mediana:"medianas",grande:"grandes",gigante:"gigantes"};
function vistaCamJug(p){
  const L=landingCam(p),D="landing/camisetas/";
  const sv=scrollVar;scrollVar=null;modo("en-ficha",p.nombre);if(sv==null)window.scrollTo({top:0,behavior:"instant"});
  medir("ViewContent",{content_name:p.nombre,value:p.precio,currency:"CLP"});
  const grp=grupoDe(p.slug)||[[p.slug,""]],V=grp.map(([s,l,pz])=>({s,l,pz,p:porSlug(s)})).filter(v=>v.p&&v.p.precio),yo=V.find(v=>v.s===p.slug)||{l:"",pz:null};
  const base=porSlug(grp[0][0])||p,nombre=(NOMBRE_VARIANTES[base.slug]||base.nombre).replace(/ \(.*\)$/,"");
  const tam=p.slug.split("-").pop(),otra=porSlug(L.par+tam),pack=porSlug("pack-messi-ronaldo-"+(PACK_TAM[tam]||tam));
  const dPar=tam==="mediana"?PACK_MR.promo:PACK_MR.otro;
  const gal=[`${D}${L.k}.jpg`,fotoDe(p),`${D}tamanos-${L.k}.jpg`].filter((x,i,a)=>x&&a.indexOf(x)===i);
  let cant=1;
  const cta=t=>`<button class="btn-grande oro cta-medio" data-cta>${t}</button>`;
  document.getElementById("vista").innerHTML=`<div class="ficha cp ancha">
  <div class="f-top">
    <div class="f-galeria cp-gal"><span class="cp-ref">Imagen referencial</span><img class="principal" id="fotoP" src="${esc(gal[0])}" alt="${esc(p.nombre)}">
      <div class="miniaturas">${gal.map((g,i)=>`<img src="${esc(g)}" data-gal="${esc(g)}" class="${i?"":"sel"}" alt="">`).join("")}</div></div>
    <div class="f-info">
      <div class="eyebrow">${esc(L.ceja)}</div>
      <h1 class="serif">${L.titulo}</h1>
      <p class="cp-bajada">${esc(L.version)}</p>
      <div class="datos"><span class="dato dato-dim">🖼️ 2D, para colgar</span>${p.tam?`<span class="dato">📏 ${esc(p.tam)}</span>`:""}${yo.pz?`<span class="dato">🧩 +${yo.pz} piezas</span>`:""}</div>
      ${V.length>1?`<div class="variantes"><div class="v-tit">Elige el tamaño</div><div class="v-ops">${V.map(v=>`<button class="v-op${v.s===p.slug?" sel":""}" data-var="${v.s}"><b>${esc(v.l)}</b>${v.p.tam?`<span>${esc(v.p.tam)}</span>`:""}<span class="v-precio">${clp(v.p.precio)}</span></button>`).join("")}</div></div>`:""}
      <div class="f-precio">${p.antes>p.precio?`<s>${clp(p.antes)}</s>`:""}<b>${clp(p.precio)}</b><span>${p.precio>=GRATIS_DESDE?"Envío gratis en Santiago":"Envío gratis en Santiago desde "+clp(GRATIS_DESDE)} · a todo Chile desde ${clp(GRATIS_CHILE)}</span></div>
      <div class="cta-info"><div class="cant"><button data-menos>−</button><span data-cantn>1</span><button data-mas1>+</button></div><button class="btn-grande" data-cta>Agregar al pedido</button></div>
      ${otra&&otra.precio?`<div class="cp-par"><img src="${esc(fotoDe(otra))}" alt=""><div><b>Llévala con la de ${esc(L.parNom)}</b><span>Las dos del mismo tamaño: ${clp(dPar)} menos, automático en tu pedido.</span></div><button class="btn-grande oro" data-par>Agregar las dos · ${clp(p.precio+otra.precio-dPar)}</button></div>`:""}
      <ul class="confianza"><li>📦 Llega en caja, con las piezas separadas por color</li><li>🧩 Siempre van piezas de más</li><li>🚚 Santiago 1 a 3 días hábiles · regiones 2 a 6 (Aysén y Magallanes 5 a 10)</li><li>💬 Confirmas y pagas por WhatsApp, con Javi y Caro</li></ul>
    </div>
  </div>
  <div class="bloque historia"><div><h3>${L.hist.join("<br>")}</h3>${L.histTx.map(t=>`<p>${esc(t)}</p>`).join("")}</div></div>
  <div class="bloque"><h3>Elige el porte</h3><p>Los ${V.length} tamaños, a escala real entre sí. Mientras más grande, más detalle en el nombre y el número.</p>
    <img class="foto-bloque" src="${D}tamanos-${L.k}.jpg" alt="Los tamaños de la camiseta, a escala" loading="lazy">
    <div class="cp-tabla">${V.map(v=>`<button class="cp-fila${v.s===p.slug?" sel":""}" data-var="${v.s}"><b>${esc(v.l)}</b><span>${esc(v.p.tam||"")}</span><small>${v.pz?`+${v.pz} piezas`:""}</small><em>${clp(v.p.precio)}</em></button>`).join("")}</div></div>
  <div class="bloque"><h3>Así de fácil</h3><div class="cp-pasos">
    <div><i>1</i><b>Eliges el tamaño</b>Lo pides aquí y lo confirmas con nosotros por WhatsApp.</div>
    <div><i>2</i><b>Te llega la caja</b>Piezas separadas por color, grilla de armado y piezas de más.</div>
    <div><i>3</i><b>La armas y la cuelgas</b>Fila por fila. El gancho se arma con las mismas piezas.</div></div>
    ${cta("Lo quiero · "+clp(p.precio))}</div>
  <div class="bloque"><h3>¿Para quién es?</h3><div class="quien">${L.quien.map(([i,b,t])=>`<div><i>${i}</i><b>${esc(b)}</b>${esc(t)}</div>`).join("")}</div></div>
  ${otra&&otra.precio?`<div class="bloque"><h3>Mejor de a dos</h3><p>Llevando la de ${esc(L.parNom)} del mismo tamaño, el par sale ${clp(dPar)} menos. Si las agregas por separado, el descuento igual se aplica solo.</p>
    <div class="otros">${[otra,pack].filter(x=>x&&x.precio).map(tarjeta).join("")}</div></div>`:""}
  <div class="bloque split inv"><div><img class="foto-bloque" src="landing/colo-colo/caja.jpg" alt="La caja abierta con las piezas separadas por color" loading="lazy"></div><div><h3>Lo que llega en la caja</h3><div class="caja">
    <div><b>🎨</b>Piezas separadas por color</div><div><b>📄</b>Tu grilla: sigue el patrón y ármalo</div>
    <div><b>➕</b>Piezas de repuesto, por si acaso</div><div><b>🎁</b>Por correo: guía para armar y colgar + misiones con premio</div></div></div></div>
  <div class="bloque"><h3>Ya armaron con Áureo</h3><div class="contador"><div><b>${PEDIDOS}</b>pedidos a todo Chile</div><div><b>${V.length}</b>tamaños para elegir</div><div><b>Todo Chile</b>despachamos a todas las regiones</div></div></div>
  <div class="bloque obj"><h3>¿Y si…?</h3>
    <details open><summary>¿Se parece a la de verdad?</summary><p>${esc(L.version)} En los tamaños más grandes, el nombre y el número salen más gruesos y con más detalle.</p></details>
    <details><summary>¿Y si no sé armarla?</summary><p>Si sabes seguir colores, la armas. La grilla va fila por fila. Y si te trabas, nos escribes por WhatsApp y te ayudamos.</p></details>
    <details><summary>¿Llega a tiempo?</summary><p>Desde que confirmamos el pago: Santiago 1 a 3 días hábiles, Valparaíso a Biobío 2 a 4, norte y sur 3 a 6, Aysén y Magallanes 5 a 10. Te mandamos el número de seguimiento.</p></details>
    <details><summary>¿Es seguro pagar por transferencia?</summary><p>Confirmas tu pedido por WhatsApp con nosotros, Javi y Caro. Te mandamos los datos y, cuando sale, el número de seguimiento.</p></details></div>
  <div class="bloque"><h3>Nuestras garantías</h3><div class="garantias">
    <div><i>🧩</i><b>Piezas de más</b>Siempre enviamos piezas de repuesto. Y si igual te falta alguna, te la mandamos.</div>
    <div><i>💬</i><b>Te ayudamos a armarla</b>Si te trabas, nos escribes y te guiamos.</div>
    <div><i>📦</i><b>Seguimiento</b>Te mandamos el número apenas sale.</div>
    <div><i>🛠️</i><b>Llega bien</b>Si algo llega dañado, te lo solucionamos.</div></div>
    ${cta("Lo quiero · "+clp(p.precio))}</div>
  <div class="bloque quienes"><div class="placeholder foto">[Foto de Javi y Caro armando o empacando]</div><div><h3>Quiénes somos</h3>
    <p>Somos Javi y Caro. Diseñamos cada camiseta pieza por pieza, la empacamos nosotros y te atendemos por WhatsApp, de persona a persona.</p>
    <p><a href="${INSTAGRAM}" target="_blank" rel="noopener">Míranos en Instagram @aureo.cl →</a></p></div></div>
  <div class="bloque faq"><h3>Preguntas</h3>
    <details><summary>¿Viene armada?</summary><p>No: la armas tú. Esa es la gracia. Llega con todo lo necesario.</p></details>
    <details><summary>¿Cómo se cuelga?</summary><p>Con un gancho que armas con las mismas piezas. La guía te llega por correo.</p></details>
    <details><summary>¿Cómo pago?</summary><p>Por transferencia. Al enviar tu pedido por WhatsApp te mandamos los datos.</p></details>
    <details><summary>¿Es para regalo?</summary><p>La mandamos directo a quien la recibe. Márcalo al completar tus datos.</p></details></div>
  </div>
  <div class="barra-fija"><div class="cant"><button data-menos>−</button><span data-cantn>1</span><button data-mas1>+</button></div>
    <button class="btn-grande" data-cta id="agregarF">Agregar al pedido · ${clp(p.precio)}</button></div>`;
  const Vw=document.getElementById("vista");
  Vw.querySelectorAll("[data-var]").forEach(b=>b.onclick=()=>{if(b.dataset.var!==p.slug){scrollVar=window.scrollY;location.replace("#p/"+b.dataset.var)}});
  if(sv!=null)window.scrollTo(0,sv);
  Vw.querySelectorAll("[data-gal]").forEach(m=>m.onclick=()=>{document.getElementById("fotoP").src=m.dataset.gal;Vw.querySelectorAll("[data-gal]").forEach(x=>x.classList.toggle("sel",x===m))});
  const upd=()=>{Vw.querySelectorAll("[data-cantn]").forEach(n=>n.textContent=cant);document.getElementById("agregarF").textContent=`Agregar al pedido · ${clp(p.precio*cant)}`};
  Vw.querySelectorAll("[data-menos]").forEach(x=>x.onclick=()=>{if(cant>1){cant--;upd()}});
  Vw.querySelectorAll("[data-mas1]").forEach(x=>x.onclick=()=>{cant++;upd()});
  Vw.querySelectorAll("[data-cta]").forEach(x=>x.onclick=()=>{agregar(p.slug,cant,true);fijarMeta();embApaga();paso=0;location.hash="#pedido"});
  const bp=Vw.querySelector("[data-par]");if(bp)bp.onclick=()=>{agregar(p.slug,1,true);agregar(otra.slug,1,true);medir("OfertaAceptada",{oferta:"par-camisetas"});fijarMeta();embApaga();paso=0;location.hash="#pedido"};
  transiciones();
}

/* ---------- Ficha de un grupo a elección (Caro, 25-dic-2026: donas, autitos, frutas y verduras, comidas) ----------
   Se toca la que guste, se pueden mezclar y repetir; cada una entra al carro como producto a su precio, sin pack.
   El link de una figura (#p/dona-frutilla-mini) abre su grupo con esa ya elegida. */
let eliSel={},eliG="";
/* La figura con su − / + (la usan estos grupos y «arma tu equipo», más abajo). sinPr: sin precio en cada una. */
const eliTile=(p,g,sinPr)=>`<div class="ani" data-a="${p.slug}"><button class="ani-ft" data-as="${p.slug}" aria-label="Agregar ${esc(p.nombre)}">${img(p)}<b>${esc(p.nombre.replace(/ mini$/,""))}</b>${sinPr?"":`<span class="eli-pr">${clp(p.precio)}</span>`}<small class="eli-tam">${esc(p.tam)}</small></button>
        <div class="cant"><button data-ar="${p.slug}" aria-label="Quitar ${esc(p.nombre)}">−</button><span></span><button data-as="${p.slug}" aria-label="Agregar ${g.g==="a"?"otra":"otro"} ${esc(p.nombre)}">+</button></div></div>`;
const eliMarca=v=>v.querySelectorAll(".ani").forEach(a=>{const c=eliSel[a.dataset.a]||0;a.classList.toggle("en",c>0);a.querySelector(".cant span").textContent=c});
function eliEnlaza(v,pinta){v.querySelectorAll("[data-as]").forEach(b=>b.onclick=()=>{eliSel[b.dataset.as]=(eliSel[b.dataset.as]||0)+1;pinta()});
  v.querySelectorAll("[data-ar]").forEach(b=>b.onclick=()=>{const s=b.dataset.ar;if(eliSel[s]&&--eliSel[s]<1)delete eliSel[s];pinta()})}
const eliN=()=>Object.values(eliSel).reduce((a,b)=>a+b,0);
function vistaElige(g,p0){
  const L=eligeL(g),t=eligeTarj(g),una=g.g==="a"?"una":"uno";if(eliG!==g.id){eliG=g.id;eliSel={}}
  modo("en-ficha",g.tema);window.scrollTo({top:0,behavior:"instant"});medir("ViewContent",{content_name:g.tema+" mini",value:p0?p0.precio:t.precio,currency:"CLP"});
  const n=eliN,tot=()=>L.reduce((a,p)=>a+p.precio*(eliSel[p.slug]||0),0);
  if(p0&&eligeDe(p0)===g&&!n())eliSel={[p0.slug]:1};
  const otros=visibles().filter(x=>x.cat==="Figuras 3D mini"&&x.slug!==g.id&&x.precio).sort((a,b)=>(b.eli||b.ani||0)-(a.eli||a.ani||0)).slice(0,8);
  const v=document.getElementById("vista");
  v.innerHTML=`<div class="ficha ficha-ani">
  <div class="f-top"><div class="f-galeria"><div class="f-hero"><img src="${t.foto}" alt="${esc(g.tema)} en mini bloques"></div></div>
    <div class="f-info"><div class="eyebrow">Figuras 3D mini</div><h1 class="serif">${g.tit}</h1>
      <div class="datos"><span class="dato dato-dim">🧊 Figura 3D</span><span class="dato">📏 ${g.tam}</span><span class="dato">Desde ${clp(t.precio)} cada ${una}</span></div>
      <div class="v-tit" style="margin-top:18px">Elige cuáles <span class="ani-cuenta" data-ac></span></div>
      <p class="nota" style="margin:2px 0 0">Toca ${g.g==="a"?"la":"el"} que te guste. Puedes mezclar y repetir.</p>
      <div class="ani-grilla">${L.map(p=>eliTile(p,g)).join("")}</div>
      <div class="cta-info"><button class="btn-grande" data-acta></button></div>
      <ul class="confianza"><li>📦 Cada ${una} llega con sus piezas y su grilla de armado</li><li>🧩 Siempre van piezas de más</li><li>🚚 Santiago 1 a 3 días hábiles · regiones 2 a 6 (Aysén y Magallanes 5 a 10)</li><li>💬 Confirmas y pagas por WhatsApp, con Javi y Caro</li></ul>
    </div></div>
  <div class="bloque faq"><h3>Preguntas</h3>
    <details><summary>¿Vienen armad${g.g}s?</summary><p>No: ${g.g==="a"?"las":"los"} armas tú, capa por capa, con la grilla de armado. Esa es la gracia.</p></details>
    <details><summary>¿Cuánto sale el envío?</summary><p>En Santiago es gratis desde ${clp(GRATIS_DESDE)} y a todo Chile desde ${clp(GRATIS_CHILE)}. Bajo eso, lo ves en tu pedido antes de confirmar.</p></details></div>
  ${otros.length?`<div class="bloque"><h3>También te puede gustar</h3><div class="otros">${otros.map(tarjeta).join("")}</div></div>`:""}
  </div><div class="barra-fija"><button class="btn-grande" data-acta></button></div>`;
  const pinta=()=>{const k=n();v.querySelector("[data-ac]").textContent=k;
    eliMarca(v);
    v.querySelectorAll("[data-acta]").forEach(b=>{b.disabled=!k;b.textContent=k?`Agregar al pedido · ${clp(tot())}`:`Elige tu ${g.una}`})};
  eliEnlaza(v,pinta);
  v.querySelectorAll("[data-acta]").forEach(b=>b.onclick=()=>{Object.entries(eliSel).forEach(([s,c])=>agregar(s,c,true));eliSel={};fijarMeta();paso=0;location.hash="#pedido"});
  pinta();
}

/* ---------- Ficha «Animalitos» (Caro, 24-dic-2026) ----------
   Se elige el pack (4 u 8; precio en la planilla, filas «Pack N animalitos») o sueltos, y después cuáles; se pueden repetir.
   Al carro entra cada animalito como producto y el descuento lo pone pedido.js (descAni). Un link a un animalito (#p/pandita-mini) abre
   esta ficha con ese ya elegido. */
let aniSel={},aniMeta=4;
function vistaAnimalitos(p0){
  const L=P.filter(p=>esAni(p)&&p.precio&&!p.oculto),T=Object.keys(PRECIO_PACK_ANI).map(Number).sort((a,b)=>a-b),u=uAni();
  modo("en-ficha","Animalitos");window.scrollTo({top:0,behavior:"instant"});medir("ViewContent",{content_name:"Animalitos",value:u,currency:"CLP"});
  if(aniMeta&&!T.includes(aniMeta))aniMeta=T[0]||0;
  const n=()=>Object.values(aniSel).reduce((a,b)=>a+b,0);
  if(p0&&esAni(p0)&&!n()){aniSel={[p0.slug]:1};aniMeta=0} /* link de un animalito: se puede llevar solo ese (Caro) */
  const otros=visibles().filter(x=>x.cat==="Figuras 3D mini"&&!x.ani&&x.precio).slice(0,8);
  document.getElementById("vista").innerHTML=`<div class="ficha ficha-ani">
  <div class="f-top"><div class="f-galeria"><div class="f-hero"><img src="fotos/animalitos.jpg" alt="Animalitos en mini bloques"></div></div>
    <div class="f-info"><div class="eyebrow">Figuras 3D mini</div><h1 class="serif">Animalitos,<br>armados por ti.</h1>
      <div class="datos"><span class="dato dato-dim">🧊 Figura 3D, de pie</span><span class="dato">📏 ≈ 5 a 7 cm de alto</span><span class="dato">🧩 +460 piezas cada uno</span></div>
      <div class="variantes"><div class="v-tit">1 · ¿Cuántos quieres?</div><div class="v-ops ani-ops"><button class="v-op" data-am="0"><b>1 animalito</b><span class="v-precio">${clp(u)}</span><span>O los que quieras, a ${clp(u)} cada uno</span></button>${T.map(k=>{const pr=PRECIO_PACK_ANI[k];return `<button class="v-op" data-am="${k}"><b>${k===L.length?"Los ":""}${k} animalitos</b><span class="v-precio">${clp(pr)}</span><span>Ahorras ${clp(u*k-pr)}${pr>=GRATIS_CHILE?" · envío gratis a todo Chile":pr>=GRATIS_DESDE?" · envío gratis en Santiago":""}</span></button>`}).join("")}</div></div>
      <div class="v-tit" style="margin-top:18px">2 · Elige cuáles <span class="ani-cuenta" data-ac></span></div>
      <p class="nota" style="margin:2px 0 0">Toca el que te guste. Puedes repetir.</p>
      <div class="ani-grilla">${L.map(p=>`<div class="ani" data-a="${p.slug}"><button class="ani-ft" data-as="${p.slug}" aria-label="Agregar ${esc(p.nombre)}">${img(p)}<b>${esc(p.nombre.replace(/ mini$/,""))}</b></button>
        <div class="cant"><button data-ar="${p.slug}" aria-label="Quitar ${esc(p.nombre)}">−</button><span></span><button data-as="${p.slug}" aria-label="Agregar otro ${esc(p.nombre)}">+</button></div></div>`).join("")}</div>
      <div class="cta-info"><button class="btn-grande" data-acta></button></div>
      <ul class="confianza"><li>📦 Cada animalito llega con sus piezas y su grilla de armado</li><li>🧩 Siempre van piezas de más</li><li>🚚 Santiago 1 a 3 días hábiles · regiones 2 a 6 (Aysén y Magallanes 5 a 10)</li><li>💬 Confirmas y pagas por WhatsApp, con Javi y Caro</li></ul>
    </div></div>
  <div class="bloque faq"><h3>Preguntas</h3>
    <details><summary>¿Vienen armados?</summary><p>No: los armas tú, capa por capa, con la grilla de armado. Esa es la gracia.</p></details>
    <details><summary>¿Puedo llevar más de 8?</summary><p>Sí. Al agregar más, el descuento de los packs se suma solo en tu pedido (12 = pack de 8 + pack de 4).</p></details></div>
  ${otros.length?`<div class="bloque"><h3>También te puede gustar</h3><div class="otros">${otros.map(tarjeta).join("")}</div></div>`:""}
  </div><div class="barra-fija"><button class="btn-grande" data-acta></button></div>`;
  const v=document.getElementById("vista");
  const pinta=()=>{const k=n(),falta=aniMeta?aniMeta-k:(k?0:1);
    v.querySelectorAll("[data-am]").forEach(b=>b.classList.toggle("sel",+b.dataset.am===aniMeta));
    v.querySelector("[data-ac]").textContent=aniMeta?`${k} de ${aniMeta}`:`${k}`;
    v.querySelectorAll(".ani").forEach(a=>{const c=aniSel[a.dataset.a]||0;a.classList.toggle("en",c>0);a.querySelector(".cant span").textContent=c});
    v.querySelectorAll("[data-acta]").forEach(b=>{b.disabled=falta>0;b.textContent=falta>0?(aniMeta?`Te falta${falta>1?"n":""} ${falta} animalito${falta>1?"s":""}`:"Elige tu animalito"):`Agregar al pedido · ${clp(u*k-descAniN(k))}`})};
  v.querySelectorAll("[data-am]").forEach(b=>b.onclick=()=>{const antes=aniMeta;aniMeta=+b.dataset.am;
    if(aniMeta===L.length&&antes!==aniMeta)aniSel=Object.fromEntries(L.map(p=>[p.slug,1]));else if(antes===L.length&&aniMeta!==antes)aniSel={}; /* los 20 = uno de cada uno, ya elegidos */
    while(aniMeta&&n()>aniMeta){const s=Object.keys(aniSel).pop();if(--aniSel[s]<1)delete aniSel[s]}pinta()});
  v.querySelectorAll("[data-as]").forEach(b=>b.onclick=()=>{if(aniMeta&&n()>=aniMeta){const m=T.find(t=>t>aniMeta);toast(`Ya elegiste tus ${aniMeta}. ${m?`¿Quieres más? Elige el pack de ${m}`:"Si quieres más, elige «1 animalito» y suma los que quieras"}`);return}
    aniSel[b.dataset.as]=(aniSel[b.dataset.as]||0)+1;pinta()});
  v.querySelectorAll("[data-ar]").forEach(b=>b.onclick=()=>{const s=b.dataset.ar;if(aniSel[s]&&--aniSel[s]<1)delete aniSel[s];pinta()});
  v.querySelectorAll("[data-acta]").forEach(b=>b.onclick=()=>{Object.entries(aniSel).forEach(([s,c])=>agregar(s,c,true));aniSel={};aniMeta=T[0]||0;fijarMeta();embApaga();paso=0;location.hash="#pedido"});
  pinta();
}

/* ---------- Embudo «A pedido / Tu mascota» (rama P, 25-dic-2026) ----------
   Dos entradas con el mismo molde: la mascota y el escudo/logo a pedido. Paso 1 = la ficha (#p/<slug>) convertida en landing; los demás
   pasos (T.etapas) son #p/<slug>/<etapa>, una pregunta por pantalla, y el último termina en WhatsApp con todo escrito. Sin carrito ni pago.
   Solo se ve al ENTRAR DIRECTO a la ficha (anuncio, link) y sin nada en el pedido. Quien llega desde el catálogo, la portada u otra página
   nuestra, o ya lleva algo, ve la ficha de siempre (vistaFicha).
   AP = estado en esta pestaña (sessionStorage «aureo-ap»): on, va (hasta qué paso llegó, por producto) y d (lo que respondió: nombre de la
   mascota, si es regalo, para cuándo) y sol (llave y N° de la solicitud). El nombre, teléfono, región y comuna de «Tus datos» quedan solo
   en memoria (apK), nunca en el navegador, como dice /privacidad/. Todo viaja a nuestra base (POST /api/solicitud) al tocar «Seguir» ahí,
   aunque la persona no llegue a WhatsApp. Nada de lo escrito va a la medición.
   Lo que falta confirmar (repuestos, gancho, plazos) no se dice. */
let AP={on:false};try{AP=JSON.parse(sessionStorage.getItem("aureo-ap")||"null")||{on:false}}catch(e){AP={on:false}}
let apY=0,apPrevia=false,apK={nom:"",tel:"",reg:"Metropolitana",com:""},apUlt={},apVez=0;
const apGuardar=()=>{try{sessionStorage.setItem("aureo-ap",JSON.stringify(AP))}catch(e){}};
/* Carga nueva (no refrescar ni volver atrás): directo a una ficha y sin venir de una página nuestra. */
try{if(!performance.navigation||performance.navigation.type===0){AP={on:/^#p\//.test(location.hash)&&document.referrer.indexOf(location.origin+"/")!==0};apGuardar()}}catch(e){}
const apEntrada=p=>!p||p.cat!=="Personalizados"?"":esMascota(p)?(p.precio?"mascota":""):/a pedido/i.test(p.nombre)?"logo":"";
const AP_IMG=LANDING_BASE+"a-pedido/";
const apFoto=(f,w,h,alt,cls,ya)=>`<img class="${cls||""}" src="${AP_IMG}${f}.jpg" width="${w}" height="${h}" alt="${alt}"${ya?"":` loading="lazy"`}>`;
const apParAlt=que=>`${que}: a la izquierda la imagen que nos llegó, a la derecha el diseño en mini bloques`;
const apParImg=(img,que)=>`<img src="${esc(img)}" width="1000" height="533" alt="${esc(apParAlt(que))}" loading="lazy">`;
/* Rotador de pares (MASCOTA_PARES y LOGO_EJEMPLOS, config.js): uno cada 3 s con fundido. El alto queda reservado. La primera imagen carga al tiro;
   las demás recién cuando terminó de cargar la página, y la que no carga se salta. Tocar la imagen (o ⏸) lo pausa. Con «reducir movimiento»
   no avanza solo: se pasa con los puntitos o tocando la imagen. Con un solo par es la imagen fija de siempre. */
const AP_CADA=3000;
const apQuieto=()=>!!(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches);
const apLamina=(x,i)=>{const s=i?"data-src":"src",c=i?"":" principal",alt=esc(apParAlt(x.que||"Tu mascota"));
  return x.img?`<img class="ap-comp${c}" ${s}="${esc(x.img)}" width="1000" height="533" alt="${alt}">`
    :`<div class="ap-dupla"><figure><img class="${c.trim()}" ${s}="${esc(x.foto)}" width="600" height="600" alt="${alt}"><figcaption>Así nos llegó</figcaption></figure><i aria-hidden="true">→</i><figure><img ${s}="${esc(x.armada)}" width="600" height="600" alt=""><figcaption>Así quedó en mini bloques</figcaption></figure></div>`};
const apRota=L=>L.length<2?`<div class="ap-marco"><div class="ap-lam on">${apLamina(L[0],0)}</div></div>`
  :`<div class="ap-rota" role="group" aria-label="Ejemplos: así nos llegó y así quedó"><div class="ap-marco">${L.map((x,i)=>`<div class="ap-lam${i?"":" on"}" aria-hidden="${i?"true":"false"}">${apLamina(x,i)}</div>`).join("")}</div>
    <div class="ap-puntos">${apQuieto()?"":`<button type="button" data-pausa aria-label="Pausar">⏸</button>`}${L.map((x,i)=>`<button type="button" class="pt${i?"":" on"}" data-pt="${i}" aria-label="Ver el ejemplo ${i+1} de ${L.length}"></button>`).join("")}<span aria-hidden="true">${esc(L[0].nombre||"")}</span></div></div>`;
let apReloj=0;
function apGira(L){
  clearInterval(apReloj);const R=document.querySelector("#vista .ap-rota");if(!R)return;
  const lam=[...R.querySelectorAll(".ap-lam")],pt=[...R.querySelectorAll("[data-pt]")],nom=R.querySelector(".ap-puntos span"),bp=R.querySelector("[data-pausa]"),quieto=apQuieto();let en=0,pausa=false;
  const carga=()=>{if(R.isConnected)R.querySelectorAll("[data-src]").forEach(i=>{i.src=i.dataset.src;i.removeAttribute("data-src")})};
  const lista=i=>[...lam[i].querySelectorAll("img")].every(x=>!x.dataset.src&&x.complete&&x.naturalWidth>0);
  const ve=i=>{en=i;lam.forEach((x,j)=>{x.classList.toggle("on",j===i);x.setAttribute("aria-hidden",String(j!==i))});pt.forEach((x,j)=>x.classList.toggle("on",j===i));nom.textContent=L[i].nombre||""};
  const sigue=()=>{for(let k=1;k<lam.length;k++){const i=(en+k)%lam.length;if(lista(i)){ve(i);return}}};
  const reloj=()=>{clearInterval(apReloj);if(!pausa&&!quieto)apReloj=setInterval(()=>{if(!R.isConnected){clearInterval(apReloj);return}if(!document.hidden)sigue()},AP_CADA)};
  const para=si=>{pausa=si;if(bp){bp.textContent=si?"▶":"⏸";bp.setAttribute("aria-label",si?"Seguir":"Pausar")}reloj()};
  R.querySelector(".ap-marco").onclick=()=>{if(quieto)sigue();else para(!pausa)};
  if(bp)bp.onclick=()=>para(!pausa);
  pt.forEach((b,i)=>b.onclick=()=>{carga();para(true);ve(i)});
  if(document.readyState==="complete")carga();else window.addEventListener("load",carga,{once:true});
  reloj()}
/* Precio de la mascota: el rango de MASCOTA_RANGO (config.js). Sin confirmar: amarillo en vista previa; en la web pública, el de la planilla. */
const apRangoSi=()=>MASCOTA_RANGO.confirmado||VISTA_PREVIA;
const apRango=p=>{if(!apRangoSi())return clp(p.precio);const t=`${clp(MASCOTA_RANGO.desde)} a ${clp(MASCOTA_RANGO.hasta)}`;return MASCOTA_RANGO.confirmado?t:`<mark class="ap-falta">${t}</mark>`};
const apOpc=(o,i)=>`<span class="ap-det" aria-hidden="true">${"<i></i>".repeat([4,16,64][i])}</span><b>${o.nom}</b><span class="ap-tx">${o.txt}</span>`;
/* Guía de la foto: dibujos hechos aquí mismo (SVG) mientras no haya fotos reales (MASCOTA_GUIA_FOTO, config.js). que = "mascota" | "logo" */
const AP_DIB={
  mascota:`<path d="M37 30 24 12q-9 14 0 34zM83 30l13-18q9 14 0 34z" fill="#6f4a2a"/><ellipse cx="60" cy="44" rx="31" ry="29" fill="#c98d4f"/><ellipse cx="60" cy="56" rx="17" ry="13" fill="#f4e6d0"/><circle cx="48" cy="40" r="4" fill="#111"/><circle cx="72" cy="40" r="4" fill="#111"/><ellipse cx="60" cy="50" rx="6" ry="4.5" fill="#111"/><path d="M60 55v5m-7 1q7 5 14 0" stroke="#111" stroke-width="2" fill="none"/>`,
  cuerpo:`<path d="M84 74q16-4 14-20" stroke="#c98d4f" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M42 84q0-38 20-38t24 38z" fill="#c98d4f"/><path d="M52 84V62m14 22V62" stroke="#a87038" stroke-width="2"/><ellipse cx="62" cy="68" rx="7" ry="12" fill="#f4e6d0"/><g transform="translate(29 3) scale(.55)"><path d="M37 30 24 12q-9 14 0 34zM83 30l13-18q9 14 0 34z" fill="#6f4a2a"/><ellipse cx="60" cy="44" rx="31" ry="29" fill="#c98d4f"/><ellipse cx="60" cy="56" rx="17" ry="13" fill="#f4e6d0"/><circle cx="48" cy="40" r="4.5" fill="#111"/><circle cx="72" cy="40" r="4.5" fill="#111"/><ellipse cx="60" cy="50" rx="6" ry="4.5" fill="#111"/></g>`,
  logo:`<path d="M60 10 92 20v26q0 24-32 36-32-12-32-36V20z" fill="#1f5fa8" stroke="#b8924a" stroke-width="4"/><path d="M30 34h60v14H30z" fill="#fff"/><path d="m60 52 4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" fill="#d9b36a"/>`};
const apDib=(que,modo)=>{const D=AP_DIB[que],g={si:D,oscura:`<g opacity=".22">${D}</g>`,borrosa:`<g style="filter:blur(4px)">${D}</g>`,lejos:`<g transform="translate(46 50) scale(.24)">${D}</g>`,
    cortada:`<g transform="translate(-42 -14) scale(1.5)">${D}</g>`,chueca:`<g transform="translate(34 2) skewY(-20) scale(.55 1)"><g transform="translate(-10 18)">${D}</g></g>`}[modo];
  return `<svg viewBox="0 0 120 90" aria-hidden="true"><path fill="${modo==="oscura"?"#17191d":"#e6eef3"}" d="M0 0h120v90H0z"/>${modo==="si"?`<circle cx="106" cy="13" r="7" fill="#f6c445"/>`:""}${g}</svg>`};
const apFig=([que,modo,txt])=>`<figure class="${modo==="si"?"si":"no"}">${apDib(que,modo)}<figcaption><b>${modo==="si"?"✓":"✕"}</b> ${txt}</figcaption></figure>`;
const apFigFoto=f=>`<figure class="${f.ok?"si":"no"}"><img src="${esc(f.img)}" width="400" height="300" alt="${f.ok?"Así sí":"Así no"}: ${esc(f.txt)}" loading="lazy"><figcaption><b>${f.ok?"✓":"✕"}</b> ${esc(f.txt)}</figcaption></figure>`;
/* Varias mascotas (hasta 4). d.nombre y d.tipo son de la primera; d.mas = las demás [{nombre,tipo}], con nombre opcional y el tipo de la primera
   mientras no lo cambie. Si baja el contador, lo escrito queda guardado por si lo vuelve a subir. */
const AP_MAX=4;
const apN=d=>Math.min(AP_MAX,Math.max(1,d.cant||1));
const apTodas=d=>{const m=d.mas||[],r=[{nombre:d.nombre,tipo:d.tipo}];for(let i=1;i<apN(d);i++){const x=m[i-1]||{};r.push({nombre:x.nombre||"",tipo:x.tipo||d.tipo})}return r};
const apY2=l=>l.length<2?l.join(""):l.slice(0,-1).join(", ")+" y "+l[l.length-1];
const apNombres=d=>apY2(apTodas(d).map(x=>`${x.nombre||"otra, sin nombre"} (${x.tipo.toLowerCase()})`));
/* Escalera del abono (MASCOTA_ESCALERA). Sin confirmar: en pantalla solo en vista previa, en amarillo; en el mensaje, nunca. */
const apEscSi=()=>MASCOTA_ESCALERA.confirmado||VISTA_PREVIA;
const apEscM=t=>MASCOTA_ESCALERA.confirmado?t:`<mark class="ap-falta">${t}</mark>`;
const apEscDe=i=>{const a=MASCOTA_ESCALERA.abono;return a[Math.min(i,a.length-1)]};
const apEscTotal=n=>{let t=0;for(let i=0;i<n;i++)t+=apEscDe(i);return t};
const AP_ORD=["","segunda","tercera","cuarta"];
function apBeneficio(n){
  const g=[],l=[],base=apEscDe(0);
  if(apEscSi()){for(let i=1;i<n;i++){const v=apEscDe(i),u=g[g.length-1];if(v>=base)continue;if(u&&u.v===v)u.q.push("la "+AP_ORD[i]);else g.push({v:v,q:["la "+AP_ORD[i]]})}
    g.forEach(x=>l.push(apEscM(`Por ${apY2(x.q)}, el abono de diseño es ${clp(x.v)}${x.q.length>1?" cada una":""} en vez de ${clp(base)}.`)))}
  if(MASCOTA_ESCALERA.descPorMascota)l.push(`−${clp(MASCOTA_ESCALERA.descPorMascota)} en cada mascota adicional.`);
  return `<b>🐾 Cuéntanos de cada una.</b>${l.length?" "+l.join(" "):""}`}
const apFigs=(T,bien)=>{const F=(T.fotos||[]).filter(f=>!!f.ok===bien);return F.length?F.map(apFigFoto):(bien?T.si:T.no).map(apFig)};
const apGuia=T=>`<div class="ap-guia"><ul>${T.guia.map(x=>`<li>${x}</li>`).join("")}</ul><p class="ap-asi">Así sí</p><div class="ap-dibs">${apFigs(T,true).join("")}</div><p class="ap-asi">Así no</p><div class="ap-dibs ap-3">${apFigs(T,false).join("")}</div></div>`;
const AP_FAQ={
  abono:["¿Qué pasa con los $ABONO?","Es el abono para empezar a diseñar. <b>Se descuentan del total</b>, no se suman."],
  armado:["¿Me llega armado?","No. Lo armas tú, pieza por pieza, con la lámina que te mandamos. Es lo entretenido."],
  noSe:["¿Y si no sé armar?","Si sabes seguir colores, lo armas: la lámina va fila por fila. Y si te trabas, nos escribes por WhatsApp y te ayudamos."],
  muestra:["¿Muestran mi diseño?","Puede salir en nuestra galería. Si prefieres que no se muestre, nos lo dices y no entra."]};
const AP_TXT={
  mascota:{paso:"Tu mascota",etapas:["nombre","datos","imagen"],regalo:true,fotos:MASCOTA_GUIA_FOTO,boton:"La quiero en mini bloques",
    ceja:"El regalo que nadie más tiene",titulo:"Regálale su mascota<br>en mini bloques",bajada:"O date el gusto con la tuya. Pasa de una foto en el celular a la pared, armada pieza por pieza.",
    pares:MASCOTA_PARES,varias:true,precio:p=>`<b>${apRango(p)}</b>${apRangoSi()?`<span class="ap-seg">según el tamaño</span>`:""}`,
    prueba:()=>`<h3>Así se vería en la pared</h3><figure class="ap-fig ap-casa">${apFoto("mascota-colgada",900,1125,"Mascota en mini bloques colgada en la pared de un living")}<figcaption>Imagen referencial</figcaption></figure>`,
    pasosTit:"Así la diseñamos",
    pasos:[["📸","Tómale una foto a la mascota","Con el celular sirve, o usa una que ya tengas. Fíjate en esto:",1],["💬","Nos la mandas por WhatsApp","La miramos y te decimos si es factible diseñarla."],["✏️","Si se puede, partimos a diseñar","Para ver tu diseño solo abonas $ABONO, y se descuentan del total. Lo ves antes de comprarlo."],
      ["🎨","Te mandamos 3 diseños, en 3 tamaños","Uno simple, uno medio y uno con mucho detalle, para que elijas el que más te guste."],["📦","Llega la caja, y a armarla","Con las piezas clasificadas por color y la lámina para armarla, pieza por pieza."]],
    guia:["☀️ <b>Buena luz:</b> de día, cerca de una ventana","👀 <b>De frente o tres cuartos,</b> que se le vea bien la cara","🐾 <b>Cuerpo entero,</b> si la quieres completa","🔍 <b>Bien enfocada</b> y sin filtros","🖼️ <b>Fondo simple</b>"],
    si:[["mascota","si","La cara, de frente"],["cuerpo","si","Cuerpo entero"]],no:[["mascota","oscura","Oscura"],["mascota","borrosa","Borrosa"],["cuerpo","lejos","Muy lejos"]],
    opciones:true,galeria:()=>apGaleria(),
    porque:["¿Por qué este regalo<br><em>y no otro?</em>","Hay mil fotos en el celular y ninguna en la pared. Y es un hijo perruno. O gatuno.",
      [["🐾","Es su mascota","No es una cualquiera: se diseña con su foto."],["🧱","Se arma","No se abre y listo. Se va haciendo a mano, pieza por pieza."],["🖼️","Queda en la pared","No se guarda en un cajón: queda a la vista."]]],
    quienTit:"Para ti, o para regalar",
    quien:[["🐶","Para ti","Que la quieres como a un hijo. La armas tú y queda en tu pared."],["🎁","Para regalar","A tu mamá, a tu pareja o al amigo que habla de su perro todo el día. La mandamos directo a quien la recibe."]],
    faq:[["¿La pueden mandar directo?","Sí, la mandamos directo a quien la recibe. Nos dices a dónde en el chat."],AP_FAQ.abono,["¿Se puede con cualquier foto?","Casi. Mándanos la foto y te decimos si se puede."],AP_FAQ.noSe,AP_FAQ.armado,AP_FAQ.muestra],
    preg:{tit:"Cuéntanos de tu mascota",campo:"Nombre de la mascota",ph:"Ej.: Polo",tipos:["Perro","Gato","Otro"],ico:["🐶","🐱","🐾"]},
    tit2:"¿Tienes la foto a mano?",sirve:"Con buena luz, bien enfocada, sin filtros y donde se le vea bien la cara.",
    res:(p,d)=>[apN(d)>1?["Mascotas",esc(apNombres(d))]:["Mascota",esc(d.nombre)+" · "+esc(d.tipo)],["Para regalo",d.regalo?"Sí"+(d.para?", para "+esc(d.para):""):"No"]].concat(apCuandoRes(d),[["Precio",apRango(p)+(apN(d)>1?" cada una":"")+(apRangoSi()?", según el tamaño":"")]]),
    chat:["Mandas la foto","Te decimos si se puede","Abonas $ABONO por el diseño (se descuentan del total)","Te mandamos 3 diseños, en 3 tamaños, y eliges el que más te guste"],
    boton2:"Seguir por WhatsApp y mandar la foto",
    /* Con 2 o más, la última pantalla habla en plural */
    plural:d=>({tit2:"¿Tienes las fotos a mano?",boton2:"Seguir por WhatsApp y mandar las fotos",no2:"Todavía no las tengo",
      chat:["Mandas una foto de cada una","Te decimos si se puede",apEscSi()?`Abonas ${apEscM(clp(apEscTotal(apN(d))))} por el diseño de las ${apN(d)} (se descuentan del total)`:`Abonas por el diseño (se descuenta del total). Cuánto sería por las ${apN(d)}, te lo decimos en el chat`,"Te mandamos 3 diseños, en 3 tamaños, y eliges el que más te guste"]}),
    wa:d=>[apN(d)>1?`Hola! Quiero ${apN(d)} mascotas en mini bloques.`:"Hola! Quiero una mascota en mini bloques."].concat(apNum("mascota"),["",apN(d)>1?`- Mascotas: ${apNombres(d)}`:`- Mascota: ${d.nombre} (${d.tipo.toLowerCase()})`,`- Para regalo: ${d.regalo?"sí"+(d.para?", para "+d.para:""):"no"}`],apCuandoWA(d),[apN(d)>1?"- Les mando las fotos por aquí.":"- Les mando la foto por aquí.","",apN(d)<2?"Sé que se parte con un abono de $ABONO por el diseño, que se descuenta del total. ¿Cómo seguimos?":MASCOTA_ESCALERA.confirmado?`Sé que se parte con un abono de ${clp(apEscTotal(apN(d)))} por el diseño de las ${apN(d)}, que se descuenta del total. ¿Cómo seguimos?`:`Sé que se parte con un abono por el diseño, que se descuenta del total. ¿Cuánto sería por las ${apN(d)}?`]).join("\n")},
  logo:{paso:"Tu diseño",etapas:["nombre","datos","imagen"],boton:"Quiero el mío",
    ceja:"Tu escudo, tu logo, tu mascota",titulo:"Si existe,<br>lo armamos",bajada:"Mándanos la imagen y la pasamos a mini bloques. Tú lo armas en casa.",
    pares:LOGO_EJEMPLOS.slice(-1).concat(LOGO_EJEMPLOS.slice(0,-1)),precio:()=>`<b>Desde ${clp(A_PEDIDO.desde)}</b>`,
    pasosTit:"Así lo diseñamos",
    pasos:[["🖼️","Busca tu escudo, insignia o logo","Una foto sirve. Fíjate en esto:",1],["💬","Nos lo mandas por WhatsApp","Lo miramos y te decimos si es factible diseñarlo."],["✏️","Si se puede, partimos a diseñar","Para ver tu diseño solo abonas $ABONO, y se descuentan del total. Lo ves antes de comprarlo."],
      ["🎨","Te mostramos cómo queda y cuánto sale","Mientras más detalle, más piezas y más valor. Lo decides antes de que armemos la caja."],["📦","Te llega la caja y lo armas tú","Con las piezas clasificadas por color y la lámina para armarlo, pieza por pieza."]],
    guia:["🔍 <b>La más grande y clara</b> que tengas","👀 <b>De frente</b> y sin cortar","📱 <b>Una foto de pantalla</b> sirve"],
    si:[["logo","si","De frente y completo"]],no:[["logo","borrosa","Borrosa"],["logo","cortada","Cortada"],["logo","chueca","De lado"]],
    porque:["¿No está el tuyo?<br><em>Mándanos el logo.</em>","Tenemos decenas de escudos de equipos. Pero el de tu club de barrio no está. Ni el de la escuela de fútbol de tu hijo, ni el de tu liga de los sábados, ni el logo de tu empresa. Ese lo hacemos a pedido.",
      [["🛡️","Es el tuyo","Se diseña con tu imagen."],["🧱","Se arma","Lo vas haciendo con tus manos, pieza por pieza."],["🖼️","Queda en la pared","En la sede, en la oficina o en tu casa."]]],
    galeria:()=>`<h3>Así nos llegó → así quedó</h3><div class="ap-pares">${LOGO_EJEMPLOS.map(x=>apParImg(x.img,x.que)).join("")}</div><p class="nota">A la derecha, el diseño como te lo mostramos antes de armar la caja.</p><figure class="ap-fig">${apFoto("collage",1000,1198,"Quince diseños a pedido en mini bloques: escudos, monogramas, un nombre y una mascota")}</figure>`,
    quienTit:"Para el que quiere ver lo suyo en la pared",
    quien:[["⚽","Clubes de barrio y equipos de los sábados","El escudo de tu club, en la pared de la sede o de tu casa."],["🏅","Escuelas de fútbol y ligas","Un regalo para el que dirige o para el que se va."],
      ["🛡️","Empresas, colegios, cursos, scouts, bomberos","La insignia o el logo, en mini bloques."],["🎁","El regalo que nadie más tiene","El escudo del club de su papá, hecho para él."]],
    faq:[["¿Cuánto cuesta?",`<b>Los escudos a pedido van desde ${clp(A_PEDIDO.desde)}.</b> Mientras más detalle, más piezas y más valor. Cuando te mostramos cómo queda, ya sabes el precio exacto.`],AP_FAQ.abono,["¿Se puede hacer cualquier cosa?","Casi. Mándanos la imagen y te decimos si se puede."],["¿Pueden usar el logo de mi empresa o mi club?","Es tu logo: lo armamos tal cual lo mandas."],AP_FAQ.noSe,AP_FAQ.armado,AP_FAQ.muestra],
    preg:{tit:"¿De qué es y cómo se llama?",campo:"Nombre",ph:"Ej.: el nombre de tu club",tipos:["Club","Escuela","Empresa","Otro"],ico:["⚽","🏅","🛡️","✨"]},
    tit2:"¿Tienes la imagen a mano?",sirve:"La más grande y clara que tengas: de frente y sin cortar. Una foto de pantalla sirve.",
    res:(p,d)=>[["Qué pides",`Escudo o logo · ${esc(d.nombre)} (${esc(d.tipo.toLowerCase())})`]].concat(apCuandoRes(d),[["Precio",`Desde ${clp(A_PEDIDO.desde)}, según el detalle`]]),
    chat:["Mandas la imagen","Te decimos si se puede","Abonas $ABONO por el diseño (se descuentan del total)","Te mostramos cómo queda y cuánto sale, antes de armar la caja"],
    boton2:"Seguir por WhatsApp y mandar mi imagen",
    wa:d=>["Hola! Quiero que armen mi escudo/logo en mini bloques."].concat(apNum("logo"),["",`- Es de: ${d.nombre} (${d.tipo.toLowerCase()})`],apCuandoWA(d),["- Les mando la imagen por aquí.","","Sé que se parte con un abono de $ABONO por el diseño, que se descuenta del total. ¿Cómo seguimos?"]).join("\n")}};
/* «¿Para cuándo lo necesitas?» (opcional). Va en la solicitud y en el mensaje de WhatsApp: a la medición llega qué botón tocó, nunca la fecha. No promete plazos. */
const AP_CUANDO=[["sin-apuro","Sin apuro"],["2-semanas","En unas 2 semanas"],["1-mes","En un mes"],["fecha","Tengo fecha"]];
const apHoy=()=>{const f=new Date();return f.getFullYear()+"-"+("0"+(f.getMonth()+1)).slice(-2)+"-"+("0"+f.getDate()).slice(-2)};
/* «14 de enero»; vacío si no hay fecha o ya pasó */
const apFecha=d=>{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(d.fecha||"");return m&&d.fecha>=apHoy()?Number(m[3])+" de "+["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"][m[2]-1]:""};
const apCuando=d=>{const o=AP_CUANDO.filter(x=>x[0]===d.cuando)[0];return !o?"":o[0]==="fecha"?apFecha(d):o[1].toLowerCase()};
const apCuandoRes=d=>{const c=apCuando(d);return c?[["Para cuándo",c.charAt(0).toUpperCase()+c.slice(1)]]:d.cuando==="fecha"?[["Para cuándo","Una fecha, la dices en el chat"]]:[]};
const apCuandoWA=d=>{const c=apCuando(d);return c?[`- Lo necesito${d.cuando==="fecha"?" para":""}: ${c}`]:d.cuando==="fecha"?["- Lo necesito para una fecha: se las digo por aquí."]:[]};
/* La llama ruta() (app.js). true = esta dirección la dibujó el embudo. */
function apRuta(h){
  /* 27-dic-2026: la sección «Tu mascota» / «Diseño a pedido» del menú tiene un solo producto: se entra directo a su landing. */
  const sec=h==="#c/mascotas"?"mascota":h==="#c/a-pedido"?"logo":"";
  if(sec&&!EQUIPO&&!carro.length&&!camisetas.length){const u=P.filter(x=>apEntrada(x)===sec);if(u.length===1&&P.filter(x=>x.cat==="Personalizados"&&(sec==="mascota")===esMascota(x)).length===1){AP.on=true;apGuardar();location.replace("#p/"+u[0].slug);return true}}
  const m=h.match(/^#p\/([^\/]+)(?:\/([a-z]+))?$/),p=m?porSlug(m[1]):null,e=apEntrada(p);apPrevia=false;
  if(!e){if(AP.on){AP.on=false;apGuardar()}return false}
  const k=m[2]?AP_TXT[e].etapas.indexOf(m[2])+1:0,ficha=()=>{location.replace("#p/"+p.slug);return true};
  if(EQUIPO||carro.length||camisetas.length){if(AP.on){AP.on=false;apGuardar()}return m[2]?ficha():false}
  if(!AP.on){AP.on=true;apGuardar()}   /* 27-dic-2026: la landing sale siempre (también llegando desde el catálogo), no solo entrando directo */
  if(m[2]==="imagen"&&!apK.tel&&!apSol(e).id){location.replace("#p/"+p.slug+"/datos");return true}   /* refrescó sin alcanzar a guardar */
  if(m[2]&&(!k||(AP.va&&AP.va[p.slug]||0)<k))return ficha();   /* a un paso solo se llega respondiendo los anteriores */
  if(k)apPaso(p,e,k);else apLanding(p,e);
  return true}
const apDatos=e=>{AP.d=AP.d||{};return AP.d[e]=AP.d[e]||{nombre:"",tipo:"",para:"",regalo:false,cuando:"",fecha:""}};
/* ---------- Solicitud guardada en nuestra base (POST /api/solicitud, api/worker.js) ----------
   llave: número al azar que la identifica; si llega dos veces es la misma. Si ya salió a WhatsApp y cambia de mascota o de club, es otra. */
const apSol=e=>{AP.sol=AP.sol||{};return AP.sol[e]=AP.sol[e]||{}};
const apNum=e=>{const id=apSol(e).id;return id?["SOLICITUD "+id]:[]};
const apLlave=()=>{let s="";try{const a=new Uint8Array(16);crypto.getRandomValues(a);a.forEach(x=>{s+=("0"+x.toString(16)).slice(-2)})}catch(x){while(s.length<32)s+=Math.floor(Math.random()*16).toString(16)}return s};
function apSolicitud(e){
  const d=apDatos(e),que=d.tipo+"|"+d.nombre,o=(location.search.match(/[?&]o=([\w-]{1,30})/)||[])[1]||"";let s=apSol(e);
  if(!s.llave||(s.fin&&s.que!==que))s=AP.sol[e]={llave:apLlave()};
  s.que=que;apGuardar();
  return Object.assign({tipo:"solicitud",llave:s.llave,rama:e,que:d.nombre,especie:d.tipo},AP_TXT[e].varias?{cantidad:apN(d),mascotas:apTodas(d)}:{},{esRegalo:!!d.regalo,paraQuien:d.regalo?d.para:"",paraCuando:d.cuando||"",fecha:d.cuando==="fecha"&&apFecha(d)?d.fecha:"",
    cliente:{nombre:apK.nom,tel:apK.tel,region:apK.reg,comuna:apK.com},origen:o})}
/* En segundo plano: el embudo sigue aunque falle. Reintenta como copiaCloudflare (3 s, 10 s, 30 s, 90 s); si se manda de nuevo, el anterior se bota. */
function apEnvia(e,p,n,vez){
  if(VISTA_PREVIA){apSol(e).id="AP-PRUEBA";apGuardar();return}
  if(typeof API_BASE==="undefined"||!API_BASE||vez!==apVez)return;
  const otra=()=>{if(n<4)setTimeout(()=>apEnvia(e,p,n+1,vez),[3e3,1e4,3e4,9e4][n])};
  try{fetch(API_BASE+"/solicitud",{method:"POST",keepalive:true,headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(p)})
    .then(r=>{if(r.status>=500||r.status===429){otra();return null}return r.json()})
    .then(r=>{const s=apSol(e);if(r&&r.ok&&s.llave===p.llave){s.id=r.id;apGuardar()}}).catch(otra)}catch(x){otra()}}
/* Pasa al paso k (1 = el primero después de la landing) */
function apSigue(p,e,k){AP.va=AP.va||{};AP.va[p.slug]=Math.max(AP.va[p.slug]||0,k);apGuardar();location.hash="#p/"+p.slug+"/"+AP_TXT[e].etapas[k-1]}
const apMide=(ev,k,e,mas)=>medir(ev,Object.assign({paso:k+1,pantalla:k?AP_TXT[e].etapas[k-1]:"landing",rama:"a-pedido",entrada:e},mas||{}));
const apAbono=t=>t.replace(/\$ABONO/g,clp(A_PEDIDO.abono));
function apLanding(p,e){
  const T=AP_TXT[e];
  modo("en-ficha embudo emb-ap",`Paso 1 de ${T.etapas.length+1} · ${T.paso}`);
  medir("ViewContent",{content_name:p.nombre,value:p.precio||A_PEDIDO.desde,currency:"CLP"});apMide("EmbudoPaso",0,e);
  document.getElementById("vista").innerHTML=apAbono(`<div class="ficha ap">
  <div class="f-top"><div class="f-galeria">${apRota(T.pares)}</div>
    <div class="f-info"><div class="eyebrow">${T.ceja}</div><h1 class="serif">${T.titulo}</h1><p class="ap-bajada">${T.bajada}</p>
      <div class="f-precio">${T.precio(p)}</div><button type="button" class="btn-grande ap-cta-pc" data-cta-pc>${T.boton}</button></div></div>
  <div class="ap-junta ap-negra${T.prueba?" ap-con-foto":""}">${T.prueba?`<div class="bloque">${T.prueba()}</div>`:""}
  <div class="bloque historia"><div><h3>${T.porque[0]}</h3><p>${T.porque[1]}</p><div class="ap-pq">${T.porque[2].map(([i,t,x])=>`<div><i>${i}</i><b>${t}</b>${x}</div>`).join("")}</div></div></div></div>
  <div class="bloque ap-b-gal ap-g-${e}">${T.galeria()}</div>
  <div class="bloque ap-blanco"><h3>${T.pasosTit}</h3><ol class="ap-pasos">${T.pasos.map(([ic,t,x,g],i)=>`<li><i>${i+1}</i><div><b>${ic} ${t}</b>${x}${g?apGuia(T):""}</div></li>`).join("")}</ol><div class="ap-guia-pc">${apGuia(T)}</div></div>
  ${T.opciones?`<div class="bloque"><h3>Las 3 opciones</h3><p>Una vez que abonas los $ABONO te mandamos 3 diseños, en 3 tamaños, para que elijas el que más te guste. El precio depende del tamaño que elijas${apRangoSi()?", dentro del rango":""}.</p><div class="ap-opcs">${MASCOTA_OPCIONES.map((o,i)=>`<div>${apOpc(o,i)}</div>`).join("")}</div></div>`:""}
  <div class="ap-junta${T.opciones?" ap-blanco":""}"><div class="bloque"><h3>Qué llega y cómo se arma</h3><div class="caja ap-dos"><div><b>🎨</b>Piezas por color, clasificadas</div><div><b>📄</b>Instructivo para armar, impreso y por QR</div></div>
    <p class="ap-somos">Se arma fila por fila, siguiendo los colores de la lámina. Y si te trabas, nos escribes por WhatsApp y te ayudamos.</p></div>
  <div class="bloque"><h3>${T.quienTit}</h3><div class="quien${T.quien.length<3?" ap-dos":""}">${T.quien.map(([i,t,x])=>`<div><i>${i}</i><b>${t}</b>${x}</div>`).join("")}</div></div></div>
  <div class="bloque ap-b-gar${T.opciones?"":" ap-blanco"}"><h3>Nuestras garantías</h3><div class="contador"><div><b>${PEDIDOS}</b>pedidos a todo Chile</div><div><b>Todo Chile</b>despachamos a todas las regiones</div></div><div class="garantias ap-tres">
    <div><i>💬</i><b>Te ayudamos a armarlo</b>Si te trabas, nos escribes y te guiamos.</div><div><i>📦</i><b>Seguimiento</b>Te mandamos el número apenas sale.</div>
    <div><i>🛠️</i><b>Llega bien</b>Si algo llega dañado, te lo solucionamos.</div></div></div>
  <div class="bloque faq${T.opciones?" ap-blanco":""}"><h3>Preguntas</h3>${T.faq.map(([q,r])=>`<details><summary>${q}</summary><p>${r}</p></details>`).join("")}
    <p class="ap-somos">Somos Javi y Caro: te atendemos por WhatsApp, de persona a persona.</p></div>
  </div><div class="barra-fija"><div class="ap-barra-pc"><b>${T.paso}</b><div class="f-precio">${T.precio(p)}</div></div><div class="emb-pie"><button class="btn-grande" data-cta>${T.boton}</button></div></div>`);
  window.scrollTo({top:apY,behavior:"instant"});apY=0;apGira(T.pares);
  const sigue=()=>{apMide("EmbudoDecision",0,e,{decision:"sigue"});apY=window.scrollY;apSigue(p,e,1)},arriba=document.querySelector("#vista [data-cta-pc]");
  document.querySelector("#vista [data-cta]").onclick=sigue;arriba.onclick=sigue;
  /* En PC el botón va arriba, junto al precio; la barra fija aparece recién cuando ese botón deja de verse (ap-arriba, css) */
  if(window.IntersectionObserver){const o=new IntersectionObserver(l=>{if(!arriba.isConnected){o.disconnect();return}
    document.body.classList.toggle("ap-arriba",l[l.length-1].isIntersecting)},{rootMargin:"-56px 0px 0px 0px",threshold:1});o.observe(arriba)}
}
/* Mascotas de ejemplo (MASCOTA_EJEMPLOS, config.js). La última tarjeta invita a la suya, así con un solo ejemplo no queda un hueco. */
const apGaleria=()=>`<h3>Mascotas en mini bloques</h3><div class="ap-gal">${MASCOTA_EJEMPLOS.map(m=>`<figure><div class="ft"><img src="${esc(m.armada)}" width="600" height="600" alt="${esc(m.nombre)} en mini bloques" loading="lazy">${m.foto?`<img class="ori" src="${esc(m.foto)}" width="300" height="300" alt="La foto de ${esc(m.nombre)}" loading="lazy">`:""}</div><figcaption><b>${esc(m.nombre)}</b>${m.ejemplo?"<span>Ejemplo de diseño</span>":""}</figcaption></figure>`).join("")}<div class="ap-tuya"><b class="serif">¿Y la tuya?</b><span>Mándanos la foto</span></div></div>`;
/* Panel de apoyo de los pasos, solo en PC (en el celular no se ve): el par, lo que lleva escrito y qué pasa ahora. Mismos textos de la última pantalla.
   Se vuelve a dibujar con cada respuesta; mientras no diga qué es y cómo se llama, esa línea no sale. */
const apLado=(p,e)=>{const T0=AP_TXT[e],d=apDatos(e),T=T0.plural&&apN(d)>1?Object.assign({},T0,T0.plural(d)):T0,R=T.res(p,d);if(!d.nombre||!d.tipo)R.shift();
  return apAbono(`<h3>Lo que nos llega al chat</h3>${R.map(([a,b])=>`<div class="ap-res"><span>${a}</span><b>${b}</b></div>`).join("")}<div class="ap-chat"><b>Qué pasa ahora</b><ol>${T.chat.map(x=>`<li>${x}</li>`).join("")}</ol></div>`)};
/* Las pantallas después de la landing. k = 1 es la primera; el título dice «Paso k+1 de N». */
function apPaso(p,e,k){
  const T0=AP_TXT[e],d=apDatos(e),T=T0.plural&&apN(d)>1?Object.assign({},T0,T0.plural(d)):T0,et=T.etapas[k-1],v=document.getElementById("vista"),Q=T.preg;
  modo("en-pedido embudo emb-ap",`Paso ${k+1} de ${T.etapas.length+1} · ${et==="nombre"?"Cuéntanos":et==="datos"?"Tus datos":e==="mascota"?"La foto":"Tu imagen"}`);
  window.scrollTo({top:0,behavior:"instant"});apMide("EmbudoPaso",k,e);
  let html="",si="",no="";
  if(et==="nombre"){html=`<h1 class="serif">${Q.tit}</h1><div class="ap-tipos" role="group" aria-label="Qué es">${Q.tipos.map((x,i)=>`<button type="button" class="op${d.tipo===x?" sel":""}" data-tipo="${x}" aria-pressed="${d.tipo===x}"><i>${Q.ico[i]}</i>${x}</button>`).join("")}</div>
    <label class="campo">${Q.campo}<input data-campo="nombre" maxlength="40" autocomplete="off" placeholder="${Q.ph}" value="${esc(d.nombre)}"></label>${T.varias?`
    <div class="ap-cuantas"><span id="apCuantas">¿Cuántas mascotas?</span><div class="cant" role="group" aria-labelledby="apCuantas"><button type="button" data-cant="-1" aria-label="Una menos">−</button><span data-cuantas aria-live="polite"></span><button type="button" data-cant="1" aria-label="Una más">+</button></div></div><div data-mas></div>`:""}${T.regalo?`
    <label class="ap-regalo"><input type="checkbox" data-regalo${d.regalo?" checked":""}><span>🎁 Es para regalo</span></label>
    <label class="campo" data-para${d.regalo?"":" hidden"}>¿Para quién? (opcional)<input data-campo="para" maxlength="40" autocomplete="off" placeholder="Ej.: mi mamá" value="${esc(d.para)}"></label>`:""}
    <div class="ap-cuando" role="group" aria-label="¿Para cuándo lo necesitas? (opcional)"><p>¿Para cuándo lo necesitas? (opcional)</p><div>${AP_CUANDO.map(([c,x])=>`<button type="button" class="op${d.cuando===c?" sel":""}" data-cuando="${c}" aria-pressed="${d.cuando===c}">${x}</button>`).join("")}</div>
      <label class="campo" data-fecha${d.cuando==="fecha"?"":" hidden"}>¿Qué día?<input type="date" min="${apHoy()}" value="${esc(d.fecha||"")}"></label><p class="nota">Así te decimos en el chat si alcanzamos.</p></div>`;
    si=`<button class="btn-grande" data-si>Seguir</button>`}
  else if(et==="datos"){const dias=d.cuando&&d.cuando!=="sin-apuro";
    html=`<h1 class="serif">Tus datos</h1><label class="campo">Nombre<input id="apNom" maxlength="80" autocomplete="name"></label>
    <label class="campo">Teléfono<input id="apTel" type="tel" inputmode="tel" maxlength="20" autocomplete="tel" placeholder="9 1234 5678"></label>
    <label class="campo">Región<select id="apReg">${REGIONES.map(r=>`<option value="${r}">${r} (${NUM_REGION[r]})</option>`).join("")}</select></label>
    <label class="campo">Comuna<select id="apCom"></select></label>
    <label class="campo" id="apComMano" hidden>Escribe tu comuna<input id="apComTxt" maxlength="60" autocomplete="address-level2" placeholder="Ej.: Puerto Varas"></label>
    ${dias?`<p class="ap-envio" id="apEnvio"></p>`:""}
    <p class="nota">Guardamos estos datos para preparar tu diseño y avisarte antes de tu fecha. <a href="privacidad/" target="_blank" rel="noopener">Cómo cuidamos tus datos</a></p>`;
    si=`<button class="btn-grande" data-si>Seguir</button>`}
  else{html=`<h1 class="serif">${T.tit2}</h1><p class="ap-sirve">${T.sirve}</p><div class="ap-dibs ap-4">${[apFigs(T,true)[0]].concat(apFigs(T,false).slice(0,3)).join("")}</div>
    <div class="panel"><h3>Lo que nos llega al chat</h3>${T.res(p,d).map(([a,b])=>`<div class="ap-res"><span>${a}</span><b>${b}</b></div>`).join("")}</div>
    <div class="ap-chat"><b>Qué pasa ahora</b><ol>${T.chat.map(x=>`<li>${x}</li>`).join("")}</ol></div>
    <div id="waAviso"><div class="wa-box fallo" data-falla hidden><p class="wa-falla">⚠️ No se abrió WhatsApp.</p><a class="wa-alt" href="${esc(waURL(apAbono(T.wa(d)),"wame"))}">Prueba aquí</a>
      <div class="wa-copia"><button type="button" data-copiar>Copiar el mensaje</button><span>y pégalo en un chat con <b>${numeroWA()}</b></span></div></div></div>`;
    si=`<button class="btn-grande wa" data-si>${T.boton2}</button>`;no=`<button class="no-gracias" data-no>${T.no2||"Todavía no la tengo"}</button>`}
  v.innerHTML=apAbono(`<div class="wrap pedido ap-img"><div class="ap-form ap-f-${et}">${html}<p class="ap-error" role="alert" hidden></p></div><aside class="ap-lado"><div class="ap"><div class="f-galeria"><div class="ap-marco">${apLamina(T.pares[0],0).replace(/<img /g,'<img loading="lazy" ')}</div></div></div><div data-lado></div></aside></div><div class="barra-fija">${embPie(si,no)}</div>`);
  const S=v.querySelector("[data-si]"),N=v.querySelector("[data-no]"),reg=v.querySelector("[data-regalo]"),err=v.querySelector(".ap-error");
  const falta=t=>{err.textContent=t;err.hidden=false};
  const caja=v.querySelector(".ap-form"),lado=v.querySelector("[data-lado]"),pintaLado=()=>{lado.innerHTML=apLado(p,e)};
  pintaLado();["input","change","click"].forEach(t=>caja.addEventListener(t,pintaLado));
  v.querySelectorAll("[data-campo]").forEach(c=>{c.oninput=()=>{d[c.dataset.campo]=c.value.replace(/\s+/g," ").trim();err.hidden=true;apGuardar()};c.onkeydown=ev=>{if(ev.key==="Enter")c.blur()}});
  /* Las demás mascotas: un renglón por cada una (nombre opcional + qué es) */
  const M=v.querySelector("[data-mas]");
  const pintaMas=()=>{if(!M)return;const n=apN(d);v.querySelector("[data-cuantas]").textContent=n;v.querySelector('[data-cant="-1"]').disabled=n<2;v.querySelector('[data-cant="1"]').disabled=n>=AP_MAX;
    M.innerHTML=n<2?"":apTodas(d).slice(1).map((x,i)=>`<div class="ap-otra"><label class="campo">Nombre de la ${AP_ORD[i+1]} (opcional)<input data-otra="${i}" maxlength="40" autocomplete="off" value="${esc(x.nombre)}"></label><select data-otipo="${i}" aria-label="Qué es la ${AP_ORD[i+1]}">${x.tipo?"":`<option value="">¿Qué es?</option>`}${Q.tipos.map(t=>`<option${t===x.tipo?" selected":""}>${t}</option>`).join("")}</select></div>`).join("")+`<p class="ap-benef">${apBeneficio(n)}</p>`;
    const otra=i=>{d.mas=d.mas||[];while(d.mas.length<=i)d.mas.push({nombre:"",tipo:""});return d.mas[i]};
    M.querySelectorAll("[data-otra]").forEach(c=>{c.oninput=()=>{otra(Number(c.dataset.otra)).nombre=c.value.replace(/\s+/g," ").trim();apGuardar()};c.onkeydown=ev=>{if(ev.key==="Enter")c.blur()}});
    M.querySelectorAll("[data-otipo]").forEach(c=>c.onchange=()=>{otra(Number(c.dataset.otipo)).tipo=c.value;apGuardar()})};
  v.querySelectorAll("[data-cant]").forEach(b=>b.onclick=()=>{d.cant=Math.min(AP_MAX,Math.max(1,apN(d)+Number(b.dataset.cant)));apGuardar();pintaMas()});pintaMas();
  if(reg)reg.onchange=()=>{d.regalo=reg.checked;v.querySelector("[data-para]").hidden=!d.regalo;apGuardar()};
  v.querySelectorAll("[data-tipo]").forEach(b=>b.onclick=()=>{d.tipo=b.dataset.tipo;err.hidden=true;apGuardar();
    v.querySelectorAll("[data-tipo]").forEach(x=>{x.classList.toggle("sel",x===b);x.setAttribute("aria-pressed",String(x===b))});pintaMas()});
  /* Para cuándo: tocar el mismo botón lo desmarca (es opcional) */
  const F=v.querySelector("[data-fecha]");
  if(F){F.querySelector("input").onchange=ev=>{d.fecha=ev.target.value;apGuardar()};
    v.querySelectorAll("[data-cuando]").forEach(b=>b.onclick=()=>{d.cuando=d.cuando===b.dataset.cuando?"":b.dataset.cuando;F.hidden=d.cuando!=="fecha";apGuardar();
      v.querySelectorAll("[data-cuando]").forEach(x=>{const y=x.dataset.cuando===d.cuando;x.classList.toggle("sel",y);x.setAttribute("aria-pressed",String(y))})})}
  if(et==="nombre")S.onclick=()=>{if(!d.tipo){falta("Toca una de las opciones de arriba.");return}if(!d.nombre){falta("Escribe el nombre para seguir.");v.querySelector("[data-campo=nombre]").focus();return}
    apMide("EmbudoDecision",k,e,Object.assign({decision:"sigue",tipo:d.tipo,conPlazo:!!d.cuando,plazo:d.cuando||""},T.regalo?{regalo:!!d.regalo}:{},T.varias?{mascotas:apN(d)}:{}));apSigue(p,e,k+1)};
  else if(et==="datos"){
    const q=i=>document.getElementById(i),nom=q("apNom"),tel=q("apTel"),reg=q("apReg"),com=q("apCom"),mano=q("apComMano"),txt=q("apComTxt"),env=q("apEnvio");
    /* Mismas listas y misma regla que el pedido (js/comunas.js): si la escribe a mano y está en la lista, se elige sola. */
    const pinta=val=>{const l=COMUNAS[reg.value]||[],m=val?l.find(c=>normCom(c)===normCom(val)):"";
      com.innerHTML=`<option value="">Elige tu comuna…</option>${l.map(c=>`<option${c===m?" selected":""}>${esc(c)}</option>`).join("")}<option value="__otra">No la encuentro / no sé mi región</option>`;
      mano.hidden=!(val&&!m);if(!mano.hidden){com.value="__otra";txt.value=val}apK.reg=reg.value;apK.com=m||val||"";linea()};
    const linea=()=>{if(env)env.textContent=`🚚 Envío a ${apK.com||reg.options[reg.selectedIndex].value}: ${diasEnvio(apK.reg)}`};
    nom.value=apK.nom;tel.value=apK.tel;reg.value=apK.reg;pinta(apK.com);
    nom.oninput=()=>{apK.nom=nom.value.replace(/\s+/g," ").trim();err.hidden=true};tel.oninput=()=>{apK.tel=tel.value.trim();err.hidden=true};
    reg.onchange=()=>{err.hidden=true;pinta(mano.hidden?"":txt.value.trim())};
    com.onchange=()=>{err.hidden=true;mano.hidden=com.value!=="__otra";apK.com=mano.hidden?com.value:txt.value.trim();if(!mano.hidden)txt.focus();linea()};
    txt.oninput=()=>{err.hidden=true;const v2=txt.value.trim(),f=buscarComuna(v2,reg.value);if(f){reg.value=f.region;pinta(f.comuna)}else{apK.com=v2;linea()}};
    S.onclick=()=>{const f=[[nom,apK.nom,"tu nombre"],[tel,apK.tel,"tu teléfono"],[mano.hidden?com:txt,apK.com,"tu comuna"]].filter(x=>!x[1])[0];
      if(f){falta("Falta "+f[2]+".");f[0].focus();return}
      if(apK.tel.replace(/\D/g,"").length<8){falta("Revisa el teléfono: debe tener al menos 8 números.");tel.focus();return}
      apUlt[e]=apSolicitud(e);apEnvia(e,apUlt[e],0,++apVez);apMide("EmbudoDecision",k,e,{decision:"sigue"});apSigue(p,e,k+1)}}
  else{const escrito=()=>apAbono(T.wa(d));   /* se arma al tocar: el N° de solicitud puede llegar mientras mira esta pantalla */
    S.onclick=()=>{const texto=escrito(),s=apSol(e);s.fin=1;apGuardar();v.querySelector(".wa-alt").href=waURL(texto,"wame");apMide("EmbudoDecision",k,e,{decision:"si"});medir("ContactoWhatsApp",{rama:"a-pedido",entrada:e});
      if(VISTA_PREVIA){mostrarPrevia(texto,apUlt[e]||null,()=>{apPrevia=false;apPaso(p,e,k)},"Vista previa: no se abrió WhatsApp","Solicitud (se habría guardado en Cloudflare)");document.body.classList.add("embudo","emb-ap");apPrevia=true;return}
      abrirWhatsApp(texto)};
    /* Vuelve a la landing; lo que respondió queda guardado */
    N.onclick=()=>{apMide("EmbudoDecision",k,e,{decision:"no"});history.go(-k);setTimeout(()=>{if(location.hash==="#p/"+p.slug+"/"+et)location.replace("#p/"+p.slug)},900)};
    v.querySelector("[data-copiar]").onclick=async ev=>{const b=ev.currentTarget;try{await navigator.clipboard.writeText(escrito());b.textContent="✓ Copiado"}catch(x){b.textContent="Mantén apretado para copiar"}}}
}

/* ---------- Landing y embudo de las Figuras 3D, por serie (27-dic-2026) ----------
   Página 1 = la ficha de una figura de LANDING_3D (config.js) convertida en landing. Después sigue por el pedido de siempre con el mismo
   estado del embudo de escudos (EMB, con r:"3d"): otra de la serie → mini de regalo (solo si la ganó) → tus datos → pago.
   Sale por cualquier camino (anuncio, link, menú, portada, catálogo, buscador), salvo con algo en el pedido o en modo equipo: ahí se ve la
   ficha de siempre. La sección de la serie se mantiene (tiene muchas más figuras) y arriba lleva a la landing (f3Aviso). Las demás figuras
   3D, también «elige las tuyas», no cambian. EMB.mas = las figuras que sumó · EMB.eleg = lo que tenía marcado al volver. */
let f3Y=null;   /* dónde iba en la landing: al cambiar de tamaño o volver no salta arriba */
const emb3D=()=>EMB.r==="3d";
const embRama=()=>emb3D()?"3d":"E";
const f3Serie=p=>{if(!p||!p.precio||p.oculto||!esFig3(p))return null;const g=grupoDe(p.slug);
  return LANDING_3D.filter(s=>(s.publica||VISTA_PREVIA)&&s.serie===p.tema&&s.figuras.some(x=>x===p.slug||!!(g&&g.some(([y])=>y===x))))[0]||null};
const f3Nom=p=>(NOMBRE_VARIANTES[p.slug]||p.nombre).replace(/\s+mini$/i,"");
const f3Base=p=>{const g=grupoDe(p.slug);return g&&porSlugX(g[0][0])||p};
const f3Tams=p=>{const g=grupoDe(p.slug),L=g?g.map(([s,l])=>({p:porSlugX(s),l})).filter(x=>x.p&&x.p.precio&&!x.p.oculto):[];return(L.length?L:[{p,l:""}]).slice(0,3)};
/* Las demás figuras de la serie (mini y grandes), una por personaje; primero las sugeridas de config.js. todas = también los otros tamaños. */
function f3Otras(p,todas){const s=f3Serie(p),g=grupoDe(p.slug),pos=x=>{const i=s.sugeridas.indexOf(x.slug);return i<0?999:i};if(!s)return[];
  return P.filter(x=>esFig3(x)&&x.tema===s.serie&&x.precio&&!x.oculto&&!SIN_STOCK.includes(x.slug)&&x.slug!==p.slug&&!(g&&g.some(([y])=>y===x.slug))&&(todas||!esVarSec(x)))
    .sort((a,b)=>pos(a)-pos(b)||P.indexOf(a)-P.indexOf(b))}
const f3Pasos=gana=>EMB.pack?f3PasosP(gana):[...(f3Otras(porSlug(embS)||{}).length?["otra"]:[]),...(gana?["regalo"]:[]),"entrega","pago"];
/* El pedido es exactamente lo que puso este embudo: la figura y las que sumó. */
function f3Cuadra(){if(EMB.pack){const q=EMB.sel||{};return of3On()&&!camisetas.length&&carro.length>0&&carro.length===Object.keys(q).length&&carro.every(x=>q[x.s]===x.c)}
  if(camisetas.length||!f3Serie(porSlug(embS)))return false;const q={};[embS].concat(EMB.mas||[]).forEach(s=>{q[s]=(q[s]||0)+1});
  return carro.length===Object.keys(q).length&&carro.every(x=>q[x.s]===x.c)}
function f3Quita(){const L=EMB.mas||[];if(!L.length)return;carro=carro.filter(x=>L.indexOf(x.s)<0);EMB.eleg=L;EMB.mas=[];guardar();embGuardar()}
/* La llama ruta() (app.js). true = esta dirección la dibujó la landing. */
function f3Ruta(h){
  const a=h.match(/^#arma\/([\w-]+?)(\/1)?$/),sa=a&&of3On()&&LANDING_3D.filter(x=>slug(x.serie)===a[1]&&(x.publica||VISTA_PREVIA))[0];
  if(sa){if(EQUIPO||!f3Solo(sa)){armarPaginas();location.replace("#c/"+(idTema(sa.serie)||"figuras-3d"));return true}f3Arma(sa,!!a[2]);return true}
  if(h==="#pedido")return false;   /* conserva f3Y para volver al mismo lugar */
  const m=h.match(/^#p\/([^\/]+)$/),p=m?porSlug(m[1]):null,s=f3Serie(p);
  if(!s||EQUIPO||!f3Libre(p,s)){f3Y=null;return false}
  if(p.slug!==m[1]){location.replace("#p/"+p.slug);return true}
  f3Landing(p,s);return true}
function f3Sigue(p){
  embRecupera();if(embActivo())f3Quita();
  const eleg=embS===p.slug&&emb3D()&&!EMB.pack?EMB.eleg:null;carro=carro.filter(x=>x.s!==embS);agregar(p.slug,1,true);embS=p.slug;try{sessionStorage.setItem("aureo-emb",embS)}catch(e){}
  medir("EmbudoDecision",{paso:1,pantalla:"figura",decision:"sigue",rama:"3d",producto:p.nombre});
  metaRegalo=embMeta(p,1);EMB={on:true,r:"3d",n:1,seg:"",mas:[],eleg,meta:metaRegalo,mini:datos.miniSi,series:datos.series};EMB.paso=f3Pasos(false)[0];embGuardar();
  embVista="";paso=0;location.hash="#pedido"}
const f3Falta=t=>VISTA_PREVIA?`<mark class="ap-falta">${t}</mark>`:"";   /* lo que falta confirmar: amarillo en vista previa, nada en la web pública */
/* Los dos títulos (la compra para sí / la regala). La bajada de cada uno habla también del otro. */
const F3_TIT={propio:["Tu {n},<br>armado por ti.","Lo armas capa por capa y queda de pie en tu repisa o tu escritorio. ¿Es para regalar? Se lo mandamos directo."],
  regalo:["Regala un {n}<br>para armar.","Un panorama para el más fan y una figura que se queda en su repisa. ¿Es para ti? También: lo armas capa por capa."]};
const F3_TIT_PACK={propio:["Arma tu equipo:<br>elige tus {k} {s}.","Mezcla y repite los que quieras. Los armas capa por capa y quedan de pie en tu repisa. ¿Es para regalar? Se lo mandamos directo."],
  regalo:["Regala un equipo {s}<br>para armar.","Eliges a sus {k} favoritos y le regalas el panorama de armarlos. ¿Es para ti? También: mezcla y repite los que quieras."]};
const f3Titulo=(s,n)=>{let k=FIGURA_3D.titulo;const m=VISTA_PREVIA&&location.search.match(/[?&]titulo=(propio|regalo)(&|$)/);if(m)k=m[1];const c=OFERTA_3D.escalera.length;
  return(of3On()?F3_TIT_PACK[k]:(s.titulos||{})[k]||F3_TIT[k]).map(t=>t.replace(/\{n\}/g,esc(n)).replace(/\{k\}/g,c).replace(/\{s\}/g,esc(s.serie)))};
/* Envío real para el precio de esta figura (regla de envio(), base.js) */
const f3Envio=pr=>{const s=envio("Metropolitana","","Domicilio",pr).c,r=envio("Valparaíso","","Domicilio",pr).c;
  return s?`Envío ${s===r?`a todo Chile ${clp(s)}`:`en Santiago ${clp(s)}, a regiones ${clp(r)}`} · gratis en Santiago desde ${clp(GRATIS_DESDE)}`:r?`Envío gratis en Santiago · a regiones ${clp(r)}`:"Envío gratis a todo Chile"};
/* Dibujo a escala: el alto de cada tamaño al lado de una tarjeta de banco parada (8,56 × 5,4 cm, medida estándar). */
function f3Escala(T,p,nombres){const L=T.map(x=>({h:altoCm(x.p),p:x.p})).filter(x=>x.h>0);if(!L.length)return"";
  const max=Math.max.apply(null,L.map(x=>x.h).concat(8.56)),K=(nombres?142:150)/max,W=100+L.length*76,y=h=>(176-h*K).toFixed(1),cm=h=>String(h).replace(".",",")+" cm";
  return `<figure class="f3-escala"><svg viewBox="0 0 ${W} 200" role="img" aria-label="Alto de la figura al lado de una tarjeta de banco parada: ${L.map(x=>cm(x.h)).join(" y ")}">
    <rect x="14" y="${y(8.56)}" width="${(5.4*K).toFixed(1)}" height="${(8.56*K).toFixed(1)}" rx="5" fill="#e9e3d6" stroke="#b9ae97"/><rect x="14" y="${(176-7.4*K).toFixed(1)}" width="${(5.4*K).toFixed(1)}" height="${(1.1*K).toFixed(1)}" fill="#b9ae97"/>
    <text x="${(14+2.7*K).toFixed(1)}" y="193" text-anchor="middle">Tarjeta</text>
    ${L.map((x,i)=>{const X=112+i*76,on=x.p.slug===p.slug;return `<rect x="${X}" y="${y(x.h)}" width="46" height="${(x.h*K).toFixed(1)}" rx="4" fill="${on?"#b8924a":"#ddd2bb"}"/>${nombres?`<text x="${X+23}" y="${(+y(x.h)-6).toFixed(1)}" text-anchor="middle">${esc(f3Nom(x.p))}</text>`:""}<text x="${X+23}" y="193" text-anchor="middle"${on?` font-weight="700"`:""}>${cm(x.h)}</text>`}).join("")}
    <line x1="4" x2="${W-4}" y1="176" y2="176" stroke="#111" stroke-width="2"/></svg><figcaption>Alto a escala, al lado de una tarjeta de banco parada</figcaption></figure>`}
function f3Landing(p,s){
  const b=f3Base(p),n=f3Nom(b),T=f3Tams(p),pz=(s.piezas||{})[p.slug]||PIEZAS[p.slug]||"",[tit,baj]=f3Titulo(s,n),O=f3Otras(p),nS=O.length+1,F=s.fotos||[],
    k=of3On()?OFERTA_3D.escalera.length:0,g=(una,pack)=>k?pack:una,A=k?f3Pool(s):[],Q=A.slice(0,k),H=A.map(altoCm).filter(x=>x>0),cm=x=>String(x).replace(".",","),   /* k>0: «arma tu equipo», la landing vende k figuras */
    N=k?2+f3PasosP(false).length:1+(O.length?1:0)+2,foto=esc(fotoDe(p)),alt=`${esc(n)} en mini bloques, armado`,ref=`<figcaption>Imagen referencial</figcaption>`,
    boton=g(`Quiero mi ${esc(n)} · <span>${clp(p.precio)}</span>`,`Elegir mis ${k} · <span>${clp(of3Tot(k))}</span>`);
  if(/en-catalogo/.test(document.body.className))retorno=lugar();armarPaginas();   /* volver al mismo lugar del catálogo · la página de la serie */
  modo("en-ficha",`Paso 1 de ${N} · ${g("Tu figura","Tu equipo")}`);document.body.classList.add("embudo","emb-ap");embVista="";
  medir("ViewContent",{content_name:p.nombre,value:p.precio,currency:"CLP"});medir("EmbudoPaso",{paso:1,pantalla:"figura",rama:"3d",producto:p.nombre});
  document.getElementById("vista").innerHTML=`<div class="ficha ap f3 ancha">
  <div class="f-top"><div class="f-galeria">${g(`<figure class="f3-foto"><img class="principal" src="${foto}" width="1200" height="1200" alt="${alt}">${ref}</figure>`,`<figure class="f3-foto f3-cuatro">${Q.map(x=>`<img src="${esc(fotoDe(x))}" width="600" height="600" alt="${esc(f3Nom(x))} en mini bloques, armado">`).join("")}${ref.replace("Imagen referencial","Imágenes referenciales")}</figure>`)}</div>
    <div class="f-info"><div class="eyebrow">Para el fan de ${esc(s.serie)}</div><h1 class="serif">${tit}</h1><p class="ap-bajada">${baj}</p>
      <div class="f-precio"><b>${clp(k?of3Tot(k):p.precio)}</b><span>${g("",`${k} figuras · `)}${f3Envio(k?of3Tot(k):p.precio)}</span></div>${k?f3Escalera():""}
      <div class="datos"><span class="dato dato-dim">🧊 ${g("Figura 3D, de pie","Figuras 3D, de pie")}</span>${k?(H.length?`<span class="dato">📏 De ${cm(Math.min.apply(null,H))} a ${cm(Math.max.apply(null,H))} cm de alto</span>`:""):p.tam?`<span class="dato">📏 ${esc(p.tam)}</span>`:""}${pz&&!k?`<span class="dato">🧩 +${pz} piezas</span>`:""}${FIGURA_3D.tiempo?`<span class="dato">⏳ ${esc(FIGURA_3D.tiempo)}</span>`:f3Falta("⏳ tiempo de armado: por confirmar")}</div></div></div>
  ${F.length?`<div class="bloque"><h3>Así se ve de verdad</h3><div class="ap-gal">${F.map(f=>`<figure><div class="ft"><img src="${esc(f.img)}" width="600" height="600" alt="${esc(f.txt)}" loading="lazy"></div><figcaption>${esc(f.txt)}</figcaption></figure>`).join("")}</div></div>`
    :VISTA_PREVIA?`<div class="bloque f3-falta">${f3Falta("Fotos reales por entregar: en la mano, en una repisa y las piezas con el instructivo")}</div>`:""}
  <div class="bloque historia"><div><h3>De la pantalla<br><em>a tu repisa.</em></h3><p>${g("Ya lo ves todos los días en la pantalla. Ahora puede estar al lado de tu teclado, de verdad, con su volumen y su sombra.","Ya tienes tu equipo en la pantalla. Ahora puede estar parado al lado de tu teclado, de verdad, con su volumen y su sombra.")}</p>
    <div class="ap-pq"><div><i>🧱</i>${g("<b>No llega hecho</b>Lo armas de abajo hacia arriba y lo ves crecer hasta que queda de pie. Es tuyo porque lo hiciste tú.","<b>No llegan hechos</b>Los armas de abajo hacia arriba, uno por uno, y los ves crecer. Son tuyos porque los hiciste tú.")}</div>
      <div><i>🙌</i><b>Para ti</b>${g("Un rato sin pantalla y algo tuyo en el escritorio.","Eliges a tus favoritos y tienes un rato sin pantalla por cada uno.")}</div>
      <div><i>🎁</i><b>Para regalar</b>${g("Regalas el panorama de armarlo y la figura que queda. Va directo a quien lo recibe.","Eliges a sus favoritos, o los repartes entre hermanos. Va directo a quien lo recibe.")}</div></div></div></div>
  <div class="bloque"><h3>${g("Cómo es armarlo","Cómo se arma cada uno")}</h3><div class="f3-armar"><figure class="f3-foto f3-crece"><img class="f3-som" src="${foto}" width="1200" height="1200" alt="" loading="lazy"><img class="f3-sube" src="${foto}" width="1200" height="1200" alt="${esc(n)} creciendo de abajo hacia arriba" loading="lazy">${ref}</figure>
    <ol class="ap-pasos">${[["Separa las piezas por color","Así encuentras rápido la que sigue."],["Arma la capa 1, la base","Mirando tu instructivo."],["Monta la siguiente capa encima","Y así hasta la última. Si te trabas, nos escribes por WhatsApp y te ayudamos."],["Déjalo de pie","En la repisa, el escritorio o donde quieras verlo."]].map(([t,x],i)=>`<li><i>${i+1}</i><div><b>${t}</b>${x}</div></li>`).join("")}</ol></div></div>
  <div class="bloque"><h3>Lo que llega en la caja</h3><div class="caja"><div><b>🎨</b>Piezas separadas por color</div><div><b>📄</b>${g("Tu grilla de armado, capa por capa","La grilla de armado de cada figura, capa por capa")}</div>
    <div><b>➕</b>Piezas de repuesto, por si acaso</div><div><b>🎁</b>Por correo: guía para armar + misiones con premio</div></div></div>
  ${k?`<div class="bloque"><h3>De qué porte son</h3><div class="f3-tam">${f3Escala(Q.map(x=>({p:x})),{},true)}<p>No todas miden lo mismo: van de <b>${cm(Math.min.apply(null,H))} a ${cm(Math.max.apply(null,H))} cm de alto</b>. Al elegir ves la medida de cada una.</p></div></div>`:`<div class="bloque"><h3>${T.length>1?"Elige el tamaño":"De qué porte es"}</h3><div class="f3-tam">${f3Escala(T,p)}${T.length>1?`<div class="variantes"><div class="v-ops">${T.map(x=>`<button type="button" class="v-op${x.p.slug===p.slug?" sel":""}" data-f3t="${x.p.slug}" aria-pressed="${x.p.slug===p.slug}"><b>${esc(x.l)}</b><span>${esc(x.p.tam)}</span><span class="v-precio">${clp(x.p.precio)}</span></button>`).join("")}</div></div>`:p.tam?`<p>Armado mide <b>${esc(p.tam)}</b>.</p>`:""}</div></div>`}
  ${O.length>3?`<div class="bloque"><h3>${g("Y no está solo","De dónde eliges")}</h3><p>${g(`Hoy hay <b>${nS} figuras de ${esc(s.serie)}</b> para armar. Una queda bien; dos o tres juntas se ven como una colección.`,`Hoy hay <b>${A.length} figuras mini de ${esc(s.serie)}</b> para mezclar como quieras. También puedes repetir.`)}</p><div class="f3-serie">${(k?A.slice(k,k+4):O.slice(0,4)).map(x=>`<div>${img(x)}<b>${esc(f3Nom(x))}</b></div>`).join("")}</div></div>`:""}
  <div class="bloque obj"><h3>¿Y si…?</h3>
    ${k?`<details open><summary>¿Y si quiero menos de ${k}, o más?</summary><p>Llevas las que quieras: el precio depende de cuántas son. Una vale ${clp(of3Tot(1))} y, después de la ${k}.ª, cada una suma ${clp(OFERTA_3D.extra)}.</p></details>`:""}
    <details${g(" open","")}><summary>¿Y si no sé armarlo?</summary><p>Si sabes seguir colores, lo armas. Vas capa por capa. Y si te trabas, nos escribes por WhatsApp y te ayudamos.</p></details>
    ${FIGURA_3D.firme||VISTA_PREVIA?`<details${FIGURA_3D.firme?"":" data-falta"}><summary>¿Se desarma?</summary><p>${FIGURA_3D.firme?"":f3Falta("por confirmar, no sale en la web pública")+" "}Queda firme: cada pieza encaja con las del lado, y no hace falta pegamento. Si quieres, lo puedes desarmar y volver a armar con el mismo instructivo.</p></details>`:""}
    <details><summary>¿Es para niños?</summary><p>${FIGURA_3D.edad?`Desde los ${esc(FIGURA_3D.edad)}. `:f3Falta("edad mínima: por confirmar")+" "}Trae piezas chicas: si es para un niño, que lo arme con un adulto al lado. Los grandes lo disfrutan igual.</p></details>
    <details><summary>¿No es caro para una figura chica?</summary><p>${k?`Llevando ${k}, cada una sale ${clp(of3Tot(k)/k)}. Y cada una es `:pz?`Son más de ${pz} piezas, `:"Es "}un panorama para armar con tus manos y una figura que se queda contigo.</p></details>
    <details><summary>¿Llega a tiempo?</summary><p>Desde que confirmamos el pago: Santiago 1 a 3 días hábiles, Valparaíso a Biobío 2 a 4, norte y sur 3 a 6, Aysén y Magallanes 5 a 10. Te mandamos el número de seguimiento.</p></details></div>
  <div class="bloque"><h3>Nuestras garantías</h3><div class="contador"><div><b>${PEDIDOS}</b>pedidos a todo Chile</div><div><b>Todo Chile</b>despachamos a todas las regiones</div></div><div class="garantias">
    <div><i>🧩</i><b>Piezas de más</b>Siempre enviamos piezas de repuesto. Y si igual te falta alguna, te la mandamos.</div><div><i>💬</i><b>Te ayudamos a armarlo</b>Si te trabas, nos escribes y te guiamos.</div>
    <div><i>📦</i><b>Seguimiento</b>Te mandamos el número apenas sale.</div><div><i>🛠️</i><b>Llega bien</b>Si algo llega dañado, te lo solucionamos.</div></div></div>
  <div class="bloque faq"><h3>Preguntas</h3>
    <details><summary>¿Viene armado?</summary><p>No: lo armas tú. Esa es la gracia. Llega con todo lo necesario.</p></details>
    <details><summary>¿Cómo queda de pie?</summary><p>Se sostiene solo por su base. Lo dejas en una repisa o en tu escritorio y se ve desde todos lados, porque tiene volumen.</p></details>
    <details><summary>¿Se puede colgar?</summary><p>No. Va de pie y no trae gancho. Para la pared tenemos figuras planas (2D).</p></details>
    <details><summary>¿Cuánto sale el envío?</summary><p>En Santiago es gratis desde ${clp(GRATIS_DESDE)} y a todo Chile desde ${clp(GRATIS_CHILE)}. Bajo eso, lo ves en tu pedido antes de confirmar.</p></details>
    <details><summary>¿Cómo pago?</summary><p>Por transferencia. Al enviar tu pedido por WhatsApp te mandamos los datos.</p></details>
    <details><summary>¿Es para regalo?</summary><p>Lo mandamos directo a quien lo recibe. Márcalo al completar tus datos.</p></details>
    <details><summary>¿Lo hace la marca ${esc(s.serie)}?</summary><p>No. Es una figura para armar en mini bloques, inspirada en el personaje. Áureo no tiene relación con la marca.</p></details>
    <p class="ap-somos">Somos Javi y Caro: te atendemos por WhatsApp, de persona a persona.</p>
    ${O.length&&!k?`<a class="emb-otro" href="#c/${idTema(s.serie)||"figuras-3d"}" data-f3otro>¿Buscas otro personaje?</a>`:""}</div>
  </div><div class="barra-fija"><div class="emb-pie"><button class="btn-grande" data-cta>${boton}</button>${k?`<button class="no-gracias" data-f3una>Quiero solo una figura · ${clp(of3Tot(1))}</button>`:""}</div></div>`;
  window.scrollTo({top:f3Y||0,behavior:"instant"});f3Y=null;
  const va=una=>{f3Y=null;medir("EmbudoDecision",{paso:1,pantalla:"figura",decision:una?"solo-una":"sigue",rama:"3d",producto:s.serie});location.hash="#arma/"+slug(s.serie)+(una?"/1":"")};
  document.querySelector("#vista [data-cta]").onclick=()=>{if(k){va(false);return}f3Y=window.scrollY;f3Sigue(p)};
  if(k)document.querySelector("[data-f3una]").onclick=()=>va(true);
  document.querySelectorAll("[data-f3t]").forEach(x=>x.onclick=()=>{if(x.dataset.f3t!==p.slug){f3Y=window.scrollY;location.replace("#p/"+x.dataset.f3t)}});
  const o=document.querySelector("[data-f3otro]");if(o)o.addEventListener("click",()=>medir("EmbudoDecision",{paso:1,pantalla:"figura",decision:"otro-personaje",rama:"3d",producto:p.nombre}));
}
/* En la página de la serie, un acceso arriba a la landing (solo si la landing le va a salir). */
function f3Aviso(id){if(EQUIPO||!PAGS[id]||!PAGS[id].tema)return"";const s=LANDING_3D.filter(x=>x.serie===PAGS[id].nom)[0],p=s&&porSlug(s.figuras[0]);if(!f3Serie(p)||!f3Libre(p,s))return"";
  if(of3On()){const k=OFERTA_3D.escalera.length;return `<a class="f3-aviso" href="#p/${p.slug}">${img(p)}<span><b>Arma tu equipo: ${k} por ${clp(of3Tot(k))}</b><small>Eliges, mezclas y repites · ${f3Envio(of3Tot(k))}</small>${f3Prop()}</span><i aria-hidden="true">→</i></a>`}
  return `<a class="f3-aviso" href="#p/${p.slug}">${img(p)}<span><b>${esc(f3Nom(f3Base(p)))}, armado por ti</b><small>Mira cómo se arma y qué llega · desde ${clp(Math.min.apply(null,f3Tams(p).map(x=>x.p.precio)))}</small></span><i aria-hidden="true">→</i></a>`}
/* Paso 2: una destacada ya marcada y, debajo, las demás de la serie. Tocar otra reemplaza a la destacada mientras la persona no la haya tocado. */
function f3Otra(){const p=porSlug(embS),s=f3Serie(p),d=f3Otras(p)[0];
  return `<div class="emb-listo"><span>✓ Tu ${esc(f3Nom(f3Base(p)))} ya está en tu pedido</span></div><div class="oferta emb-seg f3-otra"><div class="t1">Serie ${esc(s.serie)}</div>
    <h2>¿Le sumas otra figura?</h2><p style="margin:0">Una queda bien. Dos o tres juntas se ven como una colección, y van en el mismo envío.</p>
    <button type="button" class="seg-igual" data-f3="${d.slug}">${img(d)}<span><b>${esc(f3Nom(d))}</b><small>${esc(d.tam)}</small><strong>${clp(d.precio)}</strong></span><i class="f3-ok" aria-hidden="true">✓</i></button>
    <p class="f3-linea" data-f3env aria-live="polite"></p>
    <div class="seg-cab"><h3>O elige otra</h3></div>
    <input class="seg-busca" id="f3Busca" type="search" enterkeyhint="search" autocomplete="off" placeholder="Busca un personaje…" aria-label="Busca un personaje">
    <div class="seg-grilla f3-grilla" id="f3Grilla"></div><button type="button" class="seg-mas" id="f3Mas" hidden></button></div>`}
function f3Elige(){
  const p=porSlug(embS),L=f3Otras(p),T=f3Otras(p,true),d=L[0],v=document.getElementById("vista"),caja=document.getElementById("f3Grilla"),bus=document.getElementById("f3Busca"),mas=document.getElementById("f3Mas"),
    si=v.querySelector("[data-f3si]"),env=v.querySelector("[data-f3env]");
  const antes=(EMB.eleg||[]).filter(s=>T.some(x=>x.slug===s));let sel=antes.length?antes.slice():[d.slug],sola=!antes.length,todo=false;
  const marca=()=>{const E=sel.map(porSlug),suma=E.reduce((a,x)=>a+x.precio,0),tot=p.precio+suma;
    v.querySelectorAll("[data-f3]").forEach(b=>{const on=sel.indexOf(b.dataset.f3)>=0;b.classList.toggle("on",on);b.setAttribute("aria-pressed",String(on))});
    si.disabled=!E.length;si.innerHTML=!E.length?"Elige una figura":E.length===1?`Sí, sumar ${esc(f3Nom(E[0]))} · <span>${clp(suma)}</span>`:`Sí, sumar ${E.length} figuras · <span>${clp(suma)}</span>`;
    env.innerHTML=tot>=GRATIS_DESDE?`🚚 Llevarías <b>${clp(tot)}</b>: el envío en Santiago es gratis.`:`🚚 Llevarías <b>${clp(tot)}</b>. Con ${clp(GRATIS_DESDE-tot)} más, el envío en Santiago es gratis.`;
    const gana=PROP.barra&&[p].concat(E).filter(sumaRegalo).reduce((a,x)=>a+x.precio,0)>=metaRegalo;
    document.getElementById("titulo").textContent=`Paso 2 de ${f3Pasos(gana).length+1} · ${EMB_NOMBRE.otra}`};
  const toca=s=>{if(sel.indexOf(s)>=0)sel=sel.filter(x=>x!==s);else sel=(sola&&s!==d.slug?[]:sel).concat(s);sola=false;marca()};
  const pinta=()=>{const q=bus.value.trim(),A=q?T.filter(x=>coincide(x.nombre,q)):L.slice(1),M=q||todo?A:A.slice(0,SEG_N);
    caja.innerHTML=M.map(x=>`<button type="button" data-f3="${x.slug}"><span class="ft">${img(x)}</span><b>${esc(q?x.nombre.replace(/\s+mini$/i,""):f3Nom(x))}</b><small>${esc(x.tam)}</small><strong>${clp(x.precio)}</strong><i class="f3-ok" aria-hidden="true">✓</i></button>`).join("")||`<p class="nota">No encontramos «${esc(q)}» en esta serie.</p>`;
    caja.querySelectorAll("[data-f3]").forEach(b=>b.onclick=()=>toca(b.dataset.f3));
    mas.hidden=M.length>=A.length;mas.textContent=`Ver más figuras (${A.length-M.length})`;marca()};
  v.querySelector(".seg-igual").onclick=()=>toca(d.slug);
  bus.oninput=pinta;bus.onkeydown=e=>{if(e.key==="Enter")bus.blur()};mas.onclick=()=>{todo=true;pinta()};
  si.onclick=()=>{if(!sel.length||(EMB.mas||[]).length)return;embDecide("otra","si",{figuras:sel.length,producto:sel.map(s=>porSlug(s).nombre).join(", ")});
    sel.forEach(s=>agregar(s,1,true));EMB.mas=sel.slice();EMB.eleg=null;embGuardar();siguiente()};
  pinta()}
/* ---------- «Arma tu equipo»: la oferta por cantidad de las figuras 3D (OFERTA_3D, config.js; 27-dic-2026) ----------
   Landing (#p/charizard-mini) → elegir (#arma/pokemon; #arma/pokemon/1 = quiere una sola) → mini de regalo si la ganó → tus datos → pago.
   Elegir usa lo mismo que «elige las tuyas» (eliSel, eliTile). El precio por cantidad lo pone pedido.js (desc3D) en cualquier carro, así
   que lo prometido se mantiene aunque la persona salga del embudo. EMB.pack = la serie · EMB.sel = lo que puso · EMB.arma = lo marcado. */
const f3PasosP=gana=>[...(gana?["regalo"]:[]),"entrega","pago"];
const f3Solo=s=>!camisetas.length&&!carro.length||(embActivo()&&emb3D()&&EMB.pack===s.serie);
const f3Libre=(p,s)=>of3On()?f3Solo(s):soloEmb(p);
const f3Prop=()=>OFERTA_3D.confirmado?"":f3Falta("precios de propuesta, por confirmar");
/* Las figuras mini de la serie, una por personaje (todas = también los otros tamaños); primero las de la landing y las sugeridas. */
const f3Pool=(s,todas)=>{const L=s.figuras.concat(s.sugeridas),pos=x=>{const i=L.indexOf(x.slug);return i<0?999:i};
  return P.filter(x=>of3De(x)===s&&!x.oculto&&!SIN_STOCK.includes(x.slug)&&(todas||!esVarSec(x))).sort((a,b)=>pos(a)-pos(b)||P.indexOf(a)-P.indexOf(b))};
const f3Desde=monto=>{let n=1;while(n<99&&of3Tot(n)<monto)n++;return n};   /* con cuántas figuras se llega a ese monto */
function f3Escalera(){const E=OFERTA_3D.escalera,R=f3Desde(OFERTA_3D.regaloDesde);
  return `<div class="f3-esc">${E.map((x,i)=>`<div${i===E.length-1?' class="on"':""}><span>${i?`${i+1} figuras`:"1 figura"}</span><b>${clp(x)}</b></div>`).join("")}</div>
      <p class="f3-linea">Cada figura más, ${clp(OFERTA_3D.extra)}. Con ${R} (${clp(of3Tot(R))}) te ganas una mini sorpresa de regalo 🎁 ${f3Prop()}</p>`}
/* Lo que lleva y lo que gana con la próxima. El envío sale siempre de la regla real (envio, base.js): gratis solo donde es gratis. */
function f3Avance(n){const t=of3Tot(n),G=f3Desde(GRATIS_DESDE),R=f3Desde(OFERTA_3D.regaloDesde),reg=datos.reg&&datos.reg!=="Metropolitana"?datos.reg:"",
    e=x=>envio("Metropolitana","","Domicilio",x).c,k=n?`Llevas <b>${n} · ${clp(t)}</b>. `:"",gr=x=>of3Tot(x)>=OFERTA_3D.regaloDesde;
  const a=n<G?`${n?`${k}Con ${G-n} más`:`1 por ${clp(of3Tot(1))}`}${n?": ":" · "}${G} por ${clp(of3Tot(G))}${reg?"":" y envío gratis en Santiago"}.`:!gr(n)?`${k}Con ${R-n} más (${clp(of3Tot(R))}), mini sorpresa de regalo 🎁`:`${k}Ganaste una mini sorpresa de regalo 🎁`;
  const er=reg?envio(reg,"","Domicilio",t):null,b=!n?"":reg?`Envío a ${esc(reg)}: ${er.c?`${clp(er.c)} · gratis desde ${clp(GRATIS_CHILE)}`:"gratis"}`
    :n===G-1&&t+e(t)>=of3Tot(G)+e(of3Tot(G))?`En Santiago, ${n} con su envío (${clp(e(t))}) cuestan lo mismo que ${G} con envío gratis.`:f3Envio(t);
  return{a,b,reg,pct:Math.min(100,t/OFERTA_3D.regaloDesde*100),G,R}}
function f3Arma(s,una){
  const id="3d-"+s.serie,L=f3Pool(s),T=f3Pool(s,true),k=OFERTA_3D.escalera.length,v=document.getElementById("vista"),ya=EMB.arma&&EMB.arma.id===id?EMB.arma.sel:{};
  if(eliG!==id){eliG=id;eliSel={}}if(!eliN())Object.keys(ya).forEach(x=>{if(T.some(p=>p.slug===x))eliSel[x]=ya[x]});
  modo("en-ficha","");document.body.classList.add("embudo","emb-ap");embVista="";window.scrollTo({top:0,behavior:"instant"});medir("EmbudoPaso",{paso:2,pantalla:"elegir",rama:"3d",producto:s.serie});
  const A0=f3Avance(0);
  v.innerHTML=`<div class="ficha ficha-ani ap f3 f3-arma"><div class="bloque"><div class="eyebrow">Serie ${esc(s.serie)}</div><h1 class="serif">${una?"Elige tu figura.":`Elige tus ${k}.`}</h1>
    <p class="nota">Toca la que te guste. Puedes mezclar y repetir. ${f3Prop()}</p>
    <div class="f3-equipo" data-eq aria-label="Las que llevas"></div>
    <input class="seg-busca" id="f3Busca" type="search" enterkeyhint="search" autocomplete="off" placeholder="Busca un personaje…" aria-label="Busca un personaje">
    <div class="ani-grilla" id="f3Grilla"></div><button type="button" class="seg-mas" id="f3Mas" hidden></button>
    <p class="nota">Imágenes referenciales. Cada figura llega con sus piezas y su grilla de armado: la armas tú.</p></div></div>
  <div class="barra-fija"><div class="emb-pie f3-pie"><div class="f3-avance" aria-live="polite"><p data-av></p><div class="riel"><div data-riel></div>${A0.reg?"":`<i style="left:${of3Tot(A0.G)/OFERTA_3D.regaloDesde*100}%">🚚</i>`}<i style="left:100%">🎁</i></div><small data-env></small></div>
    <button class="btn-grande" data-cta></button></div></div>`;
  const caja=document.getElementById("f3Grilla"),bus=document.getElementById("f3Busca"),mas=document.getElementById("f3Mas"),cta=v.querySelector("[data-cta]"),eq=v.querySelector("[data-eq]");let todo=false;
  const marca=()=>{const n=eliN(),A=f3Avance(n),M=[];Object.keys(eliSel).forEach(x=>{for(let i=0;i<eliSel[x];i++)M.push(porSlugX(x))});
    EMB.arma={id,sel:Object.assign({},eliSel)};embGuardar();eliMarca(v);
    eq.innerHTML=M.map(p=>`<button type="button" data-ar="${p.slug}" aria-label="Quitar ${esc(f3Nom(p))}">${img(p).replace(' loading="lazy"',"")}<i aria-hidden="true">✕</i></button>`).join("")+Array.from({length:Math.max(0,(una?1:k)-n)},(_,i)=>`<span>${n+i+1}</span>`).join("");
    v.querySelector("[data-av]").innerHTML=A.a;v.querySelector("[data-env]").textContent=A.b;v.querySelector("[data-riel]").style.width=A.pct+"%";
    document.getElementById("titulo").textContent=`Paso 2 de ${2+f3PasosP(of3Tot(n)>=OFERTA_3D.regaloDesde).length} · Elige`;
    cta.disabled=!n;cta.innerHTML=n?`${n===1?"Quiero esta":`Quiero mis ${n}`} · <span>${clp(of3Tot(n))}</span>`:"Elige tu primera figura";eliEnlaza(v,marca)};
  const pinta=()=>{const q=bus.value.trim(),X=q?T.filter(x=>coincide(x.nombre,q)):L,M=q||todo?X:X.slice(0,24);
    caja.innerHTML=M.map(p=>eliTile(p,{g:"a"},true)).join("")||`<p class="nota">No encontramos «${esc(q)}» en esta serie.</p>`;mas.hidden=M.length>=X.length;mas.textContent=`Ver más figuras (${X.length-M.length})`;marca()};
  bus.oninput=pinta;bus.onkeydown=e=>{if(e.key==="Enter")bus.blur()};mas.onclick=()=>{todo=true;pinta()};
  cta.onclick=()=>{if(eliN()&&f3Solo(s))f3Junta(s)};
  pinta()}
/* Deja en el pedido exactamente lo elegido (reemplaza lo que este mismo embudo había puesto antes) y sigue. */
function f3Junta(s){
  embRecupera();const sel=Object.assign({},eliSel),n=eliN(),L=Object.keys(sel);carro=[];L.forEach(x=>agregar(x,sel[x],true));embS=L[0];try{sessionStorage.setItem("aureo-emb",embS)}catch(e){}
  medir("EmbudoDecision",{paso:2,pantalla:"elegir",decision:"sigue",rama:"3d",cantidad:n,producto:s.serie});
  metaRegalo=0;fijarMeta();EMB={on:true,r:"3d",pack:s.serie,sel,arma:{id:"3d-"+s.serie,sel},n:1,seg:"",meta:metaRegalo,mini:datos.miniSi,series:datos.series};EMB.paso=f3PasosP(gana3D())[0];embGuardar();
  embVista="";paso=0;location.hash="#pedido"}
