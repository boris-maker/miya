// Arma los posts de una página de fondo (un día o una cuenta) desde su archivo de datos.
// Sigue las mismas reglas que la clase Render de scripts/fondos.py, que arma la copia completa:
// si se cambia una, hay que cambiar la otra.
(function () {
  const ol = document.querySelector("ol.tws[data-datos]");
  if (!ol) return;
  const base = ol.dataset.base || "", diaActual = ol.dataset.dia || null, solo = ol.dataset.solo || null;
  const tw = ol.dataset.fondo === "twitter";
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#x27;"}[c]));
  const dia = f => `${f.slice(8, 10)}/${f.slice(5, 7)}/${f.slice(0, 4)}`;
  const slug = h => (h || "").toLowerCase().replace(/[^a-z0-9_]+/g, "-").replace(/^-+|-+$/g, "") || "x";
  const pagResto = h => { const c = slug(h)[0]; return `cuentas-${/[a-z]/.test(c) ? c : "0"}.html`; };   // igual que pagina_resto() en fondos.py
  const ORIGENES = {captura: "captura del Wayback", exportacion: "exportación", ambas: "exportación y captura", api: "API del servidor", rescatado: "rescatado"};
  const RE_LINK = /(?:https?:\/\/|(?<![\w\/.])pic\.twitter\.com\/)[^\s"<>]+/g;
  const RE_ARROBA = /(?<![\w\/@.])@(\w{1,15})(?![\w@])/g;
  let cuentas = {}, vistos = new Set();
  // la captura compacta (fecha, cuenta y, si no es el mismo post, su id): igual que url_captura() en fondos.py
  const capUrl = e => e.cap || (e.ct ? `https://web.archive.org/web/${e.ct[0]}/https://twitter.com/${e.ct[1]}/status/${e.ct[2] || e.i}` : null);

  const linkCuenta = h => {
    h = (h || "").toLowerCase();
    if (!(h in cuentas)) return null;
    if (typeof cuentas[h] === "string") return base + cuentas[h];   // la cuenta es un fondo
    return cuentas[h] ? `${base}con/${slug(h)}.html` : `${base}${pagResto(h)}#c-${slug(h)}`;
  };
  const cuenta = h => { const u = linkCuenta(h); return u ? `<a href="${u}">@${esc(h)}</a>` : `@${esc(h)}`; };
  const aPost = (i, f) => f.slice(0, 10) === diaActual ? `#t-${i}` : `${base}${f.slice(0, 10)}.html#t-${i}`;
  const arrobas = t => !tw ? esc(t) : esc(t).replace(RE_ARROBA, (m, h) => { const u = linkCuenta(h); return u ? `<a class="arroba" href="${u}">@${h}</a>` : m; });
  function txt(t) {
    t = (t || "").trim();
    if (!t) return "<em>(sin texto)</em>";
    let out = "", pos = 0;
    for (const m of t.matchAll(RE_LINK)) {
      let u = m[0].replace(/[.,;:!?)…]+$/, ""), resto = m[0].slice(u.length);
      const y = u.match(/^(https?:\/\/(?:www\.)?youtube\.com\/watch\?v=[\w-]{11})(.+)$/);
      if (y) { u = y[1]; resto = y[2] + resto; }
      const href = u.startsWith("http") ? u : "https://" + u;
      out += arrobas(t.slice(pos, m.index)) + `<a href="${esc(href)}" rel="noopener">${esc(u)}</a>` + esc(resto);
      pos = m.index + m[0].length;
    }
    return (out + arrobas(t.slice(pos))).replace(/\n/g, "<br>");
  }
  const imgs = (m, video) => (!m || !m.length) && !video ? "" :
    `<p class="tw-pie">${(m || []).map((u, n) => `<a href="${esc(u)}" rel="noopener">imagen ${n + 1} ↗</a>`).join(" ")}${video ? " · video" : ""}</p>`;

  function citado(i, refs, envolver = true) {
    const [c, f, texto, propio, im] = refs[i];
    const cls = envolver ? ' class="arriba"' : "";
    const quien = `<span class="quien">${propio ? "@" + esc(c) : cuenta(c)}${f ? " · " + dia(f) + " " + f.slice(11, 16) : ""}</span>`;
    if (propio) return `<div${cls}>${quien}<a class="ya" href="${aPost(i, f)}">su post, en el fondo ↗</a></div>`;
    if (vistos.has(i)) return `<div${cls}>${quien}<a class="ya" href="#q-${esc(i)}">más arriba en esta página ↑</a></div>`;
    vistos.add(i);
    if (texto == null) return `<div${cls} id="q-${esc(i)}">${quien}<em class="sin">el post de arriba no está en las fuentes</em></div>`;
    return `<div${cls} id="q-${esc(i)}">${quien}${txt(texto)}${imgs(im)}</div>`;
  }

  function post(e, refs) {
    const i = e.i, f = e.f, k = e.k;
    vistos.add(i);
    const cab = k === "like" ? [`<a href="${esc(e.h || "https://twitter.com/i/status/" + i)}"${e.h ? "" : ' rel="noopener"'}>${f ? dia(f) + " " + f.slice(11, 16) : "antes de nov 2010"}${e.h ? "" : " ↗"}</a>`]
      : [`<a href="${aPost(i, f)}">${f.slice(0, 10) === diaActual ? f.slice(11, 16) : dia(f) + " " + f.slice(11, 16)}</a>`];
    if (e.de) cab.push(`<span class="forma">de ${cuenta(e.de)}</span>`);
    (e.fm || []).forEach(x => cab.push(`<span class="forma">${esc(x)}</span>`));
    const cuerpo = [];
    if (e.cit) cuerpo.push(`<p class="citado">citado en el atlas: ${esc(e.cit.join("; "))}</p>`);
    if (k === "rt") {
      const [c, fo, texto, im] = e.rt;
      cab.push(`<span class="forma">${tw ? "retweet" : "reblog"} de ${cuenta(c)}</span>` + (fo ? ` del ${dia(fo)}` : ""));
      cuerpo.push(`<p class="tw-txt">${txt(texto)}</p>${imgs(im)}`);
    } else {
      if (k === "sigue") {
        const r = refs[e.p];
        cab.push(r && r[3] ? `<span class="forma">sigue <a href="${aPost(e.p, r[1])}">su post</a> de las ${r[1].slice(11, 16)}</span>`
                           : '<span class="forma">sigue un post suyo que no está en las fuentes</span>');
      } else if (k === "responde") {
        cab.push(`<span class="forma">responde a ${cuenta(e.p ? refs[e.p][0] : (e.pc || "?"))}</span>`);
      } else if (k === "responde-sin") {
        cab.push('<span class="forma">responde; la captura no trae el post de arriba</span>');
      }
      if (e.a) cuerpo.push(`<details><summary>la conversación de arriba (${e.a.length} más)</summary>${e.a.map(x => citado(x, refs)).join("")}</details>`);
      if (k === "responde" && e.p) cuerpo.push(citado(e.p, refs));
      if (e.cw) cuerpo.push(`<p class="cw">aviso: ${esc(e.cw)}</p>`);
      cuerpo.push(`<p class="tw-txt">${txt(e.x)}</p>${imgs(e.m, e.v)}`);
      const c = e.c;
      if (c && typeof c === "object") cuerpo.push(`<div class="cita"><span class="quien">cita a ${cuenta(c.cuenta || "?")}</span>${txt(c.texto)}</div>`);
      else if (c) { const u = String(c).startsWith("http") ? String(c) : `https://twitter.com/i/status/${c}`; cuerpo.push(`<div class="cita"><span class="quien">cita</span><a href="${esc(u)}" rel="noopener">${esc(u)} ↗</a></div>`); }
      if (e.r) {
        const n = e.r.length;
        cuerpo.push(`<details${solo ? " open" : ""}><summary>${n} respuesta${n > 1 ? "s" : ""} visible${n > 1 ? "s" : ""}</summary><ul class="resp">${e.r.map(x => `<li>${citado(x, refs, false)}</li>`).join("")}</ul></details>`);
      }
    }
    const pie = [];
    if (!solo) {
      const o = e.o;
      const cap = capUrl(e);
      if (cap) pie.push(`<a href="${esc(cap)}" rel="noopener">captura del Wayback ↗</a>`);
      else if (e.u) pie.push(`<span class="caido" title="${esc(e.u)}">original caído</span>`);
      if (o === "rescatado") pie.push(`<span>rescatado: ${esc(e.via || "")}</span>` + (e.w ? ` <a href="${esc(e.w)}" rel="noopener">↗</a>` : ""));
      else if (o && o !== "captura") pie.push(`<span>${esc(ORIGENES[o] || o)}</span>`);
      if (e.app) pie.push(`<span>${esc(e.app)}</span>`);
      if (e.vis) pie.push("<span>no público (unlisted)</span>");
      if (e.s) pie.push("<span>" + ["♡", "⟲", "↩"].map((s, n) => e.s[n] ? `${s} ${e.s[n]}` : "").filter(Boolean).join(" · ") + "</span>");
    }
    const cls = "tw" + (k === "rt" ? " es-rt" : "") + (e.cit ? " es-citado" : "");
    return `<li class="${cls}" id="t-${esc(i)}"><p class="tw-cab">${cab.join("")}</p>${cuerpo.join("")}` + (pie.length ? `<p class="tw-pie">${pie.join(" · ")}</p>` : "") + "</li>";
  }

  const jsonDe = u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); });
  Promise.all([jsonDe(ol.dataset.datos), jsonDe(base + "datos/cuentas.json")]).then(([datos, c]) => {
    cuentas = c;
    ol.innerHTML = datos.t.map(e => post(e, datos.o)).join("");
    if (location.hash) { const el = document.getElementById(location.hash.slice(1)); if (el) { for (let d = el.closest("details"); d; d = d.parentElement.closest("details")) d.open = true; el.scrollIntoView(); } }
  }).catch(() => {
    ol.innerHTML = '<li class="nota">No se pudieron cargar los datos. Esta página necesita abrirse desde un servidor (por ejemplo, el sitio publicado), no como archivo suelto.</li>';
  });
})();
