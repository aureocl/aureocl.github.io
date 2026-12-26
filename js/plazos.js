/* Plazos (25-dic-2026). Archivo COMÚN y única tabla de días de envío: la usan la web (diasEnvio), el Worker (api/worker.js la importa)
   y la pestaña «A pedido» de la bandeja. Script clásico: deja sus funciones como globales. Sin datos de clientes.
   Días hábiles = lunes a viernes, igual que lo que publica la web. NO descuenta feriados. */
(function(g){
  /* Plazos por zona en días hábiles desde el pago (Áureo, 24-nov-2026). Son los mismos que dice el agente de Meta: si cambian, cambiar allá también. */
  var ZONAS=[{r:["Metropolitana"],d:[1,3]},{r:["Valparaíso","O'Higgins","Maule","Ñuble","Biobío"],d:[2,4]},{r:["Aysén","Magallanes"],d:[5,10]}],RESTO=[3,6];
  g.envioHabil=function(reg){for(var i=0;i<ZONAS.length;i++)if(ZONAS[i].r.indexOf(reg)>=0)return ZONAS[i].d;return RESTO};
  g.diasEnvio=function(reg){var d=g.envioHabil(reg);return d[0]+" a "+d[1]+" días hábiles"};
  var F=/^\d{4}-\d{2}-\d{2}$/;
  g.masDiasISO=function(iso,n){var d=new Date(iso+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
  g.restaHabiles=function(iso,n){while(n>0){iso=g.masDiasISO(iso,-1);var s=new Date(iso+"T12:00:00Z").getUTCDay();if(s!==0&&s!==6)n--}return iso};
  /* Seguimiento de una solicitud a pedido. Función pura.
     o: {fecha:"AAAA-MM-DD" o "", region, hoy:"AAAA-MM-DD", diseno, armado, margen} (días hábiles; null = falta configurar)
     limite = último día para partir = fecha − envío máximo de la región − diseño − armado y despacho − margen
     aviso  = límite − 7 días corridos («una semana antes»)
     justa  = ya no alcanza. Se sabe aunque falte configurar algo: si no da con lo que hay, menos va a dar después.
     estado: sin-fecha · justa · falta-configurar · avisar (hoy o atrasado) · proximo */
  g.seguimientoAP=function(o){
    if(!o||!F.test(o.fecha||""))return{estado:"sin-fecha",justa:false,falta:[]};
    var envio=g.envioHabil(o.region)[1],dias=envio,falta=[];
    ["diseno","armado","margen"].forEach(function(k){var v=o[k];if(typeof v==="number"&&v>=0)dias+=v;else falta.push(k)});
    var tope=g.restaHabiles(o.fecha,dias),justa=tope<o.hoy;
    var r={estado:"",justa:justa,falta:falta,envio:envio,faltan:Math.round((new Date(o.fecha+"T12:00:00Z")-new Date(o.hoy+"T12:00:00Z"))/864e5)};
    if(!falta.length){r.limite=tope;r.aviso=g.masDiasISO(tope,-7)}
    r.estado=justa?"justa":falta.length?"falta-configurar":r.aviso<=o.hoy?"avisar":"proximo";
    return r};
})(typeof globalThis!=="undefined"?globalThis:window);
