// QR code as an SVG path, for short addresses (up to 42 letters). Versions 1-3, error correction M, one block
(function (root) {
const X = [], L = []; for (let i = 0, x = 1; i < 255; i++) { X[i] = x; L[x] = i; x <<= 1; if (x & 256) x ^= 285; }
const mul = (a, b) => (a && b ? X[(L[a] + L[b]) % 255] : 0);
function qr(text) {
  const b = [...new TextEncoder().encode(text)], V = [[16, 10], [28, 16], [44, 26]].findIndex(([d]) => b.length + 2 <= d) + 1; if (!V) throw Error("too long");
  const [D, E] = [[16, 10], [28, 16], [44, 26]][V - 1], n = 17 + 4 * V, M = Array.from({ length: n }, () => Array(n).fill(null)); let s = "0100" + b.length.toString(2).padStart(8, "0") + b.map((x) => x.toString(2).padStart(8, "0")).join("") + "0000";
  const d = s.match(/.{8}/g).map((x) => parseInt(x, 2)); for (let i = 0; d.length < D; i++) d.push(i % 2 ? 17 : 236);
  let g = [1]; for (let i = 0; i < E; i++) { const h = [...g, 0]; g.forEach((c, j) => (h[j + 1] ^= mul(c, X[i]))); g = h; }
  const r = [...d, ...Array(E).fill(0)]; for (let i = 0; i < D; i++) { const c = r[i]; if (c) g.forEach((x, j) => (r[i + j] ^= mul(x, c))); }
  const bits = [...d, ...r.slice(D)].map((x) => x.toString(2).padStart(8, "0")).join("");
  const eye = (R, C) => { for (let y = -1; y < 8; y++) for (let x = -1; x < 8; x++) if (M[R + y] && M[R + y][C + x] !== undefined) M[R + y][C + x] = +(x >= 0 && x < 7 && y >= 0 && y < 7 && (x % 6 === 0 || y % 6 === 0 || (x > 1 && x < 5 && y > 1 && y < 5))); };
  eye(0, 0); eye(0, n - 7); eye(n - 7, 0); if (V > 1) for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) M[n - 7 + y][n - 7 + x] = +(Math.max(Math.abs(x), Math.abs(y)) !== 1);
  for (let i = 8; i < n - 8; i++) M[6][i] = M[i][6] = +(i % 2 === 0);
  let f = 0; for (let i = 0, v = 0; i < 1; i++) { f = v << 10; for (let k = 14; k > 9; k--) if ((f >> k) & 1) f ^= 1335 << (k - 10); f = ((v << 10) | f) ^ 21522; }   // level M, mask 0
  for (let i = 0; i < 15; i++) { const q = (f >> i) & 1; if (i < 6) M[i][8] = q; else if (i < 8) M[i + 1][8] = q; else M[n - 15 + i][8] = q; if (i < 8) M[8][n - 1 - i] = q; else if (i < 9) M[8][7] = q; else M[8][14 - i] = q; } M[n - 8][8] = 1;
  let k = 0; for (let c = n - 1, up = true; c > 0; c -= 2, up = !up) { if (c === 6) c--; for (let i = 0; i < n; i++) { const y = up ? n - 1 - i : i; for (const x of [c, c - 1]) if (M[y][x] === null) M[y][x] = +(bits[k++] || 0) ^ +((x + y) % 2 === 0); } }
  return `<svg xmlns="http://www.w3.org/2000/svg" class="qr" viewBox="-3 -3 ${n + 6} ${n + 6}" shape-rendering="crispEdges" role="img" aria-label="QR"><path fill="#fff" d="M-3-3h${n + 6}v${n + 6}h-${n + 6}z"/><path fill="#111" d="${M.flatMap((row, y) => row.map((v, x) => (v ? `M${x} ${y}h1v1h-1z` : ""))).join("")}"/></svg>`;
}
root.kingQr = qr;
if (typeof module !== "undefined") module.exports = qr;
})(typeof window !== "undefined" ? window : globalThis);
