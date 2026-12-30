-- Base D1 «aureo-pedidos» (W3 · fase 1, 27-nov-2026). Solo estructura: NUNCA datos de clientes en este repo.
CREATE TABLE IF NOT EXISTS pedidos (
  id TEXT PRIMARY KEY,                 -- AU-AAMMDD-NNN, el mismo del WhatsApp y de la bandeja
  recibido TEXT NOT NULL,              -- fecha y hora de Chile, 'AAAA-MM-DD HH:MM:SS'
  estado TEXT NOT NULL DEFAULT 'Pendiente',
  origen TEXT,                         -- web | equipo | rapido
  cliente TEXT, tel TEXT, mail TEXT,
  entrega TEXT, region TEXT, comuna TEXT, dir TEXT,
  envio INTEGER DEFAULT 0, total INTEGER DEFAULT 0,
  pago_declarado TEXT, ingresado_por TEXT, es_regalo INTEGER DEFAULT 0,
  datos TEXT NOT NULL,                 -- el pedido completo tal cual llegó (JSON)
  google TEXT,                         -- fase 2 (4-dic-2026): NULL = falta pasarlo a Google · 'ok' · 'error: …' · 'prueba'
  google_intentos INTEGER DEFAULT 0
);
CREATE INDEX IF NOT EXISTS pedidos_google ON pedidos(google);
CREATE INDEX IF NOT EXISTS pedidos_recibido ON pedidos(recibido);
CREATE INDEX IF NOT EXISTS pedidos_estado ON pedidos(estado);
CREATE TABLE IF NOT EXISTS items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  pedido_id TEXT NOT NULL REFERENCES pedidos(id),
  tipo TEXT NOT NULL,                  -- producto | camisetas | mini
  nombre TEXT, cantidad INTEGER, precio_unit INTEGER, total INTEGER, detalle TEXT
);
CREATE INDEX IF NOT EXISTS items_pedido ON items(pedido_id);
CREATE TABLE IF NOT EXISTS cambios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  pedido_id TEXT NOT NULL,
  cuando TEXT NOT NULL, quien TEXT, accion TEXT NOT NULL, detalle TEXT
);
CREATE INDEX IF NOT EXISTS cambios_pedido ON cambios(pedido_id);
CREATE TABLE IF NOT EXISTS gasto_meta (
  fecha TEXT NOT NULL, campana TEXT NOT NULL,
  gasto INTEGER NOT NULL, gasto_iva INTEGER NOT NULL, mensajes INTEGER DEFAULT 0, actualizado TEXT,
  PRIMARY KEY (fecha, campana)
);

-- Visitas (27-nov-2026): antes en la hoja VISITAS del maestro. Anónimas: sin nombres ni teléfonos.
CREATE TABLE IF NOT EXISTS visitas (id TEXT PRIMARY KEY, visitante TEXT NOT NULL, inicio TEXT NOT NULL, actualizado TEXT NOT NULL, origen TEXT, disp TEXT, entrada TEXT, carga REAL, paso INTEGER DEFAULT 1, vio TEXT, agrego TEXT, of_v TEXT, of_a TEXT, busq TEXT, pedido TEXT, compro TEXT, errores INTEGER DEFAULT 0, fotos TEXT, corte TEXT, dur INTEGER DEFAULT 0);
CREATE INDEX IF NOT EXISTS visitas_inicio ON visitas(inicio);
CREATE TABLE IF NOT EXISTS en_linea (visitante TEXT PRIMARY KEY, pag TEXT, ultimo INTEGER NOT NULL);  -- «ahora mismo»
CREATE TABLE IF NOT EXISTS config (k TEXT PRIMARY KEY, v TEXT NOT NULL);  -- clave_bandeja_sha256 = huella de la clave, nunca la clave

-- Colaboraciones con creadores (1-dic-2026): pestaña «Colaboraciones» de la bandeja. Datos de los creadores solo en D1.
CREATE TABLE IF NOT EXISTS creadores (
  id TEXT PRIMARY KEY,                 -- CR-001…
  cuenta TEXT NOT NULL, red TEXT, seguidores TEXT, equipo TEXT,
  whatsapp TEXT, gmail TEXT, direccion TEXT, notas TEXT,
  creado TEXT NOT NULL, creado_por TEXT
);
CREATE TABLE IF NOT EXISTS colaboraciones (
  id TEXT PRIMARY KEY,                 -- CO-001… (un creador puede tener varias)
  creador_id TEXT NOT NULL REFERENCES creadores(id),
  etapa TEXT NOT NULL DEFAULT 'mira',  -- mira | conversando | porenviar | grabando | publicado | resultado | descartado
  etapa_previa TEXT, proxima_accion TEXT, proxima_fecha TEXT,   -- 'AAAA-MM-DD': con esto sale lo atrasado
  responsable TEXT, producto TEXT, valor INTEGER DEFAULT 0,
  dm_el TEXT, seguimiento TEXT, pedido_id TEXT, recibio TEXT, carpeta INTEGER DEFAULT 0, reel INTEGER DEFAULT 0,
  vistas TEXT, pedidos INTEGER, monto INTEGER, repetir TEXT, motivo TEXT,
  creado TEXT NOT NULL, actualizado TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS colaboraciones_etapa ON colaboraciones(etapa);
CREATE TABLE IF NOT EXISTS colab_cambios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  colab_id TEXT NOT NULL, cuando TEXT NOT NULL, quien TEXT, accion TEXT NOT NULL, detalle TEXT
);
CREATE INDEX IF NOT EXISTS colab_cambios_colab ON colab_cambios(colab_id);

-- Métricas (4-dic-2026): gramos de piezas por color de cada producto vendido (pestaña Métricas de la bandeja).
-- Lo carga kilos_recetas.py (repo Aureo, clientes-pedidos/metricas). Recetas de productos: no hay datos de clientes.
CREATE TABLE IF NOT EXISTS kg_recetas (producto TEXT NOT NULL, color TEXT NOT NULL, hex TEXT, gramos REAL NOT NULL, PRIMARY KEY (producto, color));
CREATE TABLE IF NOT EXISTS kg_sin_receta (producto TEXT PRIMARY KEY, motivo TEXT);

-- Gastos (15-dic-2026): pestaña Gastos de la bandeja (bandeja/gastos.html, POST /api/gastos). El Worker las crea solas la primera vez.
-- Lo que gastan Javi y Caro; nada de pedidos. Fotos de boletas en gasto_fotos (dataURL achicado); gastos.py (repo Aureo) las copia a Drive.
CREATE TABLE IF NOT EXISTS gastos (
  id TEXT PRIMARY KEY,                 -- GA-00001…
  fecha TEXT NOT NULL, concepto TEXT NOT NULL,
  tipo TEXT NOT NULL,                  -- Compra de piezas | Empaque | Envío | Publicidad | Operacional | Comidas | Otros
  monto INTEGER NOT NULL DEFAULT 0,
  quien TEXT NOT NULL,                 -- Javi | Caro (Sin dato = gastos viejos importados del maestro)
  debe INTEGER NOT NULL DEFAULT 0, devuelto_el TEXT,   -- 1 = lo puso de su bolsillo y falta devolvérselo
  pendiente INTEGER NOT NULL DEFAULT 0,                -- 1 = «Solo foto»: Claude lo completa leyendo la boleta
  nota TEXT, va_con TEXT, foto INTEGER NOT NULL DEFAULT 0, drive TEXT,
  origen TEXT NOT NULL DEFAULT 'bandeja', llave TEXT,  -- origen maestro + llave = importado de la hoja GASTOS (no se repite)
  borrado INTEGER NOT NULL DEFAULT 0, creado TEXT NOT NULL, creado_por TEXT, actualizado TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS gastos_fecha ON gastos(fecha);
CREATE UNIQUE INDEX IF NOT EXISTS gastos_llave ON gastos(llave);
CREATE TABLE IF NOT EXISTS gasto_fotos (gasto_id TEXT PRIMARY KEY, datos TEXT NOT NULL, bytes INTEGER, creado TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS gasto_cambios (id INTEGER PRIMARY KEY AUTOINCREMENT, gasto_id TEXT NOT NULL, cuando TEXT NOT NULL, quien TEXT, accion TEXT NOT NULL, detalle TEXT);
CREATE TABLE IF NOT EXISTS gastos_config (clave TEXT PRIMARY KEY, valor TEXT, actualizado TEXT, quien TEXT);   -- tope_comidas_semana (16-dic)

-- Recetario (espejo, 21-dic-2026): copia de solo lectura de los recetarios (POST /api/recetario). La carga espejo.py (repo Aureo,
-- grillas-equipos/_planilla/espejo). Las planillas siguen mandando. Recetas de productos: no hay datos de clientes. El Worker las crea solas.
CREATE TABLE IF NOT EXISTS rec_productos (id TEXT PRIMARY KEY, nombre TEXT NOT NULL, tipo TEXT NOT NULL, clase TEXT NOT NULL, familia TEXT, grilla TEXT, total INTEGER DEFAULT 0, gancho TEXT, precio INTEGER DEFAULT 0, lanzamiento INTEGER DEFAULT 0, origen TEXT);
CREATE TABLE IF NOT EXISTS rec_lineas (producto TEXT NOT NULL, variante TEXT NOT NULL, color TEXT NOT NULL, p1 INTEGER DEFAULT 0, p2 INTEGER DEFAULT 0, p3 INTEGER DEFAULT 0, PRIMARY KEY (producto, variante, color));
CREATE TABLE IF NOT EXISTS rec_colores (codigo TEXT PRIMARY KEY, nombre TEXT NOT NULL, hex TEXT);
CREATE TABLE IF NOT EXISTS rec_pesos (color TEXT NOT NULL, proveedor TEXT NOT NULL, tamano INTEGER NOT NULL, piezas_100g REAL NOT NULL, precio_100g INTEGER DEFAULT 0, PRIMARY KEY (color, proveedor, tamano));

-- Espejo del maestro (25-dic-2026, POST /api/espejo): tablas «ventas» (una fila por producto) y «bandeja» (cada pedido de PEDIDOS WEB).
-- Las crea el Worker; sus columnas están en ESPEJO (api/worker.js). Ni la web ni la bandeja las leen todavía.

-- Solicitudes «a pedido» (25-dic-2026): mascota o escudo/logo. Las crea la landing (POST /api/solicitud) y las sigue el equipo en
-- bandeja/a-pedido.html (POST /api/solicitudes). El Worker crea las tablas solo la primera vez. Nombres y teléfonos SOLO en D1.
-- Días para calcular el aviso, en config: ap_diseno (parte en 1), ap_armado y ap_margen (vacíos = falta configurar).
CREATE TABLE IF NOT EXISTS solicitudes (
  id TEXT PRIMARY KEY,                 -- AP-0001… (contador ap_n en config; puede haber saltos)
  llave TEXT NOT NULL UNIQUE,          -- la pone la página: la misma llave = la misma solicitud
  creado TEXT NOT NULL,
  tipo TEXT NOT NULL,                  -- mascota | logo
  que TEXT NOT NULL,                   -- nombre de la mascota o del club
  especie TEXT,                        -- Perro | Gato | Club | Empresa…
  cantidad INTEGER NOT NULL DEFAULT 1, -- cuántas mascotas (1 a 4)
  mascotas TEXT,                       -- con 2 o más: JSON [{nombre, tipo}], la primera es la de «que»
  es_regalo INTEGER NOT NULL DEFAULT 0, para_quien TEXT,
  para_cuando TEXT,                    -- sin-apuro | 2-semanas | 1-mes | fecha | vacío
  fecha TEXT,                          -- 'AAAA-MM-DD' solo si eligió «Tengo fecha»
  nombre TEXT NOT NULL, telefono TEXT NOT NULL, region TEXT, comuna TEXT, origen TEXT,
  estado TEXT NOT NULL DEFAULT 'nueva',  -- nueva | escribio | factible | abono | disenos | eligio | pago | perdida
  nota TEXT, avisado TEXT,             -- avisado = cuándo el equipo le escribió por su fecha
  actualizado TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS solicitudes_creado ON solicitudes(creado);
CREATE TABLE IF NOT EXISTS solicitud_cambios (id INTEGER PRIMARY KEY AUTOINCREMENT, solicitud_id TEXT NOT NULL, cuando TEXT NOT NULL, quien TEXT, accion TEXT NOT NULL, detalle TEXT);
CREATE INDEX IF NOT EXISTS solicitud_cambios_sol ON solicitud_cambios(solicitud_id);

-- Tablero de proyectos del negocio (29-dic-2026), bandeja/proyectos.html → /api/proyectos. Las crea el Worker la primera vez que se usa.
-- El «tablero» (objetivo, focos, cadena de la restricción, números) va como JSON en config, k = 'proyectos_tablero'.
CREATE TABLE IF NOT EXISTS proyectos (
  id TEXT PRIMARY KEY,                 -- PR-01, PR-02…
  orden INTEGER NOT NULL DEFAULT 0, area INTEGER NOT NULL DEFAULT 0,   -- área = posición en tablero.areas
  fase INTEGER NOT NULL DEFAULT 1,     -- 1 Idea · 2 Plan · 3 Construcción · 4 Primer resultado · 5 Medir y ajustar · 6 Cerrado
  estado TEXT NOT NULL DEFAULT 'decide', -- foco | decide | avanza | pausa | cerrar | fuera
  datos TEXT NOT NULL DEFAULT '{}',    -- JSON: n nombre, o objetivo, pr primer resultado, m cómo se mide, eq quiénes, r responsable, pel quién tiene la pelota, prox próximo paso
  movido TEXT, espera_desde TEXT,      -- último movimiento · desde cuándo espera una decisión ('AAAA-MM-DD')
  borrado INTEGER NOT NULL DEFAULT 0, creado TEXT NOT NULL, actualizado TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS proyecto_cambios (id INTEGER PRIMARY KEY AUTOINCREMENT, proyecto_id TEXT NOT NULL, cuando TEXT NOT NULL, quien TEXT, detalle TEXT);
CREATE INDEX IF NOT EXISTS proyecto_cambios_pr ON proyecto_cambios(proyecto_id);
CREATE TABLE IF NOT EXISTS proyecto_tareas (id INTEGER PRIMARY KEY AUTOINCREMENT, texto TEXT NOT NULL, de TEXT NOT NULL, nota TEXT, hecha TEXT, borrada INTEGER NOT NULL DEFAULT 0, creado TEXT NOT NULL, creado_por TEXT);
-- Líneas «Tablero:» de PROGRESS ya aplicadas (acción sinc): la huella de cada una, para no repetirlas.
CREATE TABLE IF NOT EXISTS proyecto_sinc (llave TEXT PRIMARY KEY, cuando TEXT NOT NULL, proyecto_id TEXT);
-- Dashboard (30-dic-2026): cómo terminó cada tarea, paso o proyecto («antes» = cómo estaba, para deshacer); número fijo, fecha y «en curso» de cada tarea
-- (k = 't5' tarea · 'PR-07' próximo paso); y temporadas del calendario. Los días de reparto van en config, k = 'proyectos_reparto'.
CREATE TABLE IF NOT EXISTS proyecto_resultados (tarea_id INTEGER PRIMARY KEY, res TEXT NOT NULL, obs TEXT, quien TEXT, cuando TEXT NOT NULL, proyecto_id TEXT, tipo TEXT, antes TEXT);
CREATE TABLE IF NOT EXISTS proyecto_fichas (k TEXT PRIMARY KEY, n INTEGER UNIQUE, fecha TEXT, haciendo TEXT, descripcion TEXT);
CREATE TABLE IF NOT EXISTS proyecto_temporadas (id INTEGER PRIMARY KEY AUTOINCREMENT, nombre TEXT NOT NULL, desde TEXT NOT NULL, hasta TEXT NOT NULL, color TEXT NOT NULL, borrada INTEGER NOT NULL DEFAULT 0);
