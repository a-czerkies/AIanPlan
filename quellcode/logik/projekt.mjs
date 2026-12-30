// Anlegen und Ändern eines Projekts. Reine Logik, ohne Browser und ohne Speichern.
import { kenneNamen, T, gebiet } from './sprache.mjs';
import { pruefeAdresse } from './adresse.mjs';
import { TABELLEN, leereDaten } from './datenmodell.mjs';
import { formenVon } from './skizze.mjs';

export const APP_VERSION = '1.0.0';
export const MAX_ANHANG = 10 * 1024 * 1024;

export const FARBEN = [
  ['Petrol', '#0e7490'], ['Orange', '#b45309'], ['Violett', '#6d4bb0'],
  ['Grün', '#2f855a'], ['Pink', '#b83280'], ['Grau', '#52606d'],
];

// So standen die zwölf Punkte von 0.17.6 bis 0.18.0. Solche Projekte behalten Nummern und Reihenfolge.
const VORGABEN_BIS_0180 = [
  ['Ziel der Anwendung', 'Welches Problem ist danach gelöst, und für wen?'],
  ['Funktionen der Anwendung', 'Was muss sie können, was wäre schön, was soll bewusst nicht rein?'],
  ['Nutzer', 'Wer arbeitet damit, und wo?'],
  ['Typischer Ablauf', 'Ein echter Fall, Schritt für Schritt vom Anfang bis zum Ergebnis.'],
  ['Daten', 'Anonymisierte Beispiele, auch unsaubere. Vorhandenen Code und Vorlagen hier mit anhängen.'],
  ['Datenmodell', 'Welche Dinge merkt sich die Anwendung, und wie gehören sie zusammen? Zum Beispiel: Ein Kunde hat mehrere Aufträge.'],
  ['Vorbild', 'Ein Bild von etwas, das dir gefällt, und was genau daran.'],
  ['Technische Grenzen', 'Wo läuft es, was ist dort erlaubt, muss es offline gehen?'],
  ['Sicherheit', 'Was darf die Anwendung nach außen, und wie wird das nachgewiesen?'],
  ['Dokumentation', 'Welche Projektdateien, Handbücher und Anleitungen gehören dazu?'],
  ['Fertig ist es, wenn', 'Prüfbar formulieren, nicht „übersichtlich“.'],
  ['Noch offen', 'Lücken nennen, damit die KI fragt statt rät.'],
];

// Neue Projekte fragen zuerst, was jeder weiß. Die vier technischen Punkte stehen in dieser Folge am Ende.
const TECHNIKROLLEN = ['daten', 'datenmodell', 'grenzen', 'sicherheit'];
const TECHNIKPUNKTE = [4, 5, 7, 8].map((i) => VORGABEN_BIS_0180[i]);
export const VORGABEN = [...VORGABEN_BIS_0180.filter((x) => !TECHNIKPUNKTE.includes(x)), ...TECHNIKPUNKTE];

// Dieselbe Liste für „Projektmanagement“. Hier baut niemand eine Anwendung.
export const VORGABEN_PM = [
  ['Ziel des Projekts', 'Was soll am Ende erreicht sein, und für wen?'],
  ['Was gehört dazu', 'Was wird gemacht, und was bewusst nicht?'],
  ['Beteiligte', 'Wer macht mit, wer entscheidet, wer muss Bescheid wissen?'],
  ['Ausgangslage', 'Wie ist es heute, und was ist schon passiert?'],
  ['Kosten', 'Was darf es kosten, und wer gibt das Geld frei?'],
  ['Regeln und Grenzen', 'Woran musst du dich halten? Zum Beispiel feste Tage, Verträge, Vorschriften.'],
  ['Risiken', 'Was kann schiefgehen, und was tust du dann?'],
  ['Fertig ist es, wenn', 'Woran erkennt jeder, dass das Projekt geschafft ist?'],
  ['Noch offen', 'Was weißt du noch nicht?'],
];
const ROLLEN_PM = ['ziel', 'umfang', 'beteiligte', 'ausgangslage', 'kosten', 'regeln', 'risiken', 'abnahme', 'offen'];

// Der Projekttyp steht seit 0.18.0 in der Datei und ändert sich nach dem Anlegen nie.
export const istPm = (daten) => daten.PROJEKT[0].projekttyp === 'projektmanagement';
// Baut eine KI etwas? Bei „Projektmanagement“ nie: Tests und Änderungen gehen dort wie ohne KI.
export const bautKi = (daten) => daten.PROJEKT[0].mit_ki !== false && !istPm(daten);

// Bis 0.17.5 hießen zwei Punkte anders und standen an anderer Stelle. Solche Projekte behalten Namen, Nummern und Reihenfolge.
export const VORGABEN_BIS_0175 = [['Ziel', 'Welches Problem ist danach gelöst?'], ...VORGABEN_BIS_0180.slice(2, 9), ['Muss / Kann / Nicht', 'Was muss rein, was wäre schön, was bleibt bewusst draußen?'], ...VORGABEN_BIS_0180.slice(9)];
// Welcher Punkt was ist, sagt der gespeicherte Hilfetext. Den Namen kann der Nutzer ändern, und die Nummern unterscheiden sich je Fassung.
const ROLLEN = ['ziel', 'funktionen', 'nutzer', 'ablauf', 'daten', 'datenmodell', 'vorbild', 'grenzen', 'sicherheit', 'dokumentation', 'abnahme', 'offen'];
const ROLLEN_BIS_0175 = ['ziel', ...ROLLEN.slice(2, 9), 'funktionen', ...ROLLEN.slice(9)];
const JE_HILFE = new Map([...VORGABEN_BIS_0175.map(([, h], i) => [h, ROLLEN_BIS_0175[i]]), ['Tabellen, Beziehungen und Pflichtfelder.', 'datenmodell'], ...VORGABEN_BIS_0180.map(([, h], i) => [h, ROLLEN[i]]), ...VORGABEN_PM.map(([, h], i) => [h, ROLLEN_PM[i]])]);
// Ältere Dateien ohne bekannten Hilfetext haben die alten Nummern.
export const rolleVon = (vorgabe) => JE_HILFE.get(vorgabe.hilfetext) || (vorgabe.hilfetext ? '' : ROLLEN_BIS_0175[vorgabe.nummer - 1] || '');

// Diese zwei Punkte braucht eine KI. Es gibt sie nur in Projekten ab 0.17.6.
const PFLICHT = [...VORGABEN.slice(0, 2), ...VORGABEN_PM.slice(0, 2)];
const pflichtVon = (daten) => (istPm(daten) ? VORGABEN_PM : VORGABEN).slice(0, 2);
export const istPflichtpunkt = (daten, id) => { const v = daten.VORGABE.find((x) => x.eintrag_id === id); return !!v && PFLICHT.some(([, h]) => h === v.hilfetext); };
// Auch was im Archiv oder im Papierkorb liegt, steht hier. Fehlt der Eintrag ganz, ist id leer. Liefert null bei einem älteren Projekt.
export function pflichtpunkte(daten) {
  const da = pflichtVon(daten).map(([titel, h]) => { const v = daten.VORGABE.filter((x) => x.hilfetext === h).map((x) => daten.EINTRAG.find((e) => e.eintrag_id === x.eintrag_id)).filter(Boolean).sort((a, b) => (b.ablage === 'aktiv') - (a.ablage === 'aktiv'))[0]; return { titel, hilfetext: h, eintrag: v || null }; });
  return da.some((x) => x.eintrag) ? da : null;
}

// Startreihenfolge der Reiter. Sie steht im Datenmodell. „Termine“ gibt es nur bei „Projektmanagement“.
export const REITER = TABELLEN.find((t) => t.name === 'PROJEKT').felder.find((f) => f.a === 'reiter_folge').werte;
export const reiterDesTyps = (pm) => REITER.filter((r) => pm || r !== 'Termine');

// Name und ob der Status als abgeschlossen zählt
export const STATUS_START = {
  aufgabe: [['Offen', false], ['Erledigt', true], ['Warte auf Antwort', false]],
  idee: [['Neu', false], ['Später', false], ['Übernommen', true], ['Verworfen', true]],
  aenderung: [['Offen', false], ['In Arbeit', false], ['Erledigt', true], ['Verworfen', true]],
  entscheidung: [['Offen', false], ['Entschieden', true], ['Ersetzt', true]],
};

kenneNamen([...VORGABEN, ...VORGABEN_PM, ...VORGABEN_BIS_0175].map(([n]) => n), Object.values(STATUS_START).flat().map(([n]) => n));

export function neueKennung() {
  if (crypto.randomUUID) return crypto.randomUUID();
  // Manche Browser bieten randomUUID bei lokal geöffneten Dateien nicht an.
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].join('-');
}

export function zeitstempel(datum = new Date()) {
  return datum.toISOString().replace(/\.\d+Z$/, 'Z');
}

export function neuesProjekt({ name, farbe = FARBEN[3][1], mitKi = true, geteilt = false, typ = 'anwendung', ich = {} }, jetzt = zeitstempel()) {
  const sauber = String(name || '').trim();
  if (!sauber) throw new Error(T('gib-dem-projekt-einen'));
  const d = leereDaten();
  const projekt_id = neueKennung();
  const pm = typ === 'projektmanagement';
  const wort = (x) => (pm && String(x || '').trim().replace(/\s+/g, ' ')) || null;
  d.PROJEKT.push({ projekt_id, name: sauber, farbe, projekttyp: pm ? 'projektmanagement' : 'anwendung', ich_vorname: wort(ich.vorname), ich_nachname: wort(ich.nachname), ich_kuerzel: wort(ich.kuerzel), mit_ki: mitKi, ki_einzeln: [], reiter_folge: reiterDesTyps(pm), projektart: 'einzel', plan_frei_am: null, uebersprungene_schritte: [], geteilt: !!geteilt, bauweise: 'etappen', schnell_bestaetigt: null, anwendung_gezeigt_am: null, ordner_nummeriert: true, chat_liefert: null, zielhinweis_zu_am: null, entwuerfe_am: null, abgenommen_am: null, zuletzt_abgenommen_am: null, archiviert_am: null, angelegt_am: jetzt, geaendert_am: jetzt, hauptprojekt_abdruck: null, abgabe_geholt_am: null, stand_abgegeben_am: null, mitbringen: pm ? null : ['hilfe', 'ablauf'] });
  for (const [art, liste] of Object.entries(STATUS_START)) {
    liste.forEach(([n, ist_abschluss], i) => d.STATUS.push({ status_id: neueKennung(), projekt_id, art, name: n, rang: i + 1, ist_abschluss }));
  }
  (pm ? VORGABEN_PM : VORGABEN).forEach(([titel, hilfetext], i) => {
    const eintrag_id = neueKennung();
    d.EINTRAG.push({ eintrag_id, projekt_id, status_id: null, art: 'vorgabe', titel, rang: i + 1, fundstelle: null, ablage: 'aktiv', abgelegt_am: null, angelegt_am: jetzt, geaendert_am: jetzt });
    d.VORGABE.push({ eintrag_id, nummer: i + 1, hilfetext, geprueft_am: null, geprueft_von: null, uebersprungen_am: null });
    d.BAUSTEIN.push({ baustein_id: neueKennung(), eintrag_id, typ: 'text', rang: 1, inhalt: '', ist_beispiel: false });
  });
  // Du selbst bist die erste Person im Projekt.
  const ichName = [wort(ich.vorname), wort(ich.nachname)].filter(Boolean).join(' ');
  if (ichName) d.PERSON.push({ person_id: neueKennung(), projekt_id, name: ichName, schreibweisen: [], bin_ich: true, fundstelle: null, angelegt_am: jetzt });
  return d;
}

// Alle Reiter dieses Projekttyps in der Reihenfolge des Projekts. Fehlende kommen in der Startreihenfolge ans Ende.
export function reiterFolge(daten) {
  const f = daten.PROJEKT[0].reiter_folge;
  const alle = reiterDesTyps(istPm(daten));
  return [...new Set([...(Array.isArray(f) ? f : []), ...alle])].filter((r) => alle.includes(r));
}

// Setzt einen Reiter vor oder hinter einen anderen. Liefert false, wenn sich nichts ändert.
export function verschiebeReiter(daten, name, nachbar, dahinter, jetzt = zeitstempel()) {
  const alt = reiterFolge(daten);
  if (name === nachbar || !alt.includes(name) || !alt.includes(nachbar)) return false;
  const neu = alt.filter((r) => r !== name);
  neu.splice(neu.indexOf(nachbar) + (dahinter ? 1 : 0), 0, name);
  if (neu.join() === alt.join()) return false;
  daten.PROJEKT[0].reiter_folge = neu;
  daten.PROJEKT[0].geaendert_am = jetzt;
  return true;
}

export function vorgabenListe(daten) {
  return daten.EINTRAG.filter((e) => e.art === 'vorgabe' && e.ablage === 'aktiv')
    .map((e) => ({ eintrag: e, vorgabe: daten.VORGABE.find((v) => v.eintrag_id === e.eintrag_id) || {} }))
    .sort((a, b) => (a.eintrag.rang || 0) - (b.eintrag.rang || 0));
}

export function textBaustein(daten, eintragId) {
  return daten.BAUSTEIN.filter((b) => b.eintrag_id === eintragId && b.typ === 'text' && !b.ist_beispiel)
    .sort((a, b) => (a.rang || 0) - (b.rang || 0))[0] || null;
}

// Dateien und Links am Eintrag. Das Bild eines Bild-Bausteins gehört nicht dazu.
export function anhaengeVon(daten, eintragId) {
  return daten.ANHANG.filter((a) => a.eintrag_id === eintragId && !(a.ist_bild && bausteinMit(daten, a.baustein_id)));
}

const nachRang = (a, b) => (a.rang || 0) - (b.rang || 0);

export function bausteineVon(daten, eintragId) {
  return daten.BAUSTEIN.filter((b) => b.eintrag_id === eintragId).sort(nachRang);
}

export function bausteinMit(daten, bausteinId) {
  return daten.BAUSTEIN.find((b) => b.baustein_id === bausteinId) || null;
}

export function bildVon(daten, bausteinId) {
  return daten.ANHANG.find((a) => a.baustein_id === bausteinId && a.ist_bild) || null;
}

export const listenpunkte = (inhalt) => (Array.isArray(inhalt) ? inhalt.filter((x) => typeof x === 'string') : []);

function alsText(b) {
  if (b.typ === 'liste') return listenpunkte(b.inhalt).filter((x) => x.trim()).map((x) => '- ' + x.trim()).join('\n');
  return typeof b.inhalt === 'string' ? b.inhalt.trim() : '';
}

const schreibbar = (b) => (b.typ === 'text' || b.typ === 'liste') && !b.ist_beispiel;

// Alles Geschriebene einer Vorgabe als ein Text, so wie ihn auch die KI bekommt
export function textVon(daten, eintragId) {
  return bausteineVon(daten, eintragId).filter(schreibbar).map(alsText).filter(Boolean).join('\n\n');
}

export const textteile = (daten, eintragId) => bausteineVon(daten, eintragId).filter((b) => schreibbar(b) && alsText(b)).length;

export function hatInhalt(daten, eintragId) {
  return !!textVon(daten, eintragId) || daten.ANHANG.some((a) => a.eintrag_id === eintragId)
    || daten.BAUSTEIN.some((b) => b.eintrag_id === eintragId && b.typ === 'skizze' && !b.ist_beispiel && formenVon(b.inhalt).length > 0);
}

// Merkt die Änderung am Eintrag und am Projekt. Eine geprüfte Vorgabe gilt danach nicht mehr als geprüft.
function inhaltGeaendert(daten, eintragId, jetzt) {
  const e = daten.EINTRAG.find((x) => x.eintrag_id === eintragId);
  if (e) e.geaendert_am = jetzt;
  const v = daten.VORGABE.find((x) => x.eintrag_id === eintragId);
  if (v) {
    v.geprueft_am = null;
    v.geprueft_von = null;
    if (v.uebersprungen_am && hatInhalt(daten, eintragId)) v.uebersprungen_am = null;
  }
  daten.PROJEKT[0].geaendert_am = jetzt;
}

function legeBausteinAn(daten, eintragId, typ, inhalt) {
  const rang = Math.max(0, ...bausteineVon(daten, eintragId).map((b) => b.rang || 0)) + 1;
  const b = { baustein_id: neueKennung(), eintrag_id: eintragId, typ, rang, inhalt, ist_beispiel: false };
  daten.BAUSTEIN.push(b);
  return b;
}

export function neuerBaustein(daten, eintragId, typ, inhalt = null, jetzt = zeitstempel()) {
  // Ein entferntes festes Feld kommt damit zurück.
  const weg = bausteineVon(daten, eintragId).find((x) => x.typ === typ && istEntfernt(x));
  const b = weg ? Object.assign(weg, { inhalt, ist_beispiel: false }) : legeBausteinAn(daten, eintragId, typ, inhalt);
  inhaltGeaendert(daten, eintragId, jetzt);
  return b;
}

// Die festen Felder „Skizze“ und „Bild“ lassen sich entfernen. Das merkt sich ein leerer Baustein mit „ist_beispiel“:
// Eine gezeigte Beispielskizze hat keinen Inhalt, eine entfernte hat eine leere Liste von Formen. Frühere Versionen zeigen dann wieder das leere Feld.
export const istEntfernt = (b) => !!b && b.ist_beispiel === true && (b.typ === 'bild' || (b.typ === 'skizze' && !!b.inhalt));
export function entferneFestesFeld(daten, anhaenge, eintragId, typ, bausteinId, jetzt = zeitstempel()) {
  const rang = (bausteinMit(daten, bausteinId) || {}).rang;
  if (bausteinId) entferneBaustein(daten, anhaenge, bausteinId, jetzt);
  const b = legeBausteinAn(daten, eintragId, typ, typ === 'skizze' ? { formen: [] } : null);
  Object.assign(b, { ist_beispiel: true, ...(rang ? { rang } : {}) });
  daten.PROJEKT[0].geaendert_am = jetzt;
  return b;
}

// Zeigt oder verbirgt die Beispielskizze. Sie zählt nicht als Inhalt, deshalb bleibt „Geprüft“ stehen.
export function schalteBeispielskizze(daten, eintragId, bausteinId, an, jetzt = zeitstempel()) {
  const b = bausteinMit(daten, bausteinId) || legeBausteinAn(daten, eintragId, 'skizze', null);
  Object.assign(b, { inhalt: an ? null : { formen: [] }, ist_beispiel: an });
  daten.PROJEKT[0].geaendert_am = jetzt;
  return b;
}

export function setzeInhalt(daten, bausteinId, inhalt, jetzt = zeitstempel()) {
  const b = bausteinMit(daten, bausteinId);
  if (!b || JSON.stringify(b.inhalt) === JSON.stringify(inhalt)) return false;
  b.inhalt = inhalt;
  b.ist_beispiel = false;
  inhaltGeaendert(daten, b.eintrag_id, jetzt);
  return true;
}

// Freiwillige Beschreibung eines Bilds (ANHANG) oder einer Skizze (BAUSTEIN). „Geprüft“ bleibt stehen, der Inhalt ist derselbe.
export function setzeBeschreibung(daten, art, id, text, jetzt = zeitstempel()) {
  const z = daten[art].find((x) => x[art === 'ANHANG' ? 'anhang_id' : 'baustein_id'] === id);
  const neu = String(text).trim() || null;
  if (!z || (z.beschreibung || null) === neu) return false;
  if (neu) z.beschreibung = neu; else delete z.beschreibung;
  daten.PROJEKT[0].geaendert_am = jetzt;
  return true;
}
export const bildtext = (a) => a.beschreibung || a.name;

// Entfernt den Baustein mit allem, was daran hängt.
export function entferneBaustein(daten, anhaenge, bausteinId, jetzt = zeitstempel()) {
  const b = bausteinMit(daten, bausteinId);
  if (!b) return false;
  daten.ANHANG.filter((a) => a.baustein_id === bausteinId).forEach((a) => anhaenge.delete(a.anhang_id));
  daten.ANHANG = daten.ANHANG.filter((a) => a.baustein_id !== bausteinId);
  daten.BAUSTEIN = daten.BAUSTEIN.filter((x) => x !== b);
  inhaltGeaendert(daten, b.eintrag_id, jetzt);
  return true;
}

// Ersetzt alles Geschriebene durch einen einzigen Text.
export function ersetzeText(daten, eintragId, text, jetzt = zeitstempel()) {
  const erster = textBaustein(daten, eintragId);
  daten.BAUSTEIN = daten.BAUSTEIN.filter((b) => b === erster || b.eintrag_id !== eintragId || !schreibbar(b));
  setzeText(daten, eintragId, text, jetzt);
}

export function setzeGeprueft(daten, eintragId, von, jetzt = zeitstempel()) {
  const v = daten.VORGABE.find((x) => x.eintrag_id === eintragId);
  v.geprueft_am = von ? jetzt : null;
  v.geprueft_von = von || null;
  daten.PROJEKT[0].geaendert_am = jetzt;
}

export function setzeText(daten, eintragId, text, jetzt = zeitstempel()) {
  let b = textBaustein(daten, eintragId);
  if (!b) {
    b = { baustein_id: neueKennung(), eintrag_id: eintragId, typ: 'text', rang: 1, inhalt: '', ist_beispiel: false };
    daten.BAUSTEIN.push(b);
  }
  if (b.inhalt === text) return false;
  b.inhalt = text;
  inhaltGeaendert(daten, eintragId, jetzt);
  return true;
}

export function groesseAlsText(bytes) {
  if (bytes < 1024) return T('byte', bytes);
  const mb = bytes >= 1024 * 1024;
  const x = bytes / (mb ? 1024 * 1024 : 1024);
  return x.toLocaleString(gebiet(), { maximumFractionDigits: mb ? 1 : 0 }) + (mb ? ' MB' : ' KB');
}

export function fuegeDateiHinzu(daten, anhaenge, eintragId, { name, medientyp, inhalt }, jetzt = zeitstempel()) {
  if (inhalt.length > MAX_ANHANG) throw new Error(T('ist-gross-erlaubt-sind-10', name, groesseAlsText(inhalt.length)));
  const a = { anhang_id: neueKennung(), eintrag_id: eintragId, baustein_id: null, ergebnis_id: null, typ: 'datei', ist_bild: false, name: String(name || '').trim() || T('datei-ohne-namen'), adresse: null, medientyp: medientyp || 'application/octet-stream', groesse_bytes: inhalt.length, angelegt_am: jetzt };
  daten.ANHANG.push(a);
  anhaenge.set(a.anhang_id, inhalt);
  inhaltGeaendert(daten, eintragId, jetzt);
  return a;
}

export function fuegeLinkHinzu(daten, eintragId, { name, adresse }, jetzt = zeitstempel()) {
  const { adresse: sauber } = pruefeAdresse(adresse);
  const a = { anhang_id: neueKennung(), eintrag_id: eintragId, baustein_id: null, ergebnis_id: null, typ: 'link', ist_bild: false, name: String(name || '').trim() || sauber, adresse: sauber, medientyp: null, groesse_bytes: null, angelegt_am: jetzt };
  daten.ANHANG.push(a);
  inhaltGeaendert(daten, eintragId, jetzt);
  return a;
}

// Setzt das Bild eines Bild-Bausteins. Ohne bausteinId entsteht ein neuer.
export function setzeBild(daten, anhaenge, eintragId, bausteinId, datei, jetzt = zeitstempel()) {
  const a = fuegeDateiHinzu(daten, anhaenge, eintragId, datei, jetzt);
  const id = bausteinId || neuerBaustein(daten, eintragId, 'bild', null, jetzt).baustein_id;
  const alt = bildVon(daten, id);
  if (alt) entferneAnhang(daten, anhaenge, alt.anhang_id, jetzt);
  a.baustein_id = id;
  a.ist_bild = true;
  return a;
}

export function entferneAnhang(daten, anhaenge, anhangId, jetzt = zeitstempel()) {
  const i = daten.ANHANG.findIndex((a) => a.anhang_id === anhangId);
  if (i < 0) return false;
  const [a] = daten.ANHANG.splice(i, 1);
  anhaenge.delete(anhangId);
  inhaltGeaendert(daten, a.eintrag_id, jetzt);
  return true;
}


// Die leeren technischen Punkte, wenn dieser Punkt der erste von ihnen ist und danach nur noch technische kommen. Sonst null.
export function technischeAb(daten, id) {
  if (istPm(daten)) return null;
  const liste = vorgabenListe(daten);
  const technisch = (x) => TECHNIKROLLEN.includes(rolleVon(x.vorgabe));
  const erster = liste.findIndex(technisch);
  if (erster < 0 || liste[erster].eintrag.eintrag_id !== id) return null;
  const block = liste.slice(erster, liste.findLastIndex(technisch) + 1);
  const leer = block.every(technisch) && block.length > 1 ? block.filter((x) => !x.vorgabe.uebersprungen_am && !hatInhalt(daten, x.eintrag.eintrag_id)) : [];
  return leer.length ? leer.map((x) => x.eintrag.eintrag_id) : null;
}
// Nur ein leerer Punkt lässt sich überspringen. Sobald etwas darin steht, gilt es nicht mehr.
export function ueberspringePunkt(daten, id, jetzt = zeitstempel()) {
  const v = daten.VORGABE.find((x) => x.eintrag_id === id);
  if (!v || v.uebersprungen_am || hatInhalt(daten, id)) return false;
  v.uebersprungen_am = jetzt;
  daten.PROJEKT[0].geaendert_am = jetzt;
  return true;
}
