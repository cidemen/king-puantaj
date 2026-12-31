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

  const newGame = (names, start, first4, now) => ({ id: String(now), at: now, names, start, first4: !!first4, rounds: [], draft: null });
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
    if (g === "koz") return u.koz >= MAX_KOZ ? "kozRight" : game.first4 && i < 4 ? "first4" : "";
    if ((u.types[g] || 0) >= MAX_TYPE) return "twice";
    return u.ceza >= MAX_CEZA ? "cezaRight" : "";
  }

  const left = (r) => GAMES[r.g].n - sum(r.c);
  function valid(game, i, r) {
    return !!r && !!GAMES[r.g] && r.c.length === 4 && r.c.every((n) => Number.isInteger(n) && n >= 0) && left(r) === 0
      && (r.g !== "koz" || SUITS.includes(r.suit)) && !blocked(game, i, r.g);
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

  root.King = { GAMES, CEZA, SUITS, ROUNDS, MAX_CEZA, MAX_KOZ, newGame, declarer, points, isDone, used, blocked, left, valid, totals, remaining, running, ranking, sheet, stats, sum };
  if (typeof module !== "undefined") module.exports = root.King;
})(typeof window !== "undefined" ? window : globalThis);
