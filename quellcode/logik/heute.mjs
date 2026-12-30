// „Heute“: höchstens fünf Aufgaben, ohne KI auch Änderungen, aus allen Projekten auf diesem Rechner. Reine Logik.
import { T, jeSprache } from './sprache.mjs';
import { eintraegeVon, istAbgeschlossen, istErledigtAn, partnerVon, zusatzMit } from './eintraege.mjs';
import { darfHeute } from './personen.mjs';
import { bautKi, zeitstempel } from './projekt.mjs';

export const PLAETZE = 5;
const zwei = (n) => String(n).padStart(2, '0');

export const heuteTag = (d = new Date()) => d.getFullYear() + '-' + zwei(d.getMonth() + 1) + '-' + zwei(d.getDate());

const MONATE = jeSprache(() => ([T('januar'), T('februar'), T('maerz'), T('april'), T('mai'), T('juni'), T('juli'), T('august'), T('september'), T('oktober'), T('november'), T('dezember')]));
function tagText(tag, heute) {
  const [j, m, t] = tag.split('-').map(Number);
  return t + '. ' + MONATE[m - 1] + (j === Number(heute.slice(0, 4)) ? '' : ' ' + j);
}

// Eine beschädigte Projektdatei darf die Startseite nicht lahmlegen.
const istTag = (x) => typeof x === 'string' && /^\d{4}-(0[1-9]|1[0-2])-\d\d$/.test(x);

export function faelligText(faellig, heute = heuteTag()) {
  if (!istTag(faellig)) return T('ohne-termin');
  if (faellig === heute) return T('faellig-heute-2');
  return (faellig < heute ? T('ueberfaellig-seit-2') : T('bis-2')) + tagText(faellig, heute);
}

// Ohne KI kommen Änderungen dazu. Mit KI nur, was heute noch einen Platz belegt.
// Heute Erledigtes bleibt bis zum Tagesende stehen, auch wenn die Änderung schon im Archiv liegt.
function heuteEintraege(daten, tag) {
  const heute = (e) => (zusatzMit(daten, e.eintrag_id) || {}).heute_am === tag;
  const ki = bautKi(daten);
  const aenderungen = [...eintraegeVon(daten, 'aenderung').filter((e) => !ki || heute(e)), ...daten.EINTRAG.filter((e) => e.art === 'aenderung' && e.ablage === 'archiv' && heute(e) && istErledigtAn(daten, e))];
  // Von einem Paar erscheint nur eine Seite: die auf „Heute“, sonst die Aufgabe.
  const weg = new Set();
  for (const e of aenderungen) { const p = partnerVon(daten, e.eintrag_id); if (p && p.ablage === 'aktiv') weg.add(heute(e) && !heute(p) ? p : e); }
  return [...eintraegeVon(daten, 'aufgabe').filter((e) => darfHeute(daten, e)), ...aenderungen.filter((e) => darfHeute(daten, e))].filter((e) => !weg.has(e));
}
const aufgabenAus = (projekte, tag) => projekte.filter((x) => !x.daten.PROJEKT[0].archiviert_am).flatMap(({ id, daten }) => heuteEintraege(daten, tag).map((e) => ({ projektId: id, projekt: daten.PROJEKT[0], daten, eintrag: e, titel: e.titel ? String(e.titel) : T('ohne-titel-2'), aufgabe: zusatzMit(daten, e.eintrag_id), fertig: istAbgeschlossen(daten, e) }))).filter((x) => x.aufgabe);

// projekte: Liste aus { id, daten }. Was gestern gewählt war, steht heute wieder zur Auswahl.
export function heuteStand(projekte, tag = heuteTag()) {
  const alle = aufgabenAus(projekte, tag);
  const heute = alle.filter((x) => x.aufgabe.heute_am === tag).sort((a, b) => (a.aufgabe.heute_rang || 0) - (b.aufgabe.heute_rang || 0));
  const frist = (x) => (istTag(x.aufgabe.faellig_am) ? x.aufgabe.faellig_am : '9999');
  const auswahl = alle.filter((x) => x.aufgabe.heute_am !== tag && !x.fertig).sort((a, b) => (frist(a) < frist(b) ? -1 : frist(a) > frist(b) ? 1 : a.titel.localeCompare(b.titel, 'de')));
  return { heute, auswahl, voll: heute.length >= PLAETZE, naechsterRang: Math.max(0, ...heute.map((x) => x.aufgabe.heute_rang || 0)) + 1 };
}

// Ein Paar belegt einen Platz, egal an welcher Seite er steht.
export const istHeute = (daten, id, tag = heuteTag()) => [id, (partnerVon(daten, id) || { ablage: '' }).ablage === 'aktiv' ? partnerVon(daten, id).eintrag_id : null].some((x) => x && zusatzMit(daten, x).heute_am === tag);
// tag: null nimmt die Aufgabe oder Änderung von „Heute“, von einem Paar beide Seiten.
export function legeAufHeute(daten, id, tag, rang, jetzt = zeitstempel()) {
  const p = partnerVon(daten, id);
  if (p) Object.assign(zusatzMit(daten, p.eintrag_id), { heute_am: null, heute_rang: null });
  Object.assign(zusatzMit(daten, id), { heute_am: tag, heute_rang: tag ? rang : null });
  daten.PROJEKT[0].geaendert_am = jetzt;
}

// Ein zurückgeholtes Projekt bringt seine Aufgaben von „Heute“ mit. Was nicht mehr passt, steht wieder zur Auswahl. Liefert, wie viele das sind.
export function begrenzeHeute(andere, daten, tag = heuteTag()) {
  const frei = Math.max(0, PLAETZE - heuteStand(andere, tag).heute.length);
  const zuviel = heuteStand([{ id: 'hier', daten }], tag).heute.slice(frei);
  zuviel.forEach((x) => legeAufHeute(daten, x.eintrag.eintrag_id, null, null));
  return zuviel.length;
}
