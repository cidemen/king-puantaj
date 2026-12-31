// What a screen may do to the shared game. Pure rules, no network: apply(state, message, isHost) changes the state or throws No.
// Used by the server on a computer (server.mjs) and by the Android app when that phone holds the game
(function (root) {
const K = root.King || require("../engine.js");
class No extends Error {}
const need = (x, why = "late") => { if (!x) throw new No(why); };
const seat = (k) => { need(Number.isInteger(k) && k >= 0 && k < 4, "bad"); return k; };
const fresh = () => ({ v: 0, games: [], active: null });
function apply(S, m, host = false) {
  const g = S.games.find((x) => x.id === S.active) || null;
  // a tap counts only for the round its screen was showing, so two people tapping the same thing never do it twice
  const now = () => { need(g && m.id === g.id && m.round === g.rounds.length); return g; };
  const draft = () => { now(); need(g.draft && g.draft.g === m.g); return g.draft; };
  const keep = () => { const r = g.draft; g.rounds.push({ g: r.g, suit: r.suit, c: r.c.slice() }); g.draft = null; };
  switch (m.a) {
    case "begin": {
      need((m.prev ?? null) === S.active); need(Array.isArray(m.names) && m.names.length === 4, "bad");
      const n = m.names.map((x) => String(x).trim().replace(/\s+/g, " ").slice(0, 12)); need(n.every(Boolean) && new Set(n.map((x) => x.toLocaleLowerCase("tr"))).size === 4, "bad");
      let at = Date.now(); while (S.games.some((x) => x.id === String(at))) at++;
      const G = K.newGame(n, seat(m.start), !!m.first4, at); S.games.push(G); S.active = G.id; break; }
    case "pick": now(); need(!g.draft && !K.isDone(g) && Object.hasOwn(K.GAMES, m.g) && !K.blocked(g, g.rounds.length, m.g)); g.draft = { g: m.g, suit: null, c: [0, 0, 0, 0], ok: [false, false, false, false] }; break;
    case "unpick": draft(); g.draft = null; break;
    case "suit": { const r = draft(); need(r.g === "koz" && K.SUITS.includes(m.suit), "bad"); r.suit = m.suit; if (r.ok.every(Boolean) && K.valid(g, g.rounds.length, r)) keep(); break; }
    case "more": { const r = draft(), k = seat(m.k); need(r.c[k] < K.GAMES[r.g].n); r.c[k]++; r.ok[k] = false; break; }
    case "less": { const r = draft(), k = seat(m.k); need(r.c[k] > 0); r.c[k]--; r.ok[k] = false; break; }
    case "rest": { const r = draft(), k = seat(m.k); r.c[k] += Math.max(0, K.left(r)); r.ok[k] = false; break; }
    case "rifki": { const r = draft(), k = seat(m.k); need(r.g === "rifki", "bad"); r.c = r.c.map((_, i) => (i === k ? 1 : 0)); break; }
    // a player sends their own number from their own phone; when all four are in and add up, the round is saved
    case "mine": { const r = draft(), k = seat(m.k); need(Number.isInteger(m.n) && m.n >= 0 && m.n <= K.GAMES[r.g].n, "bad");
      if (r.g === "rifki" && m.n) r.c = [0, 0, 0, 0]; r.c[k] = m.n; r.ok[k] = true;
      if ((r.ok.every(Boolean) || (r.g === "rifki" && m.n)) && K.valid(g, g.rounds.length, r)) keep(); break; }
    case "again": draft().ok[seat(m.k)] = false; break;
    case "save": { const r = draft(); need(K.valid(g, g.rounds.length, r)); keep(); break; }
    case "undo": now(); need(g.rounds.length); g.draft = { ...g.rounds.pop(), ok: [true, true, true, true] }; break;
    case "fix": { need(g && m.id === g.id && g.rounds[m.i] && m.r && Array.isArray(m.r.c) && Object.hasOwn(K.GAMES, m.r.g) && JSON.stringify(g.rounds[m.i]) === m.was);
      const r = { g: m.r.g, suit: m.r.g === "koz" ? m.r.suit : null, c: m.r.c.slice() }; need(K.valid(g, m.i, r), "bad"); g.rounds[m.i] = r;
      if (g.draft && K.blocked(g, g.rounds.length, g.draft.g)) g.draft = null; break; }
    case "open": { const G = S.games.find((x) => x.id === m.open); need(G && !K.isDone(G)); S.active = G.id; break; }
    case "del": need(host, "host"); need(S.games.some((x) => x.id === m.del)); S.games = S.games.filter((x) => x.id !== m.del); if (S.active === m.del) S.active = null; break;
    default: need(false, "bad");
  }
  S.v++; return S;
}
root.KingRules = { apply, fresh, No, K };
if (typeof module !== "undefined") module.exports = root.KingRules;
})(typeof window !== "undefined" ? window : globalThis);
