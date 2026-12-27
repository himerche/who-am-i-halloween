// Spooky Games · Fichas: tarjetas, unir, sopa de letras, bingo, examen y rúbricas para imprimir (o guardar en PDF) con el vocabulario de cada edición o lista.
(function () {
  const { esc, azar, elegir, barajar, tomar, numEn } = BANCO;
  const { $, $$, cfg } = J;

  /* ---------- de dónde salen las palabras y las frases ---------- */
  const palabraBanco = v => ({ en: v.en, es: v.es, e: v.e, pl: BANCO.plural(v.en) === v.en ? "" : BANCO.plural(v.en), lv: v.lv });
  function origenes() {
    const h = { id: "", n: "Halloween", es: "Halloween", icono: "🎃", palabras: BANCO.VOCAB.filter(v => v.cat === "halloween").map(palabraBanco), adiv: BANCO.ACERTIJOS,
      frases(lv, n) {
        const gen = { 1: ["colorDe", "can"], 2: ["can", "habitacion", "cuerpo", "dias", "meses"], 3: ["pasado", "hasGot", "continuo", "comparativo", "wh", "opuesto"] }[lv], r = [], ya = new Set();
        for (let k = 0; r.length < n && k < 200; k++) { const q = BANCO.G[gen[k % gen.length]](lv); if (ya.has(q.titulo)) continue; ya.add(q.titulo); r.push({ html: q.titulo, ops: q.opciones, ok: q.opciones[q.ok] }); }
        return r;
      } };
    const temas = Object.values(TEMAS).map(t => ({ id: t.id, n: t.n, es: t.es, icono: t.e, palabras: t.palabras, adiv: t.a,
      frases: (lv, n) => tomar(t.f.filter(f => f[0] === lv), n).map(([, , f, ok, mal]) => ({ html: esc(f).replace("___", "<u class='hu'></u>"), ops: barajar([ok, ...mal]), ok })) }));
    const listas = LISTAS.todas().map(l => ({ id: l.id, n: l.n, es: l.n, icono: "📚", palabras: l.palabras, adiv: null, frases: null }));
    return [h, ...temas, ...listas];
  }
  const dib = p => p.e ? `<span class="fe">${esc(p.e)}</span>` : `<span class="ft">${esc(p.es)}</span>`;
  const deNivel = (o, lv) => { const p = lv === 1 ? o.palabras.filter(x => (x.lv || 1) === 1) : o.palabras; return p.length >= 8 ? p : o.palabras; };
  const letras = p => p.en.toUpperCase().replace(/[^A-Z]/g, "");
  const ESTRELLAS = lv => "★".repeat(lv) + "☆".repeat(3 - lv);
  const hoja = (o, lv, tit, sub, cuerpo, clase = "") => `<section class="hoja ${clase}"><header><div><h1>${esc(tit)}</h1><p>${sub}</p></div><b class="hi">${o.icono} ${esc(o.n)}${lv ? `<small>${ESTRELLAS(lv)}</small>` : ""}</b></header>${cuerpo}</section>`;
  const datos = `<div class="datos"><span>Name</span><i></i><span>Class</span><i class="c"></i><span>Date</span><i class="c"></i></div>`;
  const trozos = (a, n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

  /* ---------- fichas: cada una devuelve { hojas, sol } ---------- */
  const F = {};
  F.tarjetas = { t: "🃏 Tarjetas", gen: (o, lv) => ({ hojas: trozos(deNivel(o, lv), 6).map(g => `<section class="hoja recorta"><div class="tarj">${g.map(p => `<div>${dib(p)}<b>${esc(p.en)}</b></div>`).join("")}</div></section>`) }) };
  F.unir = { t: "🔗 Unir", gen(o, lv) {
    const g = tomar(deNivel(o, lv), 8), d = barajar(g);
    return { hojas: [hoja(o, lv, "Look and match", "Une cada dibujo con su palabra.", datos + `<div class="unir">${g.map((p, i) => `<div>${dib(p)}<s></s></div><div><s></s><b>${esc(d[i].en)}</b></div>`).join("")}</div>`)] };
  } };
  F.escribir = { t: "✏️ Escribir", gen(o, lv) {
    const g = tomar(deNivel(o, lv), 10);
    const pista = p => [...p.en].map((c, i) => c === " " ? `<span class="hu esp"></span>` : /[a-z]/i.test(c) && (lv === 1 ? i % 2 : lv === 2 ? i : true) ? `<span class="hu l"></span>` : `<span class="l">${esc(c)}</span>`).join("");
    return { hojas: [hoja(o, lv, "Look and write", lv === 1 ? "Completa las letras que faltan." : lv === 2 ? "Escribe la palabra. Tienes la primera letra." : "Escribe la palabra. Cada raya es una letra.", datos + `<div class="escribe">${g.map((p, i) => `<div><em>${i + 1}</em>${dib(p)}<span class="pal">${pista(p)}</span></div>`).join("")}</div>`)],
      sol: ["Look and write", g.map((p, i) => `${i + 1}. ${p.en}`)] };
  } };
  F.sopa = { t: "🔍 Sopa de letras", gen(o, lv) {
    const N = lv === 1 ? 10 : lv === 2 ? 12 : 14, dirs = lv === 1 ? [[0, 1], [1, 0]] : lv === 2 ? [[0, 1], [1, 0], [1, 1]] : [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1]];
    const cand = tomar(deNivel(o, lv).filter(p => letras(p).length >= 3 && letras(p).length <= N), 99);
    let mejor = null;
    for (let k = 0; k < 20 && !(mejor && mejor.puestas.length >= (lv === 1 ? 8 : 10)); k++) {
      const c = Array.from({ length: N }, () => Array(N).fill("")), puestas = [];
      for (const p of cand) {
        if (puestas.length >= (lv === 1 ? 8 : 10)) break;
        const w = letras(p); if (puestas.some(q => letras(q.p).includes(w) || w.includes(letras(q.p)))) continue;
        for (let i = 0; i < 80; i++) {
          const [df, dc] = elegir(dirs), f = azar(N), x = azar(N), ff = f + df * (w.length - 1), fx = x + dc * (w.length - 1);
          if (ff < 0 || ff >= N || fx < 0 || fx >= N || [...w].some((l, j) => { const a = c[f + df * j][x + dc * j]; return a && a !== l; })) continue;
          [...w].forEach((l, j) => { c[f + df * j][x + dc * j] = l; }); puestas.push({ p, f, x }); break;
        }
      }
      if (!mejor || puestas.length > mejor.puestas.length) mejor = { c, puestas };
    }
    // El relleno no lleva vocales: así no aparece por azar ninguna palabra que no toca
    const g = mejor.c.map(f => f.map(l => l || elegir("BCDFGHJKLMNPQRSTVWXYZ")));
    return { hojas: [hoja(o, lv, "Word search", `Busca ${mejor.puestas.length} palabras.${lv === 1 ? " Están en horizontal → y en vertical ↓." : lv === 2 ? " También hay en diagonal ↘." : " Van en todas direcciones."}`, datos + `<div class="sopa" style="--n:${N}">${g.flat().map(l => `<span>${l}</span>`).join("")}</div>
      <div class="busca">${mejor.puestas.map(({ p }) => `<span>${dib(p)}${lv === 3 && p.e ? `<u class="hu m"></u>` : `<b>${esc(p.en)}</b>`}</span>`).join("")}</div>`)],
      sol: ["Word search (fila, columna de la primera letra)", mejor.puestas.map(({ p, f, x }) => `${p.en} (${f + 1}, ${x + 1})`)] };
  } };
  F.bingo = { t: "🎱 Bingo (24 cartones)", min: 6, gen(o, lv) {
    const base = deNivel(o, lv), pal = tomar(base.length >= 12 ? base : o.palabras, 20), l = pal.length >= 12 ? 3 : 2, ya = new Set(), cart = [];
    for (let k = 0; cart.length < 24 && k < 3000; k++) { const c = tomar(pal, l * l), id = c.map(p => p.en).sort().join(); if (ya.has(id) && k < 2000) continue; ya.add(id); cart.push(c); }
    return { hojas: trozos(cart, 4).map(g => `<section class="hoja recorta"><div class="bingos">${g.map(c => `<div class="bingo"><h2>${o.icono} BINGO</h2><div style="--l:${l}">${c.map(p => `<span>${dib(p)}</span>`).join("")}</div></div>`).join("")}</div></section>`)
      .concat(hoja(o, 0, "Bingo: palabras para cantar", "Para el profe. Recórtalas y sácalas de una bolsa, o táchalas según las digas.", `<div class="cantar">${pal.map(p => `<span>${dib(p)}<b>${esc(p.en)}</b><small>${esc(p.es)}</small></span>`).join("")}</div>`)) };
  } };
  F.examen = { t: "📝 Examen", min: 8, gen(o, lv) {
    const pool = barajar(deNivel(o, lv)), con = n => { const r = pool.splice(0, n); while (r.length < n) { const x = elegir(o.palabras); if (!r.includes(x)) r.push(x); } return r; };
    const sol = [], sn = i => `<em>${i + 1}</em>`;
    const oir = con(5), orden = barajar(oir);
    let h = `<h2>1. Listen and number <small>/ 2</small></h2><p class="ins">Escucha a tu profe y escribe el número (1–5).</p><div class="oir">${oir.map(p => `<div>${dib(p)}<i></i></div>`).join("")}</div>`;
    sol.push(["1. Lee en voz alta, dos veces cada una", orden.map((p, i) => `${i + 1}. ${p.en}`)]);
    const voc = con(5);
    if (lv === 1) {
      h += `<h2>2. Look and circle <small>/ 2</small></h2><p class="ins">Rodea la palabra correcta.</p><div class="circ">${voc.map((p, i) => `<div>${sn(i)}${dib(p)}<span>${barajar([p, ...tomar(o.palabras.filter(x => x.en !== p.en && x.e !== p.e), 2)]).map(x => `<b>${esc(x.en)}</b>`).join("")}</span></div>`).join("")}</div>`;
    } else h += `<h2>2. Look and write <small>/ 2</small></h2><p class="ins">Escribe la palabra.</p><div class="mira">${voc.map((p, i) => `<div>${sn(i)}${dib(p)}<u class="hu m"></u></div>`).join("")}</div>`;
    sol.push(["2", voc.map((p, i) => `${i + 1}. ${p.en}`)]);
    const fr = o.frases ? o.frases(lv, 5) : tomar(o.palabras.filter(p => p.es), 5).map(p => { const f = tomar(o.palabras.filter(x => x.en !== p.en && x.es !== p.es), 2); return { html: `<b>${esc(p.es)}</b> =`, ops: barajar([p, ...f]).map(x => x.en), ok: p.en }; });
    h += `<h2>3. Read and circle <small>/ 2</small></h2><p class="ins">Rodea la opción correcta.</p><div class="lee">${fr.map((q, i) => `<div>${sn(i)}<span>${q.html}</span><span class="ops">${q.ops.map(x => `<b>${esc(x)}</b>`).join("")}</span></div>`).join("")}</div>`;
    sol.push(["3", fr.map((q, i) => `${i + 1}. ${q.ok}`)]);
    if (o.adiv && lv > 1) {
      const a = tomar(o.adiv, 4), caja = barajar([...a, ...tomar(o.adiv.filter(x => !a.some(y => y[1] === x[1])), 2)]);
      h += `<h2>4. Read and guess <small>/ 2</small></h2><p class="ins">Lee y escribe la palabra. Sobran dos.</p><p class="caja">${caja.map(x => esc(x[1])).join(" · ")}</p><div class="lee">${a.map((x, i) => `<div>${sn(i)}<span>${esc(x[0])}</span><u class="hu m"></u></div>`).join("")}</div>`;
      sol.push(["4", a.map((x, i) => `${i + 1}. ${x[1]}`)]);
    } else {
      const c = tomar(o.palabras.filter(p => p.pl && p.e && (p.lv || 1) <= lv), 4).map(p => ({ p, n: 2 + azar(lv === 1 ? 7 : 9) }));
      if (c.length === 4) {
        h += `<h2>4. Count and write <small>/ 2</small></h2><p class="ins">Cuenta y escribe el número con letras.</p><div class="cuenta">${c.map(({ p, n }, i) => `<div>${sn(i)}<span class="mu">${esc(p.e).concat(" ").repeat(n)}</span><span><u class="hu m"></u> ${esc(p.pl)}</span></div>`).join("")}</div>`;
        sol.push(["4", c.map(({ p, n }, i) => `${i + 1}. ${numEn(n)} ${p.pl}`)]);
      } else {
        const d = tomar(o.palabras.filter(p => letras(p).length > 3), 4), mez = w => { let r = w; for (let k = 0; k < 20 && r === w; k++) r = barajar([...w]).join(""); return r; };
        h += `<h2>4. Order the letters <small>/ 2</small></h2><p class="ins">Ordena las letras.</p><div class="lee">${d.map((p, i) => `<div>${sn(i)}<span>${[...mez(letras(p))].join(" ")}</span><u class="hu m"></u></div>`).join("")}</div>`;
        sol.push(["4", d.map((p, i) => `${i + 1}. ${p.en}`)]);
      }
    }
    const tema = esc(o.n);
    h += lv === 1 ? `<h2>5. Draw and write <small>/ 2</small></h2><p class="ins">Dibuja tu favorito y completa.</p><div class="dibuja"><div></div><p>My favourite word is <u class="hu m"></u>.<br><br>It is <u class="hu m"></u>.</p></div>`
      : `<h2>5. Write <small>/ 2</small></h2><p class="ins">${lv === 2 ? `Escribe tres frases sobre este tema: <b>${tema}</b>. Usa <i>There is, I like, I have got</i> o <i>can</i>.` : `Escribe un texto de 40–50 palabras sobre este tema: <b>${tema}</b>. Usa al menos tres palabras del tema y un verbo en pasado.`}</p><div class="rayas">${"<i></i>".repeat(lv === 2 ? 4 : 6)}</div>`;
    sol.push(["5", [lv === 1 ? "Dibujo reconocible: 1 punto. Las dos frases completas: 1 punto." : lv === 2 ? "Respuesta libre. Tres frases que se entienden: 1 punto. Gramática y ortografía: 1 punto." : "Respuesta libre. Contenido y vocabulario del tema: 1 punto. Gramática, pasado y ortografía: 1 punto."]]);
    const total = `<p class="total">Total: <u class="hu"></u> / 10</p>`, corte = h.indexOf("<h2>4.");
    return { hojas: [hoja(o, lv, `${o.n} test`, "Five parts · 10 points", datos + h.slice(0, corte)), hoja(o, lv, `${o.n} test`, "Page 2", h.slice(corte) + total)],
      sol: [`Examen ${ESTRELLAS(lv)}`, sol.map(([t, a]) => `<b>${t}</b>${/^\d$/.test(t) ? ")" : ":"} ${a.map(esc).join(" · ")}`), true] };
  } };
  const RUB = {
    "Expresión oral · Speaking": [["Vocabulario", "Usa muchas palabras del tema sin ayuda", "Usa las palabras principales", "Usa algunas con ayuda visual", "Necesita que se las digan"], ["Pronunciación", "Se le entiende siempre", "Se le entiende casi siempre", "Cuesta entender algunas palabras", "Cuesta entenderle"], ["Fluidez", "Habla con frases completas", "Usa frases cortas", "Usa palabras sueltas", "Solo repite"], ["Interacción", "Pregunta y responde", "Responde sin ayuda", "Responde con ayuda", "Aún no responde"]],
    "Expresión escrita · Writing": [["Contenido", "Completo y con detalles", "Responde a lo que se pide", "Responde a una parte", "Muy incompleto"], ["Vocabulario", "Variado y del tema", "Suficiente", "Escaso o repetido", "Apenas usa el del tema"], ["Gramática", "Casi sin errores", "Errores que no impiden entender", "Errores que a veces confunden", "No se entiende"], ["Ortografía", "Correcta", "Pocos errores", "Bastantes errores", "Muchos errores"]],
    "Juego en equipo · Teamwork": [["Usa el inglés", "Siempre que juega", "Casi siempre", "Cuando se le recuerda", "Casi nunca"], ["Participa", "Aporta y anima a los demás", "Aporta ideas", "Participa poco", "No participa"], ["Respeta turnos", "Siempre", "Casi siempre", "A veces", "Le cuesta"], ["Gana y pierde bien", "Felicita a los demás", "Lo acepta", "Se enfada a veces", "Necesita ayuda"]] };
  F.rubricas = { t: "📊 Rúbricas", gen(o) {
    const tabla = f => `<table class="rub"><tr><th></th><th>4 · Excelente</th><th>3 · Bien</th><th>2 · En proceso</th><th>1 · Iniciado</th></tr>${f.map(([c, ...n]) => `<tr><th>${c}</th>${n.map(x => `<td>${x}</td>`).join("")}</tr>`).join("")}</table>`;
    const puedo = [`I can say 10 words about ${esc(o.n)}.`, "I can understand the words when I listen.", "I can read and write the words.", "I can make a sentence.", "I speak English when I play.", "I help my team."];
    return { hojas: [hoja(o, 0, "Rúbricas de evaluación", "Cada criterio vale de 1 a 4. Nota sobre 10 = suma ÷ 16 × 10.", Object.entries(RUB).map(([t, f]) => `<h2>${t}</h2>${tabla(f)}`).join("")),
      hoja(o, 0, "Registro de la clase", "O = oral · E = escrita · J = juego en equipo. Anota la suma de cada rúbrica (4 a 16).", `<table class="reg"><tr><th>Nombre</th><th>O</th><th>E</th><th>J</th><th>Examen</th><th>Observaciones</th></tr>${"<tr><td></td><td></td><td></td><td></td><td></td><td></td></tr>".repeat(26)}</table>`),
      hoja(o, 0, "I can... 😀 😐 😟", "Autoevaluación. Colorea la cara que mejor te describe.", datos + `<div class="puedo">${puedo.map(x => `<div><span>${x}</span><b>😀</b><b>😐</b><b>😟</b></div>`).join("")}</div><h2>My favourite game was...</h2><div class="rayas"><i></i></div><h2>I want to learn more about...</h2><div class="rayas"><i></i></div>`)] };
  } };

  // Unidad didáctica de 6 sesiones que encaja los juegos y las fichas
  F.unidad = { t: "🗓️ Unidad didáctica", gen(o, lv) {
    const t = TEMAS[o.id], hw = o.id === "", casa = t ? t.casa.n : hw ? "Haunted House" : "Haunted House", dice = t ? t.dice.n : "Monster Says", memo = t ? t.memo : "Spooky Memory";
    const pal = deNivel(o, lv).map(p => p.en), curso = ["1.º y 2.º", "3.º y 4.º", "5.º y 6.º"][lv - 1], est = "⭐".repeat(lv);
    const gram = t ? [...new Set(t.f.filter(f => f[0] === lv).map(f => f[1]))] : hw ? { 1: ["Colours", "Numbers", "Feelings", "Can"], 2: ["Can / can't", "There is / there are", "Prepositions", "Days and months", "Weather"], 3: ["Past simple", "Comparatives", "Have got", "Present continuous", "Questions"] }[lv] : ["Las estructuras que estéis trabajando en clase"];
    const obj = { 1: ["Reconocer las palabras del tema al oírlas y decirlas en voz alta.", "Leer palabras sueltas con apoyo de dibujos.", "Seguir órdenes sencillas y participar en los juegos en inglés."],
      2: ["Entender y usar las palabras del tema en frases cortas.", "Escribir palabras y tres frases sencillas.", "Preguntar y responder durante los juegos."], 3: ["Entender y producir textos breves sobre el tema.", "Escribir un texto de 40–50 palabras con un verbo en pasado.", "Describir, comparar y hacer preguntas a los compañeros."] }[lv];
    const s = [["Presentar", "Enseña las tarjetas y di cada palabra; la clase repite con distintas voces.", `${dice}, órdenes ${est}.`, "Pega las tarjetas por el aula: di una palabra y la señalan."],
      ["Reconocer", "Repaso rápido: ¿qué tarjeta falta?", "Flashlight en «What is it?».", "Ficha Look and match."],
      ["Practicar", `${memo} con toda la clase (8 parejas).`, "Bingo: primero cantas tú, luego un alumno.", "Ficha Word search."],
      ["Construir frases", "Escribe tres frases del tema en la pizarra y borra una palabra.", `${casa}, preguntas ${est}.`, "Ficha Look and write."],
      ["Crear y hablar", "Repaso con Flashlight en «What can you see?».", "Monster Maker: escuchar y dibujar; después, crear y presentar.", "Rúbrica oral mientras presentan."],
      ["Evaluar", "Repaso de dos minutos con las tarjetas.", "Examen (25–30 min).", "Autoevaluación I can... y juego final a elegir."]];
    return { hojas: [hoja(o, lv, "Unidad didáctica", `${esc(o.es)} · ${curso} de Primaria · 6 sesiones de 45 minutos`, `<h2>Objetivos</h2><ul>${obj.map(x => `<li>${x}</li>`).join("")}</ul>
        <h2>Vocabulario</h2><p>${pal.slice(0, 36).map(esc).join(", ")}${pal.length > 36 ? "…" : ""}.</p><h2>Estructuras</h2><p>${gram.map(esc).join(" · ")}.</p>
        <h2>Competencias específicas (Lengua Extranjera)</h2><p>Comprensión: Flashlight, ${esc(dice)}, examen partes 1 y 3. Producción: Monster Maker, examen parte 5. Interacción: ${esc(casa)} y ${esc(memo)}. Interculturalidad: conversación sobre el tema en la sesión 1.</p>
        <h2>Evaluación</h2><p>Examen 40 % · Rúbrica oral 30 % · Rúbrica escrita 15 % · Juego en equipo 15 %. Es una propuesta: ajústala a tu programación y al currículo de tu comunidad.</p>
        <h2>Atención a la diversidad</h2><ul><li>Cada equipo elige la dificultad en ${esc(casa)}: en el mismo grupo pueden jugar niveles distintos.</li><li>Apoyo: ficha del nivel anterior, palabras de ayuda en Flashlight y comodines.</li><li>Ampliación: ficha del nivel siguiente o crear una lista propia en Mis listas.</li><li>Sensibilidad al ruido: baja la música y desactiva ${hw ? "los sustos" : "las sorpresas"} en los ajustes.</li></ul>`),
      hoja(o, lv, "Sesión a sesión", "Unos 10 minutos para empezar, 20 para el centro y 10 para cerrar.", `<table class="ses"><tr><th>Sesión</th><th>Para empezar</th><th>Actividad central</th><th>Para cerrar</th></tr>${s.map(([n, ...c], i) => `<tr><th>${i + 1}. ${n}</th>${c.map(x => `<td>${esc(x)}</td>`).join("")}</tr>`).join("")}</table><h2>Notas</h2><div class="rayas">${"<i></i>".repeat(5)}</div>`)] };
  } };
  F.guia = { t: "📘 Guía para docentes", gen(o) {
    const t = TEMAS[o.id], j = [[t ? t.casa.n : "Haunted House", "Vocabulario y gramática", "10–20 min", "Tablero por equipos. Responden, tiran el dado y avanzan."], ["Flashlight", "Hablar y contar", "10–15 min", "Adivinar lo que se esconde en la oscuridad."], [t ? t.dice.n : "Monster Says", "Escuchar y moverse", "5–15 min", "Simón dice y baile con parada. Toda la clase de pie."],
      ["Monster Maker", "Escuchar, dibujar y describir", "10–20 min", "Dibujar lo que se oye, construirlo o presentar el tuyo."], [t ? t.memo : "Spooky Memory", "Leer y recordar", "10–15 min", "Parejas de dibujo y palabra, contrarios, plurales..."]];
    return { hojas: [hoja(o, 0, "Guía para docentes", "Todo lo que necesitas para la primera clase.", `<h2>Antes de empezar</h2><ul><li>Un ordenador con proyector o pizarra digital y altavoces. Mejor con Chrome o Edge.</li><li>Elige la edición arriba, pon nombre a los equipos y prueba el sonido.</li><li>Pulsa <b>F</b> para pantalla completa. Los números del teclado sirven para responder.</li><li>Ábrelo una vez con internet: después también funciona sin conexión en ese navegador.</li></ul>
      <h2>Los juegos</h2><table><tr><th>Juego</th><th>Qué trabaja</th><th>Duración</th><th>En qué consiste</th></tr>${j.map(f => `<tr>${f.map((x, i) => i ? `<td>${esc(x)}</td>` : `<th>${esc(x)}</th>`).join("")}</tr>`).join("")}</table>
      <h2>Niveles</h2><p>⭐ 1.º y 2.º · ⭐⭐ 3.º y 4.º · ⭐⭐⭐ 5.º y 6.º. Son orientativos: elige el que le vaya bien a tu grupo.</p>
      <h2>Tu propio vocabulario</h2><p>En <b>Mis listas</b> puedes escribir o pegar palabras desde Excel. Se guardan solo en ese navegador; con <b>Guardar copia</b> las pasas a otro ordenador o a un compañero.</p>
      <h2>Fichas</h2><p>Elige edición, nivel y material, y pulsa <b>Imprimir</b>. <b>Otra versión</b> cambia las preguntas: sirve para hacer un examen A y otro B. Imprime cada versión antes de generar la siguiente, porque sus soluciones van en la última página.</p>
      <h2>Trucos</h2><ul><li>Pide siempre la respuesta en voz alta y en inglés antes de pulsar.</li><li>Rota quién habla en cada equipo para que participen todos.</li><li>Corta el juego cuando mejor vaya: querrán repetir.</li></ul>`)] };
  } };

  function generar(o, lv, tipos) {
    const sol = [];
    let h = "";
    for (const k of Object.keys(F).filter(k => tipos.includes(k) && o.palabras.length >= (F[k].min || 4))) { const r = F[k].gen(o, lv); h += r.hojas.join(""); if (r.sol) sol.push(r.sol); }
    if (sol.length) h += hoja(o, lv, "Soluciones", "Para el profe.", sol.map(([t, a, html]) => `<h2>${esc(t)}</h2>${html ? a.map(x => `<p>${x}</p>`).join("") : `<p>${a.map(esc).join(" · ")}</p>`}`).join(""), "sol");
    return h;
  }

  /* ---------- pantalla ---------- */
  const st = { tipos: ["unir", "escribir", "sopa"], lv: 1, origen: null };
  function abrir() {
    const esce = J.pantalla("🖨️ Fichas"), os = origenes();
    if (!os.some(o => o.id === st.origen)) st.origen = cfg.tema || "";
    const chip = (g, v, t, si, no) => `<button class="chip" data-g="${g}" data-v="${v}" aria-pressed="${si}" ${no ? "disabled" : ""}>${t}</button>`;
    const pintar = () => {
      const o = os.find(x => x.id === st.origen);
      const pocas = Object.keys(F).filter(k => o.palabras.length < (F[k].min || 4));
      $("#fCtl").innerHTML = `<div class="opc"><b>📚 Vocabulario</b><div class="chips">${os.map(x => chip("origen", x.id, `${x.icono} ${esc(x.es)}`, x === o)).join("")}</div></div>
        <div class="opc"><b>⭐ Nivel</b><div class="chips">${[[1, "⭐ 1.º–2.º"], [2, "⭐⭐ 3.º–4.º"], [3, "⭐⭐⭐ 5.º–6.º"]].map(([v, t]) => chip("lv", v, t, st.lv === v)).join("")}</div></div>
        <div class="opc"><b>📄 Qué imprimir</b><div class="chips">${Object.entries(F).map(([k, f]) => chip("tipos", k, f.t, st.tipos.includes(k) && !pocas.includes(k), pocas.includes(k))).join("")}</div></div>
        ${pocas.length ? `<p class="nota" style="margin:0">Esta lista tiene pocas palabras para: ${pocas.map(k => F[k].t).join(", ")}.</p>` : ""}`;
      $("#hojas").innerHTML = generar(o, st.lv, st.tipos);
      const n = $$("#hojas .hoja").length;
      $("#fN").textContent = n ? `${n} ${n === 1 ? "página" : "páginas"} A4. Para guardarlo en PDF, pulsa Imprimir y elige «Guardar como PDF».` : "Elige al menos una ficha.";
      $("[data-imp]").disabled = !n;
    };
    esce.innerHTML = `<div class="prep no-imp" style="--c:var(--calabaza)"><div class="cab"><span class="ico">🖨️</span><div><h2>Fichas</h2><p>Material para imprimir a juego con cada edición o con tus listas.</p></div></div>
      <div class="panel" id="fCtl" style="display:grid;gap:1rem"></div>
      <div class="fila"><button class="btn verde gigante" data-imp>🖨️ Imprimir</button><button class="btn" data-otra>🔀 Otra versión</button><button class="btn" data-todo>📦 Paquete completo</button><button class="btn" data-menu>⬅ Menú</button></div>
      <p class="nota centro" id="fN" role="status" style="margin:0"></p></div><div class="hojas" id="hojas"></div>`;
    pintar();
    esce.onclick = e => {
      const b = e.target.closest("button"); if (!b) return;
      const { g, v } = b.dataset;
      if (g === "origen") st.origen = v;
      else if (g === "lv") st.lv = +v;
      else if (g === "tipos") st.tipos = st.tipos.includes(v) ? st.tipos.filter(x => x !== v) : [...st.tipos, v];
      else if ("todo" in b.dataset) st.tipos = Object.keys(F);
      else if ("imp" in b.dataset) { try { window.contar?.("fichas impresas"); } catch {} print(); return; }
      else if ("menu" in b.dataset) { J.menu(); return; }
      pintar();
    };
  }
  window.FICHAS = { abrir, generar, origenes, tipos: Object.keys(F) };
})();
