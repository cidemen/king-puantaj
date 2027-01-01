const K = require("../engine.js"), assert = require("node:assert"), { test } = require("node:test");
const deal = (n, rnd) => { const c = [0, 0, 0, 0]; for (let i = 0; i < n; i++) c[Math.floor(rnd() * 4)]++; return c; };
const rng = (s) => () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
function play(seed) {
  const r = rng(seed), g = K.newGame(["A", "B", "C", "D"], Math.floor(r() * 4), seed);
  while (!K.isDone(g)) {
    const i = g.rounds.length, ok = [...K.CEZA, "koz"].filter((x) => !K.blocked(g, i, x));
    assert(ok.length, "stuck in round " + i);
    const x = ok[Math.floor(r() * ok.length)], round = { g: x, suit: x === "koz" ? "maca" : null, c: deal(K.GAMES[x].n, r) };
    assert(K.valid(g, i, round)); g.rounds.push(round);
  }
  return g;
}
test("3000 random games: never stuck, 12 ceza + 8 koz, 3+2 each, total 0", () => {
  for (let s = 1; s <= 3000; s++) {
    const g = play(s);
    assert.equal(g.rounds.filter((r) => r.g === "koz").length, 8);
    for (let p = 0; p < 4; p++) { const u = K.used(g, p); assert.deepEqual([u.ceza, u.koz], [3, 2]); }
    for (const t of K.CEZA) assert.equal(g.rounds.filter((r) => r.g === t).length, 2);
    assert.equal(K.sum(K.totals(g)), 0); assert.equal(K.sum(K.totals(g, "ceza")), -5200); assert.equal(K.sum(K.totals(g, "koz")), 5200);
    assert(K.sheet(g).every((r) => r.i >= 0)); assert.equal(new Set(K.sheet(g).map((r) => r.i)).size, 20);
  }
});
test("points of each game", () => {
  const p = (g, c) => K.points({ g, c });
  assert.deepEqual(p("kupa", [5, 0, 6, 2]), [-150, 0, -180, -60]); assert.deepEqual(p("rifki", [0, 0, 1, 0]), [0, 0, -320, 0]);
  assert.deepEqual(p("son", [1, 1, 0, 0]), [-180, -180, 0, 0]); assert.deepEqual(p("koz", [13, 0, 0, 0]), [650, 0, 0, 0]);
});
test("wrong results are refused", () => {
  const g = K.newGame(["A", "B", "C", "D"], 0, 1), v = (r) => K.valid(g, g.rounds.length, r);
  assert(!v({ g: "kiz", c: [1, 1, 1, 0] })); assert(!v({ g: "kiz", c: [5, -1, 0, 0] }));
  assert(!v({ g: "koz", suit: null, c: [13, 0, 0, 0] })); assert(v({ g: "koz", suit: "karo", c: [13, 0, 0, 0] }));
});
test("third time of one ceza is refused, correcting a round is not", () => {
  const g = K.newGame(["A", "B", "C", "D"], 0, 1), kiz = { g: "kiz", c: [4, 0, 0, 0] };
  g.rounds.push(kiz, kiz); assert.equal(K.blocked(g, 2, "kiz"), "twice"); assert.equal(K.blocked(g, 1, "kiz"), "");
});
test("ties share a place", () => {
  const g = K.newGame(["A", "B", "C", "D"], 0, 1); g.rounds.push({ g: "son", c: [1, 1, 0, 0] });
  assert.deepEqual(K.ranking(g).map((x) => x.place), [1, 1, 3, 3]);
});
test("statistics count who ended below 0", () => {
  const g = play(7), s = K.stats([g]);
  K.totals(g).forEach((p, k) => assert.equal(s.find((x) => x.name === g.names[k]).under, p < 0 ? 1 : 0));
});

test("points still to be played: start at -5200 and +5200, shrink with each game, end at 0", () => {
  const g = K.newGame(["A", "B", "C", "D"], 0, 1); assert.deepEqual([K.remaining(g, "ceza"), K.remaining(g, "koz")], [-5200, 5200]);
  g.rounds.push({ g: "rifki", suit: null, c: [0, 1, 0, 0] }); assert.deepEqual([K.remaining(g, "ceza"), K.remaining(g, "koz")], [-4880, 5200]);
  g.rounds.push({ g: "koz", suit: "maca", c: [13, 0, 0, 0] }); assert.deepEqual([K.remaining(g, "ceza"), K.remaining(g, "koz")], [-4880, 4550]);
  for (let s = 1; s < 50; s++) { const d = play(s); assert(K.remaining(d, "ceza") === 0 && K.remaining(d, "koz") === 0); }
});

test("damaged games are left out, good ones stay, half-entered rounds are completed", () => {
  const g = play(3), h = K.newGame(["A", "B", "C", "D"], 0, 9); h.draft = { g: "el", suit: null, c: [1, 0, 0, 0] };
  const c = K.clean({ games: [g, h, null, { id: "7", names: ["a"] }, { ...g, id: "8", rounds: [{ g: "zz", c: [1, 1, 1, 1] }] }, { ...g, id: '"><b>' }], lang: "xx", active: "9" });
  assert.equal(c.games.length, 2); assert.equal(c.bad, 4); assert.equal(c.lang, "tr"); assert.equal(c.active, "9"); assert.deepEqual(c.games[1].draft.ok, [false, false, false, false]);
  for (const x of [null, 5, "a", [], { games: null }]) assert.equal(K.clean(x).bad, 1); assert.equal(K.clean({ lang: "en" }).bad, 0);
});
test("another starter only when everyone keeps to 3 ceza and 2 koz", () => { const g = play(5); assert(K.refit(g, g.start)); const h = K.newGame(["A", "B", "C", "D"], 0, 1); assert(K.refit(h, 3)); });
