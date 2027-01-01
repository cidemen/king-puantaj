(function () {
  const K = window.King, A = window.Art, $app = document.getElementById("app"), $toast = document.getElementById("toast"), $ask = document.getElementById("ask");
  const N = window.AndroidKing || null;   // the Android shell (android/), missing in a browser
  const P = window.KingTable || null;     // the shared game for several screens (table/), missing in the phone app
  const KEY = "king.v1", COLORS = ["#b3202c", "#1f5f9e", "#17794a", "#b8730c"];
  // ---------- saved data
  // kept twice on Android: the web engine writes its own storage late, so the app also writes a file at once. The newest copy wins
  let D = { lang: "tr", games: [], active: null }, hurt = false;
  { const raw = []; try { if (N && N.kept) raw.push(N.kept()); } catch (e) {} try { raw.push(localStorage.getItem(KEY)); } catch (e) {}
    const read = (s) => { try { return JSON.parse(s); } catch (e) { return null; } }, L = raw.filter(Boolean).map((s) => ({ s, d: K.clean(read(s)) })).sort((a, b) => b.d.at - a.d.at || a.d.bad - b.d.bad);
    if (L.length) { const { s, d } = L.find((x) => !x.d.bad) || L[0]; if (d.bad) { hurt = true; try { localStorage.setItem(KEY + ".broken", s); } catch (e) {} } D = { lang: d.lang, games: d.games, active: d.active }; } }
  function store(d) { const s = JSON.stringify({ ...d, at: Date.now() }); let ok = false; try { ok = !!(N && N.keep && N.keep(s)); } catch (e) {} try { localStorage.setItem(KEY, s); ok = true; } catch (e) {} if (!ok) toast(t("saveFail")); }
  function save() { if (P) return P.keep(D); store(D); }
  const game = (id) => D.games.find((g) => g.id === id) || null, live = () => game(D.active);
  let setup = null, edit = null, seen = "", redo = null, gone = null, turned = -1e9;      // new-game form, round being corrected, last screen, question, numbers just cleared, when the screen last changed
  let pad = { key: "", on: -1, set: [], man: false };      // the number buttons: whose are open, who has been given a number
  const form = (names = ["", "", "", ""]) => ({ names, start: null, err: "", prev: D.active });
  // ---------- helpers
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const W = () => WORDS[D.lang];
  const t = (k, v = {}) => { let s = k.split(".").reduce((o, x) => o[x], W()); for (const x in v) s = s.replaceAll("{" + x + "}", v[x]); return s; };
  const num = (n) => (n < 0 ? "−" + -n : n > 0 ? "+" + n : "0");
  const cls = (n) => (n < 0 ? "neg" : n > 0 ? "pos" : "");
  const go = (h) => { if (location.hash === h) draw(); else location.hash = h; };
  const btn = (a, label, c = "", v = "", x = "") => `<button class="${c}" data-a="${a}" data-v="${esc(v)}" ${x}>${label}</button>`;
  const icon = (d) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const I = { back: "M15 5l-7 7 7 7", undo: "M9 7 4 12l5 5M4 12h11a5 5 0 0 1 0 10h-2", del: "M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13" };
  let tt; function toast(msg, undo) { $toast.innerHTML = `<span>${esc(msg)}</span>` + (undo ? btn(undo === true ? "undo" : undo, t("undo")) : ""); $toast.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => $toast.classList.remove("on"), undo ? 6000 : 2600); }
  const head = (title, to = "#/", right = "") => `<header class="top"><a class="round" href="${to}" aria-label="${t("back")}">${icon(I.back)}</a><h1>${title}</h1>${right}</header>`;
  const date = (ms, long) => new Date(ms).toLocaleDateString(D.lang === "tr" ? "tr-TR" : "en-GB", { day: "numeric", month: long ? "long" : "short", year: "numeric" });
  const marks = (g, p) => { const u = K.used(g, p); return `<span class="marks" aria-hidden="true">${[0, 1, 2].map((i) => `<i class="o ${i < u.ceza ? "f" : ""}"></i>`).join("")}<s></s>${[0, 1].map((i) => `<i class="d ${i < u.koz ? "f" : ""}"></i>`).join("")}</span>`; };
  const known = () => { const m = new Map(); for (const g of D.games) for (const n of g.names) { const k = n.toLocaleLowerCase("tr"); if (!m.has(k)) m.set(k, n); } return [...m.values()]; };

  // ---------- screens
  const V = {};
  const offer = (c) => (P && P.phone ? `<a class="${c}" href="#/join">${t("letJoin")}${P.joined() ? `<small>${P.joined()}</small>` : ""}</a>` : N && N.hostStart && !P ? btn("hostOn", t("letJoin"), c) : "");   // this Android phone can hold the game for the others
  V.home = () => { const g = live(), on = g && !K.isDone(g);
    return `<main class="home"><div class="fan">${A.plain("2r")}${A.plain("Qm")}${A.king()}</div><h1>King<small>Puantaj</small></h1><p class="tag">${t("tagline")}</p>
      <nav>${on ? `<a class="btn gold" href="#/play">${t("resume")}<small>${g.names.map(esc).join(", ")} · ${g.rounds.length}/20</small></a>` : ""}
      ${btn("new", t("newGame"), "btn " + (on ? "line" : "gold"))}${offer("btn line")}<a class="btn line" href="#/how">${t("how")}</a>
      <div class="row3"><a href="#/history">${t("history")}</a><a href="#/stats">${t("stats")}</a><a href="#/options">${t("options")}</a></div></nav></main>`; };

  V.setup = () => { if (setup && setup.id && !game(setup.id)) setup = null; const s = setup ||= form(), pool = known().filter((n) => !s.names.some((x) => x.trim().toLocaleLowerCase("tr") === n.toLocaleLowerCase("tr"))).slice(0, 8);
    return head(t(s.id ? "namesTitle" : "newGame"), "#/" + (s.from || "")) + `<main><section><h2>${t("seats")}</h2><p class="hint">${t("seatsHint")}</p>
      <div class="felt"><svg class="arrow" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 82A32 32 0 1 0 18 50"/><path d="M9 42l9 9 9-9"/></svg>
      ${[0, 1, 2, 3].map((i) => `<label class="seat s${i}"><span>${t("player", { n: i + 1 })}</span><input data-i="${i}" maxlength="12" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="${i < 3 ? "next" : "done"}" value="${esc(s.names[i])}" aria-label="${t("nameOf", { n: i + 1 })}"></label>`).join("")}</div>
      ${pool.length ? `<p class="hint">${t("known")}</p><div class="chips">${pool.map((n) => btn("known", esc(n), "chip", n)).join("")}</div>` : ""}</section>
      <section><h2>${A.mini("2r")} ${t("starter")}</h2><p class="hint">${t("starterHint")}</p><div class="four" role="group">${[0, 1, 2, 3].map((i) => btn("starter", esc(s.names[i].trim() || t("player", { n: i + 1 })), "opt" + (s.start === i ? " on" : ""), i, `aria-pressed="${s.start === i}"`)).join("")}</div></section></main>
      <footer>${s.err ? `<p class="err" role="alert">${t(s.err)}</p>` : ""}${btn("begin", t(s.id ? "save" : "start"), "btn gold")}</footer>`; };

  const strip = (g, cur) => `<div class="strip">${K.totals(g).map((p, k) => `<div class="${k === cur ? "cur" : ""}"><b>${esc(g.names[k])}</b><span class="tot ${cls(p)}">${num(p)}</span>${marks(g, k)}</div>`).join("")}</div>`;
  // while a hand is played: everyone's total, and one tap to the sheet
  const mini = (g, d) => `<a class="strip tots" href="#/sheet" aria-label="${t("sheet")}: ${K.totals(g).map((p, k) => esc(g.names[k]) + " " + num(p)).join(", ")}">${K.totals(g).map((p, k) => `<div class="${k === d ? "cur" : ""}"><b>${esc(g.names[k])}</b><span class="tot ${cls(p)}">${num(p)}</span></div>`).join("")}</a>`;
  const tabs = (on) => `<div class="tabs"><a href="#/play" class="${on === "play" ? "on" : ""}">${t("table")}</a><a href="#/sheet" class="${on === "sheet" ? "on" : ""}">${t("sheet")}</a></div>`;
  const gcard = (g, i, x, act) => { const why = K.blocked(g, i, x), n = K.used(g, 0, i).types[x] || 0;
    return `<button class="gcard ${x}" data-a="${act}" data-v="${x}" ${why ? "disabled" : ""}><strong>${t("g." + x)}</strong><span class="pic">${A.game[x]}</span><em>${num(K.GAMES[x].p)}</em><small>${why ? t("why." + why) : x === "koz" ? "" : t("used", { n })}</small></button>`; };

  V.play = () => { const g = live(); if (!g) return V.home(); if (K.isDone(g)) return V.end(g); if (g.draft) return entry(g, g.rounds.length, g.draft, false);
    const i = g.rounds.length, d = K.declarer(g, i), u = K.used(g, d);
    return bar(g, i) + `<main>${strip(g, d)}<section class="turn"><h2>${t("turn", { name: esc(g.names[d]) })}</h2><p class="hint">${t("rightsLeft", { c: 3 - u.ceza, k: 2 - u.koz })}</p></section>
      <div class="grid">${[...K.CEZA, "koz"].map((x) => gcard(g, i, x, "pick")).join("")}</div>
      ${i ? `<p class="center">${btn("undo", icon(I.undo) + t("undoLast"), "text")}</p>` : ""}${P ? "" : `<p class="center">${offer("text")}</p>`}</main>` + tabs("play"); };
  const bar = (g, i, see) => `<header class="top"><a class="round" href="#/" aria-label="${t("home")}">${icon(I.back)}</a><h1>${t("round", { n: i + 1 })} <small>${t("of")}</small></h1>${see ? `<a class="see" href="#/sheet">${t("sheet")}</a>` : `<span class="prog"><i style="width:${(i / 20) * 100}%"></i></span>`}</header>`;

  function entry(g, i, r, fix) { const G = K.GAMES[r.g], left = K.left(r), ok = K.valid(g, i, r), unit = t("unit." + r.g), d = K.declarer(g, i), pts = K.points(r), key = [g.id, i, r.g, !!fix].join("/");
    if (pad.key !== key) pad = { key, on: fix || r.back || K.sum(r.c) ? -1 : 0, set: [], man: false }; if (left <= 0 && !pad.man) pad.on = -1;
    const keys = (k) => `<div class="keys ${r.g}">${[...Array(G.n + 1).keys()].map((n) => btn("set", n, "nkey" + (n === r.c[k] ? " on" : ""), k + ":" + n, n > r.c[k] + Math.max(0, left) ? "disabled" : "")).join("")}${left > 0 ? btn("rest", `${t("rest")} · ${left}`, "rest", k) : ""}</div>`;
    return (fix ? head(t("edit", { n: i + 1 }), "#/" + fix) : bar(g, i, true)) + `<main class="entry">${fix ? "" : mini(g, d)}<section class="what ${r.g}"><span class="pic">${r.g === "koz" ? (r.suit ? A.suit(r.suit, "big") : A.game.koz) : A.game[r.g]}</span><div><h2>${t("g." + r.g)}</h2><p>${esc(g.names[d])} ${t("chose")}</p><p class="hint">${t("rule." + r.g)}</p></div></section>
      ${fix ? `<div class="chips">${[...K.CEZA, "koz"].filter((x) => x === r.g || !K.blocked(g, i, x)).map((x) => btn("regame", t("g." + x), "chip" + (x === r.g ? " on" : ""), x)).join("")}</div>` : ""}
      ${r.g === "koz" ? `<section><h2>${t("pickSuit")}</h2><div class="four">${K.SUITS.map((s) => btn("suit", A.suit(s) + `<span>${t("suit." + s)}</span>`, "opt suitb" + (r.suit === s ? " on" : ""), s, `aria-pressed="${r.suit === s}"`)).join("")}</div></section>` : ""}
      <section><h2>${r.g === "rifki" ? t("whoRifki") : t("howMany", { unit })}</h2>
      ${r.g === "rifki" ? `<div class="two">${g.names.map((n, k) => btn("rifki", `<b>${esc(n)}</b>${r.c[k] ? `<span class="neg">−320</span>` : ""}`, "opt" + (r.c[k] ? " on" : ""), k, `aria-pressed="${!!r.c[k]}"`)).join("")}</div>`
      : `<div class="rows">${g.names.map((n, k) => `<div class="prow ${pad.on === k ? "open" : ""}"><div class="who"><b>${esc(n)}</b><span class="${cls(pts[k])}">${num(pts[k])}</span></div>
          ${btn("less", "−", "step", k, `aria-label="${t("less", { name: esc(n) })}" ${r.c[k] ? "" : "disabled"}`)}<button class="num" data-a="num" data-v="${k}" aria-expanded="${pad.on === k}" aria-label="${t("pickNum", { name: esc(n) })}"><output>${r.c[k]}${P && r.ok && r.ok[k] ? "<sup>✓</sup>" : ""}</output></button>${btn("more", "+", "step", k, `aria-label="${t("more", { name: esc(n) })}" ${left > 0 ? "" : "disabled"}`)}${pad.on === k ? keys(k) : ""}</div>`).join("")}</div>`}</section></main>
      <footer>${r.g === "rifki" ? "" : `<p class="left ${left ? "" : "ok"}" role="status">${left < 0 ? t("tooMany", { n: -left, unit }) : left ? t("remaining", { n: left, unit }) : r.g === "koz" && !r.suit ? t("needSuit") : t("complete", { n: G.n, unit })}</p>`}
        <div class="duo">${btn(fix ? "cancelEdit" : "unpick", fix ? t("cancel") : t("other"), "btn line")}${btn("save", fix ? t("saveEdit") : t("save"), "btn gold", "", ok ? "" : "disabled")}</div></footer>`; }

  const table = (g, tap) => { const c = K.totals(g, "ceza"), z = K.totals(g, "koz"), all = K.totals(g), sumRow = (l, a, x) => `<tr class="sum ${x}"><th colspan="2">${l}</th>${a.map((p) => `<td class="${cls(p)}">${num(p)}</td>`).join("")}</tr>`;
    const leftRow = (l, kind) => K.isDone(g) ? "" : `<tr class="remain"><th colspan="2">${l}</th><td colspan="4">${num(K.remaining(g, kind))}</td></tr>`;
    const rows = K.sheet(g).map((r, n) => { const R = g.rounds[r.i], d = R ? K.declarer(g, r.i) : -1;
      return `<tr class="${R ? "played" : ""} ${n % 2 ? "alt" : ""}" ${R && tap ? `data-a="fix" data-v="${r.i}" tabindex="0" role="button" aria-label="${t("edit", { n: r.i + 1 })}: ${t("g." + r.g)}, ${g.names.map((n, k) => esc(n) + " " + num(K.points(R)[k])).join(", ")}"` : ""}><td class="no">${n + 1}</td><th>${t("g." + r.g)}${R && R.suit ? A.suit(R.suit) : ""}</th>${[0, 1, 2, 3].map((k) => R ? `<td class="${cls(K.points(R)[k])} ${k === d ? "chose" : ""}">${num(K.points(R)[k])}</td>` : "<td></td>").join("")}</tr>`; });
    return `<div class="paper"><table><thead><tr><th class="no">${t("no")}</th><th>${t("game")}</th>${g.names.map((n, k) => `<th class="nm"><span>${esc(n)}</span>${marks(g, k)}</th>`).join("")}</tr></thead><tbody>${rows.slice(0, 12).join("")}${sumRow(t("cezaSum"), c, "")}${leftRow(t("cezaLeft"), "ceza")}${rows.slice(12).join("")}${sumRow(t("kozSum"), z, "")}${leftRow(t("kozLeft"), "koz")}${sumRow(t("total"), all, "all")}</tbody></table></div>`; };
  V.sheet = () => { const g = live(); if (!g) return V.home(); return (K.isDone(g) ? head(t("finished"), "#/play") : bar(g, g.rounds.length)) + `<main class="sheet">${table(g, true)}<p class="hint center">${g.rounds.length ? t("editHint") : ""}</p>${fixNames(g)}</main>` + tabs("sheet"); };
  const fixNames = (g) => `<p class="center">${btn("names", t("fixNames"), "text", g.id)}</p>`;
  V.fix = () => { const g = edit && game(edit.id); if (!g || !g.rounds[edit.i]) { setTimeout(() => go("#/sheet")); return ""; } return entry(g, edit.i, edit.r, edit.from); };

  function graph(g) { const run = K.running(g), all = run.flat(), hi = Math.max(100, ...all), lo = Math.min(-100, ...all), X = (i) => 8 + (i / 20) * 232, Y = (p) => 8 + ((hi - p) / (hi - lo)) * 144, ends = run.at(-1).map((p, k) => ({ k, y: Y(p) })).sort((a, b) => a.y - b.y);
    ends.forEach((e, i) => { if (i) e.y = Math.max(e.y, ends[i - 1].y + 13); }); for (let i = 3, lim = 156; i >= 0; i--, lim -= 13) ends[i].y = Math.min(ends[i].y, lim);   // names beside the lines, never on top of each other
    return `<svg class="graph" viewBox="0 0 320 160" role="img" aria-label="${t("graph")}"><path d="M8 ${Y(0)}H240" class="zero"/>${g.names.map((_, k) => `<path d="M${run.map((r, i) => X(i).toFixed(1) + " " + Y(r[k]).toFixed(1)).join("L")}" stroke="${COLORS[k]}"/><circle cx="${X(run.length - 1)}" cy="${Y(run.at(-1)[k])}" r="3.5" fill="${COLORS[k]}"/>`).join("")}${ends.map((e) => `<text x="250" y="${(e.y + 4).toFixed(1)}" fill="${COLORS[e.k]}">${esc(g.names[e.k])}</text>`).join("")}</svg>`; }
  const awards = (g) => K.awards(g).map((a) => [t("aw." + a.k), t("awt." + a.k, { who: a.who, n: a.n, game: a.g ? t("g." + a.g) : "", p: num(a.p || 0), low: num(a.low || 0) })]);
  const result = (g) => { const R = K.ranking(g), win = R.filter((r) => r.place === 1);
    return `<section class="crown">${A.king()}<div><p>${t(win.length > 1 ? "winners" : "winner")}</p><h2>${win.map((w) => esc(w.name)).join(", ")}</h2><strong>${num(win[0].total)}</strong></div></section>
      <ol class="rank">${R.map((r) => `<li><i style="background:${COLORS[r.k]}"></i><span>${t("place", { n: r.place })}</span><b>${esc(r.name)}</b>${r.total < 0 ? `<u>${t("under")}</u>` : ""}<em class="${cls(r.total)}">${num(r.total)}</em></li>`).join("")}</ol>
      <section><h2>${t("graph")}</h2><div class="paper pad">${graph(g)}</div></section><section><h2>${t("aw.title")}</h2><dl class="paper pad aw">${awards(g).map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join("")}</dl></section>`; };
  V.end = (g) => head(t("finished")) + `<main>${result(g)}<div class="stackb">${btn("rematch", t("rematch"), "btn gold", g.id)}${btn("share", t("share"), "btn line", g.id)}<a class="btn line" href="#/sheet">${t("sheet")}</a></div><p class="center">${btn("undo", icon(I.undo) + t("undoLast"), "text")}</p></main><div class="fete" aria-hidden="true">${Array.from({ length: 22 }, (_, i) => `<i style="left:${(i * 37) % 100}%;animation-delay:${((i * 53) % 90) / 100}s;--r:${(i * 97) % 360}deg">${A.suit(K.SUITS[i % 4])}</i>`).join("")}</div>`;

  V.history = () => { const L = D.games.slice().sort((a, b) => b.at - a.at);
    return head(t("history")) + `<main>${L.length ? `<ul class="list">${L.map((g) => { const done = K.isDone(g), r = K.ranking(g); return `<li><a href="${done ? "#/past/" + g.id : "#/play"}" data-a="open" data-v="${g.id}"><small>${date(g.at)}</small><b>${done ? r.filter((x) => x.place === 1).map((x) => esc(x.name)).join(", ") + " " + num(r[0].total) : t("unfinished", { n: g.rounds.length })}</b><span>${g.names.map(esc).join(", ")}</span></a>${btn("del", icon(I.del), "round", g.id, `aria-label="${t("del")}"`)}</li>`; }).join("")}</ul>` : `<p class="empty">${t("noHistory")}</p>`}</main>`; };
  V.past = (id) => { const g = D.games.find((x) => x.id === id); if (!g) return V.history(); return head(date(g.at, true), "#/history") + `<main>${K.isDone(g) ? result(g) : ""}${table(g, true)}<p class="hint center">${t("editHint")}</p>${fixNames(g)}<div class="stackb">${btn("share", t("share"), "btn line", g.id)}${btn("rematch", t("rematch"), "btn line", g.id)}</div></main>`; };
  V.stats = () => { const S = K.stats(D.games);
    return head(t("stats")) + `<main>${S.length ? S.map((s) => `<section class="paper pad stat"><h2>${esc(s.name)}</h2><dl>${[["wins", s.wins + " / " + s.games], ["under", s.under], ["avg", num(Math.round(s.points / s.games))], ["best", num(s.best)], ["koz", s.koz], ["rifki", s.rifki]].map(([k, v]) => `<div><dt>${t("st." + k)}</dt><dd>${v}</dd></div>`).join("")}</dl></section>`).join("") : `<p class="empty">${t("noStats")}</p>`}</main>`; };
  V.how = () => { const H = HOWTO[D.lang], links = D.lang === "tr" ? LINKS : [...LINKS].reverse();
    return head(t("how")) + `<main class="how"><p class="intro">${H.intro}</p>${H.steps.map(([title, body, cards], n) => `<section class="paper pad"><h2><i>${n + 1}</i>${title}</h2>${body === "CEZA" ? `<ul class="cz">${K.CEZA.map((x) => `<li><span class="pic">${A.game[x]}</span><div><b>${t("g." + x)}</b><p>${t("rule." + x)}</p></div></li>`).join("")}</ul>` : body.map((p) => `<p>${p}</p>`).join("")}${cards ? `<div class="minis">${cards.split(" ").map(A.mini).join("")}</div>` : ""}</section>`).join("")}
      <section><h2>${H.more}</h2><p class="hint">${t("linksOut")}</p><div class="stackb">${links.map(([n, u, l]) => `<a class="btn line" href="${u}" target="_blank" rel="noopener noreferrer">${n}<small>${l}</small></a>`).join("")}</div></section></main>`; };
  V.options = () => head(t("options")) + `<main><section><h2>${t("language")}</h2><div class="two" role="group">${[["tr", "Türkçe"], ["en", "English"]].map(([k, n]) => btn("lang", n, "opt" + (D.lang === k ? " on" : ""), k, `aria-pressed="${D.lang === k}"`)).join("")}</div></section>${P && P.guest ? "" : `<section><h2>${t("backup")}</h2><p class="hint">${t("backupHint")}</p><div class="stackb">${btn("backup", t("backupSave"), "btn line", "", D.games.length ? "" : "disabled")}${P ? "" : btn("restore", t("backupLoad"), "btn line")}</div>${P && P.phone ? `<p class="hint">${t("backupBusy")}</p>` : ""}</section>`}</main>`;

  // ---------- drawing
  function draw() { const [, view = "", arg] = location.hash.split("/"), key = location.hash + "|" + D.lang, f = document.activeElement, keep = f && f.dataset && f.dataset.a ? [f.dataset.a, f.dataset.v] : null, main = $app.querySelector("main"), y = main ? main.scrollTop : 0;
    document.documentElement.lang = D.lang; const fn = Object.hasOwn(V, view) && view !== "end" ? V[view] : V.home; $app.innerHTML = fn(arg); $app.className = "v-" + (view || "home");
    const m = $app.querySelector("main"), g = live(), stage = key + (view === "play" && g ? g.rounds.length + (g.draft ? "e" : "p") : ""); if (stage !== seen) turned = performance.now(); if (m && stage === seen) m.scrollTop = y; else if (m) m.classList.add("in"); seen = stage;
    if (keep) { const el = [...$app.querySelectorAll("[data-a]")].find((x) => x.dataset.a === keep[0] && x.dataset.v === keep[1]); if (el && !el.disabled) el.focus({ preventScroll: true }); }
    const wide = $app.querySelector(".prow.open"); if (wide) wide.scrollIntoView({ block: "nearest" });
    if (N && N.plain) N.plain(["sheet", "past"].includes(view));   // very large phone text would push the sheet's numbers into each other
    if (P) P.drawn();
    if (P && P.phone) return awake(true);
    awake(["play", "sheet", "fix"].includes(view) && g && !K.isDone(g)); }
  let lock = null, want = false;
  async function awake(on) { want = !!on; if (N) return N.awake(want); try { if (want && !lock && navigator.wakeLock && document.visibilityState === "visible") { lock = await navigator.wakeLock.request("screen"); lock.addEventListener("release", () => (lock = null)); } else if (!want && lock) { await lock.release(); } } catch (e) { lock = null; } }
  document.addEventListener("visibilitychange", () => awake(want));
  function ask(title, text, yes, fn) { $ask.innerHTML = `<h2>${title}</h2><p>${text}</p><div class="duo">${btn("askNo", t("cancel"), "btn line")}${btn("askYes", yes, "btn red")}</div>`; redo = fn; $ask.showModal(); }

  // ---------- actions
  const cur = () => (location.hash.startsWith("#/fix") ? edit && edit.r : live() && live().draft);
  const step = (fn) => { const r = cur(); if (!r) return; fn(r); if (N) N.tap(); else if (navigator.vibrate) navigator.vibrate(8); if (r !== (edit && edit.r)) save(); draw(); };
  const put = (k, n) => { pad.set = [...new Set([...pad.set, k])]; pad.man = false; turned = performance.now();   // after the third number the fourth is known
    const fixing = location.hash.startsWith("#/fix"), r = cur(), rest = K.left(r) + r.c[k] - n, open = [1, 2, 3].map((i) => (k + i) % 4).filter((x) => !pad.set.includes(x)), last = !fixing && open.length === 1 && rest > 0 ? open[0] : undefined; pad.on = fixing || rest <= 0 || last !== undefined || !open.length ? -1 : open[0]; return last; };
  // giving up a half-entered round: the numbers can be brought back, and a round taken back from the sheet asks first
  const leave = (r, fn) => { const f = async () => { if ((await fn()) === false) return; if (K.sum(r.c) || r.suit) { gone = r; toast(t("dropped", { game: t("g." + r.g) }), "redraft"); } }; if (r.back) ask(t("dropAsk", { game: t("g." + r.g) }), t("dropText"), t("dropYes"), f); else f(); };
  const X = {
    num(v) { pad.on = pad.on === +v ? -1 : +v; pad.man = K.left(cur()) <= 0; turned = performance.now(); draw(); },
    set(v) { const [k, n] = v.split(":").map(Number), last = put(k, n); step((r) => { r.c[k] = n; if (last !== undefined) r.c[last] += K.left(r); }); },
    names(v) { const g = game(v); setup = { ...form(g.names.slice()), id: v, start: g.start, was: JSON.stringify([g.names, g.start]), from: location.hash.startsWith("#/past/") ? "past/" + v : "sheet" }; go("#/setup"); },
    new() { setup = null; go("#/setup"); },
    known(v) { const i = setup.names.findIndex((n) => !n.trim()); if (i >= 0) setup.names[i] = v; draw(); },
    starter(v) { setup.start = +v; setup.err = ""; draw(); },
    begin() { const n = setup.names.map((x) => x.trim().replace(/\s+/g, " ")), low = n.map((x) => x.toLocaleLowerCase("tr"));
      setup.err = n.some((x) => !x) ? "errEmpty" : new Set(low).size < 4 ? "errSame" : setup.start === null ? "errStarter" : ""; const old = setup.id && game(setup.id); if (!setup.err && old && !K.refit(old, setup.start)) setup.err = "errTurn"; if (setup.err) return draw();
      if (P) return old ? P.names(setup, n) : P.begin(setup, n);
      if (old) { old.names = n; old.start = setup.start; if (old.draft && K.blocked(old, old.rounds.length, old.draft.g)) old.draft = null; const to = "#/" + setup.from; setup = null; save(); toast(t("namesSaved")); return go(to); }
      const g = K.newGame(n, setup.start, Date.now()); D.games.push(g); D.active = g.id; setup = null; save(); location.replace("#/play"); },
    pick(v) { const g = live(); if (K.blocked(g, g.rounds.length, v)) return; g.draft = { g: v, suit: null, c: [0, 0, 0, 0], ok: [false, false, false, false] }; save(); draw(); },
    unpick() { const g = live(), r = g.draft; leave(r, () => { g.draft = null; save(); draw(); }); },
    redraft() { const g = live(); if (!gone || !g || g.draft || K.isDone(g) || K.blocked(g, g.rounds.length, gone.g)) return; g.draft = gone; gone = null; save(); go("#/play"); },
    suit(v) { step((r) => (r.suit = v)); }, more(v) { step((r) => { if (K.left(r) > 0) r.c[v]++; }); }, less(v) { step((r) => { if (r.c[v] > 0) r.c[v]--; }); }, rest(v) { step((r) => (r.c[v] += K.left(r))); },
    rifki(v) { step((r) => (r.c = r.c.map((_, k) => (k === +v ? 1 : 0)))); },
    regame(v) { if (v !== edit.r.g) edit.r = { g: v, suit: null, c: [0, 0, 0, 0] }; draw(); },
    save() { const fix = location.hash.startsWith("#/fix"), g = fix ? game(edit.id) : live(), r = cur(), i = fix ? edit.i : g.rounds.length; if (!K.valid(g, i, r)) return; if (P && fix) return P.fix(edit);
      const lost = fix && K.drops(g, i, r); if (lost) g.draft = null; g.rounds[i] = { g: r.g, suit: r.suit, c: r.c.slice() }; if (fix) { const to = "#/" + edit.from; edit = null; save(); toast(lost ? t("gone") : t("saved", { game: t("g." + r.g) })); return go(to); }
      g.draft = null; save(); draw(); toast(t("saved", { game: t("g." + r.g) }), true); },
    undo() { const g = live(); if (!g || !g.rounds.length || g.draft) return; g.draft = { ...g.rounds.pop(), ok: [true, true, true, true], back: true }; save(); toast(t("undone")); go("#/play"); },
    fix(v) { const past = location.hash.startsWith("#/past/") && location.hash.split("/")[2], id = past || D.active, r = game(id).rounds[+v]; edit = { id, i: +v, was: JSON.stringify(r), from: past ? "past/" + id : "sheet", r: { g: r.g, suit: r.suit, c: r.c.slice() } }; go("#/fix"); },
    cancelEdit() { const to = "#/" + edit.from; edit = null; go(to); },
    open(v) { const g = D.games.find((x) => x.id === v); if (g && !K.isDone(g)) { D.active = v; save(); } return "link"; },
    del(v) { ask(t("delAsk"), t("delText"), t("del"), () => { D.games = D.games.filter((g) => g.id !== v); if (D.active === v) D.active = null; save(); draw(); }); },
    askNo() { $ask.close(); }, askYes() { $ask.close(); const f = redo; redo = null; if (f) f(); },
    rematch(v) { const g = D.games.find((x) => x.id === v); setup = form(g.names.slice()); go("#/setup"); },
    lang(v) { D.lang = v; save(); draw(); },
    hostOn() { try { localStorage.setItem("king.host", Date.now()); sessionStorage.setItem("king.skip", 1); } catch (e) {} location.hash = "#/join"; location.reload(); },
    backup() { backup(); },
    restore() { const f = document.createElement("input"); f.type = "file"; f.onchange = async () => { let x = null; try { x = JSON.parse(await f.files[0].text()); } catch (e) {} const c = K.clean(x); if (!x || x.king !== 1 || (!c.games.length && c.bad)) return toast(t("loadBad")); let n = 0;
        for (const g of c.games) { const old = game(g.id); if (!old) { D.games.push(g); n++; } else if (g.rounds.length > old.rounds.length) { Object.assign(old, g); n++; } }
        if (!live() && c.active) D.active = c.active; save(); draw(); toast(n ? t("loaded", { n }) : t("loadedNone")); }; f.click(); },
    share(v) { share(D.games.find((x) => x.id === v)); },
  };
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-a]"); if (!b || b.disabled) return; if (b.dataset.a !== "open") e.preventDefault(); $toast.classList.remove("on"); X[b.dataset.a](b.dataset.v); });
  // a second tap on the same spot right after the screen changed belongs to the old screen, not to whatever is there now
  let tapped = { t: -1e9, x: 0, y: 0 };
  document.addEventListener("click", (e) => { if (!e.detail) return; const n = performance.now(); if (n - tapped.t < 450 && turned >= tapped.t && Math.hypot(e.clientX - tapped.x, e.clientY - tapped.y) < 30) { e.preventDefault(); e.stopPropagation(); return; } tapped = { t: n, x: e.clientX, y: e.clientY }; }, true);
  document.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches("tr[data-a]")) { e.preventDefault(); X.fix(e.target.dataset.v); }
    if (e.key === "Enter" && e.target.matches(".seat input")) { const n = $app.querySelector(`.seat input[data-i="${+e.target.dataset.i + 1}"]`); n ? n.focus() : e.target.blur(); } });
  document.addEventListener("input", (e) => { if (!e.target.matches(".seat input")) return; const i = +e.target.dataset.i; setup.names[i] = e.target.value; const o = $app.querySelector(`[data-a=starter][data-v="${i}"]`); if (o) o.textContent = e.target.value.trim() || t("player", { n: i + 1 }); });

  // ---------- the sheet as a picture
  async function share(g) { await document.fonts.ready; const w = 1080, rh = 50, top = 210, rows = K.sheet(g), aw = awards(g), h = top + 23 * rh + 60 + (aw.length ? 30 + aw.length * 42 : 0), c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d");
    const F = (s, d) => (x.font = d ? `${s}px "Yeseva One", serif` : `600 ${s}px system-ui, sans-serif`), T = (s, X, Y, col, al = "left") => { x.fillStyle = col; x.textAlign = al; x.fillText(s, X, Y); }, col = (k) => 470 + k * 145, tint = (p) => (p < 0 ? "#b3202c" : p > 0 ? "#17794a" : "#6d6a5f");
    x.fillStyle = "#0d3b2e"; x.fillRect(0, 0, w, h); x.fillStyle = "#fdfaf1"; x.beginPath(); x.roundRect(30, 30, w - 60, h - 60, 24); x.fill(); x.textBaseline = "middle";
    F(48, 1); T("King Puantaj", 62, 84, "#0d3b2e"); F(24); T(date(g.at, true), w - 62, 84, "#6d6a5f", "right");
    F(27); g.names.forEach((n, k) => { let s = n; while (x.measureText(s).width > 134) s = s.slice(0, -2) + "…"; T(s, col(k), 165, "#1d2321", "center"); });
    let y = top; const line = (label, a, bold, bg) => { if (bg) { x.fillStyle = bg; x.fillRect(46, y - rh / 2 + 1, w - 92, rh - 1); } F(bold ? 27 : 25); T(label, 62, y, "#1d2321"); a.forEach((p, k) => p !== null && T(num(p), col(k), y, tint(p), "center")); y += rh; };
    rows.forEach((r, n) => { const R = g.rounds[r.i]; line(`${n + 1}.  ${t("g." + r.g)}${R && R.suit ? " (" + t("suit." + R.suit) + ")" : ""}`, R ? K.points(R) : [null, null, null, null], 0, n % 2 ? "#f3ecd9" : ""); if (n === 11) line(t("cezaSum"), K.totals(g, "ceza"), 1, "#e6dcc0"); });
    line(t("kozSum"), K.totals(g, "koz"), 1, "#e6dcc0"); line(t("total"), K.totals(g), 1, "#e2c06a"); F(21); K.totals(g).forEach((p, k) => p < 0 && T(t("under"), col(k), y - 8, "#b3202c", "center")); y += 40; aw.forEach(([a, b]) => { F(24, 1); T(a, 62, y, "#0d3b2e"); F(24); T(b, w - 62, y, "#1d2321", "right"); y += 42; });
    const blob = await new Promise((r) => c.toBlob(r, "image/png")), name = `king-${new Date(g.at).toISOString().slice(0, 10)}.png`, file = new File([blob], name, { type: "image/png" }); if (P && P.picture(blob, file)) return; if (N) { if (!N.share(c.toDataURL("image/png").split(",")[1], name)) toast(t("shareFail")); return; }
    if (matchMedia("(pointer: coarse)").matches && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch (e) {} return; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast(t("shared")); }

  function backup() { const s = JSON.stringify({ king: 1, at: Date.now(), lang: D.lang, games: D.games, active: D.active }), name = `king-yedek-${new Date().toISOString().slice(0, 10)}.json`; if (N) { if (!N.backup || !N.backup(s, name)) toast(t("shareFail")); return; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([s], { type: "application/json" })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }

  window.kingKept = (ok) => toast(t(ok ? "kept" : "shareFail"));
  // Android back button: closes a question, else does what the arrow on top does; false on the home screen
  window.kingBack = () => { if ($ask.open) { $ask.close(); return true; } const a = $app.querySelector(".top a.round"); if (a) { a.click(); return true; } if (P && P.phone && N.leave) { ask(t("leaveAsk"), t("leaveText"), t("leave"), () => N.leave()); return true; } return false; };
  if (P) P.attach({ K, A, D, X, V, t, esc, btn, icon, I, num, cls, head, bar, strip, table, tabs, date, entry, mini, draw, go, toast, live, store, put, leave, cleared: () => gone, form: () => setup, drop: () => { edit = setup = null; } });
  addEventListener("hashchange", () => { if ($ask.open) $ask.close(); draw(); }); draw(); if (hurt) setTimeout(() => toast(t("hurt")), 2900);
})();
// opening screen: goes away by itself or at a tap
(function () { const s = document.getElementById("studio"); if (!s) return; try { if (sessionStorage.getItem("king.skip")) { sessionStorage.removeItem("king.skip"); return s.remove(); } } catch (e) {} let gone = false; const end = () => { if (gone) return; gone = true; s.classList.add("out"); setTimeout(() => s.remove(), 350); }; s.addEventListener("click", end); 
  // the time only counts while the screen is in front
  let timer; const tick = () => { clearTimeout(timer); if (document.visibilityState === "visible") { s.classList.add("go"); timer = setTimeout(end, 2400); } }; document.addEventListener("visibilitychange", tick); tick(); })();
