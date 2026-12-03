// Grafo del atlas: simulación de fuerzas simple, sin librerías, para que funcione sin internet.
(function () {
  const svg = document.getElementById("grafo");
  const panel = document.getElementById("gpanel");
  const NS = "http://www.w3.org/2000/svg";
  const W = () => svg.clientWidth || 800, H = () => svg.clientHeight || 560;
  const nodos = DATOS.nodos.map((n, i) => ({ ...n, x: Math.cos(i) * 200 + W() / 2, y: Math.sin(i) * 200 + H() / 2, vx: 0, vy: 0 }));
  const por = Object.fromEntries(nodos.map(n => [n.id, n]));
  const aristas = DATOS.aristas.filter(a => por[a.s] && por[a.t]).map(a => ({ ...a, S: por[a.s], T: por[a.t] }));
  const grado = {};
  aristas.forEach(a => { grado[a.s] = (grado[a.s] || 0) + 1; grado[a.t] = (grado[a.t] || 0) + 1; });
  const radio = n => 4 + Math.min(10, Math.sqrt(grado[n.id] || 0) * 2.2);

  const el = (t, a, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
  const vista = el("g", {}, svg);
  const ga = el("g", {}, vista), gn = el("g", {}, vista);
  aristas.forEach(a => { a.el = el("line", { class: "arista e-" + a.e }, ga); el("title", {}, a.el).textContent = `${a.S.n} → ${a.r} → ${a.T.n} (${DATOS.estados[a.e]}: ${a.q})`; });
  nodos.forEach(n => {
    n.el = el("g", { class: "nodo t-" + n.t, tabindex: 0 }, gn);
    el("circle", { r: radio(n) }, n.el);
    el("text", { x: radio(n) + 4, y: 4 }, n.el).textContent = n.n.length > 28 ? n.n.slice(0, 27) + "…" : n.n;
  });

  // simulación
  function paso(alfa) {
    for (let i = 0; i < nodos.length; i++) for (let j = i + 1; j < nodos.length; j++) {
      const a = nodos[i], b = nodos[j]; let dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy + 0.01;
      const f = 4200 / d2 * alfa; const d = Math.sqrt(d2); dx /= d; dy /= d;
      a.vx -= dx * f; a.vy -= dy * f; b.vx += dx * f; b.vy += dy * f;
    }
    aristas.forEach(a => {
      let dx = a.T.x - a.S.x, dy = a.T.y - a.S.y; const d = Math.sqrt(dx * dx + dy * dy) || 1;
      const f = (d - 120) * 0.035 * alfa; dx /= d; dy /= d;
      a.S.vx += dx * f; a.S.vy += dy * f; a.T.vx -= dx * f; a.T.vy -= dy * f;
    });
    const cx = W() / 2, cy = H() / 2;
    nodos.forEach(n => {
      if (n.fijo) { n.vx = n.vy = 0; return; }
      n.vx += (cx - n.x) * 0.006 * alfa; n.vy += (cy - n.y) * 0.006 * alfa;
      n.x += n.vx; n.y += n.vy; n.vx *= 0.6; n.vy *= 0.6;
    });
  }
  function dibujar() {
    aristas.forEach(a => { a.el.setAttribute("x1", a.S.x); a.el.setAttribute("y1", a.S.y); a.el.setAttribute("x2", a.T.x); a.el.setAttribute("y2", a.T.y); });
    nodos.forEach(n => n.el.setAttribute("transform", `translate(${n.x},${n.y})`));
  }
  for (let k = 0; k < 400; k++) paso(1 - k / 400);
  dibujar();

  // zoom y paneo
  let z = { k: 1, x: 0, y: 0 };
  const aplicar = () => vista.setAttribute("transform", `translate(${z.x},${z.y}) scale(${z.k})`);
  svg.addEventListener("wheel", ev => {
    ev.preventDefault(); const r = svg.getBoundingClientRect(); const mx = ev.clientX - r.left, my = ev.clientY - r.top;
    const k = Math.min(4, Math.max(0.3, z.k * (ev.deltaY < 0 ? 1.1 : 0.9)));
    z.x = mx - (mx - z.x) * k / z.k; z.y = my - (my - z.y) * k / z.k; z.k = k; aplicar();
  }, { passive: false });
  let arrastre = null;
  const punto = ev => { const r = svg.getBoundingClientRect(); return { x: (ev.clientX - r.left - z.x) / z.k, y: (ev.clientY - r.top - z.y) / z.k, sx: ev.clientX, sy: ev.clientY }; };
  svg.addEventListener("pointerdown", ev => {
    const g = ev.target.closest(".nodo"); const p = punto(ev);
    if (g) { const n = nodos.find(n => n.el === g); arrastre = { n, p0: p, movio: false }; n.fijo = true; }
    else arrastre = { pan: true, p0: p, z0: { ...z } };
    svg.setPointerCapture(ev.pointerId);
  });
  svg.addEventListener("pointermove", ev => {
    if (!arrastre) return; const p = punto(ev);
    if (arrastre.pan) { z.x = arrastre.z0.x + (p.sx - arrastre.p0.sx); z.y = arrastre.z0.y + (p.sy - arrastre.p0.sy); aplicar(); return; }
    if (Math.abs(p.sx - arrastre.p0.sx) + Math.abs(p.sy - arrastre.p0.sy) > 3) arrastre.movio = true;
    arrastre.n.x = p.x; arrastre.n.y = p.y; for (let k = 0; k < 3; k++) paso(0.15); dibujar();
  });
  svg.addEventListener("pointerup", () => {
    if (arrastre && arrastre.n) { arrastre.n.fijo = false; if (!arrastre.movio) elegir(arrastre.n.id === sel ? null : arrastre.n.id); }
    else if (arrastre && arrastre.pan && Math.abs(z.x - arrastre.z0.x) + Math.abs(z.y - arrastre.z0.y) < 3) elegir(null);
    arrastre = null;
  });
  svg.addEventListener("dblclick", ev => { const g = ev.target.closest(".nodo"); if (g) { const n = nodos.find(n => n.el === g); location.href = "fichas/" + n.id + ".html"; } });
  svg.addEventListener("keydown", ev => { const g = ev.target.closest(".nodo"); if (g && ev.key === "Enter") { const n = nodos.find(n => n.el === g); elegir(n.id); } });

  // selección y filtros
  let sel = null;
  const visibles = () => new Set([...document.querySelectorAll("#gfiltros input:checked")].map(i => i.value));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function pintar() {
    const on = visibles();
    const vec = new Set(sel ? [sel] : []);
    aristas.forEach(a => { if (sel && on.has(a.e) && (a.s === sel || a.t === sel)) { vec.add(a.s); vec.add(a.t); } });
    aristas.forEach(a => {
      a.el.style.display = on.has(a.e) ? "" : "none";
      a.el.classList.toggle("tenue", !!sel && a.s !== sel && a.t !== sel);
    });
    nodos.forEach(n => { n.el.classList.toggle("tenue", !!sel && !vec.has(n.id)); n.el.classList.toggle("sel", n.id === sel); });
  }
  function elegir(id) {
    sel = id; pintar();
    if (!id) { panel.innerHTML = '<p class="quien">Tocá un nodo.</p>'; history.replaceState(null, "", location.pathname); return; }
    history.replaceState(null, "", "#" + id);
    const n = por[id], on = visibles();
    const rels = aristas.filter(a => on.has(a.e) && (a.s === id || a.t === id)).map(a => {
      const sale = a.s === id, o = sale ? a.T : a.S;
      const frase = sale ? `${esc(a.r)} <a href="#${o.id}" data-go="${o.id}">${esc(o.n)}</a>` : `<a href="#${o.id}" data-go="${o.id}">${esc(o.n)}</a> ${esc(a.r)}`;
      return `<li><span class="chip e-${a.e}">${esc(DATOS.estados[a.e])}</span> ${sale ? "→" : "←"} ${frase}<div class="quien">afirma: ${esc(a.q || "—")}</div></li>`;
    }).join("");
    panel.innerHTML = `<p class="tipo">${esc(DATOS.tipos[n.t] || n.t)}</p><h3>${esc(n.n)}</h3><p>${esc(n.r)}</p><p class="quien"><a href="fichas/${n.id}.html">abrir la ficha →</a></p><ul>${rels}</ul>`;
    panel.querySelectorAll("[data-go]").forEach(a => a.addEventListener("click", ev => { ev.preventDefault(); elegir(a.dataset.go); }));
  }
  document.getElementById("gfiltros").addEventListener("change", () => (sel ? elegir(sel) : pintar()));
  const h = decodeURIComponent(location.hash.slice(1)); if (por[h]) elegir(h);
})();
