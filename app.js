
"use strict";
const APP_VERSION = 26;
/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pad = n => String(n).padStart(2, "0");
const todayStr = () => { const d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
const parseDay = s => { const [y, m, d] = (s || "").split("-").map(Number); return new Date(y, (m || 1) - 1, d || 1); };
const fmtLong = s => parseDay(s).toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" });
const fmtShort = s => parseDay(s).toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "short" });

const CITIES = {
  "München":[48.137,11.575],"Germering":[48.133,11.367],"Fürstenfeldbruck":[48.178,11.255],"Augsburg":[48.371,10.898],
  "Starnberg":[47.998,11.340],"Dachau":[48.260,11.434],"Freising":[48.402,11.749],"Garmisch-Partenkirchen":[47.492,11.095],
  "Nürnberg":[49.452,11.077],"Regensburg":[49.013,12.102],"Stuttgart":[48.776,9.183],"Frankfurt":[50.110,8.682],
  "Köln":[50.938,6.960],"Berlin":[52.520,13.405],"Hamburg":[53.551,9.994],"Bremen":[53.079,8.801],
  "Salzburg":[47.809,13.055],"Innsbruck":[47.269,11.404],"Alpbach":[47.398,11.944],"Wien":[48.208,16.373]
};

/* Sunset after the NOAA sunrise equation; shown in German/Austrian local time */
function sunset(ds, lat, lng) {
  const r = Math.PI / 180, [y, m, d] = ds.split("-").map(Number);
  const J = Date.UTC(y, m - 1, d, 12) / 864e5 + 2440587.5;
  const n = Math.round(J - 2451545 + 0.0008), Js = n - lng / 360;
  const M = (357.5291 + 0.98560028 * Js) % 360;
  const C = 1.9148 * Math.sin(M * r) + 0.02 * Math.sin(2 * M * r) + 0.0003 * Math.sin(3 * M * r);
  const L = (M + C + 282.9372) % 360;
  const Jt = 2451545 + Js + 0.0053 * Math.sin(M * r) - 0.0069 * Math.sin(2 * L * r);
  const dec = Math.asin(Math.sin(L * r) * Math.sin(23.4397 * r));
  const cw = (Math.sin(-0.833 * r) - Math.sin(lat * r) * Math.sin(dec)) / (Math.cos(lat * r) * Math.cos(dec));
  if (cw < -1 || cw > 1) return null;
  const t = new Date((Jt + Math.acos(cw) / r / 360 - 2440587.5) * 864e5);
  return t.toLocaleTimeString("de-DE", { timeZone: "Europe/Berlin", hour: "2-digit", minute: "2-digit" });
}

const I = {
  pin:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
  target:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><path d="M12 12.6l-2.3-2.2a1.5 1.5 0 0 1 2.1-2.2l.2.2.2-.2a1.5 1.5 0 0 1 2.1 2.2z" fill="currentColor" stroke="none"/></svg>',
  listic:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/></svg>',
  film:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 9h18M3 15h18M8 5v4M16 5v4M8 15v4M16 15v4"/></svg>',
  cup:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M16 11h1.5a2.5 2.5 0 0 1 0 5H16M8 3v3M12 3v3"/></svg>',
  food:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3v8a2 2 0 0 0 2 2v8M10 3v8a2 2 0 0 1-2 2M8 3v6M17 21V3c-2 1-3 4-3 7h3"/></svg>',
  glass:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3h10l-1 7a4 4 0 0 1-8 0zM12 14v7M8 21h8"/></svg>',
  walk:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
  museum:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-5 9 5M5 9v9M9.5 9v9M14.5 9v9M19 9v9M3 21h18"/></svg>',
  star:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>',
  music:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/></svg>',
  home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/></svg>',
  heart:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/></svg>',
  photo:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="15" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/></svg>',
  heartfill:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21s-8-4.9-8-11A4.6 4.6 0 0 1 12 7.3 4.6 4.6 0 0 1 20 10c0 6.1-8 11-8 11z"/></svg>',
  starf:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z"/></svg>',
  bulb:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/></svg>',
  plus:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  nav:'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 3L3 10.5l7.5 3 3 7.5z"/></svg>',
  cloud:'<svg viewBox="0 0 24 24" fill="none" stroke="#6E7FA8" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18h10a4 4 0 0 0 .6-8A6 6 0 0 0 6.2 11 3.5 3.5 0 0 0 7 18z"/></svg>',
  sun:'<svg viewBox="0 0 24 24" fill="none" stroke="#D99A1E" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  rain:'<svg viewBox="0 0 24 24" fill="none" stroke="#4B6FB8" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 15h10a4 4 0 0 0 .6-8A6 6 0 0 0 6.2 8 3.5 3.5 0 0 0 7 15zM8 18l-1 3M12 18l-1 3M16 18l-1 3"/></svg>',
  snow:'<svg viewBox="0 0 24 24" fill="none" stroke="#5C8CC0" stroke-width="1.7" stroke-linecap="round"><path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7"/></svg>',
  sunset:'<svg viewBox="0 0 24 24" fill="none" stroke="#D99A1E" stroke-width="1.7" stroke-linecap="round"><path d="M3 18h18M6 14a6 6 0 0 1 12 0M12 4v4M4.2 8.2l1.4 1.4M19.8 8.2l-1.4 1.4M8 21h8"/></svg>',
  up:'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6"/></svg>',
  down:'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
  x:'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  right:'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
  left:'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>'
};
const CATS = {
  kino:{label:"Kino",icon:"film",color:"#4B4FB8"}, cafe:{label:"Café",icon:"cup",color:"#9A6A1E"},
  essen:{label:"Restaurant",icon:"food",color:"#B8325E"}, bar:{label:"Bar",icon:"glass",color:"#7B3FA0"},
  spaziergang:{label:"Spaziergang",icon:"walk",color:"#2F7A4F"}, museum:{label:"Museum",icon:"museum",color:"#4B4FB8"},
  konzert:{label:"Konzert",icon:"music",color:"#7B3FA0"}, aktivitaet:{label:"Aktivität",icon:"star",color:"#C2611F"},
  zuhause:{label:"Zuhause",icon:"home",color:"#9A6A1E"}, sonstiges:{label:"Sonstiges",icon:"heart",color:"#B8325E"}
};
const EVT = { termin:{label:"Termin",color:"#4B4FB8"}, geburtstag:{label:"Geburtstag",color:"#C2611F"}, reise:{label:"Reise",color:"#2F7A4F"}, schule:{label:"Schule/Arbeit",color:"#7B3FA0"}, sonstiges:{label:"Sonstiges",color:"#7C6F74"} };
const DATE_COLOR = "#B8325E";
const WX = { sonnig:{label:"Sonnig",icon:"sun"}, wolkig:{label:"Bewölkt",icon:"cloud"}, regen:{label:"Regen",icon:"rain"}, schnee:{label:"Schnee",icon:"snow"} };
const RSVP = { open:"Noch offen", yes:"Zugesagt", no:"Abgesagt", propose:"Neue Uhrzeit vorgeschlagen" };
const IDEA_TAGS = ["Essen","Aktivität","Ausflug","Zuhause","Reise","Sonstiges"];
const BOW = '<svg class="bow" viewBox="0 0 120 100" aria-hidden="true"><defs><pattern id="gh" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#fff"/><rect width="4" height="8" fill="#D9474F" opacity=".55"/><rect width="8" height="4" fill="#D9474F" opacity=".55"/></pattern></defs><g stroke="#B5323A" stroke-width="1.5"><path d="M60 42 C40 10 8 14 14 40 C18 58 44 54 60 46Z" fill="url(#gh)"/><path d="M60 42 C80 10 112 14 106 40 C102 58 76 54 60 46Z" fill="url(#gh)"/><path d="M56 48 L36 94 L48 88 L54 98 L62 50Z" fill="url(#gh)"/><path d="M64 48 L80 92 L68 87 L64 97 L58 50Z" fill="url(#gh)"/><ellipse cx="60" cy="45" rx="9" ry="8" fill="url(#gh)"/></g></svg>';

/* Seasonal decoration top right of an invitation, chosen by the date's month */
const TOGETHER_SINCE = "2025-12-30";
function starPts(cx, cy, R, r, n) { const p = []; for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, k = i % 2 ? r : R; p.push((cx + k * Math.cos(a)).toFixed(1) + "," + (cy + k * Math.sin(a)).toFixed(1)); } return p.join(" "); }
function spokes(cx, cy, n, r1, r2) { let o = ""; for (let i = 0; i < n; i++) { const a = i * 2 * Math.PI / n; o += `<line x1="${(cx + r1 * Math.cos(a)).toFixed(1)}" y1="${(cy + r1 * Math.sin(a)).toFixed(1)}" x2="${(cx + r2 * Math.cos(a)).toFixed(1)}" y2="${(cy + r2 * Math.sin(a)).toFixed(1)}"/>`; } return o; }
const DECOR = {
  snowman: () => `<circle cx="60" cy="72" r="23" fill="#fff" stroke="#A9BCD0" stroke-width="2"/><circle cx="60" cy="38" r="15" fill="#fff" stroke="#A9BCD0" stroke-width="2"/><rect x="49" y="12" width="22" height="13" rx="2" fill="#2B2B2B"/><rect x="43" y="23" width="34" height="4" rx="2" fill="#2B2B2B"/><rect x="49" y="19" width="22" height="3" fill="#C8323B"/><circle cx="55" cy="36" r="2" fill="#2B2B2B"/><circle cx="65" cy="36" r="2" fill="#2B2B2B"/><path d="M60 40 L75 43 L60 44Z" fill="#E8792B"/><path d="M45 50 Q60 57 75 50 L75 55 Q60 62 45 55Z" fill="#C8323B"/><path d="M68 55 l3 15 l6 -2 l-3 -14z" fill="#C8323B"/><circle cx="60" cy="66" r="2.2" fill="#2B2B2B"/><circle cx="60" cy="76" r="2.2" fill="#2B2B2B"/><path d="M38 64 L22 54 M83 64 L98 52" stroke="#7A5232" stroke-width="3" stroke-linecap="round"/>`,
  candycane: () => `<path d="M72 94 L72 36 A16 16 0 0 0 40 36" fill="none" stroke="#E7C9CF" stroke-width="17" stroke-linecap="round"/><path d="M72 94 L72 36 A16 16 0 0 0 40 36" fill="none" stroke="#fff" stroke-width="14" stroke-linecap="round"/><path d="M72 94 L72 36 A16 16 0 0 0 40 36" fill="none" stroke="#C8323B" stroke-width="14" stroke-dasharray="7 7"/><path d="M64 60 C52 52 46 62 56 64 Z M64 60 C76 52 82 62 72 64 Z" fill="#3E8E4E"/>`,
  angel: () => `<ellipse cx="60" cy="14" rx="11" ry="4" fill="none" stroke="#E2B33C" stroke-width="3"/><path d="M57 42 C40 24 20 28 18 46 C32 46 44 50 57 54Z" fill="#fff" stroke="#C9D3E0" stroke-width="2"/><path d="M63 42 C80 24 100 28 102 46 C88 46 76 50 63 54Z" fill="#fff" stroke="#C9D3E0" stroke-width="2"/><path d="M60 38 L84 94 L36 94Z" fill="#F4D77A" stroke="#E2B33C" stroke-width="2" stroke-linejoin="round"/><circle cx="60" cy="29" r="10" fill="#F6D9C4" stroke="#E2B33C" stroke-width="1.5"/>`,
  star: () => `<polygon points="${starPts(60, 52, 42, 18, 5)}" fill="#F2C14E" stroke="#D49A1E" stroke-width="2.5" stroke-linejoin="round"/><circle cx="48" cy="46" r="3" fill="#fff" opacity=".7"/>`,
  snowflake: () => `<g stroke="#8DB3D9" stroke-width="4" stroke-linecap="round">${spokes(60, 50, 6, 0, 40)}${spokes(60, 50, 6, 22, 22).replace(/<line /g, "<line ")}</g><g stroke="#8DB3D9" stroke-width="3" stroke-linecap="round">${[0,1,2,3,4,5].map(i => { const a = i * Math.PI / 3, x = 60 + 24 * Math.cos(a), y = 50 + 24 * Math.sin(a); return [a + 0.9, a - 0.9].map(b => `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${(x + 10 * Math.cos(b)).toFixed(1)}" y2="${(y + 10 * Math.sin(b)).toFixed(1)}"/>`).join(""); }).join("")}</g>`,
  heart: () => `<defs><pattern id="gh2" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#fff"/><rect width="4" height="8" fill="#D9474F" opacity=".55"/><rect width="8" height="4" fill="#D9474F" opacity=".55"/></pattern></defs><path d="M60 90 C20 62 16 32 38 22 C50 17 58 25 60 34 C62 25 70 17 82 22 C104 32 100 62 60 90Z" fill="url(#gh2)" stroke="#B5323A" stroke-width="2"/>`,
  tulip: () => `<path d="M60 96 L60 50" stroke="#3E8E4E" stroke-width="4"/><path d="M60 82 C44 78 38 64 40 56 C52 60 58 70 60 82Z" fill="#5BAA5F"/><path d="M60 74 C76 70 82 58 80 50 C68 54 62 62 60 74Z" fill="#5BAA5F"/><path d="M42 16 L50 28 L60 12 L70 28 L78 16 C82 36 76 54 60 54 C44 54 38 36 42 16Z" fill="#E2557A" stroke="#B83558" stroke-width="2" stroke-linejoin="round"/>`,
  daisy: () => `<path d="M60 96 L60 60" stroke="#3E8E4E" stroke-width="4"/>${[0,1,2,3,4,5,6,7,8,9].map(i => `<ellipse cx="60" cy="26" rx="7" ry="16" fill="#fff" stroke="#E3D6DA" stroke-width="1.5" transform="rotate(${i * 36} 60 42)"/>`).join("")}<circle cx="60" cy="42" r="10" fill="#F2C14E" stroke="#D49A1E" stroke-width="2"/>`,
  sun: () => `<g stroke="#F2A93B" stroke-width="5" stroke-linecap="round">${spokes(60, 50, 10, 28, 42)}</g><circle cx="60" cy="50" r="21" fill="#F7C548" stroke="#E7A42B" stroke-width="2"/>`,
  icecream: () => `<path d="M44 48 L76 48 L60 96Z" fill="#D9A35B" stroke="#B57E3A" stroke-width="2" stroke-linejoin="round"/><path d="M50 58 L70 58 M53 68 L67 68 M56 78 L64 78" stroke="#B57E3A" stroke-width="1.5"/><circle cx="50" cy="42" r="13" fill="#F3A6C0"/><circle cx="70" cy="42" r="13" fill="#F7E3B5"/><circle cx="60" cy="28" r="13" fill="#A8E0C8"/><circle cx="62" cy="13" r="5" fill="#D9364A"/>`,
  watermelon: () => `<g transform="rotate(-12 60 50)"><path d="M16 40 A44 44 0 0 0 104 40Z" fill="#E8505B"/><path d="M16 40 A44 44 0 0 0 104 40" fill="none" stroke="#3E8E4E" stroke-width="8"/><path d="M22 41 A38 38 0 0 0 98 41" fill="none" stroke="#CDE8B5" stroke-width="3"/>${[[42,52],[60,58],[78,52],[52,64],[68,64]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="2.2" ry="3.4" fill="#2B2B2B"/>`).join("")}<path d="M16 40 L104 40" stroke="#E8505B" stroke-width="2"/></g>`,
  leaf: () => `<path d="M60 8 C90 28 96 66 60 90 C24 66 30 28 60 8Z" fill="#D9772B" stroke="#B35A1C" stroke-width="2"/><path d="M60 16 L60 98 M60 40 L76 30 M60 40 L44 30 M60 58 L80 46 M60 58 L40 46 M60 74 L76 64 M60 74 L44 64" stroke="#B35A1C" stroke-width="2" stroke-linecap="round"/>`,
  pumpkin: () => `<path d="M60 30 C58 22 62 16 66 14" stroke="#5E7A2E" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M66 22 C76 14 88 18 86 26 C78 28 72 26 66 22Z" fill="#5BAA5F"/><ellipse cx="42" cy="62" rx="20" ry="26" fill="#E8842F" stroke="#C2631F" stroke-width="2"/><ellipse cx="78" cy="62" rx="20" ry="26" fill="#E8842F" stroke="#C2631F" stroke-width="2"/><ellipse cx="60" cy="62" rx="18" ry="28" fill="#F0953C" stroke="#C2631F" stroke-width="2"/>`,
  jackface: () => `<g transform="translate(60 92) scale(2.6)">${jack(0, 0, 1, true)}</g>`,
  batd: () => `<g transform="translate(18 40) scale(2.3)">${bat(0, 0, 1, "#2A1B2E")}</g>`,
  bunnyd: () => `<g transform="translate(40 96) scale(1.9)">${bunny(0, 0, 1)}</g>`,
  eggd: () => `<g transform="translate(60 96) scale(4)">${egg(0, 0, 1, "#F7B6CC", "#fff")}</g>`,
  spires: () => `<g fill="#2A2D38"><rect x="30" y="50" width="16" height="50"/><path d="M28 50 L38 6 L48 50Z"/><rect x="74" y="50" width="16" height="50"/><path d="M72 50 L82 6 L92 50Z"/><rect x="44" y="64" width="32" height="36"/><path d="M44 64 L60 46 L76 64Z"/></g><rect x="57" y="78" width="4" height="7" fill="#C8102E"/>`,
  acorn: () => `<path d="M60 22 L62 12" stroke="#6B4421" stroke-width="4" stroke-linecap="round"/><path d="M40 46 C40 76 60 92 60 92 C60 92 80 76 80 46Z" fill="#C88A4A" stroke="#9C6631" stroke-width="2"/><path d="M34 48 C34 26 86 26 86 48Z" fill="#8A5A2B" stroke="#6B4421" stroke-width="2"/><path d="M40 40 L80 40 M44 33 L76 33" stroke="#6B4421" stroke-width="1.5" opacity=".6"/>`
};
function decor(ds, prague) {
  const [y, m, d] = (ds || "").split("-").map(Number);
  let set;
  const md = m * 100 + d;
  if (prague) set = ["spires"];
  else if (md === 1006 || (m === 12 && d === 30) || (m === 2 && d >= 10 && d <= 16)) set = ["heart"];
  else if (md >= 1025 && md <= 1031) set = ["jackface", "batd"];
  else if (y && ds === dstr(thanksgivingDay(y))) set = ["pumpkin", "leaf"];
  else if (y && (() => { const e = easterSunday(y), a = new Date(e), b = new Date(e); a.setDate(e.getDate() - 2); b.setDate(e.getDate() + 1); return ds >= dstr(a) && ds <= dstr(b); })()) set = ["bunnyd", "eggd"];
  else if (m === 12) set = ["candycane", "angel", "star", "snowman"];
  else if (m === 1 || m === 2) set = ["snowman", "snowflake"];
  else if (m >= 3 && m <= 5) set = ["tulip", "daisy"];
  else if (m >= 6 && m <= 8) set = ["sun", "icecream", "watermelon"];
  else if (m >= 9 && m <= 11) set = ["leaf", "pumpkin", "acorn"];
  else return BOW;
  const h = [...ds].reduce((a, c) => a + c.charCodeAt(0), 0);
  return `<svg class="bow" viewBox="0 0 120 100" aria-hidden="true">${DECOR[set[h % set.length]]()}</svg>`;
}
function togetherBox() {
  const start = parseDay(TOGETHER_SINCE), now = parseDay(todayStr());
  const days = Math.round((now - start) / 864e5);
  if (days < 0) return "";
  let y = now.getFullYear() - start.getFullYear(), m = now.getMonth() - start.getMonth(), d = now.getDate() - start.getDate();
  if (d < 0) { m--; d += new Date(now.getFullYear(), now.getMonth(), 0).getDate(); }
  if (m < 0) { y--; m += 12; }
  const parts = [];
  if (y) parts.push(y + (y === 1 ? " Jahr" : " Jahre"));
  if (m) parts.push(m + (m === 1 ? " Monat" : " Monate"));
  if (d || !parts.length) parts.push(d + (d === 1 ? " Tag" : " Tage"));
  const ann = new Date(now.getFullYear(), start.getMonth(), start.getDate());
  let note;
  if (ann.getTime() === now.getTime() && y > 0) note = `Heute ist unser ${y}. Jahrestag!`;
  else {
    if (ann <= now) ann.setFullYear(ann.getFullYear() + 1);
    const left = Math.round((ann - now) / 864e5), n = ann.getFullYear() - start.getFullYear();
    note = `Noch ${left} ${left === 1 ? "Tag" : "Tage"} bis zu unserem ${n}. Jahrestag`;
  }
  const txt = parts.length > 1 ? parts.slice(0, -1).join(", ") + " und " + parts[parts.length - 1] : parts[0];
  return `<div class="together"><div class="eyebrow">Zusammen seit ${esc(start.toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" }))}</div>
    <div class="big">${days.toLocaleString("de-DE")} ${days === 1 ? "Tag" : "Tage"}</div><div>${esc(txt)}</div><div class="note">${esc(note)}</div></div>`;
}


/* ---------- themes: season, weather, holidays, Prague ---------- */
const FFB = { name: "Fürstenfeldbruck", lat: 48.178, lng: 11.255 };
const WEATHER = { state: "none", at: 0 };
let tseed = 7;
const trnd = () => { tseed = (tseed * 9301 + 49297) % 233280; return tseed / 233280; };
const TR = (a, b) => a + trnd() * (b - a);
const dstr = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
function easterSunday(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
    h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
    month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(y, month - 1, day);
}
function thanksgivingDay(y) { const first = new Date(y, 10, 1); return new Date(y, 10, 1 + (4 - first.getDay() + 7) % 7 + 21); }
const PRAG_RE = /\b(prag|praha|prague)\b/i;
function pragueText(x) { return [x.city, x.place, x.title, ...((x.stops || []).map(s => (s.place || "") + " " + (s.name || "")))].join(" "); }
function isPrague(x) { return PRAG_RE.test(pragueText(x)); }
function pragueToday(t) {
  return S.dates.some(d => d.date === t && isPrague(d)) || S.events.some(e => e.date <= t && t <= (e.endDate && e.endDate > e.date ? e.endDate : e.date) && isPrague(e));
}
function seasonOf(m) { return m === 12 || m <= 2 ? "winter" : m <= 5 ? "fruehling" : m <= 8 ? "sommer" : "herbst"; }
function pickTheme(t) {
  const forced = new URLSearchParams(location.search).get("thema");
  if (forced) return forced;
  const [y, m, d] = t.split("-").map(Number), md = m * 100 + d;
  if (md === 1006) return "geburtstag";
  if (pragueToday(t)) return "prag";
  if (md >= 1025 && md <= 1031) return "halloween";
  if (t === dstr(thanksgivingDay(y))) return "thanksgiving";
  if (md >= 1201 && md <= 1226) return "weihnachten";
  const e = easterSunday(y), gf = new Date(e), em = new Date(e); gf.setDate(e.getDate() - 2); em.setDate(e.getDate() + 1);
  if (t >= dstr(gf) && t <= dstr(em)) return "ostern";
  return seasonOf(m);
}
function themeBanner(th, t) {
  const [, m, d] = t.split("-").map(Number);
  if (th === "geburtstag") return ["6. Oktober", "Alles Gute zum Geburtstag mein Alles!"];
  if (th === "weihnachten") { if (d >= 24) return ["Weihnachten", "Frohe Weihnachten!"]; const left = 24 - d; return ["Advent", `Noch ${left} ${left === 1 ? "Tag" : "Tage"} bis Weihnachten`]; }
  if (th === "halloween" && m === 10 && d === 31) return ["31. Oktober", "Happy Halloween!"];
  if (th === "thanksgiving") return ["Thanksgiving", "Happy Thanksgiving!"];
  if (th === "ostern") return ["Ostern", "Frohe Ostern!"];
  if (th === "prag") return ["Heute: Prag", "Ein Abend in der goldenen Stadt"];
  return null;
}
function wxKind(code) {
  if (code == null) return "none";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "schnee";
  if (code >= 51) return "regen";
  if (code >= 3) return "wolken";
  return "sonne";
}
const WX_LABEL = { sonne: "sonnig", wolken: "bewölkt", regen: "Regen", schnee: "Schnee" };
async function loadHomeWeather() {
  if (Date.now() - WEATHER.at < 30 * 60000 && WEATHER.state === "ok") return;
  try {
    const u = `https://api.open-meteo.com/v1/forecast?latitude=${FFB.lat}&longitude=${FFB.lng}&current=temperature_2m,weather_code,is_day&timezone=Europe%2FBerlin`;
    const j = await (await fetch(u)).json(), c = j.current;
    Object.assign(WEATHER, { state: "ok", at: Date.now(), temp: Math.round(c.temperature_2m), kind: wxKind(c.weather_code), night: c.is_day === 0 });
  } catch (e) { WEATHER.state = "err"; }
  if (S.route.name === "home") render();
}

/* scene drawing */
function cloud(x, y, s, c, op) { return `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}" opacity="${op || 1}"><ellipse rx="34" ry="16"/><ellipse cx="-22" cy="6" rx="22" ry="13"/><ellipse cx="24" cy="6" rx="24" ry="13"/><ellipse cx="4" cy="-10" rx="20" ry="14"/></g>`; }
function pine(x, y, s, snow, lights) {
  let g = `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-3" y="-4" width="6" height="10" fill="#6B4421"/><path d="M0 -70 L22 -32 L12 -32 L28 -4 L-28 -4 L-12 -32 L-22 -32Z" fill="#2E6B4A"/>`;
  if (snow) g += `<path d="M0 -70 L10 -52 L4 -54 L0 -48 L-4 -54 L-10 -52Z M-14 -32 L-6 -28 L0 -32 L6 -28 L14 -32 L0 -36Z" fill="#fff"/>`;
  if (lights) {
    const cols = ["#F2C14E", "#E2557A", "#7FB7F2"];
    [[-8, -44], [6, -40], [-14, -18], [0, -22], [14, -14], [-4, -10], [10, -30]].forEach(([a, b], i) => { g += `<circle class="tw" style="animation-delay:${(i * .3).toFixed(1)}s" cx="${a}" cy="${b}" r="2.8" fill="${cols[i % 3]}"/>`; });
    g += `<polygon points="0,-84 3,-75 12,-75 5,-70 8,-61 0,-66 -8,-61 -5,-70 -12,-75 -3,-75" fill="#F2C14E"/>`;
  }
  return g + "</g>";
}
function roundTree(x, y, s, crown, dots) {
  let g = `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-3" y="-20" width="6" height="22" fill="#7A5232"/><circle cy="-34" r="20" fill="${crown}"/><circle cx="-12" cy="-26" r="13" fill="${crown}"/><circle cx="12" cy="-26" r="13" fill="${crown}"/>`;
  if (dots) for (let i = 0; i < 7; i++) g += `<circle cx="${TR(-20, 20).toFixed(1)}" cy="${TR(-48, -18).toFixed(1)}" r="3" fill="${dots}"/>`;
  return g + "</g>";
}
function bareTree(x, y, s) {
  return `<g transform="translate(${x} ${y}) scale(${s})" stroke="#0D0910" stroke-linecap="round" fill="none"><path d="M0 0 C2 -30 -4 -60 2 -90" stroke-width="9"/><path d="M1 -50 C14 -62 22 -66 34 -84 M30 -76 l10 -4 M0 -70 C-14 -80 -22 -96 -30 -104 M-20 -90 l-14 2 M2 -88 C6 -100 4 -108 10 -118" stroke-width="4"/></g>`;
}
function jack(x, y, s, glow) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -24 C-1 -30 2 -34 6 -35" stroke="#4E6B2A" stroke-width="4" fill="none" stroke-linecap="round"/>
    <ellipse cx="-11" cy="-10" rx="13" ry="15" fill="#E8792B"/><ellipse cx="11" cy="-10" rx="13" ry="15" fill="#E8792B"/><ellipse cy="-10" rx="11" ry="16" fill="#F08A35"/>
    ${glow ? `<g fill="#FFE08A" class="tw"><path d="M-12 -16 l5 -7 l5 7z M2 -16 l5 -7 l5 7z"/><path d="M-12 -4 l4 3 l4 -3 l4 3 l4 -3 l4 3 l4 -3 l-2 6 l-20 0z"/></g>` : ""}</g>`;
}
function bat(x, y, s, c) { return `<path transform="translate(${x} ${y}) scale(${s})" d="M0 6 Q6 -4 12 4 Q14 0 16 4 L18 1 L20 4 Q22 0 24 4 Q30 -4 36 6 Q30 4 26 8 Q22 6 18 10 Q14 6 10 8 Q6 4 0 6Z" fill="${c || "#120A16"}"/>`; }
function tomb(x, y, s) { return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-12 0 L-12 -22 Q-12 -34 0 -34 Q12 -34 12 -22 L12 0Z" fill="#3A3140"/><path d="M-5 -22 h10 M0 -27 v12" stroke="#5A4E62" stroke-width="2"/></g>`; }
function bunny(x, y, s) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="-16" rx="18" ry="15" fill="#F2ECE6" stroke="#CFC4BC" stroke-width="1.5"/><circle cx="-18" cy="-12" r="5" fill="#fff" stroke="#CFC4BC"/>
    <ellipse cx="14" cy="-34" rx="5" ry="16" fill="#F2ECE6" stroke="#CFC4BC" stroke-width="1.5" transform="rotate(-12 14 -34)"/><ellipse cx="14" cy="-34" rx="2.2" ry="11" fill="#F5B8C8" transform="rotate(-12 14 -34)"/>
    <ellipse cx="22" cy="-32" rx="5" ry="16" fill="#F2ECE6" stroke="#CFC4BC" stroke-width="1.5" transform="rotate(14 22 -32)"/><ellipse cx="22" cy="-32" rx="2.2" ry="11" fill="#F5B8C8" transform="rotate(14 22 -32)"/>
    <circle cx="16" cy="-20" r="11" fill="#F2ECE6" stroke="#CFC4BC" stroke-width="1.5"/><circle cx="20" cy="-22" r="1.8" fill="#3A2F2F"/><circle cx="26" cy="-18" r="1.8" fill="#E88AA4"/></g>`;
}
function egg(x, y, s, c, c2) { return `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cy="-10" rx="8" ry="10.5" fill="${c}"/><path d="M-7.5 -12 l3 -3 l3 3 l3 -3 l3 3 l3 -3 l2 2" stroke="${c2}" stroke-width="2" fill="none"/><circle cx="-3" cy="-4" r="1.5" fill="${c2}"/><circle cx="3" cy="-5" r="1.5" fill="${c2}"/></g>`; }
function tulip(x, y, s, c) { return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 V-22" stroke="#4E9E48" stroke-width="2.5"/><path d="M-7 -30 L-4 -24 L0 -32 L4 -24 L7 -30 C9 -20 5 -16 0 -16 C-5 -16 -9 -20 -7 -30Z" fill="${c}"/></g>`; }
function balloon(x, y, c, s, delay) { return `<g class="bob" style="animation-delay:${delay}s"><g transform="translate(${x} ${y}) scale(${s})"><path d="M0 22 C-4 40 6 52 0 70" stroke="#9A8A90" stroke-width="1.2" fill="none"/><ellipse rx="16" ry="20" fill="${c}"/><path d="M-3 20 L3 20 L0 24Z" fill="${c}"/><ellipse cx="-6" cy="-7" rx="4" ry="6" fill="#fff" opacity=".35"/></g></g>`; }
function garland(W, y, kind) {
  let g = `<path d="M-10 ${y} Q${W / 4} ${y + 26} ${W / 2} ${y + 6} Q${(3 * W) / 4} ${y + 26} ${W + 10} ${y}" fill="none" stroke="${kind === "xmas" ? "#2E6B4A" : "#B98AA0"}" stroke-width="2.5"/>`;
  const n = kind === "xmas" ? 16 : 13;
  for (let i = 0; i < n; i++) {
    const t = (i + .5) / n, x = -10 + t * (W + 20), half = t < .5 ? t * 2 : (t - .5) * 2, yy = y + 22 * (1 - Math.pow(2 * half - 1, 2));
    if (kind === "xmas") {
      const c = ["#F2C14E", "#E2557A", "#7FB7F2", "#7CD39A"][i % 4];
      g += `<g class="tw" style="animation-delay:${(i % 5 * .35).toFixed(2)}s"><circle cx="${x.toFixed(1)}" cy="${(yy + 6).toFixed(1)}" r="9" fill="${c}" opacity=".3"/><ellipse cx="${x.toFixed(1)}" cy="${(yy + 6).toFixed(1)}" rx="4" ry="6" fill="${c}"/></g><rect x="${(x - 2.5).toFixed(1)}" y="${(yy - 1).toFixed(1)}" width="5" height="3" fill="#3A3A3A"/>`;
    } else {
      const c = ["#E2557A", "#F2C14E", "#7FB7F2", "#7CD39A", "#B07CE0"][i % 5];
      g += `<path d="M${(x - 11).toFixed(1)} ${yy.toFixed(1)} L${(x + 11).toFixed(1)} ${yy.toFixed(1)} L${x.toFixed(1)} ${(yy + 24).toFixed(1)}Z" fill="${c}"/>`;
    }
  }
  return g;
}
function pragueSkyline() {
  let s = "", x = 0;
  tseed = 21;
  // back layer of roofs
  while (x < 390) { const w = TR(14, 30), h = TR(18, 40); s += `<rect x="${x.toFixed(0)}" y="${(212 - h).toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" fill="#1E2029"/><path d="M${x.toFixed(0)} ${(212 - h).toFixed(0)} l${(w / 2).toFixed(0)} -10 l${(w / 2).toFixed(0)} 10Z" fill="#1E2029"/>`; x += w; }
  // castle hill + cathedral (left)
  s += `<path d="M0 214 L0 176 L40 172 L150 170 L170 176 L170 214Z" fill="#17181F"/>`;
  s += `<rect x="70" y="128" width="54" height="46" fill="#17181F"/><path d="M70 128 L97 104 L124 128Z" fill="#17181F"/>`;
  s += `<rect x="78" y="96" width="10" height="36" fill="#17181F"/><path d="M76 96 L83 62 L90 96Z" fill="#17181F"/><rect x="104" y="100" width="10" height="32" fill="#17181F"/><path d="M102 100 L109 70 L116 100Z" fill="#17181F"/>`;
  s += `<rect x="128" y="112" width="14" height="60" fill="#17181F"/><path d="M126 112 L135 84 L144 112Z" fill="#17181F"/>`;
  // twin towers (right)
  s += `<rect x="262" y="120" width="16" height="92" fill="#15161C"/><rect x="292" y="120" width="16" height="92" fill="#15161C"/><rect x="270" y="150" width="30" height="62" fill="#15161C"/>`;
  [[270, 120], [300, 120]].forEach(([cx, cy]) => { s += `<path d="M${cx - 10} ${cy} L${cx} ${cy - 40} L${cx + 10} ${cy}Z" fill="#15161C"/><path d="M${cx - 10} ${cy} l3 -12 l3 12 M${cx + 4} ${cy} l3 -12 l3 12" fill="#15161C" stroke="#15161C"/>`; });
  // windows: a few warm lights, one red
  [[96, 150, "#E9C77B"], [140, 140, "#E9C77B"], [282, 170, "#C8102E"], [46, 190, "#E9C77B"], [220, 196, "#E9C77B"], [350, 200, "#E9C77B"]].forEach(([a, b, c]) => { s += `<rect x="${a}" y="${b}" width="3" height="5" fill="${c}" opacity=".85"/>`; });
  // river + bridge
  s += `<rect x="0" y="214" width="390" height="86" fill="#0E0F14"/>`;
  s += `<path d="M0 222 H390 V234 H0Z" fill="#191A21"/>`;
  for (let i = 0; i < 8; i++) s += `<path d="M${10 + i * 50} 234 a20 16 0 0 1 40 0Z" fill="#0E0F14"/>`;
  for (let i = 0; i < 6; i++) { const lx = 30 + i * 66; s += `<rect x="${lx}" y="206" width="2" height="16" fill="#26272F"/><circle class="tw" style="animation-delay:${(i * .5).toFixed(1)}s" cx="${lx + 1}" cy="205" r="7" fill="#F2D58A" opacity=".25"/><circle cx="${lx + 1}" cy="205" r="2" fill="#F2D58A"/>`; }
  for (let i = 0; i < 14; i++) s += `<rect x="${TR(0, 370).toFixed(0)}" y="${TR(246, 292).toFixed(0)}" width="${TR(10, 40).toFixed(0)}" height="1.5" fill="#3A3D4C" opacity=".7"/>`;
  return s;
}
const SKY = {
  winter: ["#BCD3EC", "#EEF4FA"], fruehling: ["#BFE5F4", "#F4FBF1"], sommer: ["#86CFF2", "#FFF0CF"], herbst: ["#F0C18F", "#FBEBD9"],
  regen: ["#7F8B9C", "#C8D0DA"], nacht: ["#14213D", "#3A5280"], geburtstag: ["#FBD3E0", "#FFF4EC"], halloween: ["#1B0F24", "#6B2A1E"],
  thanksgiving: ["#F2B872", "#FCE9CF"], ostern: ["#C4E6F6", "#F6FBEF"], prag: ["#08080B", "#2A2D38"]
};
const HILLS = {
  winter: ["#E4ECF5", "#FFFFFF"], fruehling: ["#9BD27F", "#C4E7A8"], sommer: ["#6DB85A", "#A6D97B"], herbst: ["#C9873E", "#E3B46A"],
  weihnachten: ["#C9D6E8", "#EEF3FA"], geburtstag: ["#F4B3C9", "#FAD7E2"], halloween: ["#1E1424", "#2A1B2E"], thanksgiving: ["#C98A3E", "#E2B46A"], ostern: ["#8FCB72", "#B7E19C"]
};
function scene(th, wx) {
  tseed = 11;
  const W = 390, H = 300, kind = wx.kind || "none";
  const night = th === "weihnachten" || th === "prag" || th === "halloween" || !!wx.night;
  const dim = !!wx.night && !["prag", "halloween"].includes(th);
  const skyKey = th === "prag" || th === "halloween" ? th : night ? "nacht" : th === "geburtstag" || th === "thanksgiving" || th === "ostern" ? th : kind === "regen" ? "regen" : th;
  let nightSky = "";
  const sky = SKY[skyKey] || SKY.herbst, hl = HILLS[th] || HILLS.herbst;
  let s = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>
    <linearGradient id="hsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient>
    <radialGradient id="hglow"><stop offset="0" stop-color="#FFE7A3" stop-opacity=".9"/><stop offset="1" stop-color="#FFE7A3" stop-opacity="0"/></radialGradient>
    <radialGradient id="hmoon"><stop offset="0" stop-color="#F7D27A" stop-opacity=".7"/><stop offset="1" stop-color="#F7D27A" stop-opacity="0"/></radialGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#hsky)"/>`;
  if (th === "prag") {
    for (let i = 0; i < 30; i++) s += `<circle cx="${TR(0, W).toFixed(0)}" cy="${TR(0, 120).toFixed(0)}" r="${TR(.5, 1.2).toFixed(1)}" fill="#fff" opacity="${TR(.2, .6).toFixed(2)}"/>`;
    s += `<circle cx="300" cy="64" r="26" fill="#D9DCE4" opacity=".85"/>` + cloud(290, 78, 1.4, "#2A2D38", .85) + cloud(110, 50, 1.6, "#1C1E26", .9);
    s += pragueSkyline();
  } else if (th === "halloween") {
    s += `<circle cx="300" cy="90" r="80" fill="url(#hmoon)"/><circle cx="300" cy="90" r="40" fill="#F7D27A"/><circle cx="288" cy="80" r="6" fill="#E9BE62" opacity=".6"/><circle cx="312" cy="102" r="8" fill="#E9BE62" opacity=".5"/>`;
    s += bat(250, 60, .9) + bat(330, 120, .7) + bat(200, 96, .6);
    s += `<path d="M0 214 C80 186 160 196 230 206 C300 216 340 194 390 198 L390 300 L0 300Z" fill="${hl[0]}"/>`;
    s += bareTree(52, 214, 1) + tomb(160, 222, .9) + tomb(196, 228, .7);
    s += `<path d="M0 244 C90 222 190 232 260 240 C330 248 360 232 390 234 L390 300 L0 300Z" fill="${hl[1]}"/>`;
    s += jack(250, 262, 1.2, true) + jack(300, 268, .9, true) + jack(100, 272, .8, true);
    s += `<ellipse cx="120" cy="250" rx="160" ry="14" fill="#fff" opacity=".06"/><ellipse cx="300" cy="262" rx="140" ry="12" fill="#fff" opacity=".07"/>`;
  } else {
    if (night) {
      let ns = "";
      for (let i = 0; i < 40; i++) ns += `<circle cx="${TR(0, W).toFixed(0)}" cy="${TR(60, 170).toFixed(0)}" r="${TR(.6, 1.6).toFixed(1)}" fill="#fff" opacity="${TR(.4, 1).toFixed(2)}"/>`;
      ns += `<circle cx="200" cy="150" r="18" fill="#F6E7B4"/><circle cx="209" cy="144" r="16" fill="${sky[0]}"/>`;
      if (dim) nightSky = ns; else s += ns;
    } else if (kind === "sonne" || th === "geburtstag" || th === "ostern" || th === "thanksgiving" || kind === "none") {
      s += `<circle cx="320" cy="${th === "thanksgiving" ? 150 : 90}" r="90" fill="url(#hglow)"/><circle cx="320" cy="${th === "thanksgiving" ? 150 : 90}" r="26" fill="#FFD25E"/>`;
    }
    if (th !== "weihnachten") {
      if (kind === "wolken" || kind === "regen" || kind === "schnee") {
        const c = night ? "#4A5570" : kind === "regen" ? "#6E7A8C" : "#FFFFFF";
        s += cloud(80, 110, 1.3, c, .95) + cloud(250, 95, 1.6, c, .95) + cloud(370, 130, 1.1, c, .95);
      } else if (!night) s += cloud(70, 120, .9, "#FFFFFF", .9) + cloud(200, 100, .7, "#FFFFFF", .9);
    }
    s += `<path d="M0 205 C70 170 140 180 210 196 C280 212 330 178 390 186 L390 300 L0 300Z" fill="${hl[0]}"/>`;
    if (th === "sommer") s += `<path d="M0 236 C120 226 260 230 390 238 L390 252 C260 246 120 244 0 252Z" fill="#7CC7E8" opacity=".9"/>`;
    s += `<path d="M0 240 C90 212 180 226 250 236 C320 246 360 226 390 228 L390 300 L0 300Z" fill="${hl[1]}"/>`;
    if (th === "weihnachten") s += pine(70, 230, .9, true) + pine(118, 238, .7, true) + pine(300, 236, 1.2, true, true) + `<g transform="translate(220 262) scale(.9)"><circle cy="-14" r="14" fill="#fff" stroke="#C8D6E6"/><circle cy="-36" r="10" fill="#fff" stroke="#C8D6E6"/><rect x="-7" y="-56" width="14" height="10" fill="#2B2B2B"/><rect x="-11" y="-47" width="22" height="3" fill="#2B2B2B"/><path d="M0 -36 l9 2 l-9 1z" fill="#E8792B"/><path d="M-9 -28 Q0 -24 9 -28 L9 -25 Q0 -21 -9 -25Z" fill="#C8323B"/></g>`;
    else if (th === "geburtstag") s += balloon(60, 150, "#E2557A", 1.1, 0) + balloon(95, 170, "#F2C14E", .9, 1) + balloon(300, 160, "#7FB7F2", 1.15, .5) + balloon(338, 180, "#B07CE0", .9, 1.5) + balloon(268, 190, "#7CD39A", .8, 2) + garland(W, 4, "bunting");
    else if (th === "ostern") {
      s += roundTree(60, 228, 1, "#7DBF6A", "#F7B6CC") + bunny(250, 268, 1.25);
      [["#F7B6CC", "#fff"], ["#F2C14E", "#E2557A"], ["#7FB7F2", "#fff"], ["#B07CE0", "#F2C14E"], ["#7CD39A", "#fff"]].forEach(([a, b], i) => { s += egg(110 + i * 28 + (i > 2 ? 150 : 0), 280 - (i % 2) * 6, 1, a, b); });
      for (let i = 0; i < 9; i++) s += tulip(TR(0, W), TR(276, 296), .9, ["#E2557A", "#F2C14E", "#B07CE0"][i % 3]);
    } else if (th === "thanksgiving") {
      s += roundTree(55, 230, 1.1, "#D9772B") + roundTree(340, 232, 1.2, "#C2531F");
      for (let i = 0; i < 10; i++) { const x = 130 + i * 9; s += `<path d="M${x} 270 C${x - 2} 250 ${x + 3} 236 ${x + 1} 222" stroke="#C99A3E" stroke-width="2" fill="none"/><ellipse cx="${x + 1}" cy="222" rx="2.5" ry="7" fill="#E2B04A"/>`; }
      s += jack(250, 272, 1.1, false) + jack(282, 278, .8, false);
    } else if (th === "winter") s += pine(60, 228, .9, true) + pine(100, 236, .7, true) + pine(330, 230, 1, true);
    else if (th === "fruehling") { s += roundTree(70, 226, 1, "#7DBF6A", "#F7B6CC") + roundTree(320, 232, 1.2, "#7DBF6A", "#FFFFFF"); for (let i = 0; i < 18; i++) s += `<circle cx="${TR(0, W).toFixed(0)}" cy="${TR(250, 295).toFixed(0)}" r="3" fill="${["#F7B6CC", "#FFFFFF", "#F2C14E"][i % 3]}"/>`; }
    else if (th === "sommer") s += roundTree(50, 232, 1.1, "#4E9E48") + roundTree(340, 234, 1.3, "#4E9E48");
    else s += roundTree(60, 230, 1.1, "#D9772B") + roundTree(110, 236, .8, "#C2531F") + roundTree(325, 232, 1.3, "#E2A23B");
    if (dim) s += `<rect width="${W}" height="${H}" fill="#0B1430" opacity="${th === "weihnachten" ? ".28" : ".38"}"/>` + nightSky;
    if (th === "weihnachten") s += garland(W, 4, "xmas");
  }
  return { svg: s + "</svg>", night, garland: th === "weihnachten" || th === "geburtstag" };
}
function particleSet(th, wx) {
  const k = wx.kind, list = [];
  if (th === "geburtstag") list.push(["confetti", 30]);
  else if (th === "halloween") list.push(["bat", 5], ["fog", 3]);
  else if (th === "prag") { list.push(["fog", 4]); if (k === "regen") list.push(["rain", 30]); if (k === "schnee") list.push(["snow", 25]); }
  else {
    if (k === "schnee" || th === "weihnachten") list.push(["snow", 36]);
    if (k === "regen") list.push(["rain", 55]);
    if (th === "herbst" || th === "thanksgiving") list.push(["leaf", k === "regen" ? 6 : 12]);
    if ((th === "fruehling" || th === "ostern") && k !== "regen") list.push(["petal", 14]);
  }
  return list;
}
function particlesHTML(list) {
  tseed = 3;
  const one = {
    snow: () => `<div style="width:${TR(4, 8).toFixed(0)}px;height:${TR(4, 8).toFixed(0)}px;border-radius:50%;background:#fff;box-shadow:0 0 3px rgba(120,150,190,.7)"></div>`,
    rain: () => `<div style="width:2px;height:${TR(14, 22).toFixed(0)}px;border-radius:2px;background:rgba(90,110,140,.5)"></div>`,
    leaf: () => `<svg width="22" height="22" viewBox="0 0 24 24"><path d="M12 2C19 7 20 15 12 22 4 15 5 7 12 2Z" fill="${["#D9772B", "#C2531F", "#E2A23B", "#9C3B22"][Math.floor(TR(0, 4))]}"/><path d="M12 5v16" stroke="#7A3A16"/></svg>`,
    petal: () => `<svg width="16" height="12" viewBox="0 0 16 12"><ellipse cx="8" cy="6" rx="7" ry="4" fill="#F4B6CB"/></svg>`,
    confetti: () => `<div style="width:7px;height:11px;border-radius:2px;background:${["#E2557A", "#F2C14E", "#7FB7F2", "#7CD39A", "#B07CE0"][Math.floor(TR(0, 5))]}"></div>`,
    bat: () => `<svg width="40" height="14" viewBox="0 0 36 12">${bat(0, 0, 1, "#0D0910")}</svg>`,
    fog: () => `<div class="fogb"></div>`
  };
  const speed = { snow: [9, 16], rain: [.7, 1.1], leaf: [9, 15], petal: [10, 16], confetti: [6, 10], bat: [12, 20], fog: [40, 70] };
  let out = "";
  list.forEach(([kind, n]) => {
    for (let i = 0; i < n; i++) {
      const d = TR(...speed[kind]);
      const top = kind === "bat" ? TR(5, 60) : kind === "fog" ? TR(15, 85) : null;
      out += `<div class="pt ${kind}" style="left:${kind === "bat" || kind === "fog" ? 0 : TR(0, 100).toFixed(1)}%;${top != null ? `top:${top.toFixed(0)}%;` : ""}--d:${d.toFixed(2)}s;--dl:-${TR(0, d).toFixed(2)}s;--s:${TR(2.5, 5).toFixed(2)}s">${one[kind]()}</div>`;
    }
  });
  return out;
}
let themeKey = "";
function applyTheme(isHome) {
  const t = todayStr(), th = pickTheme(t);
  const wx = WEATHER.state === "ok" ? WEATHER : { kind: "none" };
  const pal = ["winter", "fruehling", "sommer", "herbst"].includes(th) && wx.kind === "regen" ? "regen" : th;
  const b = document.body;
  b.dataset.th = pal;
  const forcedEve = new URLSearchParams(location.search).get("abend");
  const evening = forcedEve != null ? forcedEve !== "0" : !!wx.night;
  if (forcedEve != null) wx.night = evening;
  const ev = evening && th !== "halloween" && th !== "prag";
  b.classList.toggle("dark", th === "halloween" || th === "prag" || ev);
  b.classList.toggle("evening", ev);
  b.classList.toggle("scene", !!isHome);
  const hb = !!themeBanner(th, t);
  const lowB = th === "prag" || th === "geburtstag";
  b.classList.toggle("bannerlow", hb && lowB);
  b.classList.toggle("bannertop", hb && !lowB);
  const key = th + "|" + wx.kind + "|" + (wx.night ? 1 : 0) + "|" + pal;
  if (key !== themeKey) {
    themeKey = key;
    const sc = scene(th, wx);
    let hero = $("#hero"); if (!hero) { hero = document.createElement("div"); hero.id = "hero"; hero.className = "hero"; b.prepend(hero); }
    hero.innerHTML = sc.svg;
    b.classList.toggle("darkhero", sc.night);
    b.classList.toggle("garland", sc.garland);
    let ptl = $("#ptl"); if (!ptl) { ptl = document.createElement("div"); ptl.id = "ptl"; ptl.className = "ptl"; ptl.setAttribute("aria-hidden", "true"); b.appendChild(ptl); }
    ptl.innerHTML = particlesHTML(particleSet(th, wx));
  }
  return th;
}
function sceneTop(th) {
  const t = todayStr(), bn = themeBanner(th, t);
  const lbl = WEATHER.night && WEATHER.kind === "sonne" ? "klar" : (WX_LABEL[WEATHER.kind] || "");
  const chip = WEATHER.state === "ok" ? `<div class="wxchip2">${esc(FFB.name)} · <b>${WEATHER.temp}°</b> · ${esc(lbl)}</div>` : `<div class="wxchip2">${esc(FFB.name)}</div>`;
  const low = th === "prag" || th === "geburtstag";
  const banner = bn ? `<div class="bday ${low ? "low" : "top"}"><div class="eyebrow">${esc(bn[0])}</div><div class="msg">${esc(bn[1])}</div></div>` : "";
  return low ? chip + `<div class="scene-space"></div>` + banner : chip + banner + `<div class="scene-space"></div>`;
}

/* ---------- weather (Open-Meteo, no key) ---------- */
function wmo(code) {
  if (code == null) return { label: "", icon: "cloud" };
  if (code === 0) return { label: "Klar", icon: "sun" };
  if (code <= 2) return { label: "Teils bewölkt", icon: "sun" };
  if (code === 3) return { label: "Bewölkt", icon: "cloud" };
  if (code === 45 || code === 48) return { label: "Nebel", icon: "cloud" };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { label: "Schnee", icon: "snow" };
  if (code >= 95) return { label: "Gewitter", icon: "rain" };
  if (code >= 80) return { label: "Schauer", icon: "rain" };
  if (code >= 51) return { label: "Regen", icon: "rain" };
  return { label: "", icon: "cloud" };
}
async function geocode(city) {
  if (!city) return null;
  try {
    const r = await fetch("https://geocoding-api.open-meteo.com/v1/search?count=1&language=de&format=json&name=" + encodeURIComponent(city));
    const j = await r.json(); const g = j.results && j.results[0];
    if (g) return { lat: g.latitude, lng: g.longitude };
  } catch (e) {}
  const c = CITIES[city]; return c ? { lat: c[0], lng: c[1] } : null;
}
const WXC = {};
function wxKey(d) { return d.date + "|" + d.lat + "|" + d.lng; }
async function loadWeather(d) {
  if (!d || d.lat == null || !d.date) return;
  const key = wxKey(d); if (WXC[key]) return;
  const days = Math.round((parseDay(d.date) - parseDay(todayStr())) / 864e5);
  if (days < 0 || days > 15) { WXC[key] = { state: "far", days }; return; }
  WXC[key] = { state: "loading" };
  try {
    const u = `https://api.open-meteo.com/v1/forecast?latitude=${d.lat}&longitude=${d.lng}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunset&timezone=auto&start_date=${d.date}&end_date=${d.date}`;
    const j = await (await fetch(u)).json(); const x = j.daily;
    WXC[key] = { state: "ok", hi: Math.round(x.temperature_2m_max[0]), lo: Math.round(x.temperature_2m_min[0]), rain: x.precipitation_probability_max[0], code: x.weather_code[0], sunset: (x.sunset[0] || "").slice(11, 16) };
  } catch (e) { WXC[key] = { state: "err" }; }
  if (S.route.name === "date" || S.route.name === "event") render();
}

/* ---------- state ---------- */
const CFG = window.AN_CONFIG || {};
const configured = !!(CFG.SUPABASE_URL && !/^HIER/.test(CFG.SUPABASE_URL) && CFG.SUPABASE_KEY && !/^HIER/.test(CFG.SUPABASE_KEY));
const sb = configured && window.supabase ? window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } }) : null;

const S = {
  phase: "boot", email: "", me: null, slow: false, loaded: false,
  dates: [], events: [], comments: [], photos: [], ideas: [], people: {}, urls: {},
  nudges: [], answers: [], questions: [], prefs: null, extrasOk: false, recapIdx: null,
  calMonth: todayStr().slice(0, 7), calDay: todayStr(),
  route: { name: "home" }, draft: null, setup: false, err: ""
};

function toast(msg) {
  const t = document.createElement("div"); t.className = "toast"; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 3800);
}
async function run(p, okMsg) {
  try {
    const { error } = await p;
    if (error) { console.error(error); toast("Speichern hat nicht geklappt: " + (error.message || "unbekannter Fehler")); return false; }
    if (okMsg) toast(okMsg);
    queueReload();
    return true;
  } catch (e) { console.error(e); toast("Keine Verbindung. Prüfe dein Internet und versuch es nochmal."); return false; }
}

/* ---------- data ---------- */
let reloadT = null, loading = false, again = false;
function queueReload() { clearTimeout(reloadT); reloadT = setTimeout(loadAll, 250); }
async function loadAll() {
  if (!sb || S.phase !== "app") return;
  if (loading) { again = true; return; }
  loading = true;
  const slowT = setTimeout(() => { S.slow = true; render(); }, 10000);
  try {
    const [d, c, p, i, pe] = await Promise.all([
      sb.from("dates").select("*"), sb.from("comments").select("*"), sb.from("photos").select("*"),
      sb.from("ideas").select("*"), sb.from("people").select("*")
    ]);
    const bad = [d, c, p, i, pe].find(r => r.error);
    if (bad) throw bad.error;
    const rows = d.data.map(r => ({ ...(r.data || {}), id: r.id, createdBy: r.created_by }));
    S.dates = rows.filter(x => !x.kind || x.kind === "date"); S.events = rows.filter(x => x.kind === "event"); S.surprises = rows.filter(x => x.kind === "surprise"); S.lists = rows.filter(x => x.kind === "list"); S.missions = rows.filter(x => x.kind === "mission"); S.litems = rows.filter(x => x.kind === "litem");
    S.comments = c.data.map(r => ({ id: r.id, dateId: r.date_id, by: r.author, text: r.body, at: Date.parse(r.created_at) }));
    S.photos = p.data.map(r => ({ id: r.id, dateId: r.date_id, path: r.path, by: r.author, at: Date.parse(r.created_at) }));
    S.ideas = i.data.map(r => ({ id: r.id, text: r.body, tag: r.tag, done: r.done, by: r.author, at: Date.parse(r.created_at), approvedBy: r.approved_by || null, approved: !!r.approved_at, dateId: r.date_id || null }));
    const m = {}; pe.data.forEach(r => { m[r.id] = { name: r.name, initial: r.initial }; }); S.people = m;
    S.loaded = true; S.slow = false;
    const need = S.photos.map(x => x.path).filter(x => !S.urls[x]);
    if (need.length) {
      const { data } = await sb.storage.from("photos").createSignedUrls(need, 60 * 60 * 24 * 7);
      (data || []).forEach(x => { if (x.signedUrl && x.path) S.urls[x.path] = x.signedUrl; });
    }
    try { await loadExtras(); } catch (e) { console.error(e); }
    checkSurprise();
    if (S.route.name === "edit" && S.draftMissing) startDraft(S.route.id), render(true);
    if (S.route.name === "eventedit" && S.draftMissing) startEventDraft(S.route.id), render(true);
  } catch (e) { console.error(e); S.slow = true; }
  clearTimeout(slowT); loading = false;
  render();
  if (again) { again = false; queueReload(); }
}
function subscribe() {
  sb.channel("an-dates").on("postgres_changes", { event: "*", schema: "public" }, queueReload).subscribe();
  document.addEventListener("visibilitychange", () => { if (!document.hidden && S.phase === "app") loadAll(); });
  setInterval(() => { if (S.route.name === "home" && S.phase === "app") render(); }, 60000);
}

/* ---------- people ---------- */
function personName(id) { const p = S.people[id]; return (p && p.name) || "Jemand"; }
function personInitial(id) { const p = S.people[id]; return (p && (p.initial || (p.name || "").charAt(0))) || "?"; }
function otherPerson() { return Object.keys(S.people).find(i => i !== S.me) || null; }

/* ---------- routing ---------- */
function readRoute() {
  const h = location.hash.slice(1);
  if (h === "ideen") return { name: "ideas" };
  if (h === "sudoku") return { name: "sudoku" };
  if (h === "missionen") return { name: "missions" };
  if (h === "neue-mission") return { name: "missionnew" };
  if (h.startsWith("m-")) return { name: "mission", id: h.slice(2) };
  if (h === "listen") return { name: "lists" };
  if (h.startsWith("liste-")) return { name: "list", id: h.slice(6) };
  if (h === "erinnerungen") return { name: "memories" };
  if (h === "karte") return { name: "map" };
  if (h === "rueckblick") return { name: "recap" };
  if (h === "bewertung") return { name: "ratings" };
  if (h === "fragen") return { name: "questions" };
  if (h === "einstellungen") return { name: "settings" };
  if (h === "kalender") return { name: "calendar" };
  if (h === "neuer-termin") return { name: "eventedit", id: null };
  if (h.startsWith("termin-bearbeiten-")) return { name: "eventedit", id: h.slice(18) };
  if (h.startsWith("t-")) return { name: "event", id: h.slice(2) };
  if (h === "neu") return { name: "edit", id: null };
  if (h.startsWith("bearbeiten-")) return { name: "edit", id: h.slice(11) };
  if (h.startsWith("d-")) return { name: "date", id: h.slice(2) };
  return { name: "home" };
}
function onRoute() { S.route = readRoute(); if (S.route.name !== "edit") S.planIdeaId = null; if (S.route.name === "edit") startDraft(S.route.id); if (S.route.name === "eventedit") startEventDraft(S.route.id); render(true); window.scrollTo(0, 0); }
window.addEventListener("hashchange", onRoute);

/* ---------- render ---------- */
function render(force) {
  const app = $("#app");
  if (S.phase !== "app") { document.body.classList.remove("scene"); app.innerHTML = viewGate(); const t = $("#tabs"); if (t) t.remove(); return; }
  if (!force && (S.route.name === "edit" || S.route.name === "eventedit")) return;
  const ae = document.activeElement, aid = ae && ae.id; let sel = null; try { sel = ae && ae.selectionStart; } catch (e) {}
  const keep = {};
  if (!force) document.querySelectorAll("#app input[id], #app textarea[id]").forEach(el => { if (el.type !== "file" && el.type !== "checkbox") keep[el.id] = el.value; });
  const v = S.route.name;
  S.theme = applyTheme(v === "home" || v === "sudoku");
  const rk = v + "|" + (S.route.id || "");
  app.classList.toggle("noanim", S.lastRk === rk); S.lastRk = rk;
  document.body.classList.toggle("sdkpage", v === "sudoku");
  app.innerHTML = header() + (v === "date" ? viewDate() : v === "edit" ? viewEdit() : v === "missions" ? viewMissions() : v === "missionnew" ? viewMissionNew() : v === "mission" ? viewMission() : v === "sudoku" ? viewSudoku() : v === "ideas" ? viewIdeas() : v === "lists" ? viewLists() : v === "list" ? viewList() : v === "memories" ? viewMemories() : v === "map" ? viewMap() : v === "recap" ? viewRecap() : v === "ratings" ? viewRatings() : v === "questions" ? viewQuestions() : v === "settings" ? viewSettings() : v === "calendar" ? viewCalendar() : v === "event" ? viewEvent() : v === "eventedit" ? viewEventEdit() : viewHome());
  Object.entries(keep).forEach(([id, val]) => { const el = document.getElementById(id); if (el) el.value = val; });
  if (aid) { const el = document.getElementById(aid); if (el) { el.focus(); try { if (sel != null) el.setSelectionRange(sel, sel); } catch (e) {} } }
  renderTabs(); renderSetup();
  if (v === "map") initMap(); else if (mapObj) { mapObj.remove(); mapObj = null; }
  if (v === "mission") initMissionMap(); else if (mmapObj) { mmapObj.remove(); mmapObj = null; }
  if (v === "date") loadWeather(S.dates.find(x => x.id === S.route.id));
  if (v === "event") loadWeather(S.events.find(x => x.id === S.route.id));
}
function viewGate() {
  const mono = '<span class="mono" aria-hidden="true">A<small>+</small>N</span>';
  if (S.phase === "boot") return `<div class="login">${mono}<p class="muted">Lädt …</p></div>`;
  if (S.phase === "noconfig") return `<div class="login">${mono}<h1>Fast fertig</h1><p class="muted">Trag in der Datei config.js die Project URL und den Key aus Supabase ein. Die Schritte stehen in der Anleitung (README).</p></div>`;
  if (S.phase === "notmember") return `<div class="login">${mono}<h1>Nicht freigeschaltet</h1><p class="muted">Die E-Mail ${esc(S.email)} steht nicht auf der Freigabeliste. Niklas muss sie in Supabase in der Tabelle „members“ eintragen.</p><button class="btn" type="button" data-act="logout">Mit anderer E-Mail anmelden</button></div>`;
  if (S.phase === "error") return `<div class="login">${mono}<h1>Verbindung fehlgeschlagen</h1><p class="muted">${esc(S.err)}</p><button class="btn" type="button" data-act="retry">Nochmal versuchen</button></div>`;
  return `<div class="login">${mono}<h1>A+N Dates</h1><p class="muted">Beim ersten Mal tippst du auf „Konto erstellen“, danach immer auf „Anmelden“.</p>
    <form id="loginform"><label class="f" for="lg-mail">E-Mail <input id="lg-mail" class="in" type="email" autocomplete="email" value="${esc(S.email)}" required></label>
    <label class="f" for="lg-pw">Passwort <span class="hint">mindestens 8 Zeichen</span><input id="lg-pw" class="in" type="password" autocomplete="current-password" minlength="8" required></label>
    <button class="btn primary" type="submit" data-mode="login">Anmelden</button>
    <button class="btn" type="submit" data-mode="signup">Konto erstellen</button></form></div>`;
}
function header() {
  const meName = S.me && S.people[S.me] ? esc(S.people[S.me].name) : "";
  const warn = S.slow ? '<div class="banner">Die Daten laden gerade nicht. Prüfe deine Internetverbindung. Was du siehst, ist eventuell nicht aktuell.</div>' : "";
  return warn + `<header class="topbar"><div class="brand"><span class="mono" aria-hidden="true">A<small>+</small>N</span><h1>${["ideas", "lists", "list"].includes(S.route.name) ? "Ideen" : ["memories", "map", "recap", "ratings"].includes(S.route.name) ? "Erinnerungen" : ["missions", "missionnew", "mission"].includes(S.route.name) ? "Missionen" : S.route.name === "sudoku" ? "Sudoku" : S.route.name === "questions" ? "Fragen" : S.route.name === "settings" ? "Einstellungen" : ["calendar", "event", "eventedit"].includes(S.route.name) ? "Kalender" : "Unsere Dates"}</h1></div>
    <div class="who">${meName ? `Hallo ${meName}<br>` : ""}<a class="setlink" href="#einstellungen">Einstellungen</a></div></header>`;
}
function renderTabs() {
  let el = $("#tabs");
  if (!el) { el = document.createElement("div"); el.id = "tabs"; el.className = "tabs"; document.body.appendChild(el); }
  const v = S.route.name;
  const cur = v === "date" ? S.dates.find(x => x.id === S.route.id) : null;
  const pastDate = cur && cur.date < todayStr();
  el.innerHTML = `<nav aria-label="Navigation">
    <a href="#" class="${v === "home" || (v === "date" && !pastDate) || ["calendar", "event", "eventedit"].includes(v) ? "on" : ""}">${I.heart}Dates</a>
    <a href="#erinnerungen" class="${["memories", "map", "recap", "ratings"].includes(v) || pastDate ? "on" : ""}">${I.photo}Erinnerungen</a>
    <a href="#neu" class="plus ${v === "edit" ? "on" : ""}"><span class="p">${I.plus}</span>Neues Date</a>
    <a href="#missionen" class="${["missions", "missionnew", "mission"].includes(v) ? "on" : ""}">${I.target}${missionBadge()}Missionen</a>
    <a href="#ideen" class="${["ideas", "lists", "list"].includes(v) ? "on" : ""}">${I.bulb}Ideen</a></nav>`;
}

/* ---------- home ---------- */
function startTime(d) { const s = (d.stops || []).find(x => x.time); const [h, m] = s ? s.time.split(":").map(Number) : [0, 0]; const t = parseDay(d.date); t.setHours(h || 0, m || 0); return t; }
function countdown(d) {
  const ms = startTime(d) - new Date();
  if (ms <= 0) return d.date === todayStr() ? "Heute" : "Jetzt";
  const min = Math.floor(ms / 6e4), h = Math.floor(min / 60), days = Math.round((parseDay(d.date) - parseDay(todayStr())) / 864e5);
  if (days === 0) return h > 0 ? `in ${h} Std ${min % 60} Min` : `in ${min} Min`;
  if (days === 1) return "Morgen";
  return `in ${days} Tagen`;
}
function rsvpChip(d) { const s = (d.rsvp && d.rsvp.status) || "open"; return `<span class="chip ${s}">${RSVP[s]}</span>`; }
function itemCard(d, chip) {
  const dt = parseDay(d.date);
  return `<a class="item" href="#d-${esc(d.id)}"><div class="cal"><b>${dt.getDate()}</b><span>${dt.toLocaleDateString("de-DE", { month: "short" }).replace(".", "")}</span></div>
    <div><div class="t">${esc(d.title || "Date")}</div><div class="s">${esc(fmtShort(d.date))}${d.city ? " · " + esc(d.city) : ""}</div></div>${chip || rsvpChip(d)}</a>`;
}
function viewHome() {
  if (!S.loaded) return '<p class="muted">Lädt …</p>';
  const t = todayStr();
  const sorted = [...S.dates].filter(d => d.date).sort((a, b) => a.date.localeCompare(b.date));
  const up = sorted.filter(d => d.date >= t), past = sorted.filter(d => d.date < t).reverse();
  const next = up[0];
  let h = sceneTop(S.theme) + pushPanel() + togetherBox() + thinkBox() + ideaPills();
  if (next) {
    const first = (next.stops || [])[0];
    h += `<a class="next" href="#d-${esc(next.id)}"><div class="eyebrow">Nächstes Date</div><div class="big">${esc(countdown(next))}</div>
      <div class="title">${esc(fmtLong(next.date))}${first && first.time ? ", " + esc(first.time) + " Uhr" : ""}</div>
      <div class="muted">${esc(next.city || "")}${next.city && next.title ? " · " : ""}${esc(next.title || "")}</div>
      ${next.forName ? `<div class="script">Für ${esc(next.forName)}${next.fromName ? ", von " + esc(next.fromName) : ""}</div>` : ""}</a>`;
  } else {
    h += `<div class="empty"><p>Gerade ist kein Date geplant.</p><a class="btn primary" href="#neu">${I.plus} Date planen</a></div>`;
  }
  h += qdayBox() + upcomingBox() + sdkTile();
  if (up.length > 1) h += `<section class="section"><h2>Geplant</h2><div class="list">${up.slice(1).map(d => itemCard(d)).join("")}</div></section>`;
  return h;
}

const QUESTIONS = ["Welcher Moment mit mir hat dich zuletzt zum Lachen gebracht?", "Was war dein allererster Eindruck von mir?", "Wann wusstest du, dass du mich magst?", "Was ist dein Lieblingsfoto von uns und warum?", "Welches Date mit mir war bisher das schönste?", "Was war unser lustigster Moment zusammen?", "Welches Lied erinnert dich an mich?", "Was habe ich mal gesagt, das du nie vergessen wirst?", "Welche kleine Geste von mir freut dich am meisten?", "Was war das erste, was dir an mir aufgefallen ist?", "Wann hast du dich in meiner Nähe besonders wohl gefühlt?", "Welcher Tag mit mir würdest du gern noch einmal erleben?", "Was war unser peinlichster Moment zusammen?", "Wo war unser schönster Spaziergang?", "Welches Essen verbindest du mit uns?", "Was hast du gedacht, als wir uns das erste Mal geschrieben haben?", "Welche Nachricht von mir hast du dir gemerkt?", "Wann hast du zuletzt an mich gedacht und warum?", "Was war dein Highlight dieser Woche mit mir?", "Welcher Film erinnert dich an uns?", "Was war das beste Geschenk, das du von mir bekommen hast?", "Welche Angewohnheit von mir findest du heimlich süß?", "Was war das Mutigste, das wir zusammen gemacht haben?", "Welcher Ort ist für dich „unser Ort“?", "Was hast du an unserem ersten Date gedacht?", "Wann haben wir zuletzt so richtig lange geredet und worüber?", "Was war unser bester Insider-Witz?", "Welcher Abend mit mir war der gemütlichste?", "Was hat dich an mir überrascht?", "Wann warst du stolz auf mich?", "Was war das Schönste, das ich je für dich gemacht habe?", "Welches Wetter passt am besten zu uns?", "Welche drei Wörter beschreiben uns als Paar?", "Was magst du an meiner Stimme?", "Was ist dein Lieblingsort in meiner Nähe?", "Welche Farbe verbindest du mit mir?", "Was ist das Erste, woran du morgens bei mir denkst?", "Wobei fühlst du dich mit mir am meisten wie du selbst?", "Was bringe ich in dein Leben, das vorher gefehlt hat?", "Welche Eigenschaft von mir hättest du gern auch?", "Wann fühlst du dich von mir am meisten verstanden?", "Was ist unsere beste gemeinsame Gewohnheit?", "Welches Emoji passt am besten zu mir?", "Wenn wir eine Band wären, wie würde sie heißen?", "Was würdest du über uns in einem Film zeigen?", "Welcher Schauspieler sollte mich in einem Film über uns spielen?", "Was ist die süßeste Sache, die ich jemals gemacht habe?", "Wie würdest du mich einem Fremden in einem Satz beschreiben?", "Was kann ich besser als du?", "Was kannst du besser als ich?", "Bei welchem Thema könnten wir stundenlang diskutieren?", "Was ist dein liebster Spitzname für mich?", "Welches Tier wäre ich und warum?", "Welches Tier wärst du und warum?", "Wenn wir zusammen ein Restaurant eröffnen würden, was gäbe es dort?", "Was würdest du mit mir machen, wenn wir einen Tag unsichtbar wären?", "Wenn wir für einen Tag die Körper tauschen würden, was würdest du als Erstes tun?", "Welche Superkraft hätte ich?", "Welche Superkraft hättest du gern für uns beide?", "Wenn wir in einer Serie wären, welche wäre es?", "Welches Lied wäre unser Hochzeitstanz, rein hypothetisch?", "Welches Gericht sollten wir zusammen kochen lernen?", "Was wäre unser perfekter Sonntag?", "Wenn wir eine Zeitreise machen könnten, wohin würden wir reisen?", "In welcher Epoche hätten wir uns gern kennengelernt?", "Was wäre unser Teamname bei einem Quiz?", "Was würden wir mit einer Million Euro als Erstes machen?", "Welche Sportart sollten wir zusammen ausprobieren?", "Wenn du mir einen Brief von vor 10 Jahren schreiben könntest, was stünde drin?", "Was würde dein 12-jähriges Ich über mich sagen?", "Welche Pizza wären wir als Paar?", "Was ist das Verrückteste, das du mit mir machen würdest?", "Wenn unser Leben ein Buch wäre, wie hieße dieses Kapitel?", "Welches Spiel würden wir in einer Spielshow gewinnen?", "Was würdest du in unsere Zeitkapsel legen?", "Welche Eissorte beschreibt unsere Beziehung?", "Wenn wir einen Hund hätten, wie würde er heißen?", "Was wäre dein perfektes Date ohne Budgetgrenze?", "Was wäre dein perfektes Date mit nur 10 Euro?", "Welches Kostüm sollten wir als Paar mal tragen?", "Was wäre unser Song im Karaoke?", "Welche Stadt sollten wir als Nächstes zusammen entdecken?", "Welches Land würdest du am liebsten mit mir bereisen?", "Wo wollen wir in fünf Jahren zusammen hin?", "Was möchtest du nächstes Jahr unbedingt mit mir erleben?", "Welche Tradition sollten wir zwei einführen?", "Was steht ganz oben auf unserer gemeinsamen Bucket List?", "Wie stellst du dir unsere erste gemeinsame Wohnung vor?", "Was möchtest du mit mir lernen?", "Welches Abenteuer sollten wir uns trauen?", "Wie feiern wir unseren 10. Jahrestag?", "Wo würdest du gern mit mir den Sonnenaufgang sehen?", "Welches Konzert sollten wir zusammen besuchen?", "Welchen Berg sollten wir zusammen besteigen?", "Welche Reise würdest du mit mir mit dem Zug machen?", "Was wünschst du dir für unseren nächsten Urlaub?", "Wie sieht ein perfekter Winterurlaub mit mir aus?", "Wie sieht ein perfekter Sommerurlaub mit mir aus?", "Welchen Kurs könnten wir zusammen machen?", "Was wolltest du schon immer mal mit mir ausprobieren?", "Was möchtest du an unserem nächsten Date anders machen?", "Wie stellst du dir uns mit 70 vor?", "Was möchtest du in einem Jahr über uns sagen können?", "Was macht für dich eine gute Beziehung aus?", "Was bedeutet Vertrauen für dich?", "Wann fühlst du dich am meisten geliebt?", "Wie kann ich dich an einem schlechten Tag am besten unterstützen?", "Was brauchst du, wenn du gestresst bist?", "Wofür bist du heute dankbar?", "Was hat dich diese Woche glücklich gemacht?", "Was beschäftigt dich gerade am meisten?", "Worauf freust du dich gerade am meisten?", "Was ist ein Traum, den du noch niemandem erzählt hast?", "Was hast du in letzter Zeit über dich selbst gelernt?", "Welche Person hat dich am meisten geprägt?", "Wann warst du das letzte Mal richtig stolz auf dich?", "Was würdest du gern öfter tun?", "Was würdest du gern weniger tun?", "Was ist dir im Leben am wichtigsten?", "Wovor hast du manchmal Angst?", "Was macht dich wütend?", "Was beruhigt dich am schnellsten?", "Welcher Ort gibt dir Kraft?", "Was war die beste Entscheidung deines Lebens bisher?", "Was würdest du deinem jüngeren Ich raten?", "Was ist ein Kompliment, das du nie vergessen hast?", "Wie sieht für dich ein perfekter Tag aus?", "Was ist dein liebstes Kindheitserlebnis?", "Welche Tradition aus deiner Familie magst du am meisten?", "Was wolltest du als Kind werden?", "Was war dein Lieblingsspielzeug als Kind?", "Welches Buch hat dich verändert?", "Welcher Film bringt dich immer zum Weinen?", "Was ist dein Guilty Pleasure?", "Was ist dein liebster Geruch?", "Welches Geräusch magst du am liebsten?", "Was ist dein Lieblingswort?", "Welche Jahreszeit magst du am meisten und warum?", "Was ist dein Lieblingsessen, wenn es dir schlecht geht?", "Was ist dein liebstes Frühstück?", "Was ist das Beste, das du je gegessen hast?", "Welches Lied hörst du gerade in Dauerschleife?", "Welche App benutzt du viel zu oft?", "Was machst du am liebsten, wenn du ganz allein bist?", "Was ist deine liebste Erinnerung an die Schule?", "Welcher Lehrer ist dir am meisten in Erinnerung geblieben?", "Was würdest du tun, wenn du einen Tag lang keine Verpflichtungen hättest?", "Welche Fähigkeit würdest du gern sofort können?", "Wofür würdest du nachts um drei aufstehen?", "Was ist dein liebstes Ritual am Abend?", "Was ist dein liebstes Ritual am Morgen?", "Wann hast du zuletzt etwas zum ersten Mal gemacht?", "Was ist dein bester Ratschlag für schlechte Tage?", "Was bringt dich zuverlässig zum Lachen?", "Welche kleine Sache macht deinen Tag sofort besser?", "Was würdest du gern mal ausprobieren, traust dich aber noch nicht?", "Was magst du an dir selbst am meisten?", "Welche Eigenschaft schätzt du an Freunden am meisten?", "Wer ist dein Vorbild?", "Was ist der beste Rat, den du je bekommen hast?", "Welche Frage würdest du gern mal gestellt bekommen?", "Worüber denkst du nach, bevor du einschläfst?", "Was ist dein liebster Ort in Fürstenfeldbruck?", "Was ist dein liebster Ort in München?", "Welcher Ausflug in der Nähe ist unterschätzt?", "Was sollten wir mal an einem Regentag machen?", "Was sollten wir mal an einem Schneetag machen?", "Was sollten wir mal an einem heißen Sommertag machen?", "Welches Spiel sollten wir mal wieder spielen?", "Welcher Film steht auf deiner Liste für unseren nächsten Filmabend?", "Welche Serie sollten wir zusammen anfangen?", "Welches Rezept sollten wir als Nächstes zusammen kochen?", "Was sollten wir zusammen backen?", "Welches Café wollten wir schon längst mal ausprobieren?", "Welches Restaurant sollten wir als Nächstes testen?", "Welcher Ausflug wäre perfekt für einen spontanen Samstag?", "Was ist unser bester Plan für einen Abend zu Hause?", "Was gehört in unser perfektes Picknick?", "Welches Brettspiel gewinnst du gegen mich?", "Wer von uns würde in einer Zombie-Apokalypse länger überleben?", "Wer von uns ist der bessere Koch?", "Wer von uns ist pünktlicher?", "Wer von uns schläft schneller ein?", "Wer von uns hat den besseren Musikgeschmack?", "Wer von uns ist ordentlicher?", "Wer von uns lacht lauter?", "Wer von uns würde eher im Supermarkt verloren gehen?", "Wer von uns ist der bessere Autofahrer?", "Wer von uns kann besser Geheimnisse bewahren?", "Wer von uns hat die besseren Ideen für Dates?", "Wer von uns ist abenteuerlustiger?", "Wer von uns ist dramatischer, wenn er krank ist?", "Wer von uns isst schneller?", "Wer von uns würde eher einen Tanzkurs vorschlagen?", "Wer von uns verliert öfter das Handy?", "Wer von uns ist sportlicher?", "Wer von uns ist der bessere Fotograf?", "Wer von uns schreibt die längeren Nachrichten?", "Wer von uns würde eher ein Haustier adoptieren?", "Wer von uns hat zuerst „Ich hab dich lieb“ gesagt?", "Was ist dein Lieblingsteil unseres Alltags?", "Was sollten wir öfter zusammen machen?", "Was sollten wir weniger machen?", "Was ist ein kleiner Wunsch, den ich dir diese Woche erfüllen kann?", "Was möchtest du, dass ich über dich weiß, aber noch nicht weiß?", "Was war ein Moment, in dem ich dich missverstanden habe?", "Wann habe ich dich zuletzt überrascht?", "Wie zeigst du am liebsten Liebe?", "Wie bekommst du am liebsten Liebe gezeigt?", "Was bedeutet Zuhause für dich?", "Welche Erinnerung an uns möchtest du nie vergessen?", "Was würdest du in einem Liebesbrief an mich schreiben?", "Was ist das Schönste an uns beiden?", "Wo hast du dich das erste Mal richtig verliebt gefühlt?", "Welcher Satz von mir macht dich sofort glücklich?", "Welche Fotos von uns sollten wir ausdrucken?", "Was war unser schönster Sonnenuntergang?", "Welche gemeinsame Mahlzeit war die beste?", "Was ist dein liebster Moment, kurz bevor wir uns sehen?", "Was vermisst du, wenn wir uns länger nicht sehen?", "Was machst du, wenn du mich vermisst?", "Welches Kleidungsstück von mir magst du am liebsten?", "Welches Outfit von mir hat dich umgehauen?", "Welche Eigenschaft von mir möchtest du nie missen?", "Was hat sich für dich verändert, seit wir zusammen sind?", "Wann haben wir uns das letzte Mal so richtig ausgelacht?", "Was würdest du über uns auf ein Plakat schreiben?", "Welche Nachricht würdest du mir gern jeden Morgen schicken?", "Welches Geschenk würdest du mir schenken, wenn Geld keine Rolle spielt?", "Was ist dein liebstes Selfie von uns?", "Was würdest du an unserem ersten Date heute anders machen?", "Was war das Romantischste, das wir je gemacht haben?", "Welches Lied würdest du mir widmen?", "Wohin würdest du mich spontan entführen?", "Welche Überraschung würde dich am meisten freuen?", "Was macht dich nervös, wenn wir uns treffen?", "Welcher Moment heute hat dich an mich erinnert?", "Was ist unsere schönste gemeinsame Tradition bisher?", "Was war die beste Idee, die ich je hatte?", "Was war die schlechteste Idee, die ich je hatte?", "Welches Gericht von mir willst du nie wieder essen?", "Wenn wir ein gemeinsames Hobby hätten, welches wäre es?", "Welches Instrument sollten wir zusammen lernen?", "Wenn wir zusammen ein Buch schreiben würden, worüber?", "Wenn wir einen Podcast hätten, wie würde er heißen?", "Welche Ausrede habe ich schon mal benutzt, die du durchschaut hast?", "Was ist das Lustigste, das ich im Schlaf gemacht habe?", "Welcher Streit war im Nachhinein total albern?", "Was haben wir aus unserem letzten Streit gelernt?", "Was ist für dich ein perfekter Kompromiss?", "Wann sollte ich dich einfach in Ruhe lassen?", "Wann solltest du mich einfach in Ruhe lassen?", "Welche Grenze ist dir in einer Beziehung wichtig?", "Was gibt dir in unserer Beziehung Sicherheit?", "Welches Versprechen möchtest du mir geben?", "Was möchtest du gern von mir lernen?", "Was hast du schon von mir gelernt?", "Welche Eigenschaft von mir hat dich am Anfang irritiert und jetzt magst du sie?", "Was würdest du tun, wenn wir uns einen ganzen Tag nicht schreiben könnten?", "Was war das längste Telefonat, an das du dich erinnerst?", "Welche Frage wolltest du mir schon immer stellen?", "Was wünschst du dir für meine Zukunft?", "Was wünschst du dir für deine Zukunft?", "Welche Ziele hast du für dieses Jahr?", "Was möchtest du beruflich später machen?", "Wo möchtest du später wohnen?", "Stadt oder Land und warum?", "Berge oder Meer und warum?", "Frühaufsteher oder Nachteule?", "Kino oder Netflix?", "Süß oder salzig?", "Kaffee oder Tee?", "Pizza oder Pasta?", "Sommer oder Winter?", "Hund oder Katze?", "Sonnenaufgang oder Sonnenuntergang?", "Lieber reden oder schreiben?", "Lieber Abenteuer oder Entspannung im Urlaub?", "Lieber kochen oder bestellen?", "Lieber Konzert oder Theater?", "Lieber Skifahren oder Strandurlaub?", "Lieber Brettspiel oder Videospiel?", "Lieber eine Woche ohne Handy oder eine Woche ohne Musik?", "Lieber für immer Winter oder für immer Sommer?", "Lieber fliegen können oder unsichtbar sein?", "Lieber in die Vergangenheit oder in die Zukunft reisen?", "Was war das Beste an deinem Tag heute?", "Was war das Anstrengendste an deinem Tag heute?", "Was hat dich heute überrascht?", "Worüber hast du heute gelacht?", "Was hast du heute Neues gelernt?", "Wen hast du heute vermisst?", "Was würdest du heute gern noch machen?", "Welches Wort beschreibt deinen Tag heute?", "Was hat dich heute geärgert?", "Worauf freust du dich morgen?", "Was möchtest du diese Woche noch schaffen?", "Was war dein bester Moment diesen Monat?", "Was war dein schönster Moment dieses Jahr?", "Was möchtest du nächsten Monat unbedingt machen?", "Welche Kleinigkeit hat dich heute glücklich gemacht?", "Was würdest du gern jemandem heute noch sagen?", "Wenn heute ein Film wäre, welches Genre wäre er?", "Welcher Song passt zu deinem heutigen Tag?", "Was hast du heute für dich selbst getan?", "Wobei kann ich dich diese Woche unterstützen?", "Was ist dein liebstes Weihnachtsritual?", "Was ist dein liebster Geburtstagsbrauch?", "Wie würdest du gern Silvester mit mir feiern?", "Was ist das schönste Geschenk, das du je bekommen hast?", "Welche Feiertage magst du am meisten?", "Was gehört für dich zu einem perfekten Herbsttag?", "Was gehört für dich zu einem perfekten Frühlingstag?", "Was gehört für dich zu einem perfekten Sommerabend?", "Was gehört für dich zu einem perfekten Wintertag?", "Welches Gefühl verbindest du mit dem ersten Schnee?", "Was ist dein liebster Duft im Winter?", "Was ist dein liebster Duft im Sommer?", "Welches Getränk wärmt dich am besten auf?", "Was ist dein liebstes Eis?", "Welcher Ausflug in die Berge war dein schönster?", "Was magst du am Skifahren oder was würdest du gern daran mögen?", "Welches Hüttengericht ist das beste?", "Was ist dein liebster See in Bayern?", "Welcher Biergarten ist der schönste?", "Welche Stadt in Europa willst du unbedingt sehen?", "Was möchtest du in Prag unbedingt zusammen machen?", "Welche Sprache würdest du gern mit mir lernen?", "Was wäre unser Motto für dieses Jahr?", "Welche drei Dinge nehmen wir auf eine einsame Insel mit?", "Was ist das Erste, das du machen würdest, wenn wir zusammen wohnen?", "Wie sähe unser perfekter Filmabend aus?", "Was wäre auf unserem gemeinsamen Wappen?", "Welche Farbe hätte unser Haus?", "Welche Pflanze sollten wir zusammen großziehen?", "Was war ein Moment, in dem du dich mit mir sicher gefühlt hast?", "Was möchtest du mir schon lange mal sagen?", "Was liebst du an der Art, wie ich mit anderen umgehe?", "Wann hast du mich das letzte Mal bewundert?", "Was ist dein liebster Moment des Tages mit mir?", "Welche Erinnerung an uns bringt dich immer zum Lächeln?", "Was wünschst du dir für unser nächstes Jahr zusammen?", "Was ist das Wichtigste, das wir als Paar gelernt haben?", "Wofür bist du mir heute dankbar?", "Wenn du unsere Beziehung in einem Satz beschreiben müsstest, wie würde er lauten?", "Welche Gewohnheit von dir hast du dir von mir abgeschaut?", "Was ist das Netteste, das jemand über uns gesagt hat?", "Welche drei Dinge machen einen Abend mit mir perfekt?", "Was würdest du kochen, um mich zu beeindrucken?", "Welches Foto von mir sollte ich unbedingt öfter zeigen?", "Was ist ein Ort, an dem wir noch nie zusammen waren, aber hin müssen?", "Welche Jahreszeit passt am besten zu mir?", "Was würdest du an einem Tag nur für uns zwei planen?", "Welcher Moment hat dich bei uns zuletzt gerührt?", "Welche Nachricht von mir würdest du am liebsten ausdrucken?", "Was ist das Beste, das wir zusammen erschaffen haben?", "Welche Überraschung habe ich dir gemacht, die du nie vergisst?", "Was würdest du gern an einem verregneten Sonntag mit mir machen?", "Welche Musik hören wir am liebsten zusammen im Auto?", "Welche Reise würdest du mit mir sofort buchen, wenn du könntest?", "Was macht unsere Beziehung besonders?", "Woran merkst du, dass ich gute Laune habe?", "Woran merkst du, dass mich etwas beschäftigt?", "Was möchtest du dir von mir abschauen?", "Welcher Duft erinnert dich an mich?"];

/* ---------- extras: nudges, daily question, prefs ---------- */
async function loadExtras() {
  if (!sb) return;
  const since = dstr(new Date(Date.now() - 120 * 864e5));
  const [n, a, q, p] = await Promise.all([
    sb.from("nudges").select("*").order("created_at", { ascending: false }).limit(30),
    sb.from("answers").select("*").gte("qdate", since),
    sb.from("questions").select("*"),
    S.me ? sb.from("prefs").select("*").eq("user_id", S.me).maybeSingle() : Promise.resolve({ data: null })
  ].map(x => Promise.resolve(x).catch(e => ({ error: e }))));
  S.extrasOk = !n.error && !a.error && !q.error;
  if (!n.error) S.nudges = (n.data || []).map(r => ({ id: r.id, by: r.author, at: Date.parse(r.created_at) }));
  if (!a.error) S.answers = (a.data || []).map(r => ({ id: r.id, date: r.qdate, by: r.author, text: r.body, at: Date.parse(r.created_at) }));
  if (!q.error) S.questions = (q.data || []).map(r => ({ id: r.id, text: r.body, date: r.for_date, by: r.author }));
  if (!p.error) S.prefs = p.data || null;
}
function relTime(ts) {
  const m = Math.round((Date.now() - ts) / 6e4);
  if (m < 1) return "gerade eben";
  if (m < 60) return `vor ${m} Min`;
  const h = Math.round(m / 60);
  if (h < 24) return `vor ${h} Std`;
  const d = new Date(ts), y = new Date(); y.setDate(y.getDate() - 1);
  if (dstr(d) === dstr(y)) return "gestern";
  return "am " + d.toLocaleDateString("de-DE", { day: "numeric", month: "short" });
}
function dayNo(ds) { return Math.round((parseDay(ds) - parseDay(TOGETHER_SINCE)) / 864e5) + 1; }
function questionFor(ds) {
  const own = S.questions.find(q => q.date === ds);
  if (own) return { text: own.text, by: own.by };
  const n = Math.round((parseDay(ds) - parseDay("2026-01-01")) / 864e5);
  return { text: QUESTIONS[((n % QUESTIONS.length) + QUESTIONS.length) % QUESTIONS.length], by: null };
}
function otherName() { const o = otherPerson(); return o ? personName(o) : "Dein Schatz"; }
function thinkBox() {
  const last = S.nudges.find(n => n.by !== S.me), mine = S.nudges.find(n => n.by === S.me);
  const recent = mine && Date.now() - mine.at < 30000;
  return `<div class="think"><button class="thinkbtn${recent ? " sent" : ""}" type="button" data-act="nudge" aria-label="Ich denk an dich"${recent ? " disabled" : ""}>${I.heartfill}</button>
    <div><div class="t">Ich denk an dich</div><div class="s">${recent ? "Herz ist unterwegs!" : `Ein Tipp, und ${esc(otherName())} bekommt ein Herz aufs Handy`}</div>
    ${last ? `<div class="s2">${esc(personName(last.by))} hat ${esc(relTime(last.at))} an dich gedacht</div>` : ""}</div></div>`;
}
function qdayBox() {
  if (!S.extrasOk) return "";
  const t = todayStr(), q = questionFor(t);
  const mine = S.answers.find(a => a.date === t && a.by === S.me), theirs = S.answers.find(a => a.date === t && a.by !== S.me);
  const on = otherName();
  let body;
  if (mine) {
    body = `<div class="ans"><b>Du</b><p>${esc(mine.text)}</p></div>` + (theirs ? `<div class="ans"><b>${esc(personName(theirs.by))}</b><p>${esc(theirs.text)}</p></div>` : `<div class="ans locked"><b>${esc(on)}</b><p>Hat noch nicht geantwortet.</p></div>`);
  } else {
    body = (theirs ? `<div class="ans locked"><b>${esc(personName(theirs.by))}</b><p>Hat schon geantwortet. Schreib deine Antwort, dann siehst du die andere.</p></div>` : "") +
      `<form id="qform" class="qform"><textarea id="q-ans" class="in" placeholder="Deine Antwort …" maxlength="1000"></textarea><div class="row"><button class="btn primary" type="submit">Antworten</button></div></form>`;
  }
  return `<section class="qday"><div class="eyebrow">Frage des Tages · Tag ${dayNo(t)}</div><h3>${esc(q.text)}</h3>${q.by ? `<div class="hint">Frage von ${esc(personName(q.by))}</div>` : ""}
    ${body}<div class="row" style="justify-content:space-between"><a class="small-link" href="#fragen">Frühere Fragen</a><a class="small-link" href="#fragen">Eigene Frage stellen</a></div></section>`;
}
function viewQuestions() {
  if (!S.extrasOk) return `<a class="back" href="#">${I.left} Startseite</a><p class="muted">Die Fragen sind noch nicht eingerichtet. Führe in Supabase die Datei features.sql aus.</p>`;
  const t = todayStr(), days = [];
  for (let i = 1; i <= 30; i++) days.push(dstr(new Date(parseDay(t).getTime() - i * 864e5)));
  const past = days.filter(d => S.answers.some(a => a.date === d));
  const queue = S.questions.filter(q => q.date > t).sort((a, b) => a.date.localeCompare(b.date));
  return `<a class="back" href="#">${I.left} Startseite</a>
  <h2 style="font-size:28px;margin-bottom:6px">Fragen</h2>
  <form id="addqform" class="panel" style="margin-top:8px;display:grid;gap:10px"><label class="f" for="newq">Eigene Frage stellen <span class="hint">Sie kommt am nächsten freien Tag für uns beide dran.</span><input id="newq" class="in" maxlength="200" placeholder="z. B. Was war dein Highlight im Urlaub?"></label><div class="row"><button class="btn primary" type="submit">Frage hinzufügen</button></div></form>
  ${queue.length ? `<section class="section"><h2 style="font-size:21px">Demnächst</h2><div class="list" style="margin-top:10px">${queue.map(q => `<div class="crow"><span class="cdot" style="background:var(--accent)"></span><div><div class="t">${esc(q.text)}</div><div class="s">${esc(fmtShort(q.date))} · von ${esc(personName(q.by))}</div></div><span></span></div>`).join("")}</div></section>` : ""}
  <section class="section"><h2 style="font-size:21px">Frühere Fragen</h2><div class="list" style="margin-top:10px">${past.length ? past.map(d => {
    const as = S.answers.filter(a => a.date === d);
    return `<div class="qold"><div class="s">${esc(fmtShort(d))} · Tag ${dayNo(d)}</div><div class="t">${esc(questionFor(d).text)}</div>${as.map(a => `<div class="ans"><b>${esc(a.by === S.me ? "Du" : personName(a.by))}</b><p>${esc(a.text)}</p></div>`).join("")}</div>`;
  }).join("") : '<p class="muted" style="margin:0">Hier erscheinen unsere Antworten der letzten 30 Tage.</p>'}</div></section>`;
}
function nextFreeQuestionDate() {
  let d = parseDay(todayStr()); d.setDate(d.getDate() + 1);
  const taken = new Set(S.questions.map(q => q.date));
  while (taken.has(dstr(d))) d.setDate(d.getDate() + 1);
  return dstr(d);
}

/* ---------- settings ---------- */
const PREF_ROWS = [
  ["eve", "Am Vorabend", "19:00 Uhr, mit Wetter und Tipp (Jacke, Schirm …)"],
  ["hour", "Kurz vorher", "1 Stunde vor dem ersten Punkt, mit Route"],
  ["events", "Auch für Termine", "Geburtstage, Reisen und andere Kalendereinträge"],
  ["qday", "Frage des Tages", "Wenn die andere Person geantwortet hat"],
  ["nudge", "Ich denk an dich", "Herzen von der anderen Person"]
];
function prefOn(k) { return !S.prefs || S.prefs[k] !== false; }
function viewSettings() {
  const meName = S.people[S.me] ? S.people[S.me].name : "";
  const pushState = S.push === "on" ? "Mitteilungen sind auf diesem iPhone an." : S.push === "denied" ? "Mitteilungen sind blockiert. Erlauben unter Einstellungen → Mitteilungen → A+N." : S.push === "needhome" ? "Mitteilungen gehen nur, wenn die App über das Icon auf dem Home-Bildschirm geöffnet ist." : S.push === "off" ? "Mitteilungen sind auf diesem iPhone noch aus." : "Dieses Gerät unterstützt keine Mitteilungen.";
  return `<a class="back" href="#">${I.left} Startseite</a>
  <h2 style="font-size:28px;margin-bottom:14px">Einstellungen</h2>
  <section class="panel" style="margin-top:0"><h2 style="font-size:19px">Mitteilungen</h2><p class="muted" style="margin:0 0 8px">${esc(pushState)}</p>
    ${S.push === "off" ? '<button class="btn primary small" type="button" data-act="enablepush">Mitteilungen aktivieren</button>' : ""}
    ${S.push === "on" ? '<button class="btn small" type="button" data-act="testpush">Test-Mitteilung an mich</button>' : ""}
    ${S.testResult ? `<div class="testres ${S.testResult.ok ? "ok" : "bad"}">${esc(S.testResult.text)}</div>` : ""}
    ${S.extrasOk ? PREF_ROWS.map(([k, t, s]) => `<button class="toggle" type="button" data-act="pref" data-k="${k}" aria-pressed="${prefOn(k)}"><span><span class="t">${t}</span><span class="s">${s}</span></span><span class="sw${prefOn(k) ? " on" : ""}"></span></button>`).join("") : '<p class="hint">Die Einstellungen erscheinen, sobald features.sql in Supabase ausgeführt ist.</p>'}
    <p class="hint" style="margin:10px 0 0">Jeder von uns stellt das für sich selbst ein.</p></section>
  ${surprisePanel()}
  <section class="panel"><h2 style="font-size:19px">Profil</h2><p style="margin:0 0 10px">Angemeldet als <b>${esc(meName || S.email)}</b></p>
    <div class="row"><button class="btn small" type="button" data-act="setup">Name ändern</button><button class="btn small danger ghost" type="button" data-act="logout">Abmelden</button></div></section>`;
}

/* ---------- memories: map + recap ---------- */
function memSeg(active) {
  return `<div class="seg"><a href="#erinnerungen" class="${active === "list" ? "on" : ""}">Liste</a><a href="#karte" class="${active === "map" ? "on" : ""}">Karte</a><a href="#bewertung" class="${active === "ratings" ? "on" : ""}">Bewertung</a><a href="#rueckblick" class="${active === "recap" ? "on" : ""}">Rückblick</a></div>`;
}
function placeGroups(from, to) {
  const t = todayStr(), groups = {};
  const add = (x, href) => {
    if (x.lat == null || !x.city) return;
    const k = x.city.trim().toLowerCase();
    (groups[k] = groups[k] || { city: x.city.trim(), lat: x.lat, lng: x.lng, items: [] }).items.push({ title: x.title || "Date", date: x.date, href });
  };
  S.dates.filter(d => d.date && d.date < t && (!from || d.date >= from) && (!to || d.date <= to)).forEach(d => add(d, "#d-" + d.id));
  S.events.filter(e => e.type === "reise" && e.date && e.date < t && (!from || e.date >= from) && (!to || e.date <= to)).forEach(e => add(e, "#t-" + e.id));
  return Object.values(groups).sort((a, b) => b.items.length - a.items.length);
}
function viewMap() {
  const g = placeGroups(), n = g.reduce((a, x) => a + x.items.length, 0);
  return memSeg("map") + `<div id="map" class="mapbox"></div>
    <section class="section"><h2 style="font-size:21px">${g.length} ${g.length === 1 ? "Ort" : "Orte"}, ${n} ${n === 1 ? "Erinnerung" : "Erinnerungen"}</h2>
    <div class="list" style="margin-top:10px">${g.length ? g.map(x => `<button class="crow" type="button" data-act="mapfocus" data-lat="${x.lat}" data-lng="${x.lng}"><span class="cdot" style="background:var(--accent)"></span><div><div class="t">${esc(x.city)}</div><div class="s">${x.items.length} ${x.items.length === 1 ? "Date" : "Dates"} · zuletzt ${esc(fmtShort(x.items.map(i => i.date).sort().pop()))}</div></div><span class="ctag" style="color:var(--accent)">Zeigen</span></button>`).join("") : '<p class="muted" style="margin:0">Sobald ein Date mit Stadt vorbei ist, erscheint es hier auf der Karte.</p>'}</div></section>`;
}
let mapObj = null, leafletLoading = null;
function loadLeaflet() {
  if (window.L) return Promise.resolve();
  if (leafletLoading) return leafletLoading;
  leafletLoading = new Promise((res, rej) => {
    const css = document.createElement("link"); css.rel = "stylesheet"; css.href = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css"; document.head.appendChild(css);
    const js = document.createElement("script"); js.src = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js"; js.onload = res; js.onerror = rej; document.head.appendChild(js);
  });
  return leafletLoading;
}
async function initMap() {
  const el = $("#map"); if (!el) return;
  try { await loadLeaflet(); } catch (e) { el.innerHTML = '<p class="muted" style="padding:16px">Die Karte konnte nicht geladen werden.</p>'; return; }
  if (!$("#map") || $("#map") !== el) return;
  if (mapObj) { mapObj.remove(); mapObj = null; }
  const g = placeGroups();
  mapObj = L.map(el, { zoomControl: false, attributionControl: true }).setView([48.14, 11.4], 7);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, attribution: "© OpenStreetMap" }).addTo(mapObj);
  const pts = [];
  g.forEach(x => {
    const icon = L.divIcon({ className: "pinw", html: `<div class="pin"><div class="b">${esc(x.city)} · ${x.items.length}</div><div class="d"></div></div>`, iconSize: [0, 0] });
    L.marker([x.lat, x.lng], { icon }).addTo(mapObj).bindPopup(x.items.sort((a, b) => b.date.localeCompare(a.date)).map(i => `<a href="${esc(i.href)}">${esc(i.title)}</a><br><small>${esc(fmtShort(i.date))}</small>`).join("<hr>"));
    pts.push([x.lat, x.lng]);
  });
  if (pts.length > 1) mapObj.fitBounds(pts, { padding: [50, 50], maxZoom: 11 });
  else if (pts.length === 1) mapObj.setView(pts[0], 10);
}
function recapYears() {
  const start = parseDay(TOGETHER_SINCE), today = parseDay(todayStr()), out = [];
  for (let i = 0; ; i++) {
    const a = new Date(start); a.setFullYear(start.getFullYear() + i);
    if (a > today) break;
    const b = new Date(start); b.setFullYear(start.getFullYear() + i + 1); b.setDate(b.getDate() - 1);
    out.push({ n: i + 1, from: dstr(a), to: dstr(b), done: b < today });
  }
  return out;
}
function viewRecap() {
  const years = recapYears();
  if (!years.length) return memSeg("recap") + '<p class="muted">Der Rückblick startet mit unserem ersten gemeinsamen Tag.</p>';
  const idx = Math.min(S.recapIdx == null ? years.length - 1 : S.recapIdx, years.length - 1), y = years[idx];
  const t = todayStr(), to = y.to < t ? y.to : t;
  const ds = S.dates.filter(d => d.date && d.date >= y.from && d.date <= to && d.date <= t);
  const ids = new Set(ds.map(d => d.id));
  const ph = S.photos.filter(p => ids.has(p.dateId));
  const places = placeGroups(y.from, to);
  const cats = {}; ds.forEach(d => (d.stops || []).forEach(s => { cats[s.cat] = (cats[s.cat] || 0) + 1; }));
  const fav = Object.entries(cats).sort((a, b) => b[1] - a[1])[0];
  const months = []; const m0 = parseDay(y.from);
  for (let i = 0; i < 12; i++) { const m = new Date(m0.getFullYear(), m0.getMonth() + i, 1); const key = dstr(m).slice(0, 7); months.push({ l: m.toLocaleDateString("de-DE", { month: "narrow" }), n: ds.filter(d => d.date.slice(0, 7) === key).length }); }
  const maxN = Math.max(1, ...months.map(m => m.n));
  const memo = ds.filter(d => d.memo).sort((a, b) => b.date.localeCompare(a.date))[0];
  const pics = ph.filter(p => S.urls[p.path]); const pick = [];
  for (let i = 0; i < Math.min(5, pics.length); i++) pick.push(pics[Math.floor(i * pics.length / Math.min(5, pics.length))]);
  const title = y.n === 1 ? "Unser erstes Jahr" : `Unser ${y.n}. Jahr`;
  return memSeg("recap") + (years.length > 1 ? `<div class="chips">${years.map((x, i) => `<button type="button" class="chipbtn${i === idx ? " on" : ""}" data-act="recapyear" data-i="${i}">Jahr ${x.n}</button>`).join("")}</div>` : "") +
  `<div class="recap-hero"><div class="eyebrow">${esc(parseDay(y.from).toLocaleDateString("de-DE"))} – ${esc(parseDay(y.to).toLocaleDateString("de-DE"))}</div><h1>${title}</h1><p>${y.done ? `${ds.length} ${ds.length === 1 ? "Date" : "Dates"} in 365 Tagen` : `Bis heute: ${dayNo(t) - dayNo(y.from) + 1} Tage, ${ds.length} ${ds.length === 1 ? "Date" : "Dates"}`}</p></div>
  <div class="stats" style="margin-top:12px"><div class="stat"><b>${ds.length}</b><span>Dates</span></div><div class="stat"><b>${ph.length}</b><span>Fotos</span></div><div class="stat"><b>${places.length}</b><span>${places.length === 1 ? "Ort" : "Orte"}</span></div><div class="stat"><b>${fav ? esc((CATS[fav[0]] || CATS.sonstiges).label) : "–"}</b><span>${fav ? `am liebsten, ${fav[1]} Mal` : "Lieblings-Art"}</span></div></div>
  <section class="panel"><h2 style="font-size:19px">Dates pro Monat</h2><div class="bars">${months.map(m => `<i style="height:${Math.max(3, Math.round(m.n / maxN * 86))}px" title="${m.n}"></i>`).join("")}</div><div class="bl">${months.map(m => `<span>${esc(m.l)}</span>`).join("")}</div></section>
  ${places.length ? `<section class="panel"><h2 style="font-size:19px">Unsere Orte</h2>${places.slice(0, 3).map((p, i) => `<div class="toprow"><b>${i + 1}</b><span>${esc(p.city)}</span><em>${p.items.length}×</em></div>`).join("")}</section>` : ""}
  ${pick.length ? `<section class="panel"><h2 style="font-size:19px">Unsere Fotos</h2><div class="coll n${pick.length}">${pick.map(p => `<img src="${esc(S.urls[p.path])}" alt="" loading="lazy" data-act="zoom">`).join("")}</div></section>` : ""}
  ${(() => { const best = ds.filter(d => ratingAvg(d, "gesamt") != null).sort((a, b) => ratingAvg(b, "gesamt") - ratingAvg(a, "gesamt"))[0]; return best ? `<section class="panel"><h2 style="font-size:19px">Unser bestes Date</h2><a class="bestd" href="#d-${esc(best.id)}"><div><div class="t">${esc(best.title || "Date")}</div><div class="s">${esc(fmtShort(best.date))}${best.city ? " · " + esc(best.city) : ""}</div></div><div class="mstar">${starBar(ratingAvg(best, "gesamt"))}<span>${fmtScore(ratingAvg(best, "gesamt"))}</span></div></a></section>` : ""; })()}
  ${memo ? `<section class="panel"><h2 style="font-size:19px">Ein Moment</h2><p class="evnote" style="margin:0">${esc(memo.memo)}</p><p class="hint" style="margin:6px 0 0">${esc(memo.title || "Date")}, ${esc(fmtShort(memo.date))}</p></section>` : ""}`;
}

/* ---------- ratings ---------- */
const RATE = [["aktivitaet", "Die Aktivität"], ["atmosphaere", "Atmosphäre"], ["spass", "Spaß"], ["romantik", "Romantik"], ["gesamt", "Das Date als Ganzes"]];
const EFFORT_WORD = ["", "sehr entspannt", "entspannt", "mittel", "anstrengend", "sehr anstrengend"];
const effortWord = v => v == null ? "" : EFFORT_WORD[Math.max(1, Math.min(5, Math.round(v)))];
function effortBar(v) { return `<span class="ebar" role="img" aria-label="${effortWord(v)}">${[1, 2, 3, 4, 5].map(n => `<i class="${n <= Math.round(v || 0) ? "on" : ""}"></i>`).join("")}</span>`; }
const RATE_SHORT = { gesamt: "Gesamt", aktivitaet: "Aktivität", atmosphaere: "Atmosphäre", spass: "Spaß", romantik: "Romantik", anstrengung: "Anstrengung" };
function ratingAvg(d, k) {
  const vals = Object.values(d.ratings || {}).map(r => r && r[k]).filter(v => v >= 1 && v <= 5);
  return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
}
const fmtScore = v => v == null ? "–" : (Math.round(v * 10) / 10).toLocaleString("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
function starBar(v) {
  const pct = Math.max(0, Math.min(100, (v || 0) / 5 * 100));
  const row = [1, 2, 3, 4, 5].map(() => I.starf).join("");
  return `<span class="sbar" role="img" aria-label="${fmtScore(v)} von 5 Sternen"><span class="sb0">${row}</span><span class="sb1" style="width:${pct.toFixed(0)}%">${row}</span></span>`;
}
function ratingBlock(d) {
  if (!d.date || d.date > todayStr()) return "";
  const other = otherPerson(), r = d.ratings || {}, mine = r[S.me] || {}, theirs = other ? (r[other] || {}) : {};
  return `<div class="rate"><h3>Bewertung</h3><p class="hint" style="margin:0 0 4px">Jeder bewertet für sich. Nochmal auf dieselbe Stelle tippen löscht die Bewertung.</p>
    ${RATE.map(([k, l]) => {
      const m = mine[k] || 0, o = theirs[k] || 0, avg = ratingAvg(d, k);
      return `<div class="rrow${k === "gesamt" ? " total" : ""}"><div class="rl"><span>${l}</span>${o || (m && avg != null) ? `<span class="rs">${o ? esc(personName(other)) + ": " + o + " · " : ""}Ø ${fmtScore(avg)}</span>` : ""}</div>
        <div class="stars" role="radiogroup" aria-label="${l}">${[1, 2, 3, 4, 5].map(n => `<button type="button" class="st${n <= m ? " on" : ""}" data-act="rate" data-k="${k}" data-n="${n}" role="radio" aria-checked="${n === m}" aria-label="${n} ${n === 1 ? "Stern" : "Sterne"}">${I.starf}</button>`).join("")}</div></div>`;
    }).join("")}
    ${(() => { const m = mine.anstrengung || 0, o = theirs.anstrengung || 0, avg = ratingAvg(d, "anstrengung");
      return `<div class="effort"><div class="rl"><span>Wie anstrengend war es?</span><span class="rs">Zählt nicht zur Bewertung${o ? " · " + esc(personName(other)) + ": " + effortWord(o) : ""}${m && avg != null && o ? " · Ø " + effortWord(avg) : ""}</span></div>
        <div class="escale" role="radiogroup" aria-label="Wie anstrengend">${[1, 2, 3, 4, 5].map(n => `<button type="button" class="es${n === m ? " on" : ""}" data-act="rate" data-k="anstrengung" data-n="${n}" role="radio" aria-checked="${n === m}" aria-label="${EFFORT_WORD[n]}">${n}</button>`).join("")}</div>
        <div class="elabels"><span>entspannt</span><span>${m ? esc(EFFORT_WORD[m]) : ""}</span><span>anstrengend</span></div></div>`; })()}
    </div>`;
}
function viewRatings() {
  if (!S.loaded) return memSeg("ratings") + '<p class="muted">Lädt …</p>';
  const cat = S.rateCat || "gesamt", t = todayStr(), eff = cat === "anstrengung";
  const past = S.dates.filter(d => d.date && d.date <= t);
  const dir = eff && S.effortDir === "hard" ? -1 : 1;
  const rated = past.filter(d => ratingAvg(d, cat) != null).sort((a, b) => (eff ? dir * (ratingAvg(a, cat) - ratingAvg(b, cat)) : ratingAvg(b, cat) - ratingAvg(a, cat)) || b.date.localeCompare(a.date));
  const open = past.filter(d => !RATE.some(([k]) => ratingAvg(d, k) != null));
  const order = ["gesamt", "aktivitaet", "atmosphaere", "spass", "romantik"];
  const chip = k => `<button type="button" class="chipbtn${k === cat ? " on" : ""}" data-act="ratecat" data-k="${k}">${RATE_SHORT[k]}</button>`;
  const hint = eff ? "Anstrengung zählt nicht zur Bewertung. Hier finden wir entspannte oder sportliche Dates."
    : `Sortiert nach ${RATE_SHORT[cat]}, das beste oben. Der Wert ist der Durchschnitt aus unseren beiden Bewertungen.`;
  const row = (d, i) => { const v = ratingAvg(d, cat); return eff
    ? `<a class="rankrow" href="#d-${esc(d.id)}"><b class="rk neutral">${i + 1}</b><div><div class="t">${esc(d.title || "Date")}</div><div class="s">${esc(fmtShort(d.date))}${d.city ? " · " + esc(d.city) : ""}</div><div class="mstar">${effortBar(v)}<span>${esc(effortWord(v))}</span></div></div></a>`
    : `<a class="rankrow" href="#d-${esc(d.id)}"><b class="rk">${i + 1}</b><div><div class="t">${esc(d.title || "Date")}</div><div class="s">${esc(fmtShort(d.date))}${d.city ? " · " + esc(d.city) : ""}</div><div class="mstar">${starBar(v)}<span>${fmtScore(v)}</span></div></div></a>`; };
  return memSeg("ratings") + `<div class="chips">${order.map(chip).join("")}<span class="chipsep"></span>${chip("anstrengung")}</div>
    ${eff ? `<div class="chips small"><button type="button" class="chipbtn${S.effortDir !== "hard" ? " on" : ""}" data-act="effortdir" data-v="easy">Entspannteste zuerst</button><button type="button" class="chipbtn${S.effortDir === "hard" ? " on" : ""}" data-act="effortdir" data-v="hard">Anstrengendste zuerst</button></div>` : ""}
    <p class="hint" style="margin:0 0 10px">${hint}</p>
    <div class="list">${rated.length ? rated.map(row).join("") : `<div class="empty"><p>Noch keine Angabe für ${RATE_SHORT[cat]}. Öffne ein vergangenes Date und bewerte es.</p></div>`}</div>
    ${open.length ? `<section class="section"><h2 style="font-size:19px">Noch nicht bewertet</h2><div class="list" style="margin-top:10px">${open.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10).map(d => `<a class="crow" href="#d-${esc(d.id)}"><span class="cdot" style="background:var(--line)"></span><div><div class="t">${esc(d.title || "Date")}</div><div class="s">${esc(fmtShort(d.date))}</div></div><span class="ctag" style="color:var(--accent)">Bewerten</span></a>`).join("")}</div></section>` : ""}`;
}

/* ---------- memories ---------- */
function viewMemories() {
  if (!S.loaded) return '<p class="muted">Lädt …</p>';
  const t = todayStr();
  const past = S.dates.filter(d => d.date && d.date < t).sort((a, b) => b.date.localeCompare(a.date));
  if (!past.length) return memSeg("list") + '<div class="empty"><p>Hier landen unsere vergangenen Dates mit Fotos und Notizen.</p></div>';
  return memSeg("list") + `<div class="list">${past.map(d => {
    const ph = S.photos.filter(p => p.dateId === d.id).sort((a, b) => (a.at || 0) - (b.at || 0));
    const dt = parseDay(d.date);
    const thumbs = ph.filter(p => S.urls[p.path]).slice(0, 4).map(p => `<img src="${esc(S.urls[p.path])}" alt="" loading="lazy">`).join("");
    return `<a class="mem" href="#d-${esc(d.id)}"><div class="item" style="border:0;padding:0;background:none"><div class="cal"><b>${dt.getDate()}</b><span>${dt.toLocaleDateString("de-DE", { month: "short" }).replace(".", "")}</span></div>
      <div><div class="t">${esc(d.title || "Date")}</div><div class="s">${esc(dt.toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" }))}${d.city ? " · " + esc(d.city) : ""}</div>${ratingAvg(d, "gesamt") != null ? `<div class="mstar">${starBar(ratingAvg(d, "gesamt"))}<span>${fmtScore(ratingAvg(d, "gesamt"))}</span></div>` : ""}</div>
      <span class="chip open">${ph.length} ${ph.length === 1 ? "Foto" : "Fotos"}</span></div>
      ${thumbs ? `<div class="thumbs">${thumbs}</div>` : ""}${d.memo ? `<div class="memo">${esc(d.memo)}</div>` : ""}</a>`;
  }).join("")}</div>`;
}

/* ---------- calendar ---------- */
function calItems() {
  const firstTime = d => ((d.stops || []).find(s => s.time) || {}).time || "";
  return [
    ...S.dates.filter(d => d.date).map(d => ({ id: d.id, title: d.title || "Date", date: d.date, end: d.date, time: firstTime(d), color: DATE_COLOR, label: "Date", href: "#d-" + d.id })),
    ...S.events.filter(e => e.date).map(e => { const ty = EVT[e.type] || EVT.termin; return { id: e.id, title: e.title || ty.label, date: e.date, end: e.endDate && e.endDate > e.date ? e.endDate : e.date, time: e.time || "", color: ty.color, label: ty.label, href: "#t-" + e.id }; })
  ].sort((a, b) => (a.date + (a.time || "00:00")).localeCompare(b.date + (b.time || "00:00")));
}
function itemLine(x, tag) {
  const dt = parseDay(x.date);
  const when = dt.toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "short" }) + (x.end !== x.date ? " – " + parseDay(x.end).toLocaleDateString("de-DE", { day: "numeric", month: "short" }) : "") + (x.time ? " · " + x.time + " Uhr" : "");
  return `<${tag} class="crow"${tag === "a" ? ` href="${esc(x.href)}"` : ""}><span class="cdot" style="background:${x.color}"></span><div><div class="t">${esc(x.title)}</div><div class="s">${esc(when)}</div></div><span class="ctag" style="color:${x.color}">${esc(x.label)}</span></${tag}>`;
}
function upcomingBox() {
  const t = todayStr(), up = calItems().filter(x => x.end >= t).slice(0, 4);
  return `<a class="upc" href="#kalender"><div class="hd"><span class="eyebrow">Demnächst</span><span class="more">Kalender ${I.right}</span></div>
    ${up.length ? up.map(x => itemLine(x, "div")).join("") : '<p class="muted" style="margin:4px 0 0">Nichts eingetragen. Tippe hier, um den Kalender zu öffnen.</p>'}</a>`;
}
function viewCalendar() {
  if (!S.loaded) return '<p class="muted">Lädt …</p>';
  const [y, m] = S.calMonth.split("-").map(Number);
  const first = new Date(y, m - 1, 1), offset = (first.getDay() + 6) % 7, daysIn = new Date(y, m, 0).getDate();
  const items = calItems(), t = todayStr();
  let cells = "";
  for (let i = 0; i < offset; i++) cells += '<div class="cd empty"></div>';
  for (let d = 1; d <= daysIn; d++) {
    const ds = `${y}-${pad(m)}-${pad(d)}`, its = items.filter(x => x.date <= ds && ds <= x.end);
    cells += `<button type="button" class="cd${ds === t ? " today" : ""}${ds === S.calDay ? " sel" : ""}" data-act="calday" data-day="${ds}" aria-label="${esc(fmtLong(ds))}${its.length ? ", " + its.length + " Einträge" : ""}"><span>${d}</span><i>${its.slice(0, 3).map(x => `<b style="background:${x.color}"></b>`).join("")}</i></button>`;
  }
  const mStart = `${y}-${pad(m)}-01`, mEnd = `${y}-${pad(m)}-${pad(daysIn)}`;
  const dayItems = items.filter(x => x.date <= S.calDay && S.calDay <= x.end);
  const monthItems = items.filter(x => x.end >= mStart && x.date <= mEnd);
  const monthName = first.toLocaleDateString("de-DE", { month: "long" });
  return `<a class="back" href="#">${I.left} Startseite</a>
  <div class="calhead"><button class="iconbtn" type="button" data-act="calprev" aria-label="Vorheriger Monat">${I.left}</button><h2>${esc(monthName)} ${y}</h2><button class="iconbtn" type="button" data-act="calnext" aria-label="Nächster Monat">${I.right}</button></div>
  <div class="calgrid">${["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"].map(w => `<div class="wd">${w}</div>`).join("")}${cells}</div>
  <div class="legend"><span><b style="background:${DATE_COLOR}"></b>Date</span>${Object.values(EVT).map(e => `<span><b style="background:${e.color}"></b>${e.label}</span>`).join("")}</div>
  <section class="section"><div class="row" style="justify-content:space-between"><h2 style="font-size:21px">${esc(fmtLong(S.calDay))}</h2><button class="btn small primary" type="button" data-act="newevent">${I.plus} Termin</button></div>
    <div class="list" style="margin-top:10px">${dayItems.length ? dayItems.map(x => itemLine(x, "a")).join("") : '<p class="muted" style="margin:0">An diesem Tag ist nichts eingetragen.</p>'}</div></section>
  <section class="section"><h2 style="font-size:21px">Im ${esc(monthName)}</h2>
    <div class="list" style="margin-top:10px">${monthItems.length ? monthItems.map(x => itemLine(x, "a")).join("") : '<p class="muted" style="margin:0">In diesem Monat steht noch nichts an.</p>'}</div></section>`;
}
function viewEvent() {
  const e = S.events.find(x => x.id === S.route.id);
  if (!e) return S.loaded ? `<a class="back" href="#kalender">${I.left} Kalender</a><p class="muted">Diesen Termin gibt es nicht mehr.</p>` : '<p class="muted">Lädt …</p>';
  const ty = EVT[e.type] || EVT.termin;
  const when = e.endDate && e.endDate > e.date ? `${fmtLong(e.date)} bis ${fmtLong(e.endDate)}` : fmtLong(e.date);
  const time = e.time ? (e.timeEnd ? `${e.time}–${e.timeEnd} Uhr` : `${e.time} Uhr`) : "Ganztägig";
  return `<a class="back" href="#kalender">${I.left} Kalender</a>
  <article class="invite">${decor(e.date, isPrague(e))}
    <div class="eyebrow" style="color:${ty.color}">${ty.label}</div>
    <h1>${esc(e.title || ty.label)}</h1>
    <div class="sub">${esc(when)}</div>
    <div class="sub" style="margin-top:2px">${esc(time)}${e.city ? " · " + esc(e.city) : ""}</div>
    <div style="height:16px"></div>
    ${weatherBox(e)}
    ${e.place ? `<div class="place" style="margin-top:16px">${esc(e.place)}</div><details class="route"><summary>${I.nav} Route</summary><div class="opts">${mapsLinks(e.place)}</div></details>` : ""}
    ${e.note ? `<div class="evnote">${esc(e.note)}</div>` : ""}
    <div class="muted" style="font-size:13px;margin-top:18px">Eingetragen von ${esc(personName(e.createdBy))}</div>
  </article>
  <div class="row" style="margin-top:20px"><a class="btn" href="#termin-bearbeiten-${esc(e.id)}">Bearbeiten</a><button class="btn danger ghost" type="button" data-act="delevent">Termin löschen</button></div>`;
}
function startEventDraft(id) {
  const e = id ? S.events.find(x => x.id === id) : null;
  S.draftMissing = !!id && !e;
  S.edraft = e ? JSON.parse(JSON.stringify(e)) : { id: null, type: "termin", title: "", date: S.prefillDate || todayStr(), endDate: "", time: "", timeEnd: "", city: "München", place: "", note: "" };
  S.prefillDate = "";
}
function viewEventEdit() {
  if (S.draftMissing) return S.loaded ? '<p class="muted">Diesen Termin gibt es nicht mehr.</p>' : '<p class="muted">Lädt …</p>';
  const e = S.edraft, back = e.id ? "#t-" + esc(e.id) : "#kalender";
  return `<a class="back" href="${back}">${I.left} Abbrechen</a>
  <h2 style="font-size:28px;margin-bottom:16px">${e.id ? "Termin bearbeiten" : "Neuer Termin"}</h2>
  <form class="form" id="eventform" novalidate>
    <label class="f" for="ev-title">Was? <input id="ev-title" class="in" data-e="title" value="${esc(e.title)}" placeholder="z. B. Geburtstag von Oma" maxlength="120" required></label>
    <label class="f" for="ev-type">Art <select id="ev-type" class="in" data-e="type">${Object.entries(EVT).map(([k, x]) => opt(k, x.label, e.type)).join("")}</select></label>
    <div class="grid2">
      <label class="f" for="ev-date">Datum <span class="hint">Beginn</span><input id="ev-date" class="in" type="date" data-e="date" value="${esc(e.date)}" required></label>
      <label class="f" for="ev-end">Bis <span class="hint">optional</span><input id="ev-end" class="in" type="date" data-e="endDate" value="${esc(e.endDate || "")}"></label>
    </div>
    <div class="grid2">
      <label class="f" for="ev-time">Uhrzeit <span class="hint">leer = ganztägig</span><input id="ev-time" class="in" type="time" data-e="time" value="${esc(e.time || "")}"></label>
      <label class="f" for="ev-time2">Ende <span class="hint">optional</span><input id="ev-time2" class="in" type="time" data-e="timeEnd" value="${esc(e.timeEnd || "")}"></label>
    </div>
    <label class="f" for="ev-city">Stadt <span class="hint">für Wetter und Sonnenuntergang</span><input id="ev-city" class="in" data-e="city" value="${esc(e.city || "")}" list="citylist2" maxlength="60"></label>
    <datalist id="citylist2">${Object.keys(CITIES).map(c => `<option value="${esc(c)}"></option>`).join("")}</datalist>
    <label class="f" for="ev-place">Wo? <span class="hint">Adresse, Name mit Stadt, oder ein Link aus Google Maps bzw. Apple Karten</span><input id="ev-place" class="in" data-e="place" value="${esc(e.place || "")}" placeholder="z. B. Marienplatz, München"></label>
    <label class="f" for="ev-note">Notiz <textarea id="ev-note" class="in" data-e="note" maxlength="1000" placeholder="z. B. Geschenk nicht vergessen">${esc(e.note || "")}</textarea></label>
    <div class="row" style="margin-top:8px"><button class="btn primary" type="submit">Termin speichern</button><a class="btn ghost" href="${back}">Abbrechen</a></div>
  </form>`;
}

/* ---------- invitation ---------- */
function mapsLinks(place) {
  const p = place.trim(), q = encodeURIComponent(p);
  if (/^https?:\/\//i.test(p)) return `<a class="btn small" href="${esc(p)}" target="_blank" rel="noopener">Link öffnen</a>`;
  return `<a class="btn small" href="https://maps.apple.com/?daddr=${q}" target="_blank" rel="noopener">Apple Karten</a>
          <a class="btn small" href="https://www.google.com/maps/dir/?api=1&destination=${q}" target="_blank" rel="noopener">Google Maps</a>`;
}
function weatherBox(d) {
  const w = d.lat != null ? WXC[wxKey(d)] : null;
  let rows = "";
  if (w && w.state === "ok") {
    const c = wmo(w.code);
    rows += `<div class="l">${I[c.icon]}<b>${w.hi}° / ${w.lo}°</b>${w.rain != null ? `<span>${w.rain} % Regen</span>` : ""}<span class="muted">${esc(c.label)}</span></div>`;
  } else if (w && w.state === "loading") rows += `<div class="l far">Wetter wird geladen …</div>`;
  else if (w && w.state === "far" && w.days > 15) rows += `<div class="l far">Die Wettervorhersage erscheint etwa zwei Wochen vor dem Date.</div>`;
  else if (w && w.state === "err") rows += `<div class="l far">Wetter gerade nicht abrufbar.</div>`;
  const ss = (w && w.state === "ok" && w.sunset) || (d.lat != null && d.date ? sunset(d.date, d.lat, d.lng) : null);
  if (ss) rows += `<div class="l">${I.sunset}<span>Sonnenuntergang <b>${esc(ss)}</b></span></div>`;
  return rows ? `<div class="wx">${rows}</div>` : "";
}
function viewDate() {
  const d = S.dates.find(x => x.id === S.route.id);
  if (!d) return S.loaded ? `<a class="back" href="#">${I.left} Zurück</a><p class="muted">Dieses Date gibt es nicht mehr.</p>` : '<p class="muted">Lädt …</p>';
  const stops = (d.stops || []).map((s, i) => {
    const c = CATS[s.cat] || CATS.sonstiges;
    return `<li class="stop"><div class="num">${i + 1}</div><div>
      ${i > 0 && s.walk ? `<div class="walk">${esc(s.walk)}</div>` : ""}
      <div class="when">${s.time ? `<span class="time">${esc(s.time)}</span>` : ""}<span class="cat" style="color:${c.color}">${I[c.icon]}${c.label}</span></div>
      <h3>${esc(s.name || c.label)}</h3>
      ${s.note ? `<div class="note">${esc(s.note)}</div>` : ""}
      ${s.place ? `<div class="place">${esc(s.place)}</div><details class="route"><summary>${I.nav} Route</summary><div class="opts">${mapsLinks(s.place)}</div></details>` : ""}
    </div></li>`;
  }).join("");
  const r = d.rsvp || { status: "open" };
  const mine = d.createdBy === S.me;
  const past = d.date < todayStr();
  const photos = S.photos.filter(p => p.dateId === d.id).sort((a, b) => (a.at || 0) - (b.at || 0));
  const cmts = S.comments.filter(c => c.dateId === d.id).sort((a, b) => (a.at || 0) - (b.at || 0));
  let rsvpBody = `<div class="rsvp-state">${rsvpChip(d)}${r.by && r.status !== "open" ? ` <span class="muted">von ${esc(personName(r.by))}</span>` : ""}</div>`;
  if (r.status === "propose" && r.proposal) rsvpBody += `<p>Vorschlag: <b>${esc(r.proposal)}</b></p>`;
  if (!mine) {
    rsvpBody += `<div class="row"><button class="btn primary" data-act="rsvp" data-v="yes" type="button">Ich bin dabei</button><button class="btn" data-act="rsvp" data-v="no" type="button">Leider nicht</button></div>
      <div class="row" style="margin-top:10px"><input id="prop-${esc(d.id)}" class="in" style="flex:1;min-width:160px" placeholder="z. B. lieber 19:30" maxlength="80"><button class="btn" data-act="propose" type="button">Vorschlagen</button></div>`;
  } else rsvpBody += `<p class="muted" style="margin:0">Du hast eingeladen. Hier siehst du die Antwort.</p>`;

  return `<a class="back" href="${past ? "#erinnerungen" : "#"}">${I.left} ${past ? "Alle Erinnerungen" : "Alle Dates"}</a>
  <article class="invite">${decor(d.date, isPrague(d))}
    <div class="eyebrow">Du bist eingeladen</div>
    <h1>${esc(fmtLong(d.date))}</h1>
    <div class="sub">${esc(d.city || "")}${d.city && d.title ? " · " : ""}${esc(d.title || "")}</div>
    ${d.forName ? `<div class="for">Für ${esc(d.forName)}${d.fromName ? ", von " + esc(d.fromName) : ""}</div>` : '<div style="height:16px"></div>'}
    ${weatherBox(d)}
    ${stops ? `<ol class="tl">${stops}</ol>` : '<p class="muted" style="margin-top:20px">Noch nichts geplant.</p>'}
  </article>

  <section class="panel"><h2>Antwort</h2>${rsvpBody}</section>

  <section class="panel"><h2>${past ? "Erinnerungen" : "Fotos"}</h2>
    ${photos.length ? `<div class="photos">${photos.map(p => `<figure>${S.urls[p.path] ? `<img src="${esc(S.urls[p.path])}" alt="Foto vom Date" loading="lazy" data-act="zoom">` : ""}<button type="button" data-act="delphoto" data-id="${esc(p.id)}" aria-label="Foto löschen">×</button></figure>`).join("")}</div>` : `<p class="muted">${past ? "Hier kommen unsere Fotos von diesem Abend hin." : "Nach dem Date sammeln wir hier unsere Fotos."}</p>`}
    <label class="btn" for="upload">${I.plus} Fotos hinzufügen</label><input id="upload" type="file" accept="image/*" multiple hidden data-date="${esc(d.id)}">
    ${ratingBlock(d)}
    <label class="f" for="memo-${esc(d.id)}" style="margin-top:14px">Notiz zum Abend
      <textarea id="memo-${esc(d.id)}" class="in" placeholder="Was war das Beste an dem Abend?" maxlength="2000">${esc(d.memo || "")}</textarea></label>
    <div class="row" style="margin-top:8px"><button class="btn small" type="button" data-act="savememo">Notiz speichern</button></div>
  </section>

  <section class="panel"><h2>Nachrichten</h2>
    <div class="comments">${cmts.length ? cmts.map(c => `<div class="cmt"><div class="av">${esc(personInitial(c.by))}</div><div><div class="meta">${esc(personName(c.by))} · ${new Date(c.at).toLocaleString("de-DE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</div><div class="txt">${esc(c.text)}</div></div></div>`).join("") : '<p class="muted" style="margin:0">Noch keine Nachrichten.</p>'}</div>
    <div class="row"><input id="cmt-${esc(d.id)}" class="in" style="flex:1;min-width:160px" placeholder="Schreib etwas zum Date" maxlength="1000"><button class="btn primary" type="button" data-act="comment">Senden</button></div>
  </section>

  <div class="row" style="margin-top:20px"><a class="btn" href="#bearbeiten-${esc(d.id)}">Bearbeiten</a><button class="btn danger ghost" type="button" data-act="deldate">Date löschen</button></div>`;
}

/* ---------- editor ---------- */
function blankStop(i) { return { id: uid("s"), time: i === 0 ? "19:00" : "", cat: i === 0 ? "kino" : "cafe", name: "", note: "", place: "", walk: "" }; }
function startDraft(id) {
  const d = id ? S.dates.find(x => x.id === id) : null;
  S.draftMissing = !!id && !d;
  if (d) { S.draft = JSON.parse(JSON.stringify(d)); return; }
  const me = S.people[S.me], other = S.people[otherPerson()];
  const prefill = S.prefillTitle || ""; S.prefillTitle = "";
  S.draft = { id: null, title: prefill, date: "", city: "München", forName: other ? other.name : "", fromName: me ? me.name : "", stops: [blankStop(0)] };
}
function opt(v, label, cur) { return `<option value="${esc(v)}"${v === cur ? " selected" : ""}>${esc(label)}</option>`; }
function viewEdit() {
  if (S.draftMissing) return S.loaded ? '<p class="muted">Dieses Date gibt es nicht mehr.</p>' : '<p class="muted">Lädt …</p>';
  const d = S.draft;
  const stops = d.stops.map((s, i) => `<div class="stopedit">
    <div class="hd"><b>Punkt ${i + 1}</b><div class="row">
      <button class="iconbtn" type="button" data-act="up" data-i="${i}" aria-label="Nach oben"${i === 0 ? " disabled" : ""}>${I.up}</button>
      <button class="iconbtn" type="button" data-act="down" data-i="${i}" aria-label="Nach unten"${i === d.stops.length - 1 ? " disabled" : ""}>${I.down}</button>
      <button class="iconbtn" type="button" data-act="rmstop" data-i="${i}" aria-label="Punkt entfernen">${I.x}</button></div></div>
    ${i > 0 ? `<label class="f" for="s-walk-${i}">Weg vom Punkt davor <input id="s-walk-${i}" class="in" data-s="${i}" data-k="walk" value="${esc(s.walk)}" placeholder="z. B. 9 Min zu Fuß"></label>` : ""}
    <div class="grid2"><label class="f" for="s-time-${i}">Uhrzeit <input id="s-time-${i}" class="in" type="time" data-s="${i}" data-k="time" value="${esc(s.time)}"></label>
      <label class="f" for="s-cat-${i}">Art <select id="s-cat-${i}" class="in" data-s="${i}" data-k="cat">${Object.entries(CATS).map(([k, c]) => opt(k, c.label, s.cat)).join("")}</select></label></div>
    <label class="f" for="s-name-${i}">Name <input id="s-name-${i}" class="in" data-s="${i}" data-k="name" value="${esc(s.name)}" placeholder="z. B. Mathäser Filmpalast"></label>
    <label class="f" for="s-note-${i}">Handschriftliche Notiz <input id="s-note-${i}" class="in" data-s="${i}" data-k="note" value="${esc(s.note)}" placeholder="z. B. Filmtitel oder ein Hinweis"></label>
    <label class="f" for="s-place-${i}">Ort <span class="hint">Adresse, Name mit Stadt, oder ein Link aus Google Maps bzw. Apple Karten</span>
      <input id="s-place-${i}" class="in" data-s="${i}" data-k="place" value="${esc(s.place)}" placeholder="z. B. Bayerstraße 3-5, München"></label>
  </div>`).join("");
  return `<a class="back" href="${d.id ? "#d-" + esc(d.id) : "#"}">${I.left} Abbrechen</a>
  <h2 style="font-size:28px;margin-bottom:16px">${d.id ? "Date bearbeiten" : "Neues Date planen"}</h2>
  <form class="form" id="editform" novalidate>
    <label class="f" for="e-date">Datum <input id="e-date" class="in" type="date" data-k="date" value="${esc(d.date)}" required></label>
    <label class="f" for="e-title">Motto <input id="e-title" class="in" data-k="title" value="${esc(d.title)}" placeholder="z. B. Ein Film und ein spätes Dessert" maxlength="120"></label>
    <label class="f" for="e-city">Stadt <span class="hint">für Wetter und Sonnenuntergang</span><input id="e-city" class="in" data-k="city" value="${esc(d.city)}" list="citylist" maxlength="60"></label>
    <datalist id="citylist">${Object.keys(CITIES).map(c => `<option value="${esc(c)}"></option>`).join("")}</datalist>
    <div class="grid2">
      <label class="f" for="e-for">Für <input id="e-for" class="in" data-k="forName" value="${esc(d.forName)}" maxlength="40"></label>
      <label class="f" for="e-from">Von <input id="e-from" class="in" data-k="fromName" value="${esc(d.fromName)}" maxlength="40"></label>
    </div>
    <h2 style="font-size:22px;margin-top:6px">Was, Wann und wo?</h2>
    ${stops || '<p class="muted">Noch nichts eingetragen.</p>'}
    <button class="btn" type="button" data-act="addstop">${I.plus} Weiteren Punkt hinzufügen</button>
    <div class="row" style="margin-top:8px"><button class="btn primary" type="submit" id="savebtn">Date speichern</button><a class="btn ghost" href="${d.id ? "#d-" + esc(d.id) : "#"}">Abbrechen</a></div>
  </form>`;
}
function readForm() {
  const d = S.draft; if (!d) return;
  document.querySelectorAll("#editform [data-k]").forEach(el => { if (el.dataset.s == null) d[el.dataset.k] = el.value; });
  document.querySelectorAll("#editform [data-s]").forEach(el => { const s = d.stops[+el.dataset.s]; if (s) s[el.dataset.k] = el.value; });
}

/* ---------- ideas ---------- */
function ideaState(i) {
  if (i.done) return "done";
  if (i.dateId) { const d = S.dates.find(x => x.id === i.dateId); if (!d) return "open"; return d.date < todayStr() ? "done" : "planned"; }
  return i.approved ? "open" : "proposed";
}
function ideaPills() {
  const open = S.ideas.filter(i => ideaState(i) === "open").length;
  const waiting = S.ideas.filter(i => ideaState(i) === "proposed" && i.by !== S.me).length;
  let h = "";
  if (waiting) h += `<a class="ideapill new" href="#ideen">${I.bulb}<span><b>${waiting} ${waiting === 1 ? "neue Idee" : "neue Ideen"}</b> · Wärst du dabei?</span>${I.right}</a>`;
  if (open) h += `<a class="ideapill" href="#ideen">${I.bulb}<span><b>${open} ${open === 1 ? "Idee" : "Ideen"}</b> offen zum Planen · Jetzt planen</span>${I.right}</a>`;
  return h ? `<div class="ideapills">${h}</div>` : "";
}
function viewIdeas() {
  const by = st => S.ideas.filter(i => ideaState(i) === st);
  const newest = (a, b) => (b.at || 0) - (a.at || 0);
  const on = otherName();
  const meta = i => `${esc(i.tag || "")} · von ${esc(i.by === S.me ? "dir" : personName(i.by))}`;
  const del = i => `<button class="iconbtn" type="button" data-act="delidea" data-id="${esc(i.id)}" aria-label="Idee löschen">${I.x}</button>`;
  const rowOpen = i => `<div class="idea"><span class="idot open"></span><div><div class="tx">${esc(i.text)}</div><div class="tg">${meta(i)}${i.approvedBy ? ` · ${esc(i.approvedBy === S.me ? "du wärst" : personName(i.approvedBy) + " wär")} dabei` : ""}</div></div><div class="row"><button class="btn small primary" type="button" data-act="planidea" data-id="${esc(i.id)}">Planen</button>${del(i)}</div></div>`;
  const rowProp = i => `<div class="idea"><span class="idot"></span><div><div class="tx">${esc(i.text)}</div><div class="tg">${meta(i)}${i.by === S.me ? ` · wartet, ob ${esc(on)} dabei wär` : ""}</div></div><div class="row">${i.by !== S.me ? `<button class="btn small primary" type="button" data-act="approveidea" data-id="${esc(i.id)}">Wär ich dabei!</button>` : ""}${del(i)}</div></div>`;
  const rowPlanned = i => { const d = S.dates.find(x => x.id === i.dateId); return `<a class="idea" href="#d-${esc(i.dateId)}"><span class="idot planned"></span><div><div class="tx">${esc(i.text)}</div><div class="tg">Geplant für ${esc(d ? fmtShort(d.date) : "")}</div></div><span class="ctag" style="color:var(--accent)">Ansehen</span></a>`; };
  const rowDone = i => `<div class="idea done">${i.done ? `<input type="checkbox" id="ck-${esc(i.id)}" data-act="toggleidea" data-id="${esc(i.id)}" checked aria-label="Wieder öffnen">` : '<span class="idot planned"></span>'}<div><div class="tx">${esc(i.text)}</div><div class="tg">${meta(i)}</div></div>${del(i)}</div>`;
  const open = by("open").sort(newest), prop = by("proposed").sort(newest), planned = by("planned").sort(newest), done = by("done").sort(newest);
  return ideaSeg("ideas") + `<p class="muted" style="margin-top:0">Neue Ideen landen erst bei „Neue Ideen“. Sobald die andere Person auf „Wär ich dabei!“ tippt, sind sie offen zum Planen, und wer Lust hat, macht daraus ein Date.</p>
   <form id="ideaform" class="panel" style="margin-top:0;display:grid;gap:10px">
     <label class="f" for="idea-text">Neue Idee <input id="idea-text" class="in" placeholder="z. B. Eislaufen gehen" maxlength="200"></label>
     <div class="row"><select id="idea-tag" class="in" style="flex:1;min-width:140px" aria-label="Kategorie">${IDEA_TAGS.map(t => `<option>${t}</option>`).join("")}</select><button class="btn primary" type="submit">Hinzufügen</button></div>
   </form>
   <section class="section"><h2>Offen zum Planen</h2><div class="list">${open.length ? open.map(rowOpen).join("") : '<p class="muted">Noch nichts offen. Sobald jemand bei einer Idee dabei wär, landet sie hier.</p>'}</div></section>
   <section class="section"><h2>Neue Ideen</h2><div class="list">${prop.length ? prop.map(rowProp).join("") : '<p class="muted">Keine neuen Ideen.</p>'}</div></section>
   ${planned.length ? `<section class="section"><h2>Geplant</h2><div class="list">${planned.map(rowPlanned).join("")}</div></section>` : ""}
   ${done.length ? `<section class="section"><h2>Schon gemacht</h2><div class="list">${done.map(rowDone).join("")}</div></section>` : ""}`;
}




/* ---------- photo gallery ---------- */
function openGallery(img) {
  const box = img.closest(".photos, .coll, .thumbs") || img.parentElement;
  const imgs = [...box.querySelectorAll('img[data-act="zoom"]')];
  const srcs = imgs.length ? imgs.map(x => x.src) : [img.src];
  let idx = Math.max(0, imgs.indexOf(img));
  const lb = document.createElement("div"); lb.className = "gal"; lb.setAttribute("role", "dialog"); lb.setAttribute("aria-label", "Fotos");
  lb.innerHTML = `<div class="gtrack">${srcs.map(u => `<div class="gslide"><img src="${esc(u)}" alt="Foto"></div>`).join("")}</div>
    <div class="gtop"><span class="gcount"></span><button type="button" class="gclose" aria-label="Schließen">&times;</button></div>
    ${srcs.length > 1 ? `<button type="button" class="gnav prev" aria-label="Vorheriges Foto">&#8249;</button><button type="button" class="gnav next" aria-label="Nächstes Foto">&#8250;</button>` : ""}`;
  document.body.appendChild(lb); document.body.classList.add("noscroll");
  const tr = lb.querySelector(".gtrack"), cnt = lb.querySelector(".gcount");
  const upd = () => { cnt.textContent = srcs.length > 1 ? `${idx + 1} / ${srcs.length}` : ""; lb.classList.toggle("first", idx === 0); lb.classList.toggle("last", idx === srcs.length - 1); };
  const go = (i, smooth) => { idx = Math.max(0, Math.min(srcs.length - 1, i)); tr.scrollTo({ left: idx * tr.clientWidth, behavior: smooth ? "smooth" : "auto" }); upd(); };
  requestAnimationFrame(() => go(idx, false));
  let t; tr.addEventListener("scroll", () => { clearTimeout(t); t = setTimeout(() => { const i = Math.round(tr.scrollLeft / tr.clientWidth); if (i !== idx) { idx = i; upd(); } }, 60); });
  const close = () => { lb.remove(); document.body.classList.remove("noscroll"); document.removeEventListener("keydown", key); };
  const key = e => { if (e.key === "Escape") close(); else if (e.key === "ArrowRight") go(idx + 1, true); else if (e.key === "ArrowLeft") go(idx - 1, true); };
  document.addEventListener("keydown", key);
  lb.addEventListener("click", e => {
    e.stopPropagation();
    if (e.target.closest(".gclose")) return close();
    if (e.target.closest(".gnav.prev")) return go(idx - 1, true);
    if (e.target.closest(".gnav.next")) return go(idx + 1, true);
    if (!e.target.closest("img")) close();
  });
  upd();
}

/* ---------- sudoku ---------- */
const SDK_LV = { leicht: { label: "Leicht", givens: 40 }, mittel: { label: "Mittel", givens: 32 }, schwer: { label: "Schwer", givens: 26 } };
const SDK_PEERS = (() => { const out = []; for (let i = 0; i < 81; i++) { const r = Math.floor(i / 9), c = i % 9, br = r - r % 3, bc = c - c % 3, p = new Set();
  for (let k = 0; k < 9; k++) { p.add(r * 9 + k); p.add(k * 9 + c); p.add((br + Math.floor(k / 3)) * 9 + bc + k % 3); } p.delete(i); out.push([...p]); } return out; })();
function sdkShuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function sdkCands(g, i) { let m = 0x3FE; for (const p of SDK_PEERS[i]) if (g[p]) m &= ~(1 << g[p]); return m; }
function sdkSolve(g, limit, rand) {
  let best = -1, bm = 0, bc = 10;
  for (let i = 0; i < 81; i++) if (!g[i]) { const m = sdkCands(g, i); let c = 0; for (let v = 1; v <= 9; v++) if (m & (1 << v)) c++; if (c < bc) { bc = c; best = i; bm = m; if (c <= 1) break; } }
  if (best < 0) return 1;
  if (bc === 0) return 0;
  let vals = []; for (let v = 1; v <= 9; v++) if (bm & (1 << v)) vals.push(v);
  if (rand) sdkShuffle(vals);
  let n = 0;
  for (const v of vals) { g[best] = v; n += sdkSolve(g, limit - n, rand); if (n >= limit) { if (!rand) g[best] = 0; return n; } }
  g[best] = 0; return n;
}
function sdkGenerate(lv) {
  const sol = new Array(81).fill(0); sdkSolve(sol, 1, true);
  const puz = sol.slice(), target = SDK_LV[lv].givens; let givens = 81;
  for (const i of sdkShuffle([...Array(81).keys()])) {
    if (givens <= target) break;
    const keep = puz[i]; puz[i] = 0;
    if (sdkSolve(puz.slice(), 2, false) !== 1) puz[i] = keep; else givens--;
  }
  return { lv, puz, sol, val: puz.slice(), notes: new Array(81).fill(0), sel: -1, notesMode: false, mistakes: 0, done: false };
}
function sdkLoad() { if (S.sdk !== undefined) return S.sdk; try { S.sdk = JSON.parse(localStorage.getItem("an-sdk") || "null"); } catch (e) { S.sdk = null; } return S.sdk; }
function sdkSave() { try { localStorage.setItem("an-sdk", JSON.stringify(S.sdk)); } catch (e) {} }
function sdkTile() {
  const g = sdkLoad(), run = g && !g.done;
  return `<a class="sdktile" href="#sudoku"><span class="sdkic">${[5, 3, "", "", 7, "", 6, "", ""].map(x => `<i>${x}</i>`).join("")}</span><div><div class="t">Sudoku</div><div class="s">${run ? `${SDK_LV[g.lv].label} · weiterspielen` : "Leicht · Mittel · Schwer"}</div></div><span class="ctag" style="color:var(--accent)">${run ? "Weiter" : "Spielen"}</span></a>`;
}
function sdkHtml() {
  const g = sdkLoad();
  const lvChips = Object.entries(SDK_LV).map(([k, v]) => `<button type="button" class="chipbtn${g && g.lv === k ? " on" : ""}" data-act="sdknew" data-lv="${k}">${v.label}</button>`).join("");
  if (!g) return `<div id="sdk"><p class="muted" style="margin-top:0">Wähle eine Schwierigkeit für ein neues Rätsel.</p><div class="chips">${lvChips}</div></div>`;
  const sel = g.sel, sv = sel >= 0 ? g.val[sel] : 0, peers = sel >= 0 ? new Set(SDK_PEERS[sel]) : new Set();
  const conf = new Set(); g.val.forEach((v, i) => { if (v && v !== g.sol[i]) SDK_PEERS[i].forEach(p => { if (g.val[p] === v) conf.add(p); }); });
  const fresh = S.sdkBad;
  const counts = new Array(10).fill(0); g.val.forEach((v, i) => { if (v && v === g.sol[i]) counts[v]++; });
  let cells = "";
  for (let i = 0; i < 81; i++) {
    const v = g.val[i], given = g.puz[i] !== 0, wrong = v && v !== g.sol[i], r = Math.floor(i / 9), c = i % 9;
    const cls = ["sc", given ? "gv" : "", wrong ? "bad" : "", i === sel ? "sel" : peers.has(i) ? "peer" : "", sv && v === sv && i !== sel ? "same" : "", conf.has(i) ? "conf" : "", fresh === i ? "shake" : "", c % 3 === 2 && c < 8 ? "br" : "", r % 3 === 2 && r < 8 ? "bb" : ""].filter(Boolean).join(" ");
    let inner = v ? v : "";
    if (!v && g.notes[i]) { inner = '<span class="nt">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<i>${g.notes[i] & (1 << n) ? n : ""}</i>`).join("") + "</span>"; }
    cells += `<button type="button" class="${cls}" data-act="sdkcell" data-i="${i}" aria-label="Zeile ${r + 1}, Spalte ${c + 1}${v ? ", " + v : ""}">${inner}</button>`;
  }
  const pad9 = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button type="button" class="sk${counts[n] >= 9 ? " full" : ""}" data-act="sdknum" data-n="${n}"${counts[n] >= 9 || g.done ? " disabled" : ""}>${n}<small>${counts[n] >= 9 ? "" : 9 - counts[n]}</small></button>`).join("");
  return `<div id="sdk"><div class="chips">${lvChips}</div>
    <div class="sdkcard">${decor(todayStr(), S.theme === "prag")}<div class="sdkbar"><span>${SDK_LV[g.lv].label} · <span class="${g.mistakes ? "bad" : ""}${fresh != null ? " pop" : ""}">Fehler: ${g.mistakes}</span></span></div>
    <div class="sgrid${g.done ? " won" : ""}${fresh != null ? " flash" : ""}">${cells}</div>
    ${g.done ? `<div class="sdkwin"><b>Geschafft!</b><span>${SDK_LV[g.lv].label} mit ${g.mistakes} ${g.mistakes === 1 ? "Fehler" : "Fehlern"} gelöst</span><p class="hint" style="margin:6px 0 0">Wähle oben eine Stufe für ein neues Rätsel.</p></div>` : `
    <div class="spad">${pad9}</div>
    <div class="row sdktools"><button type="button" class="btn small${g.notesMode ? " primary" : ""}" data-act="sdknotes">${g.notesMode ? "Notizen an" : "Notizen aus"}</button><button type="button" class="btn small" data-act="sdkerase">Löschen</button></div>`}</div></div>`;
}
function viewSudoku() {
  const lbl = WEATHER.night && WEATHER.kind === "sonne" ? "klar" : (WX_LABEL[WEATHER.kind] || "");
  const chip = WEATHER.state === "ok" ? `<div class="wxchip2">${esc(FFB.name)} · <b>${WEATHER.temp}°</b> · ${esc(lbl)}</div>` : `<div class="wxchip2">${esc(FFB.name)}</div>`;
  return chip + `<div class="scene-space sdkspace"></div>` + sdkHtml();
}
function sdkRefresh() { const el = $("#sdk"); if (el) el.outerHTML = sdkHtml(); }
function sdkInput(n) {
  const g = S.sdk; if (!g || g.done || g.sel < 0 || g.puz[g.sel]) return;
  const i = g.sel;
  if (g.notesMode) { if (g.val[i]) return; g.notes[i] ^= (1 << n); }
  else {
    if (g.val[i] === n) return;
    g.val[i] = n; g.notes[i] = 0;
    if (n !== g.sol[i]) { g.mistakes++; S.sdkBad = i; }
    else {
      for (const p of SDK_PEERS[i]) g.notes[p] &= ~(1 << n);
      if (g.val.every((v, k) => v === g.sol[k])) {
        g.done = true;
      }
    }
  }
  sdkSave(); sdkRefresh(); S.sdkBad = null;
}
document.addEventListener("visibilitychange", () => { if (document.hidden && S.sdk) sdkSave(); });


/* ---------- missions ---------- */
let mmapObj = null;
function missionBadge() {
  const n = (S.missions || []).filter(m => m.to === S.me && !m.done && !m.seen).length;
  return n ? `<span class="tbadge">${n}</span>` : "";
}
function mCard(m, big) {
  const fromMe = m.from === S.me, isNew = m.to === S.me && !m.done && !m.seen;
  const appreciate = fromMe ? `${esc(personName(m.to))} macht das für dich` : `${esc(personName(m.from))} wird sich freuen`;
  return `<${big ? "div" : "a"} class="mcard${m.done ? " done" : ""}${big ? " big" : ""}"${big ? "" : ` href="#m-${esc(m.id)}"`}>
    ${isNew ? '<span class="mnew">Neue Mission</span>' : m.done ? '<span class="mnew ok">Erfüllt</span>' : ""}
    <div class="mhead"><span class="mini">${esc(personInitial(m.from))}</span><span class="mtitle">${esc(m.title)}</span></div>
    <div class="mlove"><b>+&#9829;</b> ${appreciate}</div>
    ${m.desc ? `<div class="mdesc">${esc(m.desc)}</div>` : ""}
    ${m.place ? `<div class="mplace">${I.pin} ${esc(m.place)}</div>` : ""}
  </${big ? "div" : "a"}>`;
}
function viewMissions() {
  if (!S.loaded) return '<p class="muted">Lädt …</p>';
  const all = (S.missions || []).slice().sort((a, b) => (b.at || 0) - (a.at || 0));
  const forMe = all.filter(m => m.to === S.me && !m.done), fromMe = all.filter(m => m.from === S.me && !m.done), done = all.filter(m => m.done).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0));
  const sec = (t, arr, empty) => `<section class="section"><h2>${t}</h2>${arr.length ? `<div class="mlist">${arr.map(m => mCard(m)).join("")}</div>` : `<p class="muted">${empty}</p>`}</section>`;
  return `<a class="btn primary mbtn" href="#neue-mission">${I.plus} Neue Mission verteilen</a>
    ${sec("Für dich", forMe, "Gerade keine Missionen für dich.")}
    ${sec("Von dir verteilt", fromMe, "Du hast gerade keine offenen Missionen verteilt.")}
    ${done.length ? sec("Erfüllt", done.slice(0, 20), "") : ""}`;
}
function viewMissionNew() {
  const other = otherPerson();
  return `<a class="back" href="#missionen">${I.left} Alle Missionen</a>
   <form id="missionform" class="panel" style="display:grid;gap:12px">
     <h2 style="font-size:22px;margin:0">Neue Mission${other ? " für " + esc(personName(other)) : ""}</h2>
     <label class="f" for="mi-title">Mission <input id="mi-title" class="in" maxlength="60" placeholder="z. B. Hol meine Reinigung ab" required></label>
     <label class="f" for="mi-desc">Beschreibung <textarea id="mi-desc" class="in" rows="2" maxlength="200" placeholder="z. B. Bitteeeee"></textarea></label>
     <label class="f" for="mi-place">Ort <span class="hint">optional, für Karte und Route</span><input id="mi-place" class="in" maxlength="120" placeholder="z. B. Hauptstraße 5, Fürstenfeldbruck"></label>
     <div class="row"><button class="btn primary" type="submit">Mission verschicken</button><a class="btn ghost" href="#missionen">Abbrechen</a></div>
   </form>`;
}
function viewMission() {
  const m = (S.missions || []).find(x => x.id === S.route.id);
  if (!m) return `<a class="back" href="#missionen">${I.left} Alle Missionen</a>` + (S.loaded ? '<p class="muted">Diese Mission gibt es nicht mehr.</p>' : '<p class="muted">Lädt …</p>');
  if (m.to === S.me && !m.seen) { m.seen = true; saveDateData(m, { seen: true }); }
  const mine = m.to === S.me;
  return `<a class="back" href="#missionen">${I.left} Alle Missionen</a>
    <div class="mstage">${m.lat != null ? '<div id="mmap"></div>' : '<div class="mgrid"></div>'}${mCard(m, true)}</div>
    ${m.place ? `<div class="row" style="margin-top:14px">${mapsLinks(m.place)}</div>` : ""}
    <div class="row" style="margin-top:14px">
      ${!m.done && mine ? `<button class="btn primary" type="button" data-act="mdone">Mission erfüllt</button>` : ""}
      ${m.done && mine ? `<button class="btn" type="button" data-act="mundo">Doch noch offen</button>` : ""}
      ${!m.done && !mine ? `<span class="muted">Wartet auf ${esc(personName(m.to))}</span>` : ""}
      ${m.from === S.me || m.done ? `<button class="btn danger ghost" type="button" data-act="mdel">Löschen</button>` : ""}
    </div>`;
}
async function initMissionMap() {
  const el = $("#mmap"); if (!el) return;
  const m = (S.missions || []).find(x => x.id === S.route.id); if (!m || m.lat == null) return;
  try { await loadLeaflet(); } catch (e) { el.classList.add("mgrid"); return; }
  if ($("#mmap") !== el) return;
  if (mmapObj) { mmapObj.remove(); mmapObj = null; }
  mmapObj = L.map(el, { zoomControl: false, attributionControl: true, dragging: false, scrollWheelZoom: false, doubleClickZoom: false, touchZoom: false, keyboard: false }).setView([m.lat, m.lng], 15);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, attribution: "© OpenStreetMap" }).addTo(mmapObj);
  const icon = L.divIcon({ className: "mpinw", html: `<div class="mpin"><span>&#9829;</span></div>`, iconSize: [0, 0] });
  L.marker([m.lat, m.lng], { icon }).addTo(mmapObj);
  mmapObj.panBy([-70, 60], { animate: false });
}
async function geocodePlace(q) {
  if (!q) return null;
  try {
    const r = await fetch("https://nominatim.openstreetmap.org/search?format=json&limit=1&accept-language=de&countrycodes=de,at,cz,it&q=" + encodeURIComponent(q));
    const j = await r.json(); if (j && j[0]) return { lat: +j[0].lat, lng: +j[0].lon };
  } catch (e) {}
  return geocode(q);
}

/* ---------- lists ---------- */
function ideaSeg(active) { return `<div class="seg two"><a href="#ideen" class="${active === "ideas" ? "on" : ""}">Ideen</a><a href="#listen" class="${active === "lists" ? "on" : ""}">Listen</a></div>`; }
function listItems(id) { return (S.litems || []).filter(x => x.listId === id); }
function viewLists() {
  if (!S.loaded) return ideaSeg("lists") + '<p class="muted">Lädt …</p>';
  const lists = (S.lists || []).slice().sort((a, b) => (b.at || 0) - (a.at || 0));
  const card = l => { const it = listItems(l.id), dn = it.filter(x => x.done).length;
    return `<a class="idea" href="#liste-${esc(l.id)}"><span class="lic">${I.listic}</span><div><div class="tx">${esc(l.title)}</div><div class="tg">${it.length ? `${it.length - dn} offen${dn ? " · " + dn + " erledigt" : ""}` : "Noch leer"} · von ${esc(l.by === S.me ? "dir" : personName(l.by))}</div></div><span class="ctag" style="color:var(--accent)">Öffnen</span></a>`; };
  return ideaSeg("lists") + `<p class="muted" style="margin-top:0">Eigene Listen, zum Beispiel Filme, Restaurants oder unsere Bucket List. Wir sehen beide alles und können Einträge abhaken.</p>
   <form id="listform" class="panel" style="margin-top:0;display:grid;gap:10px">
     <label class="f" for="list-title">Neue Liste <input id="list-title" class="in" placeholder="z. B. Filme, die wir schauen wollen" maxlength="60"></label>
     <div class="row"><button class="btn primary" type="submit">Liste anlegen</button></div>
   </form>
   <section class="section"><h2>Unsere Listen</h2><div class="list">${lists.length ? lists.map(card).join("") : '<p class="muted">Noch keine Listen.</p>'}</div></section>`;
}
function viewList() {
  const l = (S.lists || []).find(x => x.id === S.route.id);
  if (!l) return `<a class="back" href="#listen">${I.left} Alle Listen</a>` + (S.loaded ? '<p class="muted">Diese Liste gibt es nicht mehr.</p>' : '<p class="muted">Lädt …</p>');
  const it = listItems(l.id), open = it.filter(x => !x.done).sort((a, b) => (a.at || 0) - (b.at || 0)), done = it.filter(x => x.done).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0));
  const row = x => `<div class="idea${x.done ? " done" : ""}"><input type="checkbox" data-act="toggleitem" data-id="${esc(x.id)}"${x.done ? " checked" : ""} aria-label="${x.done ? "Wieder öffnen" : "Abhaken"}"><div><div class="tx">${esc(x.text)}</div><div class="tg">von ${esc(x.by === S.me ? "dir" : personName(x.by))}${x.done && x.doneBy ? " · abgehakt von " + esc(x.doneBy === S.me ? "dir" : personName(x.doneBy)) : ""}</div></div><button class="iconbtn" type="button" data-act="delitem" data-id="${esc(x.id)}" aria-label="Eintrag löschen">${I.x}</button></div>`;
  return `<a class="back" href="#listen">${I.left} Alle Listen</a>
   <h2 class="ltitle">${esc(l.title)}</h2>
   <p class="muted" style="margin:0 0 12px">${open.length} offen${done.length ? " · " + done.length + " erledigt" : ""}</p>
   <form id="litemform" class="panel" style="margin-top:0;display:grid;gap:10px">
     <label class="f" for="litem-text">Neuer Eintrag <input id="litem-text" class="in" placeholder="Was kommt auf die Liste?" maxlength="200"></label>
     <div class="row"><button class="btn primary" type="submit">Hinzufügen</button></div>
   </form>
   <section class="section"><div class="list">${open.length ? open.map(row).join("") : '<p class="muted">Nichts offen.</p>'}</div></section>
   ${done.length ? `<section class="section"><h2>Erledigt</h2><div class="list">${done.map(row).join("")}</div></section>` : ""}
   <div class="row" style="margin-top:24px"><button class="btn" type="button" data-act="renamelist">Umbenennen</button><button class="btn danger ghost" type="button" data-act="dellist">Liste löschen</button></div>`;
}

/* ---------- setup sheet + dialogs ---------- */
function closeLayer() { const l = $("#layer"); l.innerHTML = ""; l.dataset.k = ""; }
function renderSetup() {
  const layer = $("#layer");
  const need = S.setup || (S.loaded && S.me && !S.people[S.me]);
  if (!need) { if (layer.dataset.k === "setup") closeLayer(); return; }
  if (layer.dataset.k === "setup") return;
  layer.dataset.k = "setup";
  const p = S.people[S.me] || {};
  layer.innerHTML = `<div class="ov"><form class="sheet" id="setupform"><h2>Wer bist du?</h2>
    <p class="muted" style="margin:0">So erscheint dein Name bei Nachrichten, Zusagen und Ideen.</p>
    <label class="f" for="su-name">Vorname <input id="su-name" class="in" value="${esc(p.name || "")}" maxlength="40" required></label>
    <label class="f" for="su-ini">Initiale <input id="su-ini" class="in" value="${esc(p.initial || "")}" maxlength="2" placeholder="z. B. N"></label>
    <div class="row"><button class="btn primary" type="submit">Speichern</button>${S.people[S.me] ? '<button class="btn ghost" type="button" data-act="closesetup">Abbrechen</button>' : ""}</div></form></div>`;
}
function confirmBox(text, yes) {
  return new Promise(res => {
    const ov = document.createElement("div"); ov.className = "ov";
    ov.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><h2 style="font-size:21px"></h2><div class="row"><button class="btn danger" type="button" data-y>${esc(yes)}</button><button class="btn ghost" type="button" data-n>Abbrechen</button></div></div>`;
    ov.querySelector("h2").textContent = text;
    document.body.appendChild(ov);
    ov.addEventListener("click", e => { if (e.target.closest("[data-y]")) { ov.remove(); res(true); } else if (e.target.closest("[data-n]") || e.target === ov) { ov.remove(); res(false); } });
  });
}
async function shrink(file) {
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    return await new Promise(r => c.toBlob(b => r(b || file), "image/jpeg", 0.82));
  } catch (e) { return file; }
}

/* ---------- writes ---------- */
const T = name => sb.from(name);
function saveDateData(d, patch) {
  const data = { ...d, ...patch }; delete data.id; delete data.createdBy;
  return run(T("dates").update({ data }).eq("id", d.id));
}

document.addEventListener("click", async e => {
  const b = e.target.closest("[data-act]"); if (!b) return;
  const act = b.dataset.act, d = S.dates.find(x => x.id === S.route.id);
  if (act === "logout") { await sb.auth.signOut(); S.phase = "login"; S.loaded = false; location.hash = ""; render(true); }
  else if (act === "retry") boot();
  else if (act === "sdkcell") { const g = S.sdk; if (!g) return; g.sel = +b.dataset.i; sdkRefresh(); }
  else if (act === "sdknum") sdkInput(+b.dataset.n);
  else if (act === "sdknotes") { if (S.sdk) { S.sdk.notesMode = !S.sdk.notesMode; sdkSave(); sdkRefresh(); } }
  else if (act === "sdkerase") { const g = S.sdk; if (g && g.sel >= 0 && !g.puz[g.sel] && !g.done) { g.val[g.sel] = 0; g.notes[g.sel] = 0; sdkSave(); sdkRefresh(); } }
  else if (act === "sdknew") {
    const lv = b.dataset.lv, g = sdkLoad();
    if (g && !g.done && g.val.some((v, k) => v && !g.puz[k]) && !(await confirmBox("Neues Rätsel starten? Das aktuelle geht verloren.", "Neues Rätsel"))) return;
    const el = $("#sdk"); if (el) el.innerHTML = '<p class="muted">Rätsel wird erstellt …</p>';
    setTimeout(() => { S.sdk = sdkGenerate(lv); sdkSave(); sdkRefresh(); }, 30);
  }
  else if (act === "mdone" || act === "mundo") {
    const m = (S.missions || []).find(x => x.id === S.route.id); if (!m) return;
    const patch = act === "mdone" ? { done: true, doneAt: Date.now() } : { done: false, doneAt: 0 };
    Object.assign(m, patch); render();
    if (act === "mdone") { toast("Mission erfüllt! +\u2665"); notify("Mission erfüllt!", myName() + ": " + m.title, "#m-" + m.id); }
    await saveDateData(m, patch);
  }
  else if (act === "mdel") {
    const m = (S.missions || []).find(x => x.id === S.route.id); if (!m) return;
    if (await confirmBox(`Mission „${m.title}“ löschen?`, "Löschen")) { if (await run(T("dates").delete().eq("id", m.id))) location.hash = "missionen"; }
  }
  else if (act === "toggleitem") {
    const x = (S.litems || []).find(y => y.id === b.dataset.id); if (!x) return;
    const patch = x.done ? { done: false, doneBy: "", doneAt: 0 } : { done: true, doneBy: S.me, doneAt: Date.now() };
    Object.assign(x, patch); render();
    await saveDateData(x, patch);
  }
  else if (act === "delitem") {
    const id = b.dataset.id; S.litems = (S.litems || []).filter(y => y.id !== id); render();
    await run(T("dates").delete().eq("id", id));
  }
  else if (act === "renamelist") {
    const l = (S.lists || []).find(y => y.id === S.route.id); if (!l) return;
    const t = (prompt("Neuer Name der Liste", l.title) || "").trim().slice(0, 60); if (!t || t === l.title) return;
    l.title = t; render(); await saveDateData(l, { title: t });
  }
  else if (act === "dellist") {
    const l = (S.lists || []).find(y => y.id === S.route.id); if (!l) return;
    if (await confirmBox(`Die Liste „${l.title}“ mit allen Einträgen löschen?`, "Löschen")) {
      const ids = listItems(l.id).map(y => y.id);
      if (ids.length) await run(T("dates").delete().in("id", ids));
      if (await run(T("dates").delete().eq("id", l.id))) location.hash = "listen";
    }
  }
  else if (act === "celprev") { showCelebration(b.dataset.kind); }
  else if (act === "previewsurprise") { showHologram(($("#sp-text") || {}).value || "", myName()); }
  else if (act === "sendsurprise") {
    const other = otherPerson(); if (!other) return;
    const text = (($("#sp-text") || {}).value || "").trim();
    b.disabled = true;
    const data = { kind: "surprise", type: "hibiskus", to: other, from: S.me, text, seen: false, at: Date.now() };
    if (await run(T("dates").insert({ id: uid("x"), data }))) { const inp = $("#sp-text"); if (inp) inp.value = ""; toast("Abgeschickt! " + personName(other) + " sieht es beim nächsten Öffnen."); }
    b.disabled = false;
  }
  else if (act === "rate" && d) {
    const k = b.dataset.k, n = +b.dataset.n, r = JSON.parse(JSON.stringify(d.ratings || {})), mine = r[S.me] || {};
    mine[k] = mine[k] === n ? 0 : n; r[S.me] = mine; d.ratings = r; render();
    await saveDateData(d, { ratings: r });
  }
  else if (act === "ratecat") { S.rateCat = b.dataset.k; render(); }
  else if (act === "effortdir") { S.effortDir = b.dataset.v; render(); }
  else if (act === "testpush") {
    b.disabled = true; S.testResult = { ok: true, text: "Wird gesendet …" }; render();
    try {
      const { data, error } = await sb.functions.invoke("notify", { body: { title: "Test von A+N", body: "Wenn du das liest, funktionieren die Mitteilungen.", url: "#einstellungen", type: "test" } });
      if (error) {
        let msg = error.message || "Unbekannter Fehler";
        try { const j = await error.context.json(); msg = (j.error || msg) + (j.step ? " (Schritt: " + j.step + ")" : ""); } catch (e2) {}
        S.testResult = { ok: false, text: "Fehler: " + msg };
      } else if (data && data.devices === 0) {
        S.testResult = { ok: false, text: "Für dieses Konto ist kein iPhone für Mitteilungen angemeldet. Tipp auf „Mitteilungen aktivieren“ bzw. schließe die App und aktiviere sie neu." };
      } else if (data && data.failed && data.failed.length) {
        S.testResult = { ok: false, text: `Gesendet: ${data.sent} von ${data.devices}. Fehler: ${data.failed.join(" | ")}` };
      } else S.testResult = { ok: true, text: `Gesendet an ${data ? data.sent : "?"} Gerät(e). Die Mitteilung sollte gleich kommen.` };
    } catch (e) { S.testResult = { ok: false, text: "Fehler: " + (e.message || e) }; }
    render();
  }
  else if (act === "nudge") {
    b.disabled = true; heartBurst(b);
    if (await run(T("nudges").insert({ id: uid("n") }))) { S.nudges.unshift({ id: "local", by: S.me, at: Date.now() }); notify(myName() + " denkt an dich", "Einfach so.", "#", "nudge"); render(); }
    else b.disabled = false;
  }
  else if (act === "pref") {
    const k = b.dataset.k, base = S.prefs || { eve: true, hour: true, events: true, qday: true, nudge: true };
    const next = { eve: base.eve !== false, hour: base.hour !== false, events: base.events !== false, qday: base.qday !== false, nudge: base.nudge !== false, user_id: S.me };
    next[k] = !next[k]; S.prefs = next; render();
    await run(T("prefs").upsert(next));
  }
  else if (act === "recapyear") { S.recapIdx = +b.dataset.i; render(); }
  else if (act === "mapfocus") { if (mapObj) { mapObj.setView([+b.dataset.lat, +b.dataset.lng], 11); window.scrollTo({ top: 0, behavior: "smooth" }); } }
  else if (act === "calday") { S.calDay = b.dataset.day; render(); }
  else if (act === "calprev" || act === "calnext") {
    const [cy, cm] = S.calMonth.split("-").map(Number), nd = new Date(cy, cm - 1 + (act === "calnext" ? 1 : -1), 1);
    S.calMonth = nd.getFullYear() + "-" + pad(nd.getMonth() + 1); render();
  }
  else if (act === "newevent") { S.prefillDate = S.calDay; location.hash = "neuer-termin"; }
  else if (act === "delevent") {
    const ev = S.events.find(x => x.id === S.route.id);
    if (ev && await confirmBox("Diesen Termin löschen?", "Löschen")) { if (await run(T("dates").delete().eq("id", ev.id))) location.hash = "kalender"; }
  }
  else if (act === "enablepush") enablePush(b);
  else if (act === "backlogin") { S.phase = "login"; render(true); }
  else if (act === "setup") { S.setup = true; renderSetup(); }
  else if (act === "closesetup") { S.setup = false; closeLayer(); }
  else if (act === "rsvp" && d) {
    b.disabled = true;
    if (await saveDateData(d, { rsvp: { status: b.dataset.v, by: S.me, at: Date.now(), proposal: "" } }))
      notify(myName() + (b.dataset.v === "yes" ? " hat zugesagt" : " hat abgesagt"), fmtLong(d.date) + (d.title ? " · " + d.title : ""), "#d-" + d.id);
  }
  else if (act === "propose" && d) {
    const inp = document.getElementById("prop-" + d.id), v = inp.value.trim(); if (!v) { inp.focus(); return; }
    if (await saveDateData(d, { rsvp: { status: "propose", by: S.me, at: Date.now(), proposal: v } })) {
      inp.value = ""; notify(myName() + " schlägt etwas anderes vor", v, "#d-" + d.id);
    }
  }
  else if (act === "comment" && d) {
    const inp = document.getElementById("cmt-" + d.id), v = inp.value.trim(); if (!v) { inp.focus(); return; }
    b.disabled = true;
    if (await run(T("comments").insert({ id: uid("c"), date_id: d.id, body: v }))) { inp.value = ""; notify(myName(), v, "#d-" + d.id); }
    b.disabled = false;
  }
  else if (act === "savememo" && d) {
    const v = document.getElementById("memo-" + d.id).value;
    if (v !== (d.memo || "")) await saveDateData(d, { memo: v }).then(ok => ok && toast("Notiz gespeichert"));
  }
  else if (act === "deldate" && d) {
    if (await confirmBox("Dieses Date mit allen Fotos und Nachrichten löschen?", "Löschen")) {
      const paths = S.photos.filter(p => p.dateId === d.id).map(p => p.path);
      if (paths.length) await sb.storage.from("photos").remove(paths);
      if (await run(T("dates").delete().eq("id", d.id))) location.hash = "";
    }
  }
  else if (act === "delphoto") {
    const p = S.photos.find(x => x.id === b.dataset.id);
    if (p && await confirmBox("Foto endgültig löschen?", "Löschen")) {
      await sb.storage.from("photos").remove([p.path]);
      await run(T("photos").delete().eq("id", p.id));
    }
  }
  else if (act === "zoom") openGallery(b);
  else if (act === "addstop") { readForm(); S.draft.stops.push(blankStop(S.draft.stops.length)); render(true); }
  else if (act === "rmstop") { readForm(); S.draft.stops.splice(+b.dataset.i, 1); render(true); }
  else if (act === "up" || act === "down") {
    readForm(); const i = +b.dataset.i, j = act === "up" ? i - 1 : i + 1, a = S.draft.stops;
    if (j >= 0 && j < a.length) { [a[i], a[j]] = [a[j], a[i]]; render(true); }
  }
  else if (act === "toggleidea") { const i = S.ideas.find(x => x.id === b.dataset.id); if (i) await run(T("ideas").update({ done: !i.done }).eq("id", i.id)); }
  else if (act === "delidea") { const i = S.ideas.find(x => x.id === b.dataset.id); if (i && await confirmBox("Idee löschen?", "Löschen")) await run(T("ideas").delete().eq("id", i.id)); }
  else if (act === "approveidea") {
    const i = S.ideas.find(x => x.id === b.dataset.id); if (!i) return;
    b.disabled = true;
    if (await run(T("ideas").update({ approved_by: S.me, approved_at: new Date().toISOString() }).eq("id", i.id))) {
      i.approved = true; i.approvedBy = S.me; render(); toast("Super! Die Idee ist jetzt offen zum Planen.");
      notify(myName() + " wär dabei!", i.text + " · Jetzt planen?", "#ideen");
    } else b.disabled = false;
  }
  else if (act === "planidea") { const i = S.ideas.find(x => x.id === b.dataset.id); S.planIdeaId = i ? i.id : null; S.prefillTitle = i ? i.text : ""; location.hash = "neu"; }
});

document.addEventListener("change", async e => {
  const el = e.target;
  if (el.id === "upload" && el.files && el.files.length) {
    const files = [...el.files], dateId = el.dataset.date; el.value = "";
    toast(files.length === 1 ? "Foto wird hochgeladen …" : files.length + " Fotos werden hochgeladen …");
    let ok = 0;
    for (const f of files) {
      const path = dateId + "/" + uid("p") + ".jpg";
      const blob = await shrink(f);
      const { error } = await sb.storage.from("photos").upload(path, blob, { contentType: blob.type || "image/jpeg" });
      if (error) { console.error(error); toast("Ein Foto konnte nicht hochgeladen werden: " + error.message); continue; }
      if (await run(T("photos").insert({ id: uid("p"), date_id: dateId, path }))) ok++;
    }
    if (ok) notify(myName() + (ok === 1 ? " hat ein Foto hochgeladen" : " hat " + ok + " Fotos hochgeladen"), "", "#d-" + dateId);
  }
});

document.addEventListener("submit", async e => {
  e.preventDefault();
  const f = e.target, btn = f.querySelector("[type=submit]");
  if (f.id === "loginform") {
    const email = $("#lg-mail").value.trim().toLowerCase(), password = $("#lg-pw").value;
    if (!email || password.length < 8) { toast("Bitte E-Mail und ein Passwort mit mindestens 8 Zeichen eingeben."); return; }
    const mode = (e.submitter && e.submitter.dataset.mode) || "login";
    f.querySelectorAll("button").forEach(x => x.disabled = true);
    const res = mode === "signup" ? await sb.auth.signUp({ email, password }) : await sb.auth.signInWithPassword({ email, password });
    f.querySelectorAll("button").forEach(x => x.disabled = false);
    S.email = email;
    if (res.error) {
      const m = res.error.message || "";
      if (/already registered|already exists/i.test(m)) toast("Für diese E-Mail gibt es schon ein Konto. Tippe auf „Anmelden“.");
      else if (/invalid login/i.test(m)) toast("E-Mail oder Passwort stimmt nicht.");
      else if (/not confirmed/i.test(m)) toast("In Supabase ist „Confirm email“ noch an. Bitte ausschalten (siehe Anleitung).");
      else toast("Hat nicht geklappt: " + m);
      return;
    }
    if (!res.data.session) { toast("Konto angelegt, aber in Supabase ist „Confirm email“ noch an. Bitte ausschalten und dann anmelden."); return; }
    await afterLogin(res.data.session);
  }
  if (f.id === "setupform") {
    const name = $("#su-name").value.trim(); if (!name) { $("#su-name").focus(); return; }
    const initial = ($("#su-ini").value.trim() || name.charAt(0)).toUpperCase();
    if (await run(T("people").upsert({ id: S.me, name, initial }))) { S.setup = false; S.people[S.me] = { name, initial }; closeLayer(); render(); }
  }
  if (f.id === "editform") {
    readForm(); const d = S.draft;
    if (!d.date) { toast("Bitte ein Datum wählen."); $("#e-date").focus(); return; }
    btn.disabled = true;
    const id = d.id || uid("d");
    const orig = S.dates.find(x => x.id === id);
    const city = (d.city || "").trim();
    let lat = orig && orig.city === city ? orig.lat : null, lng = orig && orig.city === city ? orig.lng : null;
    if (city && lat == null) { const g = await geocode(city); if (g) { lat = g.lat; lng = g.lng; } }
    const data = { title: (d.title || "").trim(), date: d.date, city, lat, lng, forName: (d.forName || "").trim(), fromName: (d.fromName || "").trim(),
      stops: d.stops.map(s => ({ id: s.id || uid("s"), time: s.time, cat: s.cat, name: s.name.trim(), note: s.note.trim(), place: s.place.trim(), walk: (s.walk || "").trim() })),
      rsvp: (orig && orig.rsvp) || { status: "open", by: "", at: 0, proposal: "" }, memo: (orig && orig.memo) || "", ratings: (orig && orig.ratings) || {} };
    if (await run(T("dates").upsert({ id, data }))) {
      const what = (data.title ? data.title + " · " : "") + fmtLong(data.date);
      if (orig) notify(myName() + " hat ein Date geändert", what, "#d-" + id);
      else notify(myName() + " hat dich zu einem Date eingeladen", what, "#d-" + id);
      if (!orig && S.planIdeaId) { const pid = S.planIdeaId; S.planIdeaId = null; await run(T("ideas").update({ date_id: id }).eq("id", pid)); }
      location.hash = "d-" + id;
    }
    else btn.disabled = false;
  }
  if (f.id === "eventform") {
    const e = S.edraft;
    document.querySelectorAll("#eventform [data-e]").forEach(el => { e[el.dataset.e] = el.value; });
    if (!e.title.trim()) { toast("Bitte eintragen, was ansteht."); $("#ev-title").focus(); return; }
    if (!e.date) { toast("Bitte ein Datum wählen."); $("#ev-date").focus(); return; }
    btn.disabled = true;
    const id = e.id || uid("e"), orig = S.events.find(x => x.id === id), city = (e.city || "").trim();
    let lat = orig && orig.city === city ? orig.lat : null, lng = orig && orig.city === city ? orig.lng : null;
    if (city && lat == null) { const g = await geocode(city); if (g) { lat = g.lat; lng = g.lng; } }
    const data = { kind: "event", type: e.type || "termin", title: e.title.trim(), date: e.date, endDate: e.endDate && e.endDate > e.date ? e.endDate : "",
      time: e.time || "", timeEnd: e.time ? (e.timeEnd || "") : "", city, lat, lng, place: (e.place || "").trim(), note: (e.note || "").trim() };
    if (await run(T("dates").upsert({ id, data }))) {
      notify(myName() + (orig ? " hat einen Termin geändert" : " hat einen Termin eingetragen"), data.title + " · " + fmtLong(data.date), "#t-" + id);
      S.calDay = data.date; S.calMonth = data.date.slice(0, 7);
      location.hash = "t-" + id;
    } else btn.disabled = false;
  }
  if (f.id === "qform") {
    const v = $("#q-ans").value.trim(); if (!v) { $("#q-ans").focus(); return; }
    btn.disabled = true; const t = todayStr();
    if (await run(T("answers").upsert({ id: t + "_" + S.me, qdate: t, body: v }))) {
      S.answers = S.answers.filter(a => !(a.date === t && a.by === S.me)).concat([{ id: t + "_" + S.me, date: t, by: S.me, text: v, at: Date.now() }]);
      notify(myName() + " hat die Frage des Tages beantwortet", "Antworte auch, dann sehen wir beide Antworten.", "#", "qday"); render();
    } else btn.disabled = false;
  }
  if (f.id === "addqform") {
    const v = $("#newq").value.trim(); if (!v) { $("#newq").focus(); return; }
    const d = nextFreeQuestionDate();
    if (await run(T("questions").insert({ id: uid("q"), body: v, for_date: d }))) { $("#newq").value = ""; toast("Deine Frage kommt am " + fmtShort(d) + " dran."); }
  }
  if (f.id === "missionform") {
    const other = otherPerson(); if (!other) { toast("Die andere Person ist noch nicht angemeldet."); return; }
    const title = $("#mi-title").value.trim().slice(0, 60); if (!title) { $("#mi-title").focus(); return; }
    const desc = $("#mi-desc").value.trim().slice(0, 200), place = $("#mi-place").value.trim().slice(0, 120);
    const btn = f.querySelector('button[type="submit"]'); if (btn) { btn.disabled = true; btn.textContent = "Wird verschickt …"; }
    const geo = place && !/^https?:/i.test(place) ? await geocodePlace(place) : null;
    const id = uid("m"), data = { kind: "mission", title, desc, place, lat: geo ? geo.lat : null, lng: geo ? geo.lng : null, from: S.me, to: other, at: Date.now(), done: false, seen: false };
    if (await run(T("dates").insert({ id, data }))) { notify("Neue Mission von " + myName(), title + (desc ? " · " + desc : ""), "#m-" + id); location.hash = "missionen"; }
    else if (btn) { btn.disabled = false; btn.textContent = "Mission verschicken"; }
  }
  if (f.id === "listform") {
    const t = $("#list-title"), v = t.value.trim().slice(0, 60); if (!v) { t.focus(); return; }
    const id = uid("l");
    if (await run(T("dates").insert({ id, data: { kind: "list", title: v, by: S.me, at: Date.now() } }))) { t.value = ""; notify("Neue Liste von " + myName(), v, "#liste-" + id); location.hash = "liste-" + id; }
  }
  if (f.id === "litemform") {
    const l = (S.lists || []).find(y => y.id === S.route.id); if (!l) return;
    const t = $("#litem-text"), v = t.value.trim().slice(0, 200); if (!v) { t.focus(); return; }
    const data = { kind: "litem", listId: l.id, text: v, done: false, by: S.me, at: Date.now() }, id = uid("li");
    S.litems = (S.litems || []).concat([{ ...data, id, createdBy: S.me }]); t.value = ""; render(); const t2 = $("#litem-text"); if (t2) t2.focus();
    if (await run(T("dates").insert({ id, data }))) notify(myName() + " · " + l.title, v, "#liste-" + l.id);
  }
  if (f.id === "ideaform") {
    const t = $("#idea-text"), v = t.value.trim(); if (!v) { t.focus(); return; }
    if (await run(T("ideas").insert({ id: uid("i"), body: v, tag: $("#idea-tag").value }))) { t.value = ""; t.focus(); notify("Neue Idee von " + myName(), v, "#ideen"); }
  }
});

/* ---------- push ---------- */
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
const standalone = window.navigator.standalone === true || (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches);
const pushSupported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window && !!CFG.VAPID_PUBLIC_KEY;
let swReg = null;
function b64ToU8(b) { const p = "=".repeat((4 - b.length % 4) % 4); const r = atob((b + p).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(r, c => c.charCodeAt(0)); }
async function initPush() {
  if (!pushSupported) { S.push = isIOS && !standalone ? "needhome" : "unsupported"; return; }
  try {
    swReg = await navigator.serviceWorker.register("sw.js");
    if (Notification.permission === "denied") { S.push = "denied"; return; }
    const sub = await swReg.pushManager.getSubscription();
    if (sub && Notification.permission === "granted") {
      S.push = "on";
      await sb.from("push_subscriptions").upsert({ endpoint: sub.endpoint, sub: sub.toJSON() });
    } else S.push = "off";
  } catch (e) { console.error(e); S.push = "unsupported"; }
}
async function enablePush(btn) {
  btn.disabled = true;
  try {
    const perm = await Notification.requestPermission();
    if (perm !== "granted") { S.push = perm === "denied" ? "denied" : "off"; render(); return; }
    const reg = swReg || await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(CFG.VAPID_PUBLIC_KEY) });
    const { error } = await sb.from("push_subscriptions").upsert({ endpoint: sub.endpoint, sub: sub.toJSON() });
    if (error) throw error;
    S.push = "on"; toast("Mitteilungen sind an.");
  } catch (e) { console.error(e); toast("Mitteilungen konnten nicht aktiviert werden: " + (e.message || e)); }
  btn.disabled = false; render();
}
function pushPanel() {
  if (S.push === "off") return `<div class="panel" style="margin:0 0 16px"><h2 style="font-size:19px">Mitteilungen</h2><p class="muted" style="margin:4px 0 12px">Bekomm Bescheid, wenn ein neues Date, eine Zusage oder eine Nachricht kommt.</p><button class="btn primary" type="button" data-act="enablepush">Mitteilungen aktivieren</button></div>`;
  if (S.push === "denied") return `<div class="banner">Mitteilungen sind blockiert. Erlauben kannst du sie in den iPhone-Einstellungen unter Mitteilungen → A+N.</div>`;
  if (S.push === "needhome") return `<div class="banner">Für Mitteilungen: In Safari auf Teilen → „Zum Home-Bildschirm“ tippen und die App über das A+N-Icon öffnen.</div>`;
  return "";
}
function myName() { return (S.people[S.me] && S.people[S.me].name) || "Jemand"; }
function notify(title, body, url, type) {
  if (!sb) return;
  sb.functions.invoke("notify", { body: { title, body, url, type: type || "" } }).catch(e => console.error(e));
}

function heartBurst(btn) {
  const r = btn.getBoundingClientRect();
  for (let i = 0; i < 8; i++) {
    const h = document.createElement("div"); h.className = "fly"; h.innerHTML = I.heartfill;
    h.style.left = (r.left + r.width / 2 - 10 + (Math.random() * 40 - 20)) + "px"; h.style.top = (r.top + r.height / 2 - 10) + "px";
    h.style.setProperty("--dx", (Math.random() * 80 - 40).toFixed(0) + "px"); h.style.animationDelay = (i * 70) + "ms";
    document.body.appendChild(h); setTimeout(() => h.remove(), 1600);
  }
  btn.classList.remove("pop"); void btn.offsetWidth; btn.classList.add("pop");
}

/* ---------- surprise: hibiscus hologram ---------- */
function hibiscus(n, c1, c2) {
  const petals = [0, 72, 144, 216, 288].map(r => `<path transform="rotate(${r} 50 50)" d="M50 50 C36 40 26 18 36 8 C42 2 46 8 50 4 C54 8 58 2 64 8 C74 18 64 40 50 50Z" fill="url(#hp${n})" stroke="${c2}" stroke-width=".8"/>`).join("");
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="hp${n}" cx="50%" cy="85%" r="90%"><stop offset="0" stop-color="#7A0A2A"/><stop offset=".35" stop-color="${c2}"/><stop offset="1" stop-color="${c1}"/></radialGradient></defs>
    ${petals}<circle cx="50" cy="50" r="7" fill="#7A0A2A"/><path d="M50 50 C52 40 58 32 62 24" stroke="#F6C9D6" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    ${[[62, 24], [65, 21], [60, 20], [66, 26], [63, 18]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8" fill="#FFD54F"/>`).join("")}</svg>`;
}
function showHologram(text, fromName, onClose) {
  if ($("#holo")) return;
  const cols = [["#FF6FA3", "#E0245E"], ["#FF9EC4", "#D81B60"], ["#FFB199", "#F0465E"], ["#F48FB1", "#C2185B"]];
  let flowers = "";
  for (let i = 0; i < 9; i++) {
    const [a, b] = cols[i % cols.length], size = 46 + (i * 37) % 50, left = 8 + (i * 29) % 84, delay = (i * 0.45).toFixed(2), dur = (6 + (i * 13) % 5).toFixed(1);
    flowers += `<div class="hflower" style="left:${left}%;width:${size}px;height:${size}px;animation-delay:-${delay}s;animation-duration:${dur}s">${hibiscus(i, a, b)}</div>`;
  }
  const el = document.createElement("div");
  el.id = "holo"; el.className = "holo"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Überraschung");
  el.innerHTML = `<div class="hbeam"></div><div class="hbase"></div><div class="hfield">${flowers}
      <div class="hcenter">${hibiscus(99, "#FF7AAE", "#E0245E")}</div></div>
    <div class="hscan"></div>
    <div class="htext">${text ? `<div class="hmsg">${esc(text)}</div>` : `<div class="hmsg">Für dich</div>`}<div class="hhint">Antippen zum Schließen</div></div>`;
  document.body.appendChild(el);
  const close = () => { el.classList.add("out"); setTimeout(() => el.remove(), 600); if (onClose) onClose(); };
  el.addEventListener("click", close);
}
function checkSurprise() {
  if (S.surpriseShown || !S.me || S.phase !== "app") return;
  if ($("#cel")) { S.afterCel = checkSurprise; return; }
  const sp = (S.surprises || []).filter(x => x.to === S.me && !x.seen).sort((a, b) => (a.at || 0) - (b.at || 0))[0];
  if (!sp) return;
  S.surpriseShown = true;
  setTimeout(() => {
    showHologram(sp.text, personName(sp.from));
    const data = { ...sp, seen: true, seenAt: Date.now() }; delete data.id; delete data.createdBy;
    run(T("dates").update({ data }).eq("id", sp.id));
  }, 700);
}
function surprisePanel() {
  const other = otherPerson(); if (!other) return "";
  const last = (S.surprises || []).filter(x => x.from === S.me).sort((a, b) => (b.at || 0) - (a.at || 0))[0];
  const status = last ? (last.seen ? `Zuletzt geschickt am ${new Date(last.at).toLocaleDateString("de-DE")} · gesehen ${relTime(last.seenAt)}` : `Geschickt am ${new Date(last.at).toLocaleDateString("de-DE")} · wartet, bis ${esc(personName(other))} die App öffnet`) : "";
  return `<section class="panel"><h2 style="font-size:19px">Überraschung für ${esc(personName(other))}</h2>
    <p class="muted" style="margin:0 0 10px">Ein Hologramm mit Hibiskusblüten, das beim nächsten Öffnen der App einmal erscheint.</p>
    <label class="f" for="sp-text">Nachricht <span class="hint">optional</span><input id="sp-text" class="in" maxlength="80" placeholder="z. B. Ich vermisse dich"></label>
    <div class="row" style="margin-top:10px"><button class="btn primary small" type="button" data-act="sendsurprise">Hologramm schicken</button><button class="btn small" type="button" data-act="previewsurprise">Vorschau</button></div>
    ${status ? `<p class="hint" style="margin:10px 0 0">${status}</p>` : ""}</section>
    <section class="panel"><h2 style="font-size:19px">Besondere Tage</h2>
    <p class="muted" style="margin:0 0 10px">Erscheint automatisch beim ersten Öffnen am Jahrestag (30.12.) und an Weihnachten (24.–26.12.).</p>
    <div class="row"><button class="btn small" type="button" data-act="celprev" data-kind="jahrestag">Vorschau Jahrestag</button><button class="btn small" type="button" data-act="celprev" data-kind="weihnachten">Vorschau Weihnachten</button></div></section>`;
}


/* ---------- celebrations: Jahrestag + Weihnachten ---------- */
const ORD = ["", "ersten", "zweiten", "dritten", "vierten", "fünften", "sechsten", "siebten", "achten", "neunten", "zehnten"];
function celKindToday() {
  const t = todayStr(), md = t.slice(5);
  if (md === TOGETHER_SINCE.slice(5) && t > TOGETHER_SINCE) return "jahrestag";
  if (md === "12-24" || md === "12-25" || md === "12-26") return "weihnachten";
  return "";
}
function celTree() {
  const lights = [[50,30],[42,44],[58,46],[36,60],[52,62],[64,58],[30,76],[46,78],[60,80],[70,74],[40,92],[56,94],[26,92],[74,92]];
  const cols = ["#FFD54F", "#FF5252", "#80D8FF", "#FFFFFF", "#FF80AB"];
  return `<svg viewBox="0 0 100 120" aria-hidden="true"><defs><linearGradient id="tg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2E7D4F"/><stop offset="1" stop-color="#0F3D26"/></linearGradient></defs>
    <rect x="45" y="100" width="10" height="14" rx="2" fill="#6D4C2F"/>
    <path d="M50 14 L70 44 L62 44 L78 68 L68 68 L86 100 L14 100 L32 68 L22 68 L38 44 L30 44 Z" fill="url(#tg)"/>
    <path d="M36 52 Q50 60 64 50 M28 76 Q50 88 72 74" stroke="#FFD54F" stroke-width="1.4" fill="none" opacity=".8"/>
    ${lights.map(([x, y], i) => `<circle class="tlite" cx="${x}" cy="${y}" r="2.6" fill="${cols[i % cols.length]}" style="animation-delay:${(i * 0.37 % 2).toFixed(2)}s"/>`).join("")}
    <path class="tstar" d="M50 2 L53.5 10.5 L62 11 L55.5 16.5 L57.5 25 L50 20.5 L42.5 25 L44.5 16.5 L38 11 L46.5 10.5 Z" fill="#FFE082"/></svg>`;
}
function showCelebration(kind, onClose) {
  if ($("#cel")) return;
  const el = document.createElement("div");
  el.id = "cel"; el.className = "cel " + kind; el.setAttribute("role", "dialog");
  let fx = "", body = "";
  if (kind === "jahrestag") {
    const n = new Date().getFullYear() - parseInt(TOGETHER_SINCE.slice(0, 4), 10) || 1;
    const ord = ORD[n] || n + ".";
    for (let i = 0; i < 6; i++) {
      let sp = ""; for (let k = 0; k < 14; k++) sp += `<i style="--r:${k * 360 / 14}deg"></i>`;
      fx += `<div class="burst" style="left:${12 + (i * 31) % 76}%;top:${8 + (i * 17) % 34}%;animation-delay:${(i * 0.55).toFixed(2)}s;--c:${["#FFD54F", "#FF80AB", "#FFFFFF", "#FFB74D"][i % 4]}">${sp}</div>`;
    }
    for (let i = 0; i < 16; i++) fx += `<div class="cheart" style="left:${(i * 23) % 96}%;font-size:${14 + (i * 7) % 20}px;animation-delay:-${(i * 0.6).toFixed(1)}s;animation-duration:${(6 + (i * 5) % 5)}s">&#10084;</div>`;
    body = `<div class="cbig"><span>${n}</span></div>
      <div class="ctitle">Alles Gute zu unserem ${ord} Jahrestag</div>
      <div class="cmsg">Danke, dass ich so eine tolle Zeit mit dem einfühlsamsten, schlausten, wunderschönsten Menschen verbringen durfte! Ich kann es kaum abwarten, mein ganzes Leben mit dir zu verbringen.</div>`;
  } else {
    for (let i = 0; i < 46; i++) fx += `<div class="csnow" style="left:${(i * 37) % 100}%;width:${3 + i % 5}px;height:${3 + i % 5}px;animation-delay:-${(i * 0.41 % 9).toFixed(2)}s;animation-duration:${(7 + i % 6)}s"></div>`;
    body = `<div class="ctree">${celTree()}</div>
      <div class="ctitle">Frohe Weihnachten!</div>
      <div class="cmsg big">Ich liebe dich über alles</div>`;
  }
  el.innerHTML = `<div class="cfx">${fx}</div><div class="cbody">${body}<div class="hhint">Antippen zum Schließen</div></div>`;
  document.body.appendChild(el);
  const close = () => {
    el.classList.add("out");
    setTimeout(() => { el.remove(); if (S.afterCel) { const f = S.afterCel; S.afterCel = null; f(); } }, 600);
    if (onClose) onClose();
  };
  el.addEventListener("click", close);
}
function checkCelebration() {
  if (S.celChecked) return; S.celChecked = true;
  const kind = celKindToday(); if (!kind) return;
  const key = "an-cel-" + todayStr();
  try { if (localStorage.getItem(key)) return; } catch (e) {}
  setTimeout(() => { showCelebration(kind); try { localStorage.setItem(key, "1"); } catch (e) {} }, 500);
}

/* ---------- auto update ---------- */
async function checkUpdate() {
  try {
    const r = await fetch("version.json?t=" + Date.now(), { cache: "no-store" });
    const v = (await r.json()).v;
    if (v > APP_VERSION) {
      let tried = null; try { tried = sessionStorage.getItem("an-upd"); } catch (e) {}
      if (tried === String(v)) return;
      try { sessionStorage.setItem("an-upd", String(v)); } catch (e) {}
      location.replace("./?v=" + v + location.hash);
    }
  } catch (e) {}
}
checkUpdate();
document.addEventListener("visibilitychange", () => { if (!document.hidden) checkUpdate(); });

/* ---------- boot ---------- */
let subscribed = false;
async function afterLogin(session) {
  S.me = session.user.id; S.email = session.user.email || S.email;
  const { data, error } = await sb.rpc("is_member");
  if (error) { S.phase = "error"; S.err = "Die Datenbank antwortet nicht. Ist setup.sql ausgeführt und das Supabase-Projekt aktiv (nicht pausiert)? " + (error.message || ""); render(true); return; }
  if (!data) { S.phase = "notmember"; render(true); return; }
  S.phase = "app"; S.route = readRoute(); if (S.route.name === "edit") startDraft(S.route.id);
  render(true);
  checkCelebration();
  if (!subscribed) {
    subscribed = true; subscribe();
    loadHomeWeather(); setInterval(loadHomeWeather, 30 * 60000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) loadHomeWeather(); });
  }
  await loadAll();
  await initPush(); render();
}
async function boot() {
  S.phase = "boot"; render(true);
  if (!sb) { S.phase = "noconfig"; render(true); return; }
  try {
    const { data } = await sb.auth.getSession();
    if (!data.session) { S.phase = "login"; render(true); return; }
    await afterLogin(data.session);
  } catch (e) { S.phase = "error"; S.err = "Keine Verbindung. Prüfe dein Internet."; render(true); }
}
boot();
