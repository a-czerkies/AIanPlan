// Ein Ergebnis eintragen, mit allem, was daraus folgt. Der Reiter „Tests“ und das geführte Durchgehen nutzen denselben Weg. Reine Logik.
import { T } from './sprache.mjs';
import { eintragMit, legeErledigtesAb, neuerEintrag, setzeFeld, statusListe, statusMitName, zusatzMit } from './eintraege.mjs';
import { wechsleStatus } from './paar.mjs';
import { aenderungAusTest, aenderungZuTest, erledigterTraeger, mangelVon, neuesErgebnis } from './plan.mjs';
import { verbinde } from './ideen.mjs';
import { fuegeDateiHinzu, istPm, setzeText, textVon, zeitstempel } from './projekt.mjs';
import { offenVerknuepft } from './pruefgruppen.mjs';
import { istWiederDran, kiSagteNichts } from './rueckgabe.mjs';
import { ordneEtappen, schliesseNachPruefung } from './schleife.mjs';
import { alsBildliste, bilderZum, fehltAn, kopiereTestbilder, setzeTestbilder } from './testbilder.mjs';
import { offenesIst, setzeIst } from './verknuepfung.mjs';
import { folgeVon, versucheVon, versuchsname } from './versuche.mjs';

const letzter = (daten, testId) => versucheVon(daten, testId).pop();

// Aus dem letzten nicht bestandenen Versuch wird eine Änderung. Hat die vorige nicht geholfen, gilt sie als erledigt und kommt ins Archiv.
export function neueFolge(daten, anhaenge, testId, vorige = null, jetzt = zeitstempel()) {
  const x = letzter(daten, testId);
  if (vorige) {
    const s = statusMitName(daten, 'aenderung', 'Erledigt') || statusListe(daten, 'aenderung').find((y) => y.ist_abschluss && y.name !== 'Verworfen');
    if (s && !(daten.STATUS.find((y) => y.status_id === vorige.status_id) || {}).ist_abschluss) wechsleStatus(daten, vorige.eintrag_id, s.status_id, jetzt);
    legeErledigtesAb(daten, vorige.eintrag_id, jetzt);
  }
  const e = aenderungAusTest(daten, testId, jetzt);
  if (versucheVon(daten, testId).some((y) => y !== x && y.ergebnis === 'nicht')) e.titel = versuchsname(daten, x);
  kopiereTestbilder(daten, anhaenge, testId, e.eintrag_id, jetzt);
  if (!istPm(daten) && !zusatzMit(daten, e.eintrag_id).etappe_id) ordneEtappen(daten, jetzt);
  return e;
}

// Nur bei „Projektmanagement“: Aus dem letzten nicht bestandenen Versuch wird eine Aufgabe, mit Begründung, Bildern und Etappe. „Wer“ und „Bis“ trägt der Nutzer ein.
export function aufgabeAusPruefung(daten, anhaenge, testId, jetzt = zeitstempel()) {
  const x = letzter(daten, testId);
  if (!x || x.ergebnis !== 'nicht') return null;
  const z = zusatzMit(daten, testId);
  const etappe = eintragMit(daten, z.etappe_id);
  const wieder = versucheVon(daten, testId).some((y) => y !== x && y.ergebnis === 'nicht');
  const e = neuerEintrag(daten, 'aufgabe', wieder ? versuchsname(daten, x) : eintragMit(daten, testId).titel, { oben: false, zusatz: { etappe_id: etappe && etappe.ablage === 'aktiv' ? etappe.eintrag_id : null } }, jetzt);
  if (String(x.notiz || '').trim()) setzeText(daten, e.eintrag_id, x.notiz, jetzt);
  kopiereTestbilder(daten, anhaenge, testId, e.eintrag_id, jetzt);
  z.traeger_id = e.eintrag_id;
  // Sie soll es beheben. Danach wird erneut geprüft, nicht davor.
  verbinde(daten, testId, e.eintrag_id, 'gemeldet als', jetzt);
  x.folge_id = e.eintrag_id;
  return e;
}

// Nur die Begründung oder die Bilder desselben Versuchs. Was der Nutzer in der Änderung selbst geschrieben hat, bleibt.
function aendereVersuch(daten, anhaenge, testId, x, notiz, bilder, jetzt) {
  const [alt, bilderAlt] = [x.notiz, bilderZum(daten, x.ergebnis_id)];
  const inhalteAlt = alsBildliste(anhaenge, bilderAlt);
  setzeIst(daten, testId, notiz, jetzt);
  setzeTestbilder(daten, anhaenge, x.ergebnis_id, bilder, jetzt);
  const e = folgeVon(daten, x);
  if (!e || !daten.BEZIEHUNG.some((b) => b.typ === 'gemeldet als' && b.von_id === testId && b.nach_id === e.eintrag_id)) return;
  if (e.art === 'aufgabe') { if (textVon(daten, e.eintrag_id).trim() === String(alt || '').trim()) setzeText(daten, e.eintrag_id, x.notiz || '', jetzt); }
  else if ((zusatzMit(daten, e.eintrag_id).ist || null) === (alt || null)) setzeFeld(daten, e.eintrag_id, 'ist', x.notiz, jetzt);
  for (const b of inhalteAlt.filter((y) => !bilder.some((z) => z.inhalt === y.inhalt))) {
    const kopie = daten.ANHANG.find((a) => a.eintrag_id === e.eintrag_id && !a.ergebnis_id && a.name === b.name && a.groesse_bytes === b.inhalt.length);
    if (kopie) { anhaenge.delete(kopie.anhang_id); daten.ANHANG = daten.ANHANG.filter((a) => a !== kopie); }
  }
  for (const b of bilder) if (!inhalteAlt.some((y) => y.inhalt === b.inhalt) && fehltAn(daten, { name: b.name, groesse_bytes: b.inhalt.length }, e.eintrag_id)) fuegeDateiHinzu(daten, anhaenge, e.eintrag_id, b, jetzt);
}

// Wieder durchgefallen, und was daraus wurde, ist noch offen: Der neue Versuch gehört dazu, es entsteht nichts Zweites.
// Dort steht danach die neue Begründung, außer der Nutzer hat sie dort selbst geändert. Bilder kommen dazu, keines verschwindet.
function gehoertDazu(daten, anhaenge, e, x, davor, bilder, jetzt) {
  x.folge_id = e.eintrag_id;
  const alt = davor && davor.ergebnis === 'nicht' && (!davor.folge_id || davor.folge_id === e.eintrag_id) ? String(davor.notiz || '').trim() : '';
  if (alt && String(x.notiz || '').trim()) {
    if (e.art === 'aufgabe') { if (textVon(daten, e.eintrag_id).trim() === alt) setzeText(daten, e.eintrag_id, x.notiz, jetzt); }
    else if (String(zusatzMit(daten, e.eintrag_id).ist || '').trim() === alt) setzeFeld(daten, e.eintrag_id, 'ist', x.notiz, jetzt);
  }
  for (const b of bilder) if (fehltAn(daten, { name: b.name, groesse_bytes: b.inhalt.length }, e.eintrag_id)) fuegeDateiHinzu(daten, anhaenge, e.eintrag_id, b, jetzt);
}

// bilder: [{ name, medientyp, inhalt }], nur bei „nicht“.
// aendern: nur die Begründung des letzten Versuchs berichtigen. Sonst ist jedes „Nicht bestanden“ ein neuer Versuch.
// Liefert { nurText, neu, archiviert, wiederAuf }. neu: die Änderung dazu. wiederAuf: eine erledigte Seite, nach der die App fragt.
export function trageErgebnisEin(daten, anhaenge, testId, ergebnis, notiz = '', bilder = [], jetzt = zeitstempel(), aendern = false) {
  const aus = { nurText: false, neu: null, archiviert: null, wiederAuf: null };
  const wiederDran = istWiederDran(daten, testId);
  const alt = ergebnis === 'nicht' && aendern ? offenesIst(daten, testId) : null;
  if (alt && alt.gemeldet_von !== 'KI') {
    aendereVersuch(daten, anhaenge, testId, alt, notiz, bilder, jetzt);
    return { ...aus, nurText: true, wiederAuf: erledigterTraeger(daten, testId) };
  }
  // Ohne Aussage der KI gilt nichts als behoben. Dann geht dieselbe Änderung noch einmal mit.
  const gemeldet = wiederDran && !kiSagteNichts(daten, testId);
  const vor = aenderungZuTest(daten, testId);
  const davor = letzter(daten, testId);
  neuesErgebnis(daten, testId, ergebnis, notiz, 'du', jetzt);
  const x = letzter(daten, testId);
  if (ergebnis !== 'nicht') {
    const offen = !istPm(daten) && ergebnis === 'mit Mangel' && vor && !vor.direkt && !vor.erledigt && !vor.verworfen;
    if (offen) { verwirfMitMangel(daten, testId, vor.eintrag, jetzt); return aus; }
    return { ...aus, archiviert: schliesseNachPruefung(daten, testId, jetzt) };
  }
  if (bilder.length) setzeTestbilder(daten, anhaenge, x.ergebnis_id, bilder, jetzt);
  if (istPm(daten)) {
    // Hier entsteht nichts von selbst. Hängt schon etwas Offenes daran, gehört der Versuch dazu, sonst fragt die App, was jetzt passiert.
    const da = offenVerknuepft(daten, testId);
    if (da) { gehoertDazu(daten, anhaenge, da, x, davor, bilder, jetzt); return aus; }
    // Was aus einem früheren Versuch entstand und erledigt ist, bleibt erledigt.
    const fertig = erledigterTraeger(daten, testId);
    return { ...aus, wiederAuf: fertig && !versucheVon(daten, testId).some((y) => y.folge_id && y.folge_id === (zusatzMit(daten, testId).traeger_id || null)) ? fertig : null };
  }
  // Eine selbst angelegte Änderung mit ihrer Prüfung: Sie geht noch einmal mit, es entsteht keine neue.
  if (vor && vor.direkt && !vor.verworfen) {
    if (vor.erledigt) return { ...aus, wiederAuf: vor.eintrag };
    gehoertDazu(daten, anhaenge, vor.eintrag, x, davor, bilder, jetzt);
    return aus;
  }
  if (vor && !vor.verworfen && !vor.erledigt && !gemeldet) { gehoertDazu(daten, anhaenge, vor.eintrag, x, davor, bilder, jetzt); return aus; }
  return { ...aus, neu: neueFolge(daten, anhaenge, testId, vor && !vor.verworfen ? vor.eintrag : null, jetzt) };
}

// Der Nutzer nimmt es hin. Die Änderung dazu wird nicht mehr gebraucht, der Mangel ist ihr Grund.
function verwirfMitMangel(daten, testId, e, jetzt) {
  const s = statusMitName(daten, 'aenderung', 'Verworfen');
  if (!s) return;
  wechsleStatus(daten, e.eintrag_id, s.status_id, jetzt);
  setzeFeld(daten, e.eintrag_id, 'grund', (mangelVon(daten, testId) || {}).text || T('mangel-weil-verworfen'), jetzt);
}
// Der Nutzer hat eine erledigte Änderung wieder geöffnet: Der letzte Versuch gehört zu ihr.
export function merkeFolge(daten, testId, id) { const x = letzter(daten, testId); const e = eintragMit(daten, id); if (x && x.ergebnis === 'nicht' && e && !x.folge_id) x.folge_id = id; }
