// plays the current game to its end on a connected or virtual phone that runs the test copy (android/build.sh with DEBUG): node test/android.mjs PORT
setTimeout(() => { console.log('no answer'); process.exit(1); }, 25000);
const [t] = await (await fetch(`http://127.0.0.1:${process.argv[2] || 9444}/json`)).json(), w = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (w.onopen = r));
const code = async () => {
  let s = 3, er = []; const rnd = (n) => (s = (s * 1103515245 + 12345) % 2147483648) % n, nap = (m) => new Promise((r) => setTimeout(r, m)); addEventListener("error", (e) => er.push(e.message));
  const act = (a, v) => { const e = [...document.querySelectorAll(`[data-a="${a}"]`)].find((x) => v === undefined || x.dataset.v === String(v)); if (!e || e.disabled) return false; e.click(); return true; };
  location.hash = "#/play"; await nap(300); let n = 0, bad = "";
  while (document.querySelector(".gcard") && n < 25) {
    const c = [...document.querySelectorAll(".gcard:not(:disabled)")].map((e) => e.dataset.v), x = c[rnd(c.length)]; act("pick", x); n++; await nap(40);
    if (x === "koz") act("suit", "kupa");
    if (x === "rifki") act("rifki", rnd(4)); else { for (let k = 0; k < ({ son: 1, kiz: 2 }[x] || 6); k++) act("more", rnd(4)); const r = rnd(4); if (!act("rest", r)) for (let k = 0; k < 20; k++) act("more", r); }
    if (!act("save")) { bad = x; break; } await nap(40);
  }
  const tot = [...document.querySelectorAll(".rank em")].map((e) => +e.textContent.replace("−", "-")); return { hands: n, bad, tot, sum: tot.reduce((a, b) => a + b, 0), winner: document.querySelector("main").innerText.includes("Kazanan"), er, engine: navigator.userAgent.match(/Chrome.[0-9]+/)[0] };
};
w.onmessage = (m) => { const r = JSON.parse(m.data).result; console.log(JSON.stringify(r.result?.value ?? r)); process.exit(0); };
w.send(JSON.stringify({ id: 1, method: "Runtime.evaluate", params: { expression: `(${code})()`, awaitPromise: true, returnByValue: true } }));
