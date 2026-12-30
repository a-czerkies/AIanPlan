// Die zehn Bilder der Führung. Gezeichnet, ohne Logos, Farben aus der Anzeige.
import { svg } from './bau.mjs';
import { T } from '../logik/sprache.mjs';
import { tagWort } from '../logik/termine.mjs';

const fbSchrift = { 'font-family': "'Segoe UI', -apple-system, 'Helvetica Neue', Arial, sans-serif", fill: 'var(--text)', 'text-anchor': 'middle', 'font-weight': 700, 'font-size': 15 };
const fbWort = (x, y, t, mehr = {}) => svg('text', { x, y, ...fbSchrift, ...mehr }, t);
const feld = (x, y, b, h, mehr = {}) => svg('rect', { x, y, width: b, height: h, rx: 9, fill: 'var(--flaeche)', stroke: 'var(--link)', 'stroke-width': 2.5, ...mehr });
const fbLinie = (d, mehr = {}) => svg('path', { d, fill: 'none', stroke: 'var(--link)', 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...mehr });
const fbStrich = (x, y, b) => fbLinie('M' + x + ' ' + y + 'h' + b, { stroke: 'var(--linie)', 'stroke-width': 7 });
const fbPfeil = (x, y) => fbLinie('M' + x + ' ' + y + 'h48m-13 -9l13 9l-13 9');
const fbHaken = (x, y, g = 1, farbe = 'var(--gruen)') => fbLinie('M' + x + ' ' + y + 'l' + 6 * g + ' ' + 6 * g + 'l' + 12 * g + ' ' + -13 * g, { stroke: farbe, 'stroke-width': 3.5 + g });
const kreuz = (x, y, g = 8) => fbLinie('M' + (x - g) + ' ' + (y - g) + 'l' + 2 * g + ' ' + 2 * g + 'm0 ' + -2 * g + 'l' + -2 * g + ' ' + 2 * g, { stroke: 'var(--rot)' });
const orange = (x, y, b, t) => [feld(x, y, b, 34, { fill: 'var(--wt)', stroke: 'var(--wt-rand)' }), fbWort(x + b / 2, y + 23, t, { fill: 'var(--wt-schrift)' })];
const fbApp = (inhalt) => [feld(14, 14, 132, 128), fbWort(80, 40, 'AIanPlan'), inhalt];
const chat = (inhalt, titel = T('fb-chat')) => [feld(214, 14, 132, 128, { fill: 'var(--ki)', stroke: 'var(--kirand)' }), fbWort(280, 40, titel, { fill: 'var(--kitext)' }), inhalt];
const schild = (x, y, b, t) => [feld(x, y, b, 32, { 'stroke-width': 2 }), fbWort(x + b / 2, y + 21, t, { 'font-size': 13 })];

const ZEICHNEN = {
  schreiben: () => [feld(14, 14, 214, 128), fbStrich(32, 44, 150), fbStrich(32, 68, 170), fbStrich(32, 92, 84), fbLinie('M136 104l40 -40l14 14l-40 40l-18 4z', { stroke: 'var(--wt-rand)', fill: 'var(--wt)', 'stroke-width': 2.5 }), orange(246, 61, 100, T('fb-weiter'))],
  auswaehlen: () => [feld(60, 10, 240, 136), [0, 1, 2].flatMap((i) => [feld(80, 28 + i * 38, 24, 24, { rx: 5, 'stroke-width': 2 }), fbStrich(122, 40 + i * 38, [150, 110, 135][i]), i < 2 ? fbHaken(84, 40 + i * 38) : null])],
  kopieren: () => [fbApp(schild(26, 54, 108, T('fb-kopiert'))), fbPfeil(156, 78), chat(schild(232, 96, 96, T('fb-tasten')))],
  antwort: () => [fbLinie('M204 78h-48m13 -9l-13 9l13 9'), chat([fbStrich(234, 68, 92), fbStrich(234, 90, 70), fbStrich(234, 112, 84)]), fbApp(schild(26, 84, 108, T('fb-antwort')))],
  ordner: () => [svg('path', { d: 'M20 52h42l10 12h64v66h-116z', fill: 'var(--s-gelb)', stroke: 'var(--s-gelbrand)', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }), fbWort(78, 104, T('fb-ordner'), { fill: '#1a1400' }), fbPfeil(156, 92), chat([fbLinie('M240 72l12 12l-12 12'), fbLinie('M262 98h34')], T('fb-agent'))],
  plan: () => [0, 1, 2].flatMap((i) => [feld(60, 10 + i * 46, 240, 38), svg('circle', { cx: 84, cy: 29 + i * 46, r: 12, fill: i === 0 ? 'var(--s-gruen)' : i === 1 ? 'var(--s-gelb)' : 'var(--fl2)', stroke: 'var(--link)', 'stroke-width': 1.5 }), fbStrich(112, 29 + i * 46, [130, 160, 104][i]), i ? null : fbHaken(268, 29)]),
  testen: () => [feld(14, 14, 146, 128), fbStrich(32, 40, 110), fbStrich(32, 62, 80), fbLinie('M92 84l0 40l10 -9l8 17l9 -4l-8 -17l14 -1z', { fill: 'var(--text)', stroke: 'var(--flaeche)', 'stroke-width': 1.5 }), feld(186, 26, 160, 44, { stroke: 'var(--gruen)' }), fbWort(278, 53, T('fb-ja')), fbHaken(198, 48, 0.8), feld(186, 86, 160, 44, { stroke: 'var(--rot)' }), fbWort(280, 113, T('fb-nein'), { 'font-size': 14 }), kreuz(204, 108, 6)],
  nichtbestanden: () => [feld(14, 32, 96, 92, { stroke: 'var(--rot)' }), kreuz(62, 78, 18), fbPfeil(120, 78), fbLinie('M196 104l36 -36m-4 -14a16 16 0 1 1 18 18z', { 'stroke-width': 9 }), fbLinie('M248 78h0', {}), feld(264, 32, 82, 92, { stroke: 'var(--gruen)' }), fbHaken(286, 78, 2.1)],
  termin: (tag) => { const t = tag ? tagWort(tag) : ''; const zahl = (t.match(/\d+/) || ['✓'])[0]; const monat = (t.match(/\p{L}{3,}/u) || [''])[0]; return [feld(112, 10, 136, 136), svg('path', { d: 'M112 46v-27a9 9 0 0 1 9 -9h118a9 9 0 0 1 9 9v27z', fill: 'var(--link)' }), fbWort(180, 34, monat, { fill: 'var(--flaeche)', 'font-size': 17 }), zahl === '✓' ? fbHaken(160, 98, 2.4) : fbWort(180, 116, zahl, { 'font-size': 58 })]; },
  geschafft: () => [svg('circle', { cx: 180, cy: 78, r: 60, fill: 'var(--flaeche)', stroke: 'var(--gruen)', 'stroke-width': 6 }), fbHaken(149, 82, 3.4)],
};
const BESCHREIBUNG = () => ({ schreiben: T('fb-schreiben-was'), auswaehlen: T('fb-auswaehlen-was'), kopieren: T('fb-kopieren-was'), antwort: T('fb-antwort-was'), ordner: T('fb-ordner-was'), plan: T('fb-plan-was'), testen: T('fb-testen-was'), nichtbestanden: T('fb-nicht-was'), termin: T('fb-termin-was'), geschafft: T('fb-geschafft-was') });
export const FUEHRUNGSBILDER = Object.keys(ZEICHNEN);

// tag: nur für das Kalenderblatt
export function fuehrungsbild(name, tag = '') {
  const teile = [ZEICHNEN[name](tag)].flat(9).filter(Boolean);
  return svg('svg', { viewBox: '0 0 360 156', role: 'img', 'aria-label': BESCHREIBUNG()[name], class: 'fuehrungsbild', 'data-bild': name }, ...teile);
}
