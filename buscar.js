// El buscador. Lee el índice que arma scripts/buscador.py: si se cambia cómo se parten las palabras
// en uno, hay que cambiarlo en el otro.
(function () {
  const $ = id => document.getElementById(id);
  const caja = $("q"), res = $("res"), estado = $("estado"), mas = $("mas");
  if (!caja) return;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#x27;"}[c]));
  const num = n => String(n).replace(/\B(?=(\d{3})+$)/g, ".");
  const slug = h => (h || "").toLowerCase().replace(/[^a-z0-9_]+/g, "-").replace(/^-+|-+$/g, "") || "x";
  const resto = h => { const c = slug(h)[0]; return `cuentas-${/[a-z]/.test(c) ? c : "0"}.html#c-${slug(h)}`; };
  const plegar = t => t.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
  const CJK = "\\u1100-\\u11ff\\u3040-\\u30ff\\u3400-\\u9fff\\uac00-\\ud7af";
  const RE_CJK = new RegExp(`[${CJK}]`), RE_TOK = new RegExp(`[${CJK}]|[^${CJK}]+`, "gu");
  const sinUrl = t => t.replace(/https?:\/\/([^\s/]+)\S*|pic\.twitter\.com\/\S+/g, (m, d) => ` ${d || ""} `);
  function palabras(t) {
    const out = [];
    for (const m of plegar(sinUrl(t)).matchAll(/[\p{L}\p{N}]+/gu))
      for (const x of m[0].match(RE_TOK) || []) if ([...x].length > 1 || RE_CJK.test(x)) out.push([...x].slice(0, 40).join(""));
    return out;
  }
  const jsonDe = (u => { const c = {}; return k => c[k] || (c[k] = fetch(k).then(r => { if (!r.ok) throw new Error(k); return r.json(); })); })();
  let I = null, omitidas = null, partidas = null, archivos = null, turno = 0;

  const latina = w => /^[a-z0-9]{2}/.test(w);
  const archivo = w => {
    if (!latina(w)) return `o-x${(w.codePointAt(0) >> 6).toString(16)}`;
    const p = w.slice(0, 2);
    return "l-" + (partidas.has(p) ? p + (/[a-z0-9]/.test(w[2] || "") ? w[2] : "_") : p);
  };
  const decodificar = s => { const a = []; let n = 0; for (const x of s.split(" ")) { n += parseInt(x, 36); a.push(n); } return a; };
  const unir = ls => [...new Set(ls.flat())].sort((a, b) => a - b);

  async function listaDe(w) {                         // una palabra entera
    const a = archivo(w);
    if (!archivos.has(a)) return [];
    const d = await jsonDe(`buscar/p/${a}.json`);
    return Object.hasOwn(d, w) ? decodificar(d[w]) : [];
  }
  async function listaPrefijo(w) {                    // las que empiezan así
    const fs = latina(w) ? [...archivos].filter(a => a.startsWith("l-" + w.slice(0, 2)) &&
      (a.length === 4 || w.length < 3 || a[4] === (/[a-z0-9]/.test(w[2]) ? w[2] : "_"))) : [archivo(w)].filter(a => archivos.has(a));
    const ds = await Promise.all(fs.map(a => jsonDe(`buscar/p/${a}.json`)));
    return unir(ds.flatMap(d => Object.keys(d).filter(k => k.startsWith(w)).map(k => decodificar(d[k]))));
  }
  const cruzar = (a, b) => { const s = new Set(b); return a.filter(x => s.has(x)); };

  function entender(q) {
    const frases = [], sueltas = [];
    q = q.replace(/["“”«]([^"“”«»]+)["“”»]/g, (m, f) => { frases.push(f); return " "; });
    for (const t of q.split(/\s+/).filter(Boolean)) {
      const pref = t.endsWith("*"), ws = palabras(t);
      ws.forEach((w, n) => sueltas.push({w, pref: pref && n === ws.length - 1 && [...w].length > 1}));
      if (ws.length > 1 && !pref) frases.push(t);      // «bpd_god», «net-art», un texto en japonés: pegado
    }
    frases.forEach(f => palabras(f).forEach(w => sueltas.push({w, pref: false})));
    return {frases: frases.map(f => plegar(sinUrl(f)).replace(/\s+/g, " ").trim()).filter(Boolean), sueltas};
  }

  const diaDe = u => { let a = 0, b = I.dias.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (I.dias[m][2] <= u) a = m; else b = m - 1; } return I.dias[a]; };
  const anioDe = d => { const m = d[1].replace("likes/", "").match(/^\d{4}/); return m ? m[0] : "antes de 2019"; };
  const fecha = f => f && f.length >= 10 ? `${f.slice(8, 10)}/${f.slice(5, 7)}/${f.slice(0, 4)}${f.length > 10 ? " " + f.slice(11, 16) : ""}` : "";

  async function unidad(u) {
    const [n, clave, ini] = diaDe(u), f = I.fondos[n];
    const d = await jsonDe(`${f.base}/datos/${clave}.json`), k = u - ini, pag = `${f.base}/${clave}.html`;
    const at = h => "@" + esc(h);
    if (k < d.t.length) {
      const e = d.t[k], like = clave.startsWith("likes/"), rt = e.k === "rt";
      const cita = e.c && typeof e.c === "object" ? e.c : null;
      return {href: `${pag}#t-${e.i}`, f: e.f, texto: rt ? e.rt[2] : [e.x, e.cw, cita && cita.texto].filter(Boolean).join(" — "),
        quien: like ? `${e.de ? at(e.de) + " · " : ""}like de ${esc(f.nombre)}` : rt ? `${esc(f.nombre)} · retweet de ${at(e.rt[0])}` : esc(f.nombre)};
    }
    const i = Object.keys(d.o).sort()[k - d.t.length], o = d.o[i];
    return {href: `${pag}#q-${i}`, f: o[1], texto: o[2] || "", quien: `${at(o[0])} · en una charla de ${esc(f.nombre)}`};
  }

  function marcar(texto, sueltas, ancho) {
    const toca = s => { const ws = palabras(s); return ws.some(w => sueltas.some(x => x.pref ? w.startsWith(x.w) : w === x.w)); };
    const trozos = [];
    for (const m of texto.matchAll(/[\p{L}\p{N}\p{M}]+/gu)) if (toca(m[0])) trozos.push([m.index, m.index + m[0].length]);
    let a = 0, b = texto.length;
    if (b > ancho) { a = Math.max(0, (trozos.length ? trozos[0][0] : 0) - Math.floor(ancho / 3)); b = Math.min(texto.length, a + ancho); }
    let out = a ? "…" : "", p = a;
    for (const [x, y] of trozos) { if (x < a || y > b) continue; out += esc(texto.slice(p, x)) + `<mark>${esc(texto.slice(x, y))}</mark>`; p = y; }
    return (out + esc(texto.slice(p, b)) + (b < texto.length ? "…" : "")).replace(/\n+/g, " ");
  }
  const tieneFrases = (t, fr) => { if (!fr.length) return true; const x = plegar(sinUrl(t)).replace(/\s+/g, " "); return fr.every(f => x.includes(f)); };

  async function cuentas(q) {
    const t = q.trim().replace(/^@/, "").toLowerCase();
    $("cuentas").innerHTML = "";
    if (!/^\w{2,15}$/.test(t)) return 0;
    const N = await jsonDe("buscar/nombres.json");
    const propias = I.fondos.filter(f => f.cuenta.toLowerCase().includes(t));
    const ks = Object.keys(N).filter(k => k.includes(t))
      .sort((a, b) => (b === t) - (a === t) || b.startsWith(t) - a.startsWith(t) || N[b].length - N[a].length || (a < b ? -1 : 1));
    const li = propias.map(f => `<li><a href="${f.base}/index.html">${esc(f.nombre)}</a> <span class="meta">una cuenta del atlas, completa</span></li>`)
      .concat(ks.filter(k => !propias.some(f => f.cuenta.toLowerCase() === k)).slice(0, 6).map(k => {
        const vs = N[k].split(" "), a = vs.includes("a");
        const otros = vs.filter(v => v !== "a").map(v => { const f = I.fondos[+v.slice(1)];
          return `<a href="${f.base}/${v[0] === "c" ? `con/${slug(k)}.html` : resto(k)}">con ${esc(f.nombre)}</a>`; });
        return `<li>${a ? `<a href="cuentas/con/${slug(k)}.html">@${esc(k)}</a>` : "@" + esc(k)} <span class="meta">${otros.join(" · ")}</span></li>`; }));
    if (li.length) $("cuentas").innerHTML = `<h2>Cuentas</h2><ul class="cruces">${li.join("")}</ul>` + (ks.length > 6 ? `<p class="nota">Hay ${num(ks.length)} cuentas con «${esc(t)}» en el nombre; se ven 6.</p>` : "");
    return li.length;
  }

  async function paginas(us, Q, mi) {
    const out = [];
    for (const u of us) {
      const p = I.pags[u - I.base];
      let texto = "";
      try { const doc = new DOMParser().parseFromString(await fetch(p[0]).then(r => r.text()), "text/html"); doc.querySelectorAll("script,style").forEach(x => x.remove());
        const m = doc.querySelector("main") || doc.body; m.querySelectorAll("*").forEach(x => x.append(" ")); texto = m.textContent.replace(/\s+/g, " "); } catch (e) { continue; }
      if (mi !== turno) return 0;
      if (!tieneFrases(texto, Q.frases)) continue;
      out.push(`<li><a href="${esc(p[0])}">${esc(p[1])}</a> <span class="meta">${esc(p[2])}</span><br><span class="trozo">${marcar(texto, Q.sueltas, 180)}</span></li>`);
      if (out.length >= 15) break;
    }
    if (mi !== turno) return 0;
    const ul = l => `<ul class="cruces">${l.join("")}</ul>`;
    $("paginas").innerHTML = out.length ? `<h2>Páginas</h2>${ul(out.slice(0, 3))}` + (out.length > 3 ? `<details class="mas"><summary>${out.length - 3} más</summary>${ul(out.slice(3))}${us.length > out.length ? `<p class="nota">Hay ${num(us.length)} con esas palabras; se ven ${out.length}.</p>` : ""}</details>` : "") + "<h2>Posts</h2>" : $("cuentas").innerHTML ? "<h2>Posts</h2>" : "";
    return out.length;
  }

  async function buscar() {
    const mi = ++turno, q = caja.value.trim();
    res.innerHTML = ""; $("paginas").innerHTML = ""; $("cuentas").innerHTML = ""; mas.hidden = true; $("filtros").hidden = true;
    $("resultados").hidden = !q; document.body.classList.toggle("buscando", !!q);
    if (!q) { estado.textContent = ""; return; }
    estado.textContent = "buscando…";
    try {
      if (!I) {
        I = await jsonDe("buscar/indice.json");
        omitidas = new Set(I.omitidas); partidas = new Set(I.partidas); archivos = new Set(I.archivos);
      }
      const Q = entender(q);
      const utiles = Q.sueltas.filter(x => x.pref || !omitidas.has(x.w));
      const [nc, ...listas] = await Promise.all([cuentas(q), ...utiles.map(x => x.pref ? listaPrefijo(x.w) : listaDe(x.w))]);
      if (mi !== turno) return;
      if (!utiles.length) { estado.textContent = Q.sueltas.length ? "Esa palabra está en casi todos lados y no se puede buscar sola. Agregá otra." : "Escribí una palabra de dos letras o más."; return; }
      listas.sort((a, b) => a.length - b.length);
      const todos = listas.reduce(cruzar);
      let corte = todos.findIndex(u => u >= I.base); if (corte < 0) corte = todos.length;
      const deDias = todos.slice(0, corte), dePags = todos.slice(corte);
      const np = paginas(dePags, Q, mi);
      // filtros
      const porFondo = {}, porAnio = {};
      const info = deDias.map(u => { const d = diaDe(u), a = anioDe(d); porFondo[d[0]] = (porFondo[d[0]] || 0) + 1; porAnio[a] = (porAnio[a] || 0) + 1; return [u, d[0], a]; });
      $("f-fondo").innerHTML = `<option value="">todas las cuentas</option>` + I.fondos.map((f, n) => porFondo[n] ? `<option value="${n}">${esc(f.nombre)} (${num(porFondo[n])})</option>` : "").join("");
      $("f-anio").innerHTML = `<option value="">todos</option>` + Object.keys(porAnio).sort((a, b) => (a[0] === "a" ? -1 : b[0] === "a" ? 1 : a < b ? -1 : 1)).map(a => `<option value="${a}">${a} (${num(porAnio[a])})</option>`).join("");
      $("filtros").hidden = deDias.length < 2;
      let vez = 0;
      const mostrar = async () => {
        const esta = ++vez, sigue = () => mi === turno && esta === vez;
        const ff = $("f-fondo").value, fa = $("f-anio").value;
        const cola = info.filter(x => (!ff || String(x[1]) === ff) && (!fa || x[2] === fa)).map(x => x[0]);
        let pos = 0, vistos = 0;
        res.innerHTML = "";
        const cuantos = fin => Q.frases.length ? `${num(vistos)} con la frase exacta${fin ? "" : ` (revisados ${num(pos)} de ${num(cola.length)})`}` : `${num(cola.length)} ${cola.length === 1 ? "post" : "posts"}, del más viejo al más nuevo`;
        const tanda = async () => {
          mas.hidden = true;
          let n = 0, miradas = 0;
          while (pos < cola.length && n < 20 && miradas < 200) {
            const grupo = cola.slice(pos, pos + 10);
            const us = await Promise.all(grupo.map(u => unidad(u).catch(() => null)));
            if (!sigue()) return;
            pos += grupo.length; miradas += grupo.length;
            for (const x of us) if (x && tieneFrases(x.texto, Q.frases)) {
              n++; vistos++;
              res.insertAdjacentHTML("beforeend", `<li class="tw"><p class="tw-cab"><a href="${esc(x.href)}">${fecha(x.f) || "sin fecha"}</a> <span class="forma">${x.quien}</span></p><p class="tw-txt">${marcar(x.texto, Q.sueltas, 400)}</p></li>`);
            }
            if (Q.frases.length) estado.textContent = cuantos(false);
          }
          mas.hidden = pos >= cola.length;
          estado.textContent = cuantos(pos >= cola.length);
          if (!cola.length) { const hay = (await np) || nc; if (sigue()) estado.textContent = hay ? "Sin posts con eso; abajo, lo demás que apareció." : "No apareció nada con eso."; }
        };
        mas.onclick = tanda;
        await tanda();
      };
      $("f-fondo").onchange = $("f-anio").onchange = mostrar;
      await mostrar();
    } catch (e) {
      if (mi === turno) estado.textContent = "No se pudo cargar el índice. El buscador necesita que el sitio se abra desde un servidor, no como archivo suelto.";
    }
  }

  document.querySelector("form.buscar").addEventListener("submit", ev => {
    ev.preventDefault();
    const u = new URL(location.href); u.searchParams.set("q", caja.value.trim()); history.pushState(null, "", u);
    buscar();
  });
  const leerUrl = () => { caja.value = new URLSearchParams(location.search).get("q") || ""; buscar(); };
  window.addEventListener("popstate", leerUrl);
  leerUrl();
})();
