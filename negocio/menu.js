/* Menú del Panel del negocio (29-dic-2026), el mismo en las 5 páginas (con Proyectos). Va justo después de <nav id="vistas">.
   En /negocio/ las secciones ya vienen en el HTML; en Gastos, Colaboraciones, A pedido y Proyectos se arman aquí con data-aqui. */
(() => {
  const nav = document.getElementById('vistas'), cab = nav.closest('header'), aqui = nav.dataset.aqui;
  if (aqui) {
    const IR = [['Inicio', '../negocio/'], ['Ventas', '../negocio/#ver=ventas'], ['Métricas', '../negocio/#ver=metricas'], ['Visitas', '../negocio/#ver=visitas'], ['Mapa', '../negocio/#ver=mapa'],
      ['Pedidos', '../bandeja/'], ['A pedido', 'a-pedido.html'], ['Colaboraciones', 'colaboraciones.html'], ['Gastos', 'gastos.html'], ['Proyectos', 'proyectos.html']];
    nav.innerHTML = IR.map(([n, u]) => `<a href="${u}"${n === aqui ? ' class="on" aria-current="page"' : ''}>${n}${n === 'Gastos' && n === aqui ? '<span class="globo oculto" id="globo"></span>' : ''}</a>`).join('');
  }
  const b = document.createElement('button');
  b.id = 'menuBtn'; b.type = 'button'; b.setAttribute('aria-controls', 'vistas');
  b.innerHTML = '<span></span><i aria-hidden="true"></i>';
  nav.before(b);
  const abrir = si => { cab.classList.toggle('abierto', si); b.setAttribute('aria-expanded', String(si)); };
  const poner = () => {
    const on = nav.querySelector('.on'), n = on ? on.firstChild.textContent.trim() : 'Menú', g = nav.querySelector('#nVista');
    if (b.firstChild.textContent !== n) { b.firstChild.textContent = n; }
    const hay = !!g && !g.hidden;
    b.classList.toggle('pend', hay);
    b.setAttribute('aria-label', `Menú. Estás en ${n}${hay ? `. ${g.textContent} pedidos por confirmar` : ''}`);
  };
  abrir(false); poner();
  new MutationObserver(poner).observe(nav, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'hidden'] });
  b.addEventListener('click', () => abrir(!cab.classList.contains('abierto')));
  document.addEventListener('click', e => { if (!b.contains(e.target) && (!nav.contains(e.target) || e.target.closest('a,button'))) abrir(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && cab.classList.contains('abierto')) { abrir(false); b.focus(); } });
})();
