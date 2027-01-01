// Scoring rules of King (Rıfkı). No screen code here, so it can be tested alone (test/engine.test.js).
(function (root) {
  const GAMES = {
    el:    { n: 13, p: -50 },
    kupa:  { n: 13, p: -30 },
    erkek: { n: 8,  p: -60 },
    kiz:   { n: 4,  p: -100 },
    son:   { n: 2,  p: -180 },
    rifki: { n: 1,  p: -320 },
    koz:   { n: 13, p: 50 },
  };
  const CEZA = ["el", "kupa", "erkek", "kiz", "son", "rifki"];
  const SUITS = ["maca", "kupa", "karo", "sinek"];
  const ROUNDS = 20, MAX_CEZA = 3, MAX_KOZ = 2, MAX_TYPE = 2;
  const sum = (a) => a.reduce((x, y) => x + y, 0);

  const newGame = (names, start, now) => ({ id: String(now), at: now, names, start, rounds: [], draft: null });
  const declarer = (game, i) => (game.start + i) % 4;            // the turn passes to the right: names are stored in that order
  const points = (r) => r.c.map((n) => (n ? n * GAMES[r.g].p : 0));
  const isDone = (game) => game.rounds.length >= ROUNDS;

  // rights used by a player, and how often each ceza was played; `skip` leaves one round out (while it is being corrected)
  function used(game, player, skip = -1) {
    const u = { ceza: 0, koz: 0, types: {} };
    game.rounds.forEach((r, i) => {
      if (i === skip) return;
      if (r.g !== "koz") u.types[r.g] = (u.types[r.g] || 0) + 1;
      if (declarer(game, i) === player) u[r.g === "koz" ? "koz" : "ceza"]++;
    });
    return u;
  }

  // "" when the game may be chosen in round i, else the reason
  function blocked(game, i, g) {
    const u = used(game, declarer(game, i), i);
    if (g === "koz") return u.koz >= MAX_KOZ ? "kozRight" : "";
    if ((u.types[g] || 0) >= MAX_TYPE) return "twice";
    return u.ceza >= MAX_CEZA ? "cezaRight" : "";
  }

  const left = (r) => GAMES[r.g].n - sum(r.c);
  function valid(game, i, r) {
    return !!r && !!GAMES[r.g] && r.c.length === 4 && r.c.every((n) => Number.isInteger(n) && n >= 0) && left(r) === 0
      && (r.g !== "koz" || SUITS.includes(r.suit)) && !blocked(game, i, r.g);
  }

  // may another player have started? each must still come out at 3 ceza and 2 koz at most
  const refit = (game, start) => [0, 1, 2, 3].every((k) => { const u = used({ ...game, start }, k); return u.ceza <= MAX_CEZA && u.koz <= MAX_KOZ; });
  // would this correction make the half-entered round impossible?
  const drops = (game, i, r) => !!game.draft && !!blocked({ ...game, rounds: game.rounds.map((x, n) => (n === i ? r : x)) }, game.rounds.length, game.draft.g);

  // ---------- saved data: take only what makes sense, so one damaged game never costs the others
  const counts = (r) => !!r && typeof r === "object" && Object.keys(GAMES).includes(r.g) && Array.isArray(r.c) && r.c.length === 4 && r.c.every((n) => Number.isInteger(n) && n >= 0 && n <= GAMES[r.g].n);
  const bare = (r) => ({ g: r.g, suit: r.g === "koz" && SUITS.includes(r.suit) ? r.suit : null, c: r.c.slice() });
  const part = (r) => (counts(r) ? { ...bare(r), ok: [0, 1, 2, 3].map((k) => !!(r.ok && r.ok[k])), ...(r.back ? { back: true } : {}) } : null);   // a half-entered round
  function sound(g) {
    if (!g || typeof g !== "object" || !/^\d{1,20}$/.test(g.id) || !Array.isArray(g.names) || g.names.length !== 4 || !g.names.every((n) => typeof n === "string" && n.trim())) return null;
    if (![0, 1, 2, 3].includes(g.start) || !Array.isArray(g.rounds) || g.rounds.length > ROUNDS || !g.rounds.every((r) => counts(r) && left(r) === 0 && (r.g !== "koz" || SUITS.includes(r.suit)))) return null;
    const G = { id: String(g.id), at: Number.isFinite(g.at) ? g.at : +g.id, names: g.names.map((n) => n.trim().slice(0, 12)), start: g.start, rounds: g.rounds.map(bare), draft: null };
    if (!isDone(G)) G.draft = part(g.draft); return G;
  }
  function clean(x) {
    const ok = !!x && typeof x === "object", all = ok && Array.isArray(x.games) ? x.games : [], games = all.map(sound).filter(Boolean);
    return { lang: ok && x.lang === "en" ? "en" : "tr", games, active: ok && games.some((g) => g.id === x.active) ? x.active : null, at: ok && Number.isFinite(x.at) ? x.at : 0, bad: ok && Array.isArray(x.games) ? all.length - games.length : ok && x.games === undefined && !Array.isArray(x) ? 0 : 1 };
  }

  function totals(game, kind) {
    const t = [0, 0, 0, 0];
    for (const r of game.rounds) if (!kind || (kind === "koz") === (r.g === "koz")) points(r).forEach((p, k) => (t[k] += p));
    return t;
  }
  // points still to be played: all ceza games of a night add up to -5200 and all koz games to +5200, minus what was played
  const POOL = { ceza: CEZA.reduce((t, x) => t + MAX_TYPE * GAMES[x].n * GAMES[x].p, 0), koz: 4 * MAX_KOZ * GAMES.koz.n * GAMES.koz.p };
  const remaining = (game, kind) => POOL[kind] - sum(totals(game, kind));
  function running(game) {
    const t = [0, 0, 0, 0], out = [t.slice()];
    for (const r of game.rounds) { points(r).forEach((p, k) => (t[k] += p)); out.push(t.slice()); }
    return out;
  }
  // equal totals share a place
  function ranking(game) {
    const t = totals(game);
    return t.map((p, k) => ({ k, name: game.names[k], total: p, place: 1 + t.filter((x) => x > p).length })).sort((a, b) => a.place - b.place || a.k - b.k);
  }
  // the talk of the evening, from a finished game
  function awards(game) {
    const out = [], run = running(game), who = (f) => game.names.filter((_, k) => f(k)).join(", "), all = totals(game);
    const best = Math.max(0, ...game.rounds.filter((r) => r.g === "koz").flatMap((r) => r.c)); if (best) out.push({ k: "koz", who: who((k) => game.rounds.some((r) => r.g === "koz" && r.c[k] === best)), n: best });
    const two = [0, 1, 2, 3].find((k) => sum(game.rounds.filter((r) => r.g === "rifki").map((r) => r.c[k])) > 1); if (two !== undefined) out.push({ k: "rifki", who: game.names[two] });
    let worst = null; for (const r of game.rounds) points(r).forEach((p, k) => { if (p < 0 && (!worst || p < worst.p)) worst = { k: "worst", who: game.names[k], g: r.g, p }; }); if (worst) out.push(worst);
    const rise = [0, 1, 2, 3].map((k) => { const low = Math.min(...run.map((t) => t[k])); return { k: "back", who: game.names[k], low, p: all[k] }; }).sort((a, b) => b.p - b.low - (a.p - a.low))[0]; if (rise.p - rise.low >= 300) out.push(rise);
    return out;
  }
  // the paper sheet: 12 ceza rows (each type twice), then 8 koz rows; `i` is the round that fills the row
  function sheet(game) {
    const rows = [], at = (g) => game.rounds.map((r, i) => (r.g === g ? i : -1)).filter((i) => i >= 0);
    for (const g of CEZA) { const a = at(g); for (let k = 0; k < 2; k++) rows.push({ g, i: a[k] ?? -1 }); }
    const a = at("koz"); for (let k = 0; k < 8; k++) rows.push({ g: "koz", i: a[k] ?? -1 });
    return rows;
  }
  function stats(games, norm = (s) => s.trim().toLocaleLowerCase("tr")) {
    const by = {};
    for (const game of games.filter(isDone)) {
      for (const p of ranking(game)) {
        const s = (by[norm(p.name)] ||= { name: p.name, games: 0, wins: 0, points: 0, best: -Infinity, koz: 0, rifki: 0, under: 0 });
        s.games++; s.points += p.total; s.best = Math.max(s.best, p.total); if (p.place === 1) s.wins++; if (p.total < 0) s.under++;
        for (const r of game.rounds) { if (r.g === "koz") s.koz = Math.max(s.koz, r.c[p.k]); if (r.g === "rifki") s.rifki += r.c[p.k]; }
      }
    }
    return Object.values(by).sort((a, b) => b.wins - a.wins || b.points / b.games - a.points / a.games);
  }

  root.King = { GAMES, CEZA, SUITS, ROUNDS, MAX_CEZA, MAX_KOZ, newGame, declarer, points, isDone, used, blocked, left, valid, refit, drops, part, clean, awards, totals, remaining, running, ranking, sheet, stats, sum };
  if (typeof module !== "undefined") module.exports = root.King;
})(typeof window !== "undefined" ? window : globalThis);
