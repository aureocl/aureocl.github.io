/* Verano (Áureo, 31-dic-2026): colores, portada con 5 escenas que rotan y colección #c/verano. Se apaga sola al pasar «hasta»
   (la web vuelve a lo de siempre, sin tocar nada). Vista previa fuera de fecha: ?verano=1 · sin verano: ?verano=0.
   La usan la portada (/inicio/) y el catálogo. Los precios salen de la planilla; lo oculto o sin precio no aparece. */
const VERANO={hasta:"2027-02-28",titulo:"Colección de verano",
  frase:"Fruta, playa y sol en mini bloques. Para armar en vacaciones.",
  /* secciones de #c/verano, en orden: [título, productos]. «Diseños nuestros» aparece solo cuando estén en la planilla. */
  secciones:[
    ["Diseños nuestros",["playa-en-bloques","la-playa-en-bloques","quitasol"]],
    ["Helados",["barquillo-frutilla-mini","barquillo-chocolate-mini","barquillo-vainilla-mini","barquillo-menta-mini"]],
    ["Fruta fresca",["sandia","pina-mini","sandia-en-trozo-mini","sandia-mini","platanos","platano-mini","naranja-mini","uva-mini","pera-mini","manzana-mini"]],
    ["Cuadros con sol",["bad-bunny-un-verano-sin-ti","el-sol","girasol"]],
    ["Bajo el mar y sobre las olas",["thousand-sunny-ship-mediano","thousand-sunny-ship-pequeno-mini","going-merry-ship-mediano","buscando-a-nemo-mini","patricio-mini","bob-esponja-mini","gary-mini","stitch-grande-mini"]],
    ["Para llevar a la playa",["paleta-mini","patito-de-goma","balon-de-voleibol"]]]};
const veranoVigente=()=>{const v=(location.search.match(/[?&]verano=([01])/)||[])[1];return v?v==="1":new Date()<=new Date(VERANO.hasta+"T23:59:59-03:00")};
const veranoSlugs=()=>VERANO.secciones.flatMap(s=>s[1]);
if(veranoVigente())document.documentElement.classList.add("verano");

/* ---------- Portada: 5 escenas, cada una con sus figuras apretables ----------
   fig: [producto, imagen, estilo en celular (lienzo 390 × 400), estilo en computador (lienzo 1440 × 660), nombre corto, link (opcional)] */
const ESCENAS_VERANO=[
  {id:"playa",tit:"Estas vacaciones <em>se arman</em> pieza por pieza.",pre:["verano","Colección de verano"],btn:"Ver la colección",ir:"#c/verano",propio:["playa-en-bloques","la-playa-en-bloques"],
    fig:[["patricio-mini","patricio-mini","","height:216px;left:770px;top:362px","Patricio"],
      ["pina-mini","pina-mini","height:150px;left:116px;top:200px","height:206px;left:946px;top:404px","Piña"],
      ["sandia-en-trozo-mini","sandia-en-trozo-mini","width:118px;left:246px;top:236px","width:176px;left:1092px;top:450px","Sandía"]]},
  {id:"toalla",tit:"Tu club también <em>se va de vacaciones</em>.",pre:["Escudos de fútbol","Escudos"],btn:"Buscar mi equipo",ir:"#c/escudos-chilenos",
    /* cada vuelta muestra otro club; los 4 van a la misma escala entre sí */
    rota:[["coquimbo-unido","coquimbo-unido","height:290px;left:112px;top:58px","height:470px;left:874px;top:92px","Coquimbo Unido"],
      ["colo-colo","colo-colo","height:206px;left:82px;top:102px","height:336px;left:824px;top:150px","Colo-Colo"],
      ["u-de-chile","u-de-chile","height:212px;left:88px;top:98px","height:344px;left:832px;top:146px","U de Chile"],
      ["uc","uc","height:234px;left:134px;top:86px","height:378px;left:908px;top:130px","UC"]]},
  {id:"quitasol",tit:"Sol, sombra <em>y algo que armar</em>.",pre:["verano","Colección de verano"],btn:"Ver la colección",ir:"#c/verano",
    fig:[["sandia","sandia","width:276px;left:57px;top:98px","width:450px;left:820px;top:150px","Colección de verano","#c/verano"]]},
  {id:"atardecer",tit:"Se va el sol. <em>Empieza el armado.</em>",prod:"thousand-sunny-ship-mediano",btn:"Quiero este barco",ir:"#p/thousand-sunny-ship-mediano",
    fig:[["thousand-sunny-ship-mediano","thousand-sunny-ship-mediano","height:262px;left:108px;top:74px","height:430px;left:905px;top:78px","Thousand Sunny"]]},
  {id:"postal",tit:"El recuerdo del verano <em>que armaste tú</em>.",pre:["verano","Colección de verano"],btn:"Ver la colección",ir:"#c/verano",postal:1,
    fig:[["el-sol","el-sol","","","El Sol"],["bad-bunny-un-verano-sin-ti","un-verano-sin-ti","","","Un Verano Sin Ti"]]}];

function armaVerano(base,quieto){
  const hero=document.querySelector(".hero"),B=base,I=B+"inicio/verano/",dato=s=>typeof porSlugX==="function"?porSlugX(s):null,vende=p=>p&&p.precio&&!p.oculto;
  const lista=veranoSlugs().map(dato).filter(vende),min=L=>L.length?Math.min(...L.map(p=>p.precio)):0;
  const tag=(p,nom)=>p?`<span class="vs-tag"><b>${nom}</b> ${clp(p.precio)}</span>`:"";
  const figura=(f,on=true)=>{const p=dato(f[0]);if(typeof P!=="undefined"&&P.length&&!vende(p))return"";
    return `<a class="vs-fig${f[2]?"":" solo-pc"}${on?" on":""}" href="${B}${f[5]||"#p/"+f[0]}" style="--c:${f[2]};" data-cel="${f[2]}" data-pc="${f[3]}" aria-label="${f[4]}${p&&!f[5]?", "+clp(p.precio):""}"><img src="${I}${f[1]}.webp" alt="" draggable="false">${f[5]?`<span class="vs-tag"><b>${f[4]}</b> →</span>`:tag(p,f[4])}</a>`};
  const postal=e=>{const [s,v]=e.fig.map(f=>vende(dato(f[0]))?dato(f[0]):null);
    return `<div class="vs-pos"><a class="vs-pos-in" href="${B}#c/verano" aria-label="Ver la colección de verano"><span class="vs-sal">Saludos desde la</span><b>PLAYA</b></a>
    <a class="vs-est" href="${B}#p/el-sol" aria-label="El Sol${s?", "+clp(s.precio):""}"><span><img src="${I}el-sol.webp" alt=""><i>VERANO 2027</i></span></a>
    ${v?`<a class="vs-tag vs-tag-v" href="${B}#p/bad-bunny-un-verano-sin-ti"><b>Un Verano Sin Ti</b> ${clp(v.precio)}</a>`:""}${s?`<a class="vs-tag vs-tag-s" href="${B}#p/el-sol"><b>El Sol</b> ${clp(s.precio)}</a>`:""}</div>`};
  const precio=e=>{if(e.prod){const p=dato(e.prod);return vende(p)?`Thousand Sunny, ${p.tam.replace(/^≈ | de alto$/g,"")} · <b class="num">${clp(p.precio)}</b>`:""}
    const m=e.pre[0]==="verano"?min(lista):min((typeof P!=="undefined"?P:[]).filter(p=>p.cat===e.pre[0]&&vende(p)));return m?`${e.pre[1]} desde <b class="num">${clp(m)}</b>`:""};
  const antes=document.getElementById("vsHero"),i0=antes?+antes.dataset.i||0:0;
  /* el título fijo de la página (h1) se conserva para Google; las escenas llevan el mismo texto como adorno */
  const caja=document.createElement("div");caja.id="vsHero";caja.className="vs-caja";caja.setAttribute("aria-roledescription","carrusel");caja.setAttribute("aria-label","Verano en Áureo");
  caja.innerHTML=ESCENAS_VERANO.map((e,i)=>{const propio=(e.propio||[]).map(dato).find(vende);
    return `<div class="vs vs-${e.id}" data-i="${i}"><div class="vs-arte"><div class="vs-capa">${e.id==="quitasol"?`<img class="vs-q" src="${I}quitasol.svg" alt="">`:""}${e.postal?postal(e):(e.rota||e.fig).map((f,k)=>figura(f,!e.rota||!k)).join("")}
      ${propio?`<a class="vs-tag vs-propio" href="${B}#p/${propio.slug}"><b>Esta playa también se arma</b> ${clp(propio.precio)}</a>`:""}</div></div>
      <div class="wrap"><div class="vs-txt"><span class="ceja h1-fijo" aria-hidden="true">Escudos de fútbol y figuras en mini bloques para armar</span><p class="tit-rota">${e.tit}</p>
        <p class="precio-h">${precio(e)}</p><div class="btns"><a class="btn" href="${B}${e.ir}"><span>${e.btn}</span> <span class="fl">→</span></a></div>
        <div class="micro"><span>Llega en caja</span><span>Piezas de más</span><span>Envío a todo Chile</span></div></div></div></div>`}).join("")
    +`<div class="vs-puntos" role="group" aria-label="Elegir escena">${ESCENAS_VERANO.map((e,i)=>`<button type="button" aria-label="Escena ${i+1} de ${ESCENAS_VERANO.length}"></button>`).join("")}</div>`;
  if(antes)antes.replaceWith(caja);else hero.prepend(caja);
  const S=[...caja.querySelectorAll(".vs")],pts=[...caja.querySelectorAll(".vs-puntos button")];let i=i0,vuelta=0,pausa=false,tV;
  const medidas=()=>{const cel=innerWidth<768;caja.style.setProperty("--k",cel?Math.min(1.5,innerWidth/390):innerWidth<1024?.76:1);
    caja.querySelectorAll(".vs-fig").forEach(a=>{const e=cel?a.dataset.cel:a.dataset.pc,x=a.classList.contains("on");a.style.cssText=e+(e?"":"display:none")})};
  /* las fotos de una escena se piden recién cuando le va a tocar */
  const va=n=>{const sale=i;i=(n+S.length)%S.length;caja.dataset.i=i;const e=ESCENAS_VERANO[i];
    if(e.rota){const F=[...S[i].querySelectorAll(".vs-fig")];if(F.length)F.forEach((f,k)=>f.classList.toggle("on",k===vuelta%F.length));vuelta++}
    S.forEach((s,k)=>{s.classList.toggle("on",k===i);s.inert=k!==i});pts.forEach((p,k)=>p.setAttribute("aria-current",String(k===i)));
    S[i].classList.add("lista");setTimeout(()=>S[(i+1)%S.length].classList.add("lista"),900)};
  medidas();va(i0);clearInterval(window._vsT);if(window._vsR)removeEventListener("resize",window._vsR);window._vsR=medidas;addEventListener("resize",medidas);
  if(!quieto)window._vsT=setInterval(()=>{if(!document.hidden&&!pausa&&scrollY<innerHeight)va(i+1)},5500);
  const frena=()=>{pausa=true;clearTimeout(tV);tV=setTimeout(()=>pausa=false,10000)};
  pts.forEach((p,k)=>p.onclick=()=>{va(k);frena()});
  caja.onmouseenter=()=>{clearTimeout(tV);pausa=true};caja.onmouseleave=()=>pausa=false;caja.addEventListener("focusin",frena);
  let x0=null,y0=0,movio=false;caja.addEventListener("touchstart",e=>{x0=e.touches[0].clientX;y0=e.touches[0].clientY;movio=false;frena()},{passive:true});
  caja.addEventListener("touchend",e=>{if(x0==null)return;const dx=e.changedTouches[0].clientX-x0,dy=e.changedTouches[0].clientY-y0;x0=null;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)){movio=true;va(i+(dx<0?1:-1))}});
  caja.addEventListener("click",e=>{if(movio){e.preventDefault();movio=false}},true);
}
