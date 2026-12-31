// Drawings: suits, small cards and the moustached king of hearts (all original, drawn as SVG)
(function () {
  const P = {
    kupa: "M12 21C5 15.4 2 12 2 8.1 2 5 4.4 3 7 3c2.100 0 3.900 1.200 5 3.200C13.100 4.200 14.900 3 17 3c2.600 0 5 2 5 5.100C22 12 19 15.400 12 21z",
    karo: "M12 1.500 20 12l-8 10.500L4 12z",
    maca: "M12 2c4 4.700 9 7.400 9 11.600 0 2.700-2 4.400-4.300 4.400-1.500 0-2.800-.700-3.600-1.900.2 2.400 1 4.300 2.500 5.900H8.400c1.500-1.600 2.300-3.500 2.500-5.900C10.100 17.300 8.800 18 7.300 18 5 18 3 16.300 3 13.600 3 9.400 8 6.700 12 2z",
    sinek: "M12 2a4.600 4.600 0 0 1 4 6.900 4.600 4.600 0 1 1-2.900 7.600c.2 2.200 1 4 2.500 5.500H8.400c1.500-1.500 2.300-3.300 2.500-5.500A4.600 4.600 0 1 1 8 8.900 4.600 4.600 0 0 1 12 2z",
  };
  const isRed = (s) => s === "kupa" || s === "karo";
  const suit = (s, cls = "") => `<svg class="suit ${isRed(s) ? "red" : "blk"} ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[s]}"/></svg>`;
  const K = { m: "maca", k: "kupa", r: "karo", s: "sinek" };
  // "Km" = king of spades
  const mini = (code) => { const s = K[code.slice(-1)], v = code.slice(0, -1); return `<span class="mini ${isRed(s) ? "red" : "blk"}"><b>${v}</b>${suit(s)}</span>`; };
  const half = `
    <path d="M22 100V84c0-11 12-17 28-17s28 6 28 17v16z" fill="#b3202c"/>
    <path d="M38 100V72l12 9 12-9v28z" fill="#e2b13c"/><path d="M44 100V79l6 4 6-4v21z" fill="#17402f"/>
    <path d="M22 84c4-6 9-9 15-11l3 27H22zM78 84c-4-6-9-9-15-11l-3 27h18z" fill="#17402f" opacity=".35"/>
    <path d="M33 38c-4 10-4 22 1 30l6 4V40zM67 38c4 10 4 22-1 30l-6 4V40z" fill="#2a1a12"/>
    <path d="M37 40h26v16c0 9-6 15-13 15s-13-6-13-15z" fill="#f0c9a0"/>
    <path d="M37 55c2 13 8 19 13 19s11-6 13-19c-3 5-8 6-13 6s-10-1-13-6z" fill="#2a1a12"/>
    <path d="M50 57c-4-4-11-3-14 0-3 2-6 2-8-1 0 6 5 9 10 8 5 0 9-2 12-5 3 3 7 5 12 5 5 1 10-2 10-8-2 3-5 3-8 1-3-3-10-4-14 0z" fill="#2a1a12"/>
    <path d="M46.500 65.500q3.500 2 7 0" stroke="#b3202c" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path d="M40 45q3.500-3 7-.5M53 44.500q3.500-2.500 7 .5" stroke="#2a1a12" stroke-width="2.200" fill="none" stroke-linecap="round"/>
    <circle cx="44" cy="49" r="1.700" fill="#2a1a12"/><circle cx="56" cy="49" r="1.700" fill="#2a1a12"/>
    <path d="M50 48v6.500h-2.500" stroke="#b98257" stroke-width="1.600" fill="none" stroke-linecap="round"/>
    <path d="M33 40 28 18l11 8L50 12l11 14 11-8-5 22z" fill="#e2b13c" stroke="#2a1a12" stroke-width="1.600" stroke-linejoin="round"/>
    <path d="M33 40h34v-5H34z" fill="#b3202c"/><circle cx="50" cy="12" r="3" fill="#b3202c"/><circle cx="28" cy="18" r="2.500" fill="#b3202c"/><circle cx="72" cy="18" r="2.500" fill="#b3202c"/>
    <g transform="translate(44.500 24) scale(.46)"><path d="${P.kupa}" fill="#b3202c"/></g>`;
  const king = (cls = "") => `<svg class="king ${cls}" viewBox="0 0 140 200" aria-hidden="true"><rect x="1.500" y="1.500" width="137" height="197" rx="11" fill="#fdfaf1" stroke="#d9ceb4" stroke-width="1.500"/>
    <rect x="24" y="16" width="92" height="168" rx="3" fill="#f6ecd2" stroke="#2a1a12" stroke-width="1.300"/>
    <clipPath id="kc"><rect x="25" y="17" width="90" height="83"/></clipPath>
    <g clip-path="url(#kc)"><g transform="translate(13 10) scale(1.140 .9)">${half}</g></g>
    <g transform="rotate(180 70 100)"><g clip-path="url(#kc)"><g transform="translate(13 10) scale(1.140 .9)">${half}</g></g></g>
    <path d="M25 100h90" stroke="#2a1a12" stroke-width="1.300"/>
    ${[0, 180].map((a) => `<g transform="rotate(${a} 70 100)" fill="#b3202c"><text x="12.500" y="27" text-anchor="middle" font-size="19" font-family="Yeseva One, serif">K</text><g transform="translate(6 31) scale(.55)"><path d="${P.kupa}"/></g></g>`).join("")}</svg>`;
  const plain = (code) => { const s = K[code.slice(-1)], v = code.slice(0, -1), c = isRed(s) ? "#b3202c" : "#1d2321";
    return `<svg class="king" viewBox="0 0 140 200" aria-hidden="true"><rect x="1.500" y="1.500" width="137" height="197" rx="11" fill="#fdfaf1" stroke="#d9ceb4" stroke-width="1.500"/><g fill="${c}"><g transform="translate(37 67) scale(2.750)"><path d="${P[s]}"/></g>
      ${[0, 180].map((a) => `<g transform="rotate(${a} 70 100)"><text x="17" y="31" text-anchor="middle" font-size="25" font-family="Yeseva One, serif">${v}</text><g transform="translate(8.500 36) scale(.7)"><path d="${P[s]}"/></g></g>`).join("")}</g></svg>`; };
  // picture in the middle of each game's card
  const game = { el: `<span class="stack"><i></i><i></i><i></i></span>`, kupa: suit("kupa", "big"), erkek: `<span class="pair"><b>K</b><b>J</b></span>`, kiz: `<span class="pair"><b class="r">Q</b></span>`,
    son: `<span class="pair"><b>12</b><b>13</b></span>`, rifki: king("in"), koz: ["maca", "kupa", "karo", "sinek"].map((s) => suit(s)).join("") };
  window.Art = { suit, mini, king, plain, game, P, isRed };
})();
