// Startseite „Heute“ und die Seite „Deine Projekte“ mit dem Archiv.
import { T } from '../logik/sprache.mjs';
import { el, knopf, svg, symbol, tagesdatum } from './bau.mjs';
import { ansichtHeute, offenText } from './aufgaben.mjs';
import { istPm } from '../logik/projekt.mjs';
import { ueberfaelligePm } from '../logik/pmplan.mjs';
import { naechsterSchritt } from '../logik/weg.mjs';
import { eintragMit } from '../logik/eintraege.mjs';
import { etappenNummer } from '../logik/plan.mjs';
import { ARTNAMEN, artVon, ordneProjekte } from '../logik/team.mjs';
import { typschild } from './projekttyp.mjs';
import { ortshinweis } from './wohin.mjs';
import { machVerschiebbar } from './verschieben.mjs';
import { FAVORITEN_ZUERST, favoritenzeilen } from '../logik/startseite.mjs';

const strich = (groesse, teile) => svg('svg', { width: groesse, height: groesse, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' }, ...teile.map(([name, e]) => svg(name, e)));
const pfade = (...d) => d.map((x) => ['path', { d: x }]);
const KACHELBILD = {
  neu: pfade('M12 5v14M5 12h14'),
  datei: pfade('M6 3h8l4 4v14H6z', 'M14 3v4h4', 'M12 17v-6M9.5 13.5L12 11l2.5 2.5'),
  ordner: pfade('M3 6.5h6l2 2.5h10V19H3z'),
  alle: pfade('M4 6h.1M4 12h.1M4 18h.1', 'M9 6h11M9 12h11M9 18h11'),
};
const ARTBILD = {
  einzel: [['rect', { x: 6, y: 4, width: 12, height: 16, rx: 1.5 }], ...pfade('M9 9h6M9 13h6')],
  haupt: [['rect', { x: 8, y: 3, width: 8, height: 6, rx: 1, fill: 'currentColor' }], ['rect', { x: 2.5, y: 15, width: 7, height: 6, rx: 1 }], ['rect', { x: 14.5, y: 15, width: 7, height: 6, rx: 1 }], ...pfade('M12 9v3M6 15v-3h12v3')],
  teil: [['path', { fill: 'currentColor', 'fill-opacity': '.28', d: 'M3.5 8.5h5c-1.5-4.6 5.5-4.6 4 0h4.5v4.7c4.6-1.5 4.6 5.5 0 4V21.5h-13.5z' }]],
};
export const artbild = (art) => el('span', { klasse: 'artbild art-' + art }, strich(30, ARTBILD[art]));

const kopfVon = (x) => x.daten.PROJEKT[0];

function kachel(art, titel, satz, tu, id, mehr = null, dazu = {}) {
  return el('button', { type: 'button', klasse: 'kachel k-' + art, id, 'aria-label': titel, 'aria-describedby': id + '-was', beiClick: tu, ...dazu },
    el('span', { klasse: 'kachelbild' }, strich(36, KACHELBILD[art])), el('b', {}, titel), el('span', { id: id + '-was' }, satz, mehr ? el('span', { klasse: 'klein' }, ' ' + mehr) : null));
}
// Die Wege zu einem Projekt: Kennung, Titel, Satz, was der Klick tut
const KACHELWEGE = {
  neu: (tun) => ['neuesprojekt', T('neues-projekt'), T('kachel-neu'), tun.neu],
  datei: (tun, ordner) => ['dateioeffnen', T('projektdatei-oeffnen'), T('kachel-datei'), tun.dateiOeffnen, ordner ? null : T('dieser-browser-kann-keinen')],
  ordner: (tun, ordner) => (ordner ? ['ordneroeffnen', T('projektordner-oeffnen'), T('kachel-ordner'), tun.ordnerOeffnen] : null),
};
// Ohne ein Projekt auf der Startseite hoch, in der Projektliste flach. „Neues Projekt“ steht vorn.
function kacheln(ordner, tun, flach) {
  const l = ['neu', 'datei', 'ordner'].map((k) => [k, KACHELWEGE[k](tun, ordner)]).filter(([, w]) => w);
  return el('div', { klasse: 'kacheln' + (flach ? ' flach' : '') }, l.map(([k, [id, titel, satz, tu, mehr]]) => kachel(k, titel, satz, tu, id, mehr)));
}
// Der wichtigste Weg, über die ganze Breite
const alleKachel = (zahl, tun) => el('button', { type: 'button', klasse: 'kachel k-alle', id: 'alleprojekte', 'aria-label': T('alle-projekte-kachel'), 'aria-describedby': 'alleprojekte-was', beiClick: () => tun.zeigeProjekte() },
  el('span', { klasse: 'kachelbild' }, strich(36, KACHELBILD.alle)), el('b', {}, T('alle-projekte-kachel')), el('span', { id: 'alleprojekte-was' }, zahl === 1 ? T('kachel-alle-1') : T('kachel-alle-n', zahl)), el('span', { klasse: 'kachelpfeil' }, strich(28, pfade('M5 12h14M13 6l6 6-6 6'))));
// Die drei kleinen darunter lassen sich umsortieren wie die Reiter.
function kleineKacheln(ordner, folge, tun) {
  let zug = null;
  const l = folge.map((k) => [k, KACHELWEGE[k](tun, ordner)]).filter(([, w]) => w)
    .map(([k, [id, titel, satz, tu, mehr]]) => kachel(k, titel, satz, () => { if (!zug.gesperrt()) tu(); }, id, mehr, { 'data-kachel': k, title: T('ziehen-oder-strg-umschalt'), beiKeydown: (e) => zug.taste(e) }));
  zug = machVerschiebbar(l, (k, nachbar, dahinter) => tun.verschiebeKachel(k.dataset.kachel, nachbar.dataset.kachel, dahinter));
  return el('div', { klasse: 'kleinewege' }, el('div', { klasse: 'kacheln klein' }, l));
}

const stern = (groesse) => svg('svg', { class: 'stern', width: groesse, height: groesse, viewBox: '0 0 24 24', 'aria-hidden': 'true' }, svg('path', { d: 'M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1L3.2 9.6l6.1-.8z' }));
const sternknopf = (x, an, tun) => knopf([stern(22), an ? T('in-den-favoriten') : T('zu-den-favoriten')], () => tun.favoritUm(x.id), 'hoch sternknopf', { id: 'favorit-' + x.id, 'aria-pressed': String(an), 'aria-label': (an ? T('in-den-favoriten') : T('zu-den-favoriten')) + ': ' + kopfVon(x).name });

// Je Favorit eine schmale Zeile. Ab sechs stehen zuerst nur fünf da.
function favoritenliste(alle, { favoriten, favoritenAlle, favoritenWeg }, tun) {
  const zeilen = favoritenzeilen(favoriten, alle);
  const viele = zeilen.length > FAVORITEN_ZUERST;
  const zeile = ({ x, stufe }) => {
    const p = kopfVon(x);
    const weg = !!p.archiviert_am;
    return el('li', { klasse: 'favzeile' + (stufe ? ' eingerueckt' : '') + (weg ? ' imarchiv' : '') },
      el('button', { type: 'button', klasse: 'favstern', 'aria-pressed': 'true', 'aria-label': T('aus-den-favoriten', p.name), title: T('aus-den-favoriten-kurz'), beiClick: () => tun.favoritUm(x.id) }, stern(22)),
      artbild(artVon(x)), farbstrich(x), el('b', { klasse: 'favname' }, p.name),
      weg ? el('span', { klasse: 'schild' }, T('archiviert-wort')) : x.gesperrt ? schilder(x) : typschild(p),
      weg ? knopf(T('zurueckholen'), () => tun.projektZurueckholen(x.id), '', { 'aria-label': T('zurueckholen-2', p.name) }) : oeffnen(x, tun, T('oeffnen-2'), ''));
  };
  return [favoritenWeg.length ? el('div', { klasse: 'karte gelbkarte stapel eng', id: 'favoritenweg', role: 'status' }, favoritenWeg.map((name) => el('p', {}, T('favorit-nicht-gefunden', name)))) : null,
    zeilen.length ? el('section', { klasse: 'karte', id: 'favoriten', 'aria-labelledby': 'favoritentitel' }, el('h2', { id: 'favoritentitel' }, T('favoriten')), el('ul', { klasse: 'favliste' }, (viele && !favoritenAlle ? zeilen.slice(0, FAVORITEN_ZUERST) : zeilen).map(zeile)),
      viele ? knopf(favoritenAlle ? T('weniger-zeigen') : T('alle-favoriten-zeigen'), () => tun.favoritenAlle(!favoritenAlle), '', { id: 'favoritenalle', 'aria-expanded': String(favoritenAlle) }) : null) : null];
}

const farbstrich = (x) => el('span', { klasse: 'farbe klein-farbe', farbe: kopfVon(x).farbe, 'aria-hidden': 'true' });
const schilder = (x) => (x.gesperrt ? el('span', { klasse: 'schild passwortschild' }, symbol('schloss', 16), T('mit-passwort-gross')) : [typschild(kopfVon(x)), el('span', { klasse: 'schild' + (kopfVon(x).mit_ki === false ? '' : ' mitki') }, kopfVon(x).mit_ki === false ? T('ohne-ki') : T('mit-ki'))]);
// Auf den Karten steht der nächste Schritt so, dass man ihn auch ohne das Projekt versteht.
function kurzschritt(d, n) {
  if (n.ziel === 'punkt') return T('schreib-deine-vorgaben-auf');
  const e = n.id && eintragMit(d, n.id);
  const wort = e && e.art === 'etappe' ? (n.ziel === 'schleife' ? { prompt: 'etappe-bauen-lassen', testen: 'etappe-testen' }[n.schritt] : null) : null;
  return wort ? T(wort, T('etappe-5', etappenNummer(d, e))) : n.titel;
}
const naechstes = (x, tun) => {
  if (x.gesperrt) return el('p', {}, T('gesperrt-zum-oeffnen'));
  const n = naechsterSchritt(x.daten, tun.wartetVon(x));
  return el('p', {}, n.fertig || n.ruhig ? null : el('b', {}, T('als-naechstes-2')), kurzschritt(x.daten, n));
};
// Überfälliges bei „Projektmanagement“, auch das der anderen. Es kommt von der App, nicht von der KI.
const spaetZahl = (x) => (x.gesperrt || !istPm(x.daten) ? 0 : ueberfaelligePm(x.daten).length);
const spaetWort = (n) => (n === 1 ? T('1-aufgabe-ueberfaellig') : T('n-aufgaben-ueberfaellig', n));
const spaetzeile = (x) => { const n = spaetZahl(x); return n ? el('p', { klasse: 'rotschrift' }, el('b', {}, spaetWort(n))) : null; };
function spaetkarte(projekte, tun) {
  const l = projekte.filter(spaetZahl);
  return l.length ? el('section', { klasse: 'karte rotkarte', id: 'spaetanderswo', 'aria-label': T('ueberfaellig') }, el('h2', {}, T('ueberfaellig')), l.map((x) => el('p', {}, el('button', { type: 'button', klasse: 'textknopf', beiClick: () => tun.oeffneProjekt(x.id) }, kopfVon(x).name + ': ' + spaetWort(spaetZahl(x)))))) : null;
}
const oeffnen = (x, tun, wort, klasse) => knopf(x.gesperrt ? T('mit-passwort-oeffnen') : wort, () => tun.oeffneProjekt(x.id), klasse, { 'data-projekt': x.id, title: x.offen.length ? offenText(x.offen.length) : null, 'aria-label': (x.gesperrt ? T('mit-passwort-oeffnen') : wort) + ': ' + kopfVon(x).name });

// Oben die Art in ihrer Farbe, darunter das Projekt
function projektkarte(x, tun, { stufe = 0, dazu = null, archiv = false, favoriten = [] } = {}) {
  const p = kopfVon(x);
  const art = artVon(x);
  const name = el(stufe ? 'h3' : 'h2', { klasse: 'projektname' }, p.name);
  return el('section', { klasse: 'projektkarte pk-' + art + (archiv ? ' imarchiv' : ''), 'aria-label': p.name },
    el('div', { klasse: 'pkkopf' }, artbild(art), el('b', {}, ARTNAMEN[art])),
    el('div', { klasse: 'pkkoerper' }, el('div', { klasse: 'reihe eng pktitel' }, farbstrich(x), name, archiv ? el('span', { klasse: 'neben' }, T('archiviert', tagesdatum(p.archiviert_am))) : schilder(x)),
      art === 'teil' && p.zustaendig ? el('p', { klasse: 'neben wer' }, T('wer-baut-es-name', p.zustaendig)) : null,
      archiv ? el('div', { klasse: 'reihe eng' }, knopf(T('zurueckholen'), () => tun.projektZurueckholen(x.id), '', { 'aria-label': T('zurueckholen-2', p.name) }), el('div', { klasse: 'luecke' }), knopf(T('loeschen'), () => tun.archivprojektLoeschen(x.id), 'rahmenrot', { 'aria-label': T('loeschen-2', p.name) }))
        : [spaetzeile(x), naechstes(x, tun), el('div', { klasse: 'reihe eng' }, oeffnen(x, tun, T('oeffnen-2'), 'blau hoch'), sternknopf(x, favoriten.some((f) => f.id === x.id), tun))]),
    dazu);
}

const teilkarten = (zeilen, tun, favoriten) => el('div', { klasse: 'teilkarten' }, zeilen.map((z) => projektkarte(z.x, tun, { stufe: 1, favoriten })));

// Ein Hauptprojekt und seine Teilprojekte stehen in einem gemeinsamen Rahmen.
function gruppen(zeilen, tun, favoriten) {
  const alle = [];
  for (const z of zeilen) { if (z.stufe) alle.at(-1).push(z); else alle.push([z]); }
  return alle.map(([kopf, ...teile]) => {
    const dazu = teile.length ? el('div', { klasse: 'dazu projektgruppe', role: 'group', 'aria-label': T('hauptprojekt-2', kopf.ohne || kopfVon(kopf.x).name) }, el('h3', {}, teile.length === 1 ? T('dazu-gehoert-1') : T('dazu-gehoeren-n', teile.length)), teilkarten(teile, tun, favoriten)) : null;
    if (!kopf.ohne) return projektkarte(kopf.x, tun, { dazu, favoriten });
    return el('section', { klasse: 'pk-haupt hauptfehlt', 'aria-label': kopf.ohne }, el('div', { klasse: 'pkkopf' }, artbild('haupt'), el('b', {}, ARTNAMEN.haupt)),
      el('div', { klasse: 'pkkoerper' }, el('h2', {}, kopf.ohne), el('p', {}, kopf.warum)), dazu);
  });
}

const achtung = (grund, aeltere) => (aeltere ? el('p', { klasse: 'fehlertext', role: 'alert', id: 'aeltereversion' }, T('aeltere-app-version')) : grund ? el('p', { klasse: 'fehlertext', role: 'alert' }, T('dieser-browser-erlaubt', grund)) : null);

export function ansichtStart(alle, { ordner, ohneSicherung, aeltereVersion, kachelfolge, ortVerstanden = [], ...rest }, tun) {
  const projekte = alle.filter((x) => !kopfVon(x).archiviert_am);
  const gesperrt = projekte.filter((x) => x.gesperrt);
  const x = projekte.reduce((a, b) => (!a || (kopfVon(b).geaendert_am || '') > (kopfVon(a).geaendert_am || '') ? b : a), null);
  const zuletzt = x ? el('section', { klasse: 'karte zuletzt projektkarte', 'aria-label': T('zuletzt-bearbeitet') }, el('span', { klasse: 'neben' }, T('zuletzt-bearbeitet')),
    el('div', { klasse: 'reihe eng pktitel' }, artbild(artVon(x)), farbstrich(x), el('h2', { klasse: 'projektname' }, kopfVon(x).name), schilder(x)), spaetzeile(x), naechstes(x, tun),
    el('div', { klasse: 'reihe eng' }, oeffnen(x, tun, T('weitermachen') + ' →', 'weiter hoch ohneschein'))) : null;
  return el('main', { klasse: 'startseite' + (alle.length ? '' : ' ohneprojekt') },
    el('div', { klasse: 'startlinks' }, el('div', { klasse: 'seitenkopf' }, el('p', { klasse: 'listenort', id: 'startort' }, T('startseite')), el('h1', { id: 'starttitel', tabindex: '-1' }, T('woran-arbeiten')), x || aeltereVersion ? null : el('p', { klasse: 'neben' }, alle.length ? T('nur-archivierte') : T('hier-ist-noch-kein-projekt'))),
      achtung(ohneSicherung, aeltereVersion), ortshinweis(ortVerstanden, tun), zuletzt, spaetkarte(projekte.filter((y) => y !== x), tun), 
      alle.length ? [alleKachel(alle.length, tun), kleineKacheln(ordner, kachelfolge, tun), favoritenliste(alle, rest, tun)] : [kacheln(ordner, tun, false), favoritenliste(alle, rest, tun)]),
    alle.length ? el('div', { klasse: 'startrechts' }, ansichtHeute(projekte, tun), gesperrt.length ? el('p', { klasse: 'neben', id: 'gesperrthinweis' }, T('aufgaben-aus-gesperrten', gesperrt.map((y) => T('zeichen', kopfVon(y).name)).join(', '))) : null)
      : aeltereVersion ? null : el('section', { klasse: 'karte startrechts schonda', id: 'leererbrowser' }, el('h2', {}, T('waren-hier-schon')), el('p', {}, el('b', {}, T('nicht-verloren')), ' ' + T('nicht-verloren-satz')), el('p', {}, T('oeffne-sie-links')), el('p', { klasse: 'neben' }, T('warum-sind-sie-weg'))));
}

export function ansichtProjekte(alle, { ordner, ohneSicherung, aeltereVersion, archivOffen, favoriten }, tun) {
  const projekte = alle.filter((x) => !kopfVon(x).archiviert_am);
  const abgelegt = alle.filter((x) => kopfVon(x).archiviert_am);
  const schalter = (id, wort, an, tu) => el('button', { type: 'button', id, 'aria-pressed': String(an), beiClick: tu }, wort);
  return el('main', { klasse: 'ablaufseite projektliste' }, el('h1', { id: 'projektlistentitel', tabindex: '-1' }, T('deine-projekte')), achtung(ohneSicherung, aeltereVersion), kacheln(ordner, tun, true),
    el('div', { klasse: 'umschalter projektschalter' + (archivOffen ? ' grau' : ''), role: 'group', 'aria-label': T('aktive-oder-archivierte') }, schalter('projekteaktiv', T('aktiv-2'), !archivOffen, () => tun.projektarchiv(false)), schalter('projektearchiv', T('archiv', ''), !!archivOffen, () => tun.projektarchiv(true))),
    archivOffen ? [el('p', { klasse: 'neben' }, T('archivierte-projekte-satz')), abgelegt.map((x) => projektkarte(x, tun, { archiv: true })), abgelegt.length ? null : el('p', {}, T('archiv-leer-projekte'))]
      : projekte.length ? gruppen(ordneProjekte(projekte, alle), tun, favoriten) : aeltereVersion ? null : el('p', {}, T('hier-ist-noch-kein-projekt')));
}
