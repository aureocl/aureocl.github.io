/* Medición: eventos al píxel de Meta + registro anónimo de visitas para la pestaña «Visitas» de la bandeja.
   Parte de: W4 · Tráfico y medición. Lo carga index.html en este orden: config → medicion → base → vitrina → pedido → interno → app. También la home (inicio/).
   Todos comparten las mismas variables globales (scripts clásicos, sin módulos). */

/* Medición: si la página tiene el píxel de Meta (fbq), manda el evento; si no, solo lo anota en la consola.
   Además anota el paso en la visita (ver abajo). */
/* Vista previa (VISTA_PREVIA, config.js): nada al píxel ni a las visitas; cada evento queda en window.MEDIDOS para revisarlo. */
const enPrevia=()=>typeof VISTA_PREVIA!=="undefined"&&VISTA_PREVIA;
function medir(ev,d={}){if(enPrevia()){try{(window.MEDIDOS=window.MEDIDOS||[]).push({ev,d,t:Date.now()})}catch(e){}}
  try{if(window.fbq&&!enPrevia()&&COOKIES.valor()!=="no"){["ViewContent","AddToCart","InitiateCheckout","Lead","Purchase"].includes(ev)?fbq("track",ev,d):fbq("trackCustom",ev,d)}}catch(e){}
  try{VISITA.evento(ev,d)}catch(e){}console.debug("[medir]",ev,d)}

/* ---------- Cookies y píxel de Meta (25-dic-2026) ----------
   Aviso «Aceptar / Rechazar» en la tienda y en /inicio/. La elección queda en localStorage «aureo-cookies» ("si" | "no") y se cambia con
   cualquier botón [data-cookies] (pie) o entrando con ?cookies=1 (link de la política de privacidad).
   El código de Meta se carga SOLO con PIXEL_META escrito (config.js) + «Aceptar», y nunca en vista previa ni en modo equipo.
   A Meta van la página y los eventos de medir() (producto, cantidad, valor). NUNCA nombre, teléfono, correo ni dirección: por eso
   autoConfig va en false (sin él, Meta mira solo los botones y la página) y en el Administrador de eventos la «coincidencia
   avanzada automática» debe quedar APAGADA (lee los formularios).
   Rechazar no apaga las visitas propias de más abajo (no van a Meta); la política lo dice así. */
const COOKIES=(()=>{
  const K="aureo-cookies";let v=null,caja=null,reloj=0,cargado=false,relleno="";
  try{v=localStorage.getItem(K)}catch(e){}
  if(v!=="si"&&v!=="no")v=null;
  const q=new URLSearchParams(location.search),eq=(q.get("equipo")||"").toLowerCase();
  let equipo=eq==="javi"||eq==="caro";try{equipo=equipo||(eq!=="salir"&&!!localStorage.getItem("aureo-equipo"))}catch(e){}

  function pixel(){
    if(cargado||v!=="si"||typeof PIXEL_META==="undefined"||!PIXEL_META||enPrevia()||equipo||window.AUREO_REDIRIGE)return;
    cargado=true;
    /* Código estándar de Meta */
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};
      if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version="2.0";n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;
      s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,"script","https://connect.facebook.net/en_US/fbevents.js");
    fbq("set","autoConfig",false,PIXEL_META);
    fbq("init",PIXEL_META);
    fbq("track","PageView");
  }
  /* Si se arrepiente con el píxel ya cargado: se corta el envío y se borran las cookies de Meta de este sitio. */
  function cortar(){
    if(cargado&&window.fbq)try{fbq("consent","revoke")}catch(e){}
    const h=location.hostname.split(".");
    ["_fbp","_fbc"].forEach(n=>{const fin=n+"=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/";document.cookie=fin;
      for(let i=0;i<h.length-1;i++)document.cookie=fin+";domain=."+h.slice(i).join(".")});
  }
  function elegir(x){v=x;try{localStorage.setItem(K,x)}catch(e){}cerrar();
    if(x==="no")cortar();else if(cargado&&window.fbq)try{fbq("consent","grant")}catch(e){}else pixel()}

  /* El aviso se apoya encima de lo que haya fijo abajo (botón de la ficha y del pedido, «Mi pedido», «Ver categorías»), y mientras se
     ve la página gana ese alto abajo, para que nada quede sin poder verse. */
  function ubicar(){
    if(!caja)return;const alto=document.documentElement.clientHeight,c=caja.getBoundingClientRect();let sube=0;
    document.querySelectorAll(".barra-fija,.carro-flot,.fija").forEach(e=>{const r=e.getBoundingClientRect();
      if(r.height&&r.top<alto&&r.bottom>alto-40&&r.right>c.left&&r.left<c.right&&getComputedStyle(e).visibility!=="hidden")sube=Math.max(sube,alto-r.top)});
    caja.style.bottom=(sube?Math.round(sube)+8:8)+"px";
    document.body.style.paddingBottom=Math.round(c.height+16)+"px";
  }
  function cerrar(){if(!caja)return;clearInterval(reloj);removeEventListener("resize",ubicar);caja.remove();caja=null;document.body.style.paddingBottom=relleno}
  function abrir(){
    if(caja||equipo||window.AUREO_REDIRIGE)return;
    if(!document.getElementById("ckCss")){const s=document.createElement("style");s.id="ckCss";
      s.textContent=`.ck{position:fixed;left:8px;right:8px;bottom:8px;z-index:29;box-sizing:border-box;max-width:460px;background:#fff;color:#111;border:1px solid #e4dfd6;border-radius:14px;box-shadow:0 8px 28px rgba(0,0,0,.2);padding:10px 12px;font-size:13px;line-height:1.4;text-align:left}
.ck p{margin:0 0 8px;font-size:13px;line-height:1.4;color:#111}.ck a{color:inherit;text-decoration:underline}
.ck div{display:flex;gap:8px}.ck button{flex:1;min-height:44px;border:1px solid #0b0b0b;border-radius:999px;background:#fff;color:#0b0b0b;font:inherit;font-weight:700;cursor:pointer}
.ck button:focus-visible{outline:3px solid #B8924A;outline-offset:2px}@media(max-width:520px){.ck{max-width:none}}@media print{.ck{display:none}}`;document.head.appendChild(s)}
    caja=document.createElement("div");caja.className="ck";caja.setAttribute("role","region");caja.setAttribute("aria-label","Aviso de cookies");
    const pol=/\/inicio\//.test(location.pathname)?"../privacidad/":"privacidad/";
    caja.innerHTML=`<p>¿Nos dejas usar cookies de Meta para saber si nuestros anuncios funcionan? La tienda anda igual si no. <a href="${pol}" target="_blank" rel="noopener">Cómo cuidamos tus datos</a></p><div><button type="button" data-ck="no">Rechazar</button><button type="button" data-ck="si">Aceptar</button></div>`;
    caja.querySelectorAll("[data-ck]").forEach(b=>b.onclick=()=>elegir(b.dataset.ck));
    relleno=document.body.style.paddingBottom;document.body.appendChild(caja);ubicar();reloj=setInterval(ubicar,250);addEventListener("resize",ubicar);
  }
  pixel();
  document.addEventListener("click",e=>{if(e.target.closest&&e.target.closest("[data-cookies]")){e.preventDefault();abrir()}});
  /* Sin píxel (PIXEL_META vacío) no hay nada que consentir: el aviso no sale solo, para no tapar la ficha. Sigue abriéndose desde «Cookies» en el pie. */
  const hayPixel=typeof PIXEL_META!=="undefined"&&!!PIXEL_META;
  const inicio=()=>{if((!v&&hayPixel)||q.get("cookies")==="1")abrir()};
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",inicio);else inicio();
  return{valor:()=>v,abrir};
})();

/* ---------- Visitas (W4, 25-nov-2026) ----------
   Una fila por visita en la hoja VISITAS del maestro (script «Aureo · Pedidos web», versión 13).
   ANÓNIMO: un número al azar por navegador y otro por visita. Nunca nombre, teléfono, correo ni dirección.
   Guarda: de dónde llegó, celular o computador, cuánto tardó en verse el catálogo, hasta qué paso llegó, qué productos vio
   y agregó, ofertas vistas y aceptadas, búsquedas sin resultado, el N° de pedido (AU-…) si lo envió y fotos que fallaron.
   Se manda al esconder la página (cambiar de app, cerrar) y al enviar el pedido. No cuenta el modo equipo ni localhost
   (para probar en local: ?medir=1).
   Pasos: 1 entró · 2 vio un producto · 3 agregó · 4 empezó el pedido · 5 envió el pedido. «Pagó» lo cruza la bandeja.
   Links con origen: agregar ?o=agente, ?o=qr, ?o=bio, ?o=anuncio (o utm_source/utm_medium) para saber de dónde llegan. */
const VISITA=(()=>{
  if(window.AUREO_REDIRIGE)return{evento(){},enviar(){}};  /* la raíz solo redirige a /inicio/: la visita se anota allá */
  const ses=(()=>{try{return sessionStorage}catch(e){return null}})(),loc=(()=>{try{return localStorage}catch(e){return null}})();
  const azar=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4);
  const leer=(s,k)=>{try{return JSON.parse(s&&s.getItem(k)||"null")}catch(e){return null}};
  const grabar=(s,k,v)=>{try{s&&s.setItem(k,JSON.stringify(v))}catch(e){}};
  const corto=(t,n=80)=>String(t||"").replace(/\s+/g," ").trim().slice(0,n);
  const sumar=(L,x,max=40)=>{x=corto(x);if(x&&!L.includes(x)&&L.length<max)L.push(x)};
  const AFUERA=enPrevia()||/localhost|127\.0\.0\.1|\.local$/.test(location.hostname)&&!/[?&]medir=1/.test(location.search);  /* vista previa: nunca, ni con ?medir=1 */
  const BOT=navigator.webdriver||/bot|crawl|spider|headless|lighthouse|facebookexternalhit|preview/i.test(navigator.userAgent);

  let visitante=null;try{visitante=loc&&loc.getItem("aureo-visitante")}catch(e){}
  if(!visitante){visitante=azar();try{loc&&loc.setItem("aureo-visitante",visitante)}catch(e){}}

  function origen(){
    const q=new URLSearchParams(location.search),o=(q.get("o")||"").toLowerCase(),src=(q.get("utm_source")||"").toLowerCase(),med=(q.get("utm_medium")||"").toLowerCase();
    const ua=navigator.userAgent;let ref=document.referrer||"";
    try{const r=ses&&ses.getItem("aureo-ref");if(r!==null){ref=r;ses.removeItem("aureo-ref")}}catch(e){}  /* de dónde venía antes de pasar por la raíz */
    const O={agente:"Agente de WhatsApp",wsp:"WhatsApp",whatsapp:"WhatsApp",qr:"QR de la tarjeta",bio:"Instagram",ig:"Instagram",instagram:"Instagram",
      anuncio:"Anuncio de Meta",ads:"Anuncio de Meta",fb:"Facebook",tiktok:"TikTok",correo:"Correo"};
    if(o)return O[o]||corto(o,30);
    if(/facebook|instagram|meta|fb|ig/.test(src))return /cpc|paid|ads|anuncio|pago/.test(med)?"Anuncio de Meta":/insta|ig/.test(src)?"Instagram":"Facebook";
    if(src)return corto(src,30);
    if(/aureocl\.github\.io\/armar/.test(ref))return"QR de la tarjeta";
    if(/Instagram/.test(ua)||/instagram\.com/.test(ref))return"Instagram";
    if(/FBAN|FBAV|FB_IAB/.test(ua)||/facebook\.com/.test(ref))return q.get("fbclid")?"Facebook (puede ser anuncio)":"Facebook";
    if(/google\./.test(ref))return"Google";
    if(/whatsapp|wa\.me/.test(ref))return"WhatsApp";
    if(/tiktok/.test(ref)||/TikTok|musical_ly|BytedanceWebview/.test(ua))return"TikTok";
    if(ref&&!ref.includes(location.hostname))return corto(ref.replace(/^https?:\/\/(www\.)?/,"").split("/")[0],40);
    return"Directo / link guardado";
  }
  function dispositivo(){
    const ua=navigator.userAgent,lado=Math.min(screen.width,screen.height);
    if(/iPad|Tablet/.test(ua)||(/Android/.test(ua)&&!/Mobile/.test(ua))||(navigator.maxTouchPoints>1&&/Macintosh/.test(ua)))return"Tablet";
    if(/Mobi|Android|iPhone|iPod/.test(ua)||(navigator.maxTouchPoints>0&&lado<600))return"Celular";
    return"Computador";
  }

  /* La visita sigue viva mientras la persona vuelva antes de 30 minutos (el catálogo se recarga solo con versión nueva). */
  let V=leer(ses,"aureo-visita");
  if(!V||Date.now()-(V.ult||0)>30*60e3){
    V={id:azar(),t0:Date.now(),origen:origen(),disp:dispositivo(),entrada:corto(location.pathname+location.hash,60),
      carga:null,paso:1,vio:[],agrego:[],ofV:[],ofA:[],busq:[],pedido:"",compro:[],err:0,fotos:[],corte:"",enviada:""};
  }
  const guardar=()=>{V.ult=Date.now();grabar(ses,"aureo-visita",V)};
  const subir=n=>{if(n>V.paso)V.paso=n};
  guardar();

  /* Velocidad: segundos hasta que se ve la primera foto del catálogo (solo en la primera carga de la visita). */
  if(V.carga===null){let n=0;const mirar=()=>{
    const im=document.querySelector("#vista img, #heroFoto img.on");
    if(im&&im.complete&&im.naturalWidth>0){V.carga=Math.round(performance.now()/100)/10;guardar();return}
    if(++n<300)setTimeout(mirar,100)};setTimeout(mirar,100)}

  /* Fotos que no cargaron y errores de la página. */
  addEventListener("error",e=>{const t=e.target;
    if(t&&t.tagName==="IMG"){const f=(t.currentSrc||t.src||"").split("/").pop().split("?")[0];if(f&&!/isotipo/.test(f)){sumar(V.fotos,f,20);guardar()}}
    else if(e.message){V.err++;guardar()}},true);

  /* Búsquedas sin resultado: el catálogo muestra «¿No está …?» (.a-pedido). */
  let tb;document.addEventListener("input",e=>{if(e.target.id!=="buscar")return;clearTimeout(tb);tb=setTimeout(()=>{
    const q=e.target.value.trim();if(q.length>=3&&document.querySelector("#vista .a-pedido")){sumar(V.busq,q.toLowerCase(),20);guardar()}},1500)});

  /* Pedido: entrar a #pedido con algo = paso 4; la etapa más lejana queda como «corte» por si no lo envía. */
  const ETAPAS=["pedido","camisetas","coleccion","segundo","minis","entrega","pago"];
  const OFERTA={camisetas:"Pack de camisetas",coleccion:"Completa la colección",segundo:"2.º escudo con descuento",minis:"Minifiguras"};
  setInterval(()=>{if(location.hash!=="#pedido")return;
    try{if(typeof items==="function"&&items().length)subir(4);
      if(typeof pasos==="function"&&typeof paso==="number"){const e=pasos()[paso];if(OFERTA[e])sumar(V.ofV,OFERTA[e]);
        if(ETAPAS.indexOf(e)>ETAPAS.indexOf(V.corte))V.corte=e}}catch(err){}
    guardar()},1000);

  function evento(ev,d){
    if(ev==="ViewContent"){subir(2);sumar(V.vio,d.content_name)}
    else if(ev==="AddToCart"){subir(3);sumar(V.agrego,d.content_name)}
    else if(ev==="OfertaVista"&&d.oferta==="coleccion")sumar(V.ofV,OFERTA.coleccion);
    else if(ev==="OfertaAceptada")sumar(V.ofA,{pack:"Pack de camisetas","pack-ficha":"Pack de camisetas",coleccion:"Completa la colección"}[d.oferta]||d.oferta);
    else if(ev==="InitiateCheckout"){subir(5);
      try{if(typeof carro!=="undefined"&&typeof porSlug==="function")carro.forEach(c=>{const p=porSlug(c.s);if(p)sumar(V.compro,p.nombre)})}catch(e){}
      setTimeout(()=>{try{if(typeof ultimo!=="undefined"&&ultimo&&ultimo.id){V.pedido=ultimo.id;guardar();enviar()}}catch(e){}},50)}
    guardar();
  }

  /* Envío: una sola fila por visita (el script la reescribe si llega de nuevo). Solo si cambió algo. */
  function enviar(){
    if(AFUERA||BOT||typeof VISITAS_URL==="undefined"||!VISITAS_URL)return;
    try{if(typeof EQUIPO!=="undefined"&&EQUIPO)return}catch(e){}
    const {enviada,t0,ult,...datos}=V,firma=JSON.stringify(datos);
    if(firma===V.enviada)return;
    V.enviada=firma;guardar();
    const cuerpo=JSON.stringify({tipo:"visita",visitante,dur:Math.round((Date.now()-t0)/1000),...datos});
    try{if(navigator.sendBeacon&&navigator.sendBeacon(VISITAS_URL,new Blob([cuerpo],{type:"text/plain;charset=utf-8"})))return}catch(e){}
    try{fetch(VISITAS_URL,{method:"POST",mode:"no-cors",keepalive:true,headers:{"Content-Type":"text/plain;charset=utf-8"},body:cuerpo}).catch(()=>{})}catch(e){}
  }
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")enviar()});
  addEventListener("pagehide",enviar);

  /* «Ahora mismo»: un aviso corto al entrar, al cambiar de pantalla y cada 60 s mientras se ve (máximo 30 min por visita). */
  function lugar(){const h=location.hash;if(/\/inicio\//.test(location.pathname))return"Inicio";
    if(h.startsWith("#p/")){try{const p=typeof porSlug==="function"&&porSlug(decodeURIComponent(h.slice(3)));if(p)return p.nombre+" (ficha)"}catch(e){}return"Ficha de producto"}
    if(h==="#pedido")return"Pedido";if(h==="#listo")return"Pedido listo";return"Catálogo"}
  let ultimoVivo=0;
  function vivo(){
    if(AFUERA||BOT||document.visibilityState!=="visible"||typeof VISITAS_URL==="undefined"||!VISITAS_URL)return;
    try{if(typeof EQUIPO!=="undefined"&&EQUIPO)return}catch(e){}
    if(Date.now()-V.t0>30*60e3||Date.now()-ultimoVivo<5000)return;ultimoVivo=Date.now();
    try{navigator.sendBeacon(VISITAS_URL,new Blob([JSON.stringify({tipo:"vivo",v:V.id,pag:corto(lugar(),60)})],{type:"text/plain;charset=utf-8"}))}catch(e){}
  }
  addEventListener("load",()=>setTimeout(vivo,1500));
  addEventListener("hashchange",()=>setTimeout(vivo,800));
  setInterval(vivo,60e3);

  return{evento,enviar};
})();
