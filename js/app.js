/* Arranque y navegación entre vistas (#pedido, #listo, #p/…, #c/… = página de cada categoría).
   Parte de: todos (cambios con cuidado). Lo carga index.html en este orden: config → medicion → base → vitrina → pedido → app.
   Todos comparten las mismas variables globales (scripts clásicos, sin módulos). */
/* ---------- Navegación ---------- */
(()=>{const u=document.getElementById("urgencia");if(navidadVigente()){u.innerHTML=`${esc(URGENCIA.texto)}. <small>${esc(URGENCIA.fueraTxt)}.</small>`;u.style.display=""}})();
if(FINAL)document.body.classList.add("final");else document.getElementById("avisoProto").style.display="";
function ruta(){document.getElementById("toast").classList.remove("ver");const h=location.hash;embRuta(h);if(h==="#listo"){vistaListo();return}if(h==="#rapido"&&EQUIPO){vistaRapido();return}if(h.startsWith("#b/")){let q="";try{q=decodeURIComponent(h.slice(3))}catch(e){q=h.slice(3)}document.getElementById("buscar").value=q;if(q.trim())vistaCategoria("buscar");else location.replace("#c/todo");return}/* #b/<texto> = página con todos los resultados del buscador (Enter, 9-dic-2026) */if(apRuta(h)||f3Ruta(h))return;if(h.startsWith("#p/"))vistaFicha(h.slice(3));else if(h==="#c/animalitos"&&tarjAni().length)vistaAnimalitos();else if(ELIGE.some(g=>h==="#c/"+g.id&&eligeL(g).length))vistaElige(ELIGE.find(g=>h==="#c/"+g.id));else if(h.startsWith("#c/"))vistaCategoria(h.slice(3));else if(h==="#pedido")vistaPedido();else if(!EQUIPO&&!document.getElementById("buscar").value.trim())location.replace("/inicio/"+location.search);/* sin # = la home nueva (1-dic-2026) */else vistaCatalogo()}
document.addEventListener("click",e=>{
  const o=e.target.closest("[data-oseg]");if(o){e.stopPropagation();embSuma(o.dataset.oseg);return}
  const a=e.target.closest("[data-add]");if(a){e.stopPropagation();agregar(a.dataset.add);return}
  const c=e.target.closest("[data-cat]");if(c){cat=c.dataset.cat;vistaCatalogo();return}
  const r=e.target.closest("[data-ir]");if(r){location.hash="#p/"+r.dataset.ir}
});
document.getElementById("buscar").addEventListener("input",()=>{if(!location.hash)vistaCatalogo();else if(location.hash.startsWith("#b/")){const q=document.getElementById("buscar").value.trim();history.replaceState(null,"",q?"#b/"+encodeURIComponent(q):location.pathname+location.search);vistaCatalogo()}});
/* Enter (o «Buscar»/«Ir» en el teclado del celular) = página con todas las coincidencias, con link propio (#b/…) para volver o compartir (Áureo, 9-dic-2026) */
document.getElementById("buscar").addEventListener("keydown",e=>{if(e.key!=="Enter")return;e.preventDefault();const b=e.target,q=b.value.trim();if(!q)return;b.blur();const h="#b/"+encodeURIComponent(q);if(location.hash===h)ruta();else location.hash=h});
/* Embudo de escudos: en su primera pantalla del pedido (camisetas), ‹ vuelve a la página 1 (la ficha); en las demás, a la anterior. */
document.getElementById("volver").onclick=()=>{if(apPrevia){ruta();return}if(location.hash==="#pedido"&&paso===0&&embActivo()){history.back();return}if(location.hash==="#pedido"&&paso>0){paso--;vistaPedido();return}history.length>1?history.back():(location.hash="")};
document.getElementById("carroFlot").onclick=()=>{embApaga();paso=0;location.hash="#pedido"};
document.getElementById("carroTop").onclick=()=>{embApaga();paso=0;location.hash="#pedido"};
document.getElementById("toastVer").onclick=()=>{document.getElementById("toast").classList.remove("ver");embApaga();paso=0;location.hash="#pedido"};
window.addEventListener("hashchange",()=>{if(hayNueva&&seguro()&&recargar())return;ruta();if(location.hash==="#pedido")revisarVersion()});
/* Vista previa: aviso de que los precios por cantidad de las figuras 3D son una propuesta (OFERTA_3D sin confirmar), con el cambio de versión. */
if(VISTA_PREVIA&&!OFERTA_3D.confirmado){const d=document.createElement("div"),b="#p/"+LANDING_3D[0].figuras[0];d.className="f3-previa";d.innerHTML=of3On()?`Vista previa · Figuras ${LANDING_3D.map(s=>esc(s.serie)).join(", ")} con precios de propuesta, sin confirmar. <a href="?version=suelta${b}">Ver la versión de una figura, con los precios de hoy</a>`:`Vista previa · Una sola figura, con los precios de hoy. <a href="?version=pack${b}">Ver «arma tu equipo»</a>`;document.body.insertBefore(d,document.body.firstChild)}
if(EQUIPO){const d=document.createElement("div");d.style.cssText="background:#2b2540;color:#fff;font:600 13px/1.3 system-ui;padding:8px 16px;text-align:center";d.innerHTML=`Modo equipo · ${esc(EQUIPO)}: los pedidos van a la bandeja · <a href="#rapido" style="color:#ffd76a">⚡ Ingreso rápido</a> · <a href="?equipo=salir" style="color:#e8d9ff">Salir</a>`;document.body.prepend(d)}

/* ---------- Versión nueva (Áureo, 20-nov-2026) ----------
   Una pestaña abierta desde antes de una actualización sigue con el código viejo (así se perdió el pedido 714 de la bandeja).
   Al volver a la pestaña, al entrar al pedido y al abrir, se compara el ?v= de los archivos con el index.html publicado;
   si cambió, se recarga (el carro está guardado en el navegador). Con datos a medio escribir espera a que salga del pedido. */
const firmaV=t=>((t||"").match(/(?:js|css)\/[\w.-]+\?v=\w+/g)||[]).sort().join(),FIRMA_V=firmaV(document.documentElement.innerHTML);
let hayNueva=false,ultRev=0;
const seguro=()=>location.hash==="#listo"?false:location.hash!=="#pedido"||(paso===0&&!datos.nom&&!(embActivo()&&camisetas.length));
function recargar(){try{const t=+sessionStorage.getItem("aureo-recarga")||0;if(Date.now()-t<120000)return false;sessionStorage.setItem("aureo-recarga",Date.now())}catch(e){}location.reload();return true}
function revisarVersion(){if(!FIRMA_V||Date.now()-ultRev<30000)return;ultRev=Date.now();
  fetch(location.pathname+"?nv="+Date.now(),{cache:"no-store"}).then(r=>r.ok?r.text():"").then(t=>{const f=firmaV(t);if(!f||f===FIRMA_V)return;hayNueva=true;if(seguro())recargar()}).catch(()=>{})}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")revisarVersion()});
setTimeout(revisarVersion,3000);
cargar().then(()=>{pasarCamisetas();pintarFlot();ruta()}).catch(()=>{document.getElementById("vista").innerHTML='<p class="vacio">No se pudo cargar el catálogo.</p>'});
