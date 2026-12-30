// „Nachschlagen“ in der Hilfe: Ablaufschema, Datenmodell als Tabellen oder Schaubild, Regeln, Version und „Projektdatei prüfen“.
import { logogross } from './logo.mjs';
import { T, jeSprache, W } from '../logik/sprache.mjs';
import { el, knopf, svg } from './bau.mjs';
import { ansichtAblauf, schematitel } from './ablaufschema.mjs';
import { vorlage } from '../logik/vorlagen_paket.mjs';
import { FORMAT_NR, MODELL_VERSION, REGELN, TABELLEN } from '../logik/datenmodell.mjs';
import { APP_VERSION } from '../logik/projekt.mjs';
import { KAESTEN, LINIEN } from '../logik/schaubild.mjs';
import { zeilenteile } from '../logik/handbuch.mjs';

const GRUPPEN = jeSprache(() => ([['kopf', T('dateikopf'), T('dateikopf')], ['kern', T('kern'), T('kern-tabellen-fuer-die')], ['spaeter', T('uebrige-reiter'), T('spaeter-tabellen-fuer-die')]]));
const verweise = (t) => [...new Set(t.felder.map((f) => f.ref).filter(Boolean))];

// Ein Klick auf einen Kasten zeigt die Tabelle darunter.
function schaubildZeichnen(gewaehlt, waehle) {
  const text = (x, y, inhalt, mehr = {}) => svg('text', { x, y, fill: 'var(--text)', 'font-size': 17, 'font-weight': 700, ...mehr }, inhalt);
  return svg('svg', { id: 'schaubild', viewBox: '0 0 1360 370', role: 'group', 'aria-label': T('beziehungen-der-tabellen'), class: 'schaubild', 'font-family': "'Segoe UI', system-ui, sans-serif" },
    ...LINIEN.flatMap(([weg, ...zahlen]) => [svg('path', { d: weg, fill: 'none', stroke: 'var(--feld)', 'stroke-width': 2 }), ...zahlen.map(([wort, x, y]) => text(x, y, W(wort), { 'font-size': 14, fill: 'var(--neben)' }))]),
    ...KAESTEN.map(([name, x, y, breite]) => { const an = name === gewaehlt; const g = svg('g', { id: 'kasten-' + name, class: 'kasten', role: 'button', tabindex: '0', 'aria-pressed': String(an) },
      svg('rect', { x, y, width: breite, height: 48, rx: 8, fill: an ? 'var(--an)' : 'var(--flaeche)', stroke: 'var(--link)', 'stroke-width': an ? 4 : 2 }), text(x + breite / 2, y + 30, name, { 'text-anchor': 'middle' }));
    g.addEventListener('click', () => waehle(name)); g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); waehle(name); } }); return g; }));
}

const feldzeile = (f) => el('div', { klasse: 'feldzeile' }, el('span', { klasse: 'schluessel' }, W(f.s)), el('b', {}, f.a), el('span', {}, W(f.b)));

function modell(info, tun) {
  const setze = (mehr) => tun.info({ ...mehr });
  const kopf = el('div', { klasse: 'reihe' }, el('div', { klasse: 'umschalter werkzeugleiste', role: 'group', 'aria-label': T('darstellung') }, [[true, 'schaubild'], [false, 'tabellen']].map(([an, n]) => el('button', { type: 'button', id: 'modell-' + n, 'aria-pressed': String(info.bild === an), beiClick: () => setze({ bild: an }) }, T(n)))),
    el('span', { klasse: 'luecke' }), info.bild ? knopf(T('als-bild-speichern'), tun.schaubildSpeichern) : null, knopf(T('als-datenmodell-md'), tun.modellSpeichern));
  const t = TABELLEN.find((x) => x.name === info.tabelle);
  const hin = verweise(t);
  const her = TABELLEN.filter((x) => verweise(x).includes(t.name)).map((x) => x.name);
  if (info.bild) {
    const teil = (titel, namen) => el('div', { klasse: 'modellteil' }, el('b', {}, titel), el('span', {}, namen.join(', ') || T('nichts-2')));
    return [kopf, el('div', { klasse: 'karte innen schaubildkarte', tabindex: '0', role: 'region', 'aria-label': T('schaubild') }, schaubildZeichnen(t.name, (name) => setze({ tabelle: name }))),
      el('section', { klasse: 'karte innen stapel', 'aria-label': t.name, id: 'tabellendetail' }, el('h2', {}, t.name), el('p', {}, W(t.zweck)), el('div', { klasse: 'modellteile' }, teil(T('verweist-auf'), hin), teil(T('wird-verwendet-von'), her)), el('p', { klasse: 'neben' }, T('eine-tabelle-waehlen-um')))];
  }
  const spring = (name) => knopf(name, () => setze({ tabelle: name }));
  return [kopf, el('div', { klasse: 'modell' },
    el('nav', { klasse: 'karte tabellenliste', 'aria-label': T('tabellen') }, GRUPPEN.map(([teil, name]) => [el('div', { klasse: 'gruppe' }, name),
      TABELLEN.filter((x) => x.teil === teil).map((x) => el('button', { type: 'button', id: 'tabelle-' + x.name, 'aria-current': x === t ? 'true' : null, beiClick: () => setze({ tabelle: x.name }) }, x.name))]).flat(2)),
    el('section', { klasse: 'stapel tabellendetail', 'aria-label': t.name, id: 'tabellendetail' }, el('div', { klasse: 'karte innen' }, el('h2', {}, t.name), el('p', { klasse: 'neben' }, W(t.zweck)), t.felder.map(feldzeile)),
      hin.length ? el('div', { klasse: 'reihe eng' }, el('b', {}, T('verweist-auf')), hin.map(spring)) : null,
      her.length ? el('div', { klasse: 'reihe eng' }, el('b', {}, T('wird-verwendet-von')), her.map(spring)) : null))];
}

const REGELANSICHT = () => el('div', { klasse: 'regeln' }, REGELN.map((r) => el('section', { klasse: 'karte innen' }, el('h2', {}, W(r.titel)), r.zeilen.map((z) => el('div', { klasse: 'regelzeile' }, W(z))))),
  el('section', { klasse: 'karte innen' }, el('h2', {}, T('stand-sichern-steht-auch')), vorlage('VORLAGE_STAND_SICHERN').split('\n').slice(1).filter(Boolean).map((z) => el('div', { klasse: 'regelzeile' }, z.startsWith('- ') ? z.slice(2) : el('b', {}, z)))));

const VERSIONSANSICHT = (info) => el('div', { klasse: 'karte innen' }, [
  [T('version-2'), APP_VERSION], [T('datenmodell'), MODELL_VERSION], [T('dateiformat'), String(FORMAT_NR)], [T('verbindungen-nach-aussen'), T('keine-im-code-steht-eine')],
  [T('schrift'), T('aus-dem-betriebssystem')], [T('fremde-bibliotheken'), T('keine')], [T('rechtschreibpruefung'), info.geschuetzt ? T('in-diesem-projekt-aus') : T('die-eingebaute-pruefung')],
].map(([n, w]) => el('div', { klasse: 'versionsangabe' }, el('b', {}, n), el('span', {}, w))));

export function fundfeld(funde) {
  if (!funde) return null;
  return el('section', { klasse: 'karte innen fund', role: 'status', id: 'fund', 'aria-label': T('ergebnis-der-pruefung') }, funde.map((f) => [
    el('h2', {}, f.titel), f.text ? el('p', { klasse: 'neben' }, f.text) : null,
    f.punkte.length ? el('ul', { klasse: 'fundliste', tabindex: '0' }, f.punkte.map((x) => el('li', {}, el('b', {}, x.stelle), el('br'), x.text))) : null]).flat(),
  el('p', { klasse: 'neben' }, T('es-wird-nur-gemeldet-nie')),
  el('details', {}, el('summary', {}, T('was-geprueft-wird')), el('ul', {}, REGELN[1].zeilen.map((z) => el('li', {}, W(z))))));
}

// Titel und Satz oben auf der Seite, darunter der Inhalt
export const nachschlagen = (was, h, tun) => ({
  Datenmodell: () => ({ titel: T('datenmodell'), satz: T('so-ist-das-cockpit-selbst'), teile: modell(h.ort, tun) }),
  Ablaufschema: () => { const [titel, satz] = schematitel(h.ort.schema); return { titel, satz, breit: true, teile: ansichtAblauf(h.ort, tun, h.typ) }; },
  Regeln: () => ({ titel: W('Regeln'), teile: [REGELANSICHT()] }),
  Version: () => ({ titel: W('Version'), teile: [VERSIONSANSICHT(h)] }),
  'Über AIanPlan': () => ({ titel: W('Über AIanPlan'), teile: [el('div', { klasse: 'karte innen stapel' }, logogross(), el('p', { id: 'ueberversion' }, el('b', {}, T('projekt-cockpit')), ', ' + T('version', APP_VERSION)),
    el('p', { id: 'ohnegarantie' }, zeilenteile(T('ohne-garantie')).map((t) => (t.art === 'sprung' ? el('button', { type: 'button', klasse: 'textsprung', beiClick: () => tun.hilfeZu(t.ziel) }, t.text) : t.text))))] }),
}[was]());
