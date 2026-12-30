// Reiter „Ideen“: ein Merkzettel. Aus einer Idee wird auf Knopfdruck ein Wunsch oder eine Aufgabe.
import { N, ST, T, W, jeSprache } from '../logik/sprache.mjs';
import { el, knopf } from './bau.mjs';
import { anhangblock } from './anhaenge.mjs';
import { angelegtText, bearbeitenKnopf, detailende, detailtitel, einzelheiten, filterleiste, frischeMitte, gefiltert, istOffen, kurzzeile, leererAbschnitt, mitEinzelheiten, neufeld, notizfeld, randleiste, titelreihe, zeilenklick } from './liste.mjs';
import { titelMitName } from './paar.mjs';
import { kaertchenreihe } from './verknuepfung.mjs';
import { bautKi, istPm, anhaengeVon } from '../logik/projekt.mjs';
import { eintragMit, statusName, zusatzMit } from '../logik/eintraege.mjs';
import { STUFEN, beziehungVon, kurzerTag } from '../logik/ideen.mjs';
import { reiterName } from '../logik/team.mjs';
import { frischeLeiste } from './sortierung.mjs';

const IDEENHILFE = jeSprache(() => ({ 'Später': T('gut-aber-nicht-jetzt'), 'Übernommen': T('uebernommen-hilfe'), Verworfen: T('der-grund-bleibt-stehen') }));
const mitKiAn = (d) => bautKi(d);

// Zwei Wege, jeder in der Farbe des Reiters, in den er führt. Gebaut wird dabei noch nichts.
function woraus(d, e, tun) {
  const ki = mitKiAn(d);
  const als = (art, id, text, satz, reiter) => el('div', { klasse: 'ideenweg', 'data-reiter': reiter }, knopf(text, () => tun.uebernimmIdee(e.eintrag_id, art), 'rahmen hoch', { id: id + e.eintrag_id, 'aria-label': text + ': ' + N(e) }), el('p', {}, satz));
  return [el('div', { klasse: 'ideenwege' }, als('aenderung', 'alsaenderung-', T('in-aenderung-umwandeln'), T(istPm(d) ? 'pm-umgewandelt-aenderung' : ki ? 'umgewandelt-aenderung' : 'umgewandelt-aenderung-selbst'), 'Änderungen'),
    als('aufgabe', 'alsaufgabe-', T('in-aufgabe-umwandeln'), T(ki ? 'umgewandelt-aufgabe' : 'umgewandelt-aufgabe-selbst', reiterName(d, 'Aufgaben')), 'Aufgaben')),
  ki ? el('p', {}, el('b', {}, T('nicht-sicher')), ' ', T('beschreib-die-idee-der-ki')) : null];
}

function statusknoepfe(d, e, tun) {
  const id = e.eintrag_id;
  const s = statusName(d, e);
  return [s === 'Neu' ? knopf(T('spaeter'), () => tun.ideeStatus(id, 'Später'), '', { id: 'spaeter-' + id, 'aria-label': T('spaeter-2', N(e)) }) : knopf(T('wieder-aufnehmen'), () => tun.ideeStatus(id, 'Neu'), '', { id: 'wieder-' + id, 'aria-label': T('wieder-aufnehmen-2', N(e)) }),
    istOffen(d, e) ? knopf(T('verwerfen'), () => tun.ideeStatus(id, 'Verworfen'), 'rahmenrot', { id: 'verwirf-' + id, 'aria-label': T('verwerfen-2', N(e)) }) : null];
}

const verworfen = (d, e) => statusName(d, e) === 'Verworfen';
function grundfeld(d, e, tun) {
  const f = el('input', { type: 'text', id: 'grund-' + e.eintrag_id, maxlength: 500, value: zusatzMit(d, e.eintrag_id).grund || '', autocomplete: 'off', beiInput: () => tun.setzeFeld(e.eintrag_id, 'grund', f.value) });
  return el('label', { klasse: 'feld' }, el('b', {}, T('grund')), f);
}

// Was aus der Idee geworden ist
function ergebnis(d, e, zustand, tun) {
  const wohin = beziehungVon(d, e.eintrag_id, 'umgewandelt in');
  const ziel = wohin && eintragMit(d, wohin.nach_id);
  if (ziel) return kaertchenreihe(d, [ziel], zustand, tun, T('uebernommen-am', kurzerTag(wohin.angelegt_am)));
  return wohin || statusName(d, e) === 'Übernommen' ? el('p', { klasse: 'neben' }, wohin ? T('uebernommen-am', kurzerTag(wohin.angelegt_am)) + ' ' + T('die-kopie-ist-geloescht') : T('die-kopie-gibt-es-nicht')) : null;
}

function ideenkarte(d, e, zustand, tun) {
  const neu = statusName(d, e) === 'Neu';
  const klein = !neu && istOffen(d, e);
  const mehr = [neu ? woraus(d, e, tun) : null, ergebnis(d, e, zustand, tun), verworfen(d, e) ? grundfeld(d, e, tun) : null];
  return zeilenklick(el('article', { klasse: (klein ? 'eintragszeile' : 'karte ideenkarte') + (zustand.gesucht === e.eintrag_id ? ' gesucht' : ''), id: 'karte-' + e.eintrag_id, 'aria-label': N(e) },
    klein ? [el('b', { klasse: 'luecke' }, N(e)), bearbeitenKnopf(e, tun), statusknoepfe(d, e, tun)] : [el('div', { klasse: 'reihe eng' }, el('h2', { klasse: 'luecke' }, N(e)), bearbeitenKnopf(e, tun), statusknoepfe(d, e, tun)), mehr]), e, tun);
}

const angaben = (d, e) => { const z = zusatzMit(d, e.eintrag_id); return [z.nutzen ? T('nutzen') + ' ' + W(z.nutzen) : '', z.aufwand ? T('aufwand') + ' ' + W(z.aufwand) : '', statusName(d, e) === 'Neu' ? '' : ST(statusName(d, e)), anhaengeVon(d, e.eintrag_id).length ? T('mit-anhang') : ''].filter(Boolean); };

function ideendetail(d, e, zustand, tun) {
  const id = e.eintrag_id;
  const z = zusatzMit(d, id);
  const stufe = (feld, name) => { const s = el('select', { id: feld + '-' + id, beiChange: () => tun.setzeWahl(id, feld, s.value || null) }, ['', ...STUFEN[feld]].map((w) => el('option', { value: w }, W(w || 'offen')))); s.value = z[feld] || ''; return el('label', { klasse: 'feld' }, el('b', {}, name), s); };
  return einzelheiten(e, T('einzelheiten-zur-idee'), detailtitel(T('einzelheiten'), tun), titelMitName(d, e, T('idee-wort'), zustand, tun),
    notizfeld(d, e, T('beschreibung'), tun, { id: 'beschreibung-' + id, placeholder: T('worum-geht-es-und-wem') }),
    el('div', { klasse: 'zweispaltig' }, stufe('nutzen', T('nutzen')), stufe('aufwand', T('aufwand'))),
    el('div', { klasse: 'feld' }, el('b', {}, T('links-und-anhaenge')), anhangblock(d, id, zustand, tun, T('datei-hierher'))),
    istOffen(d, e) ? [el('b', {}, T('was-soll-daraus-werden')), woraus(d, e, tun)] : ergebnis(d, e, zustand, tun), verworfen(d, e) ? grundfeld(d, e, tun) : null,
    el('div', { klasse: 'reihe eng' }, statusknoepfe(d, e, tun)), detailende(e, tun), el('p', { klasse: 'klein' }, (z.von_ki ? T('von-einer-ki') : T('von-dir')) + angelegtText(e)));
}

// Unter „Alle“ stehen alle Abschnitte nacheinander, sonst genau das, was der Filter sagt.
function abschnitteIdeen(d, zustand) {
  const alle = gefiltert(d, { ...zustand, bleibt: null, filter: { Ideen: 'alle' } });
  const von = (s) => alle.filter((e) => statusName(d, e) === s);
  if (zustand.filter.Ideen === 'alle') { const eigene = [...new Set(alle.map((e) => statusName(d, e)))].filter((s) => !['Neu', 'Später', 'Übernommen', 'Verworfen'].includes(s)); return [[null, von('Neu')], ...['Später', ...eigene, 'Übernommen', 'Verworfen'].map((s) => [s, von(s)])].filter(([, l]) => l.length); }
  return [[null, gefiltert(d, zustand)]];
}

function ideenliste(d, zustand, tun) {
  const teile = abschnitteIdeen(d, zustand);
  const wahl = zustand.wahl.Ideen;
  const neben = !!eintragMit(d, wahl);
  return el('div', { klasse: 'stapel', id: 'eintragsliste' }, teile.map(([s, liste]) => [s ? [el('h2', { klasse: 'abschnittstitel' }, ST(s)), IDEENHILFE[s] && !neben ? el('p', { klasse: 'neben' }, IDEENHILFE[s]) : null] : null,
    liste.map((e) => (neben ? kurzzeile(e, wahl === e.eintrag_id, angaben(d, e), tun) : ideenkarte(d, e, zustand, tun)))]), teile.some(([, l]) => l.length) ? null : leererAbschnitt(d, zustand, tun, T('keine-idee')));
}

const ideenrand = (d, zustand, tun) => randleiste(d, zustand, tun, filterleiste(d, zustand, tun));
export const frischIdeen = (p, zustand, tun) => [...frischeMitte('#eintragsliste', () => ideenliste(p.daten, zustand, tun)), ...frischeLeiste(zustand, tun, () => ideenrand(p.daten, zustand, tun))];

export function ansichtIdeen(p, zustand, tun) {
  const d = p.daten;
  const alle = zustand.filter.Ideen === 'alle';
  const s = (d.STATUS.find((x) => x.status_id === zustand.filter.Ideen) || { name: 'Neu' }).name;
  const e = eintragMit(d, zustand.wahl.Ideen);
  return el('div', { klasse: 'zweiteilig' }, el('main', { klasse: 'mitte' }, titelreihe(d, alle || s === 'Neu' ? W('Ideen') : T('ideen', ST(s)), zustand, tun, { satz: (!alle && IDEENHILFE[s]) || (mitKiAn(d) ? T('merkzettel') : T('merkzettel-ohne')), ohneFrage: !alle && s !== 'Neu' }),
    mitEinzelheiten([alle || s === 'Neu' ? neufeld(T('neue-idee'), T('was-faellt-dir-ein'), tun.neueIdee) : null, ideenliste(d, zustand, tun)], e && e.ablage === 'aktiv' ? ideendetail(d, e, zustand, tun) : null)), ideenrand(d, zustand, tun));
}
