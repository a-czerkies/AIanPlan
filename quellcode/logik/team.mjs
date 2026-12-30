// Hauptprojekt und Teilprojekte. Reine Logik.
import { N, T, W, jeSprache, kenneNamen } from './sprache.mjs';
import { eintraegeVon, eintragMit, glattName, neuerPunkt, statusName } from './eintraege.mjs';
import { zeitstempel } from './projekt.mjs';
import { dateiabdruck } from './mitgabe.mjs';
import { abdruckLesbar } from './lesbar.mjs';
import { trenneGeholtes } from './zuordnung.mjs';

const kopfzeile = (x) => (x.daten || x).PROJEKT[0];

// x: Daten eines Projekts oder ein Eintrag der Projektliste
export const artVon = (x) => kopfzeile(x).projektart || 'einzel';
export const ARTNAMEN = jeSprache(() => ({ einzel: T('einzelprojekt'), haupt: T('hauptprojekt'), teil: T('teilprojekt') }));
// Nur die Anzeige ändert sich, der interne Name des Reiters bleibt „Aufgaben“.
export const reiterName = (daten, reiter) => (reiter !== 'Aufgaben' || (daten.daten || daten).PROJEKT[0].projekttyp === 'projektmanagement' ? W(reiter) : artVon(daten) === 'haupt' ? T('teamaufgaben') : T('meine-aufgaben'));
export const ARTSCHILD = jeSprache(() => ({ haupt: T('haupt'), teil: T('teil') }));

// Der Schalter oben kennt nur „Ohne KI“ und „Mit KI“. stellungVon nennt zusätzlich „team“, wenn es mit KI ein Haupt- oder Teilprojekt ist.
export const STELLUNGEN = jeSprache(() => ([['ohne', T('ohne-ki')], ['mit', T('mit-ki')]]));
export const stellungVon = (daten) => (daten.PROJEKT[0].mit_ki === false ? 'ohne' : artVon(daten) === 'einzel' ? 'mit' : 'team');
// Welches Schaubild zum Projekt passt
export const schemaVon = (daten) => (daten.PROJEKT[0].projekttyp !== 'projektmanagement' ? stellungVon(daten) : daten.PROJEKT[0].mit_ki === false ? 'pmohne' : 'pm');

const PUNKTE = {
  haupt: [['Module und Zuständige', 'Welches Modul macht was, und wer baut es?'], ['Schnittstellen', 'Was liefert ein Modul, und wer braucht es?']],
  teil: [['Mein Modul', 'Was liefert es, was braucht es, und was gehört nicht dazu?']],
};
const PUNKTE_PM = {
  haupt: [['Teilprojekte und Zuständige', 'Welche Teilprojekte gibt es, und wer kümmert sich um jedes?']],
  teil: [['Dieses Teilprojekt', 'Was gehört dazu, was nicht, und was braucht es von den anderen?']],
};
// Mitgeliefert wie die zwölf Startpunkte, deshalb haben sie auch einen englischen Namen.
kenneNamen([PUNKTE, PUNKTE_PM].flatMap((x) => Object.values(x).flat()).map(([titel]) => titel), []);

// ---------- Was sich im Hauptprojekt geändert hat ----------

const kurzAbdruck = (x) => dateiabdruck(new TextEncoder().encode(JSON.stringify(x)));
const reihenfolgeEgal = (liste) => liste.map((x) => JSON.stringify(x)).sort();
// Je Vorgabe und je Entscheidung ein kurzer Abdruck, nie der Text. Die Reihenfolge zählt nicht. daten: das ganze Hauptprojekt
export function hauptAbdruck(daten) {
  const aus = {};
  for (const e of eintraegeVon(daten, 'vorgabe')) {
    const teile = daten.BAUSTEIN.filter((b) => b.eintrag_id === e.eintrag_id && !b.ist_beispiel).map((b) => [b.typ, Array.isArray(b.inhalt) ? reihenfolgeEgal(b.inhalt) : typeof b.inhalt === 'string' ? b.inhalt.trim() : b.inhalt, b.beschreibung || '']).filter((b) => (Array.isArray(b[1]) ? b[1].length : b[1]));
    const dateien = daten.ANHANG.filter((a) => a.eintrag_id === e.eintrag_id).map((a) => [a.anhang_id, a.typ, a.name, a.adresse || '', a.groesse_bytes || 0, a.beschreibung || '']);
    aus[e.eintrag_id] = kurzAbdruck([e.titel, reihenfolgeEgal(teile), reihenfolgeEgal(dateien)]);
  }
  for (const e of eintraegeVon(daten, 'entscheidung').filter((x) => statusName(daten, x) === 'Entschieden')) aus[e.eintrag_id] = kurzAbdruck([e.titel, (daten.ENTSCHEIDUNG.find((z) => z.eintrag_id === e.eintrag_id) || {}).grund || '', (daten.LOESUNGSWEG.find((w) => w.entscheidung_id === e.eintrag_id && w.gewaehlt) || {}).text || '']);
  for (const f of daten.RUECKFRAGE.filter((x) => x.erledigt_am && x.antwort)) aus[f.rueckfrage_id] = kurzAbdruck([f.text, f.antwort]);
  for (const v of daten.VERLAUF.filter((x) => x.selbst && x.art === 'Entschieden')) aus[v.verlauf_id] = kurzAbdruck([v.titel, v.text || '', v.grund || '', v.wer || '']);
  return aus;
}
// Namen von allem, was anders, neu oder weg ist, die Vorgaben zuerst. Von endgültig Gelöschtem kennt die App keinen Namen.
export function hauptUnterschiede(daten, alt) {
  const neu = hauptAbdruck(daten);
  const name = (id) => { const e = eintragMit(daten, id); const x = e ? N(e) : (daten.RUECKFRAGE.find((f) => f.rueckfrage_id === id) || {}).text || (daten.VERLAUF.find((v) => v.verlauf_id === id) || {}).titel; const s = String(x || T('geloeschter-punkt')).replace(/\s+/g, ' ').trim(); return s.length > 60 ? s.slice(0, 59).trimEnd() + '…' : s; };
  return [...Object.keys(neu).filter((id) => alt[id] !== neu[id]), ...Object.keys(alt).filter((id) => !(id in neu))].map(name);
}

// haupt: PROJEKT-Zeile des Hauptprojekts, nur bei „teil“. abdruck: sein Abdruck, falls es sich lesen lässt. Inhalte bleiben immer erhalten, auch die Punkte der alten Art.
export function setzeProjektart(daten, art, { haupt = null, zustaendig = '', abdruck = null } = {}, jetzt = zeitstempel()) {
  const q = daten.PROJEKT[0];
  const bisher = q.hauptprojekt_id;
  if (art === 'teil') {
    if (!haupt) throw new Error(T('waehle-das-hauptprojekt-zu'));
    if (haupt.projekt_id === q.projekt_id) throw new Error(T('ein-projekt-kann-nicht-zu'));
    if (haupt.projektart !== 'haupt') throw new Error(T('ist-kein-hauptprojekt-2', haupt.name));
    Object.assign(q, { hauptprojekt_id: haupt.projekt_id, hauptprojekt_name: haupt.name, hauptprojekt_stand: haupt.geaendert_am || null, hauptprojekt_abdruck: abdruck, zustaendig: String(zustaendig).trim() || null });
  } else Object.assign(q, { hauptprojekt_id: null, hauptprojekt_name: null, hauptprojekt_stand: null, hauptprojekt_abdruck: null, zustaendig: null });
  if (bisher && bisher !== q.hauptprojekt_id) trenneGeholtes(daten, jetzt);
  q.projektart = art;
  for (const [titel, hilfetext] of (q.projekttyp === 'projektmanagement' ? PUNKTE_PM : PUNKTE)[art] || []) {
    if (daten.EINTRAG.some((e) => e.art === 'vorgabe' && glattName(e.titel) === glattName(titel))) continue;
    const { eintrag, neu } = neuerPunkt(daten, titel, jetzt);
    if (neu) daten.VORGABE.find((v) => v.eintrag_id === eintrag.eintrag_id).hilfetext = hilfetext;
  }
  q.geaendert_am = jetzt;
}

// „Verknüpfung ändern“: ein anderes Hauptprojekt oder eine andere Person. Inhalte bleiben unverändert. haupt leer: Es bleibt beim bisherigen.
export function aendereVerknuepfung(daten, { haupt = null, abdruck = null, zustaendig = '' }, jetzt = zeitstempel()) {
  const q = daten.PROJEKT[0];
  const wer = String(zustaendig).trim() || null;
  const anderes = haupt && haupt.projekt_id !== q.hauptprojekt_id;
  if (artVon(daten) !== 'teil' || (!anderes && wer === (q.zustaendig || null))) return false;
  if (anderes && haupt.projekt_id === q.projekt_id) throw new Error(T('ein-projekt-kann-nicht-zu'));
  if (anderes && haupt.projektart !== 'haupt') throw new Error(T('ist-kein-hauptprojekt-2', haupt.name));
  if (anderes) trenneGeholtes(daten, jetzt);
  if (anderes) Object.assign(q, { hauptprojekt_id: haupt.projekt_id, hauptprojekt_name: haupt.name, hauptprojekt_stand: haupt.geaendert_am || null, hauptprojekt_abdruck: abdruck });
  Object.assign(q, { zustaendig: wer, geaendert_am: jetzt });
  return true;
}

export const teilprojekteVon = (alle, id) => alle.filter((x) => artVon(x) === 'teil' && kopfzeile(x).hauptprojekt_id === id);

// Was dieses Gerät über das Hauptprojekt weiß. lage: da, gesperrt, fehlt oder anders (es ist kein Hauptprojekt mehr)
export function hauptLage(daten, alle) {
  const q = daten.PROJEKT[0];
  if (artVon(daten) !== 'teil') return null;
  const x = alle.find((y) => y.id === q.hauptprojekt_id);
  const name = (x && kopfzeile(x).name) || q.hauptprojekt_name || T('hauptprojekt');
  if (!x) return { lage: 'fehlt', name, neuer: false };
  if (artVon(x) !== 'haupt') return { lage: 'anders', name, neuer: false };
  const wann = kopfzeile(x).geaendert_am;
  const alt = Date.parse(q.hauptprojekt_stand);
  const spaeter = Date.parse(wann) > (Number.isNaN(alt) ? 0 : alt);
  // Mit Abdruck zählt nur neuer Inhalt. Ohne ihn, oder wenn das Hauptprojekt gesperrt ist, gilt das Datum.
  const geaendert = spaeter && !x.gesperrt && abdruckLesbar(q.hauptprojekt_abdruck) ? hauptUnterschiede(x.daten, q.hauptprojekt_abdruck) : null;
  return { lage: x.gesperrt ? 'gesperrt' : 'da', id: x.id, name, wann, archiviert: !!kopfzeile(x).archiviert_am, neuer: spaeter && (!geaendert || geaendert.length > 0), geaendert: geaendert || [], aelter: Date.parse(wann) < alt };
}
// Ein Projekt aus einer früheren Version hat noch keinen Abdruck. Ist das Hauptprojekt nicht neuer als der gemerkte Stand, entsteht er still. Das Änderungsdatum bleibt.
export function ergaenzeAbdruck(daten, alle) {
  const h = hauptLage(daten, alle);
  if (!h || h.lage !== 'da' || h.neuer || h.aelter || daten.PROJEKT[0].hauptprojekt_abdruck) return false;
  daten.PROJEKT[0].hauptprojekt_abdruck = hauptAbdruck(alle.find((y) => y.id === h.id).daten);
  return true;
}

export function uebernimmHaupt(daten, haupt, jetzt = zeitstempel(), abdruck = null) {
  Object.assign(daten.PROJEKT[0], { hauptprojekt_stand: haupt.geaendert_am || null, hauptprojekt_abdruck: abdruck, hauptprojekt_name: haupt.name, geaendert_am: jetzt });
}

// Reihenfolge der Projektliste: Teilprojekte unter ihrem Hauptprojekt. liste: was gezeigt wird, alle: auch Archiviertes.
// Eine Zeile ist { x, stufe } oder { ohne: Name, warum }, wenn das Hauptprojekt hier nicht steht.
export function ordneProjekte(liste, alle = liste) {
  const haupt = new Set(liste.filter((x) => artVon(x) === 'haupt').map((x) => x.id));
  const verwaist = new Map();
  const zeilen = [];
  for (const x of liste) {
    const id = kopfzeile(x).hauptprojekt_id;
    if (artVon(x) === 'teil' && !haupt.has(id)) verwaist.set(id, [...(verwaist.get(id) || []), x]);
    else if (artVon(x) !== 'teil') zeilen.push({ x, stufe: 0 }, ...(artVon(x) === 'haupt' ? teilprojekteVon(liste, x.id).map((y) => ({ x: y, stufe: 1 })) : []));
  }
  for (const [id, teile] of verwaist) {
    const da = alle.find((x) => x.id === id);
    const name = (da && kopfzeile(da).name) || teile.map((x) => kopfzeile(x).hauptprojekt_name).find(Boolean) || T('hauptprojekt');
    zeilen.push({ ohne: name, warum: !da ? T('nicht-auf-diesem-rechner') : artVon(da) !== 'haupt' ? T('kein-hauptprojekt-mehr') : T('archiviert-klein') }, ...teile.map((x) => ({ x, stufe: 1 })));
  }
  return zeilen;
}

export const FRAGE_GEAENDERT = () => T('das-hauptprojekt-hat-sich-2');

export const FRAGEN_IM_TEAM = jeSprache(() => ({
  haupt: {
    Vorgaben: [T('pruefe-unsere-vorgaben-auf')],
    Plan: [T('beschreibe-je-modul')],
    Tests: [T('schreibe-uns-eine')],
  },
  teil: { Tests: [T('pruefe-dieses-modul-gegen')] },
}));
export const teamfragen = (daten, reiter) => (stellungVon(daten) === 'team' && FRAGEN_IM_TEAM[artVon(daten)][reiter]) || [];

export const TEAMREGELN = jeSprache(() => ({
  haupt: T('dieses-projekt-beschreibt'),
  teil: T('lies-zuerst-hauptprojekt'),
}));
