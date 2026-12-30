// Gemeinsames aller Reiter: anlegen, Status, Archiv, Papierkorb und endgültiges Löschen. Reine Logik.
import { N, SPRACHEN, T, beideNamen, istMitgeliefert, mitSprache } from './sprache.mjs';
import { DATENTABELLEN, ZUSATZ } from './datenmodell.mjs';
import { STATUS_START, istPm, neueKennung, zeitstempel } from './projekt.mjs';
import { ausgegebenIn, meldungenIn } from './lesbar.mjs';
import { geholtesZu, istFestesFeld, istZurueckgezogen, merkeWiederoeffnen, teilprojektVon, vomHauptprojekt } from './zuordnung.mjs';

export const REITER_ART = { Vorgaben: 'vorgabe', 'Entwürfe': 'ansicht', Plan: 'etappe', Tests: 'test', Ideen: 'idee', 'Änderungen': 'aenderung', Aufgaben: 'aufgabe', Projektverlauf: 'entscheidung', Termine: 'termin' };
export const reiterZu = (art) => Object.keys(REITER_ART).find((r) => REITER_ART[r] === art);
export const FRIST_TAGE = 30;

const nachPlatz = (a, b) => (a.rang || 0) - (b.rang || 0);
const TABELLE = new Map(DATENTABELLEN.map((t) => [t.name, t]));

export const eintragMit = (daten, id) => daten.EINTRAG.find((e) => e.eintrag_id === id) || null;
export const zusatzMit = (daten, id) => { const e = eintragMit(daten, id); return (e && Object.hasOwn(ZUSATZ, e.art) && daten[ZUSATZ[e.art]].find((z) => z.eintrag_id === id)) || {}; };
export const eintraegeVon = (daten, art, ablage = 'aktiv') => daten.EINTRAG.filter((e) => e.art === art && e.ablage === ablage).sort(nachPlatz);

// ---------- Verknüpfung von Änderung und Aufgabe ----------

export const PAAR = 'Aufgabe zu';
// Diese Felder gelten für beide Seiten. Geändert werden sie nur in setzeFeld.
const GEMEINSAM = ['prioritaet', 'faellig_am'];
export const kannTestsTragen = (e) => !!e && (e.art === 'aenderung' || e.art === 'aufgabe');

// Die andere Seite, auch wenn sie im Archiv oder Papierkorb liegt.
export function partnerVon(daten, id) {
  const b = daten.BEZIEHUNG.find((x) => x.typ === PAAR && (x.von_id === id || x.nach_id === id));
  return b ? eintragMit(daten, b.von_id === id ? b.nach_id : b.von_id) : null;
}

// Alle Tests, die an einer der beiden Seiten hängen, auch abgelegte.
const paartests = (daten, id) => {
  const p = partnerVon(daten, id);
  const ids = new Set(daten.TEST.filter((t) => t.traeger_id && (t.traeger_id === id || (p && t.traeger_id === p.eintrag_id))).map((t) => t.eintrag_id));
  return daten.EINTRAG.filter((e) => ids.has(e.eintrag_id)).sort(nachPlatz);
};
export const testsAmPaar = (daten, id) => paartests(daten, id).filter((e) => e.ablage === 'aktiv');

// ---------- Status ----------

export const statusListe = (daten, art) => daten.STATUS.filter((s) => s.art === art).sort(nachPlatz);
export const statusZu = (daten, e) => daten.STATUS.find((s) => s.status_id === e.status_id) || null;
export const statusName = (daten, e) => (statusZu(daten, e) || { name: T('ohne-status') }).name;
export const istAbgeschlossen = (daten, e) => (statusZu(daten, e) || {}).ist_abschluss === true;
// Nur bei Änderungen: abgeschlossen, aber nicht erledigt. Steht nie im Changelog.
export const istVerworfen = (daten, e) => e.art === 'aenderung' && statusName(daten, e) === 'Verworfen';
// Soll nicht mehr gemacht werden: verworfen, oder vom Hauptprojekt zurückgezogen und noch nicht erledigt. Beides erfährt die KI auf demselben Weg.
export const faelltAus = (daten, e) => istVerworfen(daten, e) || (e.art === 'aenderung' && e.ablage !== 'aktiv' && istZurueckgezogen(daten, e.eintrag_id) && !istAbgeschlossen(daten, e));
// Was das Hauptprojekt davon erfährt: offen, erledigt oder verworfen
export const meldezustand = (daten, e) => (!e || !istAbgeschlossen(daten, e) ? 'offen' : istVerworfen(daten, e) ? 'verworfen' : 'erledigt');
// Nach einem Wechsel des Status. Kehrt der Eintrag zu dem zurück, was schon gemeldet ist, gilt wieder das Datum von damals.
function merkeZustand(daten, e, vorher, jetzt) {
  const nun = meldezustand(daten, e);
  const g = nun !== vorher ? geholtesZu(daten, e.eintrag_id) : null;
  if (g) g.zustand_seit = g.gemeldet === nun ? g.gemeldet_seit : jetzt;
}
export const istErledigtAn = (daten, e) => istAbgeschlossen(daten, e) && !istVerworfen(daten, e);
// Farbe je Status, überall dieselbe. Eigene Status sind grau, solange sie nicht als Abschluss zählen.
const FARBE_JE_NAME = { 'In Arbeit': 'gelb', 'Warte auf Antwort': 'lila', 'Später': 'lila', Verworfen: 'hell', Ersetzt: 'hell' };
export const statusfarbe = (s) => (s && Object.hasOwn(FARBE_JE_NAME, s.name) && FARBE_JE_NAME[s.name]) || (s && s.ist_abschluss ? 'gruen' : 'grau');
// Durchgestrichen wird nur Verworfenes, auch die Aufgabe zu einer verworfenen Änderung.
export function istGestrichen(daten, e) {
  if (statusName(daten, e) === 'Verworfen' && ['aenderung', 'idee'].includes(e.art)) return true;
  const p = e.art === 'aufgabe' ? partnerVon(daten, e.eintrag_id) : null;
  return !!p && istVerworfen(daten, p);
}
export const statusMitName = (daten, art, name) => statusListe(daten, art).find((s) => s.name === name) || null;
export const istEigenerStatus = (s) => !(STATUS_START[s.art] || []).some(([n]) => n === s.name);
// Ein mitgelieferter Name gilt in beiden Sprachen als vergeben.
const heisstSo = (vorhanden, name) => beideNamen(vorhanden).some((x) => glattName(x) === glattName(name));
// Gehört eine Frage der KI noch zu etwas? Fragen ohne Punkt immer, sonst muss mindestens ein Punkt aktiv und nicht abgewählt sein.
export function frageGilt(daten, frageId, abgewaehlt = new Set()) {
  const ids = daten.RUECKFRAGE_VORGABE.filter((z) => z.rueckfrage_id === frageId).map((z) => z.vorgabe_id);
  return !ids.length || ids.some((id) => !abgewaehlt.has(id) && (eintragMit(daten, id) || {}).ablage === 'aktiv');
}
// Eine Runde, deren Etappe endgültig gelöscht ist, wartet auf nichts mehr und sagt nichts mehr aus.
export const rundeGilt = (daten, r) => r.art !== 'etappe' || !!eintragMit(daten, r.etappe_id);
export const glattName = (x) => String(x).trim().replace(/\s+/g, ' ').toLocaleLowerCase('de');

function beruehre(daten, e, jetzt) {
  e.geaendert_am = jetzt;
  daten.PROJEKT[0].geaendert_am = jetzt;
}

// Was ein Teilprojekt macht, kann im Hauptprojekt niemand abhaken, nur wieder öffnen. vomTeil: Das Teilprojekt hat es selbst gemeldet.
export function setzeStatus(daten, id, statusId, jetzt = zeitstempel(), vomTeil = false) {
  const e = eintragMit(daten, id);
  if (!e || e.status_id === statusId) return false;
  const war = istAbgeschlossen(daten, e);
  const vorher = meldezustand(daten, e);
  const wird = daten.STATUS.some((s) => s.status_id === statusId && s.ist_abschluss);
  if (!vomTeil && teilprojektVon(daten, id)) { if (wird) return false; if (war) merkeWiederoeffnen(daten, id, jetzt); }
  // Eine wieder geöffnete Änderung gehört zur nächsten Version, nicht mehr zu der alten.
  // Eine verworfene behält sie, bis ein Paket gemeldet hat, dass sie entfällt.
  if (e.art === 'aenderung' && istErledigtAn(daten, e) && !daten.STATUS.some((s) => s.status_id === statusId && s.ist_abschluss)) zusatzMit(daten, id).version_id = null;
  if (istAbgeschlossen(daten, e) && !daten.STATUS.some((s) => s.status_id === statusId && s.ist_abschluss)) meldungUeberholt(daten, id);
  e.status_id = statusId;
  merkeZustand(daten, e, vorher, jetzt);
  beruehre(daten, e, jetzt);
  return true;
}

// Was der KI hierzu schon gesagt wurde und was sie gemeldet hat, gilt nach dem Wiederöffnen nicht mehr. Es geht noch einmal mit.
export function meldungUeberholt(daten, id) {
  for (const r of daten.RUNDE || []) for (const feld of ['ausgegeben', 'meldungen']) if (Array.isArray(r[feld]) && r[feld].some((x) => x.id === id)) r[feld] = r[feld].map((x) => (x.id === id ? { ...x, ueberholt: true } : x));
}

// Gibt es den Namen schon, bleibt es bei dem vorhandenen Status.
export function neuerStatus(daten, art, name, jetzt = zeitstempel()) {
  const sauber = String(name).trim().replace(/\s+/g, ' ');
  if (!sauber) return null;
  const da = statusListe(daten, art).find((s) => heisstSo(s.name, sauber));
  if (da) return { status: da, neu: false };
  const status = { status_id: neueKennung(), projekt_id: daten.PROJEKT[0].projekt_id, art, name: sauber, rang: Math.max(0, ...statusListe(daten, art).map((s) => s.rang || 0)) + 1, ist_abschluss: false };
  daten.STATUS.push(status);
  daten.PROJEKT[0].geaendert_am = jetzt;
  return { status, neu: true };
}

// Warum ein Status nicht so heißen darf, oder null
export function grundGegenStatus(daten, art, name, id = null) {
  const sauber = String(name).trim().replace(/\s+/g, ' ');
  if (!sauber) return T('schreib-zuerst-namen');
  return sauber.toLocaleLowerCase('de') === 'alle' || statusListe(daten, art).some((s) => s.status_id !== id && heisstSo(s.name, sauber)) ? T('diesen-namen-gibt-es') : null;
}
export function benenneStatusUm(daten, id, name, jetzt = zeitstempel()) {
  const s = daten.STATUS.find((x) => x.status_id === id);
  const sauber = String(name).trim().replace(/\s+/g, ' ');
  if (!s || !istEigenerStatus(s) || s.name === sauber || grundGegenStatus(daten, s.art, sauber, id)) return false;
  s.name = sauber;
  daten.PROJEKT[0].geaendert_am = jetzt;
  return true;
}

export const mitStatus = (daten, statusId) => daten.EINTRAG.filter((e) => e.status_id === statusId);

// Alle Einträge mit diesem Status bekommen den Ersatz, auch in Archiv und Papierkorb.
export function entferneStatus(daten, statusId, ersatzId, jetzt = zeitstempel()) {
  // Auch auf diesem Weg hakt im Hauptprojekt niemand etwas ab, was ein Teilprojekt macht.
  const zu = daten.STATUS.some((s) => s.status_id === ersatzId && s.ist_abschluss);
  mitStatus(daten, statusId).forEach((e) => { const offen = zu && teilprojektVon(daten, e.eintrag_id) ? statusListe(daten, e.art).find((s) => !s.ist_abschluss && s.status_id !== statusId) : null; const vorher = meldezustand(daten, e); e.status_id = offen ? offen.status_id : ersatzId; merkeZustand(daten, e, vorher, jetzt); e.geaendert_am = jetzt; });
  daten.STATUS = daten.STATUS.filter((s) => s.status_id !== statusId);
  daten.PROJEKT[0].geaendert_am = jetzt;
}

// ---------- Anlegen und ändern ----------

// oben: Neues steht zuerst. Etappen und Tests kommen ans Ende.
export function neuerEintrag(daten, art, titel, { status, zusatz = {}, oben = true, fundstelle = null } = {}, jetzt = zeitstempel()) {
  const sauber = String(titel).trim().replace(/\s+/g, ' ');
  if (!sauber) return null;
  const projekt_id = daten.PROJEKT[0].projekt_id;
  if (STATUS_START[art] && !statusListe(daten, art).length) STATUS_START[art].forEach(([name, ist_abschluss], i) => daten.STATUS.push({ status_id: neueKennung(), projekt_id, art, name, rang: i + 1, ist_abschluss }));
  const s = STATUS_START[art] ? (status && statusMitName(daten, art, status)) || statusListe(daten, art).find((x) => !x.ist_abschluss) || statusListe(daten, art)[0] : null;
  const raenge = daten.EINTRAG.filter((e) => e.art === art).map((e) => e.rang || 0);
  const e = { eintrag_id: neueKennung(), projekt_id, status_id: s ? s.status_id : null, art, titel: sauber, rang: raenge.length ? (oben ? Math.min(...raenge) - 1 : Math.max(...raenge) + 1) : 1, fundstelle: fundstelle || null, ablage: 'aktiv', abgelegt_am: null, angelegt_am: jetzt, geaendert_am: jetzt };
  daten.EINTRAG.push(e);
  if (ZUSATZ[art]) daten[ZUSATZ[art]].push({ ...Object.fromEntries(TABELLE.get(ZUSATZ[art]).felder.map((f) => [f.a, null])), eintrag_id: e.eintrag_id, ...zusatz });
  daten.PROJEKT[0].geaendert_am = jetzt;
  return e;
}

export function setzeTitel(daten, id, titel, jetzt = zeitstempel()) {
  const e = eintragMit(daten, id);
  const sauber = String(titel).trim().replace(/\s+/g, ' ');
  if (!e || !sauber || e.titel === sauber || vomHauptprojekt(daten, id)) return false;
  e.titel = sauber;
  if (e.art === 'vorgabe') Object.assign(zusatzMit(daten, id), { geprueft_am: null, geprueft_von: null });
  beruehre(daten, e, jetzt);
  return true;
}

export function setzeFeld(daten, id, feld, wert, jetzt = zeitstempel()) {
  const z = zusatzMit(daten, id);
  const neu = wert === '' ? null : wert;
  if (!z.eintrag_id || (z[feld] ?? null) === neu || istFestesFeld(daten, id, feld, (partnerVon(daten, id) || {}).eintrag_id)) return false;
  z[feld] = neu;
  beruehre(daten, eintragMit(daten, id), jetzt);
  const p = GEMEINSAM.includes(feld) && partnerVon(daten, id);
  if (p) { zusatzMit(daten, p.eintrag_id)[feld] = neu; beruehre(daten, p, jetzt); }
  return true;
}

// Eine Änderung gehört zu höchstens einer Etappe. Gemerkt wird auch, seit wann.
export function setzeEtappe(daten, id, etappeId, jetzt = zeitstempel()) {
  if (!setzeFeld(daten, id, 'etappe_id', etappeId || null, jetzt)) return false;
  zusatzMit(daten, id).etappe_seit = etappeId ? jetzt : null;
  return true;
}
export const aenderungenZu = (daten, etappeId, ablage = 'aktiv') => eintraegeVon(daten, 'aenderung', ablage).filter((e) => zusatzMit(daten, e.eintrag_id).etappe_id === etappeId);

// ---------- Eigene Punkte bei den Vorgaben ----------

const hoechsteNummer = (daten) => Math.max(daten.PROJEKT[0].letzte_vorgabe_nr || 0, 0, ...daten.VORGABE.map((v) => v.nummer || 0));

export const aktiverPunkt = (daten, name) => eintraegeVon(daten, 'vorgabe').find((e) => heisstSo(e.titel, name)) || null;

// Einen doppelten Namen legt die App nicht an. Dann kommt der vorhandene Punkt zurück, notfalls aus Archiv oder Papierkorb.
export const EIGENER_PUNKT = 'Eigener Punkt, nur in diesem Projekt.';
export function neuerPunkt(daten, name, jetzt = zeitstempel()) {
  const da = daten.EINTRAG.filter((e) => e.art === 'vorgabe' && heisstSo(e.titel, name)).sort((a, b) => (a.ablage === 'aktiv' ? -1 : b.ablage === 'aktiv' ? 1 : 0))[0];
  if (da) {
    const geholt = da.ablage !== 'aktiv';
    if (geholt) legeAb(daten, da.eintrag_id, 'aktiv', jetzt);
    return { eintrag: da, neu: false, geholt };
  }
  const nummer = hoechsteNummer(daten) + 1;
  const eintrag = neuerEintrag(daten, 'vorgabe', name, { oben: false, zusatz: { nummer, hilfetext: EIGENER_PUNKT } }, jetzt);
  if (!eintrag) return null;
  daten.BAUSTEIN.push({ baustein_id: neueKennung(), eintrag_id: eintrag.eintrag_id, typ: 'text', rang: 1, inhalt: '', ist_beispiel: false });
  return { eintrag, neu: true, geholt: false };
}

export const istEigenerPunkt = (daten, id) => zusatzMit(daten, id).hilfetext === EIGENER_PUNKT;
// Schiebt einen eigenen Punkt um einen Platz. Die Nummer bleibt, daran erkennt ihn die Antwort der KI.
export function schiebePunkt(daten, id, um, jetzt = zeitstempel()) {
  const liste = eintraegeVon(daten, 'vorgabe').sort((a, b) => (a.rang || 0) - (b.rang || 0));
  const i = liste.findIndex((e) => e.eintrag_id === id);
  if (i < 0 || !liste[i + um]) return false;
  [liste[i], liste[i + um]] = [liste[i + um], liste[i]];
  liste.forEach((e, n) => { e.rang = n + 1; });
  daten.PROJEKT[0].geaendert_am = jetzt;
  return true;
}

// Was gegen einen neuen Namen spricht, sonst null
export function grundGegenNamen(daten, id, name) {
  if (!String(name).trim()) return T('punktname-leer');
  const da = daten.EINTRAG.find((e) => e.art === 'vorgabe' && e.eintrag_id !== id && heisstSo(e.titel, name));
  if (da) return T('punktname-vergeben', N(da), da.ablage === 'archiv' ? T('punktname-archiv') : da.ablage === 'papierkorb' ? T('punktname-papierkorb') : '');
  return istMitgeliefert(name) ? T('punktname-vorgegeben') : null;
}
const [UMBENANNT_VORNE, UMBENANNT_MITTE, UMBENANNT_HINTEN] = ['Punkt „', '“ heißt jetzt „', '“'];
export const umbenanntSatz = (alt, neu) => UMBENANNT_VORNE + alt + UMBENANNT_MITTE + neu + UMBENANNT_HINTEN;
// Frühere Namen eines Punkts aus dem Projektverlauf, damit eine Antwort auf eine ältere Datei weiter zu ihm findet
export function fruehereNamen(daten, id) {
  const namen = [];
  let heute = eintragMit(daten, id).titel;
  for (const v of daten.VERLAUF.filter((x) => x.eintrag_id === id && x.art === 'Geändert').reverse()) {
    const ende = UMBENANNT_MITTE + heute + UMBENANNT_HINTEN;
    if (!v.titel.startsWith(UMBENANNT_VORNE) || !v.titel.endsWith(ende)) continue;
    heute = v.titel.slice(UMBENANNT_VORNE.length, -ende.length);
    namen.push(heute);
  }
  return namen;
}

// ---------- Archiv und Papierkorb ----------

export const testsZu = (daten, etappeId) => { const ids = new Set(daten.TEST.filter((t) => t.etappe_id === etappeId).map((t) => t.eintrag_id)); return daten.EINTRAG.filter((e) => ids.has(e.eintrag_id)); };

const liegtBei = (t, e) => t.ablage === e.ablage && t.abgelegt_am === e.abgelegt_am;
const traegerVon = (daten, t) => eintragMit(daten, zusatzMit(daten, t.eintrag_id).traeger_id);
// Wo ein Test zu Hause ist: an seiner Etappe, an seiner Aufgabe oder Änderung und an deren verknüpfter anderer Seite.
function plaetze(daten, t) {
  const traeger = traegerVon(daten, t);
  return { eigene: [eintragMit(daten, zusatzMit(daten, t.eintrag_id).etappe_id), traeger].filter(Boolean), partner: traeger ? partnerVon(daten, traeger.eintrag_id) : null };
}
const amAktivenPlatz = (daten, t) => { const { eigene, partner } = plaetze(daten, t); return [...eigene, partner].some((x) => x && x.ablage === 'aktiv'); };
// Liegt ein Test nur deshalb nicht mehr da, weil sein Platz abgelegt wurde?
const liegtMit = (daten, t) => t.ablage !== 'aktiv' && plaetze(daten, t).eigene.some((x) => liegtBei(t, x));
// Solange ein Platz aktiv ist, bleibt der Test aktiv. Sonst liegt er im Archiv, wenn einer dort liegt, sonst beim zuletzt gelöschten.
function legeAnPlatz(daten, t, jetzt) {
  const { eigene } = plaetze(daten, t);
  const zuletzt = (liste) => [...liste].sort((a, b) => ((a.abgelegt_am || '') < (b.abgelegt_am || '') ? 1 : -1))[0];
  const ort = amAktivenPlatz(daten, t) ? { ablage: 'aktiv', abgelegt_am: null } : zuletzt(eigene.filter((x) => x.ablage === 'archiv')) || zuletzt(eigene);
  if (!ort || liegtBei(t, ort)) return;
  Object.assign(t, { ablage: ort.ablage, abgelegt_am: ort.abgelegt_am });
  if (t.ablage === 'aktiv') t.geaendert_am = jetzt;
}

// Was mit den Tests geschieht, wenn eine Etappe in den Papierkorb geht. dort: Sie bleiben an ihrer Aufgabe oder Änderung nutzbar.
export function testsBeimLoeschen(daten, etappeId) {
  const alle = testsZu(daten, etappeId).filter((t) => t.ablage !== 'papierkorb');
  const dort = alle.filter((t) => { const { eigene, partner } = plaetze(daten, t); return [...eigene.filter((x) => x.art !== 'etappe'), partner].some((x) => x && x.ablage === 'aktiv'); });
  return { mit: alle.length - dort.length, dort: dort.length };
}
// Tests einer Etappe, die auch nach dem endgültigen Löschen bleiben
export const testsMitTraeger = (daten, etappeId) => testsZu(daten, etappeId).filter((t) => traegerVon(daten, t));
export const hatAktivenPlatz = (daten, testId) => amAktivenPlatz(daten, eintragMit(daten, testId));

// Kommt ein einzelner Test zurück, braucht er einen aktiven Platz. Gibt es keinen, kommt seine Etappe, sonst seine Aufgabe oder Änderung mit zurück.
function holePlatz(daten, e, jetzt) {
  const { eigene, partner } = plaetze(daten, e);
  if (!amAktivenPlatz(daten, e)) { if (eigene.length) legeAb(daten, eigene[0].eintrag_id, 'aktiv', jetzt); return; }
  const traeger = traegerVon(daten, e);
  if (traeger && traeger.ablage === 'papierkorb' && partner && partner.ablage === 'aktiv') zusatzMit(daten, e.eintrag_id).traeger_id = partner.eintrag_id;
}

// ablage: aktiv, archiv oder papierkorb. Tests gehen mit ihrer Etappe, Aufgabe oder Änderung mit, sobald keiner ihrer Plätze mehr aktiv ist, und kommen gemeinsam zurück.
// Prüfungen, die die App selbst zu dieser Änderung angelegt hat. Fällt sie weg, gibt es nichts mehr zu prüfen, und sie hielten sonst die Etappe auf.
const ausgabenVon = (daten, id) => (daten.RUNDE || []).flatMap((r) => ausgegebenIn(r).filter((x) => x.id === id).map((x) => ({ r, x })));
function pruefungenZu(daten, id) {
  const eigene = new Set(ausgabenVon(daten, id).flatMap(({ x }) => x.pruefungen || []));
  // Eine Prüfung ohne Ausgabe an die KI ist am Ablauf zu erkennen, den die App hineinschreibt. Was der Nutzer selbst angelegt hat, bleibt.
  const vonDerApp = (t) => SPRACHEN.some((s) => mitSprache(s, () => T('pruefung-ablauf')) === zusatzMit(daten, t.eintrag_id).vorgehen);
  const eingeschoben = (t) => { const e = eintragMit(daten, zusatzMit(daten, t.eintrag_id).etappe_id); return !!e && ['verbesserungen', 'fehler'].includes(zusatzMit(daten, e.eintrag_id).herkunft); };
  return paartests(daten, id).filter((t) => eigene.has(t.eintrag_id) || (eingeschoben(t) && vonDerApp(t)));
}
// Beim Löschen gehen sie mit derselben Ablage und Zeit mit. So kommen sie mit der Änderung auch wieder zurück.
export function legePruefungenAb(daten, id, jetzt = zeitstempel(), ablage = 'archiv') {
  const mit = pruefungenZu(daten, id).filter((t) => t.ablage === 'aktiv');
  for (const t of testsAmPaar(daten, id)) zusatzMit(daten, t.eintrag_id).wartet_auf_ki = false;
  for (const t of mit) Object.assign(t, { ablage, abgelegt_am: jetzt });
}
// Die KI hat die Änderung bekommen und noch nicht als erledigt gemeldet: Dann wartet die Prüfung wieder auf sie.
function wartetNoch(daten, id) {
  const letzte = ausgabenVon(daten, id).map(({ r }) => r).filter((r) => r.art === 'etappe' && rundeGilt(daten, r)).pop();
  return !!letzte && !(letzte.eingespielt_am && meldungenIn(letzte).some((m) => m.art === 'rueckgabe' && m.id === id && m.ok));
}

export function legeAb(daten, id, ablage, jetzt = zeitstempel()) {
  const e = eintragMit(daten, id);
  if (!e || e.ablage === ablage) return false;
  // Was vom Hauptprojekt kommt, lässt sich nur dort zurückziehen.
  if (ablage === 'papierkorb' && vomHauptprojekt(daten, id)) return false;
  if (e.art === 'aenderung' && (ablage === 'papierkorb' || (ablage === 'archiv' && !istAbgeschlossen(daten, e)))) legePruefungenAb(daten, id, jetzt, ablage);
  if (e.art === 'test' && ablage === 'aktiv') holePlatz(daten, e, jetzt);
  const tests = e.art === 'etappe' ? testsZu(daten, id) : kannTestsTragen(e) ? paartests(daten, id) : [];
  // Ein einzeln archivierter Test ohne weiteren Platz wäre ohne seine Etappe nirgends zu sehen.
  const nurHier = (t) => e.art === 'etappe' && ablage !== 'aktiv' && t.ablage === 'archiv' && plaetze(daten, t).eigene.length === 1;
  const mit = tests.filter((t) => t.ablage === 'aktiv' || liegtMit(daten, t) || (e.ablage !== 'aktiv' && liegtBei(t, e)) || nurHier(t));
  const p = kannTestsTragen(e) ? partnerVon(daten, id) : null;
  const eigene = (t) => traegerVon(daten, t) === e;
  // Beim Löschen gehören die Tests ab jetzt der anderen Seite, solange die aktiv ist. Umgekehrt holt das Zurückholen sie von einer gelöschten Seite.
  if (p && ablage === 'papierkorb' && p.ablage === 'aktiv') tests.filter(eigene).forEach((t) => { zusatzMit(daten, t.eintrag_id).traeger_id = p.eintrag_id; });
  if (p && ablage === 'aktiv' && p.ablage === 'papierkorb') mit.filter((t) => !eigene(t)).forEach((t) => { zusatzMit(daten, t.eintrag_id).traeger_id = e.eintrag_id; });
  const zurueck = e.art === 'aenderung' && ablage === 'aktiv' && !istAbgeschlossen(daten, e) && wartetNoch(daten, id) ? mit.filter((t) => t.ablage !== 'aktiv') : [];
  Object.assign(e, { ablage, abgelegt_am: ablage === 'aktiv' ? null : jetzt });
  if (ablage === 'aktiv') e.geaendert_am = jetzt;
  else if (kannTestsTragen(e)) Object.assign(zusatzMit(daten, id), { heute_am: null, heute_rang: null });
  mit.forEach((t) => legeAnPlatz(daten, t, jetzt));
  // Zurückgeholt, aber weiter verworfen: Zu prüfen gibt es daran nichts.
  if (ablage === 'aktiv' && e.art === 'aenderung' && istVerworfen(daten, e)) legePruefungenAb(daten, id, jetzt);
  for (const t of zurueck) if (!daten.TESTERGEBNIS.some((x) => x.test_id === t.eintrag_id && x.ergebnis)) zusatzMit(daten, t.eintrag_id).wartet_auf_ki = true;
  daten.PROJEKT[0].geaendert_am = jetzt;
  return true;
}

// Erledigtes geht von selbst ins Archiv. Auf „Heute“ bleibt es bis zum Tagesende durchgestrichen stehen.
export function legeErledigtesAb(daten, id, jetzt = zeitstempel()) {
  const { heute_am, heute_rang } = zusatzMit(daten, id);
  if (legeAb(daten, id, 'archiv', jetzt)) Object.assign(zusatzMit(daten, id), { heute_am, heute_rang });
}

export const istAbgelaufen = (e, jetzt = zeitstempel()) => e.ablage === 'papierkorb' && Date.parse(jetzt) - Date.parse(e.abgelegt_am) > FRIST_TAGE * 86400000;

// Eine entfallene Vorgabe muss die KI mit dem nächsten Paket erfahren. Bis dahin wird sie nicht von selbst gelöscht.
// Dasselbe gilt für eine verworfene Änderung, die schon in einem Paket stand.
export function nochZuMelden(daten, e) {
  if (e.art === 'aenderung') return e.ablage !== 'aktiv' && faelltAus(daten, e) && !!zusatzMit(daten, e.eintrag_id).version_id;
  const letztes = daten.VERSION.map((v) => v.ausgegeben_am || '').sort().pop();
  return e.art === 'vorgabe' && e.ablage !== 'aktiv' && !!letztes && (e.angelegt_am || '') < letztes && (e.abgelegt_am || '') >= letztes;
}
// Tests, die mit ihr im Papierkorb liegen, bleiben genauso lange.
const wartetMit = (daten, e) => { const t = e.art === 'test' && traegerVon(daten, e); return !!t && liegtBei(e, t) && nochZuMelden(daten, t); };
const faelltWeg = (daten, e, jetzt) => istAbgelaufen(e, jetzt) && !nochZuMelden(daten, e) && !wartetMit(daten, e);

// Tests, die nur wegen dieser Etappe, Änderung oder Aufgabe abgelegt sind
export const liegenMit = (daten, e) => (e.ablage === 'aktiv' ? [] : e.art === 'etappe' ? testsZu(daten, e.eintrag_id) : kannTestsTragen(e) ? paartests(daten, e.eintrag_id).filter((t) => traegerVon(daten, t) === e) : []).filter((t) => liegtBei(t, e));

// Tests, die nur wegen ihrer Etappe, Änderung oder Aufgabe hier liegen, stehen nicht einzeln da.
export function papierkorb(daten, jetzt = zeitstempel()) {
  return daten.EINTRAG.filter((e) => e.ablage === 'papierkorb' && !faelltWeg(daten, e, jetzt) && !(e.art === 'test' && liegtMit(daten, e))).sort((a, b) => (a.abgelegt_am < b.abgelegt_am ? 1 : a.abgelegt_am > b.abgelegt_am ? -1 : 0));
}

const EIGENE_KENNUNG = new Map(DATENTABELLEN.map((t) => { const pk = t.felder.filter((f) => f.s.includes('PK')); return [t.name, pk.length === 1 ? pk[0].a : null]; }));

// Entfernt Einträge mit allem, was daran hängt. Welche Tabelle woran hängt, steht im Datenmodell:
// Ein Pflichtverweis nimmt die Zeile mit, ein freiwilliger wird leer. Ein Test ohne Etappe und ohne Träger geht auch mit.
export function loescheEndgueltig(daten, anhaenge, alleIds, jetzt = zeitstempel()) {
  const ids = [...alleIds].filter((id) => !vomHauptprojekt(daten, id));
  const weg = new Map(DATENTABELLEN.map((t) => [t.name, new Set()]));
  const reihe = [];
  const streiche = (name, z) => { if (!weg.get(name).has(z)) { weg.get(name).add(z); reihe.push([name, z]); } };
  const vorher = hoechsteNummer(daten);
  const gemeint = new Set(ids);
  // Ein Test, der noch einen anderen Platz hat, bleibt: Er verliert nur diesen hier und liegt dann dort, wo der andere liegt.
  // Lebt die verknüpfte andere Seite noch, gehören ihr ab jetzt die Tests.
  for (const e of daten.EINTRAG.filter((x) => ids.includes(x.eintrag_id) && (x.art === 'etappe' || kannTestsTragen(x)))) {
    const p = partnerVon(daten, e.eintrag_id);
    const andere = p && !ids.includes(p.eintrag_id) ? p.eintrag_id : null;
    for (const t of e.art === 'etappe' ? testsZu(daten, e.eintrag_id) : paartests(daten, e.eintrag_id).filter((x) => traegerVon(daten, x) === e)) {
      if (!andere && !plaetze(daten, t).eigene.some((x) => !ids.includes(x.eintrag_id))) continue;
      const lagMit = liegtMit(daten, t);
      // Ohne ihre Änderung gibt es nichts mehr zu prüfen. Im Archiv hält die Prüfung die Etappe nicht auf.
      const ohneSinn = !andere && e.art === 'aenderung' && lagMit && pruefungenZu(daten, e.eintrag_id).includes(t);
      zusatzMit(daten, t.eintrag_id)[e.art === 'etappe' ? 'etappe_id' : 'traeger_id'] = andere;
      if (ohneSinn) { gemeint.delete(t.eintrag_id); Object.assign(t, { ablage: 'archiv', abgelegt_am: jetzt }); } else if (lagMit) { gemeint.delete(t.eintrag_id); legeAnPlatz(daten, t, jetzt); }
    }
  }
  daten.EINTRAG.filter((e) => gemeint.has(e.eintrag_id)).forEach((e) => streiche('EINTRAG', e));
  if (!reihe.length) return false;
  while (reihe.length) {
    const [name, z] = reihe.shift();
    if (name === 'ANHANG') anhaenge.delete(z.anhang_id);
    if (Object.values(ZUSATZ).includes(name)) daten.EINTRAG.filter((e) => e.eintrag_id === z.eintrag_id).forEach((e) => streiche('EINTRAG', e));
    if (name === 'RUECKFRAGE_VORGABE' && !daten.RUECKFRAGE_VORGABE.some((x) => x.rueckfrage_id === z.rueckfrage_id && !weg.get(name).has(x))) daten.RUECKFRAGE.filter((f) => f.rueckfrage_id === z.rueckfrage_id).forEach((f) => streiche('RUECKFRAGE', f));
    const kennung = EIGENE_KENNUNG.get(name) && z[EIGENE_KENNUNG.get(name)];
    if (!kennung) continue;
    for (const t of DATENTABELLEN) {
      for (const f of t.felder.filter((x) => x.ref === name)) {
        for (const x of daten[t.name].filter((y) => y[f.a] === kennung)) {
          if (!f.pflicht) x[f.a] = null;
          if (t.name === 'AENDERUNG' && f.a === 'etappe_id') x.etappe_seit = null;
          if (f.pflicht || (t.name === 'TEST' && !x.etappe_id && !x.traeger_id && !istPm(daten))) streiche(t.name, x);
        }
      }
    }
  }
  if (weg.get('VORGABE').size) daten.PROJEKT[0].letzte_vorgabe_nr = vorher;
  for (const [name, zeilen] of weg) if (zeilen.size) daten[name] = daten[name].filter((z) => !zeilen.has(z));
  daten.PROJEKT[0].geaendert_am = jetzt;
  return true;
}

// Läuft bei jeder Änderung mit. Nur Öffnen allein ändert nichts, sonst wirkte ein alter Stand auf einmal neu.
export function raeumePapierkorb(daten, anhaenge, jetzt = zeitstempel()) {
  const alt = daten.EINTRAG.filter((e) => faelltWeg(daten, e, jetzt)).map((e) => e.eintrag_id);
  return alt.length ? loescheEndgueltig(daten, anhaenge, alt, jetzt) : false;
}

// ---------- Zahl am Reiter ----------

export function offenAmReiter(daten, reiter) {
  if (!['Aufgaben', 'Ideen', 'Änderungen'].includes(reiter)) return 0;
  return eintraegeVon(daten, REITER_ART[reiter]).filter((e) => !istAbgeschlossen(daten, e)).length;
}
