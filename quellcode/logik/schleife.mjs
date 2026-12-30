// Der Kreislauf beim Bauen: Prompt holen, Bericht einfügen, Meldungen durchgehen, testen, alles zusammen zurück. Reine Logik.
// Dazu, wohin Fehler und Wünsche gehen, und die eingeschobenen Etappen „Verbesserungen“ und „Fehler beheben“.
import { T, SPRACHEN, mitSprache } from './sprache.mjs';
import { glatt } from './austausch.mjs';
import { eintraegeVon, eintragMit, istAbgeschlossen, istVerworfen, loescheEndgueltig, legeAb, legeErledigtesAb, neuerEintrag, partnerVon, setzeEtappe, setzeFeld, statusListe, statusMitName, testsAmPaar, zusatzMit } from './eintraege.mjs';
import { rundeFuer } from './bauprompt.mjs';
import { deuteAenderungspruefung, deuteAlleBerichte, deuteEtappenbericht } from './etappenbericht.mjs';
import { wechsleStatus } from './paar.mjs';
import { beimTeilprojekt, ganzesZuNehmen, abnahmeGrund, aenderungAusTest, aenderungZuTest, beginneNaechste, begonnen, DEIN_TEST, ergebnisVon, etappeDerAenderung, etappenVon, etappenWort, fielBeimNutzerDurch, haeltAuf, istEingeschoben, istErledigt, istFrei, laufendeEtappe, neuerTest, neuesErgebnis, nimmAb, offeneAenderungenZu, rundenVon, schnellEtappen, schnellGewaehlt, schnellgruppe, setzeReihe, sollSatz, TECHNIK, testsVon, verlaufVon, wartetAufKi } from './plan.mjs';
import { bautKi, istPm, neueKennung, zeitstempel } from './projekt.mjs';
import { betroffeneEtappe, gesammelte, gruppenteile, istWiederDran, merkeRunde, rueckgabeInhalt, rueckgabeTeile, sammelrunden, wartendeGruppe, wartendeRunde } from './rueckgabe.mjs';
import { merkeAntwort, merkeVerlauf } from './verlauf.mjs';
import { ausgegebenIn, meldungenIn } from './lesbar.mjs';
import { teilprojektVon } from './zuordnung.mjs';

const mitKiGebaut = (daten) => bautKi(daten);
const eineZeileAus = (x) => String(x ?? '').replace(/\s+/g, ' ').trim();
const offeneListe = (daten) => eintraegeVon(daten, 'aenderung').filter((e) => !istAbgeschlossen(daten, e) && !beimTeilprojekt(daten, e));

// ---------- Fehler und Wunsch ----------

const zahlAm = (titel) => Number((String(titel).match(/(\d+)\s*$/) || [])[1]) || 0;
// Eine eingeschobene Etappe kommt direkt nach allem, was schon begonnen hat. Der Plan gilt dabei weiter als freigegeben.
export const zwischenInhalt = (herkunft) => (herkunft === 'fehler' ? T('inhalt-fehler-beheben') : T('inhalt-verbesserungen'));
// Der gespeicherte Satz spricht die KI an. Auf der Seite steht er so, dass er für den Nutzer stimmt.
export const inhaltFuerNutzer = (z) => (z.herkunft === 'verbesserungen' && SPRACHEN.some((s) => mitSprache(s, () => T('inhalt-verbesserungen')) === z.inhalt) ? T('inhalt-verbesserungen-anzeige') : z.inhalt);
function neueZwischenetappe(daten, herkunft, jetzt) {
  const alle = daten.EINTRAG.filter((e) => e.art === 'etappe' && zusatzMit(daten, e.eintrag_id).herkunft === herkunft);
  const n = Math.max(0, ...alle.map((e) => zahlAm(e.titel))) + 1;
  const vorher = etappenVon(daten);
  const platz = vorher.findLastIndex((e) => begonnen(daten, e.eintrag_id)) + 1;
  const [titel, inhalt] = [herkunft === 'fehler' ? T('fehler-beheben-nr', n) : T('verbesserungen-nr', n), zwischenInhalt(herkunft)];
  const e = neuerEintrag(daten, 'etappe', titel, { oben: false, zusatz: { herkunft, inhalt, fertig_wenn: T('fertig-wenn-umgesetzt'), geplant_am: jetzt } }, jetzt);
  setzeReihe([...vorher.slice(0, platz), e, ...vorher.slice(platz)]);
  // Kommt noch Arbeit dazu, ist das Ganze nicht mehr abgenommen.
  daten.PROJEKT[0].abgenommen_am = null;
  return e;
}

// Ist alles abgenommen und es gibt einen offenen Fehler, braucht er eine eigene Etappe. Liefert sie oder null.
export function sorgeFuerFehler(daten, jetzt = zeitstempel()) {
  if (istPm(daten) || !istFrei(daten) || !etappenVon(daten).length || laufendeEtappe(daten)) return null;
  // Ohne KI bestimmt der Nutzer, wann etwas drankommt, das bei der Abnahme offen war.
  const liegt = (e) => { const x = eintragMit(daten, zusatzMit(daten, e.eintrag_id).etappe_id); return !mitKiGebaut(daten) && !!x && x.ablage === 'aktiv' && !!zusatzMit(daten, x.eintrag_id).abgenommen_am; };
  const fehler = offeneListe(daten).filter((e) => zusatzMit(daten, e.eintrag_id).klasse === 'fehler' && !liegt(e));
  if (!fehler.length) return null;
  const etappe = neueZwischenetappe(daten, 'fehler', jetzt);
  for (const e of fehler) ordneZu(daten, e.eintrag_id, etappe.eintrag_id, jetzt);
  return etappe;
}

// Eine eingeschobene Etappe, für die nichts mehr zu bauen ist, geht in den Papierkorb. Sonst gäbe es einen Auftrag ohne Inhalt. Liefert, wie viele es waren.
function raeumeZwischenetappen(daten, jetzt) {
  const nochDrin = (id) => (e) => !beimTeilprojekt(daten, e) && (istAbgeschlossen(daten, e) ? !mitKiGebaut(daten) && e.ablage !== 'papierkorb' && !istVerworfen(daten, e) && zusatzMit(daten, e.eintrag_id).etappe_id === id : e.ablage === 'aktiv' && (etappeDerAenderung(daten, e) || {}).eintrag_id === id);
  const leer = etappenVon(daten).filter((e) => ['verbesserungen', 'fehler'].includes(zusatzMit(daten, e.eintrag_id).herkunft) && !begonnen(daten, e.eintrag_id) && !testsVon(daten, e.eintrag_id).length && !daten.EINTRAG.filter((x) => x.art === 'aenderung').some(nochDrin(e.eintrag_id)));
  leer.forEach((e) => legeAb(daten, e.eintrag_id, 'papierkorb', jetzt));
  if (leer.length) beginneNaechste(daten, jetzt);
  return leer.length;
}
// Nach jedem Statuswechsel, Ablegen und Zurückholen: Offene Fehler haben eine Etappe, leere eingeschobene sind weg.
export function ordneEtappen(daten, jetzt = zeitstempel()) {
  if (istPm(daten)) return 0;
  const weg = raeumeZwischenetappen(daten, jetzt);
  sorgeFuerFehler(daten, jetzt);
  return weg;
}

// Ein offener Fehler, der noch keine Etappe hat, zum Beispiel aus einer älteren Projektdatei. Er darf nicht als Wunsch in eine Sammelprüfung.
export const fehlerOhneEtappe = (daten) => !istPm(daten) && istFrei(daten) && etappenVon(daten).length > 0 && !laufendeEtappe(daten) && gesammelte(daten).some((e) => zusatzMit(daten, e.eintrag_id).klasse === 'fehler');

// Setzt die Etappe, in der gebaut wird. Welche die Änderung inhaltlich betrifft, bleibt stehen.
function ordneZu(daten, id, etappeId, jetzt) {
  const z = zusatzMit(daten, id);
  if (z.etappe_id === etappeId) return;
  if (z.etappe_id && !z.betrifft_etappe_id) z.betrifft_etappe_id = z.etappe_id;
  setzeEtappe(daten, id, etappeId, jetzt);
  if (!mitKiGebaut(daten)) pruefungFuer(daten, id, etappeId, false, jetzt);
}

// Ohne KI legt der Nutzer selbst fest, in welcher Etappe er etwas umsetzt. null: noch in keiner
export function ordneSelbstZu(daten, id, etappeId, jetzt = zeitstempel()) {
  if ((zusatzMit(daten, id).etappe_id || null) === (etappeId || null)) return false;
  if (etappeId) ordneZu(daten, id, etappeId, jetzt); else setzeEtappe(daten, id, null, jetzt);
  return true;
}

export function neueAenderung(daten, { titel, klasse = 'wunsch', betrifft = null }, jetzt = zeitstempel()) {
  const e = neuerEintrag(daten, 'aenderung', titel, { zusatz: { klasse, betrifft: [], betrifft_etappe_id: betrifft || null } }, jetzt);
  return e && { eintrag: e, etappe: klasse === 'fehler' ? sorgeFuerFehler(daten, jetzt) : null };
}

// Ein Fehler, der erst nach der Abnahme auffällt. Ergebnis und Abnahme bleiben, wie sie sind. „Ist“ bleibt leer.
export function fehlerZuTest(daten, testId, jetzt = zeitstempel()) {
  const { etappe_id } = zusatzMit(daten, testId);
  if (!etappe_id || !(zusatzMit(daten, etappe_id) || {}).abgenommen_am) return null;
  const e = aenderungAusTest(daten, testId, jetzt);
  Object.assign(zusatzMit(daten, e.eintrag_id), { ist: null, etappe_id: null, etappe_seit: null, betrifft_etappe_id: etappe_id });
  sorgeFuerFehler(daten, jetzt);
  return e;
}

// Was mit einer neuen Änderung geschieht. Vor dem Eintragen und danach derselbe Satz. etappe: Name der Etappe oder ''
export function wasPassiert(daten, klasse) {
  const ki = mitKiGebaut(daten);
  const etappen = etappenVon(daten);
  if (istPm(daten) || !etappen.length || !istFrei(daten)) return { art: 'liste', etappe: '' };
  const e = laufendeEtappe(daten);
  const etappe = e ? etappenWort(daten, e) : '';
  if (klasse === 'fehler') return !e ? { art: 'fehleretappe', etappe } : !ki ? { art: 'fehler-selbst', etappe } : { art: begonnen(daten, e.eintrag_id) ? 'fehler-rueckgabe' : 'fehler-start', etappe };
  return e && begonnen(daten, e.eintrag_id) ? { art: 'wunsch-danach', etappe } : { art: 'wunsch-jetzt', etappe };
}

// ---------- Prüfung zu einer Änderung ----------

const inAbgenommener = (daten, id) => { const e = eintragMit(daten, id); return !!e && e.ablage === 'aktiv' && !!zusatzMit(daten, id).abgenommen_am; };
// Jede umgesetzte Änderung prüft der Nutzer einmal. Hat sie schon einen eigenen Test, der noch offen ist, genügt der.
// Was schon bestanden ist, sagt über den neuen Umbau nichts. Dann entsteht eine neue Prüfung, und das alte Ergebnis bleibt stehen.
// wartet: Fällig wird die Prüfung erst, wenn die KI die Änderung als erledigt meldet.
function pruefungFuer(daten, id, etappeId, wartet, jetzt) {
  const da = testsAmPaar(daten, id).filter((t) => { const z = zusatzMit(daten, t.eintrag_id); return z.bereich !== TECHNIK && !istErledigt(daten, t.eintrag_id) && !inAbgenommener(daten, z.etappe_id); });
  const z = zusatzMit(daten, id);
  const liste = da.length ? da : [neuerTest(daten, id, eintragMit(daten, id).titel, { bereich: DEIN_TEST, vorgehen: T('pruefung-ablauf'), erwartet: eineZeileAus(z.soll) || sollSatz(daten, id) }, jetzt)];
  for (const t of liste) {
    const x = zusatzMit(daten, t.eintrag_id);
    // Ein Test der Etappe, der durchgefallen ist, bleibt, wie er ist. Er kommt nach der Meldung der KI von selbst wieder dran.
    if (x.etappe_id === etappeId && !x.wartet_auf_ki && ergebnisVon(daten, t.eintrag_id)) continue;
    Object.assign(x, { etappe_id: etappeId, wartet_auf_ki: wartet });
  }
  return da.length ? [] : liste.map((t) => t.eintrag_id);
}

// ---------- Ausgeben ----------

// Hält eine Runde fest und legt die Prüfungen zu den mitgegebenen Änderungen an. p kommt aus baueEtappenprompt oder rueckgabetext.
export function gibRundeAus(daten, etappeId, p, jetzt = zeitstempel()) {
  // Wird eine wartende Runde ersetzt, bleibt bekannt, welche Prüfungen die App dafür schon angelegt hat.
  const vorher = new Map(ausgegebenIn(wartendeRunde(daten, etappeId)).filter((x) => x.pruefungen).map((x) => [x.id, x.pruefungen]));
  const ausgegeben = p.ausgegeben.map((x) => {
    if (x.art !== 'aenderung') return x;
    ordneZu(daten, x.id, etappeId, jetzt);
    const neu = pruefungFuer(daten, x.id, etappeId, true, jetzt);
    const alle = [...(vorher.get(x.id) || []), ...neu];
    return alle.length ? { ...x, pruefungen: alle } : x;
  });
  const r = merkeRunde(daten, { art: 'etappe', etappeId, nummer: p.runde, ausgegeben, prompt: typeof p.text === 'string' ? p.text : '' }, jetzt);
  if (!zusatzMit(daten, etappeId).geplant_am) setzeFeld(daten, etappeId, 'geplant_am', jetzt, jetzt);
  return r;
}
// Im Schnellmodus entsteht für jede Etappe eine wartende Runde. Alle gehören zusammen und tragen denselben Prompt.
// p: { teile: [{ etappeId, runde, ausgegeben }], text }
export function gibGruppeAus(daten, p, jetzt = zeitstempel()) {
  const wartend = daten.RUNDE.filter((r) => r.art === 'etappe' && !r.eingespielt_am && r.gruppe_id);
  const gruppe_id = (wartend[0] || {}).gruppe_id || neueKennung();
  const dabei = new Set(p.teile.map((t) => t.etappeId));
  // Was diesmal nicht mehr mitgeht, wartet auch auf keine Antwort.
  daten.RUNDE = daten.RUNDE.filter((r) => !(wartend.includes(r) && !dabei.has(r.etappe_id)));
  return p.teile.map((t) => { zusatzMit(daten, t.etappeId).schnellmodus = true; return Object.assign(gibRundeAus(daten, t.etappeId, { ...t, text: p.text }, jetzt), { gruppe_id }); });
}
export const gibSammelpruefungAus = (daten, p, jetzt = zeitstempel()) => merkeRunde(daten, { art: 'sammelprüfung', nummer: p.runde, ausgegeben: p.ausgegeben, prompt: p.text }, jetzt);
// Was eine Gesamtausgabe zusätzlich enthält und welche Runde damit beginnt. Testet der Nutzer gerade, wartet die KI, und es beginnt keine.
// Liefert { art: 'plan' }, { art: 'etappe', etappeId, … }, { art: 'gruppe', teile, … } oder null.
export function mitgabeFuerGesamt(daten) {
  if (!etappenVon(daten).length || !istFrei(daten)) return { art: 'plan' };
  const s = schleifenstand(daten);
  if (!s || !s.etappe || !['ausgabe', 'prompt', 'antwort', 'rueckgabe'].includes(s.schritt)) return null;
  if (s.gruppe) return { art: 'gruppe', ...gruppenteile(daten) };
  const etappeId = s.etappe.eintrag_id;
  return { art: 'etappe', etappeId, runde: rundeFuer(daten, etappeId), ...rueckgabeTeile(daten, etappeId) };
}
// Ohne Plan ist die erste Antwort der KI ein Plan.
export const gibPlanrundeAus = (daten, text, jetzt = zeitstempel()) => merkeRunde(daten, { art: 'plan', nummer: 1, prompt: text }, jetzt);
// Ist der Plan freigegeben, wartet niemand mehr auf einen, egal wie er entstanden ist.
export const wartendePlanrunde = (daten) => (istFrei(daten) ? null : daten.RUNDE.find((r) => r.art === 'plan' && !r.eingespielt_am) || null);
export const wartendeSammelrunde = (daten) => sammelrunden(daten).find((r) => !r.eingespielt_am) || null;
// „Später, erst bauen“: Die geholte Prüfung zählt nicht mehr. Die Wünsche bleiben gesammelt.
export function zieheSammelrundeZurueck(daten, jetzt = zeitstempel()) {
  const r = wartendeSammelrunde(daten);
  if (!r) return false;
  daten.RUNDE = daten.RUNDE.filter((x) => x !== r);
  daten.PROJEKT[0].geaendert_am = jetzt;
  return true;
}

// ---------- Einspielen ----------

const meldung = (art, mehr) => ({ kennung: neueKennung(), art, wahl: null, antwort: null, entschieden_am: null, ...mehr });

// Übernimmt den Bericht. Was der Nutzer entscheiden muss, steht danach als Meldung an der Runde.
// ungeprueft: Zu Punkten der Rückgabe fehlt eine Aussage, und der Nutzer testet trotzdem. Sie gelten als gebaut, der Test dazu ist wieder offen.
export function spieleBerichtEin(daten, runde, roh, jetzt = zeitstempel(), ungeprueft = false) {
  if (runde.eingespielt_am) return null; // dieselbe Runde nie zweimal
  const q = deuteEtappenbericht(daten, roh, runde);
  if (q.grund) return null;
  const { bericht: b } = q;
  const id = runde.etappe_id;
  const fertig = b.stand === 'fertig';
  // Gleich heißen dürfen ein Technik-Test und ein eigener. Sie bleiben zwei Tests, sonst nähme die KI dem Nutzer seinen ab.
  const [vorhanden, meine] = [TECHNIK, DEIN_TEST].map((b) => new Map(testsVon(daten, id, b).map((t) => [glatt(t.titel), t])));
  const technik = q.neueTests.filter((t) => t.bereich === TECHNIK);
  const eigene = q.neueTests.filter((t, i, l) => t.bereich !== TECHNIK && !meine.has(glatt(t.titel)) && l.findIndex((x) => x.bereich !== TECHNIK && glatt(x.titel) === glatt(t.titel)) === i);
  const ungetestet = [];
  for (const t of technik) {
    const e = vorhanden.get(glatt(t.titel)) || neuerTest(daten, id, t.titel, t, jetzt);
    vorhanden.set(glatt(t.titel), e);
    // Was der Nutzer selbst nicht bestanden hat, prüft er auch selbst wieder. Das „bestanden“ der KI ist dann nur eine Meldung.
    const vorrang = t.ergebnis === 'bestanden' && fielBeimNutzerDurch(daten, e.eintrag_id);
    neuesErgebnis(daten, e.eintrag_id, t.ergebnis === 'nicht getestet' || vorrang ? null : t.ergebnis, t.beleg || (vorrang ? T('ki-hat-es-behoben') : '') || (t.ergebnis === 'nicht getestet' ? T('nicht-getestet-notiz') : ''), 'KI', jetzt);
    if (t.ergebnis === 'nicht getestet') ungetestet.push({ titel: t.titel, text: t.beleg || '' });
  }
  // Ohne eigenen Test ließe sich die Etappe nie abnehmen. Dann prüft der Nutzer, ob „Fertig, wenn“ stimmt.
  const ohneTest = fertig && !eigene.length && !testsVon(daten, id, DEIN_TEST).length;
  const etappe = eintragMit(daten, id);
  const tests = ohneTest ? [{ bereich: DEIN_TEST, titel: T('etappe-ausprobieren', etappe.titel), vorgehen: T('pruefung-ablauf'), erwartet: zusatzMit(daten, id).fertig_wenn || T('etappe-ausprobieren-soll') }] : eigene;
  const meldungen = [
    ...b.fragen.map((f) => meldung('frage', { text: f.text, worum: f.worum, empfehlung: f.empfehlung, wege: f.wege, grund: f.grund, nurNutzer: f.nurNutzer })),
    ...b.anders.map((x) => meldung('anders', { text: x.text, geplant: x.geplant, grund: x.grund })),
    ...b.entschieden.map((x) => meldung('entschieden', { text: x.text, grund: x.grund })),
    ...[...b.rueckgabe].sort((x, y) => x.ok - y.ok).map((x) => meldung('rueckgabe', { ok: x.ok, nr: x.nummer, id: x.zu.id, von: x.zu.art, titel: x.zu.titel, text: x.text })),
    ...(ungetestet.length ? [meldung('ungetestet', { liste: ungetestet })] : []),
    ...(tests.length ? [meldung('tests', { liste: tests.map(({ titel, vorgehen, erwartet }) => ({ titel, vorgehen, erwartet })) })] : []),
  ];
  const nurTests = meldungen.length === 1 && meldungen[0].art === 'tests';
  Object.assign(runde, { eingespielt_am: jetzt, stand: b.stand, version: b.version || null, antwort_roh: String(roh), meldungen });
  if (fertig) for (const feld of ['gebaut_am', 'doku_am']) if (!zusatzMit(daten, id)[feld]) setzeFeld(daten, id, feld, jetzt, jetzt);
  merkeAntwort(daten, 'Geändert', 'Bericht zu „' + etappe.titel + '“, Runde ' + runde.nummer + ',', { eintrag_id: id }, jetzt);
  daten.PROJEKT[0].geaendert_am = jetzt;
  if (nurTests) nimmTests(daten, id, jetzt);
  if (ungeprueft) for (const x of q.ohneAussage) pruefungenFaellig(daten, { von: x.art, id: x.id, ohneAussage: true }, id, jetzt);
  return { meldungen, stand: b.stand, nichtUebernommen: q.nichtUebernommen, ohneMeldung: q.ohneMeldung };
}

// Übernimmt alle Berichte einer Antwort. trotzdem: Es fehlen welche, und der Nutzer macht mit den übrigen weiter. Die fehlenden gelten als nicht gebaut und gehen mit der nächsten Rückgabe mit.
export function spieleGruppeEin(daten, runde, roh, trotzdem = false, jetzt = zeitstempel(), ungeprueft = false) {
  const runden = wartendeGruppe(daten, runde);
  const q = deuteAlleBerichte(daten, roh, runden);
  if (q.grund || !(q.vollstaendig || trotzdem)) return null;
  const aus = q.teile.map((t) => spieleBerichtEin(daten, t.runde, t.text, jetzt, ungeprueft));
  if (aus.some((x) => !x)) return null;
  daten.RUNDE = daten.RUNDE.filter((r) => !q.fehlt.includes(r));
  return { meldungen: aus.flatMap((x) => x.meldungen), nichtUebernommen: q.nichtUebernommen, ohneMeldung: q.ohneMeldung };
}

// ---------- Meldungen durchgehen ----------

const RANG_MELDUNG = ['frage', 'anders', 'entschieden', 'rueckgabe', 'ungetestet', 'tests'];
// Alle Meldungen der letzten Runde dieser Etappe, die der Nutzer entscheidet: { runde, liste, offen }
export function meldungsstand(daten, etappeId) {
  const runde = rundenVon(daten, etappeId).filter((r) => r.eingespielt_am && r.meldungen).pop();
  if (!runde) return { runde: null, liste: [], offen: [] };
  // Die Tests zählen nicht als Eintrag. Sie kommen von selbst dazu, sobald alles andere entschieden ist.
  const liste = meldungenIn(runde).filter((m) => (m.art !== 'rueckgabe' || !m.ueberholt) && (m.art !== 'tests' || (!m.entschieden_am && !meldungenIn(runde).some((x) => x.art !== 'tests' && !x.entschieden_am && !x.ueberholt)))).sort((a, b) => RANG_MELDUNG.indexOf(a.art) - RANG_MELDUNG.indexOf(b.art));
  return { runde, liste, offen: liste.filter((m) => !m.entschieden_am) };
}

// Alles aus der letzten gemeinsamen Antwort: { runde, teile: [{ etappe, runde, liste, offen }], offen }. runde: die mit der höchsten Nummer
export function gruppenmeldungen(daten, gruppe) {
  const staende = gruppe.map((etappe) => ({ etappe, ...meldungsstand(daten, etappe.eintrag_id) })).filter((x) => x.runde);
  const zuletzt = staende.reduce((x, y) => (y.runde.eingespielt_am > x ? y.runde.eingespielt_am : x), '');
  // Eine Frage, die aus einer früheren Antwort noch offen ist, geht nicht verloren.
  const teile = staende.filter((x) => x.runde.eingespielt_am === zuletzt || x.offen.length);
  return { runde: teile.reduce((x, y) => (!x || y.runde.nummer > x.nummer ? y.runde : x), null), teile, offen: teile.flatMap((x) => x.offen) };
}
// Die Runde, auf deren Bericht die App beim Bauen gerade wartet. Im Schnellmodus kann es die einer späteren Etappe sein.
export function wartendeBaurunde(daten) {
  const e = laufendeEtappe(daten);
  return (e && wartendeRunde(daten, e.eintrag_id)) || schnellgruppe(daten).map((x) => wartendeRunde(daten, x.eintrag_id)).find(Boolean) || null;
}
// Zu welcher Etappe gehört diese Meldung?
export const etappeZurMeldung = (daten, kennung) => (daten.RUNDE.find((r) => meldungenIn(r).some((m) => m.kennung === kennung)) || {}).etappe_id || null;

// Legt die Tests aus dem Bericht an und merkt, dass sie übernommen sind.
function nimmTests(daten, etappeId, jetzt) {
  const { runde } = meldungsstand(daten, etappeId);
  const m = runde && meldungenIn(runde).find((x) => x.art === 'tests' && !x.entschieden_am);
  if (!m || meldungenIn(runde).some((x) => x !== m && !x.entschieden_am && !x.ueberholt)) return;
  const da = new Set(testsVon(daten, etappeId, DEIN_TEST).map((t) => glatt(t.titel)));
  for (const t of m.liste) if (!da.has(glatt(t.titel))) neuerTest(daten, etappeId, t.titel, { ...t, bereich: DEIN_TEST }, jetzt);
  runde.meldungen = meldungenIn(runde).map((x) => (x === m ? { ...x, wahl: 'ok', antwort: null, entschieden_am: jetzt } : x));
}

// Das nimmt der Nutzer hin. Es steht erledigt im Archiv, im Changelog und als Entscheidung in jeder späteren Ausgabe.
function haltFest(daten, m, etappeId, jetzt) {
  const zusatz = { klasse: 'wunsch', betrifft: [], herkunft: m.art === 'anders' ? 'anders gebaut' : 'selbst entschieden', ist: m.text, soll: m.geplant || null, grund: m.grund || null };
  const e = neuerEintrag(daten, 'aenderung', m.text, { status: 'Erledigt', zusatz: { ...zusatz, etappe_id: etappeId, etappe_seit: jetzt } }, jetzt);
  legeErledigtesAb(daten, e.eintrag_id, jetzt);
  haltAntwortFest(daten, m.text, T('ist-in-ordnung-so-bleibt'), m.grund, 'eigene', jetzt);
  merkeVerlauf(daten, 'Entschieden', m.text, { eintrag_id: e.eintrag_id, text: 'Ist in Ordnung, so bleibt es.' }, jetzt);
}
function haltAntwortFest(daten, text, antwort, grund, art, jetzt) {
  daten.RUECKFRAGE.push({ rueckfrage_id: neueKennung(), pruefung_id: null, text, art: 'wichtig', herkunft: 'bauen', empfehlung: null, empfehlung_grund: grund || null, wege: null, nur_nutzer: null, antwort, antwort_art: art, verschoben_am: null, erledigt_am: jetzt });
}
const kurzerAuftrag = (text) => { const s = eineZeileAus(text); return s.length > 100 ? s.slice(0, 99).trimEnd() + '…' : s; };
function macheAnders(daten, m, etappeId, soll, jetzt) {
  const zusatz = { klasse: 'wunsch', betrifft: [], herkunft: m.art === 'anders' ? 'anders gebaut' : 'selbst entschieden', ist: m.text, soll, grund: m.grund || null, etappe_id: etappeId, etappe_seit: jetzt };
  // Der Eintrag heißt wie das, was die KI jetzt tun soll. Was heute gilt, steht im Ist.
  const e = neuerEintrag(daten, 'aenderung', kurzerAuftrag(soll === T('wie-im-plan') ? m.text : soll), { zusatz }, jetzt);
  merkeVerlauf(daten, 'Entschieden', m.text, { eintrag_id: e.eintrag_id, text: m.art === 'anders' ? 'Die KI soll es wie geplant bauen.' : 'Die KI soll es anders machen.' }, jetzt);
  return e;
}

// Die KI meldet etwas aus der Rückgabe als erledigt. Ab jetzt ist die Prüfung dazu dran.
function pruefungenFaellig(daten, m, etappeId, jetzt) {
  // Ohne Aussage der KI gilt nichts als behoben. Auch ein technischer Test ist dann für den Nutzer wieder offen.
  const satz = m.ohneAussage ? T('ki-sagt-nichts-dazu') : m.text || T('ki-hat-es-behoben');
  const wiederDran = (id) => { if (ergebnisVon(daten, id) === 'nicht' && !istWiederDran(daten, id)) neuesErgebnis(daten, id, !m.ohneAussage && zusatzMit(daten, id).bereich === TECHNIK && !fielBeimNutzerDurch(daten, id) ? 'bestanden' : null, satz, 'KI', jetzt); };
  if (m.von === 'test') { wiederDran(m.id); return; }
  // Auch Tests, die erst während des Bauens dazukamen, und ein Ersatz, wenn keiner mehr offen ist
  if (offeneListe(daten).some((e) => e.eintrag_id === m.id)) pruefungFuer(daten, m.id, etappeId, false, jetzt);
  for (const t of testsAmPaar(daten, m.id)) { zusatzMit(daten, t.eintrag_id).wartet_auf_ki = false; wiederDran(t.eintrag_id); }
}

// Der Test, aus dem die Änderung entstand, hielte die Etappe sonst weiter auf. Der Nutzer nimmt ihn mit diesem Mangel hin.
function verwirf(daten, id, satz, jetzt) {
  const s = statusMitName(daten, 'aenderung', 'Verworfen');
  if (s) wechsleStatus(daten, id, s.status_id, jetzt);
  if (satz) setzeFeld(daten, id, 'grund', satz, jetzt);
  for (const t of testsAmPaar(daten, id)) if (ergebnisVon(daten, t.eintrag_id) === 'nicht') neuesErgebnis(daten, t.eintrag_id, 'mit Mangel', satz || T('mangel-weil-verworfen'), 'du', jetzt);
}

const WAHLEN = { frage: ['antwort'], anders: ['ok', 'geplant'], entschieden: ['ok', 'anders'], ungetestet: ['ok'], tests: ['ok'] };
// Hat die KI angehalten, hat sie noch nichts versucht. Dann gibt es auch nichts mit Mangel anzunehmen.
export const wahlenZu = (m, runde = null) => (m.von === 'test' && !m.ok && runde && runde.stand === 'angehalten' ? ['nochmal'] : wahlen(m));
const wahlen = (m) => (m.art !== 'rueckgabe' ? WAHLEN[m.art] : m.ok ? ['ok'] : ['nochmal', m.von === 'test' ? 'mangel' : 'verwerfen']);

// wahl: siehe wahlenZu. text: Antwort, eigener Wunsch oder Hinweis. Liefert false, wenn etwas fehlt oder schon entschieden ist.
export function entscheideMeldung(daten, etappeId, kennung, wahl, text = '', jetzt = zeitstempel()) {
  const { runde, offen } = meldungsstand(daten, etappeId);
  const m = offen.find((x) => x.kennung === kennung);
  const satz = String(text || '').trim();
  if (!m || !wahlenZu(m, runde).includes(wahl) || (['antwort', 'anders'].includes(wahl) && !satz)) return false;
  if (m.art === 'frage') {
    const art = satz === m.empfehlung ? 'empfehlung' : (m.wege || []).includes(satz) ? 'weg' : 'eigene';
    haltAntwortFest(daten, m.text, satz, m.grund, art, jetzt);
    merkeVerlauf(daten, 'Entschieden', m.text, { eintrag_id: etappeId, text: satz }, jetzt);
  } else if (m.art === 'anders' || m.art === 'entschieden') {
    if (wahl === 'ok') haltFest(daten, m, etappeId, jetzt);
    else macheAnders(daten, m, etappeId, wahl === 'geplant' ? m.geplant || T('wie-im-plan') : satz, jetzt);
  } else if (m.art === 'tests') {
    nimmTests(daten, etappeId, jetzt);
    return true;
  } else if (m.art === 'rueckgabe') {
    if (wahl === 'ok') pruefungenFaellig(daten, m, etappeId, jetzt);
    if (wahl === 'verwerfen') verwirf(daten, m.id, satz, jetzt);
    // Der Test kann inzwischen endgültig gelöscht sein. Dann gibt es nichts mehr anzunehmen.
    if (wahl === 'mangel' && eintragMit(daten, m.id)) neuesErgebnis(daten, m.id, 'mit Mangel', satz || m.text, 'du', jetzt);
  }
  runde.meldungen = meldungenIn(runde).map((x) => (x.kennung === kennung ? { ...x, wahl, antwort: satz || null, entschieden_am: jetzt } : x));
  nimmTests(daten, etappeId, jetzt);
  daten.PROJEKT[0].geaendert_am = jetzt;
  return true;
}

// Eine Entscheidung, die noch nicht an die KI gegangen ist, lässt sich ändern. Die alte wird dabei ganz ersetzt.
const AENDERBAR = ['frage', 'anders', 'entschieden'];
const entstanden = (daten, etappeId, m) => daten.EINTRAG.find((e) => { const z = e.art === 'aenderung' ? zusatzMit(daten, e.eintrag_id) : {}; return z.etappe_id === etappeId && z.ist === m.text && z.herkunft === (m.art === 'anders' ? 'anders gebaut' : 'selbst entschieden'); });
// Nicht geschafft: Die Entscheidung gilt noch, solange der Nutzer die Sache danach nicht anders weitergeführt hat.
function giltNoch(daten, m) {
  const e = m.art === 'rueckgabe' && !m.ok && eintragMit(daten, m.id);
  if (!e || e.ablage === 'papierkorb') return false;
  if (m.wahl === 'verwerfen') return istVerworfen(daten, e);
  if (m.wahl === 'mangel') return ergebnisVon(daten, m.id) === 'mit Mangel';
  return m.von === 'test' ? ergebnisVon(daten, m.id) === 'nicht' : !istAbgeschlossen(daten, e);
}
// Nimmt „Verwerfen“ oder „Mit Mangel annehmen“ zurück. Was dabei mit abgelegt oder eingetragen wurde, trägt dieselbe Zeit.
function nimmRueckgabeZurueck(daten, m, jetzt) {
  const seit = m.entschieden_am;
  const p = partnerVon(daten, m.id);
  const pruefungen = daten.EINTRAG.filter((e) => e.art === 'test' && e.ablage === 'archiv' && e.abgelegt_am === seit && [m.id, p && p.eintrag_id].includes(zusatzMit(daten, e.eintrag_id).traeger_id));
  const tests = m.wahl === 'mangel' ? [m.id] : m.wahl === 'verwerfen' ? [...testsAmPaar(daten, m.id), ...pruefungen].map((t) => t.eintrag_id) : [];
  daten.TESTERGEBNIS = daten.TESTERGEBNIS.filter((x) => !(tests.includes(x.test_id) && x.ergebnis === 'mit Mangel' && x.getestet_am === seit));
  if (m.wahl !== 'verwerfen') return;
  for (const e of [p, ...pruefungen]) if (e && e.ablage === 'archiv' && e.abgelegt_am === seit) Object.assign(e, { ablage: 'aktiv', abgelegt_am: null });
  for (const t of pruefungen) if (!daten.TESTERGEBNIS.some((x) => x.test_id === t.eintrag_id && x.ergebnis)) zusatzMit(daten, t.eintrag_id).wartet_auf_ki = true;
  const s = statusMitName(daten, 'aenderung', 'In Arbeit') || statusListe(daten, 'aenderung').find((x) => !x.ist_abschluss);
  // Direkt gesetzt: Was die KI dazu gemeldet hat, gilt weiter. Der Nutzer entscheidet es ja gerade neu.
  if (!teilprojektVon(daten, m.id)) Object.assign(eintragMit(daten, m.id), { status_id: s.status_id, geaendert_am: jetzt });
  if (m.antwort && zusatzMit(daten, m.id).grund === m.antwort) zusatzMit(daten, m.id).grund = null;
}
export function aenderbareMeldungen(daten, etappeId) {
  if (wartendeRunde(daten, etappeId)) return [];
  const { liste } = meldungsstand(daten, etappeId);
  return liste.filter((m) => m.entschieden_am && (AENDERBAR.includes(m.art) || giltNoch(daten, m))).map((m) => ({ meldung: m, eintrag: ['frage', 'rueckgabe'].includes(m.art) ? null : entstanden(daten, etappeId, m) || null }));
}
export function aendereMeldung(daten, etappeId, kennung, wahl, text = '', jetzt = zeitstempel()) {
  const x = aenderbareMeldungen(daten, etappeId).find((y) => y.meldung.kennung === kennung);
  if (!x || !wahlenZu(x.meldung, meldungsstand(daten, etappeId).runde).includes(wahl) || (['antwort', 'anders'].includes(wahl) && !String(text || '').trim())) return false;
  const { runde } = meldungsstand(daten, etappeId);
  const m = x.meldung;
  daten.RUECKFRAGE = daten.RUECKFRAGE.filter((f) => !(f.herkunft === 'bauen' && f.text === m.text && f.erledigt_am === m.entschieden_am));
  if (m.art === 'rueckgabe') nimmRueckgabeZurueck(daten, m, jetzt);
  if (x.eintrag) loescheEndgueltig(daten, new Map(), [x.eintrag.eintrag_id], jetzt);
  runde.meldungen = meldungenIn(runde).map((y) => (y.kennung === kennung ? { ...y, wahl: null, antwort: null, entschieden_am: null } : y));
  return entscheideMeldung(daten, etappeId, kennung, wahl, text, jetzt);
}

// ---------- Testen ----------

// Was der Nutzer jetzt testen kann. Durchgefallenes wartet auf die KI, Prüfungen zu Änderungen warten auf ihre Meldung.
export function faelligeTests(daten, etappeId) {
  if (!zusatzMit(daten, etappeId).gebaut_am) return [];
  // Ein technischer Test ist nur dabei, wenn er beim Nutzer durchgefallen war und die KI ihn als behoben meldet.
  return testsVon(daten, etappeId).filter((t) => (zusatzMit(daten, t.eintrag_id).bereich !== TECHNIK || istWiederDran(daten, t.eintrag_id)) && !wartetAufKi(daten, t.eintrag_id) && (!ergebnisVon(daten, t.eintrag_id) || istWiederDran(daten, t.eintrag_id)));
}

// Im Schnellmodus laufen die Tests aller Etappen in einem Durchgang, sonst nur die dieser einen.
export const testkreis = (daten, etappeId) => { const g = schnellgruppe(daten).map((e) => e.eintrag_id); return g.includes(etappeId) ? g : [etappeId]; };
export const faelligeImKreis = (daten, etappeId) => testkreis(daten, etappeId).flatMap((id) => faelligeTests(daten, id));
// Eine Runde gilt für alle ihre Etappen. Was vor der letzten Antwort schon bestanden war, zählt nicht noch einmal mit, auch wenn zu dieser Etappe nichts zurückkam.
export const durchgangImKreis = (daten, etappeId) => { const kreis = testkreis(daten, etappeId); const seit = kreis.map((id) => letzteAntwort(daten, id)).sort().pop(); return kreis.flatMap((id) => testdurchgang(daten, id, seit)); };

// Hat jeder Test dieser Etappe, den der Nutzer machen muss, ein Ergebnis? Ohne KI gehören auch die technischen dazu.
export const allesGetestet = (daten, etappeId) => !!zusatzMit(daten, etappeId).gebaut_am && !faelligeTests(daten, etappeId).length && (mitKiGebaut(daten) || testsVon(daten, etappeId).every((t) => ergebnisVon(daten, t.eintrag_id)));

// Alles, was zum jetzigen Testdurchgang gehört: was noch zu testen ist und was der Nutzer seit dem letzten Bericht schon eingetragen hat.
// Es kommt aus den Projektdaten. So bleibt ein Ergebnis auch nach dem Neuladen erreichbar.
const letzteAntwort = (daten, etappeId) => (rundenVon(daten, etappeId).filter((r) => r.eingespielt_am).pop() || {}).eingespielt_am || '';
export function testdurchgang(daten, etappeId, seit = letzteAntwort(daten, etappeId)) {
  if (!zusatzMit(daten, etappeId).gebaut_am) return [];
  const faellig = new Set(faelligeTests(daten, etappeId));
  const eingetragen = (id) => { const x = verlaufVon(daten, id).filter((y) => y.ergebnis).pop(); return !!x && x.gemeldet_von !== 'KI' && x.getestet_am >= seit; };
  return testsVon(daten, etappeId).filter((t) => faellig.has(t) || eingetragen(t.eintrag_id));
}

// Sind alle Prüfungen einer Änderung bestanden, ist sie erledigt und geht ins Archiv. Liefert sie oder null.
export function schliesseNachPruefung(daten, testId, jetzt = zeitstempel()) {
  const a = istErledigt(daten, testId) ? aenderungZuTest(daten, testId) : null;
  if (!a || a.erledigt || a.verworfen || a.eintrag.ablage !== 'aktiv') return null;
  if (testsAmPaar(daten, a.eintrag.eintrag_id).some((t) => haeltAuf(daten, t.eintrag_id))) return null;
  const s = statusMitName(daten, 'aenderung', 'Erledigt');
  if (!s || !wechsleStatus(daten, a.eintrag.eintrag_id, s.status_id, jetzt)) return null;
  legeErledigtesAb(daten, a.eintrag.eintrag_id, jetzt);
  return a.eintrag;
}

// ---------- Gesammeltes ----------

// Der Nutzer geht die geprüften Änderungen einzeln durch. Ohne KI legt die App dieselbe Liste ohne Einschätzung an.
export function spieleSammelpruefungEin(daten, runde, roh, jetzt = zeitstempel()) {
  if (runde.eingespielt_am) return null; // dieselbe Runde nie zweimal
  const q = deuteAenderungspruefung(daten, roh, runde);
  if (q.grund) return null;
  const meldungen = q.zeilen.map((z) => meldung('pruefung', { nr: z.nummer, id: z.zu.id, titel: z.zu.titel, passt: z.passt, text: z.einschaetzung, etappe_id: z.etappeId }));
  for (const m of meldungen) setzeFeld(daten, m.id, 'ki_einschaetzung', m.text || null, jetzt);
  Object.assign(runde, { eingespielt_am: jetzt, antwort_roh: String(roh), meldungen });
  merkeAntwort(daten, 'Geändert', 'Prüfung der gesammelten Änderungen', {}, jetzt);
  return { meldungen, nichtUebernommen: q.nichtUebernommen, ohneMeldung: q.ohneMeldung };
}
export function geheSelbstDurch(daten, jetzt = zeitstempel()) {
  const liste = gesammelte(daten);
  if (!liste.length) return null;
  const letzte = sammelrunden(daten).pop();
  const r = merkeRunde(daten, { art: 'sammelprüfung', nummer: letzte ? letzte.nummer + (letzte.eingespielt_am ? 1 : 0) : 1 }, jetzt);
  return Object.assign(r, { eingespielt_am: jetzt, meldungen: liste.map((e) => meldung('pruefung', { id: e.eintrag_id, titel: e.titel, passt: null, text: '', etappe_id: null })) });
}

// Was von der letzten Sammelprüfung noch zu entscheiden ist. Inzwischen Erledigtes oder Verworfenes fällt weg.
export function sammelstand(daten) {
  const runde = sammelrunden(daten).filter((r) => r.eingespielt_am && r.meldungen).pop();
  if (!runde) return { runde: null, liste: [], offen: [] };
  const da = new Set(gesammelte(daten).map((e) => e.eintrag_id));
  const liste = meldungenIn(runde).filter((m) => m.art === 'pruefung' && (m.entschieden_am || da.has(m.id)));
  return { runde, liste, offen: liste.filter((m) => !m.entschieden_am) };
}

// Die Etappe, in der die KI eine Änderung mitbauen will. null: Es gibt sie nicht mehr oder sie hat schon begonnen.
export function mitbauziel(daten, m) { const e = m.etappe_id ? eintragMit(daten, m.etappe_id) : null; return e && e.ablage === 'aktiv' && !begonnen(daten, e.eintrag_id) ? e : null; }

// wahl: bauen, verwerfen, spaeter oder mitbauen. Mit dem ersten „So bauen“ entsteht die neue Etappe, die übrigen kommen dazu.
export function entscheideSammelmeldung(daten, kennung, wahl, jetzt = zeitstempel()) {
  const { runde, offen } = sammelstand(daten);
  const m = offen.find((x) => x.kennung === kennung);
  if (!m || !['bauen', 'verwerfen', 'spaeter', 'mitbauen'].includes(wahl)) return false;
  const ziel = wahl === 'mitbauen' ? mitbauziel(daten, m) : null;
  if (wahl === 'mitbauen' && !ziel) return false;
  const titel = eintragMit(daten, m.id).titel;
  if (wahl === 'bauen' || wahl === 'mitbauen') {
    const etappe = ziel || etappenVon(daten).find((e) => zusatzMit(daten, e.eintrag_id).herkunft === 'verbesserungen' && !begonnen(daten, e.eintrag_id)) || neueZwischenetappe(daten, 'verbesserungen', jetzt);
    ordneZu(daten, m.id, etappe.eintrag_id, jetzt);
    merkeVerlauf(daten, 'Entschieden', titel, { eintrag_id: m.id, text: 'Wird gebaut in „' + etappe.titel + '“.' }, jetzt);
  }
  if (wahl === 'verwerfen') { const s = statusMitName(daten, 'aenderung', 'Verworfen'); if (s) wechsleStatus(daten, m.id, s.status_id, jetzt); }
  runde.meldungen = meldungenIn(runde).map((x) => (x.kennung === kennung ? { ...x, wahl, entschieden_am: jetzt } : x));
  daten.PROJEKT[0].geaendert_am = jetzt;
  return true;
}

// ---------- Wo stehen wir? ----------

// Der eine nächste Schritt im Kreislauf. null: Hier bestimmt der Kreislauf nichts, zum Beispiel ohne KI oder ohne freigegebenen Plan.
// schritt: ausgabe, prompt, antwort, meldungen, testen, rueckgabe, abnehmen, etappe, sammelantwort oder sammeln
export function schleifenstand(daten) {
  if (!etappenVon(daten).length || !istFrei(daten) || istPm(daten)) return null;
  const ki = mitKiGebaut(daten);
  const aus = (schritt, etappe = null, mehr = {}) => ({ schritt, etappe, ...mehr });
  if (sammelstand(daten).offen.length) return aus('sammeln');
  const e = laufendeEtappe(daten);
  if (!ki) return null;
  const gruppe = schnellgruppe(daten);
  if (wartendeSammelrunde(daten) && gesammelte(daten).length && (!e || ![e, ...gruppe].some((x) => wartendeRunde(daten, x.eintrag_id)))) return aus('sammelantwort');
  if (!e) return null;
  if (gruppe.length) return gruppenschritt(daten, gruppe, aus);
  const id = e.eintrag_id;
  const wartet = wartendeRunde(daten, id);
  if (wartet) return aus('antwort', e, { runde: wartet });
  const gebaut = !!zusatzMit(daten, id).gebaut_am;
  const letzte = rundenVon(daten, id).pop() || null;
  // Der Schnellmodus beginnt immer mit der Gesamtausgabe.
  if (!letzte && !gebaut && schnellGewaehlt(daten)) return aus('ausgabe', e, { gruppe: schnellEtappen(daten), wahl: '' });
  // Kam der Plan als Antwort auf eine Gesamtausgabe, kennt die KI schon alles.
  if (!letzte && !gebaut) return aus(daten.RUNDE.some((r) => r.art === 'etappe' || (r.art === 'plan' && r.eingespielt_am)) || etappenVon(daten).some((x) => zusatzMit(daten, x.eintrag_id).gebaut_am) ? 'prompt' : 'ausgabe', e, { wahl: wahlNachAbnahme(daten) });
  if (meldungsstand(daten, id).offen.length) return aus('meldungen', e, { runde: letzte });
  if (letzte && letzte.stand === 'angehalten') return aus('rueckgabe', e);
  if (faelligeTests(daten, id).length) return aus('testen', e);
  const inhalt = rueckgabeInhalt(daten, id);
  if (inhalt.aenderungen.length || inhalt.durchgefallen.length) return aus('rueckgabe', e);
  return aus(abnahmeGrund(daten, id) ? 'etappe' : 'abnehmen', e);
}

// Derselbe Ablauf für alle Etappen des Schnellmodus zusammen: eine Antwort, ein Testdurchgang, eine Rückgabe, eine Abnahme
function gruppenschritt(daten, gruppe, aus) {
  const mit = (schritt, etappe = gruppe[0], mehr = {}) => aus(schritt, etappe, { gruppe, ...mehr });
  const wartend = gruppe.map((e) => wartendeRunde(daten, e.eintrag_id)).filter(Boolean);
  if (wartend.length) return mit('antwort', eintragMit(daten, wartend[0].etappe_id), { runde: wartend[0] });
  const ungebaut = gruppe.filter((e) => !zusatzMit(daten, e.eintrag_id).gebaut_am);
  const letzte = (e) => rundenVon(daten, e.eintrag_id).pop() || null;
  if (ungebaut.length === gruppe.length && !gruppe.some(letzte)) return mit('ausgabe', gruppe[0], { wahl: '' });
  const m = gruppenmeldungen(daten, gruppe);
  if (m.offen.length) return mit('meldungen', gruppe[0], { runde: m.runde });
  // Hat die KI angehalten, baut sie zuerst weiter. Getestet wird danach.
  if (ungebaut.some((e) => (letzte(e) || {}).stand === 'angehalten')) return mit('rueckgabe');
  if (gruppe.some((e) => faelligeTests(daten, e.eintrag_id).length)) return mit('testen');
  if (ungebaut.length || gruppe.some((e) => { const x = rueckgabeInhalt(daten, e.eintrag_id); return x.aenderungen.length || x.durchgefallen.length; })) return mit('rueckgabe');
  const offen = gruppe.find((e) => abnahmeGrund(daten, e.eintrag_id));
  return offen ? mit('etappe', offen) : mit('abnehmen');
}
// Nimmt alle Etappen des Schnellmodus zusammen ab. Entweder alle oder keine.
export function nimmGruppeAb(daten, jetzt = zeitstempel()) {
  const gruppe = schnellgruppe(daten);
  if (!gruppe.length || gruppe.some((e) => abnahmeGrund(daten, e.eintrag_id))) return null;
  return gruppe.filter((e) => nimmAb(daten, e.eintrag_id, jetzt));
}

// Ist an dieser Etappe wirklich nichts mehr offen, auch keine Antwort der KI und keine ihrer Meldungen?
export const nichtsMehrOffen = (daten, id) => !abnahmeGrund(daten, id) && !offeneAenderungenZu(daten, id).length && !(mitKiGebaut(daten) && (wartendeRunde(daten, id) || meldungsstand(daten, id).offen.length))
  && !gesammelte(daten).some((e) => (betroffeneEtappe(daten, e) || {}).eintrag_id === id);

// Nach dem Abnehmen: Sind Wünsche gesammelt, entscheidet der Nutzer, was zuerst kommt. Er wird nach jeder Abnahme einmal gefragt.
function wahlNachAbnahme(daten) {
  const zuletzt = etappenVon(daten).reduce((x, e) => { const am = zusatzMit(daten, e.eintrag_id).abgenommen_am || ''; return am > x ? am : x; }, '');
  if (!zuletzt || !gesammelte(daten).length) return '';
  return sammelrunden(daten).some((r) => (r.eingespielt_am || '') > zuletzt) ? 'moeglich' : 'offen';
}
export const zeigtAuswahl = (wahl, auswahl) => !!wahl && (auswahl === 'zurueck' || (wahl === 'offen' && auswahl !== 'weiter'));

// In welchem Reiter der Schritt zu tun ist. „etappe“ ist ein eigenes Ziel.
// auswahl: was der Nutzer auf der Seite „Wie geht es weiter?“ gewählt hat, „weiter“ oder „zurueck“
export function schleifenort({ schritt, runde, wahl, gruppe }, auswahl = '') {
  // Im Schnellmodus beginnt eine übrige Etappe auch in der Rückgabe erst ihre erste Runde.
  if (schritt === 'antwort') return !runde.prompt || (runde.nummer === 1 && !gruppe) ? 'Plan' : 'Änderungen';
  if (schritt === 'meldungen') return runde.nummer === 1 ? 'Plan' : 'Tests';
  if (schritt === 'prompt' && zeigtAuswahl(wahl, auswahl)) return 'Änderungen';
  return { ausgabe: 'Plan', etappe: 'etappe', prompt: 'Plan', abnehmen: 'Plan', testen: 'Tests' }[schritt] || 'Änderungen';
}
// War das Ganze schon abgenommen und kam seitdem keine geplante Etappe dazu? Dann geht es nur noch um einzelne Änderungen.
export function nurNochAenderungen(daten) {
  const { zuletzt_abgenommen_am: zuletzt } = daten.PROJEKT[0];
  return !!zuletzt && etappenVon(daten).every((e) => { const am = zusatzMit(daten, e.eintrag_id).abgenommen_am; return istEingeschoben(daten, e) || (!!am && am <= zuletzt); });
}
// War das Ganze schon abgenommen und kamen seitdem nur Verbesserungen oder Fehler dazu, genügt deren Abnahme. Eine neue Etappe verlangt wieder beides.
export function schliesseWieder(daten, jetzt = zeitstempel()) {
  const p = daten.PROJEKT[0];
  const alle = etappenVon(daten);
  if (p.abgenommen_am || !alle.length || !istFrei(daten) || !nurNochAenderungen(daten) || alle.some((e) => !zusatzMit(daten, e.eintrag_id).abgenommen_am)) return false;
  Object.assign(p, { abgenommen_am: jetzt, zuletzt_abgenommen_am: jetzt, geaendert_am: jetzt });
  return true;
}
// Alle Etappen sind abgenommen, das Ganze noch nicht.
export const istRundumFertig = (daten) => ganzesZuNehmen(daten);

// Für die Gruppen im Reiter „Änderungen“: die laufende Etappe, dann die geplanten, zuletzt die fertigen
export function aenderungsgruppen(daten, liste) {
  const laeuft = laufendeEtappe(daten);
  const zu = (e) => (istAbgeschlossen(daten, e) || istVerworfen(daten, e) ? eintragMit(daten, zusatzMit(daten, e.eintrag_id).etappe_id) : etappeDerAenderung(daten, e));
  const gruppen = etappenVon(daten).map((etappe) => ({ etappe, liste: liste.filter((e) => (zu(e) || {}).eintrag_id === etappe.eintrag_id) }));
  const da = new Set(gruppen.flatMap((g) => g.liste));
  const fertig = (g) => !!zusatzMit(daten, g.etappe.eintrag_id).abgenommen_am;
  const zuerstFehler = (l) => [...l.filter((e) => zusatzMit(daten, e.eintrag_id).klasse === 'fehler'), ...l.filter((e) => zusatzMit(daten, e.eintrag_id).klasse !== 'fehler')];
  return { gesammelt: zuerstFehler(liste.filter((e) => !da.has(e))), etappen: [...gruppen.filter((g) => g.etappe === laeuft), ...gruppen.filter((g) => g.etappe !== laeuft && !fertig(g)), ...gruppen.filter((g) => g.etappe !== laeuft && fertig(g))].map((g) => ({ ...g, liste: zuerstFehler(g.liste), fertig: fertig(g) })) };
}
