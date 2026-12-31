/* Pedido: checkout guiado (una oferta por pantalla), totales y «Pedido listo».
   Parte de: W2 · Embudo y pedido. Lo carga index.html en este orden: config → medicion → base → vitrina → pedido → app.
   Todos comparten las mismas variables globales (scripts clásicos, sin módulos). */

/* ---------- Checkout guiado: una oferta por pantalla ---------- */
const escudosEn=()=>items().filter(x=>esEscudo(x.p));
const nEscudos=()=>escudosEn().reduce((a,x)=>a+x.c,0);
/* Descuento por escudos (Áureo, 24-nov-2026): $2.000 por cada escudo desde el segundo (1 = $0, 2 = $2.000, 3 = $4.000, 4 = $6.000…). */
const descEscudos=n=>PROP.descPorEscudo&&n>=2?(n-1)*PROP.descPorEscudo:0;
function solasPrecio(n){const s=solaFila();if(!s||!n)return 0;const m=(s.det.match(/\$[\d.]+/g)||[]).map(num);const T3={1:s.precio,2:m[0]||s.precio*2,3:m[1]||s.precio*3};return n<=3?T3[n]:T3[3]+(n-3)*(m[2]||s.precio)}
function precioCams(n){const tc=tramosCombo();if(!n||!tc)return 0;return n<=3?tc[n]:tc[3]+(n-3)*(tc.extra||tc[1])}
/* Precio de las camisetas del pedido (3-dic-2026): con escudo, el pack con escudo; sin escudo, el pack de solas (nunca sueltas). */
const conEscudo=()=>escudosEn().length>0;
const precioCamsTot=n=>n?(conEscudo()?precioCams(n):solasPrecio(n)):0;
/* Lo que costarían sin oferta: con escudo, como solas; sin escudo, una por una a precio de lista. */
const camsSinOferta=n=>n?(conEscudo()?solasPrecio(n):(solaFila()?solaFila().precio*n:0)):0;
const camRegalo=()=>PROP.camRegaloCada&&camisetas.length>=PROP.camRegaloCada;
/* Camisetas personalizadas Mediana, Grande y Gigante (Áureo, 9-dic-2026): entran al carro como producto (su precio y su costo en
   el maestro). En «Lo que llevas» se escribe equipo, nombre y número de cada una; van al WhatsApp y al pedido (items[].det).
   La Mini sigue en el pack de siempre. Letras máximas por tamaño = prototipo de tallas (grillas-equipos/tallas-camisetas-prototipo). */
const CAM_LETRAS={mediana:9,grande:11,gigante:14};
const tallaCam=p=>{const m=p&&p.slug&&p.slug.match(/^camiseta-personalizada-(mediana|grande|gigante)$/);return m?m[1]:""};
/* Packs de 2 o 3 personalizables (18-dic-2026): cada unidad del pack son 2 o 3 camisetas, cada una con su nombre y número. */
const camPorUnidad=p=>1;
let camG={};try{camG=JSON.parse(localStorage.getItem("aureo-camg")||"{}")||{}}catch(e){camG={}}
const guardarCamG=()=>{try{localStorage.setItem("aureo-camg",JSON.stringify(camG))}catch(e){}};
function camsG(){const L=[];items().forEach(x=>{const t=tallaCam(x.p);if(!t)return;const k=x.c*camPorUnidad(x.p),a=camG[x.s]=(camG[x.s]||[]).slice(0,k);
  while(a.length<k)a.push({eq:"",n:"",d:""});a.forEach((c,i)=>L.push({s:x.s,i,t,c,nom:x.p.nombre}))});return L}
/* Modelos listos (Áureo, 18-dic-2026: «un checklist con las predeterminadas, Ronaldo, Messi y Mbappé, con cantidad; las que falten quedan
   como personalizadas»). Un modelo llena una camiseta con su equipo, nombre y número; van primero, y las libres quedan abajo para personalizar. */
const MODELOS_CAM=[{k:"messi",t:"Messi",eq:"Barcelona",n:"MESSI",d:"10",f:t=>`fotos/camiseta-messi-barcelona-${t}.jpg`},
  {k:"ronaldo",t:"Ronaldo",eq:"Portugal",n:"RONALDO",d:"7",f:t=>`fotos/camiseta-ronaldo-portugal-${t}.jpg`},
  {k:"mbappe",t:"Mbappé",eq:"Francia",n:"MBAPPE",d:"10",f:()=>"fotos/camiseta-personalizada-gigante.jpg"}];
const libreVacia=c=>!c.ej&&!c.eq&&!(c.n||"").trim()&&!c.d;
function modeloCam(s,k,d){camsG();const a=camG[s],M=MODELOS_CAM.find(m=>m.k===k);let sumo=false;if(!a||!M)return false;
  if(d>0){let i=a.findIndex(libreVacia);if(i<0){const it=carro.find(x=>x.s===s);if(!it)return false;it.c+=1;guardar();a.push({});i=a.length-1;sumo=true}
    a[i]={ej:k,eq:M.eq,n:M.n,d:M.d}}
  else{const i=a.map(c=>c.ej).lastIndexOf(k);if(i>=0)a[i]={eq:"",n:"",d:""}}
  a.sort((x,y)=>(y.ej?1:0)-(x.ej?1:0));guardarCamG();return sumo}
const detCamG=s=>(camG[s]||[]).map(c=>`${c.n} ${c.d} - ${c.eq||eqBase()}`);
/* Pack Messi + Ronaldo (Áureo, 4-dic-2026: «si alguien agrega por separado a Messi y después a Ronaldo, el descuento automático»).
   Cada par Messi + Ronaldo del carro queda a precio de pack: dos Medianas (ex Promo, 7-dic-2026) = $46.000 (−$4.000); cualquier otro par = −$5.000.
   Se emparejan de la más cara a la más barata. Los productos «Pack Messi + Ronaldo …» ya traen el precio rebajado y no suman aquí. */
const PACK_MR={messi:"camiseta-messi-barcelona-",ronaldo:"camiseta-ronaldo-portugal-",promo:4000,otro:5000};
function paresMR(){
  const u=k=>items().filter(x=>x.s.startsWith(PACK_MR[k])).flatMap(x=>Array(x.c).fill({promo:/-mediana$/.test(x.s),pr:x.p.precio||0})).sort((a,b)=>b.pr-a.pr);
  const m=u("messi"),r=u("ronaldo");return m.slice(0,Math.min(m.length,r.length)).map((x,i)=>[x,r[i]]);
}
const descMR=()=>paresMR().reduce((d,[a,b])=>d+(a.promo&&b.promo?PACK_MR.promo:PACK_MR.otro),0);
/* Oferta de camisetas personalizables (18-dic-2026): 2 o 3 del mismo tamaño en el carro = precio de oferta de la planilla
   (filas «Pack 2/3 camisetas personalizadas <talla>», en PRECIO_PACK_CAM), automático. Con 4 o más, la mejor combinación de 2 y 3. */
function precioTallaN(t,n){const x=porSlugX("camiseta-personalizada-"+t),u=x&&x.precio||0,a2=PRECIO_PACK_CAM[t+"2"]?2*u-PRECIO_PACK_CAM[t+"2"]:0,a3=PRECIO_PACK_CAM[t+"3"]?3*u-PRECIO_PACK_CAM[t+"3"]:0;
  const b=[0,0];for(let k=2;k<=n;k++)b[k]=Math.max(b[k-1],b[k-2]+a2,k>=3?b[k-3]+a3:0);return n*u-(b[n]||0)}
function descCP(){let d=0;["mediana","grande","gigante"].forEach(t=>{const x=items().find(y=>y.s==="camiseta-personalizada-"+t);if(x&&x.c>1)d+=x.c*(x.p.precio||0)-precioTallaN(t,x.c)});return d}
/* Animalitos a elección (Caro, 24-dic-2026): cualquier mezcla de 4 u 8 en el carro queda a precio de pack (filas «Pack 4|8 animalitos»
   de la planilla), automático; con más, la mejor combinación (12 = 8 + 4). Cada animalito va como producto, con su costo en el maestro. */
const nAni=()=>items().filter(x=>esAni(x.p)).reduce((a,x)=>a+x.c,0);
const uAni=()=>(P.find(p=>esAni(p)&&p.precio)||{}).precio||0;
function descAniN(n){const u=uAni(),b=[0];for(let k=1;k<=n;k++){b[k]=b[k-1];for(const t in PRECIO_PACK_ANI)if(k>=+t)b[k]=Math.max(b[k],b[k-t]+u*t-PRECIO_PACK_ANI[t])}return b[n]||0}
const descAni=()=>descAniN(nAni());
function avisoAni(){const n=nAni();if(!n)return"";const k=Object.keys(PRECIO_PACK_ANI).map(Number).sort((a,b)=>a-b).find(t=>t>n&&t-n<=8);
  return k?`<button class="of-talla" onclick="aniMeta=0;location.hash='#p/animalitos'">🐾 Agrega ${k-n} animalito${k-n>1?"s":""} más y llévate ${k} por ${clp(PRECIO_PACK_ANI[k])} <b>+ Elegir</b></button>`:""}
/* Ramos (28-dic-2026): 3 ramos, iguales o distintos, a precio de pack (fila «Pack 3 ramos» de la planilla), automático; 6 = dos veces. */
const nRamo=()=>items().filter(x=>esRamo(x.p)).reduce((a,x)=>a+x.c,0);
const uRamo=()=>(P.find(p=>esRamo(p)&&p.precio)||{}).precio||0;
const kRamo=()=>Object.keys(PRECIO_PACK_RAMO).map(Number)[0]||0;
const descRamoN=n=>{const k=kRamo();return k?Math.floor(n/k)*Math.max(0,uRamo()*k-PRECIO_PACK_RAMO[k]):0};
const descRamo=()=>descRamoN(nRamo());
function avisoRamo(){const n=nRamo(),k=kRamo();if(!n||!descRamoN(k)||n%k===0)return"";const f=k-n%k,o=P.find(p=>esRamo(p)&&p.precio&&!p.oculto&&!carro.some(x=>x.s===p.slug))||P.find(esRamo);
  return `<button class="of-talla" onclick="location.hash='#p/${o.slug}'">💐 Agrega ${f} ramo${f>1?"s":""} más y llévate ${k} por ${clp(PRECIO_PACK_RAMO[k])} <b>+ Elegir</b></button>`}
/* Figuras 3D por cantidad (OFERTA_3D, config.js): automático en el carro, por serie. Sin la oferta vigente todo da 0 y nada cambia. */
const grupos3D=()=>LANDING_3D.map(s=>({s,n:items().filter(x=>of3De(x.p)===s).reduce((a,x)=>a+x.c,0)})).filter(g=>g.n);
const desc3D=()=>grupos3D().reduce((d,g)=>d+g.n*OFERTA_3D.lista-of3Tot(g.n),0);
const gana3D=()=>{const t=grupos3D().reduce((a,g)=>a+of3Tot(g.n),0);return t>0&&t>=OFERTA_3D.regaloDesde};
const descPackMR=()=>descMR()+descCP()+descAni()+descRamo()+desc3D();
/* Aviso en «Lo que llevas»: con 1 o 2 personalizables del mismo tamaño, la oferta de agregar una más; con 2 o 3, la oferta ya aplicada. */
function avisoOfertaTalla(x){const t=tallaCam(x.p);if(!t)return"";const n=x.c,u=x.p.precio||0,sig=n+1;
  const ya=n>1&&n*u>precioTallaN(t,n)?`<div class="of-talla ok">🔥 Oferta aplicada: ${n} por ${clp(precioTallaN(t,n))} · ahorras ${clp(n*u-precioTallaN(t,n))}</div>`:"";
  const mas=sig<=3&&PRECIO_PACK_CAM[t+sig]?`<button class="of-talla" data-q="${x.s}" data-d="1">🔥 Agrega 1 más y llévate ${sig} por ${clp(PRECIO_PACK_CAM[t+sig])} <b>+ Agregar</b></button>`:"";
  return ya+mas}
const txtPackMR=sin3D=>{const n=paresMR().length,mr=`Pack Messi + Ronaldo${n>1?` × ${n}`:""}`;const c=descCP()?(n?"Ofertas de camisetas":"Oferta camisetas personalizables"):n?mr:"";
  return[c,descAni()?"Pack de animalitos":"",descRamo()?`${kRamo()} ramos por ${clp(PRECIO_PACK_RAMO[kRamo()])}${nRamo()>=2*kRamo()?` × ${Math.floor(nRamo()/kRamo())}`:""}`:"",...(sin3D?[]:grupos3D().filter(g=>g.n>1).map(g=>`Precio por llevar ${g.n} figuras ${g.s.serie}`))].filter(Boolean).join(" + ")};
/* Empaques de regalo (16-dic-2026): hasta uno por producto del carro (máx. 10). datos.emps = [{de, para, ded}, …]. */
const maxEmp=()=>Math.min(10,Math.max(1,items().reduce((a,x)=>a+x.c,0)+camisetas.length));
function empaques(){if(!Array.isArray(datos.emps)||!datos.emps.length)datos.emps=[{}];if(datos.emps.length>maxEmp())datos.emps.length=maxEmp();return datos.emps}
const nEmp=()=>empaques().length;
function totales(){
  const cam=precioCamsTot(camisetas.length), mini=minis*5000;
  const desc=descEscudos(nEscudos()), emp=bumps.empaque?PROP.empaque*nEmp():0;
  const descCol=Math.round(items().filter(x=>coleccion.has(x.s)).reduce((s,x)=>s+x.p.precio*PROP.coleccionDesc,0)/10)*10;
  /* prod = solo productos (sin empaque): es lo que cuenta para el envío gratis (Áureo, 3-dic-2026: el empaque no da envío gratis). */
  const descPack=descPackMR();
  const prod=subtotal()+cam+mini-desc-descCol-descPack;
  return {cam,mini,desc,emp,descCol,descPack,prod,base:prod+emp};
}
/* Áureo, 4-dic-2026: «coloca la oferta del escudo solamente» → sin pelota ni complementos; tras las camisetas va «segundo».
   Para volver a la colección, sacar el «return[]» del principio. */
function complementos(){return[];const e0=escudosEn()[0];if(!e0)return[];const club=norm(e0.p.nombre);
  return P.filter(x=>x.precio&&!SIN_STOCK.includes(x.slug)&&!esEscudo(x)&&!/camiseta/i.test(x.nombre)&&(norm(x.nombre).includes(club)||/pelota|copa|bufanda/i.test(x.nombre)))}
function pasos(){if(embActivo())return emb3D()?f3Pasos(ganaRegalo()):embPasos(ganaRegalo());const e=escudosEn().length>0;return["pedido",...(e?["camisetas",complementos().length?"coleccion":"segundo"]:[...(camisetas.length?["camisetas"]:[]),"minis"]),"entrega","pago"]}
/* Mini de regalo: solo suman los productos desde PROP.regaloMinProducto ($13.000) y el pack de camisetas. */
let metaRegalo=0;
const sumaRegalo=p=>p&&(p.precio||0)>=PROP.regaloMinProducto;
const baseRegalo=()=>items().filter(x=>sumaRegalo(x.p)).reduce((a,x)=>a+x.p.precio*x.c,0)+precioCamsTot(camisetas.length);
function fijarMeta(){if(!metaRegalo)metaRegalo=Math.max(baseRegalo(),PROP.regaloMinProducto)+PROP.regaloMas}
const ganaRegalo=()=>!!(PROP.barra&&(gana3D()||(metaRegalo&&baseRegalo()>=metaRegalo)));
/* La mini de regalo ya no se agrega sola (Áureo, 21-nov-2026): se desbloquea y la persona dice «Sí, la quiero» y elige series.
   ganaRegalo() = la desbloqueó; llevaMini() = la aceptó (solo esa va al pedido, al resumen y a la bandeja). */
const llevaMini=()=>ganaRegalo()&&datos.miniSi===true;
function barra(base){if(!PROP.barra)return"";const meta=metaRegalo,br=baseRegalo(),pct=Math.min(100,(base<GRATIS_DESDE?base:br)/meta*100);
  const dg=dondeGratis();
  const txt=base<GRATIS_DESDE?`Te faltan <b>${clp(GRATIS_DESDE-base)}</b> para el envío gratis ${dg} 🚚`:br<meta&&!gana3D()?`¡Envío gratis ${dg}! Te faltan <b>${clp(meta-br)}</b> para una <b>mini sorpresa de regalo</b> 🎁<small style="display:block;color:var(--suave)">Suman los productos desde ${clp(PROP.regaloMinProducto)}</small>`:`<b>¡Ganaste una mini sorpresa de regalo!</b> 🎁`;
  return `<div class="progreso">${txt}<div class="riel"><div style="width:${pct}%"></div></div><div class="hitos"><span>$0</span><span>🚚 $20.000</span><span>🎁 ${clp(meta)}</span></div></div>`}
function puntos(){const S=pasos();return `<div class="puntos">${S.map((_,k)=>`<i class="${k<=paso?"ok":""}"></i>`).join("")}</div>`}
function mirar(){
  const enCarro=new Set(carro.map(c=>c.s)), cats=[...new Set(items().map(x=>x.p.cat))];
  const todas=[...new Set(P.filter(sumaRegalo).map(x=>x.cat))].sort((a,b)=>(cats.includes(b)-cats.includes(a))||ORDEN.indexOf(a)-ORDEN.indexOf(b));
  const cat=mirarCat||todas[0];
  /* Solo productos desde $13.000: con minis no se llega a la mini de regalo (Áureo, 20-nov-2026). */
  const L=P.filter(x=>x.cat===cat&&sumaRegalo(x)&&!enCarro.has(x.slug)&&!/camiseta/i.test(x.nombre)).slice(0,12);
  return `<div class="mirar"><div class="chips2">${todas.filter(c=>!/camiseta|personaliz/i.test(c)&&P.some(x=>x.cat===c&&sumaRegalo(x))).map(c=>`<button class="${c===cat?"sel":""}" data-mcat="${esc(c)}">${esc(c)}</button>`).join("")}</div>
    <div class="fila-prod">${L.map(x=>`<div class="prod"><a class="ver-p" href="#p/${x.slug}">${img(x)}<b>${esc(x.nombre)}</b></a>${clp(x.precio)}<button data-madd="${x.slug}">+ Agregar</button></div>`).join("")}
    <div class="prod todo" onclick="location.hash=''">Ver todo el catálogo →</div></div></div>`;
}
/* ---------- Embudo de escudos en el pedido (25-dic-2026, Áureo: «cada pantalla es una decisión, sí o no, en todas») ----------
   Solo si se entró por la página 1 (vitrina.js, EMB). Cada pantalla: una pregunta, un «sí» grande y un «No, gracias» en la barra fija. */
const EMB_NOMBRE={camisetas:"Camisetas",segundo:"Oferta única",otra:"Otra figura",regalo:"Tu regalo",entrega:"Tus datos",pago:"Pago"};
/* Antes de dibujar: retoma el paso si la página se recargó, apaga el embudo si el carro ya no es el suyo y, al volver a la oferta
   única, saca el escudo que esa pantalla había agregado (se decide de nuevo, sin sumar dos). */
function embPrepara(){
  if(!EMB.on)return;
  if(!embActivo()){embApaga();paso=0;return}
  embCarga();EMB.cat=false;
  const et=pasos()[paso];if(et==="segundo")embQuitaSeg();else if(et==="otra")f3Quita();
}
/* Recién recargada la página: el paso y la meta de la mini en que iba. */
function embCarga(){if(embVivo)return;embRecupera();metaRegalo=EMB.meta||0;fijarMeta();
  const S=pasos(),k=S.indexOf(EMB.paso==="pago"?"entrega":EMB.paso);   /* los datos de entrega no se guardan: del pago se vuelve a ellos */
  paso=k<0?S.indexOf("entrega"):k}
/* Entrada de las camisetas: solo la primera vez y si la persona no pidió menos movimiento. */
function embEntrada(){if(EMB.anim)return false;EMB.anim=true;embGuardar();return!(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)}
/* Oferta única: el mismo escudo destacado y, debajo, todos los demás (uno por equipo; al buscar, también sus otros tamaños). */
const SEG_N=12;
function embGrilla(e0,desc,elegir){
  const mv=p=>{const i=MAS_VENDIDOS.indexOf(p.slug);return i<0?99:i},caja=document.getElementById("segGrilla"),bus=document.getElementById("segBusca"),mas=document.getElementById("segMas");
  const E=P.filter(x=>embVende(x)&&x.slug!==e0.s),uno=E.filter(x=>!esVarSec(x)).sort((a,b)=>mv(a)-mv(b)||P.indexOf(a)-P.indexOf(b));
  let tab="",todo=false;
  const pinta=()=>{const q=bus.value.trim(),L=q?E.filter(x=>coincide(x.nombre+" "+textoVar(x),q)):uno.filter(x=>!tab||(tab==="i")===esIntl(x)),M=q||todo?L:L.slice(0,SEG_N);
    document.querySelectorAll("[data-segtab]").forEach(b=>b.setAttribute("aria-current",String(!q&&b.dataset.segtab===tab)));
    caja.innerHTML=M.map(x=>`<div class="ver-c"><a class="ver-p" href="#p/${x.slug}" data-ver="${x.slug}"><span class="ft">${img(x)}</span><b>${esc(q?x.nombre:NOMBRE_VARIANTES[x.slug]||x.nombre)}</b><small>${esc(x.tam)}</small><s>${clp(x.precio)}</s><strong>${clp(x.precio-desc)}</strong></a><button type="button" class="ver-add" data-seg="${x.slug}" aria-label="Agregar ${esc(x.nombre)}">+ Agregar</button></div>`).join("")||`<p class="nota">No encontramos «${esc(q)}». Revisa cómo lo escribiste o prueba con otro equipo.</p>`;
    caja.querySelectorAll("[data-seg]").forEach(b=>b.onclick=()=>elegir(b.dataset.seg));
    /* Foto y nombre abren la ficha con el precio de oferta (catálogo en modo oferta, vitrina.js); ‹ o «Sumar» vuelven aquí (31-dic-2026) */
    caja.querySelectorAll("[data-ver]").forEach(a=>a.onclick=()=>{embDecide("segundo","ficha",{producto:porSlug(a.dataset.ver).nombre});EMB.cat=true;EMB.k=0;embGuardar()});
    mas.hidden=M.length>=L.length;mas.textContent=`Ver más escudos (${L.length-M.length})`};
  bus.oninput=pinta;bus.onkeydown=e=>{if(e.key==="Enter")bus.blur()};mas.onclick=()=>{todo=true;pinta()};
  document.querySelectorAll("[data-segtab]").forEach(b=>b.onclick=()=>{tab=b.dataset.segtab;bus.value="";todo=false;pinta()});
  pinta()}
/* Lleva a la primera casilla vacía de las camisetas (el aviso solo no dice cuál falta). */
function embFalta(){const L=[...document.querySelectorAll("#vista [data-cn],#vista [data-cd]")].find(i=>!i.value.trim());if(L){L.focus({preventScroll:true});L.scrollIntoView({behavior:"smooth",block:"center"})}}
function embAnota(etapa){Object.assign(EMB,{paso:etapa,meta:metaRegalo,mini:datos.miniSi,series:datos.series,camReg:datos.camReg});embGuardar()}
const embN=()=>EMB.pack?3:2;   /* pantallas antes del pedido + 1: la landing y, en «arma tu equipo», la de elegir */
const embDecide=(etapa,decision,mas)=>medir("EmbudoDecision",Object.assign({paso:paso+embN(),pantalla:etapa,decision,rama:embRama()},mas||{}));
const embPie=(si,no)=>`<div class="emb-pie">${si}${no}</div>`;
function siguiente(){const S=pasos();paso=Math.min(paso+1,S.length-1);vistaPedido()}

function vistaPedido(){
  modo("en-pedido","Tu pedido");window.scrollTo(0,0);
  embPrepara();
  const v=document.getElementById("vista"), I=items(), S=pasos();
  pasarCamisetas();try{localStorage.setItem("aureo-cams",JSON.stringify(camisetas))}catch(e){}pintarFlot();
  if(!I.length&&!camisetas.length){paso=0;metaRegalo=0;v.innerHTML=`<div class="wrap vacio-carro"><p class="serif" style="font-size:26px">Tu pedido está vacío</p><p class="nota">Elige tu escudo y vuelve aquí.</p><button class="btn-grande" style="max-width:280px;margin-top:10px" onclick="location.hash=''">Ver catálogo</button></div>`;return}
  if(paso>=S.length)paso=S.length-1;
  fijarMeta();
  const etapa=S[paso], T=totales(), tc=tramosCombo(), sola=solaFila();
  const emb=embActivo();   /* embudo de escudos: la misma etapa, como una sola decisión */
  if(emb){document.body.classList.add("embudo");document.getElementById("titulo").textContent=`Paso ${paso+embN()} de ${S.length+embN()-1} · ${EMB_NOMBRE[etapa]}`;embAnota(etapa);
    if(embVista!==etapa){embVista=etapa;document.getElementById("toast").classList.remove("ver");   /* un aviso de la pantalla anterior no pasa a esta */
      medir("EmbudoPaso",{paso:paso+embN(),pantalla:etapa,rama:embRama()})}}
  const e0=escudosEn()[0], h=e0?hincha(e0.p):null, apodo=h?h[0]:"hincha";
  let html="", pie="";

  if(etapa==="pedido"){
    const g=enviadoReciente();
    html=`${navidadVigente()?`<div class="panel nav-aviso"><p class="nota" style="margin:0"><b>🎄 Pide hasta el ${URGENCIA.dia} y llega antes de Navidad.</b> Si no lo encargas ahora, no te llega antes del 24. ${esc(URGENCIA.fueraTxt)}.</p></div>`:""}${g?`<div class="panel" style="border-color:var(--oro)"><p class="nota" style="margin:0">Ya enviaste este pedido (<b>${esc(g.id)}</b>). Si no alcanzó a llegar, continúa y mándalo de nuevo. Si quieres hacer otro, <a href="#" data-nuevo>empieza un pedido nuevo</a>.</p></div>`:""}<div class="panel"><h3>Lo que llevas</h3>${I.map(x=>`<div class="item"><a class="ver-p" href="#p/${x.p.slug}" tabindex="-1" aria-hidden="true">${img(x.p)}</a><div class="n"><a class="ver-p" href="#p/${x.p.slug}">${esc(x.p.nombre)}</a><small>${clp(x.p.precio)} c/u</small><button class="quitar" data-quitar="${x.s}">Quitar</button></div>
      <div class="cant"><button data-q="${x.s}" data-d="-1">−</button><span>${x.c}</span><button data-q="${x.s}" data-d="1">+</button></div></div>${avisoOfertaTalla(x)}`).join("")}
      ${(()=>{const G=camsG();if(!G.length)return"";const eb=eqBase();
        const ops=eq=>[`<option value=""${eq?"":" selected"}>Elige el equipo…</option>`,...[...(eb?[eb]:[]),...EQUIPOS_CAM.map(x=>x[0]).filter(x=>x!==eb),OTRO_EQ].map(x=>`<option${x===eq?" selected":""}>${esc(x)}</option>`)].join("");
        const fila=({s,i,t,c,nom})=>{const et=`${esc(nom.replace(/^Camiseta personalizada /,"Camiseta "))}${G.filter(g=>g.s===s).length>1?" "+(i+1):""}`,M=c.ej&&MODELOS_CAM.find(m=>m.k===c.ej);
          if(M)return `<div class="cam-fila modelo"><button class="cam-x" data-gx="${s}|${i}" aria-label="Quitar esta camiseta">✕</button><img src="${M.f(t)}" alt=""><div><div class="et">${et} · modelo listo</div><b>${esc(M.t)}</b> · ${esc(M.eq)} · N° ${M.d}</div></div>`;
          return `<div class="cam-fila"><button class="cam-x" data-gx="${s}|${i}" aria-label="Quitar esta camiseta">✕</button><img src="${fotoEq(c.eq||"")}" alt="" data-gimg="${s}|${i}">
          <div><div class="et">${esc(nom.replace(/^Camiseta personalizada /,"Camiseta "))}${G.filter(g=>g.s===s).length>1?" "+(i+1):""} · hasta ${CAM_LETRAS[t]} letras</div><select data-geq="${s}|${i}">${ops(c.eq||"")}</select>
          <div class="nn"><input maxlength="${CAM_LETRAS[t]}" placeholder="Nombre (máx. ${CAM_LETRAS[t]})" value="${esc(c.n)}" data-gn="${s}|${i}"><input class="num" inputmode="numeric" maxlength="2" placeholder="N°" value="${esc(c.d)}" data-gd="${s}|${i}"></div></div></div>`};
        return [...new Set(G.map(g=>g.s))].map(s=>{const L=G.filter(g=>g.s===s),t=L[0].t,libres=L.filter(g=>!g.c.ej).length;
          return `<div class="cam-modelos"><p class="nota"><b>¿Quieres alguno de nuestros modelos?</b> Marca cuántas de cada uno${L.length>1?"; las demás las personalizas abajo":""}.</p>`+
            MODELOS_CAM.map(M=>{const n=L.filter(g=>g.c.ej===M.k).length;return `<div class="cm${n?" si":""}"><img src="${M.f(t)}" alt=""><span><b>${n?"✓ ":""}${esc(M.t)}</b><small>${esc(M.eq)} · N° ${M.d}</small></span>
              <div class="cant"><button data-gm="${s}|${M.k}" data-d="-1"${n?"":" disabled"}>−</button><span>${n}</span><button data-gm="${s}|${M.k}" data-d="1">+</button></div></div>`}).join("")+`</div>`+
            L.map((g,j)=>(j===L.length-libres?`<p class="nota" style="margin:12px 0 4px"><b>${libres<L.length?(libres>1?`Las ${libres} personalizadas`:"La personalizada"):"Tus camisetas"}:</b> elige el equipo y escribe el nombre y el número${libres>1?" de cada una":""}.</p>`:"")+fila(g)).join("")}).join("")})()}
      ${camisetas.length?(()=>{const pc=P.find(esCamisa);return `<div class="item">${pc?img(pc):`<img src="${fotoEq("")}" alt="">`}<div class="n">👕 Camiseta${camisetas.length>1?"s":""} del pack<small>${clp(T.cam)} en total · nombre y número en el paso siguiente</small><button class="quitar" data-quitar="__pack">Quitar</button></div>
      <div class="cant"><button data-pk="-1">−</button><span>${camisetas.length}</span><button data-pk="1">+</button></div></div>`})():""}
      ${avisoAni()}${avisoRamo()}${T.descPack?`<div class="res"><span>${txtPackMR()}</span><span style="color:var(--verde)">−${clp(T.descPack)}</span></div>`:""}
      ${T.desc?`<div class="res"><span>Descuento por ${nEscudos()} escudos</span><span style="color:var(--verde)">−${clp(T.desc)}</span></div>`:""}
      <button class="op" style="margin-top:8px" data-mirar>${mirando?"Cerrar":"+ Seguir mirando"}</button>${mirando?mirar():""}</div>${barra(T.prod)}`;
    pie=`<button class="btn-grande" data-sig>Continuar · ${clp(T.base)}</button>`;
  }

  if(etapa==="camisetas"&&!e0){
    /* Camisetas sin escudo (3-dic-2026): pack de camisetas solas, con equipo, nombre y número de cada una. */
    const k=camisetas.length, R=PROP.camRegaloCada, falta=R&&k?R-k:0;
    const opsEq=eq=>[`<option value=""${eq?"":" selected"}>Elige el equipo…</option>`,...[...EQUIPOS_CAM.map(x=>x[0]),OTRO_EQ].map(x=>`<option${x===eq?" selected":""}>${esc(x)}</option>`)].join("");
    const fila=(c,i,reg)=>`<div class="cam-fila${reg?" regalo":""}">${reg?"":`<button class="cam-x" data-cx="${i}" aria-label="Quitar esta camiseta">✕</button>`}<img src="${fotoEq(c.eq||"")}" alt="" data-fimg="${reg?"r":i}">
      <div><div class="et">${reg?"🎁 DE REGALO":"Camiseta "+(i+1)}</div><select data-ceq="${reg?"r":i}">${opsEq(c.eq||"")}</select>
      <div class="nn"><input maxlength="5" placeholder="Nombre (máx. 5)" value="${esc(c.n)}" data-cn="${reg?"r":i}"><input class="num" inputmode="numeric" maxlength="2" placeholder="N°" value="${esc(c.d)}" data-cd="${reg?"r":i}"></div></div></div>`;
    const ops=[...new Set([1,2,3,4,5,k])].filter(Boolean).sort((a,b)=>a-b);
    html=`<div class="oferta"><div class="t1">Camisetas personalizadas</div>
      <h2>Tus camisetas</h2>
      <p style="margin:0">Cada una con el equipo, el nombre y el número que quieras. Mientras más llevas, más baratas.</p>
      <div class="opciones">${ops.map(n=>`<button class="op${k===n?" sel":""}" data-cam="${n}"><b>${n===R?`${n} + 1 🎁`:n}</b>${camsSinOferta(n)>solasPrecio(n)?`<s style="color:var(--suave)">${clp(camsSinOferta(n))}</s> `:""}${clp(solasPrecio(n))}</button>`).join("")}</div>
      ${k?`<div class="precios">${camsSinOferta(k)>solasPrecio(k)?`<s>${clp(camsSinOferta(k))}</s>`:""}<b>${clp(solasPrecio(k))}</b>${camsSinOferta(k)>solasPrecio(k)?`<span>Ahorras ${clp(camsSinOferta(k)-solasPrecio(k))}</span>`:""}</div>
        ${camisetas.map((c,i)=>fila(c,i,false)).join("")}
        ${camRegalo()?fila(datos.camReg||{},0,true):R?`<div class="meta-cam">🎁 Si llevas ${R}, te regalamos la ${R+1}.ª. ${falta>0?`Te ${falta===1?"falta 1":`faltan ${falta}`}.`:""}</div>`:""}`:""}
      </div>`;
    pie=`<button class="btn-grande oro" data-sig>Continuar · ${clp(T.base)}</button>`;
    html+=`<button class="no-gracias" data-nogracias="camisetas">Quitar las camisetas</button>`;
  }

  if(etapa==="camisetas"&&e0){
    const solas=(()=>{const s=sola;if(!s)return n=>0;const m=(s.det.match(/\$[\d.]+/g)||[]).map(num);const T3={1:s.precio,2:m[0]||s.precio*2,3:m[1]||s.precio*3};return n=>n<=3?T3[n]:T3[3]+(n-3)*(m[2]||s.precio)})();
    const eqBase=(EQUIPOS_CAM.find(x=>norm(x[0])===norm(e0.p.nombre))||[e0.p.nombre])[0];
    /* Solo camisetas del mismo equipo del escudo (Áureo, 21-nov-2026): el par de config.js (parCam). Si el equipo no tiene,
       salen las de clientes de ese club; nunca las de otro equipo. El carrusel mezclado solo sale cuando no hay par. */
    const par=parCam(e0.p), cams=par.length?par:CAMISETAS.filter(c=>norm(c[2])===norm(e0.p.nombre)).slice(0,2).map(([f])=>CAM_BASE+f);
    const k=camisetas.length, opsEq=eq=>[eqBase,...EQUIPOS_CAM.map(x=>x[0]).filter(x=>x!==eqBase),OTRO_EQ].map(x=>`<option${x===eq?" selected":""}>${esc(x)}</option>`).join("");
    const fila=(c,i,reg)=>`<div class="cam-fila${reg?" regalo":""}">${reg?"":`<button class="cam-x" data-cx="${i}" aria-label="Quitar esta camiseta">✕</button>`}<img src="${fotoEq(c.eq||eqBase)}" alt="" data-fimg="${reg?"r":i}">
      <div><div class="et">${reg?"🎁 DE REGALO":"Camiseta "+(i+1)}</div><select data-ceq="${reg?"r":i}">${opsEq(c.eq||eqBase)}</select>
      <div class="nn"><input maxlength="5" placeholder="Nombre (máx. 5)" value="${esc(c.n)}" data-cn="${reg?"r":i}"><input class="num" inputmode="numeric" maxlength="2" placeholder="N°" value="${esc(c.d)}" data-cd="${reg?"r":i}"></div></div></div>`;
    const falta=PROP.camRegaloCada&&k?PROP.camRegaloCada-k:0, R=PROP.camRegaloCada;
    const n=EMB.n||1,entra=emb&&embEntrada(),eb=emb?T.base-precioCams(k):e0.p.precio;   /* eb = lo que ya lleva en escudos */
    html=`${emb?`<div class="emb-listo${entra?" emb-anim":""}"><span>✓ ${n>1?`Tus ${n} ${esc(e0.p.nombre)} ya están`:`Tu ${esc(e0.p.nombre)} ya está`} en tu pedido</span></div>`:""}<div class="oferta${entra?" emb-anim":""}">${emb?"":tag("1 de 2")}<div class="t1">${emb?`<span class="emb-llave">🔓</span> `:""}Solo por llevar tu escudo</div>
      <h2>${emb?"¿Le sumas las camisetas?":`El pack del ${esc(apodo)}`}</h2>
      <p style="margin:0">Tu ${esc(e0.p.nombre)} + una camiseta con el nombre y el número de cada uno. ¿En tu casa hay de otro equipo? Cada camiseta puede ser de un club distinto.</p>
      <div class="montaje${par.length?" par":""}">${img(e0.p)}${cams.length?`<span class="mas">+</span><div class="cams">${cams.map(s=>`<img src="${s}" alt="">`).join("")}</div>`:""}${entra?`<span class="emb-bloques" aria-hidden="true">${"<i></i>".repeat(12)}</span>`:""}</div>
      ${par.length?"":carrusel()}
      ${emb&&!k?`<p class="emb-cuantas">Sí, quiero camisetas. ¿Cuántas?</p>`:""}<div class="opciones">${[1,2,3,4,5].map(n=>`<button class="op${k===n?" sel":""}" data-cam="${n}"><b>${n===R?`${n} + 1 🎁`:n}</b><s style="color:var(--suave)">${clp(solas(n))}</s> ${clp(precioCams(n))}</button>`).join("")}</div>
      ${R&&!k?`<p class="nota" style="margin:8px 0 0;text-align:center">🎁 <b>Si llevas ${R}, te regalamos la ${R+1}.ª</b></p>`:""}
      ${k?`<div class="precios"><s>${clp(eb+solas(k))}</s><b>${clp(eb+precioCams(k))}</b><span>Ahorras ${clp(solas(k)-precioCams(k))}</span></div>
        ${camisetas.map((c,i)=>fila(c,i,false)).join("")}
        ${camRegalo()?fila(datos.camReg||{},0,true):`<div class="meta-cam">${tag("G")}🎁 Si llevas ${R}, te regalamos la ${R+1}.ª. ${falta>0?`Te ${falta===1?"falta 1":`faltan ${falta}`}.`:""}</div>`}`:""}
      </div>`;
    pie=k?`<button class="btn-grande oro" data-sig>Sí, agregar el pack</button>`:`<button class="btn-grande oro" data-cam="2">Quiero el pack</button>`;
    const noCam=`<button class="no-gracias" data-nogracias="camisetas">No, gracias, solo ${emb&&n>1?"los escudos":"el escudo"}</button>`;
    /* Embudo: sin cantidad, los botones 1 a 5 son el «sí»; con cantidad, el «sí» es el botón fijo. El «no» siempre a la vista. */
    if(emb)pie=embPie(k?`<button class="btn-grande oro" data-sig>Sí, agregar ${k>1?"las camisetas":"la camiseta"} · <span>total ${clp(T.base)}</span></button>`:"",noCam);
    else html+=noCam;
  }

  if(etapa==="coleccion"){
    const C=complementos(), pr=PROXIMOS[e0.s]||[], pct=Math.round(PROP.coleccionDesc*100);
    const en=s=>carro.some(c=>c.s===s);
    html=`<div class="oferta coleccion">${tag("2 de 2")}<div class="t1">Oferta única · solo en este paso</div>
      <h2>Completa la colección del ${esc(apodo)}</h2>
      <p style="margin:0">Escudo, camiseta y más: todo lo del ${esc(e0.p.nombre)} con <b>${pct}% de descuento</b>, en el mismo envío. Si sigues, esta oferta no vuelve a aparecer.</p>
      <div class="montaje">${img(e0.p)}<span class="mas">+</span><div class="cams">${(camisetas.length?[fotoEq((EQUIPOS_CAM.find(x=>norm(x[0])===norm(e0.p.nombre))||[])[0])]:[]).map(s=>`<img src="${s}" alt="">`).join("")}${C.slice(0,1).map(x=>img(x)).join("")}</div></div>
      ${C.map(x=>`<div class="item-c${en(x.slug)?" en":""}">${img(x)}<div class="info-c"><b>${esc(x.nombre)}</b><s style="color:var(--suave)">${clp(x.precio)}</s> ${clp(Math.round(x.precio*(1-PROP.coleccionDesc)/10)*10)}</div><button data-col="${x.slug}">${en(x.slug)?"✓ Agregado":"+ Agregar"}</button></div>`).join("")}
      ${pr.map(([n,e])=>`<div class="item-c prox"><div class="placeholder" style="width:64px;height:64px;padding:2px;font-size:9px">[foto]</div><div class="info-c"><b>${esc(n)}</b>${esc(e)}</div></div>`).join("")}
      ${T.descCol?`<div class="precios"><b>−${clp(T.descCol)}</b><span>Ahorro de la colección</span></div>`:""}
      </div><button class="no-gracias" data-nogracias="coleccion">No, gracias</button>`;
    pie=`<button class="btn-grande" data-sig>Continuar · ${clp(T.base)}</button>`;
    medir("OfertaVista",{oferta:"coleccion"});
  }

  if(etapa==="segundo"){
    const n0=nEscudos(), desc=descEscudos(n0+1)-descEscudos(n0), otros=P.filter(x=>esEscudo(x)&&x.precio&&x.slug!==e0.s).slice(0,9);
    html=`<div class="oferta">${tag("2 de 2")}<div class="t1">Una sola vez, aquí</div>
      <h2>¿Alguien más en tu familia es hincha?</h2>
      <p style="margin:0">Llévale el suyo: <b>por cada escudo extra te descontamos ${clp(PROP.descPorEscudo)}</b>. Viajan juntos, en el mismo envío.</p>
      <button class="op" style="width:100%;margin-top:12px;display:flex;gap:10px;align-items:center" data-seg="${e0.s}">${img(e0.p)}<span style="text-align:left"><b>Otro ${esc(e0.p.nombre)}</b><s style="color:var(--suave)">${clp(e0.p.precio)}</s> <b style="display:inline">${clp(e0.p.precio-desc)}</b></span></button>
      <p class="nota" style="margin-top:12px">O elige el de otro equipo:</p>
      <div class="elige">${otros.map(x=>`<div class="ver-c"><a class="ver-p" href="#p/${x.slug}">${img(x)}<b>${esc(x.nombre)}</b><s>${clp(x.precio)}</s>${clp(x.precio-desc)}</a><button type="button" class="ver-add" data-seg="${x.slug}" aria-label="Agregar ${esc(x.nombre)}">+ Agregar</button></div>`).join("")}</div></div>
      <button class="no-gracias" data-nogracias="segundo">No, gracias</button>`;
    pie=`<button class="btn-grande" data-sig>Continuar · ${clp(T.base)}</button>`;
    if(emb){
      html=`<div class="oferta emb-seg"><div class="t1">Una sola vez, aquí</div>
        <h2>¿Alguien más en tu casa es hincha?</h2>
        <p style="margin:0">${n0>1?`Ya llevas ${n0}. El siguiente también va`:"Llévale el suyo"} con <b>${clp(desc)} de descuento</b>, en el mismo envío.</p>
        <button type="button" class="seg-igual" data-seg="${e0.s}">${img(e0.p)}<span><b>Otro ${esc(e0.p.nombre)}</b><s>${clp(e0.p.precio)}</s> <strong>${clp(e0.p.precio-desc)}</strong><em>Ahorras ${clp(desc)}</em></span></button>
        <div class="seg-cab"><h3>O el de otro equipo</h3><a href="#c/escudos-chilenos" data-segcat>Ver catálogo →</a></div>
        <input class="seg-busca" id="segBusca" type="search" enterkeyhint="search" autocomplete="off" placeholder="Busca tu equipo…" aria-label="Busca tu equipo">
        <div class="h-chips seg-tabs"><button type="button" class="h-chip" data-segtab="">Todos</button><button type="button" class="h-chip" data-segtab="c">Chilenos</button><button type="button" class="h-chip" data-segtab="i">Internacionales</button></div>
        <div class="seg-grilla" id="segGrilla"></div>
        <button type="button" class="seg-mas" id="segMas" hidden></button>
        <a class="emb-link" href="#c/escudos-chilenos" data-segcat>Ver el catálogo completo de escudos</a></div>`;
      pie=embPie(`<button class="btn-grande oro" data-seg="${e0.s}">Sí, otro ${esc(e0.p.nombre)} · <span>${clp(e0.p.precio-desc)}</span></button>`,`<button class="no-gracias" data-nogracias="segundo">No, gracias</button>`);
    }
  }

  /* Embudo de Figuras 3D: «¿Le sumas otra de la serie?» (vitrina.js, f3Otra). A precio normal: hoy no hay oferta para estas figuras. */
  if(etapa==="otra"){html=f3Otra();pie=embPie(`<button class="btn-grande oro" data-f3si></button>`,`<button class="no-gracias" data-nogracias="otra">No, gracias, solo mi ${esc(f3Nom(porSlug(embS)))}</button>`)}

  /* Mini de regalo como pantalla propia (solo en el embudo y solo si la ganó); en el pedido de siempre va dentro de «entrega». */
  if(etapa==="regalo"){
    const fotos=P.filter(x=>/3D mini/i.test(x.cat)&&x.precio&&!SIN_STOCK.includes(x.slug)).slice(0,3), si=datos.miniSi===true;
    const sel=i=>`<select data-serie="${i}"><option value="">Serie ${i+1}…</option>${SERIES.map(s=>`<option${(datos.series||[])[i]===s?" selected":""}>${s}</option>`).join("")}</select>`;
    html=`<div class="oferta emb-regalo"><h2>${si?"🎁 ¡Es tuya!":"🎁 Ganaste una minifigura sorpresa de regalo. ¿La quieres?"}</h2>
      <p style="margin:0">Una figura 3D en mini bloques, como estas. ${si?"Si quieres, elige hasta 4 series que te gusten y nosotros elegimos cuál te llega.":"Va gratis en el mismo envío."}</p>
      <div class="fotos">${fotos.map(x=>img(x)).join("")}</div>${si?`<div class="series">${[0,1,2,3].map(sel).join("")}</div>`:""}</div>`;
    pie=embPie(si?`<button class="btn-grande oro" data-sig>Continuar</button>`:`<button class="btn-grande oro" data-emini>Sí, la quiero</button>`,`<button class="no-gracias" data-nogracias="regalo">No, gracias</button>`);
  }

  if(etapa==="minis"){
    const M=P.filter(x=>/3D mini/i.test(x.cat)&&x.precio&&!SIN_STOCK.includes(x.slug)&&x.precio<=7000&&!carro.some(c=>c.s===x.slug)).slice(0,9);
    html=`<div class="oferta">${tag("1 de 1")}<div class="t1">Antes de terminar</div>
      <h2>Agrégale una mini por poco</h2><p style="margin:0">Van en el mismo envío. ${T.prod<GRATIS_DESDE?`Con ${clp(GRATIS_DESDE-T.prod)} más, el envío es gratis ${dondeGratis()}.`:""}</p>
      <div class="elige">${M.map(x=>`<div class="ver-c"><a class="ver-p" href="#p/${x.slug}">${img(x)}<b>${esc(x.nombre)}</b>+ ${clp(precioFicha(x,1))}</a><button type="button" class="ver-add" data-mas="${x.slug}" aria-label="Agregar ${esc(x.nombre)}">+ Agregar</button></div>`).join("")}</div></div>
      <button class="no-gracias" data-nogracias="minis">No, gracias</button>`;
    pie=`<button class="btn-grande" data-sig>Continuar · ${clp(T.base)}</button>`;
  }

  if(etapa==="entrega"){
    const punto=false;datos.mod="Domicilio"; /* Sin Punto Blue desde el 4-dic-2026 */
    const dedOps=[escudosEn().length?`Para el ${apodo} más grande de la casa`:"Para el más fan de la casa","Feliz cumpleaños. Que lo disfrutes armándolo","Feliz Navidad, con todo el cariño"];
    const minisFoto=P.filter(x=>/3D mini/i.test(x.cat)&&x.precio&&!SIN_STOCK.includes(x.slug)).slice(0,3);
    const sel=(i)=>`<select data-serie="${i}"><option value="">Serie ${i+1}…</option>${SERIES.map(s=>`<option${(datos.series||[])[i]===s?" selected":""}>${s}</option>`).join("")}</select>`;
    html=`<div class="panel datos-cli"><h3>¿A dónde lo mandamos?</h3>
    <label class="campo">Teléfono<input id="fTel" type="tel" inputmode="tel" autocomplete="tel" placeholder="9 1234 5678"></label>
    ${EQUIPO||datos.rec?"":`<p class="nota rec-nota">¿Ya nos compraste? Con tu teléfono completamos el resto.</p>`}
    <div id="recompra">${recompraHTML()}</div>
    <div id="datosCli" ${datos.rec?"hidden":""}>
    <label class="campo">Nombre y apellido de quien recibe<input id="fNom" autocomplete="name"></label>
    <label class="campo">Correo<input id="fMail" type="email" inputmode="email" autocomplete="email" placeholder="tu@correo.cl"></label>
    <label class="campo">Región<select id="fReg">${REGIONES.map(r=>`<option value="${r}">${r} (${NUM_REGION[r]})</option>`).join("")}</select></label>
      <label class="campo">Comuna<select id="fComSel"></select><input type="hidden" id="fCom"></label>
    <div id="comMano" hidden><label class="campo">Escribe tu comuna<input id="fComTxt" autocomplete="address-level2" placeholder="Ej.: Puerto Varas"></label></div>
    <p class="nota" id="comAviso" hidden></p><div class="chips-ded" id="comSug"></div>
    <div class="dir-bloque"><div class="dir-tit">Dirección</div>
      <div class="fila"><label class="campo" style="flex:2">Calle<input id="fCalle" autocomplete="address-line1" placeholder="Ej.: Av. Matta"></label>
        <label class="campo" style="flex:1">Número<input id="fNum" inputmode="text" placeholder="1234 o S/N"></label></div>
      <label class="campo">Departamento, oficina, etc. <small style="color:var(--suave)">(opcional)</small><input id="fDep" autocomplete="address-line2" placeholder="Ej.: Depto 504, torre B"></label>
      <label class="campo">Referencia <small style="color:var(--suave)">(opcional)</small><input id="fRef" placeholder="Ej.: Villa Los Aromos, cerca del colegio"></label></div>
    </div>
    <div class="envio-linea"><span style="font-size:22px">🚚</span><span id="envioLinea"></span></div>
    <p class="nota nav-linea" id="navLinea" hidden></p>
    <label class="check"><input type="checkbox" id="fReg2" ${datos.regalo?"checked":""}> Es para regalo: lo mandamos directo</label>
    ${datos.regalo&&PROP.empaque?`<label class="bump"><input type="checkbox" data-bump="empaque" ${bumps.empaque?"checked":""}><span>${tag("D")}<b>Empaque de regalo + tarjeta escrita a mano · ${clp(PROP.empaque)} c/u</b>Llega listo para entregar. Cada empaque va con su tarjeta de mensaje y su tarjetita «De / Para».</span></label>
      ${bumps.empaque?`<div class="emp-cant"><span>¿Cuántos empaques?</span><button type="button" data-emp="-1" ${nEmp()<=1?"disabled":""} aria-label="Uno menos">−</button><b>${nEmp()}</b><button type="button" data-emp="1" ${nEmp()>=maxEmp()?"disabled":""} aria-label="Uno más">+</button><small>${clp(PROP.empaque*nEmp())}</small></div>
        ${empaques().map((e,i)=>`<div class="emp-regalo">${nEmp()>1?`<div class="emp-tit">🎁 Regalo ${i+1}</div>`:""}
        <div class="fila"><label class="campo" style="flex:1">De<input data-ek="de" data-ei="${i}" maxlength="30" placeholder="Ej.: Tu tía Caro" value="${esc(e.de||"")}"></label>
        <label class="campo" style="flex:1">Para<input data-ek="para" data-ei="${i}" maxlength="30" placeholder="Ej.: Benja" value="${esc(e.para||"")}"></label></div>
        <input data-ek="ded" data-ei="${i}" maxlength="50" placeholder="Tu mensaje (máx. 50 caracteres)" value="${esc(e.ded||"")}" class="emp-ded"><div class="cuenta" data-cuenta="${i}">${(e.ded||"").length}/50</div>
        <div class="chips-ded">${dedOps.map(d=>`<button type="button" data-ded="${esc(d)}" data-ei="${i}">“${esc(d)}”</button>`).join("")}</div></div>`).join("")}`:""}`:""}
    ${datos.regalo&&!bumps.empaque?`<div class="de-para"><p class="nota" style="margin:8px 0 4px">🎁 Va con una tarjetita «De / Para», sin costo. ¿Qué le escribimos?</p>
      <div class="fila"><label class="campo" style="flex:1">De<input id="fDe" maxlength="30" placeholder="Ej.: Tu tía Caro"></label>
      <label class="campo" style="flex:1">Para<input id="fPara" maxlength="30" placeholder="Ej.: Benja"></label></div></div>`:""}
    </div>
    ${ganaRegalo()&&!emb?`<div class="mini-regalo">${tag("B")}<b>🎁 ¡Desbloqueaste una minifigura sorpresa de regalo!</b>
      <p class="nota" style="margin:4px 0 0">Una figura 3D en mini bloques, como estas. ${datos.miniSi?"Elige hasta 4 series que te gusten y nosotros elegimos cuál te llega.":"¿La quieres? Va gratis en el mismo envío."}</p>
      <div class="fotos">${minisFoto.map(x=>img(x)).join("")}</div>
      ${datos.miniSi===true?`<div class="series">${[0,1,2,3].map(sel).join("")}</div><button class="no-gracias" style="margin-top:6px" data-mini="no">No la quiero</button>`
        :datos.miniSi===false?`<p class="nota" style="margin:0">Elegiste no llevarla. <a href="#" data-mini="si">Cambiar: sí la quiero</a></p>`
        :`<div class="opciones"><button class="op sel" data-mini="si"><b>🎁 Sí, la quiero</b></button><button class="op" data-mini="no"><b>No, gracias</b></button></div>`}</div>`:""}
    <div class="panel panel-pedido"><h3>Resumen de tu pedido</h3>
    ${I.map(x=>`<div class="res"><span>${esc(x.p.nombre)} × ${x.c}</span><span>${clp(x.p.precio*x.c)}</span></div>`).join("")}
    ${T.cam?`<div class="res"><span>Camisetas × ${camisetas.length}${camRegalo()?" + 1 de regalo":""} <small style="color:var(--verde)">pack</small></span><span>${clp(T.cam)}</span></div>`:""}
    ${T.descCol?`<div class="res"><span>Oferta de la colección</span><span style="color:var(--verde)">−${clp(T.descCol)}</span></div>`:""}
    ${T.descPack?`<div class="res"><span>${txtPackMR()}</span><span style="color:var(--verde)">−${clp(T.descPack)}</span></div>`:""}
    ${T.desc?`<div class="res"><span>Descuento por ${nEscudos()} escudos</span><span style="color:var(--verde)">−${clp(T.desc)}</span></div>`:""}
    ${T.mini?`<div class="res"><span>Mini sorpresa × ${minis}</span><span>${clp(T.mini)}</span></div>`:""}
    ${T.emp?`<div class="res"><span>Empaque de regalo${nEmp()>1?` × ${nEmp()}`:""}</span><span>${clp(T.emp)}</span></div>`:""}
    ${llevaMini()?`<div class="res"><span>🎁 Minifigura sorpresa</span><span style="color:var(--verde)">$0</span></div>`:""}
    <div class="res"><span id="envioRes"></span><span id="envioTxt"></span></div>
    ${PROP.prioridad?`<label class="prio"><input type="checkbox" id="fPrio" ${datos.prio?"checked":""}><span><b>⚡ Prioridad en el despacho +${clp(PROP.prioridad)}</b><span id="prioTxt"></span></span></label>`:""}
    <div class="res total"><span>Total</span><span id="totalTxt"></span></div>
    <div class="ahorro" id="ahorro"></div>
    <p class="nota">Usamos tus datos para preparar y enviar tu pedido: <a href="privacidad/" target="_blank" rel="noopener">cómo los cuidamos</a>. Al enviarlo aceptas los <a href="terminos/" target="_blank" rel="noopener">términos y condiciones</a>.</p></div>`;
    pie=`<button class="btn-grande" id="alPago">Continuar al pago</button>`;
  }

  /* Paga y envía (Áureo, 20-nov-2026): las cuentas de Javi y Caro con «Copiar» ANTES de abrir WhatsApp. */
  if(etapa==="pago"){
    const F=totalFinal(), C=cuentasListas(), sel=C.find(c=>c.quien===datos.cuenta)||C[0];
    const fila=(k,v)=>`<div class="dato-p"><div><span>${esc(k)}</span><br><b>${esc(v)}</b></div><button data-copiar="${esc(v)}">Copiar</button></div>`;
    const lejosP=navidadVigente()&&URGENCIA.fuera.indexOf(datos.reg)>=0;
    html=`${navidadVigente()?`<div class="panel nav-aviso${lejosP?" lejos":""}"><p class="nota" style="margin:0">${lejosP?`⚠️ <b>A ${esc(datos.reg)} ya no alcanza a llegar antes de Navidad</b>: llega después del 24.`:`🎄 <b>Envíalo hoy y llega antes de Navidad.</b> Pedidos hasta el ${URGENCIA.dia}; después ya no alcanza.`}</p></div>`:""}<div class="panel"><h3>Paga por transferencia</h3>
      ${fila("Total a transferir",String(F.total)).replace(`<b>${F.total}</b>`,`<b>${clp(F.total)}</b>`)}
      ${C.length?`<p class="nota" style="margin:12px 0 6px">Transfiere a <b>una</b> de estas cuentas:</p>
        ${C.length>1?`<div class="opciones">${C.map(c=>`<button class="op${c===sel?" sel":""}" data-cuenta="${esc(c.quien)}"><b>Cuenta de ${esc(c.quien)}</b></button>`).join("")}</div>`:""}
        ${sel.datos.map(([k,v])=>fila(k,v)).join("")}
        <p class="nota" style="margin:10px 0 0">Después de transferir, envíanos el pedido por WhatsApp y el comprobante. Con eso lo dejamos listo.</p>`
      :`<p class="nota" style="margin:12px 0 0">Envíanos el pedido por WhatsApp y te mandamos ahí los datos para transferir.</p>`}
      </div>
      <div class="panel"><h3>Tu pedido</h3>${resumenCorto(F).map(l=>`<div class="res"><span>${esc(l)}</span></div>`).join("")}<div class="res total"><span>Total</span><span>${clp(F.total)}</span></div></div>
      ${C.length?`<button class="no-gracias" data-enviar="despues">Enviar el pedido ahora y transferir después</button>`:""}`;
    pie=C.length?`<button class="btn-grande wa" data-enviar="pagado">Ya transferí · Enviar por WhatsApp</button>`:`<button class="btn-grande wa" data-enviar="despues">Enviar pedido por WhatsApp</button>`;
  }

  if(etapa==="pago"&&EQUIPO){
    const F=totalFinal();
    html=`<div class="panel"><h3>Modo equipo · ${esc(EQUIPO)}</h3><p class="nota" style="margin:0">El pedido se guarda en la <b>bandeja</b> como «Pendiente», con los datos del cliente. No se abre WhatsApp. Cuando el cliente pague, márcalo en la bandeja.</p></div>
      <div class="panel"><h3>Pedido de ${esc(datos.nom||"")}</h3>${resumenCorto(F).map(l=>`<div class="res"><span>${esc(l)}</span></div>`).join("")}<div class="res total"><span>Total</span><span>${clp(F.total)}</span></div></div>`;
    pie=`<button class="btn-grande" id="guardarEq">Guardar en la bandeja</button>`;
  }
  v.innerHTML=`<div class="wrap pedido">${emb?"":puntos()}${html}</div><div class="barra-fija">${pie}</div>`;

  // Eventos comunes
  v.querySelectorAll("[data-sig]").forEach(b=>b.onclick=()=>{if(etapa==="pedido"&&camsG().some(({c})=>!c.eq||!c.n.trim()||c.d==="")){toast("Elige el equipo y escribe el nombre y el número de cada camiseta");return}if(etapa==="camisetas"&&camisetas.length)medir("OfertaAceptada",{oferta:"pack",camisetas:camisetas.length});if(etapa==="camisetas"&&([...camisetas,...(camRegalo()?[datos.camReg||{}]:[])]).some(c=>!c.n||c.d===""||c.d===undefined)){toast("Escribe el nombre y el número de cada camiseta");if(emb)embFalta();return}if(etapa==="camisetas"&&!e0&&([...camisetas,...(camRegalo()?[datos.camReg||{}]:[])]).some(c=>!c.eq)){toast("Elige el equipo de cada camiseta");return}if(emb&&etapa==="camisetas")embDecide(etapa,"si",{camisetas:camisetas.length});siguiente()});
  v.querySelectorAll("[data-nogracias]").forEach(b=>b.onclick=()=>{if(emb)embDecide(etapa,"no");if(etapa==="regalo")datos.miniSi=false;if(b.dataset.nogracias==="camisetas"){camisetas=[];guardar();if(!e0){vistaPedido();return}}siguiente()});
  v.querySelectorAll("[data-nuevo]").forEach(a=>a.onclick=ev=>{ev.preventDefault();pedidoNuevo()});
  v.querySelectorAll("[data-mirar]").forEach(b=>b.onclick=()=>{mirando=!mirando;vistaPedido()});
  v.querySelectorAll("[data-mcat]").forEach(b=>b.onclick=()=>{mirarCat=b.dataset.mcat;const x=window.scrollY;vistaPedido();window.scrollTo(0,x)});
  v.querySelectorAll("[data-madd]").forEach(b=>b.onclick=()=>{agregar(b.dataset.madd,1,true);const x=window.scrollY;vistaPedido();window.scrollTo(0,x)});
  v.querySelectorAll("[data-q]").forEach(b=>b.onclick=()=>{const it=carro.find(x=>x.s===b.dataset.q);it.c+=+b.dataset.d;if(it.c<1)carro=carro.filter(x=>x!==it);guardar();vistaPedido()});
  /* Quitar del pedido (Áureo, 20-dic-2026: «agregan camisetas y luego no las pueden borrar»): cada producto tiene «Quitar»,
     las camisetas del pack tienen − / + en «Lo que llevas» y cada camiseta tiene su ✕. */
  const reVer=()=>{const y=window.scrollY;vistaPedido();window.scrollTo(0,y)};
  v.querySelectorAll("[data-quitar]").forEach(b=>b.onclick=()=>{const s=b.dataset.quitar;if(s==="__pack"){camisetas=[];delete datos.camReg}else{carro=carro.filter(x=>x.s!==s);delete camG[s];guardarCamG()}guardar();toast("Lo quitamos de tu pedido");reVer()});
  v.querySelectorAll("[data-pk]").forEach(b=>b.onclick=()=>{if(+b.dataset.pk>0)camisetas.push({n:"",d:""});else camisetas.pop();guardar();reVer()});
  v.querySelectorAll("[data-cx]").forEach(b=>b.onclick=()=>{camisetas.splice(+b.dataset.cx,1);guardar();reVer()});
  v.querySelectorAll("[data-gx]").forEach(b=>b.onclick=()=>{const [s,i]=b.dataset.gx.split("|"),it=carro.find(x=>x.s===s);camsG();if(camG[s])camG[s].splice(+i,1);
    if(it){it.c-=1;if(it.c<1){carro=carro.filter(x=>x!==it);delete camG[s]}}guardarCamG();guardar();reVer()});
  const camDe=k=>k==="r"?(datos.camReg=datos.camReg||{n:"",d:""}):camisetas[+k];
  v.querySelectorAll("[data-cam]").forEach(b=>b.onclick=()=>{const k=+b.dataset.cam;camisetas=Array.from({length:k},(_,i)=>camisetas[i]||{n:"",d:""});const x=window.scrollY;vistaPedido();if(etapa==="camisetas")window.scrollTo(0,x)});
  v.querySelectorAll("[data-cn]").forEach(i=>i.oninput=()=>camDe(i.dataset.cn).n=i.value.toUpperCase());
  v.querySelectorAll("[data-cd]").forEach(i=>i.oninput=()=>camDe(i.dataset.cd).d=i.value.replace(/\D/g,""));
  const gDe=k=>{const [s,i]=k.split("|");camsG();return camG[s][+i]};
  v.querySelectorAll("[data-gm]").forEach(b=>b.onclick=()=>{const [s,k]=b.dataset.gm.split("|"),x=window.scrollY;const sumo=modeloCam(s,k,+b.dataset.d);vistaPedido();window.scrollTo(0,x);
    if(sumo){const it=carro.find(c=>c.s===s),p=it&&porSlug(s),t=p&&tallaCam(p);if(t&&typeof precioTallaN==="function")toast(`Agregamos 1 camiseta más: ${it.c} por ${clp(precioTallaN(t,it.c))}`)}});
  v.querySelectorAll("[data-gn]").forEach(i=>i.oninput=()=>{gDe(i.dataset.gn).n=i.value.toUpperCase();guardarCamG()});
  v.querySelectorAll("[data-gd]").forEach(i=>i.oninput=()=>{gDe(i.dataset.gd).d=i.value.replace(/\D/g,"");guardarCamG()});
  v.querySelectorAll("[data-geq]").forEach(s=>s.onchange=()=>{gDe(s.dataset.geq).eq=s.value;guardarCamG();v.querySelector(`[data-gimg="${s.dataset.geq}"]`).src=fotoEq(s.value)});
  v.querySelectorAll("[data-ceq]").forEach(s=>s.onchange=()=>{camDe(s.dataset.ceq).eq=s.value;v.querySelector(`[data-fimg="${s.dataset.ceq}"]`).src=fotoEq(s.value)});
  v.querySelectorAll("[data-col]").forEach(b=>b.onclick=()=>{const s=b.dataset.col;if(carro.some(c=>c.s===s)){carro=carro.filter(c=>c.s!==s);coleccion.delete(s);guardar()}else{agregar(s,1,true);coleccion.add(s);medir("OfertaAceptada",{oferta:"coleccion",item:s})}const x=window.scrollY;vistaPedido();window.scrollTo(0,x)});
  /* Embudo: el «sí» de la oferta única agrega ese escudo y pasa a la pantalla siguiente (sin aviso flotante). */
  if(emb){
    const elegir=s=>{if(EMB.seg)return;const x=porSlug(s);embDecide(etapa,s===e0.s?"si":"otro-equipo",{producto:x?x.nombre:s});agregar(s,1,true);EMB.seg=x?x.slug:s;siguiente()};
    v.querySelectorAll("[data-seg]").forEach(b=>b.onclick=()=>elegir(b.dataset.seg));
    if(etapa==="segundo")embGrilla(e0,embDesc(),elegir);
    if(etapa==="otra")f3Elige();
    v.querySelectorAll("[data-segcat]").forEach(b=>b.onclick=ev=>{ev.preventDefault();embDecide(etapa,"catalogo");embCatalogo(e0.p)});
    v.querySelectorAll("[data-emini]").forEach(b=>b.onclick=()=>{embDecide(etapa,"si");datos.miniSi=true;vistaPedido()});
    if(etapa==="regalo")v.querySelectorAll("[data-serie]").forEach(s=>s.onchange=()=>{datos.series=datos.series||[];datos.series[+s.dataset.serie]=s.value;embAnota(etapa)});
    if(etapa==="camisetas")v.querySelectorAll("[data-cn],[data-cd],[data-ceq]").forEach(i=>i.addEventListener("change",()=>{guardar();embAnota(etapa)}));
  }else v.querySelectorAll("[data-seg]").forEach(b=>b.onclick=()=>{agregar(b.dataset.seg,1,true);toast(`Descuento por ${nEscudos()} escudos: −${clp(descEscudos(nEscudos()))}`);siguiente()});
  v.querySelectorAll("[data-mas]").forEach(b=>b.onclick=()=>{agregar(b.dataset.mas,1);vistaPedido()});
  v.querySelectorAll("[data-copiar]").forEach(b=>b.onclick=async()=>{try{await navigator.clipboard.writeText(b.dataset.copiar);b.textContent="✓ Copiado"}catch(e){b.textContent="Mantén apretado para copiar"}});
  if(etapa==="pago")pedirNumero();
  if(etapa==="pago"&&EQUIPO){document.getElementById("guardarEq").onclick=ev=>guardarEquipo(ev.currentTarget);return}
  if(etapa==="pago"){
    v.querySelectorAll("[data-cuenta]").forEach(b=>b.onclick=()=>{datos.cuenta=b.dataset.cuenta;const x=window.scrollY;vistaPedido();window.scrollTo(0,x)});
    v.querySelectorAll("[data-enviar]").forEach(b=>b.onclick=()=>enviarPedido(b.dataset.enviar==="pagado"));
    return;
  }
  if(etapa!=="entrega")return;

  const base=T.base;
  [["fNom","nom"],["fTel","tel"],["fMail","mail"],["fReg","reg"],["fCom","com"],["fCalle","calle"],["fNum","num"],["fDep","dep"],["fRef","ref"],["fDe","de"],["fPara","para"]].forEach(([id,k])=>{const el=document.getElementById(id);if(!el)return;if(datos[k])el.value=datos[k];el.addEventListener("input",()=>{datos[k]=el.value;calc()});el.addEventListener("change",()=>{datos[k]=el.value;calc()})});
  recEnlazar();
  /* Comuna (6-dic-2026, Áureo): desplegable con las comunas de la región elegida (js/comunas.js, nombres de Blue).
     Última opción «No la encuentro / no sé mi región»: se escribe a mano; si coincide con una comuna de la lista se elige sola
     (y se corrige la región), si se parece se ofrecen sugerencias, y si no aparece igual se acepta: la bandeja la marca para revisar. */
  const selR=document.getElementById("fReg"),selC=document.getElementById("fComSel"),hidC=document.getElementById("fCom"),
    cajaM=document.getElementById("comMano"),txtC=document.getElementById("fComTxt"),avisoC=document.getElementById("comAviso"),sugC=document.getElementById("comSug"),OTRA="__otra";
  const ponerCom=c=>{hidC.value=c;datos.com=c;if(typeof calc==="function")calc()};
  const avisar=t=>{avisoC.hidden=!t;avisoC.innerHTML=t||""};
  const pintarCom=val=>{const l=COMUNAS[selR.value]||[],m=val?l.find(c=>normCom(c)===normCom(val)):"";
    selC.innerHTML=`<option value="">Elige tu comuna…</option>${l.map(c=>`<option${c===m?" selected":""}>${c}</option>`).join("")}<option value="${OTRA}">No la encuentro / no sé mi región</option>`;
    if(val&&!m){selC.value=OTRA;cajaM.hidden=false;txtC.value=val}else cajaM.hidden=true;
    sugC.innerHTML="";ponerCom(m||val||"")};
  const elegir=f=>{selR.value=f.region;datos.reg=f.region;pintarCom(f.comuna);avisar(`✓ ${esc(f.comuna)} está en la región de ${esc(f.region)} (${NUM_REGION[f.region]}).`)};
  selR.addEventListener("change",()=>{avisar("");pintarCom(cajaM.hidden?"":txtC.value.trim())});
  selC.onchange=()=>{avisar("");if(selC.value===OTRA){cajaM.hidden=false;avisar("Escribe tu comuna y te decimos en qué región está.");ponerCom(txtC.value.trim());txtC.focus()}else{cajaM.hidden=true;sugC.innerHTML="";ponerCom(selC.value)}};
  txtC.oninput=()=>{const v=txtC.value.trim(),n=normCom(v);sugC.innerHTML="";ponerCom(v);
    if(!v){avisar("Escribe tu comuna y te decimos en qué región está.");return}
    const f=buscarComuna(v,selR.value);if(f){elegir(f);return}
    const sug=n.length<3?[]:Object.entries(COMUNAS).flatMap(([r,l])=>l.filter(c=>normCom(c).includes(n)).map(c=>({region:r,comuna:c}))).slice(0,5);
    sugC.innerHTML=sug.map((x,i)=>`<button type="button" data-sug="${i}">¿Es <b>${esc(x.comuna)}</b>, región de ${esc(x.region)}?</button>`).join("");
    sugC.querySelectorAll("[data-sug]").forEach(b=>b.onclick=()=>elegir(sug[+b.dataset.sug]));
    avisar(sug.length?"¿Es alguna de estas?":"No la tenemos en la lista, pero igual sirve: la revisamos contigo por WhatsApp antes de enviar.")};
  pintarCom(datos.com||"");
  const fr=document.getElementById("fReg2");fr.onchange=()=>{datos.regalo=fr.checked;if(!fr.checked)bumps.empaque=false;const x=window.scrollY;vistaPedido();window.scrollTo(0,x)};
  v.querySelectorAll("[data-bump]").forEach(b=>b.onchange=()=>{bumps[b.dataset.bump]=b.checked;const x=window.scrollY;vistaPedido();window.scrollTo(0,x)});
  /* Varios empaques (16-dic-2026): cada uno con su De / Para y su mensaje (datos.emps). */
  v.querySelectorAll("[data-emp]").forEach(b=>b.onclick=()=>{const L=empaques(),n=Math.min(Math.max(L.length+ +b.dataset.emp,1),maxEmp());while(L.length<n)L.push({});L.length=n;const x=window.scrollY;vistaPedido();window.scrollTo(0,x)});
  v.querySelectorAll("[data-ek]").forEach(el=>el.oninput=()=>{const e=empaques()[+el.dataset.ei];e[el.dataset.ek]=el.value;if(el.dataset.ek==="ded")v.querySelector(`[data-cuenta="${el.dataset.ei}"]`).textContent=el.value.length+"/50"});
  v.querySelectorAll("[data-ded]").forEach(b=>b.onclick=()=>{const i=+b.dataset.ei,e=empaques()[i],el=v.querySelector(`[data-ek="ded"][data-ei="${i}"]`);e.ded=b.dataset.ded;el.value=e.ded;v.querySelector(`[data-cuenta="${i}"]`).textContent=e.ded.length+"/50"});
  v.querySelectorAll("[data-mini]").forEach(b=>b.onclick=ev=>{ev.preventDefault();datos.miniSi=b.dataset.mini==="si";const x=window.scrollY;vistaPedido();window.scrollTo(0,x)});
  v.querySelectorAll("[data-serie]").forEach(s=>s.onchange=()=>{datos.series=datos.series||[];datos.series[+s.dataset.serie]=s.value});
  var calc=()=>{const reg=document.getElementById("fReg").value,com=document.getElementById("fCom").value,mod=datos.mod||"Domicilio",e=envio(reg,com,mod,T.prod);
    const dias=diasEnvio(reg);
    const donde=mod==="Domicilio"?`a domicilio${com?" en "+com:""}`:`a tu Punto Blue${com?" en "+com:""}`;
    document.getElementById("envioLinea").innerHTML=`<b>Envío ${donde}: ${e.c?clp(e.c):"Gratis"}</b>${e.porque?e.porque+" · ":""}llega en ${dias}`;
    const nl=document.getElementById("navLinea");if(nl){nl.hidden=!navidadVigente();if(!nl.hidden){const lejos=URGENCIA.fuera.indexOf(reg)>=0;nl.className="nota nav-linea"+(lejos?" lejos":"");
      nl.innerHTML=lejos?`⚠️ <b>A ${esc(reg)} ya no alcanza a llegar antes de Navidad.</b> Igual te lo mandamos, pero llega después del 24.`
        :`🎄 <b>Pidiendo hasta el ${URGENCIA.dia}, llega antes de Navidad.</b> Si lo dejas para después, no alcanza.`}}
    document.getElementById("envioRes").textContent="Envío "+(mod==="Domicilio"?"a domicilio":"a Punto Blue");
    document.getElementById("envioTxt").textContent=e.c?clp(e.c):"Gratis";
    const pt=document.getElementById("prioTxt");if(pt)pt.textContent="Tu pedido pasa adelante de la fila: lo armamos y despachamos antes que los pedidos que están esperando.";
    const tot=e.c+(datos.prio?PROP.prioridad:0);
    document.getElementById("totalTxt").textContent=clp(base+tot);
    const A=[];
    if(camisetas.length){const d=camsSinOferta(camisetas.length)-precioCamsTot(camisetas.length);if(d>0)A.push(["Camisetas del pack (vs. sueltas)",d])}
    if(camRegalo())A.push(["Camiseta de regalo",solaFila()?solaFila().precio:0]);
    if(T.desc)A.push([`Descuento por ${nEscudos()} escudos`,T.desc]);
    if(T.descCol)A.push(["Oferta de la colección",T.descCol]);
    if(T.descPack-desc3D())A.push([txtPackMR(true),T.descPack-desc3D()]);   /* las figuras 3D son precio por cantidad, no un ahorro */
    if(llevaMini())A.push(["Minifigura sorpresa de regalo",5000]);
    if(!e.c)A.push(["Envío gratis",3000]);
    const ah=A.reduce((s,x)=>s+x[1],0);
    document.getElementById("ahorro").innerHTML=`<div class="fila-a"><span>Pagas</span><b>${clp(base+tot)}</b></div>${ah?`<div class="fila-a verde"><span>Ahorras en total</span><b>${clp(ah)}</b></div><ul>${A.map(([n,v])=>`<li><span>${n}</span><span>${clp(v)}</span></li>`).join("")}</ul>`:""}`;
    return{...e,tot}};
  calc();
  const fp=document.getElementById("fPrio");if(fp)fp.onchange=()=>{datos.prio=fp.checked;calc()};
  v.querySelectorAll("[data-mod]").forEach(b=>b.onclick=()=>{datos.mod=b.dataset.mod;const x=window.scrollY;vistaPedido();window.scrollTo(0,x)});
  document.getElementById("alPago").onclick=()=>{
    const g=id=>document.getElementById(id).value.trim();
    const R=datos.rec&&datos.rec.t===tel8w(g("fTel"))?datos.rec:null;if(!R)datos.rec=null;
    const falta=(R?[["fTel","teléfono"]]:[["fNom","nombre"],["fTel","teléfono"],...(EQUIPO?[]:[["fMail","correo"]]),["fCom","comuna"],["fCalle","calle"],["fNum","número (si no tiene, escribe S/N)"]]).filter(([id])=>!g(id)).map(([,n])=>n);
    if(falta.length){toast("Falta: "+falta.join(", "));return}
    if(!emb&&ganaRegalo()&&datos.miniSi===undefined){toast("Dinos si quieres tu minifigura de regalo 🎁");document.querySelector(".mini-regalo").scrollIntoView({behavior:"smooth",block:"center"});return}
    if(!emb&&llevaMini()&&!(datos.series||[]).some(Boolean)){toast("Elige al menos una serie para tu minifigura");return}
    if(g("fTel").replace(/\D/g,"").length<8){toast("Revisa el teléfono: debe tener al menos 8 números");return}
    if(R){Object.assign(datos,{nom:R.nombre,tel:g("fTel"),mail:"",reg:R.region,com:R.comuna,calle:"",num:"",dep:"",ref:"",mod:"Domicilio"});siguiente();return}
    if((!EQUIPO||g("fMail"))&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(g("fMail"))){toast("Revisa el correo");return}
    Object.assign(datos,{nom:g("fNom"),tel:g("fTel"),mail:g("fMail"),reg:g("fReg"),com:g("fCom"),calle:g("fCalle"),num:g("fNum"),dep:g("fDep"),ref:g("fRef"),mod:datos.mod||"Domicilio"});
    siguiente();
  };
}

/* ---------- Recompra por teléfono (Áureo, 5-dic-2026: «que se suban automáticos sus datos solo colocando su teléfono») ----------
   Al escribir el teléfono se pregunta a Cloudflare (/api/cliente) si ya compró. La respuesta viene TAPADA (nombre de pila, comuna,
   «Av. Ma••• 12••»): la página es pública y nadie debe poder sacar la dirección de otro probando números. Con «Sí, usar mis datos»
   el pedido viaja con recompra:true y Cloudflare le pone los datos completos antes de que llegue a la bandeja. Modo equipo: no. */
const tel8w=v=>String(v||"").replace(/\D/g,"").slice(-8);
let recTimer=null,recPedido="";
function recompraHTML(){
  const r=datos.rec||datos.recOf;if(!r)return"";
  const donde=esc([r.dir,r.comuna,r.region&&r.region!=="Metropolitana"?r.region:""].filter(Boolean).join(", "));
  if(datos.rec)return`<div class="recompra ok"><b>✓ Lo mandamos igual que la otra vez</b><span>${esc(r.nombre)} · ${donde}</span>${r.mail?`<span>${esc(r.mail)}</span>`:""}
    <button type="button" class="rec-link" data-rec="no">Cambiar mis datos</button></div>`;
  return`<div class="recompra"><b>👋 ¡Hola de nuevo, ${esc(r.nombre)}!</b><span>¿Te lo mandamos igual que la otra vez?</span><span class="rec-dir">${donde}</span>
    <div class="rec-bot"><button type="button" class="btn-grande" data-rec="si">Sí, usar mis datos</button><button type="button" class="no-gracias" data-rec="no">Escribir otros</button></div></div>`;
}
function recPintar(){const c=document.getElementById("recompra");if(!c)return;c.innerHTML=recompraHTML();
  c.querySelectorAll("[data-rec]").forEach(b=>b.onclick=()=>{
    if(b.dataset.rec==="si"){const r=datos.recOf;if(!r)return;datos.rec=r;datos.reg=REGIONES.includes(r.region)?r.region:"Metropolitana";datos.com=r.comuna;datos.mod="Domicilio";medir("Recompra",{});}
    else{recPedido=(datos.rec||datos.recOf||{}).t||recPedido;datos.rec=null;datos.recOf=null;}
    const x=window.scrollY;vistaPedido();window.scrollTo(0,x)})}
function recEnlazar(){
  recPintar();const el=document.getElementById("fTel");if(!el||EQUIPO)return;
  el.addEventListener("input",()=>{const t=tel8w(el.value);clearTimeout(recTimer);
    if(datos.rec&&datos.rec.t!==t){datos.rec=null;datos.recOf=null;const x=window.scrollY;vistaPedido();window.scrollTo(0,x);document.getElementById("fTel").focus();return}
    if(datos.recOf&&datos.recOf.t!==t){datos.recOf=null;recPintar()}
    if(t.length<8||String(el.value).replace(/\D/g,"").length<8||t===recPedido||datos.rec||typeof API_BASE==="undefined"||!API_BASE||VISTA_PREVIA)return;
    recTimer=setTimeout(()=>{recPedido=t;
      fetch(API_BASE+"/cliente",{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify({tel:el.value})}).then(r=>r.ok?r.json():null).then(r=>{
        if(!r||!r.encontrado||tel8w((document.getElementById("fTel")||{}).value)!==t||datos.rec)return;
        datos.recOf={t,nombre:r.nombre,region:r.region,comuna:r.comuna,dir:r.dir,mail:r.mail};recPintar();
        if(!(datos.nom||"").trim())document.getElementById("recompra").scrollIntoView({behavior:"smooth",block:"nearest"})}).catch(()=>{})},450)});
}

/* ---------- Pago y envío por WhatsApp ---------- */
function cuentasListas(){return (typeof CUENTAS==="undefined"?[]:CUENTAS).filter(c=>c&&c.datos&&c.datos.length&&c.datos.every(([,v])=>v&&!String(v).startsWith("(")))}
function totalFinal(){const T=totales(),mod=datos.mod||"Domicilio",e=envio(datos.reg||"Metropolitana",datos.com||"",mod,T.prod),tot=e.c+(datos.prio?PROP.prioridad:0);return{T,e,mod,tot,total:T.base+tot}}
const eqBase=()=>{const e=escudosEn()[0];return e?(EQUIPOS_CAM.find(x=>norm(x[0])===norm(e.p.nombre))||[e.p.nombre])[0]:""};
/* Líneas cortas del pedido: las usa la pantalla de pago y el mensaje de WhatsApp. */
/* Tarjetita «De / Para» del regalo sin empaque (Áureo, 4-dic-2026). Con empaque va la dedicatoria escrita a mano. */
/* Varios empaques de regalo (Áureo, 16-dic-2026): la persona elige cuántos (hasta uno por producto, máx. 10) y cada uno lleva
   su tarjeta de mensaje y su tarjetita «De / Para». textoEmp = «De: Caro / Para: Benja · "Feliz Navidad"». */
const textoEmp=e=>{const d=(e.de||"").trim(),p=(e.para||"").trim(),m=(e.ded||"").trim();return[d||p?`De: ${d||"-"} / Para: ${p||"-"}`:"",m?`"${m}"`:""].filter(Boolean).join(" · ")};
const dePara=()=>{if(!datos.regalo||bumps.empaque)return"";const d=(datos.de||"").trim(),p=(datos.para||"").trim();return d||p?`De: ${d||"-"} / Para: ${p||"-"}`:""};
function resumenCorto(F){
  const L=items().map(x=>`${x.p.nombre}${x.c>1?` x${x.c}`:""}${tallaCam(x.p)?`: ${detCamG(x.s).join(", ")}`:""}`);
  if(camisetas.length)L.push(`${camisetas.length} camiseta${camisetas.length>1?"s":""}${camRegalo()?" + 1 de regalo":""}: ${[...camisetas,...(camRegalo()?[datos.camReg||{}]:[])].map(c=>`${c.n} ${c.d}${(c.eq||eqBase())!==eqBase()?` (${c.eq})`:""}`).join(", ")}`);
  if(F.T.descPack-desc3D())L.push(`${txtPackMR(true)}: -${clp(F.T.descPack-desc3D())}`);
  grupos3D().forEach(g=>L.push(`${g.n} figura${g.n>1?"s":""} ${g.s.serie}: ${clp(of3Tot(g.n))}`));
  if(F.T.mini)L.push(`Mini sorpresa x${minis}`);
  if(llevaMini())L.push(`Mini de regalo${(datos.series||[]).filter(Boolean).length?` (${datos.series.filter(Boolean).join(", ")})`:""}`);
  if(F.T.emp)empaques().forEach((e,i)=>L.push(`Empaque de regalo${nEmp()>1?` ${i+1}`:""}${textoEmp(e)?`: ${textoEmp(e)}`:""}`));
  if(dePara())L.push(`Tarjeta ${dePara()}`);
  if(datos.prio)L.push("Prioridad en el despacho");
  L.push(`Envío ${F.mod==="Domicilio"?"a domicilio":"a punto Blue"}: ${F.e.c?clp(F.e.c):"gratis"}`);
  return L;
}
/* Dirección en 4 casillas (Áureo, 8-dic-2026): calle, número, depto/oficina y referencia. A la bandeja y a WhatsApp va todo
   junto en «dir» con armarDir (js/comunas.js): «Av. Matta 1234, Depto 504 · Ref: Villa Los Aromos». */
const dirCompleta=()=>armarDir(datos);
/* N° de pedido correlativo (16-dic-2026, Áureo: «AU- el número que sea correlativo, que no sea al azar, que no se repitan»): AU-571, AU-572…
   lo da Cloudflare (/api/numero), un solo contador que nunca se reinicia (el contador por día del 15-dic volvía a 001 cada medianoche).
   Se pide al llegar al paso de pago, porque al apretar «Enviar» WhatsApp tiene que abrirse en el mismo toque (no se puede esperar).
   Uno por carro: se reusa si se reenvía y se suelta con «Hacer un pedido nuevo». Si no llegó a tiempo, va el de respaldo con fecha
   (nuevoId, AU-aammdd-nnn: se distingue a la vista del correlativo y solo sale si Cloudflare no contestó ni al segundo intento); si ese choca con otro pedido, el Worker y Google lo guardan aparte como AU-…-2 en vez de botarlo.
   OJO (16-dic-2026): va en datos.nPed. Antes iba en datos.num, que es el NÚMERO DE LA CASA (fNum): el pedido salía con «1981» como N°,
   Google y Cloudflare lo rechazaban por formato y se perdía (todos los pedidos a domicilio entre el 15-dic 20:40 y el arreglo). */
let numPidiendo=null;
function pedirNumero(){
  if(datos.nPed)return Promise.resolve(datos.nPed);
  if(numPidiendo)return numPidiendo;
  const d=datos;
  numPidiendo=numeroNuevo().then(n=>{if(n&&!d.nPed)d.nPed=n;return d.nPed||""}).finally(()=>{numPidiendo=null});
  return numPidiendo;
}
/** Pide a Cloudflare el siguiente N° («» si no responde). También lo usa ⚡ Ingreso rápido (interno.js). */
function numeroNuevo(){
  if(VISTA_PREVIA)return Promise.resolve("AU-PRUEBA-001");   // vista previa: número de mentira, sin llamar a Cloudflare
  if(typeof API_BASE==="undefined"||!API_BASE)return Promise.resolve("");
  const pedir=()=>fetch(API_BASE+"/numero",{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:"{}"})
    .then(r=>r.json()).then(r=>r&&r.ok&&/^AU-\d{3,7}$/.test(r.id)?r.id:"").catch(()=>"");
  return pedir().then(n=>n||new Promise(ok=>setTimeout(ok,1500)).then(pedir));   // un segundo intento antes de caer al respaldo
}
/** El N° de este carro: el correlativo si ya llegó; si no, el de respaldo con fecha (queda fijo para reenvíos). */
const numeroPedido=()=>(/^AU-(\d|PRUEBA-)/.test(datos.nPed||"")?datos.nPed:(datos.nPed=nuevoId()));
function nuevoId(){const d=new Date(),pad=n=>String(n).padStart(2,"0");return`AU-${String(d.getFullYear()).slice(2)}${pad(d.getMonth()+1)}${pad(d.getDate())}-${Math.floor(900+Math.random()*100)}`}
/* Modo equipo: espera la respuesta de la bandeja para decir si quedó guardado. El número se mantiene al reintentar (no duplica). */
async function guardarEquipo(b){
  b.disabled=true;b.textContent="Guardando…";
  if(!datos.nPed)await pedirNumero();   // modo equipo sí puede esperar: no abre WhatsApp
  const F=totalFinal();datos.idEq=datos.idEq||numeroPedido();const id=datos.idEq;
  const g=k=>({fNom:datos.nom,fTel:datos.tel,fMail:datos.mail,fReg:datos.reg,fCom:datos.com,fDir:dirCompleta()}[k]||"");
  if(VISTA_PREVIA){b.disabled=false;b.textContent="Guardar en la bandeja";mostrarPrevia("",armarPedido({id,e:{...F.e,tot:F.tot},mod:F.mod,base:F.T.base,g,pagoA:""}),vistaPedido);return}
  guardarPedido({id,e:{...F.e,tot:F.tot},mod:F.mod,base:F.T.base,g,pagoA:""},true)
    .then(r=>{if(!r||!r.ok)throw new Error((r&&r.error)||"");ultimo={id,total:F.total,link:"",equipo:true};location.hash="#listo"})
    .catch(()=>{b.disabled=false;b.textContent="No se pudo guardar · Reintentar";toast("No se guardó. Revisa la señal y aprieta de nuevo.")});
}
/* «Lead» de Meta = pedido enviado por WhatsApp (25-dic-2026). Uno por pedido: reenviar el mismo N° no cuenta de nuevo. Solo valor y moneda. */
function medirEnvio(id,total){const g=enviadoReciente();if(g&&g.id===id)return;medir("Lead",{value:total,currency:"CLP"})}
function enviarPedido(pagado){
  const F=totalFinal(),id=numeroPedido();
  const cta=pagado&&cuentasListas().length?(cuentasListas().find(c=>c.quien===datos.cuenta)||cuentasListas()[0]).quien:"";
  /* Mensaje corto (Áureo, 20-nov-2026): el detalle completo (correo, teléfono, descuentos) queda en la bandeja de pedidos. */
  const M=[`Hola! Hice el pedido ${id} en la web`,"",...resumenCorto(F).map(l=>"- "+l),"",
    `Total: ${clp(F.total)}`,
    datos.rec?`Para: ${datos.nom}, ${datos.com} (mismos datos de mi compra anterior)`
      :`Para: ${datos.nom}, ${dirCompleta()}, ${datos.com}${datos.reg&&datos.reg!=="Metropolitana"?`, ${datos.reg}`:""}${F.mod!=="Domicilio"?" (buscarme el punto Blue mas cercano)":""}`,
    ...(datos.regalo?["Es para regalo"]:[]),"",
    cta?`Ya transferi a la cuenta de ${cta}. Te envio el comprobante.`:"Quedo atento/a para transferir."];
  const texto=sinTildes(M.join("\n")),link=waURL(texto);
  const g=k=>({fNom:datos.nom,fTel:datos.tel,fMail:datos.mail,fReg:datos.reg,fCom:datos.com,fDir:dirCompleta()}[k]||"");
  /* Vista previa: no se guarda, no se abre WhatsApp y no queda marcado como enviado; se muestra lo que habría salido. */
  if(VISTA_PREVIA){const p=armarPedido({id,e:{...F.e,tot:F.tot},mod:F.mod,base:F.T.base,g,pagoA:cta});if(datos.rec)p.recompra=true;
    medir("InitiateCheckout",{value:F.total,currency:"CLP",num_items:items().reduce((s,x)=>s+x.c,0)});medirEnvio(id,F.total);mostrarPrevia(texto,p,vistaPedido);return}
  guardarPedido({id,e:{...F.e,tot:F.tot},mod:F.mod,base:F.T.base,g,pagoA:cta});
  medir("InitiateCheckout",{value:F.total,currency:"CLP",num_items:items().reduce((s,x)=>s+x.c,0)});
  medirEnvio(id,F.total);
  /* El carro NO se vacía aquí: si WhatsApp no se abre o la persona vuelve, el pedido sigue ahí.
     Se vacía con «Hacer un pedido nuevo». Solo se recuerda el número y el total (nunca los datos personales). */
  ultimo={id,total:F.total,link,texto,pagado:!!cta};
  try{localStorage.setItem("aureo-enviado",JSON.stringify({id,total:F.total,pagado:!!cta,t:Date.now()}))}catch(e){}
  /* Primero la pantalla final y en el mismo toque se abre WhatsApp (si se espera, el celular lo bloquea). */
  location.hash="#listo";
  abrirWhatsApp(texto);
}

/* Copia del pedido a la bandeja de Áureo y Caro (pestaña «PEDIDOS WEB» del maestro, vía Apps Script).
   Va en segundo plano: si falla, el pedido igual sale por WhatsApp. Ahí marcan «Pagó a Javi/Caro» y pasa a VENTAS. */
/* Pedido a Cloudflare (fase 2, paso 1, 4-dic-2026): es la entrada principal y desde ahí pasa solo a Google.
   Se lee la respuesta y, si no llega, se reintenta (3 s, 10 s, 30 s, 90 s; si la persona salió a WhatsApp, sigue al volver).
   El envío directo a Google se mantiene como respaldo: Google ignora un N° repetido. */
function copiaCloudflare(p,n,siFalla){if(VISTA_PREVIA)return;if(typeof API_PEDIDOS==="undefined"||!API_PEDIDOS){if(siFalla)siFalla();return}n=n||0;
  const otra=()=>{if(n<4)setTimeout(()=>copiaCloudflare(p,n+1,siFalla),[3e3,1e4,3e4,9e4][n]);else if(siFalla)siFalla()};
  try{fetch(API_PEDIDOS,{method:"POST",keepalive:true,headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(p)})
    .then(r=>{if(r.status>=500||r.status===429)otra()}).catch(otra)}catch(e){otra()}}
/* Los animalitos van a la bandeja ya a precio de pack ($4.750 en el de 4, $4.500 en el de 8), no como descPack: el script de la bandeja
   solo sabe aplicar descPack a las camisetas Messi/Ronaldo, y así cada uno queda en VENTAS por lo que se pagó (24-dic-2026). */
function preciosAni(){let n=nAni();const u=uAni(),L=[];while(n>0){const d=descAniN(n),t=Object.keys(PRECIO_PACK_ANI).map(Number).sort((a,b)=>b-a).find(k=>k<=n&&descAniN(n-k)+u*k-PRECIO_PACK_ANI[k]===d&&d>descAniN(n-1));
  if(t){for(let i=0;i<t;i++)L.push(PRECIO_PACK_ANI[t]/t);n-=t}else{L.push(u);n--}}return L.sort((a,b)=>a-b)}
/* 2 o más camisetas personalizables del mismo tamaño van como pack (Caro, 24-dic-2026: «deben salir todas como pack»): una línea por
   pack, «Pack 3 camisetas personalizadas Mediana» a $70.000, con todos sus nombres. Mismo nombre que en Edición y en CATALOGO (costo incluido).
   4 = dos packs de 2; 5 = uno de 3 y uno de 2. descPack queda solo para Messi + Ronaldo. */
function packsCP(x){const m=x.s.match(/^camiseta-personalizada-(mediana|grande|gigante)$/);if(!m)return null;
  const t=m[1],T=t[0].toUpperCase()+t.slice(1),L=[];let n=x.c;
  while(n>1){const k=[3,2].find(k=>k<=n&&PRECIO_PACK_CAM[t+k]&&precioTallaN(t,n)===PRECIO_PACK_CAM[t+k]+precioTallaN(t,n-k));if(!k)break;L.push([k,PRECIO_PACK_CAM[t+k]]);n-=k}
  if(!L.length)return null;const det=detCamG(x.s),o={escudo:false,col:false};
  const R=L.map(([k,pu])=>({n:`Pack ${k} camisetas personalizadas ${T}`,c:1,pu,...o,det:det.splice(0,k)}));
  if(n)R.push({n:x.p.nombre,c:n,pu:x.p.precio||0,...o,det:det.splice(0,n)});return R}
/* Las figuras 3D por cantidad también van a la bandeja ya a lo que se pagó (4 = $5.000 cada una), por lo mismo que los animalitos. */
function precios3D(){return grupos3D().map(({s,n})=>{const t=of3Tot(n),b=Math.floor(t/n),r=t-b*n;return{s,L:Array.from({length:n},(_,i)=>b+(i<r?1:0))}})}
/* Los ramos van igual: 3 por $22.000 = 7.334 + 7.333 + 7.333 (suma exacta); el que sobra va a su precio. */
function preciosRamo(){const n=nRamo(),k=kRamo(),L=[];if(!descRamoN(n))return Array(n).fill(uRamo());
  const t=PRECIO_PACK_RAMO[k],b=Math.floor(t/k),r=t-b*k,q=n-n%k;for(let i=0;i<q;i++)L.push(b+(i%k<r?1:0));for(let i=q;i<n;i++)L.push(uRamo());return L.sort((a,b)=>a-b)}
function itemsPagados(){const L=preciosAni(),LR=preciosRamo(),L3=precios3D();return items().flatMap(x=>{const o={n:x.p.nombre,c:x.c,pu:x.p.precio||0,escudo:esEscudo(x.p),col:coleccion.has(x.s),...(tallaCam(x.p)?{det:detCamG(x.s)}:{})};
  const cp=packsCP(x);if(cp)return cp;
  const d3=L3.find(y=>y.s===of3De(x.p));
  if(!esAni(x.p)&&!esRamo(x.p)&&!d3)return[o];const g=[];(d3?d3.L:esRamo(x.p)?LR:L).splice(0,x.c).forEach(pu=>{const f=g.find(y=>y.pu===pu);f?f.c++:g.push({...o,c:1,pu})});return g})}
/* El pedido tal como viaja a Cloudflare y a Google (la vista previa lo muestra sin mandarlo). */
function armarPedido({id,e,mod,base,g,pagoA}){
    const T=totales(),eqB=eqBase();
    const r=camRegalo()?(datos.camReg||{}):null;
    return {tipo:"pedido",id,
      cliente:{nombre:g("fNom"),tel:g("fTel"),mail:g("fMail"),entrega:mod,region:g("fReg"),comuna:g("fCom"),dir:g("fDir"),necesita:""},
      items:itemsPagados(),
      camisetas:camisetas.length?{c:camisetas.length,total:T.cam,detalle:camisetas.map(c=>`${c.n} ${c.d} - ${c.eq||eqB}`),regalo:r?`${r.n||"?"} ${r.d||"?"} - ${r.eq||eqB}`:""}:null,
      mini:T.mini?{c:minis,total:T.mini}:null,
      regaloMini:llevaMini(),series:(datos.series||[]).filter(Boolean).join(", "),
      empaque:T.emp||0,dedicatoria:(T.emp?empaques().map(textoEmp).filter(Boolean).join(" | ").slice(0,120):dePara())||"",
      empaques:T.emp?empaques().map(e=>({de:(e.de||"").trim(),para:(e.para||"").trim(),ded:(e.ded||"").trim()})):[],descEscudos:T.desc||0,descCol:T.descCol||0,descPack:descMR(),
      envio:e.c||0,prioridad:datos.prio?PROP.prioridad:0,total:base+e.tot,esRegalo:!!datos.regalo,pagoDeclarado:pagoA||"",ingresadoPor:EQUIPO||""};
}
function guardarPedido(o,esperar){
  if(!PEDIDOS_URL)return esperar?Promise.reject(new Error("apagado")):undefined;
  if(VISTA_PREVIA)return esperar?Promise.reject(new Error("vista previa")):undefined;   // candado: nunca sale en vista previa
  try{
    const p=armarPedido(o);
    /* Recompra: la página solo conoce los datos tapados; los completa Cloudflare. Por eso NO se manda directo a Google (llegaría
       sin dirección y Google se queda con el primero que llega): solo si Cloudflare falla 5 veces, con el aviso para pedirlos. */
    if(datos.rec&&!esperar){p.recompra=true;copiaCloudflare(p,0,()=>{p.cliente.necesita="RECOMPRA: misma direccion que su compra anterior (completala desde su pedido anterior)";
      fetch(PEDIDOS_URL,{method:"POST",mode:"no-cors",keepalive:true,headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(p)}).catch(()=>{})});return}
    copiaCloudflare(p);
    if(esperar)return fetch(PEDIDOS_URL,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(p)}).then(r=>r.json());
    fetch(PEDIDOS_URL,{method:"POST",mode:"no-cors",keepalive:true,headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(p)}).catch(()=>{});
  }catch(err){if(esperar)return Promise.reject(err)}
}

/* Salto a WhatsApp (Áureo, 27-nov-2026). Antes iba a wa.me, que pasa por una página intermedia de WhatsApp con «Abrir aplicación»
   y «Descargar»: en el celular (sobre todo dentro de Instagram/Facebook) la clienta se quedaba ahí y perdía nuestra pantalla final,
   y en el computador siempre salía «Descargar». Ahora:
   · Celular: se abre la app de WhatsApp directo (whatsapp://), sin salir de la web. Si a los 2 s la web sigue a la vista
     (no se abrió), «Pedido listo» lo avisa y deja botones de respaldo.
   · Computador: WhatsApp Web directo en una pestaña nueva (sin la página de «Descargar»).
   · Respaldo en «Pedido listo»: botón grande, otra forma de abrirlo, «Copiar mi pedido» y el número escrito. */
const esCel=()=>/Android|iPhone|iPad|iPod|FBAN|FBAV|Instagram/i.test(navigator.userAgent)||matchMedia("(pointer:coarse)").matches;
const waURL=(t,m)=>{const e=encodeURIComponent(t);m=m||(esCel()?"app":"web");
  return m==="app"?`whatsapp://send?phone=${WHATSAPP}&text=${e}`:m==="web"?`https://web.whatsapp.com/send?phone=${WHATSAPP}&text=${e}`:`https://wa.me/${WHATSAPP}?text=${e}`};
const numeroWA=()=>{const n=String(WHATSAPP);return n.length===11&&n.startsWith("569")?`+56 9 ${n.slice(3,7)} ${n.slice(7)}`:"+"+n};
let waAbrio=null;
function abrirWhatsApp(texto){
  if(VISTA_PREVIA){mostrarPrevia(texto,null,vistaPedido);return}   // candado: en vista previa nunca se abre WhatsApp
  waAbrio=null;
  if(esCel()){
    document.addEventListener("visibilitychange",()=>{if(document.hidden)waAbrio=true},{once:true});
    location.href=waURL(texto,"app");
    setTimeout(()=>{if(waAbrio)return;waAbrio=false;avisoWA()},2000);
  }else{const w=window.open(waURL(texto,"web"),"_blank");waAbrio=!!w;if(!w)avisoWA()}
}
/* Vista previa (VISTA_PREVIA, config.js): en vez de enviar, muestra el mensaje de WhatsApp y el pedido que habrían salido.
   Quedan también en window.PREVIA (y los eventos de medición en window.MEDIDOS). «volver» redibuja la pantalla de antes. */
function mostrarPrevia(texto,p,volver,tit,titP){
  window.PREVIA={texto:texto||"",pedido:p||null};
  modo("en-pedido","Vista previa");window.scrollTo(0,0);
  const v=document.getElementById("vista");
  v.innerHTML=`<div class="wrap pedido"><div class="panel previa-aviso"><h3>${tit||"Vista previa: no se envió nada"}</h3>
    <p class="nota" style="margin:0">Esta página está abierta desde tu computador o tu red, no desde la web pública. No se guardó el pedido, no se abrió WhatsApp y no se mandó ninguna medición. Esto es lo que habría salido:</p></div>
    ${texto?`<div class="panel"><h3>Mensaje de WhatsApp</h3><pre class="previa-pre" id="previaWA">${esc(texto)}</pre></div>`:""}
    ${p?`<div class="panel"><h3>${titP||"Pedido (bandeja y Cloudflare)"}</h3><pre class="previa-pre" id="previaJSON">${esc(JSON.stringify(p,null,2))}</pre></div>`:""}</div>
    <div class="barra-fija"><button class="btn-grande" data-previa-volver>Volver</button></div>`;
  v.querySelector("[data-previa-volver]").onclick=()=>{if(typeof volver==="function")volver();else history.back()};
}
function avisoWA(){const a=document.getElementById("waAviso");if(!a)return;a.classList.add("fallo");const f=a.querySelector("[data-falla]");if(f)f.hidden=false;a.scrollIntoView({behavior:"smooth",block:"center"})}
function enviadoReciente(){try{const x=JSON.parse(localStorage.getItem("aureo-enviado")||"null");return x&&Date.now()-x.t<2*864e5?x:null}catch(e){return null}}
function pedidoNuevo(){carro=[];camisetas=[];camG={};guardarCamG();guardar();coleccion=new Set();bumps={};datos={};metaRegalo=0;paso=0;ultimo=null;embApaga();delete EMB.arma;eliSel={};embGuardar();try{localStorage.removeItem("aureo-enviado")}catch(e){}location.hash=""}

function vistaListo(){
  modo("en-pedido","Pedido listo");window.scrollTo(0,0);
  const g=enviadoReciente();
  const u=ultimo||(g?{id:g.id,total:g.total,link:"",pagado:g.pagado}:{id:"",total:0,link:""});
  const cel=esCel(),comp=waURL("Hola! Te envio el comprobante del pedido "+u.id);
  if(u.equipo){
    document.getElementById("vista").innerHTML=`<div class="wrap pedido" style="max-width:560px"><div class="listo"><div class="ok">✓</div><h2>Guardado en la bandeja</h2>
      <p class="nota">Pedido <b>${esc(u.id)}</b> · ${clp(u.total)} · quedó «Pendiente». Cuando el cliente pague, márcalo en la bandeja.</p></div>
      <p style="text-align:center;margin-top:18px"><button class="btn-grande" data-nuevo>Ingresar otro pedido</button></p></div>`;
    document.querySelector("[data-nuevo]").onclick=pedidoNuevo;return;
  }
  const C=cuentasListas(), sel=C.find(c=>c.quien===datos.cuenta)||C[0];
  document.getElementById("vista").innerHTML=`<div class="wrap pedido" style="max-width:560px">
    <div class="listo"><div class="ok">✓</div><h2>¡Tu pedido está listo!</h2>
      <p class="nota">${u.id?`Pedido <b>${esc(u.id)}</b> · `:""}${u.texto?"Se abrió WhatsApp con tu pedido escrito: <b>solo aprieta Enviar ➤</b>.":`<a href="#pedido">Vuelve a tu pedido</a> y apriétalo otra vez: tu pedido sigue guardado.`}</p></div>
    ${u.texto?`<div class="wa-box${waAbrio===false?" fallo":""}" id="waAviso"><p class="wa-falla" data-falla ${waAbrio===false?"":"hidden"}>⚠️ No se abrió WhatsApp. Envíanos tu pedido con este botón:</p>
      <p class="wa-tit">¿No alcanzaste a enviarlo?</p>
      <a class="btn-grande wa wa-btn" href="${esc(waURL(u.texto))}" ${cel?"":'target="_blank" rel="noopener"'}>📲 Abrir WhatsApp con mi pedido</a>
      ${cel?`<a class="wa-alt" href="${esc(waURL(u.texto,"wame"))}">¿No abre? Prueba aquí (en la página que sale, toca <b>«Abrir aplicación»</b>, no «Descargar»)</a>`
        :`<a class="wa-alt" href="${esc(waURL(u.texto,"app"))}">Tengo WhatsApp instalado en este computador</a>`}
      <div class="wa-copia"><button data-copiar="${esc(u.texto)}">Copiar mi pedido</button><span>y pégalo en un chat con <b>${numeroWA()}</b></span></div>
    </div>`:""}
    <div class="paso-l"><div class="n">1</div><div style="flex:1"><h3>${u.pagado?"Transferencia hecha ✓":`Transfiere ${u.total?clp(u.total):"el total"}`}</h3>
      ${u.pagado?`<p class="nota" style="margin:0">Solo falta el comprobante.</p>`:!C.length?`<p class="nota" style="margin:0">Te llegan por WhatsApp los datos para transferir. <b>Esperamos tu transferencia para cerrar tu pedido.</b></p>`:`<p class="nota" style="margin:0 0 6px">Cuenta de ${esc(sel.quien)}:</p>`+sel.datos.map(([k,v])=>`<div class="dato-p"><div><span>${esc(k)}</span><br><b>${esc(v)}</b></div><button data-copiar="${esc(v)}">Copiar</button></div>`).join("")}
      ${u.total&&!u.pagado?`<div class="dato-p"><div><span>Monto</span><br><b>${clp(u.total)}</b></div><button data-copiar="${u.total}">Copiar</button></div>`:""}</div></div>
    <div class="paso-l"><div class="n">2</div><div style="flex:1"><h3>Envíanos el comprobante y cerramos tu pedido</h3>
      <a class="btn-grande wa" style="display:flex;align-items:center;justify-content:center;text-decoration:none;height:46px" ${cel?"":'target="_blank" rel="noopener"'} href="${esc(comp)}">Enviar comprobante por WhatsApp</a></div></div>
    <div class="paso-l"><div class="n">3</div><div><h3>Te confirmamos y despachamos</h3><p class="nota" style="margin:0">Javi o Caro revisan el pago, te confirman y te mandan el número de seguimiento cuando sale.</p></div></div>
    ${navidadVigente()&&URGENCIA.fuera.indexOf(datos.reg)<0?`<p class="nota" style="text-align:center;margin-top:14px"><b>🎄 Si nos mandas el comprobante hoy, llega antes de Navidad.</b></p>`:""}
    <p style="text-align:center;margin-top:18px"><a class="avisame" target="_blank" href="${INSTAGRAM}">Síguenos en Instagram @aureo.cl</a></p>
    <p style="text-align:center;margin-top:10px"><button class="no-gracias" data-nuevo>Hacer un pedido nuevo</button></p>
  </div>`;
  document.querySelector("[data-nuevo]").onclick=pedidoNuevo;
  document.querySelectorAll("[data-copiar]").forEach(b=>b.onclick=async()=>{try{await navigator.clipboard.writeText(b.dataset.copiar);b.textContent="✓ Copiado"}catch(e){b.textContent="Mantén apretado para copiar"}});
}

