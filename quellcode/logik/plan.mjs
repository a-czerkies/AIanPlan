// Plan, Tests, Entscheidungen, Entwürfe und Projektstand. Reine Logik.
import { SPRACHEN, T, jeSprache, mitSprache } from './sprache.mjs';
import { SOLLZUSTAND, TESTABLAUF, gleicherText, glatt, istNurDu, liesPlan, ohneNurDu } from './austausch.mjs';
import { aenderungenZu, eintraegeVon, eintragMit, istAbgeschlossen, istErledigtAn, istVerworfen, kannTestsTragen, meldungUeberholt, neuerEintrag, partnerVon, rundeGilt, setzeEtappe, setzeFeld, statusMitName, testsAmPaar, testsZu, zusatzMit } from './eintraege.mjs';
import { legeAenderungAn } from './paar.mjs';
import { beziehungVon, verbinde } from './ideen.mjs';
import { bautKi, istPm, fuegeDateiHinzu, neueKennung, zeitstempel } from './projekt.mjs';
import { ausgegebenIn } from './lesbar.mjs';
import { teilprojektVon } from './zuordnung.mjs';

export const beruehrt = (daten, id, jetzt) => { const e = eintragMit(daten, id); if (e) e.geaendert_am = jetzt; daten.PROJEKT[0].geaendert_am = jetzt; };

// ---------- Tests ----------

export const TECHNIK = 'Technik';
export const DEIN_TEST = 'dein Test';

export const verlaufVon = (daten, testId) => daten.TESTERGEBNIS.filter((x) => x.test_id === testId);
// Es zählt das letzte Ergebnis. Schritte ohne Ergebnis ändern nichts. Leer heißt: noch offen.
export const ergebnisVon = (daten, testId) => (verlaufVon(daten, testId).filter((x) => x.ergebnis).pop() || {}).ergebnis || null;
export const istErledigt = (daten, testId) => ['bestanden', 'mit Mangel'].includes(ergebnisVon(daten, testId));
export const ERGEBNISWORT = jeSprache(() => ({ bestanden: T('bestanden'), nicht: T('nicht-bestanden'), 'mit Mangel': T('mit-mangel-angenommen-2') }));

// Ein angenommener Mangel. Er ist der letzte Text zu „Nicht bestanden“ davor, zurück bis zum letzten „Bestanden“.
// x: ein bestimmter Eintrag im Verlauf, sonst das Ergebnis, das jetzt gilt. Liefert { text, zeit } oder null.
export function mangelVon(daten, testId, x = null) {
  const alle = verlaufVon(daten, testId).filter((y) => y.ergebnis);
  const bis = x ? alle.indexOf(x) : alle.length - 1;
  if (bis < 0 || alle[bis].ergebnis !== 'mit Mangel') return null;
  const seit = alle.slice(0, bis);
  const nicht = seit.slice(seit.findLastIndex((y) => y.ergebnis === 'bestanden') + 1).filter((y) => y.ergebnis === 'nicht' && String(y.notiz || '').trim()).pop();
  return { text: nicht ? nicht.notiz.trim() : '', zeit: alle[bis].getestet_am };
}
export const mitMangel = (daten, tests) => tests.filter((t) => ergebnisVon(daten, t.eintrag_id) === 'mit Mangel');
export const ohneMangel = (daten, tests) => tests.filter((t) => ergebnisVon(daten, t.eintrag_id) !== 'mit Mangel');
export const mangelzeile = (daten, t) => T('test-doppelpunkt', eintragMit(daten, t.eintrag_id).titel, mangelVon(daten, t.eintrag_id).text || T('ohne-beschreibung')).replace(/\s+/g, ' ').trim();
// Für die KI: Diese Mängel lässt sie, wie sie sind. Leer, wenn es keine gibt.
export const maengelText = (daten, tests) => { const l = mitMangel(daten, tests); return l.length ? T('maengel-hingenommen', l.map((t) => '- ' + mangelzeile(daten, t)).join('\n')) : ''; };

// Hat der Nutzer selbst festgestellt, dass der Test nicht klappt? Das gilt, bis er wieder besteht, auch wenn die KI danach noch etwas dazu meldet.
export function fielBeimNutzerDurch(daten, testId) {
  for (const x of verlaufVon(daten, testId).filter((y) => y.ergebnis).reverse()) { if (x.ergebnis !== 'nicht') return false; if (x.gemeldet_von !== 'KI') return true; }
  return false;
}

export function neuesErgebnis(daten, testId, ergebnis, notiz = '', von = 'du', jetzt = zeitstempel()) {
  const text = String(notiz || '').trim();
  if (!ergebnis && !text) return false;
  daten.TESTERGEBNIS.push({ ergebnis_id: neueKennung(), test_id: testId, getestet_am: jetzt, ergebnis: ergebnis || null, gemeldet_von: von, notiz: text || null, folge_id: null });
  beruehrt(daten, testId, jetzt);
  return true;
}

// Macht ein Teilprojekt die Änderung, wird sie dort gebaut und dort geprüft. Hier entsteht dafür kein Test, und sie hält keine Etappe auf. Nur bei „Anwendung bauen“
export const beimTeilprojekt = (daten, e) => !istPm(daten) && !!teilprojektVon(daten, e.eintrag_id);
// Fiel hier ein Test durch und das Teilprojekt behebt es, ist dieser Test wieder dran, sobald es fertig ist.
function testBeimTeilprojekt(daten, testId) {
  if (daten.PROJEKT[0].projektart !== 'haupt' || istPm(daten)) return false;
  const e = verknuepfteAenderung(daten, testId);
  return !!e && beimTeilprojekt(daten, e) && (!istGemeldetAls(daten, testId, e.eintrag_id) || !istAbgeschlossen(daten, e));
}
export const testsVon = (daten, etappeId, bereich) => eintraegeVon(daten, 'test').filter((e) => { const t = zusatzMit(daten, e.eintrag_id); return t.etappe_id === etappeId && !testBeimTeilprojekt(daten, e.eintrag_id) && (!bereich || (t.bereich === TECHNIK) === (bereich === TECHNIK)); });
// zuId: eine Etappe, Änderung oder Aufgabe
export const neuerTest = (daten, zuId, titel, { bereich = DEIN_TEST, vorgehen = null, erwartet = null } = {}, jetzt = zeitstempel()) => neuerEintrag(daten, 'test', titel, { oben: false, zusatz: { [kannTestsTragen(eintragMit(daten, zuId)) ? 'traeger_id' : 'etappe_id']: zuId, bereich, vorgehen, erwartet } }, jetzt);

// Die Nummer ist der Platz des Tests im ganzen Projekt. Er ändert sich nie, auch nicht, wenn andere Tests gelöscht werden.
export function testnummern(daten) {
  const tests = daten.EINTRAG.filter((e) => e.art === 'test').sort((a, b) => (a.rang || 0) - (b.rang || 0));
  const fest = tests.every((e) => Number.isInteger(e.rang) && e.rang > 0) && new Set(tests.map((e) => e.rang)).size === tests.length;
  return new Map(tests.map((e, i) => [e.eintrag_id, fest ? e.rang : i + 1]));
}

// Ein Test, der diese Änderung erst gemeldet hat, gehört nicht dazu: Er wird nach dem Beheben erneut geprüft, nicht davor.
export const offeneTests = (daten, id) => testsAmPaar(daten, id).filter((t) => !istErledigt(daten, t.eintrag_id) && !istGemeldetAls(daten, t.eintrag_id, zusatzMit(daten, t.eintrag_id).traeger_id));

// Steht der Test unter einer Etappe? Eine abgelegte zählt nicht, dort sähe man ihn nicht.
// Behebt ihn ein Teilprojekt, steht er so lange bei seiner Änderung.
export const unterEtappe = (daten, id) => (eintragMit(daten, zusatzMit(daten, id).etappe_id) || {}).ablage === 'aktiv' && !testBeimTeilprojekt(daten, id);

// Die Tests zu Änderungen und Aufgaben, die unter keiner Etappe stehen, je Paar eine Gruppe: { eintraege: [Änderung, Aufgabe], tests }. Die Gruppe mit dem ältesten Test steht vorn.
export function traegergruppen(daten) {
  const gesehen = new Set();
  const gruppen = [];
  for (const t of eintraegeVon(daten, 'test').filter((x) => !unterEtappe(daten, x.eintrag_id))) {
    const e = eintragMit(daten, zusatzMit(daten, t.eintrag_id).traeger_id) || (testBeimTeilprojekt(daten, t.eintrag_id) ? verknuepfteAenderung(daten, t.eintrag_id) : null);
    if (!e || gesehen.has(e.eintrag_id)) continue;
    const eintraege = [e, partnerVon(daten, e.eintrag_id)].filter(Boolean).sort((a, b) => (a.art < b.art ? -1 : 1));
    eintraege.forEach((x) => gesehen.add(x.eintrag_id));
    gruppen.push({ eintraege, tests: [...new Set([...testsAmPaar(daten, e.eintrag_id).filter((x) => !unterEtappe(daten, x.eintrag_id)), t])] });
  }
  return gruppen;
}

// Ist eine Seite schon erledigt? Dann fragt die App nach einem nicht bestandenen Test, ob sie wieder aufgehen soll. Liefert diese Seite oder null.
export function erledigterTraeger(daten, testId) {
  const e = eintragMit(daten, zusatzMit(daten, testId).traeger_id);
  const seiten = e ? [e, partnerVon(daten, e.eintrag_id)].filter((x) => x && x.ablage === 'aktiv').sort((a, b) => (a.art < b.art ? -1 : 1)) : [];
  return seiten.some((x) => istVerworfen(daten, x)) ? null : seiten.find((x) => istErledigtAn(daten, x)) || null;
}

// Die Änderung, an der ein Test hängt, auch über die verknüpfte Aufgabe
function verknuepfteAenderung(daten, testId) {
  const traeger = eintragMit(daten, zusatzMit(daten, testId).traeger_id);
  return (traeger && [traeger, partnerVon(daten, traeger.eintrag_id)].find((x) => x && x.art === 'aenderung')) || null;
}
const istGemeldetAls = (daten, testId, id) => daten.BEZIEHUNG.some((b) => b.typ === 'gemeldet als' && b.von_id === testId && b.nach_id === id);

// Der Test, den die App zu dieser Änderung angelegt hat. Er heißt wie sie und beschreibt damit den alten Zustand.
function geprueftAenderung(daten, testId) {
  const z = zusatzMit(daten, testId);
  const a = z.traeger_id ? verknuepfteAenderung(daten, testId) : null;
  const vonDerApp = SPRACHEN.some((s) => mitSprache(s, () => T('pruefung-ablauf')) === z.vorgehen);
  return a && !istGemeldetAls(daten, testId, a.eintrag_id) && (vonDerApp || glatt(a.titel) === glatt(eintragMit(daten, testId).titel)) ? a : null;
}
// Was nach dem Beheben gilt. Unter dem Namen des Fehlers läse die KI das Gegenteil.
export function bestandenName(daten, testId) {
  const titel = eintragMit(daten, testId).titel;
  const a = ergebnisVon(daten, testId) === 'bestanden' ? geprueftAenderung(daten, testId) : null;
  if (!a) return titel;
  const { soll, klasse } = zusatzMit(daten, a.eintrag_id);
  const ziel = String(soll || '').replace(/\s+/g, ' ').trim();
  return ziel ? T('gilt-mit-soll', ziel, a.titel) : T(klasse === 'fehler' ? 'gilt-behoben' : 'gilt-umgesetzt', a.titel);
}
// Der Soll-Zustand eines Tests. Ein Satz, den die App selbst geschrieben hat, richtet sich nach dem, was die Änderung heute ist.
export const sollSatz = (daten, id) => T(zusatzMit(daten, id).klasse === 'fehler' ? 'pruefung-soll-fehler' : 'pruefung-soll', eintragMit(daten, id).titel);
export function sollVon(daten, testId) {
  const { erwartet } = zusatzMit(daten, testId);
  const a = erwartet ? verknuepfteAenderung(daten, testId) : null;
  const eigener = a && SPRACHEN.some((s) => mitSprache(s, () => [T('pruefung-soll', a.titel), T('pruefung-soll-fehler', a.titel)]).includes(erwartet));
  return eigener ? sollSatz(daten, a.eintrag_id) : erwartet;
}
// Wartet dieser Test noch darauf, dass die KI fertig wird? Die Runde dazu kann mit ihrer Etappe gelöscht sein, dann wartet niemand mehr.
export function wartetAufKi(daten, testId) {
  if (!zusatzMit(daten, testId).wartet_auf_ki) return false;
  const a = verknuepfteAenderung(daten, testId);
  return !a || !daten.RUNDE.some((r) => r.art === 'etappe' && !rundeGilt(daten, r)) || daten.RUNDE.some((r) => r.art === 'etappe' && rundeGilt(daten, r) && ausgegebenIn(r).some((x) => x.id === a.eintrag_id));
}

// Aus einem nicht bestandenen Test wird eine Änderung mit allem, was schon bekannt ist. Der Test ist danach mit ihr verknüpft.
// Hängt der Test an einer Aufgabe ohne Änderung, gehört die neue zu ihr und wird mit ihr verknüpft. Aus der Aufgabe selbst kommt kein Text hinein.
// War er schon mit einer Änderung verknüpft, ersetzt die neue sie. Die alte bleibt als „gemeldet als“ im Verlauf stehen.
export function aenderungAusTest(daten, testId, jetzt = zeitstempel()) {
  const e = eintragMit(daten, testId);
  const t = zusatzMit(daten, testId);
  const etappe = eintragMit(daten, t.etappe_id);
  // Der Ist-Zustand gehört zum letzten Durchlauf. Schritte danach kommen dazu. In Projekten aus früheren Versionen stand er manchmal nur in den Schritten davor.
  const alles = verlaufVon(daten, testId);
  const notizen = (liste) => liste.filter((x) => x.notiz && x.ergebnis !== 'bestanden').map((x) => x.notiz).join('\n');
  const ab = alles.findLastIndex((x) => x.ergebnis === 'nicht');
  const ist = notizen(alles.slice(Math.max(ab, 0))) || notizen(alles.slice(alles.slice(0, Math.max(ab, 0)).findLastIndex((x) => x.ergebnis) + 1));
  const gehoert = etappe && etappe.ablage !== 'papierkorb' ? { etappe_id: etappe.eintrag_id, etappe_seit: jetzt } : {};
  const zusatz = { klasse: 'fehler', betrifft: ['logik'], wo: etappe ? (MIT_NUMMER.test(etappe.titel) ? etappe.titel : T('etappe-5', etappe.titel)) : null, ist: ist || null, soll: sollVon(daten, testId) || null, schritte: t.vorgehen || null, ...gehoert };
  const traeger = eintragMit(daten, t.traeger_id);
  const bisher = verknuepfteAenderung(daten, testId);
  const zurAufgabe = traeger && traeger.art === 'aufgabe' && traeger.ablage !== 'papierkorb' && !(istPm(daten) && istErledigtAn(daten, traeger)) && !partnerVon(daten, traeger.eintrag_id);
  const neu = zurAufgabe ? legeAenderungAn(daten, traeger.eintrag_id, { titel: e.titel, zusatz }, jetzt) : neuerEintrag(daten, 'aenderung', e.titel, { zusatz }, jetzt);
  if (bisher && !istGemeldetAls(daten, testId, bisher.eintrag_id)) verbinde(daten, testId, bisher.eintrag_id, 'gemeldet als', e.angelegt_am || jetzt);
  verbinde(daten, testId, neu.eintrag_id, 'gemeldet als', jetzt);
  if (!zurAufgabe) t.traeger_id = neu.eintrag_id;
  // Gehört zu genau diesem Versuch. Nach „Bestanden“ gibt es keinen, zu dem sie gehört.
  const versuch = alles.filter((x) => x.ergebnis).pop();
  if (versuch && versuch.ergebnis === 'nicht') versuch.folge_id = neu.eintrag_id;
  return neu;
}

// direkt: Der Test hing schon an dieser Änderung, sie ist nicht aus ihm entstanden.
// Nach der Erledigung wieder durchgefallen: Das ist ein neuer Fehler und braucht eine neue Änderung. Dann kommt null.
export function aenderungZuTest(daten, testId) {
  const e = verknuepfteAenderung(daten, testId);
  if (!e || e.ablage === 'papierkorb') return null;
  const [erledigt, verworfen] = [istErledigtAn(daten, e), istVerworfen(daten, e)];
  const letztes = verlaufVon(daten, testId).filter((x) => x.ergebnis).pop();
  if ((erledigt || verworfen) && letztes && letztes.ergebnis === 'nicht' && (letztes.getestet_am || '') > (e.geaendert_am || '')) return null;
  return { eintrag: e, erledigt, verworfen, direkt: !istGemeldetAls(daten, testId, e.eintrag_id) };
}

// ---------- Etappen ----------

export const etappenVon = (daten) => eintraegeVon(daten, 'etappe');
export const istFrei = (daten) => !!daten.PROJEKT[0].plan_frei_am;
export const kurzName = (titel) => String(titel).split(':')[0];
// Beginnt der Titel schon mit „Etappe 2“, steht keine Zahl davor. Sonst: „9. Abschluss“. Gespeicherte Titel bleiben, wie sie sind.
const MIT_NUMMER = /^\s*(Etappe|Stage)\s+\d+(?![\d])/i;
export const mitNummer = (titel, nr) => (MIT_NUMMER.test(titel) || !nr ? String(titel) : nr + '. ' + titel);
// Eingeschobene Etappen wie „Verbesserungen 1“ zählen nicht mit. So heißt „Etappe 2“ immer gleich. 0 = eingeschoben
export const istEingeschoben = (daten, e) => ['verbesserungen', 'fehler'].includes(zusatzMit(daten, e.eintrag_id).herkunft);
export const etappenNummer = (daten, e) => (istEingeschoben(daten, e) ? 0 : etappenVon(daten).filter((x) => !istEingeschoben(daten, x)).indexOf(e) + 1);
// „Verbesserungen 1“ und „Fehler beheben 1“ tragen schon ihre eigene Zahl.
// Als Überschrift: „Etappe 2: Adressen“
export const etappenTitel = (daten, e) => { const nr = etappenNummer(daten, e); return !nr || MIT_NUMMER.test(e.titel) ? String(e.titel) : T('etappe-n-name', nr, e.titel); };
export const etappenName = (daten, e) => mitNummer(e.titel, etappenNummer(daten, e));
// In ganzen Sätzen: „Etappe 2“, bei eingeschobenen ihr Name
export const etappenWort = (daten, e) => { const nr = etappenNummer(daten, e); return !nr || MIT_NUMMER.test(e.titel) ? kurzName(e.titel) : T('etappe-5', nr); };
export const etappenKurz = (daten, e) => mitNummer(kurzName(e.titel), etappenNummer(daten, e));
// Mehrere Etappen in einem Satz: „Etappe 4 und 5“, ab drei hintereinander „Etappe 1 bis 3“
export function etappenAufzaehlung(daten, liste) {
  const und = (l) => (l.length > 1 ? T('und', l.slice(0, -1).join(', '), l.at(-1)) : String(l[0]));
  const nummern = liste.map((e) => (MIT_NUMMER.test(e.titel) ? 0 : etappenNummer(daten, e)));
  if (liste.length < 2 || nummern.some((n) => !n)) return und(liste.map((e) => etappenWort(daten, e)));
  const amStueck = nummern.length > 2 && nummern.every((n, i) => !i || n === nummern[i - 1] + 1);
  return amStueck ? T('etappe-bis', nummern[0], nummern.at(-1)) : T('mehrere-etappen', und(nummern));
}
const abgenommen = (daten, e) => !!zusatzMit(daten, e.eintrag_id).abgenommen_am;
export const naechsteEtappe = (daten) => etappenVon(daten).find((e) => !abgenommen(daten, e)) || null;

// Die Etappe, die gerade dran ist, ob schon begonnen oder nicht. Ohne freigegebenen Plan gibt es keine.
export const laufendeEtappe = (daten) => (istFrei(daten) ? naechsteEtappe(daten) : null);

// Das Ganze ist zu nehmen: Alle Etappen sind abgenommen, und das Ganze ist nicht danach abgenommen worden. Wer es ändert, nimmt es danach wieder ab. Eine Abnahme der Änderung allein genügt nicht, siehe schliesseWieder.
export const ganzesZuNehmen = (daten) => {
  const alle = etappenVon(daten);
  if (!alle.length || !istFrei(daten) || laufendeEtappe(daten)) return false;
  const am = alle.map((e) => zusatzMit(daten, e.eintrag_id).abgenommen_am || '');
  if (am.some((x) => !x)) return false;
  const letzte = am.reduce((s, x) => (x > s ? x : s), '');
  return !daten.PROJEKT[0].abgenommen_am || daten.PROJEKT[0].abgenommen_am < letzte;
};
export const rundenVon = (daten, etappeId) => daten.RUNDE.filter((r) => r.art === 'etappe' && r.etappe_id === etappeId).sort((a, b) => a.nummer - b.nummer);
// Hat die KI an dieser Etappe schon gearbeitet oder gerade den Auftrag dafür?
export const begonnen = (daten, etappeId) => { const z = zusatzMit(daten, etappeId); return !!(z.gebaut_am || z.abgenommen_am || z.schnellmodus) || rundenVon(daten, etappeId).length > 0; };

export function etappenStand(daten, e) {
  if (abgenommen(daten, e)) return 'Abgenommen';
  // Bei „Projektmanagement“ ist jede offene Etappe zugänglich, in jeder Reihenfolge.
  if (istPm(daten)) return 'Läuft';
  return istFrei(daten) && (naechsteEtappe(daten) === e || schnellgruppe(daten).includes(e)) ? 'Läuft' : 'Gesperrt';
}

// ---------- Schnellmodus ----------
// Die KI baut alle Etappen nacheinander, der Nutzer testet am Ende alles zusammen.

// Mehr als so viele Etappen: Die App fragt nach, bevor im Schnellmodus gebaut wird.
export const SCHNELL_OHNE_FRAGE = 4;
// Die Etappen, die zusammen an die KI gingen und noch nicht abgenommen sind. Ist nur noch eine übrig, geht es mit ihr wie gewohnt weiter.
export function schnellgruppe(daten) {
  if (!bautKi(daten) || !istFrei(daten)) return [];
  const liste = etappenVon(daten).filter((e) => zusatzMit(daten, e.eintrag_id).schnellmodus && !abgenommen(daten, e));
  return liste.length > 1 ? liste : [];
}
// Wie gebaut wird, entscheidet der Nutzer vor der ersten Etappe. Mit der ersten übernommenen Antwort steht es fest.
export const bauwahlMoeglich = (daten) => bautKi(daten) && istFrei(daten) && etappenVon(daten).length > 1 && !daten.RUNDE.some((r) => r.art === 'etappe' && r.eingespielt_am) && !daten.ETAPPE.some((z) => z.gebaut_am || z.abgenommen_am);
export const schnellGewaehlt = (daten) => bauwahlMoeglich(daten) && daten.PROJEKT[0].bauweise === 'schnell';
export const vieleEtappen = (daten) => schnellGewaehlt(daten) && etappenVon(daten).length > SCHNELL_OHNE_FRAGE;
// Hat der Plan mehr Etappen als bei der Bestätigung, wird noch einmal gefragt.
export const schnellFrage = (daten) => vieleEtappen(daten) && (daten.PROJEKT[0].schnell_bestaetigt || 0) < etappenVon(daten).length;
// Alles, was die KI zusammen baut, vor und nach dem Holen. Leer heißt: Etappe für Etappe.
export const schnellEtappen = (daten) => (schnellGewaehlt(daten) ? etappenVon(daten) : bauwahlMoeglich(daten) ? [] : schnellgruppe(daten));
// Wechselt der Nutzer nach dem Holen, gilt die geholte Ausgabe nicht mehr. Liefert null, wenn es nichts zu ändern gab, sonst { verworfen, gewechselt }.
export function setzeBauweise(daten, bauweise, bestaetigt = false, jetzt = zeitstempel()) {
  const p = daten.PROJEKT[0];
  if (!bauwahlMoeglich(daten) || !['etappen', 'schnell'].includes(bauweise)) return null;
  const wechsel = (p.bauweise || 'etappen') !== bauweise;
  if (!wechsel && !bestaetigt) return null;
  const weg = wechsel ? daten.RUNDE.filter((r) => r.art === 'etappe') : [];
  if (weg.length) daten.RUNDE = daten.RUNDE.filter((r) => !weg.includes(r));
  if (wechsel) { p.schnell_bestaetigt = 0; for (const z of daten.ETAPPE) z.schnellmodus = false; }
  Object.assign(p, { bauweise, geaendert_am: jetzt });
  if (bestaetigt) p.schnell_bestaetigt = etappenVon(daten).length;
  return { verworfen: weg.length > 0, gewechselt: wechsel };
}

// Warum sich zu diesem Test kein Ergebnis eintragen lässt, sonst leer. Jede gebaute Etappe lässt sich testen, in jeder Reihenfolge.
export function etappeGesperrt(daten, etappeId) {
  const e = eintragMit(daten, etappeId);
  // Im Papierkorb zählt die Etappe nicht. Der Test bleibt an seiner Aufgabe oder Änderung nutzbar.
  if (!e || e.ablage === 'papierkorb' || istPm(daten)) return '';
  if (abgenommen(daten, e)) return T('gesperrt-schon-abgenommen');
  return e.ablage !== 'aktiv' || zusatzMit(daten, etappeId).gebaut_am ? '' : T('gesperrt-noch-nicht-gebaut');
}
export const testGesperrt = (daten, testId) => etappeGesperrt(daten, zusatzMit(daten, testId).etappe_id);

// Abgenommen wird der Reihe nach, im Schnellmodus in jeder Reihenfolge. Liefert den Grund, warum diese Etappe noch warten muss, sonst leer.
export function warteGrund(daten, id) {
  if (!istFrei(daten)) return T('erst-plan-freigeben');
  const erste = naechsteEtappe(daten);
  return !erste || erste.eintrag_id === id || schnellgruppe(daten).some((e) => e.eintrag_id === id) ? '' : T('erst-andere-abnehmen', etappenKurz(daten, erste));
}

// Änderungen, die erst nach der Abnahme zu dieser Etappe gekommen sind. Verworfene zählen nicht, spätere Textkorrekturen auch nicht.
export function danachGeaendert(daten, id) {
  const am = zusatzMit(daten, id).abgenommen_am;
  return !am ? [] : [...aenderungenZu(daten, id), ...aenderungenZu(daten, id, 'archiv')].filter((e) => !istVerworfen(daten, e) && (zusatzMit(daten, e.eintrag_id).etappe_seit || '') > am);
}
// In welcher Etappe eine offene Änderung umgesetzt wird. Ein Fehler gehört immer zur laufenden, auch wenn er eine fertige betrifft.
// null heißt: gesammelt für später. In eine abgenommene Etappe kommt nichts mehr hinein.
export function etappeDerAenderung(daten, e) {
  const z = zusatzMit(daten, e.eintrag_id);
  const eigene = eintragMit(daten, z.etappe_id);
  if (istPm(daten)) return eigene && eigene.ablage === 'aktiv' ? eigene : null;
  const offen = eigene && eigene.ablage === 'aktiv' && !abgenommen(daten, eigene) ? eigene : null;
  // Ohne KI: Bei der Abnahme offen geblieben, also gesammelt.
  if (eigene && !offen && !bautKi(daten)) return null;
  // Ohne KI gilt, was der Nutzer selbst zugeordnet hat.
  if (z.klasse === 'fehler' && !(offen && (begonnen(daten, offen.eintrag_id) || !bautKi(daten)))) {
    // Im Schnellmodus laufen alle zugleich. Dann gehört der Fehler zu der Etappe, die er betrifft.
    return schnellgruppe(daten).find((x) => x.eintrag_id === z.betrifft_etappe_id) || laufendeEtappe(daten) || offen;
  }
  return offen;
}
export const offeneAenderungenZu = (daten, id, auchTeile = false) => eintraegeVon(daten, 'aenderung').filter((e) => !istAbgeschlossen(daten, e) && (auchTeile || !beimTeilprojekt(daten, e)) && (etappeDerAenderung(daten, e) || {}).eintrag_id === id);

// Was begonnen oder abgenommen ist, verändert ein neuer Plan nicht.
function istFest(daten, e) {
  const z = zusatzMit(daten, e.eintrag_id);
  return etappenStand(daten, e) === 'Läuft' || !!(z.abgenommen_am || z.geplant_am || z.gebaut_am || z.doku_am) || testsVon(daten, e.eintrag_id).some((t) => verlaufVon(daten, t.eintrag_id).length);
}

// Hat die KI berichtet, hält ein Technik-Test nur auf, wenn er nicht bestanden ist. Was sie nicht testen konnte, bleibt sichtbar, und ein Einsteiger kann es ihr nicht abnehmen.
// Ohne jeden Bericht zählt der Test weiter als offen, sonst ließe sich eine Etappe ganz ungeprüft abnehmen.
export function haeltAuf(daten, testId) {
  if (istErledigt(daten, testId)) return false;
  const t = zusatzMit(daten, testId);
  const berichtet = verlaufVon(daten, testId).some((x) => x.ergebnis || x.gemeldet_von === 'KI') || daten.RUNDE.some((r) => r.etappe_id === t.etappe_id && r.eingespielt_am && r.stand === 'fertig');
  return !(t.bereich === TECHNIK && bautKi(daten) && berichtet && ergebnisVon(daten, testId) !== 'nicht');
}

// Eine offene Änderung sperrt die Abnahme nicht. Die Prüfung, die die App zu ihr angelegt hat, geht mit ihr mit und zählt deshalb auch nicht.
// Mit KI gilt das, solange die Änderung nicht als erledigt gemeldet ist.
export function gehtMitAenderung(daten, testId) {
  const t = zusatzMit(daten, testId);
  if (ergebnisVon(daten, testId)) return false;
  const a = aenderungZuTest(daten, testId);
  if (!a || a.erledigt || a.verworfen || (etappeDerAenderung(daten, a.eintrag) || {}).eintrag_id !== t.etappe_id) return false;
  return !bautKi(daten) ? !!geprueftAenderung(daten, testId) : !!t.wartet_auf_ki;
}
// Die Tests, die vor der Abnahme zählen
const zaehlendeTests = (daten, id, bereich) => testsVon(daten, id, bereich).filter((t) => !gehtMitAenderung(daten, t.eintrag_id));

// Die fünf Schritte. Zwei davon ergeben sich aus den Tests. Gibt es in einem Bereich keine, zählt er erst, wenn gebaut ist und der andere welche hat.
export function schritteVon(daten, id) {
  const z = zusatzMit(daten, id);
  const alle = testsVon(daten, id);
  const ausTests = (name, bereich) => {
    const liste = zaehlendeTests(daten, id, bereich);
    const wie = (w) => liste.filter((t) => ergebnisVon(daten, t.eintrag_id) === w).length;
    const [gut, mangel, nicht] = [wie('bestanden'), wie('mit Mangel'), wie('nicht')];
    const offen = z.gebaut_am ? liste.filter((t) => !istErledigt(daten, t.eintrag_id) && !haeltAuf(daten, t.eintrag_id)).length : 0;
    return { bereich, name: name + (liste.length ? T('von-bestanden', gut, liste.length) + (mangel ? T('davon-mit-mangel', mangel) : '') + (offen ? T('davon-nicht-getestet', offen) : '') : T(alle.length || z.gebaut_am || !bautKi(daten) ? 'nicht-noetig-keine-tests' : 'tests-kommen-klammer')), an: liste.length ? gut + mangel + offen === liste.length : alle.length > 0 && !!z.gebaut_am, nicht, fest: true };
  };
  const haken = (name, feld) => ({ name, feld, an: !!z[feld], fest: false });
  return [haken(T('geplant'), 'geplant_am'), haken(T('gebaut'), 'gebaut_am'), ausTests(T('technik-geprueft'), TECHNIK), ausTests(T('von-dir-getestet'), DEIN_TEST), haken(T('doku-aktualisiert'), 'doku_am')];
}

// Eine eingeschobene Etappe, in der alles verworfen ist: Es gibt nichts zu testen, und sie darf den Weg nicht versperren.
function nurVerworfenes(daten, id) {
  const z = zusatzMit(daten, id);
  const runden = rundenVon(daten, id);
  if (!['verbesserungen', 'fehler'].includes(z.herkunft) || !z.gebaut_am || !runden.length || runden.some((r) => !r.eingespielt_am)) return false;
  const drin = daten.EINTRAG.filter((e) => e.art === 'aenderung' && zusatzMit(daten, e.eintrag_id).etappe_id === id);
  return drin.length > 0 && drin.every((e) => istVerworfen(daten, e) || beimTeilprojekt(daten, e)) && !zaehlendeTests(daten, id).some((t) => haeltAuf(daten, t.eintrag_id));
}

export function abnahmeGrund(daten, id) {
  const s = schritteVon(daten, id);
  if (nurVerworfenes(daten, id)) return '';
  if (!testsVon(daten, id).length) return T(!bautKi(daten) || zusatzMit(daten, id).gebaut_am ? 'es-gibt-noch-keinen-test' : 'tests-kommen');
  const fehlt = s.filter((x) => !x.an && !x.name.includes(T('nicht-noetig-keine-tests').trim())).map((x) => x.name);
  if (fehlt.length) return T('von-erledigt-es-fehlt', s.length - fehlt.length, s.length, fehlt.join(', '));
  return testsVon(daten, id).some((t) => istErledigt(daten, t.eintrag_id)) ? '' : T('noch-kein-test-bestanden');
}

export function setzeSchritt(daten, id, feld, an, jetzt = zeitstempel()) {
  return ['geplant_am', 'gebaut_am', 'doku_am'].includes(feld) && setzeFeld(daten, id, feld, an ? jetzt : null, jetzt);
}

// Auch nach dem Ablegen, Zurückholen oder Anlegen kann eine andere Etappe an der Reihe sein.
export const beginneNaechste = (daten, jetzt = zeitstempel()) => { if (istFrei(daten)) beginne(daten, jetzt); };
const beginne = (daten, jetzt) => { const e = naechsteEtappe(daten); if (e && !zusatzMit(daten, e.eintrag_id).geplant_am) setzeFeld(daten, e.eintrag_id, 'geplant_am', jetzt, jetzt); };

export function gibPlanFrei(daten, jetzt = zeitstempel()) {
  if (!etappenVon(daten).length) return false;
  daten.PROJEKT[0].plan_frei_am = jetzt;
  // Eine Gesamtausgabe, auf die noch ein Plan zurückkommen sollte, ist damit erledigt.
  beendePlanrunde(daten, jetzt);
  daten.PROJEKT[0].geaendert_am = jetzt;
  beginne(daten, jetzt);
  return true;
}

export function nimmAb(daten, id, jetzt = zeitstempel()) {
  const e = eintragMit(daten, id);
  if (!e || etappenStand(daten, e) !== 'Läuft' || abnahmeGrund(daten, id)) return false;
  // Was noch offen ist, verliert die Etappe und wartet unter „Gesammelt für später“. Welche es betraf, bleibt stehen.
  const offen = offeneAenderungenZu(daten, id, true);
  const mitgehend = testsVon(daten, id).filter((t) => gehtMitAenderung(daten, t.eintrag_id));
  for (const x of offen) {
    const z = zusatzMit(daten, x.eintrag_id);
    if (!z.betrifft_etappe_id) z.betrifft_etappe_id = id;
    // Ohne KI bleibt bei einem Fehler die fertige Etappe eingetragen. Daran ist er als gesammelt zu erkennen, siehe etappeDerAenderung.
    setzeEtappe(daten, x.eintrag_id, z.klasse === 'fehler' && !bautKi(daten) ? id : null, jetzt);
  }
  for (const t of mitgehend) zusatzMit(daten, t.eintrag_id).etappe_id = null;
  setzeFeld(daten, id, 'abgenommen_am', jetzt, jetzt);
  beginne(daten, jetzt);
  return true;
}

// Hat eine spätere Etappe schon begonnen, gäbe es nach dem Wiederöffnen zwei laufende. Liefert sie oder null.
// Was zusammen im Schnellmodus gebaut wurde, darf auch zusammen laufen.
export const spaetereBegonnen = (daten, id) => { const alle = etappenVon(daten); const schnell = (x) => !!zusatzMit(daten, x).schnellmodus; return alle.slice(alle.findIndex((e) => e.eintrag_id === id) + 1).find((e) => begonnen(daten, e.eintrag_id) && !(schnell(id) && schnell(e.eintrag_id))) || null; };

// Nimmt die Abnahme zurück. Testergebnisse und später abgenommene Etappen bleiben. War das Ganze abgenommen, gilt auch das nicht mehr.
export function oeffneEtappeWieder(daten, id, jetzt = zeitstempel()) {
  const e = eintragMit(daten, id);
  if (!e || e.art !== 'etappe' || !abgenommen(daten, e) || spaetereBegonnen(daten, id)) return false;
  setzeFeld(daten, id, 'abgenommen_am', null, jetzt);
  daten.PROJEKT[0].abgenommen_am = null;
  // Wer eine geplante Etappe wieder öffnet, nimmt danach auch das Ganze wieder ab.
  if (!istEingeschoben(daten, e)) daten.PROJEKT[0].zuletzt_abgenommen_am = null;
  meldungUeberholt(daten, id);
  beginneNaechste(daten, jetzt);
  return true;
}

// ---------- Reihenfolge der Etappen ----------

export const setzeReihe = (reihe) => reihe.forEach((e, i) => { e.rang = i + 1; });
// Nur woran noch niemand baut, lässt sich verschieben. Hat die KI schon den Auftrag, liefen sonst zwei Etappen zugleich.
export const istVerschiebbar = (daten, e) => !begonnen(daten, e.eintrag_id);

// Bringt eine ungebaute Etappe an den Platz einer anderen ungebauten. Gebaute und abgenommene behalten ihren.
export function verschiebeEtappe(daten, id, zielId, jetzt = zeitstempel()) {
  const alle = etappenVon(daten);
  const lose = alle.filter((e) => istVerschiebbar(daten, e));
  const [von, nach] = [id, zielId].map((x) => lose.findIndex((e) => e.eintrag_id === x));
  if (von < 0 || nach < 0 || von === nach) return false;
  const neu = [...lose];
  neu.splice(nach, 0, ...neu.splice(von, 1));
  const reihe = [...neu];
  setzeReihe(alle.map((e) => (lose.includes(e) ? reihe.shift() : e)));
  daten.PROJEKT[0].geaendert_am = jetzt;
  beginneNaechste(daten, jetzt);
  return true;
}
// Die nächste verschiebbare Etappe davor (-1) oder danach (1)
export function nachbarEtappe(daten, id, um) {
  const lose = etappenVon(daten).filter((e) => istVerschiebbar(daten, e));
  const i = lose.findIndex((e) => e.eintrag_id === id);
  return i < 0 ? null : lose[i + um] || null;
}

// Etappen und Tests haben keinen Status. Liefert [Titel, Text], wenn das Ablegen eine Sperre umgehen oder eine Abnahme verändern würde.
export function offenesAblegen(daten, e, ablage) {
  if (e.art === 'etappe' && ablage === 'archiv' && !abgenommen(daten, e)) return [T('ist-noch-nicht-abgenommen', e.titel), etappenStand(daten, e) === 'Läuft' ? T('die-etappe-laeuft-gerade') : T('im-archiv-zaehlt-die')];
  if (e.art !== 'test') return null;
  const etappe = eintragMit(daten, zusatzMit(daten, e.eintrag_id).etappe_id);
  if (etappe && abgenommen(daten, etappe)) return [T('dieser-test-gehoert-zu'), T('er-ist-teil-der-abnahme', etappe.titel)];
  if (ergebnisVon(daten, e.eintrag_id) === 'nicht') return [T('ist-nicht-bestanden', e.titel), T('danach-zaehlt-der-test', etappe ? T('und-die-etappe-laesst-sich') : '.')];
  return ablage === 'archiv' && !istErledigt(daten, e.eintrag_id) ? [T('ist-noch-offen', e.titel), T('im-archiv-zaehlt-der-test')] : null;
}

// ---------- Plan der KI ----------

const zahlTests = (n) => n + (n === 1 ? T('test-2') : T('tests-3'));

function testAus(zeile) {
  const m = zeile.match(/^\[([^\]]*)\]\s*(.*)$/);
  const [titel, ...rest] = (m ? m[2] : zeile).split('|').map((x) => x.trim());
  // Manche KI schreibt den Namen des Feldes davor. Dann gilt der Name, sonst die Reihenfolge.
  const [a, s] = [TESTABLAUF, SOLLZUSTAND].map((r) => rest.findIndex((x) => r.test(x)));
  const [ablauf, soll] = s >= 0 && a > s ? [rest.slice(a), rest.slice(s, a)] : s === 0 ? [[], rest] : [rest.slice(0, 1), rest.slice(1)];
  const text = (teile, name) => teile.join(' | ').replace(name, '').trim() || null;
  return { bereich: m && /techni(k|cal)/i.test(m[1]) ? TECHNIK : DEIN_TEST, titel, vorgehen: text(ablauf, TESTABLAUF), erwartet: text(soll, SOLLZUSTAND) };
}

const testZeile = (tests) => zahlTests(tests.length) + (tests.length ? ': ' + tests.map((t) => t.titel).join(', ') : '');
const ohneListe = (text) => String(text || '').trim();

// In PLAN.md steht die Nummer vor dem Namen. Wiederholt die KI sie, gehört sie nicht zum Namen.
const ohneNummer = (name) => name.replace(/^\s*\d+\s*[.)]\s+/, '');

// Was die Antwort ändern würde. Nichts wird dabei verändert.
export function deutePlan(daten, roh) {
  const gelesen = liesPlan(String(roh));
  const da = [...etappenVon(daten), ...eintraegeVon(daten, 'etappe', 'archiv')];
  const gesehen = new Set();
  const zeilen = [];
  // Mit KI kommen die Tests erst mit dem Bericht. „0 Tests“ sähe dann nach einem Fehler aus.
  const ohneNull = (n, text) => (n || !bautKi(daten) ? text : '');
  const alleMitNummer = gelesen.etappen.every((q) => ohneNummer(q.name) !== q.name);
  for (const q of gelesen.etappen) {
    const genau = da.find((x) => glatt(x.titel) === glatt(q.name));
    const e = genau || da.find((x) => glatt(x.titel) === glatt(ohneNummer(q.name)));
    if (!genau && (e || alleMitNummer)) q.name = ohneNummer(q.name);
    const schluessel = glatt(q.name);
    const tests = q.tests.map(testAus).filter((t) => t.titel);
    const neu = { name: q.name.trim(), inhalt: ohneListe(q.inhalt), fertig: ohneListe(q.fertig), tests };
    if (gesehen.has(schluessel)) { zeilen.push({ art: 'Doppelt', name: neu.name, text: T('steht-zweimal-in-der') }); continue; }
    gesehen.add(schluessel);
    if (!e) { zeilen.push({ art: 'Neu', name: neu.name, text: [ohneNull(tests.length, testZeile(tests)), neu.inhalt ? '' : T('ohne-inhalt'), neu.fertig ? '' : T('ohne-fertig-wenn')].filter(Boolean).join(', '), neu }); continue; }
    const z = zusatzMit(daten, e.eintrag_id);
    if (e.ablage === 'archiv') { zeilen.push({ art: 'Bleibt', name: e.titel, text: T('liegt-im-archiv') }); continue; }
    if (istFest(daten, e)) { zeilen.push({ art: 'Bleibt', name: e.titel, text: z.abgenommen_am ? T('schon-abgenommen') : T('laeuft-gerade'), id: e.eintrag_id }); continue; }
    const vorhanden = new Map(testsZu(daten, e.eintrag_id).filter((t) => t.ablage !== 'papierkorb').map((t) => [glatt(t.titel), zusatzMit(daten, t.eintrag_id)]));
    const dazu = tests.filter((t) => !vorhanden.has(glatt(t.titel)));
    const abweichend = tests.filter((t) => { const v = vorhanden.get(glatt(t.titel)); return v && ['vorgehen', 'erwartet'].some((f) => t[f] && !gleicherText(t[f], v[f] || '')); }).length;
    const deiner = abweichend ? (abweichend === 1 ? T('1-test-weicht-ab-deiner') : T('tests-weichen-ab-deine', abweichend)) : '';
    const anders = [neu.inhalt && !gleicherText(neu.inhalt, z.inhalt || '') ? T('inhalt') : '', neu.fertig && !gleicherText(neu.fertig, z.fertig_wenn || '') ? T('fertig-wenn-5') : '', dazu.length ? T('dazu-tests', testZeile(dazu)) : ''].filter(Boolean);
    zeilen.push({ art: anders.length ? 'Geändert' : 'Gleich', name: e.titel, text: [...(anders.length ? anders : [ohneNull(vorhanden.size, zahlTests(vorhanden.size))]), deiner].filter(Boolean).join(', '), id: e.eintrag_id, neu: { ...neu, tests: dazu } });
  }
  const ohne = etappenVon(daten).filter((e) => !gesehen.has(glatt(e.titel))).length;
  if (ohne && gelesen.etappen.length) zeilen.push({ art: 'Bleibt', name: ohne + (ohne === 1 ? T('weitere-etappe') : T('weitere-etappen')), text: T('stehen-nicht-in-der') });
  const fragenDa = new Set([...daten.EINTRAG.filter((e) => e.art === 'entscheidung' && e.ablage !== 'papierkorb').map((e) => e.titel), ...daten.RUECKFRAGE.filter((f) => f.herkunft === 'plan').map((f) => f.text)].map(glatt));
  const fragen = [];
  for (const f of gelesen.einwand.filter((x) => x.titel)) { const s = glatt(f.titel); fragen.push({ ...f, schon: fragenDa.has(s) }); fragenDa.add(s); }
  const zahl = gelesen.etappen.length;
  const hinweise = [!gelesen.ende ? T('die-schlusszeile-ende-des') : '', gelesen.zahl && gelesen.zahl !== zahl ? T('die-ki-nennt-etappen', gelesen.zahl, zahl) : '', gelesen.unklar.length ? T('nicht-zugeordnet-und-nicht', gelesen.unklar.slice(0, 5).map((x) => T('zeichen', x.slice(0, 80))).join(', '), gelesen.unklar.length > 5 ? T('und-weitere-zeilen', gelesen.unklar.length - 5) : '') : ''].filter(Boolean);
  return { zahl, vollstaendig: gelesen.ende, zeilen, fragen, hinweise };
}

// Höchstens zwei weitere fertige Antworten. Was darüber hinausgeht, steht beim Grund, damit nichts verloren geht.
export function planfrage(f) {
  const tipp = f.tipp >= 0 ? f.wege[f.tipp] : null;
  const andere = [...new Set(f.wege.filter((x, i) => i !== f.tipp && x !== tipp))];
  const nurNutzer = !!tipp && !andere.length && istNurDu(tipp);
  const grund = [f.grund, nurNutzer ? ohneNurDu(tipp) : '', f.tippgrund, andere.length > 2 ? T('andere-wege') + andere.slice(2).join(' · ') : ''].filter(Boolean).join('\n');
  return { rueckfrage_id: neueKennung(), pruefung_id: null, text: f.titel, art: f.wichtig || f.einwand ? 'wichtig' : 'später', herkunft: 'plan', empfehlung: nurNutzer ? null : tipp, empfehlung_grund: grund || null, wege: andere.length ? andere.slice(0, 2) : null, nur_nutzer: nurNutzer || null, antwort: null, antwort_art: null, verschoben_am: null, erledigt_am: null };
}

// Was begonnen, gebaut oder abgenommen ist, behält seinen Platz. Die übrigen Plätze füllt die Reihenfolge der KI, dann der Rest.
// reihe: Kennungen oder Zeilen in der Reihenfolge der KI
export function neueReihe(daten, reihe, vorher = etappenVon(daten)) {
  const fest = vorher.filter((e) => !reihe.includes(e) && istFest(daten, e));
  const lose = [...reihe, ...vorher.filter((e) => !fest.includes(e) && !reihe.includes(e))];
  return Array.from({ length: fest.length + lose.length }, (_, i) => (fest.includes(vorher[i]) ? vorher[i] : lose.shift()));
}
// Welche Nummer jede Zeile der Vorschau nach dem Übernehmen hat. Ohne Etappe dahinter fehlt sie.
export function vorschaunummern(daten, zeilen) {
  const zu = (z) => (z.id ? eintragMit(daten, z.id) : z);
  const reihe = neueReihe(daten, zeilen.filter((z) => z.neu).map(zu));
  return new Map(zeilen.filter((z) => z.neu || z.id).map((z) => [z, reihe.indexOf(zu(z)) + 1]));
}

// Ein übernommener Plan ist die Antwort, auf die eine Gesamtausgabe ohne Plan gewartet hat. Ansehen allein genügt nicht.
const beendePlanrunde = (daten, jetzt) => { for (const r of daten.RUNDE) if (r.art === 'plan' && !r.eingespielt_am) r.eingespielt_am = jetzt; };
export function uebernimmPlan(daten, roh, jetzt = zeitstempel()) {
  const plan = deutePlan(daten, roh);
  const neueFragen = plan.fragen.filter((f) => !f.schon);
  // Die Fragen der KI gehen auch dann nicht verloren, wenn sie noch keine Etappe nennt.
  if (!plan.zahl && !neueFragen.length) return null;
  neueFragen.forEach((f) => daten.RUECKFRAGE.push(planfrage(f)));
  daten.PROJEKT[0].geaendert_am = jetzt;
  if (!plan.zahl) return { ...plan, neueFragen: neueFragen.length };
  beendePlanrunde(daten, jetzt);
  const vorher = etappenVon(daten);
  const reihe = [];
  for (const z of plan.zeilen) {
    if (!z.neu) continue;
    const e = z.id ? eintragMit(daten, z.id) : neuerEintrag(daten, 'etappe', z.neu.name, { oben: false }, jetzt);
    if (z.neu.inhalt) setzeFeld(daten, e.eintrag_id, 'inhalt', z.neu.inhalt, jetzt);
    if (z.neu.fertig) setzeFeld(daten, e.eintrag_id, 'fertig_wenn', z.neu.fertig, jetzt);
    for (const t of z.neu.tests) neuerTest(daten, e.eintrag_id, t.titel, t, jetzt);
    reihe.push(e);
  }
  setzeReihe(neueReihe(daten, reihe, vorher));
  daten.PROJEKT[0].plan_frei_am = null;
  return { ...plan, neueFragen: neueFragen.length };
}

// Nur die Fragen, die Etappen bleiben ein Vorschlag. erste: die Frage, mit der es weitergeht
export function uebernimmPlanfragen(daten, roh, jetzt = zeitstempel()) {
  const plan = deutePlan(daten, roh);
  const neu = plan.fragen.filter((f) => !f.schon).map((f) => planfrage(f));
  if (!neu.length) return null;
  daten.RUECKFRAGE.push(...neu);
  daten.PROJEKT[0].geaendert_am = jetzt;
  return { zahl: plan.zahl, erste: neu[0].rueckfrage_id };
}

// ---------- Testbericht der KI ----------

const BERICHTSWORT = { bestanden: 'bestanden', 'nicht bestanden': 'nicht', 'nicht getestet': null };

// „- [bestanden] 7 Titel | Beleg“, auch mit fetter oder eingeklammerter Nummer oder der Nummer vorn. vorne: der Titel vor dem ersten Strich oder null
function ergebniszeile(z) {
  const rein = z.replace(/\*\*|__|`/g, '').trim();
  const WORT = '\\[\\s*(bestanden|nicht\\s+bestanden|nicht\\s+getestet|passed|pass|failed|fail|not\\s+passed|not\\s+tested|not\\s+run)\\s*\\]';
  const NUMMER = '(?:Nr\\.?|No\\.?|Test|#)?\\s*\\(?\\s*(\\d+)\\s*\\)?(?![\\d,])\\s*[.:)–-]?';
  const teile = (rest) => { const i = rest.indexOf('|'); return i < 0 ? { vorne: null, notiz: rest.trim() } : { vorne: rest.slice(0, i).trim(), notiz: rest.slice(i + 1).trim() }; };
  const m = rein.match(new RegExp('^(?:[-*•+]\\s*)?' + WORT + '\\s*:?\\s*' + NUMMER + '\\s*(.*)$', 'i'));
  const n = !m && rein.match(new RegExp('^(?:[-*•+]\\s*)?' + NUMMER + '\\s*(.*?)\\s*' + WORT + '\\s*:?\\s*(.*)$', 'i'));
  const wort = (x) => { const w = x.toLowerCase().replace(/\s+/g, ' '); return { passed: 'bestanden', pass: 'bestanden', fail: 'nicht bestanden', 'not run': 'nicht getestet', failed: 'nicht bestanden', 'not passed': 'nicht bestanden', 'not tested': 'nicht getestet' }[w] || w; };
  if (m) return { wort: wort(m[1]), nummer: Number(m[2]), ...teile(m[3]) };
  if (n) { const t = teile(n[4]); return { wort: wort(n[3]), nummer: Number(n[1]), vorne: n[2].replace(/\|/g, ' ').trim() || t.vorne, notiz: t.notiz }; }
  // Sieht aus wie ein Ergebnis, ist aber keins, das sich sicher lesen lässt
  return /^(?:[-*•+]\s*)?(?:(?:Nr\.?|Test|#)?\s*\(?\d+\)?[.:)]?\s*)?\[[^\]]+\]/i.test(rein) ? { wort: 'unklar', nummer: '', vorne: null, notiz: rein, unklar: true } : null;
}
const passt = (a, b) => { const [x, y] = [glatt(a), glatt(b)]; return !!x && !!y && (x.includes(y) || y.includes(x)); };

// Nimmt den Titel vom Anfang des Belegs, auch bei anderer Zeichensetzung. Steht er dort nicht, bleibt der Text, wie er ist.
function ohneTitel(text, titel) {
  // Wörtlich wiederholt: So bleiben auch Zeichen wie % oder é am Ende des Titels nicht hängen.
  const wort = titel.normalize('NFC').trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
  const worte = glatt(titel).split(' ').filter(Boolean);
  const m = (wort && text.match(new RegExp('^["“”„»«\'*_\\s]*' + wort + '(?![\\p{L}\\p{N}])', 'iu'))) || worte.length && text.match(new RegExp('^[^a-z0-9äöüß]*' + worte.join('[^a-z0-9äöüß]+') + '(?![a-z0-9äöüß])', 'i'));
  return m ? text.slice(m[0].length).replace(/^["“”'«»!?.,;:)\]…]*/, '').replace(/^[\s:.–-]+/, '') : text;
}

// Nur Technik-Tests dieser Etappe werden übernommen. Alles andere wird mit Grund genannt.
export function deuteBericht(daten, roh, etappeId) {
  const text = String(roh).normalize('NFC').replace(/\r/g, '');
  const etappe = eintragMit(daten, etappeId);
  const name = ((text.match(/^[\s*_#>-]*(?:Etappe|Stage)[\s*_]*:[\s*_]*(.+)$/im) || [])[1] || '').replace(/[*_\s]+$/, '');
  const nummern = testnummern(daten);
  const nachNummer = new Map([...nummern].map(([id, n]) => [n, id]));
  const zeilen = [];
  for (const z of text.split('\n')) {
    const q = ergebniszeile(z);
    if (q) zeilen.push(q);
    else if (zeilen.length && z.trim() && !/^\s*(?:```|~~~)|ENDE DES BERICHTS|COCKPIT-TESTBERICHT|END OF (?:THE )?REPORT|COCKPIT-TEST-REPORT/i.test(z)) zeilen[zeilen.length - 1].notiz += '\n' + z.trim();
  }
  const gesehen = new Set();
  for (const z of zeilen) {
    if (z.unklar) { z.id = null; z.titel = ''; z.grund = T('nicht-erkannt-bitte-selbst'); continue; }
    const id = nachNummer.get(z.nummer);
    const e = id && eintragMit(daten, id);
    const t = e && zusatzMit(daten, id);
    z.id = id || null;
    z.titel = e ? e.titel : '';
    if (e && z.vorne === null) z.notiz = ohneTitel(z.notiz, e.titel);
    z.grund = !e || e.ablage === 'papierkorb' ? T('diese-nummer-gibt-es-nicht') : e.ablage === 'archiv' ? T('liegt-im-archiv') : z.vorne && !passt(z.vorne, e.titel) ? T('nummer-und-titel-passen', z.vorne) : t.etappe_id !== etappeId ? (t.etappe_id ? T('gehoert-zu-einer-anderen') : T('gehoert-zu-einer-aenderung')) : t.bereich !== TECHNIK ? T('das-ist-dein-test-den') : gesehen.has(id) ? T('steht-schon-weiter-oben') : z.wort === 'nicht getestet' ? 'Bleibt offen' : '';
    if (!z.grund || z.grund === 'Bleibt offen') gesehen.add(id);
  }
  const andere = !!name && !!etappe && ![name, name.replace(/^\d+\s*[.:)–-]?\s+/, ''), name.replace(/^(?:Etappe|Stage)\s*\d*\s*[.:)–-]?\s*/i, '')].some((x) => glatt(x) === glatt(etappe.titel));
  const hinweise = [!/ENDE DES BERICHTS|END OF (?:THE )?REPORT/i.test(text) ? T('die-schlusszeile-ende-des-2') : '', andere ? T('der-bericht-nennt-die', name, etappe.titel) : ''].filter(Boolean);
  return { zeilen, hinweise, andere, zahl: andere ? 0 : zeilen.filter((z) => !z.grund).length, gruende: andere ? 0 : zeilen.filter((z) => z.grund === 'Bleibt offen' && z.notiz).length };
}

export function uebernimmBericht(daten, roh, etappeId, jetzt = zeitstempel()) {
  const b = deuteBericht(daten, roh, etappeId);
  if (!b.zahl && !b.gruende) return 0;
  for (const z of b.zeilen) if (!z.grund) neuesErgebnis(daten, z.id, BERICHTSWORT[z.wort], z.notiz, 'KI', jetzt);
  // Der Grund, warum etwas nicht getestet wurde, bleibt als Schritt stehen.
  for (const z of b.zeilen) if (z.grund === 'Bleibt offen' && z.notiz) neuesErgebnis(daten, z.id, null, T('nicht-getestet', z.notiz), 'KI', jetzt);
  return b.zahl + b.gruende;
}

// ---------- Entscheidungen ----------

export const wegeVon = (daten, id) => daten.LOESUNGSWEG.filter((w) => w.entscheidung_id === id);

export function neuerWeg(daten, id, text, empfohlen = false, jetzt = zeitstempel()) {
  const sauber = String(text).trim();
  if (!sauber) return null;
  const da = wegeVon(daten, id).find((w) => glatt(w.text) === glatt(sauber) && w.text.toLowerCase() === sauber.toLowerCase());
  if (da) return da;
  const w = { weg_id: neueKennung(), entscheidung_id: id, text: sauber, empfohlen, gewaehlt: false, verworfen_weil: null };
  daten.LOESUNGSWEG.push(w);
  beruehrt(daten, id, jetzt);
  return w;
}

export function entscheide(daten, id, wegId, jetzt = zeitstempel()) {
  const e = eintragMit(daten, id);
  const wege = wegeVon(daten, id);
  if (!e || !wege.some((w) => w.weg_id === wegId)) return false;
  for (const w of wege) w.gewaehlt = w.weg_id === wegId;
  zusatzMit(daten, id).entschieden_am = jetzt;
  e.status_id = statusMitName(daten, 'entscheidung', 'Entschieden').status_id;
  beruehrt(daten, id, jetzt);
  return true;
}

export const gewaehlterWeg = (daten, id) => wegeVon(daten, id).find((w) => w.gewaehlt) || null;

export function ersetztDurch(daten, id) {
  const b = beziehungVon(daten, id, 'ersetzt durch');
  const e = b && eintragMit(daten, b.nach_id);
  return e ? { eintrag: e, liegt: e.ablage === 'papierkorb' || (e.ablage === 'archiv' && !gewaehlterWeg(daten, e.eintrag_id)), weg: gewaehlterWeg(daten, e.eintrag_id), am: b.angelegt_am } : null;
}

// Die Etappe, die als Nächstes gebaut wird, wenn noch nicht dasteht, was darin entsteht
export function etappeOhneInhalt(daten) {
  const leer = (e) => { const z = zusatzMit(daten, e.eintrag_id); return !z.gebaut_am && !String(z.inhalt || '').trim(); };
  const e = naechsteEtappe(daten);
  // Im Schnellmodus baut die KI alle, also zählt jede.
  return [...schnellEtappen(daten), e].find((x) => x && leer(x)) || null;
}

// ---------- Entwürfe ----------

// Verworfene Bilder zählen nirgends mit, bleiben aber erhalten.
export const variantenVon = (daten, ansichtId) => daten.VARIANTE.filter((v) => v.ansicht_id === ansichtId && !v.verworfen_am);
export const verworfeneVarianten = (daten, ansichtId) => daten.VARIANTE.filter((v) => v.ansicht_id === ansichtId && v.verworfen_am);
export const gewaehlteVariante = (daten, ansichtId) => variantenVon(daten, ansichtId).find((v) => v.gewaehlt) || null;

export function neueVariante(daten, anhaenge, ansichtId, datei, jetzt = zeitstempel()) {
  const namen = new Set(daten.VARIANTE.filter((v) => v.ansicht_id === ansichtId).map((v) => v.name));
  let i = 0;
  const buchstabe = (n) => (n < 26 ? String.fromCharCode(65 + n) : buchstabe(Math.floor(n / 26) - 1) + String.fromCharCode(65 + (n % 26)));
  while (namen.has(T('variante', buchstabe(i)))) i += 1;
  const a = fuegeDateiHinzu(daten, anhaenge, ansichtId, datei, jetzt);
  const v = { variante_id: neueKennung(), ansicht_id: ansichtId, anhang_id: a.anhang_id, name: T('variante', buchstabe(i)), herkunft: null, verworfen_am: null, vorteil: null, nachteil: null, gewaehlt: false };
  // Kommt ein zweites Bild zur Seite, muss der Nutzer neu wählen.
  for (const x of variantenVon(daten, ansichtId)) x.gewaehlt = false;
  daten.VARIANTE.push(v);
  daten.PROJEKT[0].entwuerfe_am = null;
  return v;
}

// Was auf der Seite „Passen die Entwürfe?“ steht. Zu jeder Seite gehört genau ein Bild.
// doppelt: Seiten mit mehreren Bildern. neu: Bilder, die noch nicht bestätigt sind.
export function entwurfslage(daten) {
  const seiten = eintraegeVon(daten, 'ansicht').map((eintrag) => ({ eintrag, bilder: variantenVon(daten, eintrag.eintrag_id), verworfen: verworfeneVarianten(daten, eintrag.eintrag_id) }));
  const mit = seiten.filter((s) => s.bilder.length);
  return { seiten, mit, doppelt: seiten.filter((s) => s.bilder.length > 1), neu: mit.flatMap((s) => s.bilder).filter((v) => !v.gewaehlt) };
}

export function bestaetigeEntwuerfe(daten, jetzt = zeitstempel()) {
  const { mit, doppelt } = entwurfslage(daten);
  const p = daten.PROJEKT[0];
  if (!mit.length || doppelt.length) return false;
  for (const { eintrag, bilder: [v] } of mit) {
    if (v.gewaehlt) continue;
    v.gewaehlt = true;
    beruehrt(daten, eintrag.eintrag_id, jetzt);
  }
  p.entwuerfe_am = jetzt;
  p.uebersprungene_schritte = (p.uebersprungene_schritte || []).filter((x) => x !== 'Entwürfe');
  p.geaendert_am = jetzt;
  return true;
}

// Das neue Bild kommt an die Stelle des alten. Das alte liegt danach bei den verworfenen.
export function ersetzeBild(daten, anhaenge, varianteId, datei, jetzt = zeitstempel()) {
  const alt = daten.VARIANTE.find((x) => x.variante_id === varianteId);
  if (!alt || alt.verworfen_am) return null;
  const neu = neueVariante(daten, anhaenge, alt.ansicht_id, datei, jetzt);
  neu.herkunft = 'KI-Chat';
  verwirfVariante(daten, varianteId, jetzt);
  return neu;
}

// Das Bild bleibt in der Projektdatei und lässt sich zurückholen.
export function verwirfVariante(daten, varianteId, jetzt = zeitstempel()) {
  const v = daten.VARIANTE.find((x) => x.variante_id === varianteId);
  if (!v || v.verworfen_am) return false;
  Object.assign(v, { verworfen_am: jetzt, gewaehlt: false });
  if (!entwurfslage(daten).mit.length) daten.PROJEKT[0].entwuerfe_am = null;
  beruehrt(daten, v.ansicht_id, jetzt);
  return true;
}
// War dieses Bild bestätigt, als es verworfen wurde? Ein eigenes Feld gibt es dafür nicht. Sicher ist es nur, wenn die letzte Bestätigung noch gilt und das Bild damals schon da war.
function warBestaetigt(daten, v) {
  const am = daten.PROJEKT[0].entwuerfe_am;
  const a = daten.ANHANG.find((x) => x.anhang_id === v.anhang_id);
  return !!am && v.verworfen_am > am && !!a && !!a.angelegt_am && a.angelegt_am <= am;
}
// war: Der Browser weiß noch, dass es bestätigt war. Liefert „bestätigt“, „offen“ oder false.
export function holeVariante(daten, varianteId, jetzt = zeitstempel(), war = false) {
  const v = daten.VARIANTE.find((x) => x.variante_id === varianteId);
  if (!v || !v.verworfen_am) return false;
  const p = daten.PROJEKT[0];
  if (!variantenVon(daten, v.ansicht_id).length && (war || warBestaetigt(daten, v))) {
    Object.assign(v, { verworfen_am: null, gewaehlt: true });
    // „Entwürfe“ gilt wieder als erledigt, wenn sonst nichts zu bestätigen ist.
    if (!p.entwuerfe_am && !entwurfslage(daten).neu.length) p.entwuerfe_am = jetzt;
    beruehrt(daten, v.ansicht_id, jetzt);
    return 'bestätigt';
  }
  // Hat die Seite schon ein anderes Bild, muss der Nutzer neu wählen.
  for (const x of variantenVon(daten, v.ansicht_id)) x.gewaehlt = false;
  v.verworfen_am = null;
  p.entwuerfe_am = null;
  beruehrt(daten, v.ansicht_id, jetzt);
  return 'offen';
}

// ---------- Projektstand ----------
