/* W3 · Backend de Aureo en Cloudflare (fase 1, 27-nov-2026).
   Este Worker sirve la página de siempre (archivos del repo) y, solo en /api/*, el backend:
     POST /api/pedidos  → guarda el pedido en la base D1 «aureo-pedidos» (binding DB). Público: solo puede AGREGAR pedidos.
     GET  /api/salud    → {ok:true} para revisar que está vivo (no muestra datos).
     POST /api/numero   → N° de pedido correlativo (16-dic-2026, Áureo: «AU- el número que sea correlativo, que no sea al azar, que no se repitan»):
                          AU-571, AU-572… UN solo contador que nunca se reinicia (el contador por día del 15-dic 23:35 volvía a 001 cada
                          medianoche y repetía números). No calza con «Pedido N°» de VENTAS. La página lo pide al llegar al paso de pago y lo usa al enviar. Público: solo da el siguiente número.
     POST /api/cliente  → recompra (5-dic-2026): con el teléfono devuelve los datos del pedido anterior TAPADOS (nombre de pila,
                          región, comuna, «Av. Ma••• 12••», «j•••@gmail.com»). Nunca la dirección ni el correo completos: la página es
                          pública y cualquiera podría probar números. Si el cliente elige «Usar mis datos», el pedido llega con
                          recompra:true y aquí mismo (guardarPedido) se completa con los datos reales antes de guardarlo y pasarlo a Google.
     POST /api/evento   → visitas anónimas del catálogo (tipo «visita») y «ahora mismo» (tipo «vivo»). Público, sin datos personales.
     POST /api/visitas  → lo que muestra la pestaña Visitas de la bandeja. Pide la clave de la bandeja: se compara su huella SHA-256,
                          guardada en la tabla config de D1 (la clave nunca está en el código).
     POST /api/colabs   → pestaña Colaboraciones de la bandeja (listar · crear · actualizar). Pide la clave de la bandeja.
     POST /api/gastos   → pestaña Gastos de la bandeja (15-dic-2026): anotar, editar, fotos de boletas. Pide la clave de la bandeja.
     POST /api/recetario → espejo de los recetarios (21-dic-2026): leer · guardarEspejo. Pide la clave de la bandeja. Lo carga
                          grillas-equipos/_planilla/espejo/espejo.py (repo Aureo). Las planillas siguen mandando.
     POST /api/metricas → pestaña Métricas de la bandeja (4-dic-2026): gramos de piezas por color de cada producto (leer ·
                          guardarRecetas). Pide la clave de la bandeja. Lo carga clientes-pedidos/metricas/kilos_recetas.py (repo Aureo).
     POST /api/espejo   → copia de VENTAS y de la bandeja (25-dic-2026, fase 3): cargar · control. Pide la clave de la bandeja. Tablas aparte que
                          ni la web ni la bandeja leen todavía. Lo usa clientes-pedidos/respaldos/espejo_d1.py (repo Aureo).
     POST /api/solicitud → «a pedido» (25-dic-2026): la landing guarda la solicitud y recibe su N° (AP-0001). Público: solo agrega (o corrige la suya, con su llave).
     POST /api/proyectos → tablero de proyectos del negocio (29-dic-2026), bandeja/proyectos.html («Dashboard»): listar · guardar · crear · nota · borrar ·
                          tarea · tareaHecha · tareaBorrar · cargar · sinc. Pide la clave de la bandeja. Los datos viven solo en D1 (no en el repo).
     POST /api/solicitudes → pestaña «A pedido» de la bandeja: listar · estado · nota · avisado · config. Pide la clave de la bandeja.
   Desde el 27-nov-2026 las visitas viven aquí y no en el maestro (la hoja VISITAS quedó solo con lo antiguo).
   Fase 1 = prueba en paralelo: la página manda cada pedido a Google (bandeja de siempre) Y aquí. Nada de la bandeja depende de esto todavía.
   Fase 2, paso 1 (4-dic-2026): en la semana de prueba se perdió 1 pedido en cada lado. Desde ahora este Worker es la entrada
   principal: guarda en D1 y él mismo le pasa el pedido a Google (columna «google» de pedidos: NULL = falta, 'ok' = llegó).
   Si Google falla, el cron (cada 5 min, `scheduled`) reintenta los que faltan. La página igual manda directo a Google como
   respaldo: el script de Google ignora un N° que ya tiene, así que nunca se duplica. GET /api/salud dice cuántos faltan.
   Reglas: este repo es público → nunca claves ni datos de clientes en el código (las claves van en los secretos de Cloudflare).
   Estructura de la base: api/esquema.sql. */

import '../js/plazos.js';   // deja en globalThis: seguimientoAP, masDiasISO (misma tabla de días de envío que la web)

const ORIGENES = ['https://aureocl.github.io', 'http://localhost:8792'];
const MAX_BYTES = 30000;               // un pedido real pesa ~2-4 KB
const MAX_POR_10_MIN = 40;             // freno contra abuso (pedidos nuevos en 10 minutos, de todos)

/* La bandeja de Google (Apps Script «Aureo · Pedidos web»). La misma dirección pública que usa la página en js/config.js. */
const GOOGLE_PEDIDOS = 'https://script.google.com/macros/s/AKfycbyJwpVPwnc0EVQPGTlspepBK-zva0MWBjMAvwbXVlOlazQt22XV7UJyCg_qh-M9lYxu/exec';
const MAX_INTENTOS_GOOGLE = 40;
/* N° de pedido: el correlativo nuevo (AU-571) o el de antes con fecha (AU-261215-933, también es el de respaldo si /api/numero no
   responde). «-2», «-3»… = el mismo N° llegó con otro pedido (otro teléfono u otro total) y se guardó aparte en vez de botarlo. */
const ID_PEDIDO = /^AU-(\d{6}-\d{3}|\d{3,7})(-\d)?$/;
const PRIMER_NUMERO = 582;             // 16-dic-2026: los 11 pedidos del contador por día (15-dic noche y 16-dic) se renumeraron a mano AU-571…581
const CLAVE_NUMERO = 'pedido_n';        // contador en config. NO usar 'ultimo_pedido', 'correlativo' ni 'num_aammdd' (contadores abandonados)

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    const cors = encabezados(req);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    try {
      if (url.pathname === '/api/salud') return json({ ok: true, faltanEnGoogle: await faltanEnGoogle(env) }, 200, cors);
      if (url.pathname === '/api/pedidos' && req.method === 'POST') return await guardarPedido(req, env, cors, ctx);
      if (url.pathname === '/api/numero' && req.method === 'POST') return await darNumero(req, env, cors);
      if (url.pathname === '/api/cliente' && req.method === 'POST') return await buscarCliente(req, env, cors);
      if (url.pathname === '/api/evento' && req.method === 'POST') return await evento(req, env, cors);
      if (url.pathname === '/api/visitas' && req.method === 'POST') return await leerVisitas(req, env, cors);
      if (url.pathname === '/api/colabs' && req.method === 'POST') return await colabs(req, env, cors);
      if (url.pathname === '/api/gastos' && req.method === 'POST') return await gastos(req, env, cors);
      if (url.pathname === '/api/metricas' && req.method === 'POST') return await metricas(req, env, cors);
      if (url.pathname === '/api/recetario' && req.method === 'POST') return await recetario(req, env, cors);
      if (url.pathname === '/api/espejo' && req.method === 'POST') return await espejo(req, env, cors);
      if (url.pathname === '/api/solicitud' && req.method === 'POST') return await crearSolicitud(req, env, cors);
      if (url.pathname === '/api/solicitudes' && req.method === 'POST') return await solicitudes(req, env, cors);
      if (url.pathname === '/api/proyectos' && req.method === 'POST') return await proyectos(req, env, cors);
      return json({ ok: false, error: 'no existe' }, 404, cors);
    } catch (err) {
      console.log('Error API', url.pathname, err && err.message);
      return json({ ok: false, error: 'interno' }, 500, cors);
    }
  },
  /* Cron (wrangler.jsonc → triggers): cada 5 minutos reintenta pasar a Google los pedidos que no llegaron. */
  async scheduled(evento, env, ctx) {
    ctx.waitUntil(reintentarGoogle(env));
  },
};

/* ---------- Pasar el pedido a Google (fase 2, paso 1) ---------- */
async function aGoogle(env, id, cuerpo) {
  let r = null, error = '';
  try {
    // Google responde con una redirección (302) a la respuesta; fetch la sigue sola.
    const res = await fetch(GOOGLE_PEDIDOS, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: cuerpo, redirect: 'follow', signal: AbortSignal.timeout(25000) });
    r = await res.json();
  } catch (e) { error = 'sin respuesta'; }
  if (r && r.ok) {
    await env.DB.prepare("UPDATE pedidos SET google = 'ok', google_intentos = google_intentos + 1 WHERE id = ?").bind(id).run();
    return 'ok';
  }
  error = error || txt(r && r.error, 60) || 'sin respuesta';
  // «demasiados» o caída de Google: se reintenta. Otro error (datos malos): se deja anotado y no se insiste.
  // «id» también se reintenta (15-dic-2026): si Google aún no tiene Codigo.gs v32, rechaza el N° nuevo (AU-571) hasta que se instale.
  const reintentar = error === 'sin respuesta' || error === 'demasiados' || error === 'id';
  await env.DB.prepare('UPDATE pedidos SET google = ?, google_intentos = google_intentos + 1 WHERE id = ?').bind(reintentar ? null : 'error: ' + error, id).run();
  if (!reintentar) await env.DB.prepare('INSERT INTO cambios (pedido_id, cuando, quien, accion, detalle) VALUES (?, ?, ?, ?, ?)').bind(id, ahoraChile(), 'worker', 'google rechazó', error).run();
  return error;
}

async function reintentarGoogle(env) {
  const desde = ahoraChileDe(new Date(Date.now() - 3 * 864e5));
  const { results } = await env.DB.prepare('SELECT id, datos FROM pedidos WHERE google IS NULL AND google_intentos < ? AND recibido >= ? ORDER BY recibido LIMIT 10')
    .bind(MAX_INTENTOS_GOOGLE, desde).all();
  for (const f of results) await aGoogle(env, f.id, f.datos);  // de a uno: el script de Google trabaja con candado
}

async function faltanEnGoogle(env) {
  const { n } = await env.DB.prepare("SELECT COUNT(*) AS n FROM pedidos WHERE google IS NULL OR google LIKE 'error%'").first();
  return n;
}

function encabezados(req) {
  const o = req.headers.get('Origin') || '', propio = new URL(req.url).origin;
  const h = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };
  if (ORIGENES.includes(o) || o === propio) { h['Access-Control-Allow-Origin'] = o; h['Vary'] = 'Origin'; h['Access-Control-Allow-Methods'] = 'POST, GET, OPTIONS'; h['Access-Control-Allow-Headers'] = 'Content-Type'; }
  return h;
}
const json = (o, status, h) => new Response(JSON.stringify(o), { status, headers: { ...h, 'Content-Type': 'application/json; charset=utf-8' } });

/** Hora de Chile como texto 'AAAA-MM-DD HH:MM:SS' (igual que se lee en la planilla). */
const ahoraChile = () => ahoraChileDe(new Date());

const txt = (v, n = 200) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
const num = v => { const x = Math.round(Number(v)); return Number.isFinite(x) && x >= 0 && x < 100000000 ? x : 0; };

async function guardarPedido(req, env, cors, ctx) {
  const cuerpo = await req.text();
  if (cuerpo.length > MAX_BYTES) return json({ ok: false, error: 'muy grande' }, 413, cors);
  let p;
  try { p = JSON.parse(cuerpo); } catch (e) { return json({ ok: false, error: 'formato' }, 400, cors); }
  if (!p || p.tipo !== 'pedido') return json({ ok: false, error: 'tipo' }, 400, cors);
  if (!ID_PEDIDO.test(String(p.id))) return json({ ok: false, error: 'id' }, 400, cors);
  const k = p.cliente || {};
  if (!txt(k.nombre) || !txt(k.tel)) return json({ ok: false, error: 'faltan datos' }, 400, cors);

  const ahora = ahoraChile(), hace10 = new Date(Date.now() - 10 * 60e3);
  /* N° que ya existe (15-dic-2026, caso AU-261215-933): si es el mismo pedido (mismo teléfono y total) es un reenvío y se ignora;
     si es OTRO pedido, antes se botaba sin avisar. Ahora se guarda como AU-…-2 (o -3…) con el aviso en «necesita». */
  let cuerpoFinal = cuerpo;
  const ya = await env.DB.prepare('SELECT tel, total FROM pedidos WHERE id = ?').bind(p.id).first();
  if (ya) {
    if (mismoPedido(ya, k, p)) return json({ ok: true, repetido: true }, 200, cors);
    const otro = await idLibre(env, p, k);
    if (!otro) return json({ ok: false, error: 'id' }, 409, cors);
    if (otro.repetido) return json({ ok: true, repetido: true, id: otro.id }, 200, cors);
    p.idCliente = p.id; p.id = otro.id;
    k.necesita = txt(`N° REPETIDO: el cliente lo envió como ${p.idCliente} (ese N° ya era de otro pedido)` + (k.necesita ? ' · ' + k.necesita : ''), 200);
    cuerpoFinal = JSON.stringify(p);
  }
  const { n } = await env.DB.prepare("SELECT COUNT(*) AS n FROM pedidos WHERE recibido >= ?").bind(ahoraChileDe(hace10)).first();
  if (n >= MAX_POR_10_MIN) return json({ ok: false, error: 'demasiados' }, 429, cors);

  if (p.recompra === true) { await completarRecompra(env, p); cuerpoFinal = JSON.stringify(p); }
  const origen = p.rapido ? 'rapido' : p.ingresadoPor ? 'equipo' : 'web';
  const st = [env.DB.prepare(`INSERT OR IGNORE INTO pedidos (id, recibido, estado, origen, cliente, tel, mail, entrega, region, comuna, dir, envio, total, pago_declarado, ingresado_por, es_regalo, datos)
      VALUES (?, ?, 'Pendiente', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(p.id, ahora, origen, txt(k.nombre, 120), txt(k.tel, 30), txt(k.mail, 120), txt(k.entrega, 40), txt(k.region, 60), txt(k.comuna, 80), txt(k.dir, 200),
      num(p.envio), num(p.total), txt(p.pagoDeclarado, 20), txt(p.ingresadoPor, 20), p.esRegalo ? 1 : 0, cuerpoFinal)];
  const item = (tipo, nombre, c, pu, tot, det) => env.DB.prepare('INSERT INTO items (pedido_id, tipo, nombre, cantidad, precio_unit, total, detalle) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(p.id, tipo, txt(nombre, 120), num(c), num(pu), num(tot), txt(det, 500));
  (Array.isArray(p.items) ? p.items.slice(0, 50) : []).forEach(x => st.push(item('producto', x.n, x.c, x.pu, num(x.c) * num(x.pu), x.col ? 'colección' : '')));
  if (p.camisetas) st.push(item('camisetas', 'Camiseta con escudo', p.camisetas.c, 0, p.camisetas.total, [].concat(p.camisetas.detalle || []).join(' | ') + (p.camisetas.regalo ? ' | regalo: ' + p.camisetas.regalo : '')));
  if (p.mini) st.push(item('mini', 'Mini sorpresa', p.mini.c, 0, p.mini.total, ''));
  st.push(env.DB.prepare('INSERT INTO cambios (pedido_id, cuando, quien, accion, detalle) VALUES (?, ?, ?, ?, ?)').bind(p.id, ahora, txt(p.ingresadoPor, 20) || 'cliente', 'recibido', origen));
  await env.DB.batch(st);  // todo o nada
  // Ya está a salvo en D1: se responde al tiro y se le pasa a Google por detrás (si falla, lo reintenta el cron).
  if (ctx) ctx.waitUntil(aGoogle(env, p.id, cuerpoFinal).catch(e => console.log('aGoogle', p.id, e && e.message)));
  return json({ ok: true, id: p.id }, 200, cors);
}
/** Mismo pedido = mismo teléfono (8 últimos dígitos) y mismo total: es la misma persona reenviando. */
const mismoPedido = (fila, k, p) => tel8(fila.tel) === tel8(k.tel) && Number(fila.total) === num(p.total);
/** Primer AU-…-2…-9 libre para un pedido distinto que llegó con un N° ya usado (o el que ya tiene ese mismo pedido). */
async function idLibre(env, p, k) {
  const base = String(p.id).replace(/(-\d{3,})-\d$/, '$1');   // AU-571-2 → AU-571 · AU-261215-933-2 → AU-261215-933
  for (let i = 2; i <= 9; i++) {
    const id = `${base}-${i}`;
    const f = await env.DB.prepare('SELECT tel, total FROM pedidos WHERE id = ?').bind(id).first();
    if (!f) return { id };
    if (mismoPedido(f, k, p)) return { id, repetido: true };
  }
  return null;
}

/* ---------- N° de pedido correlativo (15-dic-2026) ---------- */
/** Cuenta una consulta pública por conexión y hora (la IP no se guarda: solo su huella). Devuelve {mio, todos} de esta hora. */
let tablaConsultas = false;
async function contarConsulta(env, req, sal) {
  if (!tablaConsultas) { await env.DB.prepare('CREATE TABLE IF NOT EXISTS consultas_tel (quien TEXT NOT NULL, hora TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (quien, hora))').run(); tablaConsultas = true; }
  const hora = ahoraChile().slice(0, 13), ip = req.headers.get('CF-Connecting-IP') || 'sin-ip';
  const quien = sal + [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('aureo-' + sal + '|' + ip)))].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join('');
  const r = await env.DB.batch([
    env.DB.prepare('INSERT INTO consultas_tel (quien, hora, n) VALUES (?, ?, 1) ON CONFLICT(quien, hora) DO UPDATE SET n = n + 1').bind(quien, hora),
    env.DB.prepare('SELECT (SELECT n FROM consultas_tel WHERE quien = ? AND hora = ?) AS mio, (SELECT COALESCE(SUM(n), 0) FROM consultas_tel WHERE hora = ? AND quien LIKE ?) AS todos').bind(quien, hora, hora, sal + '%'),
    env.DB.prepare('DELETE FROM consultas_tel WHERE hora < ?').bind(ahoraChileDe(new Date(Date.now() - 2 * 3600e3)).slice(0, 13)),
  ]);
  return (r[1].results || [])[0] || {};
}
/** El siguiente N° (AU-571, AU-572…). Uno por carro: la página lo guarda y lo reusa. Nunca se reinicia ni se repite: el UPDATE … RETURNING
    es atómico en D1, así que dos clientes al mismo tiempo reciben números distintos. Los que se piden y no se envían quedan sin usar. */
async function darNumero(req, env, cors) {
  const c = await contarConsulta(env, req, 'num');
  if (c.mio > 30 || c.todos > 600) return json({ ok: false, error: 'demasiados' }, 429, cors);
  await env.DB.prepare("INSERT OR IGNORE INTO config (k, v) VALUES (?, ?)").bind(CLAVE_NUMERO, String(PRIMER_NUMERO - 1)).run();
  const r = await env.DB.prepare("UPDATE config SET v = CAST(CAST(v AS INTEGER) + 1 AS TEXT) WHERE k = ? RETURNING v").bind(CLAVE_NUMERO).first();
  const n = Number(r && r.v);
  if (!(n >= PRIMER_NUMERO && n <= 9999999)) return json({ ok: false, error: 'interno' }, 500, cors);
  return json({ ok: true, id: 'AU-' + n }, 200, cors);
}

/* ---------- Recompra por teléfono (5-dic-2026) ---------- */
const TEL8_SQL = "substr(replace(replace(replace(replace(replace(replace(tel, ' ', ''), '+', ''), '-', ''), '(', ''), ')', ''), '.', ''), -8)";
const tel8 = v => String(v || '').replace(/\D/g, '').slice(-8);
/** El pedido más reciente de ese teléfono a domicilio y con dirección (cualquier origen; los anulados no; los de Punto Blue no,
    porque su «dirección» era solo una referencia). */
async function pedidoAnterior(env, t) {
  if (t.length !== 8) return null;
  return env.DB.prepare(`SELECT id, cliente, mail, entrega, region, comuna, dir FROM pedidos
      WHERE ${TEL8_SQL} = ? AND estado != 'Descartado' AND coalesce(entrega, 'Domicilio') = 'Domicilio'
        AND trim(coalesce(dir, '')) != '' AND trim(coalesce(cliente, '')) != ''
      ORDER BY recibido DESC LIMIT 1`).bind(t).first();
}
/* «Av. Matta 1234 · Depto 504» → «Av. Ma••• 1••• · De••• 5••»: palabras cortas quedan, las largas muestran 2 letras, los números 1 dígito. */
const tapar = s => String(s || '').split(/(\s+)/).map(w => {
  const m = w.match(/^(.*?)([.,;:]*)$/), c = m[1], fin = m[2];
  if (!c || /^\s+$/.test(c) || /^[·#-]+$/.test(c)) return w;
  if (/\d/.test(c)) return c[0] + '•'.repeat(Math.max(c.length - 1, 1)) + fin;
  return (c.length <= 3 ? c : c.slice(0, 2) + '•••') + fin;
}).join('');
const taparMail = m => { const [u, d] = String(m || '').split('@'); return u && d ? u[0] + '•••@' + d : ''; };
const nombrePila = n => { const w = String(n || '').trim().split(/\s+/)[0] || ''; return w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : ''; };
async function buscarCliente(req, env, cors) {
  const cuerpo = await req.text();
  if (cuerpo.length > 500) return json({ ok: false }, 413, cors);
  let p; try { p = JSON.parse(cuerpo); } catch (e) { return json({ ok: false }, 400, cors); }
  const t = tel8(p && p.tel);
  if (t.length !== 8) return json({ ok: true, encontrado: false }, 200, cors);
  // Freno contra quien prueba números: 12 consultas por hora por conexión y 400 por hora en total. La IP no se guarda: solo su huella.
  const c = await contarConsulta(env, req, 'tel');
  if (c.mio > 12 || c.todos > 400) return json({ ok: false, error: 'demasiados' }, 429, cors);
  const a = await pedidoAnterior(env, t);
  if (!a) return json({ ok: true, encontrado: false }, 200, cors);
  return json({ ok: true, encontrado: true, nombre: nombrePila(a.cliente), entrega: a.entrega || 'Domicilio', region: a.region || '', comuna: a.comuna || '',
    dir: tapar(a.dir), mail: taparMail(a.mail) }, 200, cors);
}
/** El cliente eligió «Usar mis datos»: se ponen los datos reales de su pedido anterior (la página solo conocía los tapados). */
async function completarRecompra(env, p) {
  const k = p.cliente = p.cliente || {};
  const a = await pedidoAnterior(env, tel8(k.tel));
  if (!a) { k.necesita = 'RECOMPRA: no encontré sus datos anteriores. Pídele nombre, correo y dirección.'; return; }
  Object.assign(k, { nombre: a.cliente, mail: k.mail || a.mail || '', entrega: k.entrega || 'Domicilio', region: a.region || k.region, comuna: a.comuna || k.comuna, dir: a.dir });
  p.recompraDe = a.id;
}

function ahoraChileDe(d) {
  const p = {};
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
    .formatToParts(d).forEach(x => { p[x.type] = x.value; });
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}:${p.second}`;
}

/* ---------- Visitas (27-nov-2026): mismas reglas que tenía el script de Google (versión 13) ---------- */
const ID_VIS = /^[a-z0-9]{6,20}$/;
async function evento(req, env, cors) {
  const cuerpo = await req.text();
  if (cuerpo.length > 12000) return json({ ok: false, error: 'largo' }, 413, cors);
  let p; try { p = JSON.parse(cuerpo); } catch (e) { return json({ ok: false }, 400, cors); }
  if (p && p.tipo === 'vivo') return vivo(p, env, cors);
  if (!p || p.tipo !== 'visita') return json({ ok: false }, 400, cors);
  const id = String(p.id || ''), vis = String(p.visitante || '');
  if (!ID_VIS.test(id) || !ID_VIS.test(vis)) return json({ ok: false, error: 'id' }, 400, cors);
  const s = (v, max) => (v === null || v === undefined || typeof v === 'object' ? '' : String(v)).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
  const lista = (L, max) => (Array.isArray(L) ? L : []).slice(0, max).map(x => String(x || '').replace(/[|\u0000-\u001f]/g, ' ').trim().slice(0, 80)).filter(Boolean).join(' | ');
  const n = (v, max) => { const x = Number(v); return Number.isFinite(x) && x >= 0 ? Math.min(x, max) : null; };
  const pedido = ID_PEDIDO.test(String(p.pedido || '')) ? String(p.pedido) : '';
  // Misma visita = misma fila: se actualiza y la hora de inicio se conserva.
  await env.DB.prepare(`INSERT INTO visitas (id, visitante, inicio, actualizado, origen, disp, entrada, carga, paso, vio, agrego, of_v, of_a, busq, pedido, compro, errores, fotos, corte, dur)
      VALUES (?1, ?2, ?3, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19)
      ON CONFLICT(id) DO UPDATE SET actualizado = ?3, origen = ?4, disp = ?5, entrada = ?6, carga = ?7, paso = ?8, vio = ?9, agrego = ?10, of_v = ?11, of_a = ?12,
        busq = ?13, pedido = ?14, compro = ?15, errores = ?16, fotos = ?17, corte = ?18, dur = ?19`)
    .bind(id, vis, ahoraChile(), s(p.origen, 40), s(p.disp, 15), s(p.entrada, 60), p.carga === null || p.carga === undefined ? null : n(p.carga, 60),
      Math.max(1, Math.min(5, Math.round(Number(p.paso) || 1))), lista(p.vio, 40), lista(p.agrego, 40), lista(p.ofV, 10), lista(p.ofA, 10),
      lista(p.busq, 20), pedido, lista(p.compro, 40), Math.round(n(p.err, 999) || 0), lista(p.fotos, 20), s(p.corte, 20), Math.round(n(p.dur, 86400) || 0))
    .run();
  return json({ ok: true }, 200, cors);
}

async function vivo(p, env, cors) {
  const v = String(p.v || '');
  if (!ID_VIS.test(v)) return json({ ok: false }, 400, cors);
  const ya = Date.now(), pag = String(p.pag || '').replace(/[\u0000-\u001f<>]/g, ' ').slice(0, 60);
  const st = [env.DB.prepare('INSERT INTO en_linea (visitante, pag, ultimo) VALUES (?, ?, ?) ON CONFLICT(visitante) DO UPDATE SET pag = excluded.pag, ultimo = excluded.ultimo').bind(v, pag, ya)];
  if (Math.random() < 0.05) st.push(env.DB.prepare('DELETE FROM en_linea WHERE ultimo < ?').bind(ya - 30 * 60e3));  // limpieza de vez en cuando
  await env.DB.batch(st);
  return json({ ok: true }, 200, cors);
}

async function claveOk(clave, env) {
  if (typeof clave !== 'string' || clave.length < 16) return false;
  const fila = await env.DB.prepare("SELECT v FROM config WHERE k = 'clave_bandeja_sha256'").first();
  if (!fila) return false;
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('aureo-bandeja:' + clave));
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('') === fila.v;
}

/** Igual que «visitas» del script de Google: últimos 62 días + quién está ahora mismo (avisos de los últimos 150 s). */
async function leerVisitas(req, env, cors) {
  let p; try { p = JSON.parse(await req.text()); } catch (e) { return json({ ok: false, error: 'formato' }, 400, cors); }
  if (!(await claveOk(p && p.clave, env))) { await new Promise(r => setTimeout(r, 800)); return json({ ok: false, error: 'Clave incorrecta' }, 401, cors); }
  const { results } = await env.DB.prepare('SELECT * FROM visitas WHERE inicio >= ? ORDER BY inicio LIMIT 40000').bind(ahoraChileDe(new Date(Date.now() - 62 * 864e5))).all();
  const parte = x => x ? String(x).split(' | ') : [];
  const fecha = t => `${t.slice(8, 10)}-${t.slice(5, 7)}-${t.slice(0, 4)} ${t.slice(11, 16)}`;  // como la planilla: dd-MM-yyyy HH:mm
  // [fecha, visitante, origen, disp, carga, paso, vio[], agregó[], ofV[], ofA[], busq[], pedido, compró[], errores, fotos[], corte, duración]
  const filas = results.map(f => [fecha(f.inicio), f.visitante, f.origen || '', f.disp || '', f.carga, f.paso || 1, parte(f.vio), parte(f.agrego),
    parte(f.of_v), parte(f.of_a), parte(f.busq), f.pedido || '', parte(f.compro), f.errores || 0, parte(f.fotos), f.corte || '', f.dur || 0]);
  // Estado de cada pedido: en la fase 1 el estado real (pagado, enviado) todavía vive en Google, así que va vacío
  // y la bandeja usa el de su lista. Desde la fase 2 se llena desde la tabla pedidos.
  const pedidos = {};
  const { results: vivos } = await env.DB.prepare('SELECT pag, COUNT(*) AS n FROM en_linea WHERE ultimo >= ? GROUP BY pag ORDER BY n DESC').bind(Date.now() - 150e3).all();
  return json({ ok: true, r: { filas, pedidos, vivos: vivos.map(x => [x.pag, x.n]), leido: fecha(ahoraChile()) } }, 200, cors);
}

/* ---------- Métricas (4-dic-2026): kilos de piezas ----------
   kg_recetas = gramos por color de cada producto como se llama en VENTAS (receta «Solo piezas de 1» + 5 % extra + gancho).
   kg_sin_receta = productos vendidos que no se cuentan, con el motivo. guardarRecetas reemplaza todo de una vez. */
async function metricas(req, env, cors) {
  const cuerpo = await req.text();
  if (cuerpo.length > 400000) return json({ ok: false, error: 'muy grande' }, 413, cors);
  let p; try { p = JSON.parse(cuerpo); } catch (e) { return json({ ok: false, error: 'formato' }, 400, cors); }
  if (!(await claveOk(p && p.clave, env))) { await new Promise(r => setTimeout(r, 800)); return json({ ok: false, error: 'Clave incorrecta' }, 401, cors); }

  if (p.accion === 'leer') {
    const [{ results: rec }, { results: sin }, act] = await Promise.all([
      env.DB.prepare('SELECT producto, color, hex, gramos FROM kg_recetas').all(),
      env.DB.prepare('SELECT producto, motivo FROM kg_sin_receta').all(),
      env.DB.prepare("SELECT v FROM config WHERE k = 'kg_recetas_actualizado'").first(),
    ]);
    return json({ ok: true, r: { recetas: rec.map(f => [f.producto, f.color, f.hex, f.gramos]), sin: sin.map(f => [f.producto, f.motivo]), actualizado: act ? act.v : '' } }, 200, cors);
  }

  if (p.accion === 'guardarRecetas') {
    const filas = Array.isArray(p.filas) ? p.filas : [], sin = Array.isArray(p.sin) ? p.sin : [];
    if (!filas.length || filas.length > 5000 || sin.length > 1000) return json({ ok: false, error: 'filas inválidas' }, 400, cors);
    const limpias = [];
    for (const f of filas) {
      const g = Number(f && f[3]);
      if (!Array.isArray(f) || !txt(f[0], 120) || !txt(f[1], 40) || !(g > 0 && g < 100000)) return json({ ok: false, error: 'fila inválida' }, 400, cors);
      const hex = /^#[0-9a-fA-F]{6}$/.test(String(f[2])) ? String(f[2]) : '';
      limpias.push([txt(f[0], 120), txt(f[1], 40), hex, Math.round(g * 100) / 100]);
    }
    const st = [env.DB.prepare('DELETE FROM kg_recetas'), env.DB.prepare('DELETE FROM kg_sin_receta')];
    limpias.forEach(f => st.push(env.DB.prepare('INSERT OR REPLACE INTO kg_recetas (producto, color, hex, gramos) VALUES (?, ?, ?, ?)').bind(...f)));
    sin.forEach(f => { if (Array.isArray(f) && txt(f[0], 120)) st.push(env.DB.prepare('INSERT OR REPLACE INTO kg_sin_receta (producto, motivo) VALUES (?, ?)').bind(txt(f[0], 120), txt(f[1], 120))); });
    st.push(env.DB.prepare("INSERT INTO config (k, v) VALUES ('kg_recetas_actualizado', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v").bind(ahoraChile()));
    await env.DB.batch(st);
    return json({ ok: true, r: { filas: limpias.length } }, 200, cors);
  }
  return json({ ok: false, error: 'acción desconocida' }, 400, cors);
}

/* ---------- Recetario (espejo, 21-dic-2026) ----------
   leer          → todo el espejo, para las pantallas Productos y Pesar la tanda. Pide la clave de la bandeja (la receta no se regala).
   guardarEspejo → reemplaza el espejo completo de una vez (espejo.py --subir). Cada tabla entra en pocas sentencias con json_each. */
const REC_TABLAS = {
  rec_productos: ['id', 'nombre', 'tipo', 'clase', 'familia', 'grilla', 'total', 'gancho', 'precio', 'lanzamiento', 'origen'],
  rec_lineas: ['producto', 'variante', 'color', 'p1', 'p2', 'p3'],
  rec_colores: ['codigo', 'nombre', 'hex'],
  rec_pesos: ['color', 'proveedor', 'tamano', 'piezas_100g', 'precio_100g'],
};
const REC_NUM = { total: 1, precio: 1, lanzamiento: 1, p1: 1, p2: 1, p3: 1, tamano: 1, piezas_100g: 1, precio_100g: 1 };
const REC_SQL = [
  `CREATE TABLE IF NOT EXISTS rec_productos (id TEXT PRIMARY KEY, nombre TEXT NOT NULL, tipo TEXT NOT NULL, clase TEXT NOT NULL, familia TEXT, grilla TEXT, total INTEGER DEFAULT 0, gancho TEXT, precio INTEGER DEFAULT 0, lanzamiento INTEGER DEFAULT 0, origen TEXT)`,
  `CREATE TABLE IF NOT EXISTS rec_lineas (producto TEXT NOT NULL, variante TEXT NOT NULL, color TEXT NOT NULL, p1 INTEGER DEFAULT 0, p2 INTEGER DEFAULT 0, p3 INTEGER DEFAULT 0, PRIMARY KEY (producto, variante, color))`,
  `CREATE TABLE IF NOT EXISTS rec_colores (codigo TEXT PRIMARY KEY, nombre TEXT NOT NULL, hex TEXT)`,
  `CREATE TABLE IF NOT EXISTS rec_pesos (color TEXT NOT NULL, proveedor TEXT NOT NULL, tamano INTEGER NOT NULL, piezas_100g REAL NOT NULL, precio_100g INTEGER DEFAULT 0, PRIMARY KEY (color, proveedor, tamano))`,
];

async function recetario(req, env, cors) {
  const cuerpo = await req.text();
  if (cuerpo.length > 3000000) return json({ ok: false, error: 'muy grande' }, 413, cors);
  let p; try { p = JSON.parse(cuerpo); } catch (e) { return json({ ok: false, error: 'formato' }, 400, cors); }
  if (!(await claveOk(p && p.clave, env))) { await new Promise(r => setTimeout(r, 800)); return json({ ok: false, error: 'Clave incorrecta' }, 401, cors); }
  await env.DB.batch(REC_SQL.map(s => env.DB.prepare(s)));

  if (p.accion === 'leer') {
    const nombres = Object.keys(REC_TABLAS);
    const res = await env.DB.batch(nombres.map(t => env.DB.prepare(`SELECT ${REC_TABLAS[t].join(', ')} FROM ${t}`)));
    const act = await env.DB.prepare("SELECT v FROM config WHERE k = 'recetario_actualizado'").first();
    const r = { actualizado: act ? act.v : '' };
    // Cada tabla viaja como filas sin nombres de columna (más liviano): r.columnas dice el orden.
    r.columnas = REC_TABLAS;
    nombres.forEach((t, i) => { r[t] = res[i].results.map(f => REC_TABLAS[t].map(c => f[c])); });
    return json({ ok: true, r }, 200, cors);
  }

  if (p.accion === 'guardarEspejo') {
    const e = p.espejo || {};
    const entra = { rec_productos: e.productos, rec_lineas: e.lineas, rec_colores: e.colores, rec_pesos: e.pesos };
    const st = [], cuenta = {};
    for (const t of Object.keys(REC_TABLAS)) {
      const cols = REC_TABLAS[t], filas = entra[t];
      if (!Array.isArray(filas) || !filas.length || filas.length > 30000) return json({ ok: false, error: 'falta ' + t }, 400, cors);
      const limpias = filas.map(f => cols.map(c => REC_NUM[c] ? (Number(f && f[c]) || 0) : txt(f && f[c], 160)));
      if (limpias.some(f => !f[0])) return json({ ok: false, error: 'fila inválida en ' + t }, 400, cors);
      cuenta[t] = limpias.length;
      st.push(env.DB.prepare(`DELETE FROM ${t}`));
      const sel = cols.map((c, i) => `json_extract(value, '$[${i}]')`).join(', ');
      for (let i = 0; i < limpias.length; i += 1500)   // trozos chicos: cada parámetro queda muy por debajo del tope de D1
        st.push(env.DB.prepare(`INSERT OR REPLACE INTO ${t} (${cols.join(', ')}) SELECT ${sel} FROM json_each(?)`).bind(JSON.stringify(limpias.slice(i, i + 1500))));
    }
    st.push(env.DB.prepare("INSERT INTO config (k, v) VALUES ('recetario_actualizado', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v").bind(ahoraChile()));
    await env.DB.batch(st);   // una sola transacción: o entra el espejo completo o queda el anterior
    return json({ ok: true, r: cuenta }, 200, cors);
  }
  return json({ ok: false, error: 'acción desconocida' }, 400, cors);
}

/* ---------- Espejo del maestro (25-dic-2026): VENTAS y PEDIDOS WEB ----------
   cargar  = reemplaza UNA tabla entera (todo o nada). «lotes» = textos JSON con listas de filas, en el orden de ESPEJO. Si llegan menos filas
             de las que ya hay, no carga (salvo forzar:true): así una planilla a medio leer no borra la copia buena.
   control = cuántas filas hay y su huella SHA-256, para comparar con la planilla sin devolver datos de clientes.
   No toca pedidos, items ni gastos. */
const ESPEJO = {
  ventas: { clave: 'numero, linea', num: 'numero linea cantidad precio_unit costo_unit envio_cobrado costo_envio',
    cols: 'numero linea fecha canal instagram cliente tel mail region comuna dir producto cantidad precio_unit costo_unit envio_cobrado costo_envio tipo_entrega estado_entrega estado_banco seguimiento contactado vence_dcto cuenta ads pago_envio' },
  bandeja: { clave: 'id', num: 'numero_venta envio total',
    cols: 'id id_d1 recibido estado cuenta numero_venta cliente tel mail entrega region comuna dir resumen envio total confirmado datos filas pagado_el seguimiento foto enviado_el aviso empresa empacado_el abrio extra' },
};
async function espejo(req, env, cors) {
  const cuerpo = await req.text();
  if (cuerpo.length > 5000000) return json({ ok: false, error: 'muy grande' }, 413, cors);
  let p; try { p = JSON.parse(cuerpo); } catch (e) { return json({ ok: false, error: 'formato' }, 400, cors); }
  if (!(await claveOk(p && p.clave, env))) { await new Promise(r => setTimeout(r, 800)); return json({ ok: false, error: 'Clave incorrecta' }, 401, cors); }
  const mal = e => json({ ok: false, error: e }, 400, cors);
  if (!Object.prototype.hasOwnProperty.call(ESPEJO, String(p.tabla))) return mal('tabla');
  const t = p.tabla, E = ESPEJO[t], cols = E.cols.split(' '), num = E.num.split(' ');
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS ${t} (${cols.map(c => c + (num.includes(c) ? ' NUMERIC' : ' TEXT')).join(', ')}, PRIMARY KEY (${E.clave}))`).run();
  const cuantas = async () => (await env.DB.prepare(`SELECT COUNT(*) AS n FROM ${t}`).first()).n;

  if (p.accion === 'cargar') {
    if (p.cols !== E.cols) return mal('las columnas no calzan');
    const lotes = p.lotes;
    if (!Array.isArray(lotes) || !lotes.length || lotes.length > 60 || lotes.some(l => typeof l !== 'string' || l.length > 900000)) return mal('lotes');
    const total = Math.round(Number(p.total)), hay = await cuantas();
    if (!(total > 0)) return mal('total');
    if (total < hay && p.forzar !== true) return mal(`vienen ${total} filas y ya hay ${hay}`);
    const llegan = await env.DB.batch(lotes.map(l => env.DB.prepare('SELECT COUNT(*) AS n FROM json_each(?)').bind(l)));
    if (llegan.reduce((a, r) => a + r.results[0].n, 0) !== total) return mal('faltan filas');
    await env.DB.batch([env.DB.prepare(`DELETE FROM ${t}`),
      ...lotes.map(l => env.DB.prepare(`INSERT INTO ${t} (${cols.join(', ')}) SELECT ${cols.map((c, i) => `value->>${i}`).join(', ')} FROM json_each(?)`).bind(l))]);
    return json({ ok: true, filas: await cuantas() }, 200, cors);
  }
  if (p.accion === 'control') {
    const { results } = await env.DB.prepare(`SELECT ${cols.join(', ')} FROM ${t} ORDER BY ${E.clave}`).all();
    const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(results.map(f => cols.map(c => f[c])))));
    return json({ ok: true, filas: results.length, huella: [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('') }, 200, cors);
  }
  return mal('acción desconocida');
}

/* ---------- Colaboraciones con creadores (1-dic-2026): bandeja/colaboraciones.html ----------
   Una sola ruta con «accion»: listar · crear · actualizar. Todo pide la clave de la bandeja.
   Solo se pueden escribir las columnas de estas listas (nada más llega a la base). */
const ETAPAS_C = ['mira', 'conversando', 'porenviar', 'grabando', 'publicado', 'resultado', 'descartado'];
const CAMPOS_CR = { cuenta: 60, red: 20, seguidores: 20, equipo: 60, whatsapp: 30, gmail: 120, direccion: 200, notas: 500 };
const CAMPOS_CO = { etapa: 20, etapa_previa: 20, proxima_accion: 120, proxima_fecha: 10, responsable: 20, producto: 120, valor: 'n',
  dm_el: 20, seguimiento: 120, pedido_id: 30, recibio: 20, carpeta: 'b', reel: 'b', vistas: 20, pedidos: 'n', monto: 'n', repetir: 60, motivo: 200 };
const FECHA_C = /^\d{4}-\d{2}-\d{2}$/;

async function colabs(req, env, cors) {
  const cuerpo = await req.text();
  if (cuerpo.length > 20000) return json({ ok: false, error: 'muy grande' }, 413, cors);
  let p; try { p = JSON.parse(cuerpo); } catch (e) { return json({ ok: false, error: 'formato' }, 400, cors); }
  if (!(await claveOk(p && p.clave, env))) { await new Promise(r => setTimeout(r, 800)); return json({ ok: false, error: 'Clave incorrecta' }, 401, cors); }
  const quien = ['Javi', 'Caro'].includes(p.quien) ? p.quien : 'equipo';
  const ahora = ahoraChile();
  const mal = e => json({ ok: false, error: e }, 400, cors);

  if (p.accion === 'listar') return json({ ok: true, colabs: await listarColabs(env) }, 200, cors);

  if (p.accion === 'crear') {
    const cuenta = '@' + txt(p.cuenta, 60).replace(/^@+/, '').replace(/\s+/g, '');
    if (cuenta.length < 2) return mal('falta la cuenta');
    const fecha = FECHA_C.test(String(p.proxima_fecha)) ? p.proxima_fecha : null;
    const sig = async (tabla, pre) => {
      const f = await env.DB.prepare(`SELECT id FROM ${tabla} ORDER BY id DESC LIMIT 1`).first();
      return pre + String((f ? parseInt(f.id.slice(3), 10) : 0) + 1).padStart(3, '0');
    };
    const st = [];
    const ya = await env.DB.prepare('SELECT id FROM creadores WHERE lower(cuenta) = lower(?)').bind(cuenta).first();
    const crId = ya ? ya.id : await sig('creadores', 'CR-');
    if (!ya) st.push(env.DB.prepare('INSERT INTO creadores (id, cuenta, red, seguidores, equipo, notas, creado, creado_por) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(crId, cuenta, txt(p.red, 20) || null, txt(p.seguidores, 20) || null, txt(p.equipo, 60) || null, txt(p.notas, 500) || null, ahora, quien));
    const coId = await sig('colaboraciones', 'CO-');
    st.push(env.DB.prepare(`INSERT INTO colaboraciones (id, creador_id, etapa, proxima_accion, proxima_fecha, responsable, creado, actualizado)
        VALUES (?, ?, 'mira', ?, ?, ?, ?, ?)`).bind(coId, crId, txt(p.proxima_accion, 120) || null, fecha, quien, ahora, ahora));
    st.push(env.DB.prepare('INSERT INTO colab_cambios (colab_id, cuando, quien, accion, detalle) VALUES (?, ?, ?, ?, ?)')
      .bind(coId, ahora, quien, 'creado', ya ? 'Nueva colaboración (ya estaba como creador)' : 'Lo agregó a «En la mira»'));
    await env.DB.batch(st);
    return json({ ok: true, id: coId, colabs: await listarColabs(env) }, 200, cors);
  }

  if (p.accion === 'actualizar') {
    const co = await env.DB.prepare('SELECT id, creador_id FROM colaboraciones WHERE id = ?').bind(String(p.id || '')).first();
    if (!co) return json({ ok: false, error: 'no existe' }, 404, cors);
    const setCo = [], valCo = [], setCr = [], valCr = [];
    for (const [k, v] of Object.entries(p.campos || {})) {
      if (Object.prototype.hasOwnProperty.call(CAMPOS_CO, k)) {
        const t = CAMPOS_CO[k];
        let val = t === 'n' ? (v === null || v === '' ? null : num(v)) : t === 'b' ? (v ? 1 : 0) : (txt(v, t) || null);
        if ((k === 'etapa' || k === 'etapa_previa') && val && !ETAPAS_C.includes(val)) return mal('etapa');
        if (k === 'proxima_fecha' && val && !FECHA_C.test(val)) return mal('fecha');
        setCo.push(k + ' = ?'); valCo.push(val);
      } else if (Object.prototype.hasOwnProperty.call(CAMPOS_CR, k)) {
        setCr.push(k + ' = ?'); valCr.push(txt(v, CAMPOS_CR[k]) || null);
      }
    }
    setCo.push('actualizado = ?'); valCo.push(ahora);
    const st = [env.DB.prepare(`UPDATE colaboraciones SET ${setCo.join(', ')} WHERE id = ?`).bind(...valCo, co.id)];
    if (setCr.length) st.push(env.DB.prepare(`UPDATE creadores SET ${setCr.join(', ')} WHERE id = ?`).bind(...valCr, co.creador_id));
    if (p.nota) st.push(env.DB.prepare('INSERT INTO colab_cambios (colab_id, cuando, quien, accion, detalle) VALUES (?, ?, ?, ?, ?)')
      .bind(co.id, ahora, quien, txt(p.tipo, 30) || 'cambio', txt(p.nota, 300)));
    await env.DB.batch(st);
    return json({ ok: true, colabs: p.sinLista ? undefined : await listarColabs(env) }, 200, cors);
  }
  return mal('accion');
}

async function listarColabs(env) {
  const { results } = await env.DB.prepare(`SELECT co.*, cr.cuenta, cr.red, cr.seguidores, cr.equipo, cr.whatsapp, cr.gmail, cr.direccion, cr.notas
      FROM colaboraciones co JOIN creadores cr ON cr.id = co.creador_id ORDER BY co.id LIMIT 3000`).all();
  const { results: ca } = await env.DB.prepare('SELECT colab_id, cuando, quien, detalle FROM colab_cambios ORDER BY id DESC LIMIT 10000').all();
  const h = {};
  ca.forEach(x => { (h[x.colab_id] = h[x.colab_id] || []).push([x.cuando, x.quien || '', x.detalle || '']); });
  return results.map(r => Object.assign(r, { hist: h[r.id] || [] }));
}

/* ---------- Gastos (15-dic-2026): bandeja/gastos.html ----------
   Lo que gastan Javi y Caro (no los pedidos: esos siguen en su tabla y no se tocan aquí). Todo pide la clave de la bandeja.
   Acciones: listar · crear · actualizar · borrar · restaurar · foto (ver) · subirFoto · marcarDrive · importar (gastos viejos del maestro).
   La foto de la boleta llega achicada desde el navegador (JPEG ~200 KB) y queda en gasto_fotos; gastos.py (repo Aureo) la copia a Drive.
   «Solo foto» = gasto pendiente (sin monto) que Claude completa después leyendo la boleta. Las tablas se crean solas la primera vez. */
const TIPOS_G = ['Compra de piezas', 'Empaque', 'Envío', 'Publicidad', 'Operacional', 'Comidas', 'Otros'];   // Comidas desde 16-dic (tiene tope semanal)
const QUIENES_G = ['Javi', 'Caro'];
const MAX_FOTO = 1500000;   // caracteres del dataURL (~1,1 MB de imagen); el navegador la manda de ~200 KB
let tablasGastos = false;

async function crearTablasGastos(env) {
  if (tablasGastos) return;
  await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS gastos (
      id TEXT PRIMARY KEY, fecha TEXT NOT NULL, concepto TEXT NOT NULL, tipo TEXT NOT NULL, monto INTEGER NOT NULL DEFAULT 0,
      quien TEXT NOT NULL, debe INTEGER NOT NULL DEFAULT 0, devuelto_el TEXT, pendiente INTEGER NOT NULL DEFAULT 0,
      nota TEXT, va_con TEXT, foto INTEGER NOT NULL DEFAULT 0, drive TEXT, origen TEXT NOT NULL DEFAULT 'bandeja', llave TEXT,
      borrado INTEGER NOT NULL DEFAULT 0, creado TEXT NOT NULL, creado_por TEXT, actualizado TEXT NOT NULL)`),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS gastos_fecha ON gastos(fecha)'),
    env.DB.prepare('CREATE UNIQUE INDEX IF NOT EXISTS gastos_llave ON gastos(llave)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS gasto_fotos (gasto_id TEXT PRIMARY KEY, datos TEXT NOT NULL, bytes INTEGER, creado TEXT NOT NULL)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS gastos_config (clave TEXT PRIMARY KEY, valor TEXT, actualizado TEXT, quien TEXT)'),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS gasto_cambios (id INTEGER PRIMARY KEY AUTOINCREMENT, gasto_id TEXT NOT NULL, cuando TEXT NOT NULL,
      quien TEXT, accion TEXT NOT NULL, detalle TEXT)`),
  ]);
  tablasGastos = true;
}

/** Revisa y limpia los campos de un gasto. parcial = solo los que vienen (para actualizar). Devuelve [campos, error]. */
function camposGasto(g, parcial, quienesOk = QUIENES_G) {
  const c = {}, tiene = k => g && Object.prototype.hasOwnProperty.call(g, k);
  if (!parcial || tiene('fecha')) { if (!FECHA_C.test(String(g.fecha))) return [null, 'fecha']; c.fecha = g.fecha; }
  if (!parcial || tiene('concepto')) { c.concepto = txt(g.concepto, 120); if (!c.concepto) return [null, 'falta qué fue']; }
  if (!parcial || tiene('tipo')) { if (!TIPOS_G.includes(g.tipo)) return [null, 'tipo']; c.tipo = g.tipo; }
  if (!parcial || tiene('quien')) { if (!quienesOk.includes(g.quien)) return [null, 'quién pagó']; c.quien = g.quien; }
  if (!parcial || tiene('monto')) { const m = Math.round(Number(g.monto)); if (!(m >= 0 && m <= 50000000)) return [null, 'monto']; c.monto = m; }
  if (!parcial || tiene('debe')) c.debe = g.debe ? 1 : 0;
  if (!parcial || tiene('pendiente')) c.pendiente = g.pendiente ? 1 : 0;
  if (!parcial || tiene('nota')) c.nota = txt(g.nota, 300) || null;
  if (!parcial || tiene('va_con')) c.va_con = txt(g.va_con, 80) || null;
  if (tiene('devuelto_el')) c.devuelto_el = g.devuelto_el ? (FECHA_C.test(String(g.devuelto_el)) ? g.devuelto_el : null) : null;
  if (c.pendiente === 0 && c.monto === 0 && !parcial) return [null, 'falta el monto'];
  return [c, ''];
}
const fotoOk = f => typeof f === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(f) && f.length <= MAX_FOTO;

async function gastos(req, env, cors) {
  const cuerpo = await req.text();
  if (cuerpo.length > 1700000) return json({ ok: false, error: 'muy grande' }, 413, cors);
  let p; try { p = JSON.parse(cuerpo); } catch (e) { return json({ ok: false, error: 'formato' }, 400, cors); }
  if (!(await claveOk(p && p.clave, env))) { await new Promise(r => setTimeout(r, 800)); return json({ ok: false, error: 'Clave incorrecta' }, 401, cors); }
  await crearTablasGastos(env);
  const quien = QUIENES_G.includes(p.quien) ? p.quien : (p.quien === 'Claude' ? 'Claude' : 'equipo');
  const ahora = ahoraChile();
  const mal = e => json({ ok: false, error: e }, 400, cors);
  const cambio = (id, accion, detalle) => env.DB.prepare('INSERT INTO gasto_cambios (gasto_id, cuando, quien, accion, detalle) VALUES (?, ?, ?, ?, ?)')
    .bind(id, ahora, quien, accion, txt(detalle, 300));
  const lista = async () => json({ ok: true, gastos: await listarGastos(env), config: await configGastos(env) }, 200, cors);
  const existe = async id => env.DB.prepare('SELECT * FROM gastos WHERE id = ?').bind(String(id || '')).first();

  if (p.accion === 'listar') return lista();

  if (p.accion === 'crear') {
    const [c, err] = camposGasto(p.gasto || {}, false);
    if (err) return mal(err);
    const foto = p.foto ? String(p.foto) : '';
    if (foto && !fotoOk(foto)) return mal('foto');
    if (c.pendiente && !foto) return mal('«Solo foto» necesita la foto');
    const ult = await env.DB.prepare("SELECT id FROM gastos WHERE id LIKE 'GA-%' ORDER BY id DESC LIMIT 1").first();
    const id = 'GA-' + String((ult ? parseInt(ult.id.slice(3), 10) : 0) + 1).padStart(5, '0');
    const st = [env.DB.prepare(`INSERT INTO gastos (id, fecha, concepto, tipo, monto, quien, debe, pendiente, nota, va_con, foto, origen, creado, creado_por, actualizado)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'bandeja', ?, ?, ?)`)
      .bind(id, c.fecha, c.concepto, c.tipo, c.monto, c.quien, c.debe, c.pendiente, c.nota, c.va_con, foto ? 1 : 0, ahora, quien, ahora),
      cambio(id, 'creado', c.pendiente ? 'Solo foto: falta completarlo' : `${c.concepto} · $${c.monto}`)];
    if (foto) st.push(env.DB.prepare('INSERT INTO gasto_fotos (gasto_id, datos, bytes, creado) VALUES (?, ?, ?, ?)').bind(id, foto, Math.round(foto.length * 0.75), ahora));
    await env.DB.batch(st);
    return json({ ok: true, id, gastos: await listarGastos(env) }, 200, cors);
  }

  if (p.accion === 'actualizar') {
    const g = await existe(p.id);
    if (!g) return mal('no existe');
    const [c, err] = camposGasto(p.campos || {}, true);
    if (err) return mal(err);
    const fin = Object.assign({}, g, c);
    if (!fin.pendiente && !(fin.monto > 0)) return mal('falta el monto');
    const k = Object.keys(c);
    if (!k.length) return lista();
    await env.DB.batch([
      env.DB.prepare(`UPDATE gastos SET ${k.map(x => x + ' = ?').join(', ')}, actualizado = ? WHERE id = ?`).bind(...k.map(x => c[x]), ahora, g.id),
      cambio(g.id, 'actualizado', txt(p.nota, 200) || k.join(', ')),
    ]);
    return lista();
  }

  if (p.accion === 'borrar' || p.accion === 'restaurar') {
    const g = await existe(p.id);
    if (!g) return mal('no existe');
    const b = p.accion === 'borrar' ? 1 : 0;
    await env.DB.batch([env.DB.prepare('UPDATE gastos SET borrado = ?, actualizado = ? WHERE id = ?').bind(b, ahora, g.id), cambio(g.id, p.accion, '')]);
    return lista();
  }

  if (p.accion === 'tope') {          // tope semanal de comidas; 0 = sin tope
    const t = Math.round(Number(p.tope));
    if (!(t >= 0 && t <= 10000000)) return mal('tope');
    await env.DB.prepare('INSERT INTO gastos_config (clave, valor, actualizado, quien) VALUES (?, ?, ?, ?) ON CONFLICT(clave) DO UPDATE SET valor = excluded.valor, actualizado = excluded.actualizado, quien = excluded.quien')
      .bind('tope_comidas_semana', String(t), ahora, quien).run();
    return lista();
  }

  if (p.accion === 'foto') {
    const f = await env.DB.prepare('SELECT datos FROM gasto_fotos WHERE gasto_id = ?').bind(String(p.id || '')).first();
    return f ? json({ ok: true, foto: f.datos }, 200, cors) : mal('sin foto');
  }

  if (p.accion === 'subirFoto') {
    const g = await existe(p.id);
    if (!g) return mal('no existe');
    if (!fotoOk(p.foto)) return mal('foto');
    await env.DB.batch([
      env.DB.prepare('INSERT INTO gasto_fotos (gasto_id, datos, bytes, creado) VALUES (?, ?, ?, ?) ON CONFLICT(gasto_id) DO UPDATE SET datos = excluded.datos, bytes = excluded.bytes, creado = excluded.creado')
        .bind(g.id, p.foto, Math.round(p.foto.length * 0.75), ahora),
      env.DB.prepare('UPDATE gastos SET foto = 1, drive = NULL, actualizado = ? WHERE id = ?').bind(ahora, g.id),
      cambio(g.id, 'foto', 'Subió la foto de la boleta'),
    ]);
    return lista();
  }

  if (p.accion === 'marcarDrive') {   // gastos.py, después de copiar la foto a Drive
    const g = await existe(p.id);
    if (!g) return mal('no existe');
    await env.DB.prepare('UPDATE gastos SET drive = ? WHERE id = ?').bind(txt(p.ruta, 300) || null, g.id).run();
    return json({ ok: true }, 200, cors);
  }

  if (p.accion === 'importar') {      // gastos viejos de la hoja GASTOS del maestro (gastos.py). No repite: llave = fecha|concepto|monto|n
    const filas = Array.isArray(p.filas) ? p.filas : [];
    if (!filas.length || filas.length > 3000) return mal('filas');
    const ult = await env.DB.prepare("SELECT id FROM gastos WHERE id LIKE 'GA-%' ORDER BY id DESC LIMIT 1").first();
    let n = ult ? parseInt(ult.id.slice(3), 10) : 0;
    const st = [];
    for (const f of filas) {
      const [c, err] = camposGasto(Object.assign({ debe: 0, pendiente: 0 }, f), false, QUIENES_G.concat('Sin dato'));
      if (err) return mal('fila ' + (st.length + 1) + ': ' + err);
      const llave = txt(f.llave, 200);
      if (!llave) return mal('falta la llave');
      const id = 'GA-' + String(++n).padStart(5, '0');
      st.push(env.DB.prepare(`INSERT OR IGNORE INTO gastos (id, fecha, concepto, tipo, monto, quien, debe, pendiente, nota, origen, llave, creado, creado_por, actualizado)
          VALUES (?, ?, ?, ?, ?, ?, 0, 0, ?, 'maestro', ?, ?, ?, ?)`).bind(id, c.fecha, c.concepto, c.tipo, c.monto, c.quien, c.nota, llave, ahora, quien, ahora));
    }
    const r = await env.DB.batch(st);
    return json({ ok: true, nuevas: r.reduce((a, x) => a + ((x.meta && x.meta.changes) || 0), 0) }, 200, cors);
  }
  return mal('acción desconocida');
}

async function configGastos(env) {
  const { results } = await env.DB.prepare('SELECT clave, valor, actualizado, quien FROM gastos_config').all();
  const c = {};
  results.forEach(r => { c[r.clave] = { valor: r.valor, actualizado: r.actualizado, quien: r.quien }; });
  return { tope_comidas_semana: c.tope_comidas_semana ? Number(c.tope_comidas_semana.valor) : 0, tope_por: c.tope_comidas_semana ? c.tope_comidas_semana.quien + ' · ' + c.tope_comidas_semana.actualizado : '' };
}

async function listarGastos(env) {
  const { results } = await env.DB.prepare(`SELECT id, fecha, concepto, tipo, monto, quien, debe, devuelto_el, pendiente, nota, va_con, foto, drive, origen, creado_por
      FROM gastos WHERE borrado = 0 ORDER BY fecha DESC, id DESC LIMIT 5000`).all();
  return results;
}

/* ---------- Solicitudes «a pedido» (25-dic-2026): landing de mascota y de escudo/logo + bandeja/a-pedido.html ----------
   La página la guarda al tocar «Seguir» en «Tus datos», aunque la persona no llegue a WhatsApp. NADIE le escribe solo al cliente: ni este
   Worker ni el cron. El aviso se calcula al listar (seguimientoAP, js/plazos.js) y escribirle es siempre una acción de Javi o Caro. */
const ESTADOS_S = { nueva: 'Nueva', escribio: 'Escribió', factible: 'Factible', abono: 'Abonó', disenos: 'Diseños enviados', eligio: 'Eligió', pago: 'Pagó', perdida: 'Perdida' };
const CUANDO_S = { 'sin-apuro': 0, '2-semanas': 14, '1-mes': 30, fecha: 0 };   // días corridos desde que la pidió
const DIAS_S = ['diseno', 'armado', 'margen'];
let tablasSolicitudes = false;

async function crearTablasSolicitudes(env) {
  if (tablasSolicitudes) return;
  await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS solicitudes (
      id TEXT PRIMARY KEY, llave TEXT NOT NULL UNIQUE, creado TEXT NOT NULL, tipo TEXT NOT NULL, que TEXT NOT NULL, especie TEXT,
      cantidad INTEGER NOT NULL DEFAULT 1, mascotas TEXT, es_regalo INTEGER NOT NULL DEFAULT 0, para_quien TEXT, para_cuando TEXT, fecha TEXT, nombre TEXT NOT NULL, telefono TEXT NOT NULL,
      region TEXT, comuna TEXT, origen TEXT, estado TEXT NOT NULL DEFAULT 'nueva', nota TEXT, avisado TEXT, actualizado TEXT NOT NULL)`),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS solicitudes_creado ON solicitudes(creado)'),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS solicitud_cambios (id INTEGER PRIMARY KEY AUTOINCREMENT, solicitud_id TEXT NOT NULL, cuando TEXT NOT NULL,
      quien TEXT, accion TEXT NOT NULL, detalle TEXT)`),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS solicitud_cambios_sol ON solicitud_cambios(solicitud_id)'),
    env.DB.prepare("INSERT OR IGNORE INTO config (k, v) VALUES ('ap_n', '0'), ('ap_diseno', '1'), ('ap_armado', ''), ('ap_margen', '')"),
  ]);
  tablasSolicitudes = true;
}
const cambioSol = (env, id, quien, accion, detalle) => env.DB.prepare('INSERT INTO solicitud_cambios (solicitud_id, cuando, quien, accion, detalle) VALUES (?, ?, ?, ?, ?)')
  .bind(id, ahoraChile(), quien, accion, txt(detalle, 300));
/** 'AAAA-MM-DD' que existe de verdad (no 2027-02-31). */
const fechaReal = f => FECHA_C.test(String(f)) && !isNaN(new Date(f + 'T12:00:00Z')) && new Date(f + 'T12:00:00Z').toISOString().slice(0, 10) === f;

async function crearSolicitud(req, env, cors) {
  const mal = e => json({ ok: false, error: e }, 400, cors);
  const cuerpo = await req.text();
  if (cuerpo.length > 4000) return json({ ok: false, error: 'muy grande' }, 413, cors);
  let p; try { p = JSON.parse(cuerpo); } catch (e) { return mal('formato'); }
  if (!p || p.tipo !== 'solicitud' || !['mascota', 'logo'].includes(p.rama)) return mal('tipo');
  if (!/^[a-f0-9]{32}$/.test(String(p.llave))) return mal('llave');
  const k = p.cliente || {}, tel = txt(k.tel, 30);
  if (!txt(p.que) || !txt(k.nombre) || tel.replace(/\D/g, '').length < 8 || !txt(k.region) || !txt(k.comuna)) return mal('faltan datos');
  const cuando = Object.prototype.hasOwnProperty.call(CUANDO_S, p.paraCuando) ? p.paraCuando : null;
  // Varias mascotas (máx. 4): la primera es la de «que»; las demás pueden venir sin nombre.
  const varias = p.rama === 'mascota' && Array.isArray(p.mascotas) ? p.mascotas.slice(0, 4).map(m => ({ nombre: txt(m && m.nombre, 40), tipo: m && ['Perro', 'Gato', 'Otro'].includes(m.tipo) ? m.tipo : '' })) : [];
  const c = { tipo: p.rama, que: txt(p.que, 60), especie: txt(p.especie, 20) || null, cantidad: Math.max(1, varias.length), mascotas: varias.length > 1 ? JSON.stringify(varias) : null, es_regalo: p.esRegalo ? 1 : 0, para_quien: (p.esRegalo && txt(p.paraQuien, 60)) || null,
    para_cuando: cuando, fecha: cuando === 'fecha' && fechaReal(p.fecha) ? p.fecha : null, nombre: txt(k.nombre, 80), telefono: tel, region: txt(k.region, 60), comuna: txt(k.comuna, 80) };
  const col = Object.keys(c), ahora = ahoraChile();

  const n = await contarConsulta(env, req, 'sol');   // freno: 20 por hora por conexión, 300 en total
  if (n.mio > 20 || n.todos > 300) return json({ ok: false, error: 'demasiados' }, 429, cors);
  await crearTablasSolicitudes(env);
  const buscar = () => env.DB.prepare('SELECT * FROM solicitudes WHERE llave = ?').bind(p.llave).first();
  let ya = await buscar();
  if (!ya) {
    const r = await env.DB.prepare("UPDATE config SET v = CAST(CAST(v AS INTEGER) + 1 AS TEXT) WHERE k = 'ap_n' RETURNING v").first();
    const id = 'AP-' + String(Number(r && r.v)).padStart(4, '0');
    if (!/^AP-\d{4,}$/.test(id) || id === 'AP-0000') return json({ ok: false, error: 'interno' }, 500, cors);
    const x = await env.DB.prepare(`INSERT OR IGNORE INTO solicitudes (id, llave, creado, actualizado, origen, ${col.join(', ')}) VALUES (?, ?, ?, ?, ?, ${col.map(() => '?').join(', ')})`)
      .bind(id, p.llave, ahora, ahora, txt(p.origen, 30) || null, ...col.map(a => c[a])).run();
    if (x.meta && x.meta.changes) { await cambioSol(env, id, 'cliente', 'recibida', c.que).run(); return json({ ok: true, id }, 200, cors); }
    ya = await buscar();   // la misma llegó dos veces al mismo tiempo
    if (!ya) return json({ ok: false, error: 'interno' }, 500, cors);
  }
  // Misma llave: un reenvío, o volvió atrás y corrigió algo. Solo se corrige mientras nadie del equipo la haya movido.
  const cambio = col.filter(a => ya[a] !== c[a]);
  if (cambio.length && ya.estado === 'nueva') await env.DB.batch([
    env.DB.prepare(`UPDATE solicitudes SET ${cambio.map(a => a + ' = ?').join(', ')}, actualizado = ? WHERE id = ?`).bind(...cambio.map(a => c[a]), ahora, ya.id),
    cambioSol(env, ya.id, 'cliente', 'corregida', cambio.join(', ')),
  ]);
  return json({ ok: true, id: ya.id, repetida: true }, 200, cors);
}

async function solicitudes(req, env, cors) {
  const cuerpo = await req.text();
  if (cuerpo.length > 5000) return json({ ok: false, error: 'muy grande' }, 413, cors);
  let p; try { p = JSON.parse(cuerpo); } catch (e) { return json({ ok: false, error: 'formato' }, 400, cors); }
  if (!(await claveOk(p && p.clave, env))) { await new Promise(r => setTimeout(r, 800)); return json({ ok: false, error: 'Clave incorrecta' }, 401, cors); }
  await crearTablasSolicitudes(env);
  const quien = QUIENES_G.includes(p.quien) ? p.quien : 'equipo', ahora = ahoraChile();
  const mal = e => json({ ok: false, error: e }, 400, cors);
  const lista = async () => json(Object.assign({ ok: true }, await listarSolicitudes(env)), 200, cors);

  if (p.accion === 'listar') return lista();
  if (p.accion === 'config') {          // días hábiles; vacío = pendiente
    const d = p.dias || {}, st = [];
    for (const x of DIAS_S) {
      if (!Object.prototype.hasOwnProperty.call(d, x)) continue;
      const v = d[x] === '' || d[x] === null ? '' : Number(d[x]);
      if (v !== '' && !(Number.isInteger(v) && v >= 0 && v <= 60)) return mal('días de ' + x);
      st.push(env.DB.prepare('INSERT INTO config (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v').bind('ap_' + x, String(v)));
    }
    if (st.length) await env.DB.batch(st);
    return lista();
  }

  const s = await env.DB.prepare('SELECT id, estado FROM solicitudes WHERE id = ?').bind(String(p.id || '')).first();
  if (!s) return json({ ok: false, error: 'no existe' }, 404, cors);
  let set = '', val = null, detalle = '';
  if (p.accion === 'estado') {
    if (!Object.prototype.hasOwnProperty.call(ESTADOS_S, p.estado)) return mal('estado');
    set = 'estado'; val = p.estado; detalle = `${ESTADOS_S[s.estado] || s.estado} → ${ESTADOS_S[p.estado]}`;
  } else if (p.accion === 'nota') { set = 'nota'; val = txt(p.nota, 500) || null; detalle = val || 'nota borrada';
  } else if (p.accion === 'avisado') { set = 'avisado'; val = p.si === false ? null : ahora; detalle = val ? 'Le escribió por su fecha' : 'Quitó la marca de avisado';
  } else return mal('acción desconocida');
  await env.DB.batch([env.DB.prepare(`UPDATE solicitudes SET ${set} = ?, actualizado = ? WHERE id = ?`).bind(val, ahora, s.id), cambioSol(env, s.id, quien, p.accion, detalle)]);
  return lista();
}

async function listarSolicitudes(env) {
  const { results: cf } = await env.DB.prepare("SELECT k, v FROM config WHERE k IN ('ap_diseno', 'ap_armado', 'ap_margen')").all();
  const config = {}, hoy = ahoraChile().slice(0, 10);
  DIAS_S.forEach(x => { const f = cf.find(y => y.k === 'ap_' + x); config[x] = f && f.v !== '' ? Number(f.v) : null; });
  const { results } = await env.DB.prepare(`SELECT id, creado, tipo, que, especie, cantidad, mascotas, es_regalo, para_quien, para_cuando, fecha, nombre, telefono, region, comuna, origen, estado, nota, avisado
      FROM solicitudes ORDER BY creado DESC LIMIT 2000`).all();
  const { results: ca } = await env.DB.prepare('SELECT solicitud_id, cuando, quien, detalle FROM solicitud_cambios ORDER BY id DESC LIMIT 8000').all();
  const h = {};
  ca.forEach(x => { (h[x.solicitud_id] = h[x.solicitud_id] || []).push([x.cuando, x.quien || '', x.detalle || '']); });
  // «En unas 2 semanas» / «En un mes»: fecha aproximada contada desde el día en que la pidió.
  return { config, hoy, solicitudes: results.map(s => {
    const mas = CUANDO_S[s.para_cuando] || 0, fecha = s.fecha || (mas ? masDiasISO(s.creado.slice(0, 10), mas) : '');
    return Object.assign(s, { para: fecha, aprox: !s.fecha && !!mas, seg: seguimientoAP(Object.assign({ fecha, region: s.region, hoy }, config)), hist: h[s.id] || [] });
  }) };
}

/* ---------- Proyectos (29-dic-2026): tablero de proyectos del negocio, bandeja/proyectos.html ----------
   Todo pide la clave de la bandeja. Aquí no hay datos del negocio: proyectos, tareas y el «tablero» (objetivo, focos, cadena de
   la restricción, números) viven en D1. La carga inicial la hace estrategia-ia/cargar_proyectos.py del repo privado (accion «cargar»:
   sin «pisar» solo agrega lo que falta, para no borrar lo que Javi o Caro editaron en la página).
   Un proyecto: columnas area · fase (1 a 6) · estado + «datos» (JSON con los textos de CAMPOS_P). «movido» = último movimiento
   (fecha, o texto libre en lo cargado al inicio). «espera_desde» = desde cuándo espera una decisión (para la regla de los 7 días). */
const EST_P = { foco: 'Foco', decide: 'Espera una decisión', avanza: 'Avanza', pausa: 'En pausa', cerrar: 'Listo para cerrar', fuera: 'Fuera de Aureo' };
const FASES_P = ['Idea', 'Plan', 'Construcción', 'Primer resultado', 'Medir y ajustar', 'Cerrado'];
const CAMPOS_P = { n: ['Nombre', 120], o: ['Objetivo', 300], pr: ['Primer resultado', 300], m: ['Cómo se mide', 300], eq: ['Quiénes trabajan', 200],
  r: ['Responsable', 30], pel: ['Tiene la pelota', 30], prox: ['Próximo paso', 400] };
const QUIENES_P = ['Javi', 'Caro', 'Claude'], DE_TAREA_P = ['Javier', 'Caro', 'Javier y Caro', 'Claude'], RES_P = { si: 'Sí', no: 'No', fuera: 'Cerrado o eliminado' };
const COLORES_P = ['agua', 'rosa', 'oro', 'azul', 'verde', 'uva'];
/* Días en que reparte cada courier, de lunes a domingo: 1 = todo el día, .5 = hasta mediodía, 0 = no reparte. Se cambia en el calendario. */
const REPARTO_P = { Paket: [1, 1, 1, 1, 1, 0, 0], Blue: [1, 1, 1, 1, 1, 0.5, 0] };
const parrafo = (v, n) => String(v == null ? '' : v).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ').trim().slice(0, n);
const enListaP = (e, d) => !!d.prox && (e === 'decide' || (e === 'avanza' && d.pel !== 'Claude'));   // próximos pasos que se ven como tarea
const tiene = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const entero = (v, min, max) => { const x = Number(v); return Number.isInteger(x) && x >= min && x <= max ? x : null; };
let tablasProyectos = false;

async function crearTablasProyectos(env) {
  if (tablasProyectos) return;
  await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS proyectos (id TEXT PRIMARY KEY, orden INTEGER NOT NULL DEFAULT 0, area INTEGER NOT NULL DEFAULT 0, fase INTEGER NOT NULL DEFAULT 1,
      estado TEXT NOT NULL DEFAULT 'decide', datos TEXT NOT NULL DEFAULT '{}', movido TEXT, espera_desde TEXT, borrado INTEGER NOT NULL DEFAULT 0, creado TEXT NOT NULL, actualizado TEXT NOT NULL)`),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS proyecto_cambios (id INTEGER PRIMARY KEY AUTOINCREMENT, proyecto_id TEXT NOT NULL, cuando TEXT NOT NULL, quien TEXT, detalle TEXT)'),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS proyecto_cambios_pr ON proyecto_cambios(proyecto_id)'),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS proyecto_tareas (id INTEGER PRIMARY KEY AUTOINCREMENT, texto TEXT NOT NULL, de TEXT NOT NULL, nota TEXT, hecha TEXT,
      borrada INTEGER NOT NULL DEFAULT 0, creado TEXT NOT NULL, creado_por TEXT)`),
    /* Cómo terminó cada tarea, próximo paso o proyecto: res (si · no · fuera), observación y quién. «antes» = cómo estaba, para deshacer. */
    env.DB.prepare('CREATE TABLE IF NOT EXISTS proyecto_resultados (tarea_id INTEGER PRIMARY KEY, res TEXT NOT NULL, obs TEXT, quien TEXT, cuando TEXT NOT NULL, proyecto_id TEXT, tipo TEXT, antes TEXT)'),
    /* k = 't5' (tarea) o 'PR-07' (próximo paso): su número fijo, la fecha, quién la está haciendo y la descripción del paso. */
    env.DB.prepare('CREATE TABLE IF NOT EXISTS proyecto_fichas (k TEXT PRIMARY KEY, n INTEGER UNIQUE, fecha TEXT, haciendo TEXT, descripcion TEXT)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS proyecto_temporadas (id INTEGER PRIMARY KEY AUTOINCREMENT, nombre TEXT NOT NULL, desde TEXT NOT NULL, hasta TEXT NOT NULL, color TEXT NOT NULL, borrada INTEGER NOT NULL DEFAULT 0)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS proyecto_sinc (llave TEXT PRIMARY KEY, cuando TEXT NOT NULL, proyecto_id TEXT)'),
  ]);
  tablasProyectos = true;
}

async function proyectos(req, env, cors) {
  const cuerpo = await req.text();
  if (cuerpo.length > 150000) return json({ ok: false, error: 'muy grande' }, 413, cors);
  let p; try { p = JSON.parse(cuerpo); } catch (e) { return json({ ok: false, error: 'formato' }, 400, cors); }
  if (!(await claveOk(p && p.clave, env))) { await new Promise(r => setTimeout(r, 800)); return json({ ok: false, error: 'Clave incorrecta' }, 401, cors); }
  if (p.accion !== 'cargar' && p.accion !== 'sinc' && cuerpo.length > 8000) return json({ ok: false, error: 'muy grande' }, 413, cors);
  await crearTablasProyectos(env);
  const quien = QUIENES_P.includes(p.quien) ? p.quien : 'equipo', ahora = ahoraChile(), hoy = ahora.slice(0, 10);
  const mal = e => json({ ok: false, error: e }, 400, cors);
  const lista = async () => json(Object.assign({ ok: true }, await listarProyectos(env)), 200, cors);
  const cambio = (id, detalle) => env.DB.prepare('INSERT INTO proyecto_cambios (proyecto_id, cuando, quien, detalle) VALUES (?, ?, ?, ?)').bind(id, ahora, quien, txt(detalle, 900));
  const textos = x => { const d = {}; for (const k of Object.keys(CAMPOS_P)) d[k] = txt(x[k], CAMPOS_P[k][1]); return d; };

  /* Cambios de un proyecto → sentencias listas para el batch (o error). «origen» dice en el historial de dónde vino (PROGRESS). */
  const stGuardar = (f, c, origen, nota) => {
    const set = [], val = [], det = [];
    let datos = {}; try { datos = JSON.parse(f.datos) || {}; } catch (e) { }
    for (const k of Object.keys(CAMPOS_P)) {
      if (!tiene(c, k)) continue;
      const v = txt(c[k], CAMPOS_P[k][1]);
      if (k === 'n' && !v) return { error: 'el nombre no puede quedar vacío' };
      if (v !== (datos[k] || '')) { datos[k] = v; det.push(CAMPOS_P[k][0] + ': ' + (v || '(vacío)')); }
    }
    if (tiene(c, 'f')) {
      const v = entero(c.f, 1, 6);
      if (!v) return { error: 'fase' };
      if (v !== f.fase) { set.push('fase = ?'); val.push(v); det.push(`Fase: ${FASES_P[f.fase - 1]} → ${FASES_P[v - 1]}`); }
    }
    if (tiene(c, 'e')) {
      if (!tiene(EST_P, c.e)) return { error: 'estado' };
      if (c.e !== f.estado) { set.push('estado = ?', 'espera_desde = ?'); val.push(c.e, c.e === 'decide' ? hoy : null); det.push(`Estado: ${EST_P[f.estado] || f.estado} → ${EST_P[c.e]}`); }
    }
    if (tiene(c, 'a')) {
      const v = entero(c.a, 0, 30);
      if (v === null) return { error: 'área' };
      if (v !== f.area) { set.push('area = ?'); val.push(v); det.push('Cambió de área'); }
    }
    if (nota) det.push('Nota: ' + nota);
    if (!det.length) return { st: [] };
    return { st: [
      env.DB.prepare(`UPDATE proyectos SET datos = ?, movido = ?, actualizado = ?${set.map(x => ', ' + x).join('')} WHERE id = ?`).bind(JSON.stringify(datos), hoy, ahora, ...val, f.id),
      cambio(f.id, (origen || '') + det.join(' · ')),
    ] };
  };

  if (p.accion === 'listar') return lista();

  /* Lo que los hilos anotan en PROGRESS (líneas «Tablero:»), mandado por estrategia-ia/sincronizar_tablero.py del repo privado.
     Cada línea trae su llave (huella del texto): la que ya se aplicó no se repite, así no pisa lo que después editen Javi o Caro. */
  if (p.accion === 'sinc') {
    const res = { aplicadas: 0, repetidas: 0, errores: [] };
    for (const x of (Array.isArray(p.lineas) ? p.lineas.slice(0, 40) : [])) {
      const llave = String((x && x.llave) || '');
      if (!/^[a-f0-9]{40}$/.test(llave)) { res.errores.push('llave'); continue; }
      if (await env.DB.prepare('SELECT 1 AS s FROM proyecto_sinc WHERE llave = ?').bind(llave).first()) { res.repetidas++; continue; }
      const marca = id => env.DB.prepare('INSERT OR IGNORE INTO proyecto_sinc (llave, cuando, proyecto_id) VALUES (?, ?, ?)').bind(llave, ahora, id);
      const c = x.cambios && typeof x.cambios === 'object' ? x.cambios : {}, nota = txt(x.nota, 600);
      if (x.nuevo) {
        const d = textos(Object.assign({}, c, { n: x.nuevo }));
        if (!d.n) { res.errores.push('proyecto nuevo sin nombre'); continue; }
        d.prox = d.prox || 'Definir objetivo, responsable, primer resultado y cómo se mide';
        const { n } = await env.DB.prepare("SELECT COALESCE(MAX(CAST(SUBSTR(id, 4) AS INTEGER)), 0) + 1 AS n FROM proyectos").first();
        const id = 'PR-' + String(n).padStart(2, '0');
        const est = tiene(EST_P, c.e) && c.e !== 'foco' ? c.e : 'decide';
        await env.DB.batch([
          env.DB.prepare("INSERT INTO proyectos (id, orden, area, fase, estado, datos, movido, espera_desde, creado, actualizado) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
            .bind(id, n, entero(c.a, 0, 30) ?? 0, entero(c.f, 1, 6) ?? 1, est, JSON.stringify(d), hoy, est === 'decide' ? hoy : null, ahora, ahora),
          cambio(id, 'PROGRESS · Proyecto creado' + (nota ? ' · Nota: ' + nota : '')), marca(id),
        ]);
        res.aplicadas++; continue;
      }
      const f = await env.DB.prepare('SELECT id, area, fase, estado, datos FROM proyectos WHERE id = ? AND borrado = 0').bind(String(x.id || '')).first();
      if (!f) { res.errores.push('no existe ' + txt(x.id, 12)); continue; }
      const g = stGuardar(f, c, 'PROGRESS · ', nota);
      if (g.error) { res.errores.push(f.id + ': ' + g.error); continue; }
      await env.DB.batch(g.st.concat([marca(f.id)]));
      res.aplicadas++;
    }
    return json(Object.assign({ ok: true, sinc: res }, await listarProyectos(env)), 200, cors);
  }

  if (p.accion === 'cargar') {
    const st = [];
    if (p.tablero && typeof p.tablero === 'object') {
      const v = JSON.stringify(p.tablero);
      if (v.length > 40000) return mal('tablero muy grande');
      st.push(env.DB.prepare("INSERT INTO config (k, v) VALUES ('proyectos_tablero', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v").bind(v));
    }
    const alChocar = p.pisar ? `DO UPDATE SET orden = excluded.orden, area = excluded.area, fase = excluded.fase, estado = excluded.estado, datos = excluded.datos,
      movido = excluded.movido, espera_desde = excluded.espera_desde, actualizado = excluded.actualizado, borrado = 0` : 'DO NOTHING';
    for (const [i, x] of (Array.isArray(p.proyectos) ? p.proyectos.slice(0, 300) : []).entries()) {
      const id = String((x && x.id) || '');
      if (!/^PR-\d{2,4}$/.test(id) || !txt(x.n)) return mal('proyecto ' + (i + 1));
      const e = tiene(EST_P, x.e) ? x.e : 'decide';
      st.push(env.DB.prepare(`INSERT INTO proyectos (id, orden, area, fase, estado, datos, movido, espera_desde, creado, actualizado) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) ${alChocar}`)
        .bind(id, entero(x.orden, 0, 9999) ?? i, entero(x.a, 0, 30) ?? 0, entero(x.f, 1, 6) ?? 1, e, JSON.stringify(textos(x)), txt(x.u, 12) || hoy,
          e === 'decide' ? (fechaReal(x.dd) ? x.dd : hoy) : null, ahora, ahora));
    }
    for (const t of (Array.isArray(p.tareas) ? p.tareas.slice(0, 60) : [])) {
      const texto = txt(t && t.texto, 200), de = DE_TAREA_P.includes(t && t.de) ? t.de : '';
      if (!texto || !de) return mal('tarea');
      st.push(env.DB.prepare('INSERT INTO proyecto_tareas (texto, de, nota, creado, creado_por) SELECT ?, ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM proyecto_tareas WHERE texto = ? AND de = ?)')
        .bind(texto, de, txt(t.nota, 120) || null, ahora, quien, texto, de));
    }
    if (st.length) await env.DB.batch(st);
    return lista();
  }

  if (p.accion === 'crear') {
    const d = textos(p);
    if (!d.n) return mal('falta el nombre');
    d.prox = d.prox || 'Definir objetivo, responsable, primer resultado y cómo se mide';
    const { n } = await env.DB.prepare("SELECT COALESCE(MAX(CAST(SUBSTR(id, 4) AS INTEGER)), 0) + 1 AS n FROM proyectos").first();
    const id = 'PR-' + String(n).padStart(2, '0');
    await env.DB.batch([
      env.DB.prepare("INSERT INTO proyectos (id, orden, area, fase, estado, datos, movido, espera_desde, creado, actualizado) VALUES (?, ?, ?, 1, 'decide', ?, ?, ?, ?, ?)")
        .bind(id, n, entero(p.a, 0, 30) ?? 0, JSON.stringify(d), hoy, hoy, ahora, ahora),
      cambio(id, 'Proyecto creado como idea'),
    ]);
    return lista();
  }

  if (p.accion === 'tarea') {
    const texto = txt(p.texto, 200);
    if (!texto || !DE_TAREA_P.includes(p.de)) return mal('falta la tarea o de quién es');
    if (p.fecha && !fechaReal(p.fecha)) return mal('fecha');
    await env.DB.batch([env.DB.prepare('INSERT INTO proyecto_tareas (texto, de, nota, creado, creado_por) VALUES (?, ?, ?, ?, ?)').bind(texto, p.de, parrafo(p.nota, 600) || null, ahora, quien),
      env.DB.prepare("INSERT INTO proyecto_fichas (k, fecha) SELECT 't' || MAX(id), ? FROM proyecto_tareas").bind(p.fecha || null)]);
    return lista();
  }
  if (p.accion === 'tareaHecha' || p.accion === 'tareaBorrar') {
    const id = entero(p.id, 1, 1e9);
    if (!id) return mal('tarea');
    await (p.accion === 'tareaBorrar' ? env.DB.prepare('UPDATE proyecto_tareas SET borrada = 1 WHERE id = ?').bind(id)
      : env.DB.prepare('UPDATE proyecto_tareas SET hecha = ? WHERE id = ?').bind(p.si === false ? null : hoy, id)).run();
    return lista();
  }

  /* Descripción y fecha, o «la estoy haciendo», de una tarea ('t5') o del próximo paso de un proyecto ('PR-07'). */
  if (p.accion === 'desc' || p.accion === 'haciendo') {
    const k = String(p.k || ''), t = /^t[1-9]\d{0,8}$/.test(k) ? Number(k.slice(1)) : 0;
    if (!t && !/^PR-\d{2,4}$/.test(k)) return mal('tarea');
    if (!(await (t ? env.DB.prepare('SELECT id FROM proyecto_tareas WHERE id = ? AND borrada = 0 AND hecha IS NULL').bind(t) : env.DB.prepare('SELECT id FROM proyectos WHERE id = ? AND borrado = 0').bind(k)).first())) return mal('esa tarea ya no está pendiente');
    if (p.accion === 'haciendo') {
      await env.DB.prepare('INSERT INTO proyecto_fichas (k, haciendo) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET haciendo = excluded.haciendo').bind(k, p.si ? quien : null).run();
      return lista();
    }
    if (p.fecha && !fechaReal(p.fecha)) return mal('fecha');
    const d = parrafo(p.texto, 600) || null;
    const st = [env.DB.prepare('INSERT INTO proyecto_fichas (k, fecha, descripcion) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET fecha = excluded.fecha, descripcion = excluded.descripcion').bind(k, p.fecha || null, t ? null : d)];
    if (t) st.push(env.DB.prepare('UPDATE proyecto_tareas SET nota = ? WHERE id = ?').bind(d, t));
    await env.DB.batch(st);
    return lista();
  }
  if (p.accion === 'temporada') {
    const n = txt(p.nombre, 60), id = p.id ? entero(p.id, 1, 1e9) : 0;
    if (!n || id === null || !fechaReal(p.desde) || !fechaReal(p.hasta) || p.hasta < p.desde || !COLORES_P.includes(p.color)) return mal('temporada');
    await (id ? env.DB.prepare('UPDATE proyecto_temporadas SET nombre = ?, desde = ?, hasta = ?, color = ? WHERE id = ? AND borrada = 0').bind(n, p.desde, p.hasta, p.color, id)
      : env.DB.prepare('INSERT INTO proyecto_temporadas (nombre, desde, hasta, color) VALUES (?, ?, ?, ?)').bind(n, p.desde, p.hasta, p.color)).run();
    return lista();
  }
  if (p.accion === 'temporadaBorrar') {
    const id = entero(p.id, 1, 1e9);
    if (!id) return mal('temporada');
    await env.DB.prepare('UPDATE proyecto_temporadas SET borrada = 1 WHERE id = ?').bind(id).run();
    return lista();
  }
  if (p.accion === 'reparto') {
    const n = entero(p.n, 1, 7);
    if (!tiene(REPARTO_P, p.cual) || !n || ![0, 0.5, 1].includes(p.v)) return mal('reparto');
    const c = repartoP(((await env.DB.prepare("SELECT v FROM config WHERE k = 'proyectos_reparto'").first()) || {}).v);
    c[p.cual][n - 1] = p.v;
    await env.DB.prepare("INSERT INTO config (k, v) VALUES ('proyectos_reparto', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v").bind(JSON.stringify(c)).run();
    return lista();
  }

  /* Terminar una tarea: se hizo, no se hizo o se elimina, con observación. Queda en Terminadas y se puede deshacer. */
  if (p.accion === 'resolver') {
    const id = entero(p.id, 1, 1e9);
    if (!id || !tiene(RES_P, p.res)) return mal('resultado');
    const t = await env.DB.prepare('SELECT hecha FROM proyecto_tareas WHERE id = ? AND borrada = 0').bind(id).first();
    if (!t) return mal('esa tarea ya no está');
    if (t.hecha) return mal('esa tarea ya estaba terminada');
    await env.DB.batch([env.DB.prepare('UPDATE proyecto_tareas SET hecha = ? WHERE id = ?').bind(hoy, id),
      env.DB.prepare('UPDATE proyecto_fichas SET haciendo = NULL WHERE k = ?').bind('t' + id),
      env.DB.prepare("INSERT OR REPLACE INTO proyecto_resultados (tarea_id, res, obs, quien, cuando, tipo) VALUES (?, ?, ?, ?, ?, 'tarea')").bind(id, p.res, parrafo(p.obs, 400) || null, quien, ahora)]);
    return lista();
  }
  if (p.accion === 'deshacer') {
    const id = entero(p.id, 1, 1e9);
    if (!id) return mal('tarea');
    if (!(await env.DB.prepare('SELECT id FROM proyecto_tareas WHERE id = ? AND borrada = 0 AND hecha IS NOT NULL').bind(id).first())) return mal('esa tarea ya no está terminada');
    const x = await env.DB.prepare('SELECT proyecto_id, tipo, antes FROM proyecto_resultados WHERE tarea_id = ?').bind(id).first();
    const st = [env.DB.prepare('DELETE FROM proyecto_resultados WHERE tarea_id = ?').bind(id)];
    let a = {}; try { a = JSON.parse((x || {}).antes) || {}; } catch (e) { }
    if (x && x.proyecto_id) st.push(env.DB.prepare('UPDATE proyecto_tareas SET borrada = 1 WHERE id = ?').bind(id));
    else st.push(env.DB.prepare('UPDATE proyecto_tareas SET hecha = NULL WHERE id = ?').bind(id));
    if (x && x.tipo === 'proyecto') {
      st.push(env.DB.prepare('UPDATE proyectos SET borrado = 0, fase = ?, movido = ?, actualizado = ? WHERE id = ?').bind(entero(a.f, 1, 6) || 1, hoy, ahora, x.proyecto_id), cambio(x.proyecto_id, 'Deshecho · volvió a la lista'));
    } else if (x && x.proyecto_id) {
      const pr = await env.DB.prepare('SELECT id, area, fase, estado, datos FROM proyectos WHERE id = ? AND borrado = 0').bind(x.proyecto_id).first();
      if (!pr) return mal('el proyecto ya no está en la lista');
      if (JSON.parse(pr.datos).prox) return mal('el proyecto ya tiene otro próximo paso');
      const g = stGuardar(pr, { prox: a.prox, e: a.e }, 'Deshecho · ');
      if (g.error) return mal(g.error);
      st.push(...g.st, env.DB.prepare('UPDATE proyectos SET espera_desde = ? WHERE id = ?').bind(a.dd || null, pr.id),
        env.DB.prepare('DELETE FROM proyecto_fichas WHERE k = ?').bind(pr.id), env.DB.prepare('UPDATE proyecto_fichas SET k = ? WHERE k = ?').bind(pr.id, 't' + id));
    }
    await env.DB.batch(st);
    return lista();
  }

  const f = await env.DB.prepare('SELECT id, area, fase, estado, datos, espera_desde FROM proyectos WHERE id = ? AND borrado = 0').bind(String(p.id || '')).first();
  if (!f) return json({ ok: false, error: 'no existe' }, 404, cors);
  /* Un próximo paso o un proyecto entero terminado queda como tarea hecha. (SELECT MAX(id)…) = la recién creada: el batch es una transacción. */
  const stHecha = (d, texto, nota, tipo, obs, antes) => [
    env.DB.prepare('INSERT INTO proyecto_tareas (texto, de, nota, hecha, creado, creado_por) VALUES (?, ?, ?, ?, ?, ?)').bind(texto, DE_TAREA_P.includes(d.pel) ? d.pel : 'Javier y Caro', nota || null, hoy, ahora, quien),
    env.DB.prepare('INSERT INTO proyecto_resultados (tarea_id, res, obs, quien, cuando, proyecto_id, tipo, antes) SELECT MAX(id), ?, ?, ?, ?, ?, ?, ? FROM proyecto_tareas')
      .bind(p.res, obs || null, quien, ahora, f.id, tipo, JSON.stringify(antes)),
  ];
  if (p.accion === 'resolverPaso' || p.accion === 'resolverProyecto') {
    let d = {}; try { d = JSON.parse(f.datos) || {}; } catch (e) { }
    if (!tiene(RES_P, p.res)) return mal('resultado');
    const obs = parrafo(p.obs, 400);
    /* El proyecto sale de la lista (con su próximo paso) y queda en Terminadas; «Deshacer» lo devuelve igual. */
    if (p.accion === 'resolverProyecto') {
      await env.DB.batch(stHecha(d, d.n, '', 'proyecto', obs, { f: f.fase }).concat([
        env.DB.prepare('UPDATE proyectos SET borrado = 1, fase = ?, movido = ?, actualizado = ? WHERE id = ?').bind(p.res === 'si' ? 6 : f.fase, hoy, ahora, f.id),
        env.DB.prepare('UPDATE proyecto_fichas SET haciendo = NULL WHERE k = ?').bind(f.id),
        cambio(f.id, 'Proyecto terminado: ' + { si: 'listo', no: 'no resultó', fuera: 'eliminado' }[p.res] + (obs ? ' · Nota: ' + obs : ''))]));
      return lista();
    }
    /* Si esperaba una decisión: sí → avanza · no → en pausa · cerrar → listo para cerrar. El proyecto queda sin próximo paso hasta anotar otro. */
    if (!d.prox || d.prox !== txt(p.texto, 400)) return mal('el proyecto cambió: recarga la página');
    const c = { prox: '' }, ficha = await env.DB.prepare('SELECT descripcion FROM proyecto_fichas WHERE k = ?').bind(f.id).first();
    if (f.estado === 'decide') c.e = { si: 'avanza', no: 'pausa', fuera: 'cerrar' }[p.res];
    const g = stGuardar(f, c, `${RES_P[p.res]}: «${d.prox}» · `, obs);
    if (g.error) return mal(g.error);
    await env.DB.batch(stHecha(d, d.prox, d.n + (ficha && ficha.descripcion ? '\n' + ficha.descripcion : ''), 'paso', obs, { e: f.estado, prox: d.prox, dd: f.espera_desde || '' }).concat([
      env.DB.prepare("UPDATE proyecto_fichas SET haciendo = NULL, k = (SELECT 't' || MAX(id) FROM proyecto_tareas) WHERE k = ?").bind(f.id)], g.st));   // el número se queda con lo terminado
    return lista();
  }
  if (p.accion === 'nota') {
    const nota = txt(p.nota, 600);
    if (!nota) return mal('nota vacía');
    await env.DB.batch([env.DB.prepare('UPDATE proyectos SET movido = ?, actualizado = ? WHERE id = ?').bind(hoy, ahora, f.id), cambio(f.id, 'Nota: ' + nota)]);
    return lista();
  }
  if (p.accion === 'borrar') {
    await env.DB.batch([env.DB.prepare('UPDATE proyectos SET borrado = 1, actualizado = ? WHERE id = ?').bind(ahora, f.id), cambio(f.id, 'Quitado del tablero')]);
    return lista();
  }
  if (p.accion !== 'guardar') return mal('acción desconocida');

  const g = stGuardar(f, p.cambios && typeof p.cambios === 'object' ? p.cambios : {});
  if (g.error) return mal(g.error);
  if (g.st.length) await env.DB.batch(g.st);
  return lista();
}

const repartoP = v => { let c = null; try { c = JSON.parse(v); } catch (e) { } return Object.fromEntries(Object.entries(REPARTO_P).map(([k, d]) => [k, c && Array.isArray(c[k]) && c[k].length === 7 ? c[k] : d.slice()])); };

async function listarProyectos(env) {
  const hoy = ahoraChile().slice(0, 10);
  const [pr, ca, ta, cf, te, fi] = await env.DB.batch([
    env.DB.prepare('SELECT id, area, fase, estado, datos, movido, espera_desde FROM proyectos WHERE borrado = 0 ORDER BY orden, id LIMIT 500'),
    env.DB.prepare('SELECT proyecto_id, cuando, quien, detalle FROM proyecto_cambios ORDER BY id DESC LIMIT 4000'),
    env.DB.prepare(`SELECT t.id, t.texto, t.de, t.nota, t.hecha, SUBSTR(r.cuando, 12, 5) AS hora, r.res, r.obs, r.quien AS por, r.proyecto_id AS pid, r.tipo, json_extract(r.antes, '$.e') AS era, p.area
      FROM proyecto_tareas t LEFT JOIN proyecto_resultados r ON r.tarea_id = t.id LEFT JOIN proyectos p ON p.id = r.proyecto_id WHERE t.borrada = 0 ORDER BY t.hecha IS NOT NULL, t.id DESC LIMIT 2000`),
    env.DB.prepare("SELECT k, v FROM config WHERE k IN ('proyectos_tablero', 'proyectos_reparto')"),
    env.DB.prepare('SELECT id, nombre AS n, desde AS a, hasta AS b, color AS c FROM proyecto_temporadas WHERE borrada = 0 ORDER BY desde, id'),
    env.DB.prepare('SELECT k, n, fecha, haciendo, descripcion FROM proyecto_fichas'),
  ]);
  const h = {}, conf = {}, tareas = ta.results.reverse();
  ca.results.forEach(x => { (h[x.proyecto_id] = h[x.proyecto_id] || []).push([x.cuando, x.quien || '', x.detalle || '']); });
  cf.results.forEach(x => { conf[x.k] = x.v; });
  let tablero = {}; try { tablero = JSON.parse(conf.proyectos_tablero || '{}') || {}; } catch (e) { }
  const lista = pr.results.map(x => {
    let d = {}; try { d = JSON.parse(x.datos) || {}; } catch (e) { }
    return Object.assign(d, { id: x.id, a: x.area, f: x.fase, e: x.estado, u: x.movido || '', dd: x.espera_desde || '', hist: (h[x.id] || []).slice(0, 40) });
  });
  /* Número fijo y de corrido («la tarea 7»): lo que aparece por primera vez toma el siguiente. No cambia ni se repite aunque otras terminen. */
  let fichas = fi.results;
  const con = new Set(fichas.filter(x => x.n).map(x => x.k)), pasos = lista.filter(p => enListaP(p.e, p)), orden = e => pasos.filter(p => p.e === e).map(p => p.id).sort();
  const faltan = tareas.filter(t => t.tipo !== 'proyecto').map(t => 't' + t.id).sort((a, b) => a.slice(1) - b.slice(1)).concat(orden('decide'), orden('avanza')).filter(k => !con.has(k));
  if (faltan.length) {
    const r = await env.DB.batch(faltan.slice(0, 80).map(k => env.DB.prepare(`INSERT INTO proyecto_fichas (k, n) VALUES (?, (SELECT COALESCE(MAX(n), 0) + 1 FROM proyecto_fichas))
      ON CONFLICT(k) DO UPDATE SET n = excluded.n WHERE proyecto_fichas.n IS NULL`).bind(k)).concat([env.DB.prepare('SELECT k, n, fecha, haciendo, descripcion FROM proyecto_fichas')]));
    fichas = r[r.length - 1].results;
  }
  const F = Object.fromEntries(fichas.map(x => [x.k, x])), extra = k => { const x = F[k] || {}; return { num: x.n || null, fecha: x.fecha || '', haciendo: x.haciendo || '' }; };
  return { hoy, tablero, temporadas: te.results, reparto: repartoP(conf.proyectos_reparto), tareas: tareas.map(t => Object.assign(t, extra('t' + t.id))),
    proyectos: lista.map(p => Object.assign(p, extra(p.id), { desc: (F[p.id] || {}).descripcion || '' })) };
}
