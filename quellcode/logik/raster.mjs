// Das Fangraster der Skizze. Gemessen in Punkten der Zeichenfläche, reine Rechnung.
// Es gilt für alle Skizzen und bleibt im Browser. In der Projektdatei steht davon nichts.
import { SKIZZE_BREITE, SKIZZE_HOEHE, eckenVon, rahmenVon } from './skizze.mjs';

export const RASTERSCHRITTE = [1, 5, 10, 20];
const RASTERSTART = { an: true, abstand: 10 };

// Was der Browser gemerkt hat. Fehlt es oder ist es kaputt, gilt der Startwert.
export function deuteRaster(text) {
  try {
    const x = JSON.parse(text);
    return x && typeof x.an === 'boolean' && RASTERSCHRITTE.includes(x.abstand) ? { an: x.an, abstand: x.abstand } : { ...RASTERSTART };
  } catch { return { ...RASTERSTART }; }
}

// Bei 1 und 5 stünden die sichtbaren Punkte zu dicht.
export const punkteAlle = ({ abstand }) => Math.max(10, abstand);
// Der Fang an anderen Formen darf das Raster nicht überdecken. weit: wie weit er ohne Raster greift
export const fangweite = ({ an, abstand }, weit) => (an && abstand >= 10 ? Math.min(weit, abstand / 2) : weit);

const RASTERNULL = 1e-6;
const klemmeZahl = (w, von, bis) => Math.max(von, Math.min(bis, w));
const ersterIn = (von, abstand) => Math.ceil(von / abstand - RASTERNULL) * abstand;
const letzterIn = (bis, abstand) => Math.floor(bis / abstand + RASTERNULL) * abstand;

// Der nächste Rasterplatz zwischen von und bis. Passt dort keiner, gilt der Rand.
export function aufRaster(w, abstand, von, bis) {
  const [a, z] = [ersterIn(von, abstand), letzterIn(bis, abstand)];
  return a > z ? klemmeZahl(w, von, bis) : klemmeZahl(Math.round(w / abstand) * abstand, a, z);
}
export const punktAufRaster = ([x, y], abstand) => [aufRaster(x, abstand, 0, SKIZZE_BREITE), aufRaster(y, abstand, 0, SKIZZE_HOEHE)];

// Welcher Punkt einer Form auf dem Raster liegt: Anfang der Linie, Ankerpunkt des Texts, sonst oben links
export const rasteranker = (f) => (f.art === 'linie' || f.art === 'text' ? f.punkte[0] : rahmenVon(f).slice(0, 2));

// Wo dieser Punkt liegen darf, damit die Form auf der Zeichenfläche bleibt. Was schon hinausragt, darf nicht weiter hinaus.
function spielraum(f, breite) {
  const [l, o, r, u] = rahmenVon(f, breite);
  const [x, y] = rasteranker(f);
  return [[x + Math.min(0, -l), x + Math.max(0, SKIZZE_BREITE - r)], [y + Math.min(0, -o), y + Math.max(0, SKIZZE_HOEHE - u)]];
}

// Beim Verschieben um dx und dy: der Weg, nach dem die Form auf dem Raster liegt. Größe und Form bleiben gleich.
export function wegAufRaster(f, dx, dy, abstand, breite) {
  const anker = rasteranker(f);
  return spielraum(f, breite).map(([von, bis], i) => aufRaster(anker[i] + [dx, dy][i], abstand, von, bis) - anker[i]);
}
// Neuer Text: Er rückt so weit herein, dass er ganz zu sehen ist.
export function textAufRaster(f, abstand, breite) {
  const [l, o, r, u] = rahmenVon(f, breite);
  const [x, y] = f.punkte[0];
  const raum = [[x - l, Math.max(x - l, SKIZZE_BREITE - r + x)], [y - o, Math.max(y - o, SKIZZE_HOEHE - u + y)]];
  return { ...f, punkte: [[x, y].map((w, i) => aufRaster(w, abstand, ...raum[i]))] };
}

// Mit der Pfeiltaste: der nächste Rasterplatz in dieser Richtung. mindestens: So weit geht es mit Umschalt, danach aufs Raster.
export function naechsterPlatz(w, richtung, abstand, [von, bis], mindestens = 0) {
  const weiter = richtung > 0 ? letzterIn(w, abstand) + abstand : ersterIn(w, abstand) - abstand;
  const ziel = mindestens ? Math.round((w + richtung * mindestens) / abstand) * abstand : weiter;
  const [a, z] = [ersterIn(von, abstand), letzterIn(bis, abstand)];
  if (a > z) return richtung > 0 ? bis : von;
  const platz = klemmeZahl(ziel, a, z);
  return (platz - w) * richtung > RASTERNULL ? platz : w;
}
export function tastenwegAufRaster(f, [rx, ry], abstand, breite, mindestens = 0) {
  const anker = rasteranker(f);
  return spielraum(f, breite).map((raum, i) => { const r = [rx, ry][i]; return r ? naechsterPlatz(anker[i], r, abstand, raum, mindestens) - anker[i] : 0; });
}
export const endeAufRaster = (p, [rx, ry], abstand, mindestens = 0) => p.map((w, i) => { const r = [rx, ry][i]; return r ? naechsterPlatz(w, r, abstand, [0, [SKIZZE_BREITE, SKIZZE_HOEHE][i]], mindestens) : w; });

// Welche Enden einer Linie nach dem Loslassen der Taste an einem Rechteck einrasten dürfen: nur, was der letzte Druck ihm nähergebracht hat oder genau darauf liegt.
// Sonst käme man mit einzelnen Tastendrücken nie vom Rechteck weg.
export function naehergebracht(formen, vorher, nachher, welche, radius) {
  const zuRand = (p, r) => { const e = eckenVon(r); return Math.min(...e.slice(1).map((q, i) => { const [a, b] = [e[i], q]; const [x, y] = [klemmeZahl(p[0], Math.min(a[0], b[0]), Math.max(a[0], b[0])), klemmeZahl(p[1], Math.min(a[1], b[1]), Math.max(a[1], b[1]))]; return Math.hypot(p[0] - x, p[1] - y); })); };
  return welche.filter((i) => {
    const ziel = formen.findLast((r) => r.art === 'rechteck' && zuRand(nachher.punkte[i], r) <= radius);
    if (!ziel) return false;
    const weit = zuRand(nachher.punkte[i], ziel);
    return weit <= 0.05 || weit < zuRand(vorher.punkte[i], ziel) - RASTERNULL;
  });
}
