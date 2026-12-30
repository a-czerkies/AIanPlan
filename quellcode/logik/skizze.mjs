// Der Inhalt einer Skizze: { formen: [{ art, punkte, rot, text, farbe }] }. Reine Rechnung, gezeichnet wird woanders.
// farbe ist freiwillig und steht nur bei Blau, Grün und Orange. Rot steht wie früher in „rot“, damit ältere Versionen es zeigen.
import { T, jeSprache } from './sprache.mjs';
export const SKIZZE_BREITE = 1100;
export const SKIZZE_HOEHE = 320;
export const SKIZZE_SCHRIFT = 19;
export const SKIZZE_ZEILE = 25;
export const SKIZZENFARBEN = jeSprache(() => ({ schwarz: T('schwarz'), rot: T('rot'), blau: T('blau'), gruen: T('gruen'), orange: T('orange') }));
// Auf dem weißen Grund des ausgegebenen Bilds
export const BILDFARBEN = { schwarz: '#0f1a17', rot: '#c0222b', blau: '#0b4f9e', gruen: '#1a6e3c', orange: '#b35600' };

// Ein Pfeil ist eine Linie mit „spitze“: true. Seine Spitze sitzt am zweiten Punkt. Ältere Versionen zeigen ihn als Linie und behalten „spitze“ beim Speichern.
export const istPfeil = (f) => f.art === 'linie' && f.spitze === true;
// Ein Winkelpfeil ist ein Pfeil mit „winkel“: true. Er merkt sich nur seine beiden Enden, der Weg dazwischen wird jedes Mal neu gesucht.
export const istWinkel = (f) => istPfeil(f) && f.winkel === true;
export const artName = (f) => (istWinkel(f) ? 'Winkelpfeil' : istPfeil(f) ? 'Pfeil' : { stift: T('strich'), linie: 'Linie', rechteck: 'Rechteck', text: T('text') }[f.art]);

// Die beiden Enden der Spitze. Bei kurzen Pfeilen wird sie kleiner, bleibt aber erkennbar.
export function spitzeVon(f) {
  const [[ax, ay], [bx, by]] = istWinkel(f) ? linienVon(f).slice(-2) : f.punkte;
  const lang = Math.hypot(bx - ax, by - ay) || 1;
  const l = Math.max(9, Math.min(18, lang * 0.45));
  const w = Math.atan2(by - ay, bx - ax);
  return [w + 2.6, w - 2.6].map((r) => [bx + l * Math.cos(r), by + l * Math.sin(r)]);
}

export const farbeVon = (f) => (typeof f.farbe === 'string' && Object.hasOwn(SKIZZENFARBEN, f.farbe) ? f.farbe : f.rot ? 'rot' : 'schwarz');

export function mitFarbe(f, farbe) {
  const { farbe: alt, ...rest } = f;
  return { ...rest, rot: farbe === 'rot', ...(farbe === 'rot' || farbe === 'schwarz' ? {} : { farbe }) };
}

export const zeilenVon = (f) => f.text.split(/\r\n?|\n/);

// Was in der Skizze geschrieben steht, für den Text an die KI. Ohne Beschriftung leer.
export function skizzenworte(formen) {
  return formen.filter((f) => f.art === 'text' && f.text.trim()).map((f) => {
    const farbe = farbeVon(f);
    return T('zeichen-6', zeilenVon(f).map((z) => z.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' / '), farbe === 'schwarz' ? '' : ' (' + SKIZZENFARBEN[farbe].toLowerCase() + ')');
  }).join(', ');
}

const istPunkt = (p) => Array.isArray(p) && p.length === 2 && p.every((z) => typeof z === 'number' && Number.isFinite(z) && Math.abs(z) < 10000);
const ANZAHL = { stift: (n) => n >= 1, linie: (n) => n === 2, rechteck: (n) => n === 2, text: (n) => n === 1 };

export function istForm(f) {
  return !!f && typeof f === 'object' && Object.hasOwn(ANZAHL, f.art) && Array.isArray(f.punkte) && ANZAHL[f.art](f.punkte.length) && f.punkte.every(istPunkt) && (f.art !== 'text' || typeof f.text === 'string');
}

export const istSkizze = (inhalt) => !!inhalt && typeof inhalt === 'object' && Array.isArray(inhalt.formen) && inhalt.formen.every(istForm);

// Was sich zeichnen lässt. Beschädigte Teile fallen nur in der Anzeige weg.
export function formenVon(inhalt) {
  return rechneWinkel(inhalt && Array.isArray(inhalt.formen) ? inhalt.formen.filter(istForm) : []);
}

// Lässt Punkte weg, die fast aufeinander liegen, und rundet.
export function glaetteStrich(punkte) {
  const aus = [];
  for (const [x, y] of punkte) {
    const p = [Math.round(x), Math.round(y)];
    const l = aus[aus.length - 1];
    if (!l || Math.hypot(p[0] - l[0], p[1] - l[1]) >= 2) aus.push(p);
  }
  return aus;
}

const textBreite = (t) => [...t].length * SKIZZE_SCHRIFT * 0.62;

// breite misst einen Text. Ohne Browser wird sie geschätzt.
export function rahmenVon(f, breite = textBreite) {
  if (f.art === 'text') {
    const [x, y] = f.punkte[0];
    const zeilen = zeilenVon(f);
    const b = Math.max(...zeilen.map((z) => breite(z)));
    const links = f.mitte ? x - b / 2 : x;
    return [links, y - SKIZZE_SCHRIFT, links + b, y + 6 + (zeilen.length - 1) * SKIZZE_ZEILE];
  }
  const alle = istPfeil(f) ? [...linienVon(f), ...spitzeVon(f)] : f.punkte;
  const xs = alle.map((p) => p[0]);
  const ys = alle.map((p) => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

// Der Ausschnitt für das ausgegebene Bild, mit Rand
export function ausschnitt(formen, rand = 24, breite = textBreite) {
  const r = formen.map((f) => rahmenVon(f, breite));
  const x = Math.min(...r.map((q) => q[0])) - rand;
  const y = Math.min(...r.map((q) => q[1])) - rand;
  return { x, y, breite: Math.max(...r.map((q) => q[2])) + rand - x, hoehe: Math.max(...r.map((q) => q[3])) + rand - y };
}

const abstand = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

function naechsterAuf([x, y], [ax, ay], [bx, by]) {
  const l = (bx - ax) ** 2 + (by - ay) ** 2;
  const t = l ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l)) : 0;
  return [ax + t * (bx - ax), ay + t * (by - ay)];
}
const abstandZurStrecke = (p, a, b) => abstand(p, naechsterAuf(p, a, b));

export function eckenVon(f) {
  const [[ax, ay], [bx, by]] = f.punkte;
  return [[ax, ay], [bx, ay], [bx, by], [ax, by], [ax, ay]];
}

// ---------- Winkelpfeil ----------
// Der gefundene Weg steht nur im Speicher, nie in der Projektdatei.
const winkelwege = new WeakMap();
const STUMMEL = 20;
// Zu welcher Seite ein Ende das Rechteck verlässt: [x, y] mit -1, 0 oder 1
function seiteVon(formen, f, i) {
  const k = haengtAn(formen, f, i);
  if (k < 0) return null;
  const [l, o, r, u] = umriss(formen[k]);
  const [x, y] = f.punkte[i];
  return [[Math.abs(x - l), [-1, 0]], [Math.abs(x - r), [1, 0]], [Math.abs(y - o), [0, -1]], [Math.abs(y - u), [0, 1]]].sort((a, b) => a[0] - b[0])[0][1];
}
const umriss = (f) => { const [[ax, ay], [bx, by]] = f.punkte; return [Math.min(ax, bx), Math.min(ay, by), Math.max(ax, bx), Math.max(ay, by)]; };

// Sucht den kürzesten Weg aus waagerechten und senkrechten Stücken mit möglichst wenig Ecken, der an den Rechtecken vorbeiführt.
export function winkelweg(formen, f) {
  const [a, b] = f.punkte;
  if (a[0] === b[0] && a[1] === b[1]) return [a, b];
  const seiten = [0, 1].map((i) => seiteVon(formen, f, i));
  const drin = (p) => [Math.max(0, Math.min(SKIZZE_BREITE, p[0])), Math.max(0, Math.min(SKIZZE_HOEHE, p[1]))];
  const raus = [a, b].map((p, i) => (seiten[i] ? drin([p[0] + seiten[i][0] * STUMMEL, p[1] + seiten[i][1] * STUMMEL]) : p));
  const hindernisse = formen.filter((r) => r.art === 'rechteck').map(umriss);
  const eindeutig = (z) => [...new Set(z)].sort((x, y) => x - y);
  // Nur Rechtecke, an denen er hängt, und ihre nahe Umgebung geben Stützlinien. So bleibt die Suche klein.
  const nahe = [0, 1].flatMap((i) => { const k = haengtAn(formen, f, i); return k < 0 ? [] : [umriss(formen[k])]; });
  const andere = hindernisse.filter((r) => r[2] > Math.min(a[0], b[0]) && r[0] < Math.max(a[0], b[0]) && r[3] > Math.min(a[1], b[1]) && r[1] < Math.max(a[1], b[1])).slice(0, 6);
  const um = [...nahe, ...andere];
  const xs = eindeutig([a[0], b[0], raus[0][0], raus[1][0], (raus[0][0] + raus[1][0]) / 2, ...um.flatMap((r) => [r[0] - STUMMEL, r[2] + STUMMEL])].filter((x) => x >= 0 && x <= SKIZZE_BREITE));
  const ys = eindeutig([a[1], b[1], raus[0][1], raus[1][1], (raus[0][1] + raus[1][1]) / 2, ...um.flatMap((r) => [r[1] - STUMMEL, r[3] + STUMMEL])].filter((y) => y >= 0 && y <= SKIZZE_HOEHE));
  // Durch ein Rechteck geht es nur, wenn es gar nicht anders geht. Am Rand entlang ist unschön, aber erlaubt.
  const strafe = ([x1, y1], [x2, y2]) => hindernisse.reduce((s, r) => {
    const [l, o, re, u] = [Math.min(x1, x2), Math.min(y1, y2), Math.max(x1, x2), Math.max(y1, y2)];
    const innen = re > r[0] + 0.1 && l < r[2] - 0.1 && u > r[1] + 0.1 && o < r[3] - 0.1;
    const rand = !innen && re > r[0] - 0.1 && l < r[2] + 0.1 && u > r[1] - 0.1 && o < r[3] + 0.1 && Math.max(re - l, u - o) > 0.1;
    return s + (innen ? 5000 : rand ? 60 : 0);
  }, 0);
  const [sx, sy, zx, zy] = [xs.indexOf(raus[0][0]), ys.indexOf(raus[0][1]), xs.indexOf(raus[1][0]), ys.indexOf(raus[1][1])];
  const richtungen = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const beste = new Map();
  const nr = (x, y, d) => (x * ys.length + y) * 5 + d;
  const start = seiten[0] ? richtungen.findIndex((d) => String(d) === String(seiten[0])) : 4;
  const offen = [{ x: sx, y: sy, d: start, kosten: 0, vor: null }];
  let ziel = null;
  while (offen.length) {
    let k = 0;
    for (let i = 1; i < offen.length; i++) if (offen[i].kosten < offen[k].kosten) k = i;
    const [q] = offen.splice(k, 1);
    if (q.ende) { ziel = q.vor; break; }
    if (beste.has(nr(q.x, q.y, q.d))) continue;
    beste.set(nr(q.x, q.y, q.d), q.kosten);
    if (q.x === zx && q.y === zy) {
      // Das letzte Stück läuft gerade auf das Rechteck zu.
      const soll = seiten[1] ? richtungen.findIndex((d) => d[0] === -seiten[1][0] && d[1] === -seiten[1][1]) : q.d;
      offen.push({ ende: true, vor: q, kosten: q.kosten + (q.d === soll || q.d === 4 ? 0 : 40) + (q.d < 4 && seiten[1] && richtungen[q.d][0] === seiten[1][0] && richtungen[q.d][1] === seiten[1][1] ? 4000 : 0) });
      continue;
    }
    richtungen.forEach(([dx, dy], d) => {
      const [x, y] = [q.x + dx, q.y + dy];
      if (x < 0 || y < 0 || x >= xs.length || y >= ys.length) return;
      if (q.d < 4 && richtungen[q.d][0] === -dx && richtungen[q.d][1] === -dy) return;
      const [von, bis] = [[xs[q.x], ys[q.y]], [xs[x], ys[y]]];
      offen.push({ x, y, d, vor: q, kosten: q.kosten + Math.abs(bis[0] - von[0]) + Math.abs(bis[1] - von[1]) + (q.d === d || q.d === 4 ? 0 : 40) + strafe(von, bis) });
    });
  }
  const weg = [];
  for (let q = ziel; q; q = q.vor) weg.unshift([xs[q.x], ys[q.y]]);
  const alle = [a, ...weg, b];
  // Doppelte Punkte und Punkte mitten auf einem geraden Stück fallen weg.
  const ohneDoppelte = alle.filter((p, i) => !i || String(p) !== String(alle[i - 1]));
  return ohneDoppelte.filter((p, i, l) => !i || i === l.length - 1 || !((l[i - 1][0] === p[0] && p[0] === l[i + 1][0]) || (l[i - 1][1] === p[1] && p[1] === l[i + 1][1])));
}
export function rechneWinkel(formen) {
  for (const f of formen) if (istWinkel(f)) winkelwege.set(f, winkelweg(formen, f));
  return formen;
}
export const linienVon = (f) => (f.art === 'rechteck' ? eckenVon(f) : istWinkel(f) ? winkelwege.get(f) || winkelweg([], f) : f.punkte);

export function trifftForm(f, punkt, radius = 9, breite = textBreite) {
  if (f.art === 'text') {
    const [l, o, r, u] = rahmenVon(f, breite);
    return punkt[0] >= l - 3 && punkt[0] <= r + 3 && punkt[1] >= o - 3 && punkt[1] <= u + 3;
  }
  const p = linienVon(f);
  if (p.length === 1) return abstandZurStrecke(punkt, p[0], p[0]) <= radius;
  return p.slice(1).some((q, i) => abstandZurStrecke(punkt, p[i], q) <= radius) || (istPfeil(f) && spitzeVon(f).some((q) => abstandZurStrecke(punkt, q, f.punkte.at(-1)) <= radius));
}

// Welches Objekt ein Klick meint: das oberste getroffene, sonst das oberste Rechteck, in dem der Punkt liegt. -1 heißt keins.
export function findeForm(formen, punkt, radius = 9, breite = textBreite) {
  const i = formen.findLastIndex((f) => trifftForm(f, punkt, radius, breite));
  if (i >= 0) return i;
  return formen.findLastIndex((f) => { if (f.art !== 'rechteck') return false; const [l, o, r, u] = rahmenVon(f); return punkt[0] >= l && punkt[0] <= r && punkt[1] >= o && punkt[1] <= u; });
}

// ---------- Verschieben und Objektfang ----------

// Zwei Nachkommastellen reichen, damit ein Punkt genau auf einer schrägen Linie sitzt.
const rund = (z) => Math.round(z * 100) / 100;

export const verschiebeForm = (f, dx, dy) => ({ ...f, punkte: f.punkte.map(([x, y]) => [rund(x + dx), rund(y + dy)]) });

// Kürzt den Weg, damit das Objekt auf der Zeichenfläche bleibt. Was schon hinausragt, darf nicht weiter hinaus.
export function begrenzeWeg(f, dx, dy, breite = textBreite) {
  const [l, o, r, u] = rahmenVon(f, breite);
  const klemme = (w, von, bis) => Math.max(Math.min(0, von), Math.min(Math.max(0, bis), w));
  return [klemme(dx, -l, SKIZZE_BREITE - r), klemme(dy, -o, SKIZZE_HOEHE - u)];
}

// Ecken beim Rechteck, sonst Anfang und Ende. Text hat keine.
function festpunkte(f) {
  if (f.art === 'text') return [];
  if (f.art === 'rechteck') return eckenVon(f).slice(0, 4);
  return f.punkte.length === 1 ? [f.punkte[0]] : [f.punkte[0], f.punkte[f.punkte.length - 1]];
}
const strecken = (f) => { const p = f.art === 'text' ? [] : linienVon(f); return p.slice(1).map((q, i) => [p[i], q]); };
const nah = (liste, radius) => liste.filter((x) => x.weit <= radius).sort((a, b) => a.weit - b.weit)[0] || null;

// Sucht zu einem Punkt den nächsten Fangpunkt. Ecken und Endpunkte gehen vor Linien.
// ohne: der Anfang der Linie, die gerade entsteht. Sonst spränge ein kurzes Stück auf ihn zurück.
export function fangePunkt(p, formen, radius, ohne = null) {
  const suche = (punkte) => nah(punkte.filter((q) => !ohne || abstand(q, ohne) > 0.02).map((punkt) => ({ punkt, weit: abstand(p, punkt) })), radius);
  const x = suche(formen.flatMap(festpunkte)) || suche(formen.flatMap(strecken).map(([a, b]) => naechsterAuf(p, a, b)));
  return x && x.punkt.map(rund);
}

// Dasselbe beim Verschieben: f ist das Objekt am alten Platz. Es fängt mit seinen Ecken und Enden, aber auch mit seinen Linien an fremden Ecken.
// Liefert { weg: [dx, dy], punkt } oder null.
export function fangeWeg(f, dx, dy, andere, radius) {
  const neu = verschiebeForm(f, dx, dy);
  const zu = (von, punkt) => ({ punkt: punkt.map(rund), weit: abstand(von, punkt), weg: [rund(dx + punkt[0] - von[0]), rund(dy + punkt[1] - von[1])] });
  const eigene = festpunkte(neu);
  const fremde = andere.flatMap(festpunkte);
  return nah(eigene.flatMap((a) => fremde.map((b) => zu(a, b))), radius)
    || nah([...eigene.flatMap((a) => andere.flatMap(strecken).map(([p, q]) => zu(a, naechsterAuf(a, p, q)))), ...fremde.flatMap((b) => strecken(neu).map(([p, q]) => zu(naechsterAuf(b, p, q), b)))], radius);
}


// ---------- Linien und Pfeile an Rechtecken ----------
// Eine Linie merkt sich je Ende freiwillig, woran es hängt: enden: [{ an, x, y } oder null, …]. „an“ ist die Kennung des Rechtecks,
// x und y sagen, wo am Rand, von 0 an der ersten bis 1 an der zweiten Ecke. Die Punkte stehen trotzdem vollständig in „punkte“.
export const TASTENFANG = 5;
const hatKennung = (f) => f.art === 'rechteck' && typeof f.kennung === 'string' && f.kennung !== '';
const inFlaeche = ([x, y]) => [Math.max(0, Math.min(SKIZZE_BREITE, x)), Math.max(0, Math.min(SKIZZE_HOEHE, y))].map(rund);
const platzAn = (r, { x, y }) => inFlaeche([0, 1].map((k) => r.punkte[0][k] + [x, y][k] * (r.punkte[1][k] - r.punkte[0][k])));
function stelleAn(r, p) {
  const [x, y] = [0, 1].map((k) => { const lang = r.punkte[1][k] - r.punkte[0][k]; return lang ? Math.round(Math.max(0, Math.min(1, (p[k] - r.punkte[0][k]) / lang)) * 1e6) / 1e6 : 0; });
  return { x, y };
}
const amRand = (r, p) => { const e = eckenVon(r); return e.slice(1).map((q, i) => naechsterAuf(p, e[i], q)).sort((a, b) => abstand(p, a) - abstand(p, b))[0]; };

// An welchem Rechteck ein Ende hängt, als Stelle in formen, sonst -1. Es zählt nur, was wirklich dort liegt.
// So bewegt sich nichts, wenn das Rechteck fehlt oder eine Skizze von Hand geändert wurde.
export function haengtAn(formen, f, i) {
  const ende = f.art === 'linie' && Array.isArray(f.enden) ? f.enden[i] : null;
  if (!ende || typeof ende !== 'object' || ![ende.x, ende.y].every((z) => typeof z === 'number' && z >= 0 && z <= 1)) return -1;
  const passend = formen.flatMap((r, k) => (hatKennung(r) && r.kennung === ende.an ? [k] : []));
  return passend.length === 1 && abstand(platzAn(formen[passend[0]], ende), f.punkte[i]) <= 0.05 ? passend[0] : -1;
}

const mitEnden = (f, enden) => { const { enden: weg, ...rest } = f; return enden.some(Boolean) ? { ...rest, enden } : rest; };
export function loeseEnden(f, welche = [0, 1]) {
  return Array.isArray(f.enden) ? mitEnden(f, [0, 1].map((i) => (welche.includes(i) ? null : f.enden[i] || null))) : f;
}

// Verbindet die genannten Enden der Linie mit dem obersten Rechteck, auf dessen Rand sie liegen. Mit radius rasten sie vorher ein.
export function verbindeEnden(formen, stelle, welche, radius = 0.05) {
  let liste = formen;
  for (const i of welche) {
    const f = liste[stelle];
    const k = liste.findLastIndex((r) => r.art === 'rechteck' && abstand(f.punkte[i], amRand(r, f.punkte[i])) <= radius);
    if (k < 0) continue;
    const punkt = inFlaeche(amRand(liste[k], f.punkte[i]));
    let { kennung } = liste[k];
    if (!hatKennung(liste[k]) || liste.some((r, n) => n !== k && r.kennung === kennung)) {
      // Auch was eine Linie nennt, obwohl es das Rechteck nicht mehr gibt, ist vergeben. Sonst hinge sie plötzlich am neuen.
      const vergeben = new Set(liste.flatMap((r) => [r.kennung, ...(Array.isArray(r.enden) ? r.enden.map((e) => e && e.an) : [])]));
      let n = 1;
      while (vergeben.has('r' + n)) n++;
      kennung = 'r' + n;
      liste = liste.with(k, { ...liste[k], kennung });
    }
    const enden = [0, 1].map((n) => (n === i ? { an: kennung, ...stelleAn(liste[k], punkt) } : (Array.isArray(f.enden) && f.enden[n]) || null));
    liste = liste.with(stelle, mitEnden({ ...f, punkte: f.punkte.with(i, punkt) }, enden));
  }
  return liste;
}

export const haengenAn = (formen, stelle) => formen.filter((f) => [0, 1].some((i) => haengtAn(formen, f, i) === stelle));

// Setzt die Form neu ein. Ist sie ein Rechteck, gehen die verbundenen Enden mit und behalten ihre Stelle am Rand.
export function setzeMitLinien(formen, stelle, neu) {
  if (neu.art !== 'rechteck') return formen.with(stelle, neu);
  return formen.map((f, k) => {
    if (k === stelle) return neu;
    const mit = [0, 1].filter((i) => haengtAn(formen, f, i) === stelle);
    return mit.length ? { ...f, punkte: f.punkte.map((p, i) => (mit.includes(i) ? platzAn(neu, f.enden[i]) : p)) } : f;
  });
}

// ---------- Größe ändern mit den Griffen ----------
// Acht Griffe: Ecken und Mitten der Kanten. [-1, 0] heißt linke Kante, [1, 1] die Ecke rechts unten.
export const GRIFFE = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
export const KLEINSTES = 10;
export function griffeVon(f) {
  if (f.art !== 'rechteck') return [];
  const [l, o, r, u] = umriss(f);
  return GRIFFE.map(([x, y]) => ({ griff: [x, y], punkt: [x < 0 ? l : x > 0 ? r : (l + r) / 2, y < 0 ? o : y > 0 ? u : (o + u) / 2] }));
}
// Der nächste Griff innerhalb von radius, sonst null. Ecken gehen vor Kanten.
export function findeGriff(f, punkt, radius) {
  const da = griffeVon(f).map((g) => ({ ...g, weit: abstand(g.punkt, punkt) })).filter((g) => g.weit <= radius);
  return (da.sort((a, b) => a.weit - b.weit || Math.abs(b.griff[0]) + Math.abs(b.griff[1]) - Math.abs(a.griff[0]) - Math.abs(a.griff[1]))[0] || {}).griff || null;
}
// Zieht Ecke oder Kante an den Punkt. Das Rechteck klappt nicht um und bleibt auf der Fläche.
export function zieheGriff(f, griff, punkt) {
  const p = inFlaeche(punkt);
  const punkte = f.punkte.map((q) => [...q]);
  [0, 1].forEach((k) => {
    if (!griff[k]) return;
    const unten = punkte[0][k] <= punkte[1][k] ? 0 : 1;
    const [klein, gross] = [punkte[unten][k], punkte[1 - unten][k]];
    if (griff[k] < 0) punkte[unten][k] = Math.min(p[k], Math.max(0, gross - KLEINSTES));
    else punkte[1 - unten][k] = Math.max(p[k], klein + KLEINSTES);
  });
  return { ...f, punkte };
}

// Nimmt Formen heraus. Eine Linie, die an einem davon hing, bleibt am Platz und ist dort nicht mehr verbunden.
export function ohneFormen(formen, weg) {
  return formen.flatMap((f, k) => {
    if (weg.includes(k)) return [];
    const los = [0, 1].filter((i) => weg.includes(haengtAn(formen, f, i)));
    return [los.length ? loeseEnden(f, los) : f];
  });
}
