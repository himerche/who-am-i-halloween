// Spooky Games · Mis listas: editor de vocabulario propio. Se guarda en este dispositivo y se puede copiar a otro con un archivo.
(function () {
  const { esc, VOCAB } = BANCO;
  const { $, $$, cfg, SFX } = J;
  const CLAVE = "spooky-listas", MIN = 4;
  const EMOJI = /[\p{Extended_Pictographic}\p{Regional_Indicator}]/u;
  const EXTRA = `🎉 🎊 🥳 💃 🕺 🤹 🎪 🎠 🎡 🎶 🎺 🥁 🦸 🦹 🥷 🤴 👸 🧜‍♀️ 🧞 🏴‍☠️ 🤠 👨‍🚀 👮 👩‍🚒 👩‍🍳 👩‍⚕️ 👩‍🏫 👩‍🌾 🦜 🦩 🦚 🦊 🐼 🐨 🐿️ 🦔 🦖 🐬 🐳 🐜 🐞
    ☘️ 🌻 🌹 🌵 🍄 🌍 🌊 🏖️ 🌧️ 🌬️ ⛄ 🎄 🎅 🎁 🐣 🥕 🍩 🥞 🍐 🍑 🍒 🍍 🥝 🥦 🌽 🧅 🥗 🍗 🍝 🍚 🍽️ 🥄 ☕ 🧃 🏫 🏥 🏪 🏦 🏛️ ⛪ 🏰 🌉 🚦 🛒 📖 🖌️ 📎 ✉️ 📷 📱 🎮 🧩
    🏊 🏃 🚶 🧗 🚴 ⛹️ 🏀 🎾 🏓 ⛸️ 🎿 🛹 🎨 🎤 😀 😢 😱 😠 😴 😲 🤒 😋 👨 👩 👦 👧 👶 👴 👵 ❤️ 💍 👜 👠 🧦 🕶️ ☂️`.trim().split(/\s+/);

  /* ---------- datos ---------- */
  const corta = (s, n) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, n);
  const palabra = p => ({ en: corta(p?.en, 40), es: corta(p?.es, 40), e: corta(p?.e, 24), pl: corta(p?.pl, 40) });
  const vacia = p => !p.en && !p.es && !p.e;
  const vale = p => !!(p.en.trim() && (p.es.trim() || p.e.trim()));
  const nuevoId = () => "l" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const lista = l => ({ id: /^l[a-z0-9]+$/.test(l?.id) ? l.id : nuevoId(), n: corta(l?.n, 40) || "Lista", palabras: (Array.isArray(l?.palabras) ? l.palabras : []).slice(0, 300).map(palabra) });
  function utiles(l) {
    const vistas = new Set();
    return l.palabras.filter(vale).map(palabra).filter(p => { const k = p.en.toLowerCase(); return !vistas.has(k) && vistas.add(k); });
  }

  let listas = [];
  try { const g = JSON.parse(localStorage.getItem(CLAVE)); if (Array.isArray(g)) listas = g.map(lista); } catch {}
  function guardar() {
    try { localStorage.setItem(CLAVE, JSON.stringify(listas)); aplicar(); return true; }
    catch { J.aviso("⚠️ No se ha podido guardar en este dispositivo. Usa «Guardar copia».", 4000); aplicar(); return false; }
  }
  const lista_ok = l => utiles(l).length >= MIN;
  // Qué vocabulario entra en las partidas: "base" (el original) y/o listas propias
  function activas() {
    const a = (Array.isArray(cfg.vocab) ? cfg.vocab : ["base"]).filter(id => id === "base" || listas.some(l => l.id === id && lista_ok(l)));
    return a.length ? a : ["base"];
  }
  function aplicar() {
    const a = activas();
    BANCO.usar({ base: a.includes("base"), palabras: listas.filter(l => a.includes(l.id)).flatMap(utiles) });
  }
  function alternar(id) {
    const a = activas(), s = a.includes(id) ? a.filter(x => x !== id) : [...a, id];
    if (!s.length) { J.aviso("Tiene que quedar al menos un vocabulario elegido"); return; }
    cfg.vocab = s; J.guardarCfg(); aplicar(); SFX.clic();
  }
  const chips = () => { const a = activas(); return `<button class="chip" data-voc="base" aria-pressed="${a.includes("base")}">${J.tema() ? `${J.tema().e} ${J.tema().es}` : "🎃 Original"}</button>` + listas.map(l =>
    `<button class="chip" data-voc="${l.id}" aria-pressed="${a.includes(l.id)}" ${lista_ok(l) ? "" : `disabled title="Necesita al menos ${MIN} palabras"`}>📚 ${esc(l.n)} (${utiles(l).length})</button>`).join(""); };
  // Pinta los botones de selección en el, y los mantiene al día
  function selector(el) {
    const pintar = () => { el.innerHTML = chips(); };
    el.onclick = e => { const b = e.target.closest("[data-voc]"); if (!b) return; e.stopPropagation(); alternar(b.dataset.voc); pintar(); };
    pintar();
  }

  /* ---------- pegar desde Excel, Word o un texto ---------- */
  function leerTexto(t) {
    return t.split(/\r?\n/).map(f => f.trim()).filter(Boolean).map(f => {
      const sep = ["\t", "|", ";", "=", ","].find(s => f.includes(s));
      const trozos = (sep ? f.split(sep) : f.split(/\s+[-–—]\s+/)).map(x => x.trim());
      const p = { en: trozos.shift() };
      const i = trozos.findIndex(x => EMOJI.test(x));
      if (i >= 0) p.e = trozos.splice(i, 1)[0];
      [p.es, p.pl] = trozos;
      return completar(palabra(p));
    }).filter(p => p.en);
  }
  // Si la palabra ya está en el banco original, propone su traducción y su dibujo
  function completar(p) {
    const v = VOCAB.find(x => x.en.toLowerCase() === p.en.trim().toLowerCase());
    if (v) { if (!p.es) p.es = v.es; if (!p.e) p.e = v.e; }
    return p;
  }

  /* ---------- pantallas ---------- */
  function descargar(ls, nombre) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: "spooky-games", v: 1, listas: ls }, null, 1)], { type: "application/json" }));
    a.download = nombre + ".json"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  async function abrirCopia(f) {
    try {
      const d = JSON.parse(await f.text());
      if (d?.app !== "spooky-games" || !Array.isArray(d.listas) || !d.listas.length) throw 0;
      const nuevas = d.listas.map(l => { const x = lista(l); x.id = nuevoId(); if (listas.some(y => y.n === x.n)) x.n = corta(x.n, 32) + " (copia)"; return x; });
      listas.push(...nuevas); guardar(); indice();
      J.aviso(`✅ ${nuevas.length === 1 ? "Lista añadida" : nuevas.length + " listas añadidas"}`);
    } catch { J.aviso("⚠️ Ese archivo no es una copia de listas", 3000); }
  }

  function indice() {
    const esce = J.pantalla("📚 Mis listas");
    esce.innerHTML = `<div class="prep" style="--c:var(--oro)">
      <div class="cab"><span class="ico">📚</span><div><h2>Mis listas</h2><p>Crea listas con tu vocabulario y úsalas en Haunted House, Flashlight y Spooky Memory.</p></div></div>
      ${listas.map(l => `<div class="panel lista-f"><div><b>${esc(l.n)}</b><span class="nota">${utiles(l).length} palabras${lista_ok(l) ? "" : ` · necesita al menos ${MIN} para jugar`}</span></div>
        <div class="fila"><button class="btn" data-editar="${l.id}">✏️ Editar</button><button class="btn" data-borrar="${l.id}" aria-label="Borrar ${esc(l.n)}">🗑️</button></div></div>`).join("")
        || `<div class="panel centro">Todavía no tienes ninguna lista.</div>`}
      <div class="panel"><h3>🎮 Vocabulario de las partidas</h3><div class="chips" id="vocSel"></div>
        <p class="nota" style="margin:.6rem 0 0">Puedes elegir varios a la vez. Si quitas el de la edición (${J.tema() ? J.tema().es : "Original"}), solo saldrán tus palabras.</p></div>
      <div class="fila"><button class="btn verde gigante" data-nueva>➕ Nueva lista</button><button class="btn" data-copia ${listas.length ? "" : "disabled"}>💾 Guardar copia</button>
        <button class="btn" data-abrir>📂 Abrir copia</button><button class="btn" data-menu>⬅ Menú</button></div>
      <p class="nota centro" style="margin:0">Las listas se guardan solo en este navegador. Para llevarlas a otro ordenador, guarda una copia y ábrela allí.</p>
      <input type="file" id="fCopia" accept=".json,application/json" hidden></div>`;
    selector($("#vocSel"));
    $("#fCopia").onchange = e => { const f = e.target.files[0]; if (f) abrirCopia(f); };
    esce.onclick = e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.editar) editar(b.dataset.editar);
      else if (b.dataset.borrar) { const l = listas.find(x => x.id === b.dataset.borrar); if (confirm(`¿Borrar la lista «${l.n}»?`)) { listas = listas.filter(x => x !== l); guardar(); indice(); } }
      else if ("nueva" in b.dataset) { const l = lista({ n: "Mi lista" }); listas.push(l); editar(l.id, true); }
      else if ("copia" in b.dataset) descargar(listas, "listas-spooky-games");
      else if ("abrir" in b.dataset) $("#fCopia").click();
      else if ("menu" in b.dataset) J.menu();
    };
  }

  function editar(id, nueva) {
    const l = listas.find(x => x.id === id);
    const esce = J.pantalla("📚 Mis listas");
    while (l.palabras.length < 6) l.palabras.push(palabra({}));
    const fila = (p, i) => `<div class="voc-f" data-i="${i}"><button class="voc-e" data-emoji aria-label="Elegir dibujo">${p.e ? esc(p.e) : "➕"}</button>
      <input data-c="en" value="${esc(p.en)}" maxlength="40" placeholder="inglés" aria-label="Inglés" lang="en" autocapitalize="none" autocomplete="off">
      <input data-c="es" value="${esc(p.es)}" maxlength="40" placeholder="español" aria-label="Español" autocomplete="off">
      <input data-c="pl" value="${esc(p.pl)}" maxlength="40" placeholder="plural" aria-label="Plural en inglés" lang="en" autocapitalize="none" autocomplete="off">
      <button class="ib" data-oirp title="Escuchar" aria-label="Escuchar">🔊</button><button class="ib" data-quitar title="Quitar" aria-label="Quitar">✕</button></div>`;
    esce.innerHTML = `<div class="prep" style="--c:var(--oro)">
      <div class="panel"><label class="voc-n"><b>Nombre de la lista</b><input id="vNom" value="${esc(l.n)}" maxlength="40" autocomplete="off"></label></div>
      <div class="panel"><div class="voc-f voc-c"><span>Dibujo</span><span>Inglés</span><span>Español</span><span>Plural (para contar)</span><span></span><span></span></div>
        <div id="vFilas"></div>
        <div class="fila" style="margin-top:.8rem"><button class="btn" data-mas>➕ Palabra</button><button class="btn" data-pegar>📋 Pegar lista</button><button class="btn" data-plurales>🔢 Rellenar plurales</button></div>
        <p class="nota" id="vEstado" role="status" style="margin:.8rem 0 0"></p>
        <p class="nota" style="margin:.3rem 0 0">Cada palabra necesita el inglés y un dibujo o su traducción. Deja el plural vacío si la palabra no se puede contar (milk, happy, swim).</p></div>
      <div class="fila"><button class="btn verde gigante" data-listo>✅ Listo</button></div></div>`;
    const filas = $("#vFilas");
    const pintar = () => { filas.innerHTML = l.palabras.map(fila).join(""); estado(); };
    function estado() {
      const n = utiles(l).length, malas = l.palabras.filter(p => !vacia(p) && !vale(p)).length, rep = l.palabras.filter(vale).length - n;
      $("#vEstado").textContent = `${n} palabras listas${n < MIN ? ` · faltan ${MIN - n} para poder jugar` : ""}${malas ? ` · ${malas} incompletas` : ""}${rep ? ` · ${rep} repetidas` : ""}`;
      $$(".voc-f", filas).forEach(f => { const p = l.palabras[+f.dataset.i]; f.classList.toggle("mal", !vacia(p) && !vale(p)); });
    }
    function mas() { l.palabras.push(palabra({})); pintar(); $$('[data-c="en"]', filas).pop().focus(); }
    pintar();
    $("#vNom").oninput = e => { l.n = corta(e.target.value, 40) || "Lista"; guardar(); };
    if (nueva) $("#vNom").select();
    filas.oninput = e => { const f = e.target.closest(".voc-f"), c = e.target.dataset.c; if (!c) return; l.palabras[+f.dataset.i][c] = e.target.value; guardar(); estado(); };
    filas.onchange = e => {
      if (e.target.dataset.c !== "en") return;
      const f = e.target.closest(".voc-f"), p = completar(l.palabras[+f.dataset.i]);
      $('[data-c="es"]', f).value = p.es; $("[data-emoji]", f).textContent = p.e || "➕"; guardar(); estado();
    };
    filas.onkeydown = e => {
      if (e.key !== "Enter" || !e.target.dataset.c) return;
      e.preventDefault();
      const sig = e.target.closest(".voc-f").nextElementSibling;
      if (sig) $('[data-c="en"]', sig).focus(); else mas();
    };
    esce.onclick = e => {
      const b = e.target.closest("button"); if (!b) return;
      const f = b.closest(".voc-f"), p = f && l.palabras[+f.dataset.i];
      if ("emoji" in b.dataset) elegirEmoji(p, () => { b.textContent = p.e || "➕"; guardar(); estado(); b.focus(); });
      else if ("oirp" in b.dataset) { if (p.en.trim()) J.decir(p.en, { rate: .85 }); }
      else if ("quitar" in b.dataset) { l.palabras.splice(+f.dataset.i, 1); guardar(); pintar(); }
      else if ("mas" in b.dataset) mas();
      else if ("pegar" in b.dataset) pegar(ps => { l.palabras = l.palabras.filter(x => !vacia(x)).concat(ps).slice(0, 300); guardar(); pintar(); });
      else if ("plurales" in b.dataset) {
        l.palabras.forEach(x => { if (x.en.trim() && !x.pl.trim()) x.pl = BANCO.plural(x.en.trim()); });
        guardar(); pintar(); J.aviso("🔢 Revisa los plurales y borra los que no se cuenten", 3500);
      } else if ("listo" in b.dataset) {
        l.palabras = l.palabras.filter(x => !vacia(x));
        // Una lista nueva y completa se elige sola para jugar
        if (nueva && lista_ok(l) && !activas().includes(l.id)) { cfg.vocab = [l.id]; J.guardarCfg(); }
        guardar(); indice();
      }
    };
  }

  function ventana(html) {
    const antes = document.activeElement;
    const capa = document.createElement("div"); capa.className = "capa";
    capa.innerHTML = `<div class="ventana" role="dialog" aria-modal="true" style="--c:var(--oro)">${html}</div>`;
    const cerrar = () => { capa.remove(); antes?.focus?.(); };
    capa.addEventListener("click", e => { if (e.target === capa || e.target.closest("[data-cerrar]")) cerrar(); });
    capa.addEventListener("keydown", e => { if (e.key === "Escape") cerrar(); });
    document.body.appendChild(capa);
    return { capa, cerrar };
  }
  function elegirEmoji(p, hecho) {
    const banco = VOCAB.map(v => ({ e: v.e, k: `${v.en} ${v.es}`.toLowerCase() }));
    const todos = banco.concat(EXTRA.filter(e => !banco.some(b => b.e === e)).map(e => ({ e, k: "" })));
    const { capa, cerrar } = ventana(`<h2>Elige un dibujo</h2>
      <div class="fila"><input id="eBus" class="voc-i" placeholder="Busca (cat, gato…) o pega aquí un emoji" aria-label="Buscar dibujo" autocomplete="off"><button class="btn" data-sin>Sin dibujo</button><button class="btn" data-cerrar>Cancelar</button></div>
      <div class="emojis" id="eGrid"></div>`);
    const pintar = () => {
      const t = $("#eBus").value.trim().toLowerCase();
      const r = EMOJI.test(t) ? [{ e: corta(t, 24) }] : t ? todos.filter(x => x.k.includes(t)) : todos;
      $("#eGrid").innerHTML = r.map(x => `<button data-e="${esc(x.e)}">${esc(x.e)}</button>`).join("") || `<p class="nota">Ningún dibujo con ese nombre. Puedes pegar cualquier emoji (en Windows, tecla Windows + punto) o dejarlo sin dibujo.</p>`;
    };
    pintar(); $("#eBus").oninput = pintar; $("#eBus").focus();
    capa.addEventListener("click", e => {
      const b = e.target.closest("[data-e]"), sin = e.target.closest("[data-sin]"); if (!b && !sin) return;
      p.e = b ? b.dataset.e : ""; cerrar(); hecho();
    });
  }
  function pegar(hecho) {
    const { capa, cerrar } = ventana(`<h2>Pegar lista</h2><p style="margin:0 0 .6rem">Una palabra por línea: <b>inglés, español, dibujo, plural</b>. Solo el inglés es imprescindible. También puedes copiar las columnas de Excel o Word.</p>
      <textarea id="tPeg" class="voc-i" rows="9" aria-label="Lista para pegar" placeholder="mask, máscara, 🎭, masks&#10;costume, disfraz&#10;parade = desfile"></textarea>
      <div class="fila" style="margin-top:.8rem"><button class="btn verde" data-ok>Añadir</button><button class="btn" data-cerrar>Cancelar</button></div>`);
    $("#tPeg").focus();
    $("[data-ok]", capa).onclick = () => { const ps = leerTexto($("#tPeg").value); cerrar(); if (ps.length) { hecho(ps); J.aviso(`✅ ${ps.length} palabras añadidas`); } };
  }

  aplicar();
  window.LISTAS = { todas: () => listas.filter(lista_ok).map(l => ({ id: l.id, n: l.n, palabras: utiles(l) })), abrir: indice, selector, leerTexto };
})();
