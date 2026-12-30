// Zeichnet das Ablaufschema in der Hilfe. Farben stehen als Variablen darin, damit Hell und Dunkel stimmen.
import { T, jeSprache } from '../logik/sprache.mjs';
import { knopf, el, svg } from './bau.mjs';
import { ABLAUF, ablaufLage } from '../logik/ablauf.mjs';

const spurenVon = (art) => [art === 'team' ? T('ihr') : T('du'), T('in-aians-plan'), T('die-ki')];
const SCHEMASCHRIFT = "'Segoe UI', -apple-system, 'Helvetica Neue', Arial, sans-serif";
const text = (x, y, inhalt, mehr = {}) => svg('text', { x, y, fill: 'var(--text)', 'font-size': 17, ...mehr }, inhalt);

// Bricht an Wörtern um. In SVG gibt es keinen eigenen Umbruch.
function umbrechen(inhalt, hoechstens) {
  const zeilen = [''];
  for (const wort of inhalt.split(' ')) {
    const letzte = zeilen[zeilen.length - 1];
    if (letzte && (letzte + ' ' + wort).length > hoechstens) zeilen.push(wort); else zeilen[zeilen.length - 1] = letzte ? letzte + ' ' + wort : wort;
  }
  return zeilen;
}

function feldkasten(f) {
  const [mx, my] = [f.x + f.breite / 2, f.y + f.hoehe / 2];
  const mitte = { 'text-anchor': 'middle' };
  if (f.frage) return [svg('path', { d: 'M' + f.x + ' ' + my + 'L' + mx + ' ' + f.y + 'L' + (f.x + f.breite) + ' ' + my + 'L' + mx + ' ' + (f.y + f.hoehe) + 'Z', fill: 'var(--s-gelb)' }), text(mx, my + 6, f.titel, { ...mitte, 'font-weight': 700, fill: 'var(--wt-schrift)' })];
  const info = umbrechen(f.info, 40);
  let y = my + 6 - info.length * 11;
  const teile = [svg('rect', { x: f.x + 1, y: f.y + 1, width: f.breite - 2, height: f.hoehe - 2, rx: 11, fill: f.spalte ? 'var(--flaeche)' : 'var(--gruenh)', stroke: ['var(--gruen)', 'var(--link)', 'var(--kirand)'][f.spalte], 'stroke-width': 2 }), text(mx, y, f.titel, { ...mitte, 'font-size': 18, 'font-weight': 700 })];
  info.forEach((z) => { y += 22; teile.push(text(mx, y, z, { ...mitte, 'font-size': 16 })); });
  return teile;
}

const SCHEMATITEL = jeSprache(() => ({ mit: [T('so-laeuft-mit-ki'), T('von-oben-rauten')], ohne: [T('so-laeuft-ohne-ki'), T('von-oben-selbst')], team: [T('so-arbeiten-haupt-und-teil'), T('von-oben-rauten')], pm: [T('so-laeuft-pm-mit-ki'), T('von-oben-rauten')], pmohne: [T('so-laeuft-pm-ohne-ki'), T('von-oben-selbst')] }));
export const schematitel = (art) => SCHEMATITEL[art];

// Titel und Satz stehen auf der Seite schon darüber. Im gespeicherten Bild gehören sie dazu.
const OBEN = 120;
export function schemaZeichnen(art) {
  const q = ablaufLage(ABLAUF[art]);
  const [titel, satz] = SCHEMATITEL[art];
  return svg('svg', { id: 'ablaufbild', class: 'ablaufbild', viewBox: '56 ' + OBEN + ' ' + (q.breite - 112) + ' ' + (q.hoehe - OBEN - 32), 'data-ganz': '0 0 ' + q.breite + ' ' + q.hoehe, 'font-family': SCHEMASCHRIFT },
    svg('g', { 'aria-hidden': 'true' }, text(64, 64, titel, { 'font-size': 32, 'font-weight': 700 }), text(64, 97, satz)),
    ...spurenVon(art).slice(0, q.spalten).flatMap((n, i) => [svg('rect', { x: i * 450 + 65, y: 137, width: 410, height: q.hoehe - 178, rx: 16, fill: ['var(--flaeche)', 'var(--fl2)', 'var(--schemaki)'][i], stroke: i === 2 ? 'var(--schemakirand)' : 'var(--linie)', 'stroke-width': 1.5 }), text(i * 450 + 270, 173, n, { 'text-anchor': 'middle', 'font-size': 22, 'font-weight': 700 })]),
    ...q.linien.map((d) => svg('path', { d, fill: 'none', stroke: 'var(--neben)', 'stroke-width': 2, 'stroke-linejoin': 'round' })), ...q.spitzen.map((d) => svg('path', { d, fill: 'var(--neben)' })),
    ...q.felder.flatMap(feldkasten), ...q.worte.map((w) => text(w.x, w.y, w.wort, { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700 })));
}

export const SCHEMAWAHL = jeSprache(() => ([['mit', T('ablauf-mit-ki')], ['ohne', T('ablauf-ohne-ki')], ['team', T('haupt-und-teilprojekte')], ['pm', T('ablauf-pm-mit-ki')], ['pmohne', T('ablauf-pm-ohne-ki')]]));
// In einem Projekt steht zuerst, was zu seinem Typ gehört.
const wahlFuer = (typ) => (typ === 'pm' ? [...SCHEMAWAHL.slice(3), ...SCHEMAWAHL.slice(0, 3)] : SCHEMAWAHL);

export const ansichtAblauf = (info, tun, typ = null) => [
  el('div', { klasse: 'reihe' }, el('div', { klasse: 'umschalter werkzeugleiste', role: 'group', 'aria-label': T('ablaufschema') }, wahlFuer(typ).map(([w, n]) => el('button', { type: 'button', id: 'info-' + w, 'aria-pressed': String(info.schema === w), beiClick: () => tun.info({ schema: w }) }, n))),
    el('span', { klasse: 'luecke' }), knopf(T('als-bild-speichern'), tun.schemaSpeichern)),
  el('div', { klasse: 'schemarahmen', tabindex: '0', role: 'region', 'aria-label': SCHEMATITEL[info.schema][0] }, schemaZeichnen(info.schema))];

// Liefert ein PNG in hellen Farben, egal wie die Anzeige gerade eingestellt ist.
export async function schemaAlsPng(id = 'ablaufbild') {
  const bild = document.getElementById(id);
  const kopie = bild.cloneNode(true);
  const [, , breite, hoehe] = (bild.dataset.ganz || bild.getAttribute('viewBox')).split(' ').map(Number);
  for (const [k, w] of [['viewBox', '0 0 ' + breite + ' ' + hoehe], ['width', breite], ['height', hoehe]]) kopie.setAttribute(k, w);
  const grund = getComputedStyle(document.documentElement);
  const wurzel = document.documentElement;
  const vorher = wurzel.dataset.anzeige;
  wurzel.dataset.anzeige = 'hell';
  const [alt, neu] = [bild, kopie].map((x) => [...x.querySelectorAll('*')]);
  alt.forEach((x, i) => { const s = getComputedStyle(x); for (const a of ['fill', 'stroke']) if (x.hasAttribute(a) && x.getAttribute(a).startsWith('var(')) neu[i].setAttribute(a, s[a]); });
  const seite = grund.getPropertyValue('--seite').trim();
  wurzel.dataset.anzeige = vorher;
  const adresse = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(kopie)], { type: 'image/svg+xml' }));
  try {
    const b = el('img', { src: adresse, alt: '' });
    await b.decode();
    const c = document.createElement('canvas');
    [c.width, c.height] = [breite * 1.5, hoehe * 1.5];
    const z = c.getContext('2d');
    z.fillStyle = seite;
    z.fillRect(0, 0, c.width, c.height);
    z.drawImage(b, 0, 0, c.width, c.height);
    const png = await new Promise((g) => c.toBlob(g, 'image/png'));
    return new Uint8Array(await png.arrayBuffer());
  } finally { URL.revokeObjectURL(adresse); }
}
