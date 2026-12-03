// Línea de tiempo: una regla de 2014 a 2027 con una marca por hecho, arriba de la lista.
// Lee los hechos de la propia página (li.ev con su <time> y su data-estado); no necesita datos aparte.
(() => {
  const lista = document.querySelector('ol.linea, ul.linea');
  if (!lista) return;
  const evs = [...lista.querySelectorAll('li.ev')].filter(li => li.querySelector('time'));
  if (!evs.length) return;

  const ESTADO = { verificado: 'fuente primaria', afirmado: 'lo afirma la parte', 'segun-fuente': 'según un tercero', disputa: 'en disputa' };
  const fecha = t => { const [a, m] = t.split('-').map(Number); return a + (m ? (m - 0.5) / 12 : 0.5); };
  const xs = evs.map(li => fecha(li.querySelector('time').textContent.trim()));
  const A0 = Math.floor(Math.min(...xs)), A1 = Math.max(Math.floor(Math.max(...xs)) + 1, A0 + 1);
  const pos = x => (x - A0) / (A1 - A0);

  const caja = document.createElement('figure');
  caja.className = 'regla';
  caja.innerHTML = '<div class="regla-pista"></div><div class="regla-anios" aria-hidden="true"></div>' +
    '<figcaption class="regla-leyenda" aria-live="polite"></figcaption>';
  const pista = caja.querySelector('.regla-pista');
  const anios = caja.querySelector('.regla-anios');
  const leyenda = caja.querySelector('.regla-leyenda');
  const reposo = `${evs.length} hechos, de ${A0} a ${A1 - 1}. Pasá por una marca para leerlo; el click lleva a él.`;
  leyenda.textContent = reposo;

  for (let a = A0; a < A1; a++) {
    const s = document.createElement('span');
    s.textContent = a;
    s.style.left = (pos(a) * 100) + '%';
    anios.append(s);
  }

  // marcas: si dos caen muy cerca, la segunda sube un escalón
  const tope = [];
  let alto = 0;
  const marcas = evs.map((li, i) => {
    const x = pos(xs[i]);
    let n = 0;
    while (tope[n] !== undefined && x - tope[n] < 0.014) n++;
    tope[n] = x;
    alto = Math.max(alto, n);
    const p = li.querySelector('p').cloneNode(true);
    p.querySelector('.chip')?.remove();
    const texto = `${li.querySelector('time').textContent.trim()} · ${ESTADO[li.dataset.estado] || ''} · ${p.textContent.trim()}`;
    const a = document.createElement('a');
    a.href = '#' + li.id;
    a.className = 'marca-ev e-' + li.dataset.estado;
    a.style.left = (x * 100) + '%';
    a.style.setProperty('--n', n);
    a.setAttribute('aria-label', texto);
    const ver = () => { leyenda.textContent = '→ ' + texto; a.classList.add('on'); };
    const dejar = () => { leyenda.textContent = reposo; a.classList.remove('on'); };
    a.addEventListener('mouseenter', ver);
    a.addEventListener('focus', ver);
    a.addEventListener('mouseleave', dejar);
    a.addEventListener('blur', dejar);
    pista.append(a);
    return [li, a];
  });
  pista.style.setProperty('--alto', alto);

  // la regla sigue a los filtros de estado
  const filtros = document.getElementById('filtros');
  if (filtros) filtros.addEventListener('change', () => setTimeout(() => {
    for (const [li, a] of marcas) a.hidden = li.hidden;
  }));

  lista.before(caja);
})();
