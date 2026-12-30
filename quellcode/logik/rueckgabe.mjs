// Die Prompts nach der Gesamtausgabe: Rückgabe, nächste Etappe und Sammelprüfung. Reine Logik.
// Jeder Prompt nennt Projekt, Etappe und Runde und enthält alles, was die KI dafür wissen muss. Auf ihr Gedächtnis verlässt sich keiner.
import { mitbringhinweis } from './mitbringtext.mjs';
import { N, SPRACHEN, T, W, mitSprache } from './sprache.mjs';
import { eintraegeVon, eintragMit, faelltAus, istAbgeschlossen, istVerworfen, rundeGilt, testsAmPaar, zusatzMit } from './eintraege.mjs';
import { istBehoben } from './versuche.mjs';
import { DEIN_TEST, TECHNIK, aenderungZuTest, beimTeilprojekt, begonnen, bestandenName, ergebnisVon, etappeDerAenderung, etappenName, etappenStand, etappenVon, fielBeimNutzerDurch, gewaehlteVariante, istErledigt, maengelText, offeneAenderungenZu, ohneMangel, rundenVon, schnellEtappen, sollVon, testsVon, verlaufVon } from './plan.mjs';
import { istPm, bautKi, anhaengeVon, neueKennung, textVon, vorgabenListe, zeitstempel } from './projekt.mjs';
import { aenderungAbschnitt, alsAbschnitt, eineZeile, entwurfsPlan, fuelle, inOrdner, nameIn, sammleDateien, vorgabenAbschnitt } from './paket.mjs';
import { alsAnwendungsname, alsDateiteil, dateiplan, nummerText } from './pruefung.mjs';
import { entwurfsText } from './auftraege.mjs';
import { fehltAn, testbilder } from './testbilder.mjs';
import { teilprojektteil, mitNummern, schnellschluss, berichtsformat, berichtsformatFuerAlle, ersteGruppenrunde, gruppenrundeFuer, jetztDu, jetztDuAgent, ohneKennung, rueckgabeAuftrag, rundeFuer } from './bauprompt.mjs';
import { hatNummern, ordnerFuer } from './ordnernamen.mjs';
import { fuerChatFassung } from './schnelltexte.mjs';
import { vorlage } from './vorlagen_paket.mjs';
import { ausgegebenIn, istDing, meldungenIn } from './lesbar.mjs';

// ---------- Runden ----------

// Runden im Schnellmodus tragen dieselbe Zeit. Dann gilt die Reihenfolge, in der sie entstanden sind.
const nachAusgabe = (a, b) => ((a.ausgegeben_am || '') < (b.ausgegeben_am || '') ? -1 : (a.ausgegeben_am || '') > (b.ausgegeben_am || '') ? 1 : 0);
export const wartendeRunde = (daten, etappeId) => rundenVon(daten, etappeId).find((r) => !r.eingespielt_am) || null;
// Runden, die im Schnellmodus zusammen hinausgingen und noch auf ihre Berichte warten. Was inzwischen abgenommen ist, wartet nicht mehr.
export const wartendeGruppe = (daten, runde) => (runde && runde.gruppe_id ? etappenVon(daten).filter((e) => !zusatzMit(daten, e.eintrag_id).abgenommen_am).map((e) => wartendeRunde(daten, e.eintrag_id)).filter((r) => r && r.gruppe_id === runde.gruppe_id) : []);
export const sammelrunden = (daten) => daten.RUNDE.filter((r) => r.art === 'sammelprüfung').sort((a, b) => a.nummer - b.nummer);
export const naechsteSammelnummer = (daten) => { const r = sammelrunden(daten).pop(); return !r ? 1 : r.eingespielt_am ? r.nummer + 1 : r.nummer; };
// Ist diese Sache schon einmal ausgegebenIn? Die Runde, die noch wartet, zählt nicht: Ihr Prompt wird durch den neuen ersetzt.
const schonGemeldet = (daten, art, id) => daten.RUNDE.some((r) => r.eingespielt_am && ausgegebenIn(r).some((x) => x.art === art && x.id === id && !x.ueberholt));

// Hält fest, was an die KI ging. Eine wartende Runde wird ersetzt, sonst entsteht eine neue.
export function merkeRunde(daten, { art = 'etappe', etappeId = null, nummer, ausgegeben = [], prompt = '' }, jetzt = zeitstempel()) {
  let r = daten.RUNDE.find((x) => x.art === art && (x.etappe_id || null) === etappeId && !x.eingespielt_am);
  if (!r) { r = { runde_id: neueKennung(), projekt_id: daten.PROJEKT[0].projekt_id, etappe_id: etappeId, art, nummer, gruppe_id: null, ordnung: false, nicht_dabei: null, ausgegeben_am: null, eingespielt_am: null, stand: null, version: null, ki_name: null, ausgegeben: null, abdruck: null, prompt: null, antwort_roh: null, meldungen: null }; daten.RUNDE.push(r); }
  // Mit der Gesamtausgabe erfährt die KI den Namen der Anwendung. Ein späterer Prompt nennt ihn nicht noch einmal.
  const letzte = daten.RUNDE.filter((x) => x !== r && x.art === 'etappe' && x.eingespielt_am).sort(nachAusgabe).pop();
  const ordnung = art !== 'etappe' || !prompt || !!(letzte && letzte.ordnung);
  Object.assign(r, { nummer, ordnung, nicht_dabei: art === 'sammelprüfung' ? null : nichtDabei(daten), ausgegeben_am: jetzt, ausgegeben, abdruck: abdruckVon(daten), prompt: prompt || null });
  daten.PROJEKT[0].geaendert_am = jetzt;
  return r;
}

// Liegt die Antwort des Agenten im Ordner „Antworten“? Entscheidend ist, was in genau dem Prompt steht, den er bekommen hat.
export const imAntwortordner = (runde) => (!runde ? true : runde.prompt ? /in den Unterordner `(?:2_)?Antworten`|into the subfolder `(?:2_)?Answers`/.test(runde.prompt) : !!runde.ordnung);
// Wie die Anwendung heißt. Weiß es die KI noch nicht, bleibt es leer.
const gebaute = (daten) => daten.RUNDE.filter((r) => r.art === 'etappe' && r.eingespielt_am).sort(nachAusgabe);
export function anwendungsname(daten) {
  const letzte = gebaute(daten).pop();
  return letzte && letzte.ordnung ? alsAnwendungsname(daten.PROJEKT[0].name) : '';
}
// In welchem Ordner sie beim Agenten liegt
export const anwendungsordner = (daten) => (hatNummern(daten) ? ordnerFuer(daten, 'anwendung') : anwendungsname(daten));
// Einmal, vor dem ersten Test: wo die Anwendung liegt. In Projekten, die vor 0.17.3 angefangen haben, liegt sie anderswo.
export const zeigtAnwendungsort = (daten) => { const r = gebaute(daten); return bautKi(daten) && !daten.PROJEKT[0].anwendung_gezeigt_am && r.length > 0 && r.every((x) => x.ordnung); };

// ---------- Was sich seit dem letzten Prompt geändert hat ----------

// Kurzer Fingerabdruck eines Textes. Er muss nur Änderungen zeigen, nichts schützen.
function kurzform(x) {
  const text = typeof x === 'string' ? x : JSON.stringify(x);
  let [a, b] = [0x811c9dc5, 5381];
  for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = (Math.imul(b, 33) + c) | 0; }
  return (a >>> 0).toString(36) + '-' + (b >>> 0).toString(36) + '-' + text.length;
}
const rundenbausteine = (daten, id) => daten.BAUSTEIN.filter((b) => b.eintrag_id === id && !b.ist_beispiel).map((b) => [b.typ, b.inhalt]);
const ansichtenMitEntwurf = (daten) => eintraegeVon(daten, 'ansicht').map((e) => ({ e, v: gewaehlteVariante(daten, e.eintrag_id) })).filter((x) => x.v);
export function abdruckVon(daten) {
  const je = (liste, inhalt) => Object.fromEntries(liste.map((e) => [e.eintrag_id, { titel: N(e), stand: kurzform(inhalt(e)) }]));
  return {
    vorgaben: je(vorgabenListe(daten).map((x) => x.eintrag), (e) => [e.titel, rundenbausteine(daten, e.eintrag_id), anhaengeVon(daten, e.eintrag_id).map((a) => [a.anhang_id, a.name, a.adresse])]),
    etappen: je(etappenVon(daten), (e) => { const z = zusatzMit(daten, e.eintrag_id); return [e.titel, z.inhalt || '', z.fertig_wenn || '']; }),
    entwuerfe: je(ansichtenMitEntwurf(daten).map((x) => x.e), (e) => { const v = gewaehlteVariante(daten, e.eintrag_id); return [e.titel, v.anhang_id, textVon(daten, e.eintrag_id)]; }),
  };
}

// Gegen den Stand der letzten Ausgabe. Ohne eine frühere Ausgabe gibt es nichts zu melden.
function geaendertSeit(daten) {
  const letzte = daten.RUNDE.filter((r) => r.abdruck && r.art !== 'plan' && r.eingespielt_am).sort(nachAusgabe).pop();
  if (!letzte) return { vorgaben: [], etappen: [], entwuerfe: [], weg: [] };
  const jetzt = abdruckVon(daten);
  const anders = (art) => Object.keys(jetzt[art]).filter((id) => ((letzte.abdruck[art] || {})[id] || {}).stand !== jetzt[art][id].stand);
  const weg = (art) => Object.entries(letzte.abdruck[art] || {}).filter(([id, x]) => !jetzt[art][id] && istDing(x)).map(([, x]) => ({ art, titel: x.titel }));
  return { vorgaben: anders('vorgaben'), etappen: anders('etappen'), entwuerfe: anders('entwuerfe'), weg: ['vorgaben', 'etappen', 'entwuerfe'].flatMap(weg) };
}

// ---------- Was ist offen? ----------

// Bekommt die KI zum ersten Mal den Auftrag für diese Etappe? Sonst ist es eine Rückgabe.
export const istErsteRunde = (daten, etappeId) => !rundenVon(daten, etappeId).some((r) => r.eingespielt_am) && !zusatzMit(daten, etappeId).gebaut_am;
// Was die KI zuletzt zu dieser Änderung oder diesem Test gemeldet hat, null = nichts oder sie ist noch dran
export function letzteMeldung(daten, id) {
  const r = daten.RUNDE.filter((x) => x.art === 'etappe' && rundeGilt(daten, x) && ausgegebenIn(x).some((y) => y.id === id && y.nr)).sort(nachAusgabe).pop();
  return r && r.eingespielt_am ? meldungenIn(r).find((m) => m.art === 'rueckgabe' && m.id === id && !m.ueberholt) || null : null;
}
// Nicht bestanden, behoben und noch nicht neu getestet. Meldet es die KI, steht das im Verlauf hinter dem Ergebnis. Sonst zählt, dass die Änderung oder Aufgabe zu diesem Versuch erledigt ist.
export const istWiederDran = (daten, testId) => { const v = verlaufVon(daten, testId); const letztes = v.findLastIndex((x) => x.ergebnis); return letztes >= 0 && v[letztes].ergebnis === 'nicht' && v.slice(letztes + 1).some((x) => x.gemeldet_von === 'KI') && (zusatzMit(daten, testId).bereich !== TECHNIK || fielBeimNutzerDurch(daten, testId) || v.slice(letztes + 1).some(ohneAussage)) || istBehoben(daten, testId); };
export const kiSagteNichts = (daten, testId) => { const v = verlaufVon(daten, testId); return !istBehoben(daten, testId) && v.slice(v.findLastIndex((x) => x.ergebnis) + 1).some(ohneAussage); };
// Die KI hat zu diesem Punkt der Rückgabe nichts gesagt, und der Nutzer testet ihn trotzdem.
const ohneAussage = (x) => x.gemeldet_von === 'KI' && !x.ergebnis && SPRACHEN.some((s) => mitSprache(s, () => T('ki-sagt-nichts-dazu')) === x.notiz);
export const istDurchgefallen = (daten, testId) => ergebnisVon(daten, testId) === 'nicht' && !istWiederDran(daten, testId);

const RANG_KLASSE = (z) => (z.klasse === 'fehler' ? 0 : 1);
// Offene Änderungen dieser Etappe, Fehler zuerst. Was die KI als erledigt gemeldet hat, prüft erst der Nutzer. Fällt es durch, geht es wieder mit.
export function offeneInEtappe(daten, etappeId) {
  return offeneAenderungenZu(daten, etappeId).filter((e) => { const m = letzteMeldung(daten, e.eintrag_id); return !m || !m.ok || testsAmPaar(daten, e.eintrag_id).some((t) => istDurchgefallen(daten, t.eintrag_id)); })
    .map((e, i) => ({ e, i, r: RANG_KLASSE(zusatzMit(daten, e.eintrag_id)) })).sort((a, b) => a.r - b.r || a.i - b.i).map((x) => x.e);
}

// Alles, was mit der nächsten Rückgabe mitgeht. Jede Sache steht nur einmal darin.
// Nicht bestandene Tests des Nutzers, bei denen noch nicht dasteht, was stattdessen passiert ist. Was die KI selbst meldet, zählt hier nicht.
export function ohneIstZustand(daten, etappeId) {
  return testsVon(daten, etappeId).filter((t) => { const x = istDurchgefallen(daten, t.eintrag_id) ? verlaufVon(daten, t.eintrag_id).filter((y) => y.ergebnis).pop() : null; return x && x.gemeldet_von !== 'KI' && !String(x.notiz || '').trim(); });
}

export function rueckgabeInhalt(daten, etappeId) {
  const aenderungen = offeneInEtappe(daten, etappeId);
  const drin = new Set(aenderungen.map((e) => e.eintrag_id));
  const tests = testsVon(daten, etappeId);
  const ueberAenderung = (t) => { const traeger = zusatzMit(daten, t.eintrag_id).traeger_id; const a = aenderungZuTest(daten, t.eintrag_id); return drin.has(traeger) || !!(a && drin.has(a.eintrag.eintrag_id)); };
  return {
    entscheidungen: offeneEntscheidungen(daten),
    aenderungen,
    durchgefallen: tests.filter((t) => istDurchgefallen(daten, t.eintrag_id) && !ueberAenderung(t)),
    bestanden: tests.filter((t) => istErledigt(daten, t.eintrag_id)),
  };
}

// Das hat die KI schon so gebaut. Verwirft der Nutzer seinen Einwand dagegen, bleibt es stehen.
const GEMELDET = ['anders gebaut', 'selbst entschieden'];
// Entscheidungen, von denen die KI noch nichts weiß: Antworten, „Ist in Ordnung“ und was nicht mehr gewünscht ist
export function offeneEntscheidungen(daten) {
  const aus = [];
  const runden = daten.RUNDE.filter((x) => x.art === 'etappe' && rundeGilt(daten, x) && x.eingespielt_am);
  for (const r of [...runden].sort(nachAusgabe)) for (const m of meldungenIn(r)) {
    if (!m.entschieden_am || schonGemeldet(daten, 'entscheidung', m.kennung)) continue;
    if (m.art === 'frage') aus.push({ id: m.kennung, titel: m.text, zeile: T('frage-und-antwort', eineZeile(m.text), eineZeile(m.antwort)) });
    if ((m.art === 'anders' || m.art === 'entschieden') && m.wahl === 'ok') aus.push({ id: m.kennung, titel: m.text, zeile: T('gemeldet-in-ordnung', eineZeile(m.text)) });
  }
  const ausgegeben = new Set(runden.flatMap((r) => ausgegebenIn(r).filter((x) => x.art === 'aenderung').map((x) => x.id)));
  for (const e of daten.EINTRAG) if (ausgegeben.has(e.eintrag_id) && faelltAus(daten, e) && !schonGemeldet(daten, 'entscheidung', e.eintrag_id)) { const z = zusatzMit(daten, e.eintrag_id); const gemeldet = GEMELDET.includes(z.herkunft); aus.push({ id: e.eintrag_id, titel: N(e), zeile: gemeldet ? T('bleibt-wie-gebaut', eineZeile(z.ist || N(e))) : T('nicht-mehr-machen', eineZeile(N(e))), umbau: true }); }
  return aus;
}

// Abgenommene Etappen, deren Abschluss die KI noch nicht erfahren hat
// Steht im Prompt für diese Etappe, dass die vorige fertig ist? Ist er schon geholt, zählt, was darin steht.
export const nenntAbschluss = (daten, etappeId, vorigeId) => { const r = wartendeRunde(daten, etappeId); return r ? ausgegebenIn(r).some((x) => x.art === 'abschluss' && x.id === vorigeId) : neueAbschluesse(daten).some((e) => e.eintrag_id === vorigeId); };
export const neueAbschluesse = (daten) => etappenVon(daten).filter((e) => etappenStand(daten, e) === 'Abgenommen' && !schonGemeldet(daten, 'abschluss', e.eintrag_id));

// Steckt eine Änderung in einem Auftrag, den die KI schon hat?
export const imBauauftrag = (daten, id) => { const e = eintragMit(daten, id); return !istPm(daten) && !!e && e.art === 'aenderung' && ((!istAbgeschlossen(daten, e) && !!zusatzMit(daten, id).version_id) || daten.RUNDE.some((r) => r.art === 'etappe' && !r.eingespielt_am && rundeGilt(daten, r) && ausgegebenIn(r).some((x) => x.id === id))); };
// Gesammelt für später: offene Änderungen, die in keiner Etappe umgesetzt werden
export const gesammelte = (daten) => eintraegeVon(daten, 'aenderung').filter((e) => !istAbgeschlossen(daten, e) && !beimTeilprojekt(daten, e) && !etappeDerAenderung(daten, e));
// Was für später gesammelt ist, mit der Zahl seiner Bilder und anderen Dateien
export const nichtDabei = (daten) => gesammelte(daten).map((e) => { const da = daten.ANHANG.filter((a) => a.eintrag_id === e.eintrag_id && a.typ === 'datei'); const bilder = da.filter((a) => /^image\//.test(a.medientyp || '')).length; return { titel: e.titel, bilder, dateien: da.length - bilder }; });
// Welche Etappe eine Änderung inhaltlich betrifft. War sie einer inzwischen fertigen zugeordnet, ist es die.
export function betroffeneEtappe(daten, e) {
  const z = zusatzMit(daten, e.eintrag_id);
  const b = eintragMit(daten, z.betrifft_etappe_id) || (z.etappe_id !== (etappeDerAenderung(daten, e) || {}).eintrag_id ? eintragMit(daten, z.etappe_id) : null);
  return b && b.ablage !== 'papierkorb' ? b : null;
}

// ---------- Texte ----------

const letzterIst = (daten, testId) => (verlaufVon(daten, testId).filter((x) => x.ergebnis === 'nicht').pop() || {}).notiz || '';
const feldtext = (name, wert) => (eineZeile(wert) ? '**' + name + ':** ' + alsAbschnitt(String(wert).trim()) : '');
const testnamen = (daten, tests) => tests.map((t) => '- ' + eineZeile(bestandenName(daten, t.eintrag_id))).join('\n');
// Was weiter klappen muss, und getrennt davon, was der Nutzer mit Mangel angenommen hat
const bestandenTeil = (daten, tests) => { const gut = ohneMangel(daten, tests); const maengel = maengelText(daten, tests); return [gut.length ? T('teil-bestanden', testnamen(daten, gut)) : '', maengel ? T('teil-maengel', maengel) : ''].filter(Boolean).join('\n\n'); };
// Ein Test geht selbst mit oder über die Änderung, zu der er gehört. Beide Kennungen zählen.
export const kennungenIm = (daten, testId) => { const a = aenderungZuTest(daten, testId); return [testId, zusatzMit(daten, testId).traeger_id, a && a.eintrag.eintrag_id].filter(Boolean); };
export const testImPrompt = (daten, testId) => { const k = kennungenIm(daten, testId); return ausgegebenIn(wartendeRunde(daten, zusatzMit(daten, testId).etappe_id)).some((x) => k.includes(x.id)); };
// Mit KI wird ein Fehler erst behoben. Annehmen lässt er sich, wenn sie es versucht und nicht geschafft hat oder er danach wieder da ist.
export function kannMangelAnnehmen(daten, testId) {
  if (ergebnisVon(daten, testId) !== 'nicht') return false;
  if (!bautKi(daten)) return true;
  const alle = verlaufVon(daten, testId).filter((x) => x.ergebnis);
  const seit = (alle.filter((x) => x.ergebnis === 'bestanden').pop() || {}).getestet_am || '';
  const zuletzt = alle[alle.length - 1];
  // Jeder Versuch hat seine eigene Änderung. Es zählt, was die KI zu irgendeiner davon versucht hat.
  const dabei = [...kennungenIm(daten, testId), ...alle.map((x) => x.folge_id).filter(Boolean)];
  // Über die Änderung zählt nur eine Runde, vor der der Test schon einmal nicht bestanden war. Sonst wäre schon der erste Bau eines Wunsches ein Versuch.
  const warOffen = (r) => ausgegebenIn(r).some((x) => x.id === testId && x.nr) || alle.some((x) => x.ergebnis === 'nicht' && x.getestet_am >= seit && x.getestet_am <= r.ausgegeben_am);
  return daten.RUNDE.some((r) => r.art === 'etappe' && r.eingespielt_am && r.eingespielt_am >= seit && r.stand === 'fertig' && ausgegebenIn(r).some((x) => dabei.includes(x.id) && x.nr) && warOffen(r)
    && (meldungenIn(r).some((m) => m.art === 'rueckgabe' && dabei.includes(m.id) && !m.ok) || (zuletzt.gemeldet_von !== 'KI' && zuletzt.getestet_am >= r.eingespielt_am)));
}

function testAbschnitt(daten, t, nr, dazu = []) {
  const z = zusatzMit(daten, t.eintrag_id);
  return ['### ' + nr + ' ' + eineZeile(t.titel), feldtext(T('so'), z.vorgehen), feldtext(T('soll'), sollVon(daten, t.eintrag_id)), feldtext(T('ist-2'), letzterIst(daten, t.eintrag_id)), dazu.length ? '**' + T('bild-dazu') + ':**\n' + dazu.join('\n') : '', hinweisZu(daten, t.eintrag_id)].filter(Boolean).join('\n\n');
}
// „Noch einmal versuchen“ mit einem Satz des Nutzers
function hinweisZu(daten, id) {
  const m = letzteMeldung(daten, id);
  return m && !m.ok ? [feldtext(T('beim-letzten-mal'), m.text), feldtext(T('mein-hinweis'), m.antwort)].filter(Boolean).join('\n\n') : '';
}
// Nicht bestandene Tests an dieser Änderung, soweit sie mehr sagen als die Änderung selbst
const fehlschlaege = (daten, e) => [...testsAmPaar(daten, e.eintrag_id), ...testsVon(daten, (etappeDerAenderung(daten, e) || {}).eintrag_id).filter((t) => { const a = aenderungZuTest(daten, t.eintrag_id); return a && a.eintrag === e; })].filter((t, i, l) => l.indexOf(t) === i && istDurchgefallen(daten, t.eintrag_id) && (eineZeile(letzterIst(daten, t.eintrag_id)) !== eineZeile(zusatzMit(daten, e.eintrag_id).ist) || testbilder(daten, t.eintrag_id).some((b) => fehltAn(daten, b, e.eintrag_id))));
// Die Bilder zu diesen Tests für einen Dateiplan. Es sind immer nur die vom letzten „Nicht bestanden“.
const testbildPunkte = (daten, tests) => tests.filter((t, i, l) => l.indexOf(t) === i && testbilder(daten, t.eintrag_id).length).map((t, i) => ({ eintrag: t, nummer: null, vorne: T('testbild-vorne', nummerText(i + 1), alsDateiteil(N(t))), anhaenge: testbilder(daten, t.eintrag_id) }));
// Für die Gesamtausgabe, in der eine Rückgabe steckt. tests: Kennungen aus rueckgabeTeile oder gruppenteile
export const testbildplan = (daten, tests, nummern = false) => inOrdner(dateiplan(daten, testbildPunkte(daten, tests.map((id) => eintragMit(daten, id)))), nummern);
function aenderungMitNummer(daten, e, nr, dazuVon) {
  const z = zusatzMit(daten, e.eintrag_id);
  const betrifft = betroffeneEtappe(daten, e);
  const dazu = dazuVon(e.eintrag_id);
  const fehlschlag = fehlschlaege(daten, e).map((t) => testAbschnitt(daten, t, '#', dazuVon(t.eintrag_id))).map((x) => x.replace(/^### # /, '**' + T('nicht-bestanden') + ':** '));
  return [aenderungAbschnitt(daten, { eintrag: e, aenderung: { ...z, etappe_id: null }, schon: '' }, '### ' + nr + ' ', dazu, false), betrifft ? feldtext(T('betrifft-etappe-name'), N(betrifft)) : '', eineZeile(textVon(daten, e.eintrag_id)) ? alsAbschnitt(textVon(daten, e.eintrag_id)) : '', feldtext(T('dein-grund-damals'), z.herkunft ? z.grund : ''), feldtext(T('deine-einschaetzung'), z.ki_einschaetzung), hinweisZu(daten, e.eintrag_id), ...fehlschlag].filter(Boolean).join('\n\n');
}

export const etappenInhalt = (daten, e) => { const z = zusatzMit(daten, e.eintrag_id); return T('inhalt-der-etappe', z.inhalt ? alsAbschnitt(z.inhalt) : T('offen-gelassen-melden'), z.fertig_wenn ? alsAbschnitt(z.fertig_wenn) : T('offen-gelassen-melden')); };
const abschlussText = (daten, e) => { const tests = testsVon(daten, e.eintrag_id).filter((t) => istErledigt(daten, t.eintrag_id)); const gut = ohneMangel(daten, tests); const maengel = maengelText(daten, tests); return T('teil-abgeschlossen', eineZeile(etappenName(daten, e)), (gut.length ? T('teil-abgeschlossen-tests', testnamen(daten, gut)) : '') + (maengel ? '\n\n' + maengel : '')); };

// Gemeinsamer Teil: Dateien, Abschlüsse, Entscheidungen und „Das hat sich geändert“. ohne: die Etappe, deren Inhalt ohnehin ganz im Prompt steht
async function fuerAlleRunden(daten, anhaenge, macheBild, aenderungen, ohne, erste = false, mitEtappen = true, stehenGanzDa = new Set(), nummern = false, tests = []) {
  const anders = geaendertSeit(daten);
  const vorgaben = vorgabenListe(daten).filter((x) => anders.vorgaben.includes(x.eintrag.eintrag_id));
  const plan = [...inOrdner(dateiplan(daten, [...vorgaben.map((x) => ({ eintrag: x.eintrag, nummer: x.vorgabe.nummer, vorne: nummerText(x.vorgabe.nummer) + '_' + alsDateiteil(N(x.eintrag)) + '_' })), ...aenderungen.map((e, i) => ({ eintrag: e, nummer: null, vorne: T('aenderung-2', nummerText(i + 1), alsDateiteil(N(e))) })), ...testbildPunkte(daten, [...tests, ...aenderungen.flatMap((e) => fehlschlaege(daten, e))])]), nummern), ...entwurfsPlan(daten, nummern).filter((p) => anders.entwuerfe.includes(p.id))];
  const { bilder, fehlend, dazuVon } = await sammleDateien(daten, anhaenge, plan, macheBild);
  const abschluesse = neueAbschluesse(daten);
  const etappen = etappenVon(daten).filter((e) => mitEtappen && anders.etappen.includes(e.eintrag_id) && e.eintrag_id !== ohne && !stehenGanzDa.has(e.eintrag_id) && etappenStand(daten, e) !== 'Abgenommen');
  const eigene = ohne && !erste && anders.etappen.includes(ohne) ? [T('etappe-geaendert-unten', eineZeile(etappenName(daten, eintragMit(daten, ohne))))] : [];
  const WEG = { vorgaben: 'entfallen-diese-vorgabe', etappen: 'entfallene-etappe', entwuerfe: 'entfallener-entwurf' };
  const alleEntwuerfe = entwurfsPlan(daten, nummern);
  const geaendert = [
    ...vorgaben.map((x) => '#' + vorgabenAbschnitt(daten, x, dazuVon(x.eintrag.eintrag_id), true).replace('## ', T('vorgabe-2'))),
    ...eigene,
    ...etappen.map((e) => '### ' + eineZeile(etappenName(daten, e)) + '\n\n' + etappenInhalt(daten, e).replace(/^### /gm, '#### ')),
    ...ansichtenMitEntwurf(daten).filter((x) => anders.entwuerfe.includes(x.e.eintrag_id)).map(({ e }) => entwurfsText({ ...daten, EINTRAG: daten.EINTRAG.filter((x) => x.art !== 'ansicht' || x === e) }, nameIn(alleEntwuerfe), alsAbschnitt) + '\n\n' + T('name-nur-beschriftung')),
    ...anders.weg.map((x) => T(WEG[x.art], eineZeile(x.titel))),
  ];
  return {
    bilder, dazuVon, fehlt: fehlend.map((p) => p.name),
    ausgegeben: abschluesse.map((e) => ({ art: 'abschluss', id: e.eintrag_id, titel: e.titel })),
    abschluesse: abschluesse.map((e) => abschlussText(daten, e)),
    geaendert: geaendert.length ? T('teil-geaendert', geaendert.join('\n\n')) : '',
  };
}

// Neue Bilder liegen beim Agenten im Unterordner dieser Runde, alle früheren im Arbeitsordner. Deshalb steht bei den neuen der ganze Weg.
const mitWeg = (text, dateien, unter) => (unter ? dateien.reduce((t, d) => t.replaceAll('`' + d.name + '`', () => '`' + unter.ordner + '/' + (d.dort || d.name) + '`'), text) : text);
// In nummerierten Ordnern liegt alles aus einer Runde direkt in ihrem Unterordner, ohne einen weiteren darin. dort: der Name in diesem Unterordner
function flach(dateien, nummern) {
  if (!nummern) return dateien;
  const vergeben = new Set();
  return dateien.map((d) => { const m = d.name.split('/').slice(1).join('_').match(/^(.*?)(\.[^.]*)?$/s); let dort = m[0]; for (let i = 2; vergeben.has(dort.toLowerCase()); i++) dort = m[1] + '_' + i + (m[2] || ''); vergeben.add(dort.toLowerCase()); return { ...d, dort }; });
}
// Für den Agenten kommen die Dateien einer Runde in einer ZIP-Datei. unter: { ordner, zip }, der Weg im Arbeitsordner und der Name der ZIP-Datei, auch als Funktion der Dateien
// Jeder Prompt mit Dateien sagt, was die KI tut, wenn eine fehlt.
const dateienteil = (bilder, agent, unter) => (!bilder.length ? '' : (agent && unter ? T('teil-dateien-im-ordner', unter.ordner, typeof unter.zip === 'function' ? unter.zip(bilder) : unter.zip) + '\n\n' : '') + T('datei-fehlt-satz'));
const abgelegt = (dateien) => dateien.map(({ dort, ...d }) => ({ ...d, name: dort || d.name }));
const knapp = (text) => text.replace(/\n{3,}/g, '\n\n').trimEnd() + '\n';
const projektname = (daten) => eineZeile(daten.PROJEKT[0].name);

// Holt der Nutzer den Prompt derselben Runde noch einmal, behält jede Sache ihre Nummer. Sonst passt die Antwort auf den ersten zu nichts mehr.
function nummerngeber(...wartend) {
  const alt = wartend.filter(Boolean).flatMap(ausgegebenIn).filter((x) => x.nr);
  let hoechste = Math.max(0, ...alt.map((x) => x.nr));
  return (art, id) => { const da = alt.find((x) => x.art === art && x.id === id); return da ? da.nr : (hoechste += 1); };
}
// Nummerierte Teile: Änderungen und durchgefallene Tests. Die Nummern gelten nur für diese Runde.
function nummeriert(daten, inhalt, dazuVon, etappeId, gib = nummerngeber(wartendeRunde(daten, etappeId))) {
  const ausgegeben = [];
  const mit = (art, e, text) => { const nr = gib(art, e.eintrag_id); ausgegeben.push({ nr, art, id: e.eintrag_id, titel: eineZeile(N(e)) }); return text(nr); };
  const aenderungen = inhalt.aenderungen.map((e) => mit('aenderung', e, (n) => aenderungMitNummer(daten, e, n, dazuVon)));
  const tests = inhalt.durchgefallen.map((t) => mit('test', t, (n) => testAbschnitt(daten, t, n, dazuVon(t.eintrag_id))));
  return { ausgegeben, texte: [aenderungen.length ? T('teil-aenderungen', (inhalt.aenderungen.some((e) => zusatzMit(daten, e.eintrag_id).klasse === 'fehler') ? T('ist-es-ungenau') + '\n\n' : '') + aenderungen.join('\n\n')) : '', tests.length ? T('teil-durchgefallen', T('ist-es-ungenau') + '\n\n' + tests.join('\n\n')) : ''] };
}
const entscheidungsteil = (liste) => (liste.length ? T('teil-entscheidungen', liste.map((x) => x.zeile).join('\n')) : '');
const alsAusgegeben = (liste) => liste.map((x) => ({ art: 'entscheidung', id: x.id, titel: eineZeile(x.titel) }));

// Dieselben Teile für die Gesamtausgabe, wenn der Chat mittendrin voll ist. Vorgaben, Plan und Abgeschlossenes stehen dort ohnehin.
// text(dazuVon) baut den Wortlaut erst, wenn feststeht, wie die Bilder dazu heißen. aenderungen: Sie stehen damit nicht mehr unter „offen, nicht bauen“.
export function rueckgabeTeile(daten, etappeId) {
  const inhalt = rueckgabeInhalt(daten, etappeId);
  const erste = istErsteRunde(daten, etappeId);
  const n = nummeriert(daten, inhalt, () => [], etappeId);
  const testsFuerBilder = [...inhalt.durchgefallen, ...inhalt.aenderungen.flatMap((e) => fehlschlaege(daten, e))].map((t) => t.eintrag_id);
  return {
    erste, aenderungen: inhalt.aenderungen.map((e) => e.eintrag_id), bilder: (nummern) => testbildplan(daten, testsFuerBilder, nummern),
    text: (dazuVon) => [entscheidungsteil(inhalt.entscheidungen), ...nummeriert(daten, inhalt, dazuVon, etappeId).texte, erste ? '' : bestandenTeil(daten, inhalt.bestanden)].filter(Boolean).join('\n\n'),
    ausgegeben: [...neueAbschluesse(daten).map((e) => ({ art: 'abschluss', id: e.eintrag_id, titel: e.titel })), ...alsAusgegeben(inhalt.entscheidungen), ...n.ausgegeben],
  };
}

// ---------- Schnellmodus: Rückgabe zu allen Etappen ----------

// Was zu allen Etappen zusammen mitgeht. Beim ersten Mal sind es alle, danach die, zu denen etwas offen ist oder die noch fehlen.
// text(dazuVon) baut den Wortlaut, ausgegeben steht je Etappe an ihrer Runde.
export function gruppenteile(daten) {
  const gruppe = schnellEtappen(daten);
  const erste = ersteGruppenrunde(daten, gruppe);
  const inhalte = gruppe.map((e) => ({ e, inhalt: rueckgabeInhalt(daten, e.eintrag_id) }));
  const dabei = inhalte.filter(({ e, inhalt }) => erste || !zusatzMit(daten, e.eintrag_id).gebaut_am || inhalt.aenderungen.length || inhalt.durchgefallen.length);
  const entscheidungen = offeneEntscheidungen(daten);
  // Fehler zuerst, sonst in der Reihenfolge des Plans. Die Nummern laufen über alle Etappen.
  const aenderungen = dabei.flatMap(({ e, inhalt }) => inhalt.aenderungen.map((a) => ({ e, a }))).map((x, i) => ({ ...x, i, r: RANG_KLASSE(zusatzMit(daten, x.a.eintrag_id)) })).sort((x, y) => x.r - y.r || x.i - y.i);
  const tests = dabei.flatMap(({ e, inhalt }) => inhalt.durchgefallen.map((t) => ({ e, t })));
  const testsFuerBilder = [...tests.map((x) => x.t), ...aenderungen.flatMap(({ a }) => fehlschlaege(daten, a))].map((t) => t.eintrag_id);
  const gib = nummerngeber(...gruppe.map((e) => wartendeRunde(daten, e.eintrag_id)));
  const nummern = new Map([...aenderungen.map(({ a }) => [a, gib('aenderung', a.eintrag_id)]), ...tests.map(({ t }) => [t, gib('test', t.eintrag_id)])]);
  const mitEtappe = (e, text) => text.replace('\n\n', () => '\n\n**' + T('rueckgabe-gehoert-zu') + ':** ' + eineZeile(etappenName(daten, e)) + '\n\n');
  const von = (e) => [...aenderungen.filter((x) => x.e === e).map(({ a }) => ({ nr: nummern.get(a), art: 'aenderung', id: a.eintrag_id, titel: eineZeile(N(a)) })), ...tests.filter((x) => x.e === e).map(({ t }) => ({ nr: nummern.get(t), art: 'test', id: t.eintrag_id, titel: eineZeile(N(t)) }))];
  const bestanden = inhalte.filter((x) => x.inhalt.bestanden.length);
  const jeEtappe = (mache) => bestanden.map(({ e, inhalt }) => { const text = mache(inhalt.bestanden); return text ? '**' + eineZeile(etappenName(daten, e)) + '**\n' + text : ''; }).filter(Boolean).join('\n\n');
  const [gut, maengel] = [jeEtappe((l) => testnamen(daten, ohneMangel(daten, l))), jeEtappe((l) => maengelText(daten, l))];
  return {
    gruppe, erste, runde: gruppenrundeFuer(daten), aenderungen: aenderungen.map(({ a }) => a.eintrag_id), tests: testsFuerBilder, bilder: (geordnet) => testbildplan(daten, testsFuerBilder, geordnet),
    text: (dazuVon) => [entscheidungsteil(entscheidungen),
      aenderungen.length ? T('teil-aenderungen', (aenderungen.some((x) => !x.r) ? T('ist-es-ungenau') + '\n\n' : '') + aenderungen.map(({ e, a }) => mitEtappe(e, aenderungMitNummer(daten, a, nummern.get(a), dazuVon) + '\n\n').trimEnd()).join('\n\n')) : '',
      tests.length ? T('teil-durchgefallen', T('ist-es-ungenau') + '\n\n' + tests.map(({ e, t }) => mitEtappe(e, testAbschnitt(daten, t, nummern.get(t), dazuVon(t.eintrag_id)) + '\n\n').trimEnd()).join('\n\n')) : '',
      erste || !gut ? '' : T('teil-bestanden', gut), erste || !maengel ? '' : T('teil-maengel', maengel)].filter(Boolean).join('\n\n'),
    // Was für das ganze Projekt gilt, steht an der ersten Runde.
    teile: dabei.map(({ e }, i) => ({ etappeId: e.eintrag_id, runde: rundeFuer(daten, e.eintrag_id), ausgegeben: [...(i ? [] : [...neueAbschluesse(daten).map((x) => ({ art: 'abschluss', id: x.eintrag_id, titel: x.titel })), ...alsAusgegeben(entscheidungen)]), ...von(e)] })),
  };
}
const eigeneTests = (daten, id) => testsVon(daten, id, DEIN_TEST).filter((t) => !aenderungZuTest(daten, t.eintrag_id)).map((t) => { const z = zusatzMit(daten, t.eintrag_id); return '- ' + [eineZeile(t.titel), eineZeile(z.vorgehen), eineZeile(z.erwartet)].filter(Boolean).join(' | '); }).join('\n');

// Der Prompt zu allen Etappen nach der ersten Antwort. Liefert { text, dateien, fehlt, runde, teile }.
export async function baueGruppenprompt(daten, anhaenge, macheBild, agent = false, unter = null) {
  const m = gruppenteile(daten);
  const nummern = agent && hatNummern(daten);
  const g = await fuerAlleRunden(daten, anhaenge, macheBild, m.aenderungen.map((id) => eintragMit(daten, id)), null, false, true, new Set(m.gruppe.filter((e) => !zusatzMit(daten, e.eintrag_id).gebaut_am).map((e) => e.eintrag_id)), nummern, m.tests.map((id) => eintragMit(daten, id)));
  const bilder = flach(g.bilder, nummern);
  const offen = m.gruppe.filter((e) => !zusatzMit(daten, e.eintrag_id).gebaut_am);
  const inhalt = offen.map((e) => { const eigene = eigeneTests(daten, e.eintrag_id); return '### ' + eineZeile(etappenName(daten, e)) + '\n\n' + (etappenInhalt(daten, e) + (eigene ? '\n\n' + T('teil-eigene-tests', eigene) : '')).replace(/^### /gm, '#### '); }).join('\n\n');
  const teile = [dateienteil(g.bilder, agent, unter), ...g.abschluesse, teilprojektteil(daten), m.text(g.dazuVon), g.geaendert].filter(Boolean).join('\n\n');
  const text = (agent ? String : fuerChatFassung)(fuelle(vorlage('VORLAGE_SCHNELL_RUECKGABE'), { Projektname: projektname(daten), Runde: String(m.runde), Auftrag: rueckgabeAuftrag(daten, m.gruppe), Teile: teile, Inhalt: inhalt ? T('schnell-das-fehlt', inhalt) : '', Schluss: schnellschluss(m.teile), Mitbringen: mitbringhinweis(daten, m.gruppe),
    Antwort: berichtsformatFuerAlle(daten, m.teile, m.runde, agent, { nummern: mitNummern(m.teile) }) }));
  return { text: knapp(mitWeg(text, bilder, agent ? unter : null)), dateien: abgelegt(bilder), fehlt: g.fehlt, runde: m.runde, teile: m.teile };
}

// Prompt und Dateien für den Chat: Dort gibt es keine Ordner, jede Datei bekommt einen eigenen Namen.
export function fuerDenChat(text, dateien, vorsatz) {
  const vergeben = new Set();
  const einzeln = dateien.map((d) => {
    const m = (vorsatz + '__' + d.name.split('/').slice(1).join('_')).match(/^(.*?)(\.[^.]*)?$/s);
    let name = m[0];
    for (let i = 2; vergeben.has(name.toLowerCase()); i++) name = m[1] + '_' + i + (m[2] || '');
    vergeben.add(name.toLowerCase());
    return { name, pfad: d.name, daten: d.daten, von: d.von };
  });
  return { text: einzeln.reduce((t, d) => t.replaceAll('`' + d.pfad + '`', '`' + d.name + '`'), text), einzeln: einzeln.map(({ name, daten, von }) => ({ name, daten, von })) };
}

// Der Prompt für eine Etappe: beim ersten Mal „Bau jetzt“, danach die Rückgabe. Liefert { text, dateien, fehlt, runde, ausgegeben, etappe }.
// unter: { ordner, zip } für die Dateien dazu, siehe dateienteil. Nur für den Agenten
export async function baueEtappenprompt(daten, anhaenge, macheBild, etappeId, agent = false, unter = null) {
  const e = eintragMit(daten, etappeId);
  const runde = rundeFuer(daten, etappeId);
  const inhalt = rueckgabeInhalt(daten, etappeId);
  const erste = istErsteRunde(daten, etappeId);
  const nummern = agent && hatNummern(daten);
  const g = await fuerAlleRunden(daten, anhaenge, macheBild, inhalt.aenderungen, etappeId, erste, true, new Set(), nummern, inhalt.durchgefallen);
  const bilder = flach(g.bilder, nummern);
  const n = nummeriert(daten, inhalt, g.dazuVon, etappeId);
  const warFertig = !!zusatzMit(daten, etappeId).gebaut_am || rundenVon(daten, etappeId).some((r) => r.stand === 'fertig');
  // Im Chat hießen die Bilder der Gesamtausgabe anders. Einen Dateinamen bekommt dort nur, was jetzt mitgeht.
  const dabei = new Set(g.bilder.map((x) => x.name));
  const entwuerfe = erste ? ansichtenMitEntwurf(daten).map(({ e: a }) => { const datei = nameIn(entwurfsPlan(daten, nummern))(gewaehlteVariante(daten, a.eintrag_id).anhang_id); return '- ' + eineZeile(N(a)) + (agent || dabei.has(datei) ? ': `' + datei + '`' : ''); }).join('\n') : '';
  // Tests, die der Nutzer schon vorher angelegt hat
  const eigene = erste ? testsVon(daten, etappeId, DEIN_TEST).filter((t) => !aenderungZuTest(daten, t.eintrag_id)).map((t) => { const z = zusatzMit(daten, t.eintrag_id); return '- ' + [eineZeile(t.titel), eineZeile(z.vorgehen), eineZeile(z.erwartet)].filter(Boolean).join(' | '); }).join('\n') : '';
  const teile = [dateienteil(g.bilder, agent, unter), ...g.abschluesse, entscheidungsteil(inhalt.entscheidungen), teilprojektteil(daten), ...n.texte, erste ? '' : bestandenTeil(daten, inhalt.bestanden), g.geaendert].filter(Boolean).join('\n\n');
  const text = (agent ? String : fuerChatFassung)(fuelle(vorlage(erste ? 'VORLAGE_NAECHSTE' : 'VORLAGE_RUECKGABE'), { Projektname: projektname(daten), Etappe: eineZeile(etappenName(daten, e)), Runde: String(runde), Auftrag: T(warFertig ? 'rueckgabe-fertig' : 'rueckgabe-angehalten'), Teile: teile,
    Mitbringen: mitbringhinweis(daten, [e]), Inhalt: etappenInhalt(daten, e) + (eigene ? '\n\n' + T('teil-eigene-tests', eigene) : '') + (entwuerfe ? '\n\n' + T('teil-entwuerfe', entwuerfe) + (agent ? '\n\n' + T('bild-nicht-dort', ordnerFuer(daten, 'anhaenge')) : '') : ''), Antwort: berichtsformat(daten, e, runde, agent, { nummern: n.ausgegeben.length > 0 }) }));
  return { text: knapp(mitWeg(text, bilder, agent ? unter : null)), dateien: abgelegt(bilder), fehlt: g.fehlt, runde, etappe: e, ausgegeben: [...g.ausgegeben, ...alsAusgegeben(inhalt.entscheidungen), ...n.ausgegeben], inhalt };
}

// Geprüft werden alle gesammelten Änderungen zusammen. Gebaut wird dabei nichts.
export async function baueSammelpruefung(daten, anhaenge, macheBild, agent = false, unter = null) {
  const liste = gesammelte(daten);
  const runde = naechsteSammelnummer(daten);
  const gib = nummerngeber(sammelrunden(daten).find((r) => !r.eingespielt_am));
  const nummern = new Map(liste.map((e) => [e, gib('aenderung', e.eintrag_id)]));
  // Verworfenes wieder herausnehmen ist Bauen. Das kommt erst mit dem nächsten Prompt, der baut.
  const entscheidungen = offeneEntscheidungen(daten).filter((x) => !x.umbau);
  const geordnet = agent && hatNummern(daten);
  const g = await fuerAlleRunden(daten, anhaenge, macheBild, liste, null, false, false, new Set(), geordnet);
  const bilder = flach(g.bilder, geordnet);
  // Die KI kennt den Plan sonst nicht. Deshalb steht jede Etappe ganz da, auch wenn sie sich seit dem letzten Prompt nicht geändert hat.
  const stand = etappenVon(daten).map((e) => {
    const z = zusatzMit(daten, e.eintrag_id);
    const lage = z.gebaut_am && etappenStand(daten, e) === 'Gesperrt' ? T('gebaut-bereit') : etappenStand(daten, e) === 'Abgenommen' || begonnen(daten, e.eintrag_id) ? W(etappenStand(daten, e)) : T('noch-nicht-begonnen');
    const zugewiesen = daten.EINTRAG.filter((a) => a.art === 'aenderung' && (a.ablage === 'aktiv' || (a.ablage === 'archiv' && istAbgeschlossen(daten, a))) && !istVerworfen(daten, a) && !beimTeilprojekt(daten, a) && !(istAbgeschlossen(daten, a) && zusatzMit(daten, a.eintrag_id).etappe_id !== e.eintrag_id) && (etappeDerAenderung(daten, a) || {}).eintrag_id === e.eintrag_id);
    return T('pruefung-etappe', eineZeile(etappenName(daten, e)), lage, ...[z.inhalt, z.fertig_wenn].map((x) => (eineZeile(x) ? alsAbschnitt(x) : T('nicht-angegeben-klein'))), zugewiesen.length ? zugewiesen.map((a) => '- ' + eineZeile(N(a))).join('\n') : T('nicht-angegeben-klein'));
  }).join('\n\n');
  const teile = [dateienteil(g.bilder, agent, unter), ...g.abschluesse, entscheidungsteil(entscheidungen), teilprojektteil(daten), stand ? T('teil-stand', stand) : '', T('teil-gesammelt', liste.map((e) => aenderungMitNummer(daten, e, nummern.get(e), g.dazuVon)).join('\n\n')), g.geaendert].filter(Boolean).join('\n\n');
  const datei = T('antwortdatei-pruefung', runde);
  const text = fuelle((agent ? ohneKennung : String)(vorlage('VORLAGE_SAMMELPRUEFUNG')), { Projektname: projektname(daten), Runde: String(runde), Teile: teile, JetztDu: agent ? jetztDuAgent(T('danach-sammelpruefung'), datei, ordnerFuer(daten, 'antworten')) : jetztDu(T('danach-sammelpruefung')) });
  return { text: knapp(mitWeg(text, bilder, agent ? unter : null)), dateien: abgelegt(bilder), fehlt: g.fehlt, runde, antwortdatei: datei, ausgegeben: [...g.ausgegeben, ...alsAusgegeben(entscheidungen), ...liste.map((e) => ({ nr: nummern.get(e), art: 'aenderung', id: e.eintrag_id, titel: eineZeile(N(e)) }))] };
}
