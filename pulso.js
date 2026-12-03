// Portada: el pulso de las cuentas. Publicaciones por mes de cada una, misma escala para todas.
// Lee los totales mensuales del calendario de cada fondo (.cal-fila: .cal-mes y .cal-tot),
// así que sale de las páginas que ya existen. Se carga recién cuando se abre la sección.
(() => {
  const caja = document.getElementById('pulso');
  if (!caja) return;
  const det = caja.closest('details');
  const MES = { ene: 0, feb: 1, mar: 2, abr: 3, may: 4, jun: 5, jul: 6, ago: 7, sep: 8, oct: 9, nov: 10, dic: 11 };
  const fmt = n => n.toLocaleString('es-AR');
  let hecho = false;

  async function cargar() {
    if (hecho) return;
    hecho = true;
    const cuentas = [...det.querySelectorAll('.grilla a[href^="fondos/"]')]
      .map(a => ({ href: a.getAttribute('href'), nombre: a.querySelector('b')?.textContent.trim() || a.textContent.trim() }));
    if (!cuentas.length) return;
    caja.innerHTML = '<p class="pulso-estado">cargando el pulso de las cuentas…</p>';
    const parser = new DOMParser();
    const datos = await Promise.all(cuentas.map(async c => {
      try {
        const html = await fetch(c.href).then(r => r.ok ? r.text() : '');
        const doc = parser.parseFromString(html, 'text/html');
        const meses = new Map();
        doc.querySelectorAll('.cal-fila').forEach(f => {
          const mes = f.querySelector('.cal-mes')?.textContent.trim().split(/\s+/);
          const tot = f.querySelector('.cal-tot');
          if (!mes || mes.length < 2 || !tot || !(mes[0] in MES)) return;
          meses.set(Number(mes[1]) * 12 + MES[mes[0]], Number(tot.textContent.replace(/\D/g, '')) || 0);
        });
        return { ...c, meses };
      } catch { return { ...c, meses: new Map() }; }
    }));

    const todos = datos.flatMap(d => [...d.meses.keys()]);
    if (!todos.length) { caja.innerHTML = ''; return; }
    const m0 = Math.floor(Math.min(...todos) / 12) * 12;          // enero del primer año
    const m1 = Math.floor(Math.max(...todos) / 12) * 12 + 12;     // enero siguiente al último
    const N = m1 - m0;
    const max = Math.max(...datos.flatMap(d => [...d.meses.values()]));
    const nombreMes = k => `${Object.keys(MES)[k % 12]} ${Math.floor(k / 12)}`;

    const filas = datos.map(d => {
      let pico = [0, 0];
      const barras = [...d.meses].map(([k, v]) => {
        if (v > pico[1]) pico = [k, v];
        const h = Math.max(v / max * 40, v ? 0.6 : 0);
        return `<rect x="${k - m0 + 0.1}" y="${40 - h}" width="0.8" height="${h}"><title>${nombreMes(k)}: ${fmt(v)}</title></rect>`;
      }).join('');
      const suma = [...d.meses.values()].reduce((a, b) => a + b, 0);
      return `<div class="pulso-fila"><a href="${d.href}">${d.nombre}</a>` +
        `<svg viewBox="0 0 ${N} 40" preserveAspectRatio="none" role="img" aria-label="${d.nombre}: ${fmt(suma)} publicaciones; el mes más intenso, ${nombreMes(pico[0])}, con ${fmt(pico[1])}">${barras}</svg></div>`;
    }).join('');
    let eje = '';
    for (let k = m0; k < m1; k += 12) eje += `<span style="left:${(k - m0) / N * 100}%">${k / 12}</span>`;
    caja.innerHTML = `<p class="pulso-estado">publicaciones por mes, todas con la misma escala (el mes más alto: ${fmt(max)})</p>` +
      filas + `<div class="pulso-fila pulso-eje" aria-hidden="true"><span></span><div>${eje}</div></div>`;
  }

  if (det && !det.open) det.addEventListener('toggle', () => det.open && cargar());
  else cargar();
})();
