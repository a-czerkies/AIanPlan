// Gemeinsame Teile aller Reiter: rechte Leiste, Filter, Archiv, Papierkorb, Eingabezeile und Knöpfe.
import { verlaufsfeld } from './testreiter.mjs';
import { ausDemTest } from './verknuepfung.mjs';
import { ST, N, T, jeSprache } from '../logik/sprache.mjs';
import { reiterName } from '../logik/team.mjs';
import { mehrzahl, el, farbpunkt, knopf, punktzeichen, statuswort, symbol, uhrzeit, zeitpunkt } from './bau.mjs';
import { passeHoehe } from './geruest.mjs';
import { fragenKnopf, fragenListe } from './pruefung.mjs';
import { FRIST_TAGE, REITER_ART, eintraegeVon, istAbgeschlossen, istEigenerStatus, istGestrichen, liegenMit, papierkorb, reiterZu, statusListe, statusName, statusfarbe, zusatzMit } from '../logik/eintraege.mjs';
import { kurzerTag } from '../logik/ideen.mjs';
import { istPm, textVon } from '../logik/projekt.mjs';
import { etappenKurz, etappenStand, etappenWort } from '../logik/plan.mjs';
import { SORTIERT, filterstand, gezeigt, mehrFiltern, mehrfilterteil, sortierwahl, zeitschilder } from './sortierung.mjs';
import { abschnittVon, alleAenderungen } from '../logik/ordnung.mjs';
import { trefferkennungen } from '../logik/suche.mjs';
import { geholtesZu, istZurueckgezogen, teilprojektVon } from '../logik/zuordnung.mjs';
import { tagWortLang } from '../logik/termine.mjs';
import { abgabehinweise, teilkopf } from './abgabe.mjs';

// ---------- Rechte Leiste ----------

const railknopf = (text, zahl, aktiv, tu, id, farbe) => el('button', { type: 'button', id, klasse: 'punkt' + (aktiv ? ' aktiv' : ''), 'aria-current': aktiv ? 'true' : null, beiClick: tu }, farbe ? farbpunkt(farbe) : null, el('span', { klasse: 'punktname' }, text), zahl === '' || zahl === null ? null : el('span', { klasse: 'klein' }, String(zahl)));

// Ein Eintrag in der Leiste rechts
export const randpunkt = (id, zeichen, name, zahl, aktiv, tu, info) => el('button', { type: 'button', id: 'rand-' + id, klasse: 'punkt' + (aktiv ? ' aktiv' : ''), title: info, 'aria-label': name + ', ' + info, 'aria-current': aktiv ? 'true' : null, beiClick: tu },
  zeichen ? punktzeichen(zeichen, 18) : null, el('span', { klasse: 'punktname' }, name), zahl ? el('span', { klasse: 'klein' }, zahl) : null);

// Steht unten in der Leiste und bleibt dort sichtbar, auch wenn sie rollt.
const papierkorbknopf = (zahl, aktiv, tun) => { const k = railknopf(T('papierkorb'), zahl, aktiv, () => tun.zeigeAblage('papierkorb'), 'zupapierkorb'); k.prepend(symbol('muell', 20)); return k; };

export function randleiste(daten, zustand, tun, mitte) {
  const art = REITER_ART[zustand.reiter];
  const archiv = zustand.ablage === 'archiv';
  const imArchiv = nachSuche(daten, eintraegeVon(daten, art, 'archiv'), zustand);

  return el('aside', { klasse: 'punkte' + (archiv ? ' grau' : ''), 'data-reiter': zustand.reiter, 'aria-label': T('punkte') },
    el('div', { klasse: 'umschalter' + (archiv ? ' grau' : ''), role: 'group', 'aria-label': T('aktive-oder-archivierte') },
      el('button', { type: 'button', id: 'zuaktiv', 'aria-pressed': String(!zustand.ablage), beiClick: () => tun.zeigeAblage(null) }, T('aktiv-2')),
      el('button', { type: 'button', id: 'zuarchiv', 'aria-pressed': String(archiv), beiClick: () => tun.zeigeAblage('archiv') }, T('archiv', ''))),
    SUCHBAR.includes(zustand.reiter) && zustand.ablage !== 'papierkorb' ? listensuche(daten, zustand, tun) : null,
    archiv ? el('div', { id: 'filterteil' }, archivfilter(daten, art, imArchiv, zustand, tun)) : mitte,
    el('div', { klasse: 'randfuss' }, papierkorbknopf(papierkorb(daten).length, zustand.ablage === 'papierkorb', tun)));
}

// Filter für Reiter mit Status. Bei „Änderungen“ sind es drei Abschnitte.
// Eigene Status stehen bei Aufgaben vor „Erledigt“.
const statusReihe = (daten, art) => (art === 'aufgabe' ? [...statusListe(daten, art)].sort((a, b) => a.ist_abschluss - b.ist_abschluss) : statusListe(daten, art));
const abschnitte = (daten, art) => (art === 'aenderung' ? [['offen', ST('Offen'), null], ['erledigt', ST('Erledigt'), 'gruen'], ['verworfen', ST('Verworfen'), null]] : statusReihe(daten, art).map((s) => [s.status_id, ST(s.name), statusfarbe(s)]));
// ---------- Suche in der Liste ----------

const SUCHBAR = ['Ideen', 'Änderungen', 'Aufgaben', 'Termine'];
// Das Wort gilt nur in dem Reiter, in dem es steht.
export const suchwort = (zustand) => { const s = zustand.listensuche; return s && s.reiter === zustand.reiter ? s.wort.trim() : ''; };
const nachSuche = (daten, liste, zustand) => { const treffer = trefferkennungen(daten, suchwort(zustand)); return treffer ? liste.filter((e) => treffer.has(e.eintrag_id)) : liste; };
function listensuche(daten, zustand, tun) {
  // „Meine Aufgaben“ ist zu lang für das Feld.
  const name = zustand.reiter === 'Aufgaben' ? T('in-aufgaben-suchen') : T('in-reiter-suchen', reiterName(daten, zustand.reiter));
  const setze = (wort) => { weg.hidden = !wort; tun.sucheInListe(wort); };
  const leere = () => { feld.value = ''; setze(''); feld.focus(); };
  const feld = el('input', { type: 'text', id: 'listensuche', placeholder: name, 'aria-label': name, 'aria-controls': 'eintragsliste', maxlength: 200, autocomplete: 'off', value: suchwort(zustand) ? zustand.listensuche.wort : '', beiInput: () => setze(feld.value), beiKeydown: (e) => { if (e.key === 'Escape' && feld.value) { e.preventDefault(); leere(); } } });
  const weg = el('button', { type: 'button', id: 'listensucheweg', 'aria-label': T('suche-leeren'), hidden: !feld.value, beiClick: leere }, '✕');
  return el('div', { klasse: 'listensuche', role: 'search' }, symbol('lupe', 19), feld, weg);
}
// Findet das Wort hier nichts, führt ein Knopf zur großen Suche.
export const nichtsGefunden = (zustand, tun) => el('div', { klasse: 'reihe', id: 'nichtsgefunden', role: 'status' }, el('p', {}, T('nichts-gefunden')), knopf(T('im-ganzen-projekt-suchen'), () => tun.sucheUeberall(suchwort(zustand)), 'rahmen', { id: 'ueberallsuchen' }));

// Was unter einem Filter zu sehen ist. Die Zahl am Filter zählt genau diese Zeilen.
const zeilenUnter = (daten, zustand, f) => {
  const jetzt = zustand.filter[zustand.reiter] === f;
  const liste = gefiltert(daten, { ...zustand, bleibt: jetzt ? zustand.bleibt : null, filter: { [zustand.reiter]: f } });
  return SORTIERT.includes(zustand.reiter) ? gezeigt(daten, liste, jetzt ? zustand : { ...zustand, neu: null }).liste : liste;
};
const punktfarbe = (farbe) => (farbe === 'gruen' || farbe === 'lila' ? farbe : 'leer');
export function filterleiste(daten, zustand, tun) {
  const art = REITER_ART[zustand.reiter];
  const zahl = (f) => zeilenUnter(daten, zustand, f).length;
  const an = (f) => !zustand.ablage && zustand.filter[zustand.reiter] === f;
  return el('div', { id: 'filterteil' }, leistentitel(T('filter')), railknopf(T('alle'), zahl('alle'), an('alle'), () => tun.setzeFilter('alle'), 'filter-alle', 'leer'),
    ...abschnitte(daten, art).map(([wert, name, farbe]) => railknopf(name, zahl(wert), an(wert), () => tun.setzeFilter(wert), 'filter-' + wert, punktfarbe(farbe))),
    art === 'aenderung' && !istPm(daten) ? railknopf(T('changelog'), '', an('changelog'), () => tun.setzeFilter('changelog'), 'filter-changelog') : null);
}

// Zurückgezogenes, das nie erledigt war, zählt bei keinem Status mit.
export const hatArchivstatus = (daten, e, status) => e.status_id === status && (istAbgeschlossen(daten, e) || !istZurueckgezogen(daten, e.eintrag_id));
function archivfilter(daten, art, imArchiv, zustand, tun) {
  const liste = statusListe(daten, art);
  if (!liste.length) return null;
  const drin = SORTIERT.includes(zustand.reiter) ? gezeigt(daten, imArchiv, zustand).liste : imArchiv;
  const zahl = (s) => drin.filter((e) => hatArchivstatus(daten, e, s.status_id)).length;
  const an = (f) => zustand.archivfilter === f;
  return [leistentitel(T('filter')), railknopf(T('alle'), drin.length, an('alle'), () => tun.setzeArchivfilter('alle'), 'archiv-alle', 'leer'),
    ...liste.filter((s) => s.ist_abschluss || zahl(s)).map((s) => railknopf(ST(s.name), zahl(s), an(s.status_id), () => tun.setzeArchivfilter(s.status_id), 'archiv-' + s.status_id, punktfarbe(statusfarbe(s)))),
    SORTIERT.includes(zustand.reiter) ? zustand.filterAuf ? [sortierwahl(zustand, tun), mehrfilterteil(zustand, tun)] : mehrFiltern(zustand, tun) : null];
}

// Knopf, der sich zu einem Namensfeld öffnet
export function namensfeld(knopftext, frage, zustand, tun, tu) {
  if (!zustand.namensfeld) return el('button', { type: 'button', id: 'hinzufuegen', klasse: 'punkt dazu', 'aria-expanded': 'false', beiClick: () => tun.namensfeldUm(true) }, knopftext);
  const f = el('input', { type: 'text', id: 'neuername', maxlength: 120, placeholder: frage, 'aria-label': frage, autocomplete: 'off' });
  return el('form', { klasse: 'namensform', novalidate: true, beiKeydown: (e) => { if (e.key === 'Escape') { e.preventDefault(); tun.namensfeldUm(false); } }, beiSubmit: (e) => { e.preventDefault(); if (f.value.trim()) tu(f.value); else f.focus(); } }, f,
    el('div', { klasse: 'reihe eng' }, el('button', { type: 'submit', klasse: 'knopf blau' }, T('hinzufuegen')), knopf(T('abbrechen'), () => tun.namensfeldUm(false))));
}

// Eine aufklappbare Gruppe, meist eine Etappe. gezeigt: der Titel, wenn er mehr ist als Text. laeuft: mit goldenem Rand. rang: Überschrift, innen eine Stufe tiefer
export function etappengruppe(id, titel, schild, auf, um, { laeuft = false, rang = 'h2', gezeigt = titel } = {}, ...inhalt) {
  return el('section', { klasse: 'aegruppe' + (auf ? ' auf' : '') + (laeuft ? ' laeuft' : ''), id: 'gruppe-' + id, 'aria-label': titel }, el(rang, {}, el('button', { type: 'button', klasse: 'gruppenknopf', id: 'gruppenknopf-' + id, 'aria-expanded': String(auf), beiClick: () => um(!auf) }, el('span', { 'aria-hidden': 'true' }, auf ? '▼' : '▶\uFE0E'), el('span', { klasse: 'luecke' }, gezeigt), schild)), auf ? el('div', { klasse: 'gruppeninhalt' }, ...inhalt) : null);
}
export const gruppenschild = (text, art = '') => el('span', { klasse: 'schild' + (art ? ' ' + art + 'schild' : '') }, text);

// Die Etappen rechts in der Leiste. Ein Klick klappt die Etappe auf und rollt zu ihr.
const ETAPPENPUNKT = { Abgenommen: 'gut', 'Läuft': 'laeuft', Gesperrt: 'leer' };
export const etappenpunkt = (d, e, stand, tu) => randpunkt(e.eintrag_id, ETAPPENPUNKT[etappenStand(d, e)], etappenKurz(d, e), '', false, tu, stand);
export const leistentitel = (text) => el('h3', {}, text);

// ---------- Mitte ----------

export function gefiltert(daten, zustand) {
  const f = zustand.filter[zustand.reiter];
  const art = REITER_ART[zustand.reiter];
  return nachSuche(daten, art === 'aenderung' ? alleAenderungen(daten) : eintraegeVon(daten, art), zustand).filter((e) => f === 'alle' || abschnittVon(daten, e) === f || zustand.bleibt === e.eintrag_id);
}

export function filterName(daten, zustand) {
  const x = abschnitte(daten, REITER_ART[zustand.reiter]).find(([wert]) => wert === zustand.filter[zustand.reiter]);
  return x ? x[1] : T('alle');
}

// Mit { satz, knoepfe, ohneFrage } steht der Satz unter dem Titel und darunter eine Reihe großer Knöpfe.
export const titelreihe = (daten, titel, zustand, tun, ...mehr) => (mehr.length === 1 && mehr[0] && !(mehr[0] instanceof Element) ? titelblock(daten, titel, zustand, tun, mehr[0]) : [
  el('div', { klasse: 'titelreihe' }, el('h1', { id: 'punkttitel', tabindex: '-1' }, titel), ...mehr.filter((x) => x && x.classList.contains('infozeichen')), el('div', { klasse: 'luecke' }), ...mehr.filter((x) => x && !x.classList.contains('infozeichen')), fragenKnopf(daten, zustand.fragenOffen, tun)),
  zustand.fragenOffen ? fragenListe(daten, zustand.reiter, tun) : null]);
function titelblock(daten, titel, zustand, tun, { satz = '', knoepfe = null, ohneFrage = false, info = null }) {
  const frage = ohneFrage || daten.PROJEKT[0].mit_ki === false ? null : fragenKnopf(daten, zustand.fragenOffen, tun);
  if (frage) frage.classList.add('gross');
  const reihe = [knoepfe, frage].flat(3).filter(Boolean);
  return [el('div', { klasse: 'seitenkopf reiterkopf' }, el('div', { klasse: 'reihe eng' }, el('h1', { id: 'punkttitel', tabindex: '-1' }, titel), info), satz ? el('p', { klasse: 'neben' }, satz) : null, reihe.length ? el('div', { klasse: 'reihe eng' }, reihe) : null),
    frage && zustand.fragenOffen ? fragenListe(daten, zustand.reiter, tun) : null];
}

// Karte zum schnellen Eintragen: Name, Feld und „Hinzufügen“
export function neufeld(name, platz, tu) {
  const f = el('input', { type: 'text', id: 'neuereintrag', placeholder: platz, autocomplete: 'off', maxlength: 300, 'data-eintrag': name });
  return el('form', { klasse: 'karte neufeld', novalidate: true, beiSubmit: (e) => { e.preventDefault(); const x = f.value; if (!x.trim()) { f.focus(); return; } f.value = ''; tu(x); } }, el('label', { klasse: 'feld' }, el('b', {}, name), f), el('button', { type: 'submit', klasse: 'knopf blau' }, T('hinzufuegen')));
}

// Der Titel ist direkt im Feld änderbar. Leer bleibt er nie.
export function titelfeld(e, tun, gestrichen = false) {
  const f = el('textarea', { rows: 1, klasse: 'titelfeld' + (gestrichen ? ' durch' : ''), id: 'titel-' + e.eintrag_id, 'aria-label': T('titel'), title: T('titel-aendern'), maxlength: 300, value: N(e), autocomplete: 'off', beiInput: () => { if (/[\r\n]/.test(f.value)) f.value = f.value.replace(/\s*[\r\n]+\s*/g, ' '); passeHoehe(f); tun.setzeTitel(e.eintrag_id, f.value); }, beiChange: () => { f.value = N(e); }, beiKeydown: (x) => { if (x.key === 'Enter' && !x.isComposing) { x.preventDefault(); f.blur(); } } });
  return f;
}

export const knopfwahl = (name, werte, jetzt, tu) => el('div', { klasse: 'feld', role: 'group', 'aria-label': name }, el('b', {}, name), el('div', { klasse: 'reihe eng' }, werte.map(([wert, text]) => knopf(text, () => tu(wert), 'wahl', { id: 'wahl-' + name + '-' + wert, 'aria-pressed': String(wert === jetzt) }))));

// Kopf der Einzelheiten: Status als Reihe zum Umschalten, rechts „Schließen“
export const zuKnopf = (tun) => knopf(T('schliessen-kreuz'), () => tun.waehleEintrag(null), '', { id: 'detailzu', 'aria-label': T('schliessen') });
export const statuskopf = (daten, e, tun) => (teilprojektVon(daten, e.eintrag_id) ? teilkopf(daten, e, tun) : statusreihe(daten, e, tun));
// Nur der gewählte Status trägt Farbe und Zeichen. Jeder Knopf hält Platz für die fette Schrift frei, damit die Leiste beim Umschalten nicht springt.
const STATUSZEICHEN = { gruen: 'haken', lila: 'uhr', hell: 'kreuz' };
function statusknopf(s, an, tu) {
  const farbe = statusfarbe(s);
  return el('button', { type: 'button', id: 'wahl-Status-' + s.status_id, klasse: an ? 'gewaehlt s-' + farbe : null, 'aria-pressed': String(an), beiClick: tu }, an ? symbol(STATUSZEICHEN[farbe] || 'kreis', 18) : null, el('span', { klasse: 'leistenwort', 'data-wort': ST(s.name) }, ST(s.name)));
}
const statusreihe = (daten, e, tun) => el('div', { klasse: 'reihe detailkopf' }, el('div', { klasse: 'feld', role: 'group', 'aria-label': T('status') }, el('b', {}, T('status')), el('div', { klasse: 'umschalter statusleiste' }, statusReihe(daten, e.art).map((s) => statusknopf(s, s.status_id === e.status_id, () => tun.setzeStatus(e.eintrag_id, s.status_id))))), zuKnopf(tun));
// Wer gerade in der Liste schreibt, behält sein Feld. Sonst wird sie beim Tippen in den Einzelheiten mit erneuert.
export const frischeMitte = (wo, baue) => (document.activeElement && document.activeElement.closest(wo) ? [] : [[wo, baue()]]);
export const detailtitel = (text, tun) => el('div', { klasse: 'reihe detailkopf' }, el('h2', { klasse: 'luecke' }, text), zuKnopf(tun));
// Links die Liste, rechts die Einzelheiten. Bei wenig Platz stehen sie darunter.
export const einzelheiten = (e, name, ...inhalt) => el('section', { klasse: 'detail', id: 'einzelheiten', tabindex: '-1', 'data-eintrag': e.eintrag_id, 'aria-label': name }, ...inhalt.flat(4));
export const mitEinzelheiten = (links, detail) => (detail ? el('div', { klasse: 'mitdetail' }, el('div', { klasse: 'detailliste' }, links), detail) : links);
// Eine Zeile der Liste, solange daneben Einzelheiten offen sind
export const kurzzeile = (e, gewaehlt, info, tun, klasse = '') => el('button', { type: 'button', klasse: 'kurzzeile ' + klasse + (gewaehlt ? ' gewaehlt' : ''), id: 'zeile-' + e.eintrag_id, 'aria-current': gewaehlt ? 'true' : null, beiClick: () => tun.waehleEintrag(e.eintrag_id) }, el('b', { 'data-name-von': e.eintrag_id }, N(e)), info.length ? el('span', { klasse: 'klein' }, info.join(' · ')) : null);
// Ein Klick irgendwo auf die Zeile öffnet die Einzelheiten. Knöpfe und Felder darin tun nur ihr Eigenes, und wer Text markiert, öffnet nichts.
export function zeilenklick(zeile, e, tun) {
  if (e.ablage !== 'aktiv') return zeile;
  zeile.classList.add('klickbar');
  zeile.addEventListener('click', (x) => {
    const auswahl = getSelection();
    if (x.target.closest('button, a, input, select, textarea, label, summary') || (auswahl && !auswahl.isCollapsed && auswahl.rangeCount && auswahl.getRangeAt(0).intersectsNode(zeile))) return;
    tun.waehleEintrag(e.eintrag_id);
  });
  return zeile;
}
export const bearbeitenKnopf = (e, tun) => knopf(T('bearbeiten'), () => tun.waehleEintrag(e.eintrag_id), '', { id: 'zeile-' + e.eintrag_id, 'aria-label': T('bearbeiten-2') + N(e) });
export const loeschKnopf = (e, tun) => knopf(T('loeschen'), () => tun.legeAb(e.eintrag_id, 'papierkorb'), 'rahmenrot', { sperre: tun.sperrtLoeschen(e.eintrag_id), id: 'loesche-' + e.eintrag_id, 'aria-label': T('loeschen-2', N(e)) });
export const detailende = (e, tun) => el('div', { klasse: 'reihe eng' }, knopf(T('archivieren'), () => tun.legeAb(e.eintrag_id, 'archiv'), '', { 'aria-label': T('archivieren-2', N(e)) }), el('div', { klasse: 'luecke' }), loeschKnopf(e, tun));

export function textfeld(name, wert, tu, mehr = {}) {
  const t = el('textarea', { klasse: 'niedrig', beiInput: () => tu(t.value), ...mehr });
  t.value = wert || '';
  return el('label', { klasse: 'feld' }, el('b', {}, name), t);
}

export const notizfeld = (daten, e, name, tun, mehr = {}) => textfeld(name, textVon(daten, e.eintrag_id), (x) => tun.schreibe(e.eintrag_id, x), mehr);

// Immer rechts und immer in dieser Reihenfolge: Bearbeiten, Archivieren, Löschen. Alles andere steht links.
// bearbeiten: [läuft gerade, tu, Kennung]. davor: Knöpfe, die auch nach rechts gehören, aber vor diesen dreien stehen.
const ablageknopf = (text, tu, mehr, klasse = '') => el('button', { type: 'button', klasse: 'knopf werkzeug ' + klasse, beiClick: tu, ...mehr }, text);
export const ablageknoepfe = (e, tun, { bearbeiten = null, links = [], davor = [] } = {}) => el('div', { klasse: 'reihe eng ablageknoepfe' }, ...links, el('div', { klasse: 'werkzeuge' }, ...davor,
  bearbeiten ? ablageknopf(bearbeiten[0] ? T('fertig-bearbeitet') : T('bearbeiten'), bearbeiten[1], { id: bearbeiten[2], sperre: bearbeiten[3], 'aria-label': (bearbeiten[0] ? T('fertig-bearbeitet-2') : T('bearbeiten-2')) + N(e) }) : null,
  e.ablage === 'archiv' ? ablageknopf(T('zurueckholen'), () => tun.holeZurueck(e.eintrag_id), { 'aria-label': T('zurueckholen-2', N(e)) }) : ablageknopf(T('archivieren'), () => tun.legeAb(e.eintrag_id, 'archiv'), { 'aria-label': T('archivieren-2', N(e)) }), ablageknopf(T('loeschen'), () => tun.legeAb(e.eintrag_id, 'papierkorb'), { sperre: tun.sperrtLoeschen(e.eintrag_id), 'aria-label': T('loeschen-2', N(e)) }, 'rahmenrot')));

// ---------- Archiv und Papierkorb ----------

const EINZELWORT = jeSprache(() => ({ vorgabe: T('vorgabe-wort'), ansicht: T('entwurf-wort'), etappe: T('etappe-wort'), test: T('test'), idee: T('idee-wort'), aenderung: T('aenderung'), aufgabe: T('aufgabe'), entscheidung: T('entscheidung-wort') }));

const kurz = (x) => (x.length > 400 ? x.slice(0, 400).trimEnd() + ' …' : x);

function inhaltKurz(daten, e) {
  const z = zusatzMit(daten, e.eintrag_id);
  return kurz([textVon(daten, e.eintrag_id), ...{ aufgabe: [z.quelle], idee: [z.grund], aenderung: [z.soll], etappe: [z.inhalt], test: [z.vorgehen], entscheidung: [z.grund] }[e.art] || []].filter(Boolean).join('\n')) || '';
}

// „heute, 10:14“, „gestern“ oder „am 20.12.“
function wannGeloescht(zeit) {
  const d = new Date(zeit);
  const vor = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 86400000);
  return vor <= 0 ? T('geloescht-heute', uhrzeit(zeit)) : vor === 1 ? T('geloescht-gestern') : T('geloescht-am', kurzerTag(zeit));
}
function geloescht(d, e, tests, zustand, tun) {
  const etappe = e.art === 'test' ? d.EINTRAG.find((x) => x.eintrag_id === zusatzMit(d, e.eintrag_id).etappe_id) : null;
  const was = etappe ? T('test-aus-etappe', etappenWort(d, etappe)) : EINZELWORT[e.art];
  return el('article', { klasse: 'karte geloeschtes' + (e.eintrag_id === zustand.gesucht ? ' gesucht' : ''), id: 'abgelegt-' + e.eintrag_id, 'aria-label': N(e), tabindex: e.eintrag_id === zustand.gesucht ? '-1' : null },
    el('div', {}, el('b', {}, N(e)), el('span', { klasse: 'neben' }, was + ', ' + wannGeloescht(e.abgelegt_am) + (tests ? ', ' + T('mit-tests', mehrzahl(tests, T('test-klein'), T('tests-klein'))) : ''))),
    knopf(T('zurueckholen'), () => tun.holeZurueck(e.eintrag_id), '', { 'aria-label': T('zurueckholen-2', N(e)) }), knopf(T('endgueltig-loeschen-2'), () => tun.loescheEndgueltig(e.eintrag_id), 'rahmenrot', { 'aria-label': T('endgueltig-loeschen-3', N(e)) }));
}

// verknuepft: liefert zu einem Eintrag seine Verknüpfungszeile oder null
export function ansichtAblage(p, zustand, tun, leiste, verknuepft = () => null) {
  const d = p.daten;
  const imArchiv = zustand.ablage === 'archiv';
  const art = REITER_ART[zustand.reiter];
  const f = zustand.archivfilter;
  const sortiert = imArchiv && SORTIERT.includes(zustand.reiter);
  const roh = imArchiv ? nachSuche(d, eintraegeVon(d, art, 'archiv'), zustand).filter((e) => f === 'alle' || hatArchivstatus(d, e, f)) : papierkorb(d);
  const leer = () => (suchwort(zustand) ? nichtsGefunden(zustand, tun) : el('p', {}, T('in-diesem-abschnitt-ist')));
  const stand = sortiert ? gezeigt(d, roh, zustand) : { liste: roh, alle: roh.length };
  const { liste } = stand;
  const zeile = (e) => {
    const tests = liegenMit(d, e).length;
    if (!imArchiv) return geloescht(d, e, tests, zustand, tun);
    if (art === 'vorgabe') return el('article', { klasse: 'karte geloeschtes grau' + (e.eintrag_id === zustand.gesucht ? ' gesucht' : ''), id: 'abgelegt-' + e.eintrag_id, 'aria-label': N(e), tabindex: e.eintrag_id === zustand.gesucht ? '-1' : null },
      el('div', {}, el('b', {}, N(e)), el('span', { klasse: 'neben' }, T('archiviert-2') + zeitpunkt(e.abgelegt_am))),
      knopf(T('zurueckholen'), () => tun.holeZurueck(e.eintrag_id), '', { 'aria-label': T('zurueckholen-2', N(e)) }), knopf(T('loeschen'), () => tun.legeAb(e.eintrag_id, 'papierkorb'), 'rahmenrot', { 'aria-label': T('loeschen-2', N(e)) }));
    const text = inhaltKurz(d, e);
    const z = zusatzMit(d, e.eintrag_id);
    const etappe = d.EINTRAG.find((x) => x.eintrag_id === z.etappe_id);
    const grund = d.STATUS.some((s) => s.status_id === e.status_id && s.name === 'Verworfen') ? z.grund : '';
    const info = grund || (etappe ? etappenWort(d, etappe) : tests ? T('mit-tests', mehrzahl(tests, T('test-klein'), T('tests-klein'))) : '');
    const fertig = istAbgeschlossen(d, e) && !grund && statusfarbe(d.STATUS.find((s) => s.status_id === e.status_id)) === 'gruen';
    const name = el('b', {}, N(e));
    // Vom Hauptprojekt zurückgezogen: Offen oder überfällig ist so ein Eintrag nicht mehr. War er schon erledigt, bleibt das dabei stehen.
    const weg = istZurueckgezogen(d, e.eintrag_id) ? geholtesZu(d, e.eintrag_id).zurueckgezogen_am : null;
    const zu = istAbgeschlossen(d, e);
    return el('article', { klasse: 'karte geloeschtes grau' + (e.eintrag_id === zustand.gesucht ? ' gesucht' : ''), id: 'abgelegt-' + e.eintrag_id, 'aria-label': N(e), title: T('archiviert-2') + zeitpunkt(e.abgelegt_am), tabindex: e.eintrag_id === zustand.gesucht ? '-1' : null },
      text && text !== grund ? el('details', { klasse: 'archivtext' }, el('summary', {}, name), el('div', { klasse: 'fliess' }, text)) : el('div', {}, name), info ? el('span', { klasse: 'neben' }, info) : null, sortiert && !weg ? zeitschilder(d, e) : null, weg ? gruppenschild(T('archiv-zurueckgezogen-am', tagWortLang(weg))) : null, e.status_id && (!weg || zu) ? el('span', { klasse: 'schild' + (fertig ? ' gutschild' : '') }, (fertig ? '✓ ' : '') + ST(statusName(d, e))) : null,
      knopf(T('zurueckholen'), () => tun.holeZurueck(e.eintrag_id), '', { 'aria-label': T('zurueckholen-2', N(e)) }), knopf(T('loeschen'), () => tun.legeAb(e.eintrag_id, 'papierkorb'), 'rahmenrot', { sperre: tun.sperrtLoeschen(e.eintrag_id), 'aria-label': T('loeschen-2', N(e)) }), verknuepft(e), ausDemTest(d, e, tun), art === 'test' && d.TESTERGEBNIS.some((x) => x.test_id === e.eintrag_id) ? el('details', { klasse: 'archivverlauf', open: e.eintrag_id === zustand.gesucht }, el('summary', {}, T('verlauf')), verlaufsfeld(d, e, zustand, tun, true)) : null, abgabehinweise(d, e.eintrag_id));
  };
  return el('div', { klasse: 'zweiteilig' }, el('main', { klasse: 'mitte' + (imArchiv ? ' imarchiv' : '') },
    el('h1', { id: 'punkttitel' }, imArchiv ? art === 'vorgabe' ? T('vorgaben-archiv') : T('reiter-archiv', reiterName(d, zustand.reiter)) : T('papierkorb')),
    el('p', { klasse: 'neben' }, imArchiv ? T({ vorgabe: 'ausgeblendet-punkt', aenderung: 'archiv-aenderungen' }[art] || 'ausgeblendet-und-nicht-in') : T('geloeschtes-aus-allen', FRIST_TAGE)),
    imArchiv && SUCHBAR.includes(zustand.reiter) ? el('div', { klasse: 'stapel eng', id: 'eintragsliste' }, sortiert ? filterstand(stand, tun) : null, liste.map(zeile), stand.alle ? null : leer()) : liste.length ? liste.map(zeile) : el('p', {}, imArchiv ? T('in-diesem-abschnitt-ist') : T('hier-liegt-nichts'))), leiste);
}

// Eine leere Seite sagt, wozu sie da ist. In einem leeren Abschnitt führt ein Knopf zu allem anderen.
export const leererAbschnitt = (daten, zustand, tun, was) => (suchwort(zustand) ? nichtsGefunden(zustand, tun) : eintraegeVon(daten, REITER_ART[zustand.reiter]).length ? el('div', { klasse: 'reihe' }, el('p', { klasse: 'neben' }, T('im-abschnitt-steht', filterName(daten, zustand), was)), knopf(T('alle-ansehen'), () => tun.setzeFilter('alle'), 'rahmen', { id: 'alleansehen' })) : null);
export const angelegtText = (e) => kurzerTag(e.angelegt_am);
export const istOffen = (daten, e) => !istAbgeschlossen(daten, e);
