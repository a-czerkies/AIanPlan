// Kleine gezeichnete Bilder für die Hilfe. Farben kommen aus der Anzeige, die Beispiele sind erfunden.
import { svg } from './bau.mjs';
import { TEXT_HILFE } from './texte.mjs';

const schrift = { 'font-family': "'Segoe UI', -apple-system, 'Helvetica Neue', Arial, sans-serif", fill: 'var(--text)' };
const wort = (x, y, t, mehr = {}) => svg('text', { x, y, 'font-size': 15, ...schrift, ...mehr }, t);
const kasten = (x, y, b, h, mehr = {}) => svg('rect', { x, y, width: b, height: h, rx: 8, fill: 'var(--flaeche)', stroke: 'var(--feld)', 'stroke-width': 1.5, ...mehr });
const pfeil = (x1, y1, x2, y2) => { const w = Math.atan2(y2 - y1, x2 - x1); const e = (d) => (x2 - 9 * Math.cos(w + d)).toFixed(1) + ' ' + (y2 - 9 * Math.sin(w + d)).toFixed(1); return svg('path', { d: 'M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2 + 'M' + e(0.5) + 'L' + x2 + ' ' + y2 + 'L' + e(-0.5), fill: 'none', stroke: 'var(--link)', 'stroke-width': 2.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }); };
const mitte = { 'text-anchor': 'middle' };
const fett = { 'font-weight': 700 };

const hauptknopf = (x, y, b, t) => [svg('rect', { x, y, width: b, height: 34, rx: 8, fill: 'var(--wt)', stroke: 'var(--wt-rand)', 'stroke-width': 1.5 }), wort(x + b / 2, y + 23, t, { ...mitte, ...fett, fill: 'var(--wt-schrift)' })];

// Der Kasten „Austausch“, auf beiden Seiten gleich aufgebaut
const austauschbild = (t) => { const voll = (y, text, an) => [svg('rect', { x: 16, y, width: 388, height: 34, rx: 8, fill: an ? 'var(--tun-grund)' : 'var(--tausch-leer)', stroke: an ? 'var(--tun-kante)' : 'var(--tausch-rand)', 'stroke-width': an ? 6 : 2 }), an ? svg('rect', { x: 16, y, width: 388, height: 34, rx: 8, fill: 'none', stroke: 'var(--tun-rand)', 'stroke-width': 3.5 }) : null, wort(210, y + 23, text, { ...mitte, ...fett, fill: an ? 'var(--tun-schrift)' : 'var(--tausch-titel)' })].filter(Boolean); return [420, 214, [svg('rect', { x: 4, y: 4, width: 412, height: 206, rx: 10, fill: 'var(--tausch-grund)', stroke: 'var(--tausch-rand)', 'stroke-width': 2.5 }), wort(16, 30, t.titel, { ...fett, 'font-size': 16 }), wort(16, 54, t.holsatz, { 'font-size': 14 }), ...voll(62, t.hol, false), svg('path', { d: 'M16 110H404', fill: 'none', stroke: 'var(--feld)', 'stroke-width': 1 }), wort(16, 132, t.gebesatz, { 'font-size': 14 }), wort(16, 151, t.schild, { ...fett, 'font-size': 14 }), ...voll(162, t.gib, true)]]; };

const ZEICHNUNG = {
  pmweg: (t) => [421, ...ZEICHNUNG.weg(t).slice(1)],
  weg: (t) => [504, 78, t.schritte.flatMap(([name], i) => { const l = name.lastIndexOf(' '); const n = l < 0 ? [name] : [name.slice(0, l), name.slice(l + 1)]; const x = 6 + i * 83; return [svg('rect', { x, y: 12, width: 76, height: 10, rx: 4, fill: i < 2 ? 'var(--s-gruen)' : i === 2 ? 'var(--s-gelb)' : 'var(--linie)' }), wort(x + 38, 44, n[0], { ...mitte, 'font-size': 14, ...(i === 2 ? fett : {}) }), wort(x + 38, 62, n[1] || '', { ...mitte, 'font-size': 14, ...(i === 2 ? fett : {}) })]; })],
  uebergabe: (t) => [420, 112, [...t.teile.flatMap(([a, b], i) => { const x = 4 + i * 143; return [kasten(x, 8, 126, 92, i === 1 ? { fill: 'var(--ki)', stroke: 'var(--kirand)' } : {}), svg('circle', { cx: x + 63, cy: 30, r: 13, fill: 'var(--an)' }), wort(x + 63, 35, String(i + 1), { ...mitte, ...fett, fill: 'var(--anschrift)' }), wort(x + 63, 66, a, { ...mitte, ...fett, 'font-size': 14, ...(i === 1 ? { fill: 'var(--kitext)' } : {}) }), wort(x + 63, 86, b, { ...mitte, 'font-size': 12, ...(i === 1 ? { fill: 'var(--kitext)' } : {}) })]; }), pfeil(131, 54, 145, 54), pfeil(274, 54, 288, 54)]],
  etappen: (t) => [420, 134, t.etappen.flatMap(([n, stand], i) => { const y = 6 + i * 42; return [kasten(4, y, 412, 34), svg('circle', { cx: 24, cy: y + 17, r: 11, fill: 'var(--an)' }), wort(24, y + 22, String(i + 1), { ...mitte, ...fett, 'font-size': 13, fill: 'var(--anschrift)' }), wort(46, y + 22, n), svg('circle', { cx: 296, cy: y + 17, r: 6, fill: ['var(--s-gruen)', 'var(--s-gelb)', 'var(--s-grau)'][i] }), wort(308, y + 22, stand, { 'font-size': 13 })]; })],
  arten: (t) => [420, 112, [...t.arten.flatMap(([a, b], i) => { const x = 4 + i * 143; return [svg('g', { 'data-reiter': a[1] }, kasten(x, 8, 126, 40, { fill: 'var(--reiter)' })), wort(x + 63, 33, a[0], { ...mitte, ...fett }), pfeil(x + 63, 52, x + 63, 74), wort(x + 63, 96, b, { ...mitte, 'font-size': 13 })]; })]],
  ablegen: (t) => { const mappe = (x, y) => svg('path', { d: 'M' + x + ' ' + (y + 4) + 'h11l4 5h15v19h-30z', fill: 'var(--s-gelb)', stroke: 'var(--s-gelbrand)', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }); return [420, 164, [mappe(4, 2), wort(44, 25, 'AIanPlan', fett), svg('path', { d: 'M18 40V134M18 56H40M18 95H40M18 134H40', fill: 'none', stroke: 'var(--feld)', 'stroke-width': 1.5 }), kasten(44, 40, 366, 32, { stroke: 'var(--link)', 'stroke-width': 2.5 }), wort(56, 61, 'AIanPlan.html', fett), wort(400, 61, t.einmal, { 'text-anchor': 'end', 'font-size': 14 }), ...t.projekte.flatMap((n, i) => { const y = 80 + i * 39; return [mappe(44, y), wort(84, y + 23, n), wort(400, y + 23, i ? n + '.plan.zip' : t.ordner, { 'text-anchor': 'end', 'font-size': 14 })]; })]]; },
  sichern: (t) => [420, 116, [kasten(4, 8, 196, 100), wort(102, 32, t.rechner, { ...mitte, ...fett }), kasten(18, 46, 80, 48), wort(58, 75, t.browser, { ...mitte, 'font-size': 13 }), kasten(106, 46, 80, 48, { stroke: 'var(--s-gruenrand)', 'stroke-width': 2.5 }), wort(146, 75, t.datei, { ...mitte, 'font-size': 13 }), pfeil(192, 70, 262, 70), wort(230, 58, t.kopie, { ...mitte, 'font-size': 12 }), kasten(268, 32, 148, 60, { stroke: 'var(--s-gruenrand)', 'stroke-width': 2.5 }), wort(342, 58, t.stick, { ...mitte, ...fett }), wort(342, 78, t.ort, { ...mitte, 'font-size': 13 })]],
  gross: (t) => [420, 118, [kasten(120, 6, 180, 38, { stroke: 'var(--link)', 'stroke-width': 2.5 }), wort(210, 30, t.haupt, { ...mitte, ...fett }), ...t.teile.flatMap((n, i) => { const x = 4 + i * 143; return [pfeil(210, 46, x + 63, 74), kasten(x, 76, 126, 36), wort(x + 63, 99, n, { ...mitte, 'font-size': 13 })]; })]],
  hauptteil: (t) => [420, 150, [kasten(4, 45, 130, 60, { stroke: 'var(--link)', 'stroke-width': 2.5 }), wort(69, 80, t.haupt, { ...mitte, ...fett }), ...[1, 2].flatMap((n) => { const y = n === 1 ? 8 : 92; return [kasten(286, y, 130, 50), wort(351, y + 30, t.teil + ' ' + n, { ...mitte })]; }),
    pfeil(222, 14, 222, 62), wort(210, 42, t.vorgaben, { 'text-anchor': 'end', 'font-size': 14 }), pfeil(222, 136, 222, 88), wort(210, 117, t.stand, { 'text-anchor': 'end', 'font-size': 14 }), svg('path', { d: 'M134 75H286M262 33H286M262 117H286M262 33V117', fill: 'none', stroke: 'var(--feld)', 'stroke-width': 1.5 })]],
  standabgeben: (t) => [420, 196, [kasten(4, 4, 412, 188, { fill: 'var(--fl2)' }), wort(20, 30, t.titel, { ...fett, 'font-size': 16 }), ...hauptknopf(16, 42, 180, t.knopf), kasten(16, 84, 388, 100), wort(30, 106, t.vorschau, fett), ...t.zeilen.flatMap((z, i) => [svg('circle', { cx: 35, cy: 122 + i * 22, r: 2.5, fill: 'var(--text)' }), wort(46, 127 + i * 22, z, { 'font-size': 14 })])]],
  schleife: (t) => [420, 176, [kasten(4, 8, 126, 50, { stroke: 'var(--link)', 'stroke-width': 2.5 }), wort(67, 38, t.pruefen, { ...mitte, ...fett }),
    svg('path', { d: 'M130 26H286', fill: 'none', stroke: 'var(--rot)', 'stroke-width': 2 }), pfeil(276, 26, 286, 26), wort(208, 18, t.nicht, { ...mitte, ...fett, 'font-size': 14, fill: 'var(--rot)' }), kasten(290, 8, 126, 50), wort(353, 29, t.folge[0], { ...mitte, ...fett }), wort(353, 48, t.folge[1], { ...mitte, 'font-size': 14 }),
    pfeil(353, 62, 353, 114), wort(343, 92, t.erledigt, { 'text-anchor': 'end', 'font-size': 14 }), kasten(276, 118, 140, 50, { stroke: 'var(--s-gelbrand, var(--gelb))', 'stroke-width': 2.5 }), wort(346, 148, t.erneut, { ...mitte, ...fett }), pfeil(272, 134, 118, 62),
    pfeil(50, 62, 50, 114), kasten(4, 118, 126, 50, { stroke: 'var(--gruen)', 'stroke-width': 2.5 }), wort(67, 148, t.gut, { ...mitte, ...fett })]],
  austauschhaupt: (t) => austauschbild(t),
  austauschteil: (t) => austauschbild(t),
};

export function hilfebild(name) {
  const t = TEXT_HILFE.bilder[name];
  if (!t || !ZEICHNUNG[name]) return null;
  const [b, h, teile] = ZEICHNUNG[name](t);
  return svg('svg', { viewBox: '0 0 ' + b + ' ' + h, role: 'img', 'aria-label': t.beschreibung, class: 'hilfebild', 'data-bild': name }, ...teile);
}
