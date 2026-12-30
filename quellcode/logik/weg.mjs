// Der Weg eines Projekts, mit KI in sechs Schritten, ohne in vier, und der eine nächste Schritt.
import { N, T, W } from './sprache.mjs';
import { eintraegeVon, eintragMit } from './eintraege.mjs';
import { GANZES, IM_PLAN, antwortDa, durchgangsliste, durchgangsstand, naechsterOffener } from './durchgang.mjs';
import { offeneAenderungen, versionenVon } from './paket.mjs';
import { ganzesZuNehmen, abnahmeGrund, aenderungZuTest, ergebnisVon, entwurfslage, etappenAufzaehlung, etappenKurz, etappenVon, etappenWort, istFrei, naechsteEtappe, schnellEtappen, schnellFrage, schritteVon, testsVon } from './plan.mjs';
import { hatInhalt, istPm, vorgabenListe, zeitstempel } from './projekt.mjs';
import { nochBeiTeilenSatz } from './teilereignisse.mjs';
import { pmSchritt, pmWeg } from './pmweg.mjs';
import { zusatzMit } from './eintraege.mjs';
import { gesammelte, istDurchgefallen, istWiederDran, rueckgabeInhalt } from './rueckgabe.mjs';
import { allesGetestet, durchgangImKreis, faelligeTests, fehlerOhneEtappe, gruppenmeldungen, meldungsstand, nurNochAenderungen, sammelstand, schleifenstand, wartendePlanrunde, zeigtAuswahl } from './schleife.mjs';

export const PRUEFEN = 'Prüfen lassen';
export const ENTWUERFE = 'Entwürfe';
const MIT = ['Beschreiben', PRUEFEN, ENTWUERFE, 'Planen', 'Bauen', 'Testen'];
const OHNE = ['Beschreiben', ENTWUERFE, 'Planen', 'Umsetzen', 'Testen'];
const zahlwort = (n, eins, mehr) => n + ' ' + (n === 1 ? eins : mehr);
const mitKi = (daten) => daten.PROJEKT[0].mit_ki !== false;

// Der Plan ist freigegeben, aber noch nichts ging zum Bauen hinaus.
export const frischFreigegeben = (daten) => !istPm(daten) && daten.PROJEKT[0].mit_ki !== false && istFrei(daten) && !daten.VERSION.some((v) => v.art === 'komplett') && !etappenVon(daten).some((e) => { const z = zusatzMit(daten, e.eintrag_id); return z.gebaut_am || z.abgenommen_am; });
export const istUebersprungen = (daten, schritt) => (daten.PROJEKT[0].uebersprungene_schritte || []).includes(schritt);

export function ueberspringe(daten, schritt, an = true, jetzt = zeitstempel()) {
  const p = daten.PROJEKT[0];
  const alt = p.uebersprungene_schritte || [];
  if (alt.includes(schritt) === an) return false;
  p.uebersprungene_schritte = an ? [...alt, schritt] : alt.filter((x) => x !== schritt);
  p.geaendert_am = jetzt;
  return true;
}

export function nimmGanzesAb(daten, an = true, jetzt = zeitstempel()) {
  daten.PROJEKT[0].abgenommen_am = an ? jetzt : null;
  daten.PROJEKT[0].zuletzt_abgenommen_am = an ? jetzt : null;
  daten.PROJEKT[0].geaendert_am = jetzt;
}

const punkteVon = (daten) => vorgabenListe(daten).map(({ eintrag, vorgabe }) => ({ id: eintrag.eintrag_id, titel: N(eintrag), voll: hatInhalt(daten, eintrag.eintrag_id), uebersprungen: !!vorgabe.uebersprungen_am }));
// Ein leerer Punkt, zu dem schon eine Frage oder ein Vorschlag wartet, zählt dort und nicht noch einmal als leer.
export const offenePunkte = (daten) => { const leer = punkteVon(daten).filter((p) => !p.voll && !p.uebersprungen); if (!leer.length || !antwortDa(daten)) return leer; const wartet = new Set(durchgangsliste(daten).filter((x) => x.stand !== 'fertig').flatMap((x) => x.orte)); return leer.filter((p) => !wartet.has(p.id)); };
// Der nächste noch offene Punkt nach diesem, sonst der erste offene davor
export const naechsterPunkt = (daten, id) => { const alle = punkteVon(daten); const i = alle.findIndex((p) => p.id === id); return [...alle.slice(i + 1), ...alle.slice(0, Math.max(i, 0))].find((p) => !p.voll && !p.uebersprungen) || null; };

const komplettpaket = (daten) => versionenVon(daten).some((v) => v.art === 'komplett');

// Wohin „Weiter“ führt: solange eine Antwort der KI Offenes enthält, zum nächsten offenen Punkt, sonst zum nächsten Punkt.
// Danach kommt mit KI zuerst die Ausgabe an sie. ort: Kennung oder GANZES, null heißt: Ende der Punkte
export function nachPunkt(daten, ort) {
  // „Weiter“ geht nur vorwärts. Was davor offen blieb, nennt danach die Seite „Fast fertig“.
  const offen = antwortDa(daten) ? naechsterOffener(daten, ort, true) : null;
  if (offen) return { ort: offen, offen: true };
  const reihe = punkteVon(daten).map((p) => p.id);
  return { ort: ort === GANZES ? null : reihe[reihe.indexOf(ort) + 1] || null, offen: false };
}
export function vorPunkt(daten, ort) {
  const reihe = punkteVon(daten).map((p) => p.id);
  return ort === GANZES ? reihe.at(-1) || null : reihe[reihe.indexOf(ort) - 1] || null;
}

// Was die KI aus der Rückgabe behoben hat, zählt zusammen als ein Eintrag.
const offeneEintraege = (offen) => { const ok = offen.filter((m) => m.art === 'rueckgabe' && m.ok).length; return offen.length - Math.max(0, ok - 1); };

function lage(daten) {
  const p = daten.PROJEKT[0];
  const etappen = etappenVon(daten);
  const zusatz = etappen.map((e) => daten.ETAPPE.find((z) => z.eintrag_id === e.eintrag_id) || {});
  const gang = durchgangsstand(daten);
  const ausPruefung = gang.liste.some((x) => x.stand === 'offen' && (x.art === 'vorschlag' || (x.art === 'frage' && x.frage.herkunft !== 'plan')));
  const pruefungDa = antwortDa(daten);
  const gebaut = etappen.length ? zusatz.every((z) => z.abgenommen_am) : istUebersprungen(daten, 'Bauen');
  const getestet = !!p.abgenommen_am && gebaut && !ganzesZuNehmen(daten);
  const imBau = getestet || gebaut || versionenVon(daten).length > 0 || zusatz.some((z) => z.gebaut_am || z.abgenommen_am || z.geplant_am);
  const geplant = imBau || (istFrei(daten) && etappen.length > 0) || istUebersprungen(daten, 'Planen');
  const geprueft = geplant || istUebersprungen(daten, PRUEFEN) || (pruefungDa && !ausPruefung);
  // Wer schon Fragen zum Plan beantwortet hat, ist über die Entwürfe hinaus.
  const planBegonnen = daten.RUECKFRAGE.some((f) => f.herkunft === 'plan' && f.erledigt_am && !daten.EINTRAG.some((e) => e.art === 'entscheidung' && e.titel === f.text));
  const gezeichnet = geplant || etappen.length > 0 || planBegonnen || !!p.entwuerfe_am || istUebersprungen(daten, ENTWUERFE);
  const beschrieben = geprueft || pruefungDa || !offenePunkte(daten).length;
  return { etappen, gang, pruefungDa, gezeichnet, fertig: { Beschreiben: beschrieben, [PRUEFEN]: geprueft, [ENTWUERFE]: gezeichnet, Planen: geplant, Bauen: gebaut, Umsetzen: gebaut, Testen: getestet } };
}

// stand: fertig, jetzt oder offen
// halt: Schritt, der noch gelb bleibt, weil seine Abschlussseite offen ist
// gerade: Etappe, die der Nutzer gerade abgeschlossen hat. Solange er über seine Wünsche entscheidet, zählt noch sie.
export function wegVon(daten, halt = '', gerade = null) {
  if (istPm(daten)) return pmWeg(daten);
  const namen = mitKi(daten) ? MIT : OHNE;
  const { etappen, gang, pruefungDa, fertig } = lage(daten);
  const dran = namen.findIndex((n) => !fertig[n]);
  const jetzt = halt && dran > 0 && namen.indexOf(halt) >= 0 && namen.indexOf(halt) < dran ? namen.indexOf(halt) : dran;
  const name = namen[jetzt] || null;
  const schritte = namen.map((n, i) => ({ name: n, stand: i === jetzt ? 'jetzt' : fertig[n] && (!halt || i < jetzt) ? 'fertig' : 'offen', uebersprungen: [PRUEFEN, ENTWUERFE, 'Planen'].includes(n) && istUebersprungen(daten, n) && !(n === 'Planen' && etappen.length), leer: n === 'Beschreiben' && fertig[n] ? offenePunkte(daten).length : 0 }));
  const danach = namen.length - 1 - jetzt;
  let teil = '';
  if (name === 'Beschreiben') { const alle = punkteVon(daten); teil = T('von-5', alle.filter((p) => p.voll || p.uebersprungen).length, zahlwort(alle.length, T('punkt'), T('punkten-2'))); }
  if (name === PRUEFEN && pruefungDa && gang.offen) teil = T('n-noch-offen', gang.offen);
  const alle = name === 'Bauen' ? schnellEtappen(daten).length : 0;
  if (alle) teil = T(schnellFrage(daten) ? 'n-etappen' : 'alle-n-etappen', alle);
  else if (name === 'Bauen' && etappen.length) teil = T('etappe-von', etappen.indexOf(gerade || naechsteEtappe(daten)) + 1, etappen.length - (gerade ? etappen.filter((x) => { const z = zusatzMit(daten, x.eintrag_id); return z.herkunft === 'verbesserungen' && !z.gebaut_am && !z.abgenommen_am; }).length : 0));
  // Gebaut heißt noch nicht getestet. Beides gehört zu diesem Schritt.
  const e = name === 'Bauen' && etappen.length ? naechsteEtappe(daten) : null;
  if (e) return { schritte, jetzt, name, teil, rest: (daten.ETAPPE.find((z) => z.eintrag_id === e.eintrag_id) || {}).gebaut_am ? T({ rueckgabe: 'jetzt-zurueckgeben', antwort: 'ki-bessert-nach', abnehmen: 'getestet-jetzt-abnehmen' }[(schleifenstand(daten) || {}).schritt] || 'gebaut-jetzt-testen') : T('bauen-dann-testen') };
  const rest = danach ? T('noch-schritte', zahlwort(danach, T('schritt-klein'), T('schritte-3'))) : '';
  return { schritte, jetzt, name, teil: !name ? (offeneAenderungen(daten, true).length ? T('gebaut-und-getestet') : T('alles-fertig')) : teil || T('schritt-von', jetzt + 1, namen.length), rest: !name ? '' : !danach ? T('letzter-schritt') : teil ? T('danach-rest', rest) : T('vor-dir', rest) };
}

// Was an die KI zurückgeht, mit Namen: erst Änderungen, dann nicht bestandene Tests. Hängt eine Änderung an einem dieser Tests, steht nur der Test da.
function rueckgabeSatz(daten, ids) {
  const tests = ids.flatMap((id) => testsVon(daten, id)).filter((t) => istDurchgefallen(daten, t.eintrag_id));
  const amTest = new Set(tests.map((t) => (aenderungZuTest(daten, t.eintrag_id) || { eintrag: {} }).eintrag.eintrag_id));
  const aenderungen = ids.flatMap((id) => rueckgabeInhalt(daten, id).aenderungen).filter((e) => !amTest.has(e.eintrag_id));
  const ungebaut = ids.filter((id) => !zusatzMit(daten, id).gebaut_am).map((id) => eintragMit(daten, id));
  const namen = (liste) => liste.map((e) => N(e).trim().replace(/[.]$/, '')).join(', ');
  return [aenderungen.length === 1 ? T('aenderung-wartet-auf-ki', namen(aenderungen)) : aenderungen.length ? T('aenderungen-warten-auf-ki', aenderungen.length, namen(aenderungen)) : '',
    tests.length === 1 ? T('test-nicht-bestanden-satz', namen(tests)) : tests.length ? T('tests-nicht-bestanden-satz', tests.length, namen(tests)) : '', ids.length > 1 && ungebaut.length ? T('noch-nicht-gebaut-satz', etappenAufzaehlung(daten, ungebaut)) : ''].filter(Boolean).join(' ') || T('rueckgabe-satz');
}

// Was mit gesammelten Wünschen zu tun ist. Ist das Ganze schon abgenommen, wird es nicht noch einmal getestet.
export function wuenscheHinweis(daten) {
  const spaet = nurNochAenderungen(daten);
  return mitKi(daten) ? T(spaet ? 'wuensche-pruefen-danach' : 'wuensche-pruefen-am-ende') : T(spaet ? 'wuensche-durchgehen-danach' : 'wuensche-durchgehen-am-ende');
}

// Immer genau ein nächster Schritt. ziel sagt, wohin der Knopf führt oder was er tut.
// wartet: Schlüssel der Übergabe, auf deren Antwort der Nutzer noch wartet. Davon weiß nur der Browser.
// „planda“: Der Plan ist schon eingefügt. „plannochmal“: Er muss noch einmal eingefügt werden.
export function naechsterSchritt(daten, worauf = '') {
  if (istPm(daten)) return pmSchritt(daten, worauf);
  const planArt = ['planda', 'plannochmal'].includes(worauf) ? worauf : '';
  const wartet = planArt ? 'plan' : worauf;
  const ki = mitKi(daten);
  const { etappen, gang, pruefungDa, gezeichnet } = lage(daten);
  const planfragen = gang.liste.filter((x) => x.stand === 'offen' && x.orte.includes(IM_PLAN)).length;
  const { name } = wegVon(daten);
  const offen = offenePunkte(daten);
  // karte: welche Karte die Führung am Rand dazu zeigt. wort: der Name darin
  const schritt = (titel, satz, knopf, ziel, mehr = {}) => ({ titel, satz, knopf, ziel, id: null, ueberspringen: null, hinweise: hinweise(ziel), ...mehr });
  const hinweise = (ziel) => {
    const aus = [];
    if (name !== 'Beschreiben' && offen.length) aus.push({ text: T('noch-leer-2', offen.slice(0, 3).map((p) => W(p.titel)).join(', '), offen.length > 3 ? T('und-weitere-2', offen.length - 3) : ''), knopf: T('ansehen'), ziel: 'punkt', id: offen[0].id });
    // Kam nach dem Planen noch ein Bild dazu, ginge es sonst still verloren.
    const unbestaetigt = gezeichnet && ziel !== 'entwuerfe' ? entwurfslage(daten).neu.length : 0;
    if (unbestaetigt) aus.push({ text: unbestaetigt === 1 ? T('ein-bild-unbestaetigt') : T('n-bilder-unbestaetigt', unbestaetigt), knopf: T('ansehen'), ziel: 'entwuerfe' });
    const uebrig = gang.offen - (ziel === 'plan' ? planfragen : 0);
    if (uebrig && ziel !== 'durchgang') aus.push({ text: T('noch-offen-4', zahlwort(uebrig, T('vorschlag-oder-eine-frage'), T('vorschlaege-und-fragen'))), knopf: T('durchgehen'), ziel: 'durchgang' });
    else if (gang.spaeter) aus.push({ text: T('auf-spaeter-verschoben-3', gang.spaeter), knopf: T('jetzt-entscheiden'), ziel: 'verschobenes' });
    return aus;
  };
  const durchgang = () => schritt(T('antwort-durchgehen'), T('auf-dich-ohne-deinen-klick', zahlwort(gang.offen, T('vorschlag-oder-eine-frage-2'), T('vorschlaege-und-fragen-2'))), T('weiter'), 'durchgang', { karte: 'durchgang' });

  const entwuerfe = () => (entwurfslage(daten).mit.length ? schritt(T('passen-die-entwuerfe'), T('entwuerfe-ansehen-satz'), T('weiter'), 'entwuerfe', { ueberspringen: ENTWUERFE, karte: 'bilder' }) : schritt(T('wie-soll-es-aussehen'), ki ? T('entwuerfe-ki-satz') : T('entwuerfe-sind-freiwillig'), T('weiter'), 'entwuerfe', { ueberspringen: ENTWUERFE, karte: ki ? 'zeichnen' : 'skizzen' }));
  const antwortHolen = (art, ueberspringen) => schritt(...(planArt === 'planda' ? [T('dein-plan-ist-da'), T('dein-plan-ist-da-satz')] : planArt ? [T('plan-noch-einmal'), T('plan-noch-einmal-satz')] : [T('hat-die-ki-geantwortet'), T('antwort-wartet-satz')]), T('weiter'), 'antwort', { id: art, ueberspringen: planArt ? null : ueberspringen, karte: planArt || 'warten' });
  // Hat die KI etwas bekommen, ist ihre Antwort das Nächste, auch wenn noch Punkte leer sind.
  const wofuer = { pruefung: PRUEFEN, entwurf: ENTWUERFE, plan: 'Planen' }[wartet];
  if (wofuer && ki && !(wartet === 'entwurf' && gezeichnet) && !etappen.length && !gang.offen && ['Beschreiben', PRUEFEN, ENTWUERFE, 'Planen'].includes(name) && !istUebersprungen(daten, wofuer)) return antwortHolen(wartet, name === 'Beschreiben' ? null : wofuer);
  if (name === 'Beschreiben') return schritt(W(offen[0].titel), T('schreib-auf-was-du-weisst'), T('weiter'), 'punkt', { id: offen[0].id, karte: 'punkt' });
  if (name === PRUEFEN) {
    // Alte offene Fragen stehen nie vor der ersten Ausgabe an die KI im Weg.
    if (gang.offen && pruefungDa) return durchgang();
    const ausgegeben = daten.PRUEFUNG.some((x) => x.ausgegeben_am && !x.eingespielt_am);
    return ausgegeben ? antwortHolen('pruefung', PRUEFEN)
      : schritt(T('vorgaben-pruefen-lassen'), T('die-ki-sucht-luecken-und-2'), T('weiter'), 'pruefung', { ueberspringen: PRUEFEN, karte: 'pruefen' });
  }
  if (name === ENTWUERFE) return gang.offen > planfragen ? durchgang() : entwuerfe();
  if (name === 'Planen') {
    if (gang.offen > planfragen) return durchgang();
    if (planfragen) return schritt(T('fragen-zum-plan-beantworten'), T('fragen-zum-plan-satz', zahlwort(planfragen, T('frage-steht'), T('fragen-stehen'))), T('weiter'), 'plan', { fragen: true, karte: 'planfragen' });
    if (!etappen.length) return schritt(ki ? T('plan-vorschlagen-lassen') : T('etappen-festlegen'), ki ? T('die-ki-teilt-das-bauen-in') : T('teile-die-arbeit-in-kleine'), T('weiter'), 'plan', { ueberspringen: 'Planen', karte: ki ? 'planen' : 'etappen' });
    return schritt(T('plan-freigeben'), T('im-plan-passt-die', zahlwort(etappen.length, T('etappe-steht'), T('etappen-stehen'))), T('weiter'), 'plan', { karte: 'freigeben' });
  }
  // Beim Bauen bestimmt der Kreislauf den nächsten Schritt.
  const s = ['Bauen', 'Umsetzen', 'Testen', null].includes(name) ? schleifenstand(daten) : null;
  if (s && s.schritt !== 'etappe') {
    const e = s.etappe;
    // Im Schnellmodus zählt alles über alle seine Etappen.
    const kreis = s.gruppe ? s.gruppe.map((x) => x.eintrag_id) : e ? [e.eintrag_id] : [];
    const in_ = (titel, satz) => schritt(titel, satz, T('weiter'), 'schleife', { id: e && !s.gruppe ? e.eintrag_id : null, schritt: s.schritt, karte: { prompt: zeigtAuswahl(s.wahl) ? 'wegwahl' : 'weiterbauen', antwort: 'warten', sammelantwort: 'warten', abnehmen: s.gruppe ? 'alleabnehmen' : 'abnehmen' }[s.schritt] || s.schritt, wahl: s.wahl, wort: e ? etappenWort(daten, e) : '' });
    if (s.schritt === 'ausgabe') return in_(T('gesamtausgabe-holen'), T('der-plan-steht-jetzt'));
    if (s.schritt === 'prompt' && zusatzMit(daten, e.eintrag_id).herkunft === 'verbesserungen') { const x = in_(T('etappe-bauen-lassen', etappenWort(daten, e)), T('wuensche-zusammen-gebaut')); return x.karte === 'wegwahl' ? x : { ...x, karte: 'wuenschebauen' }; }
    if (s.schritt === 'prompt') return in_(T('weiter-mit', etappenWort(daten, e)), T('prompt-holen-satz'));
    if (s.schritt === 'antwort' || s.schritt === 'sammelantwort') return { ...in_(T('hat-die-ki-geantwortet'), T('antwort-wartet-satz')), nachgebessert: !!s.runde && s.runde.nummer > 1 };
    if (s.schritt === 'meldungen') return in_(T('meldungen-durchgehen'), zahlwort((s.gruppe ? gruppenmeldungen(daten, s.gruppe).teile : [meldungsstand(daten, e.eintrag_id)]).reduce((n, x) => n + offeneEintraege(x.offen), 0), T('eintrag-wartet'), T('eintraege-warten')));
    if (s.schritt === 'sammeln') return in_(T('gesammelte-durchgehen'), zahlwort(sammelstand(daten).offen.length, T('eintrag-wartet'), T('eintraege-warten')));
    if (s.schritt === 'testen') {
      const offene = kreis.flatMap((id) => faelligeTests(daten, id));
      const fertig = durchgangImKreis(daten, e.eintrag_id).filter((t) => !offene.includes(t));
      const wie = (w) => fertig.filter((t) => ergebnisVon(daten, t.eintrag_id) === w).length;
      const [gut, mangel, nicht] = [wie('bestanden'), wie('mit Mangel'), wie('nicht')];
      return { ...in_(offene.length === 1 ? T('ein-test-offen') : T('n-tests-offen', offene.length), (mangel ? T('test-zwischenstand-mangel', gut, mangel, nicht) : T('test-zwischenstand', gut, nicht)) + (offene[0] ? ' ' + T('der-naechste-test', N(offene[0])) : '')), knopf: gut + mangel + nicht ? T('weiter-zum-naechsten-test') : T(offene.length === 1 ? 'test-starten' : 'tests-starten') };
    }
    if (s.schritt === 'rueckgabe') return in_(T('gib-alles-zurueck'), rueckgabeSatz(daten, kreis));
    if (s.gruppe) return in_(T('alle-etappen-abnehmen', s.gruppe.length), T('alles-ist-getestet-alle'));
    return in_(T('abnehmen', etappenWort(daten, e)), T('alles-ist-getestet-passt'));
  }
  if (name === 'Bauen' || name === 'Umsetzen') {
    if (!etappen.length) {
      if (ki && wartendePlanrunde(daten)) return schritt(T('hat-die-ki-geantwortet'), T('antwort-wartet-satz'), T('weiter'), 'ausgabe', { karte: 'warten' });
      if (ki && !komplettpaket(daten)) return schritt(T('gesamtausgabe-holen'), T('darin-steht-alles-was-die'), T('weiter'), 'ausgabe', { karte: 'ausgabe' });
      return schritt(T('ist-alles-gebaut'), T('bestaetige-es-sobald-alles'), T('ja-alles-ist-gebaut'), 'gebaut', { karte: 'gebaut' });
    }
    if (!istFrei(daten)) return schritt(T('plan-freigeben'), T('der-plan-hat-sich'), T('weiter'), 'plan', { karte: 'nochmalfrei' });
    // Hält im Schnellmodus eine spätere Etappe die Abnahme auf, geht es um sie.
    const e = s && s.gruppe ? s.etappe : naechsteEtappe(daten);
    const z = daten.ETAPPE.find((x) => x.eintrag_id === e.eintrag_id) || {};
    if (!z.gebaut_am) return ki ? schritt(T('bauen-2', etappenKurz(daten, e)), T('die-ki-baut-diese-etappe'), T('weiter'), 'etappe', { id: e.eintrag_id, karte: 'weiterbauen', wort: etappenWort(daten, e) }) : schritt(T('selbst-umsetzen', etappenWort(daten, e)), T('setz-diese-etappe-um-ist'), T('ist-gebaut', etappenWort(daten, e)), 'etappegebaut', { id: e.eintrag_id, karte: 'umsetzen', wort: etappenWort(daten, e) });
    // Ein durchgefallener Test mit offener Änderung wird erst behoben und dann neu getestet.
    const beheben = testsVon(daten, e.eintrag_id).filter((t) => ergebnisVon(daten, t.eintrag_id) === 'nicht').map((t) => aenderungZuTest(daten, t.eintrag_id)).find((x) => x && !x.erledigt && !x.verworfen);
    if (beheben) return schritt(T('fehler-beheben', N(beheben.eintrag)), ki ? T('fehler-beheben-ki') : T('fehler-beheben-selbst'), T('weiter'), 'beheben', { id: beheben.eintrag.eintrag_id, karte: ki ? 'behebenlassen' : 'beheben', wort: N(beheben.eintrag) });
    // Ohne KI ist nach dem letzten Test der nicht bestandene dran, sonst führte „Weiter“ im Kreis zu den Tests.
    const durchgefallen = !ki && allesGetestet(daten, e.eintrag_id) && testsVon(daten, e.eintrag_id).find((t) => ergebnisVon(daten, t.eintrag_id) === 'nicht');
    if (durchgefallen) return schritt(T('fehler-beheben', N(durchgefallen)), T('fehler-beheben-test'), T('weiter'), 'beheben', { id: durchgefallen.eintrag_id, karte: 'beheben', wort: N(durchgefallen) });
    const grund = abnahmeGrund(daten, e.eintrag_id);
    // Am Aufbau und nicht am Text erkannt, der ist in jeder Sprache anders.
    const testFehlt = !testsVon(daten, e.eintrag_id).length || testsVon(daten, e.eintrag_id).some((x) => istWiederDran(daten, x.eintrag_id)) || schritteVon(daten, e.eintrag_id).some((s) => s.bereich && !s.an && testsVon(daten, e.eintrag_id, s.bereich).length);
    if (grund) return schritt(etappenKurz(daten, e) + (testFehlt ? T('testen-2') : T('abschliessen-2')), grund, T('weiter'), testFehlt ? 'tests' : 'etappe', { id: e.eintrag_id, karte: !testsVon(daten, e.eintrag_id).length ? 'testdazu' : testFehlt ? 'testen' : 'abschliessen', wort: etappenWort(daten, e) });
    return schritt(T('abnehmen', etappenWort(daten, e)), T('alles-ist-getestet-passt'), T('weiter'), 'etappe', { id: e.eintrag_id, karte: 'abnehmen', wort: etappenWort(daten, e) });
  }
  const gesammelt = etappen.length ? gesammelte(daten) : [];
  const wuensche = gesammelt.length;
  const wunschsatz = wuenscheHinweis(daten);
  // Ein Fehler aus einer älteren Projektdatei hat noch keine Etappe. Öffnen allein ändert daran nichts, der Knopf legt sie an.
  if (fehlerOhneEtappe(daten)) {
    const fehler = gesammelt.filter((e) => zusatzMit(daten, e.eintrag_id).klasse === 'fehler').length;
    return schritt(fehler === 1 ? T('ein-fehler-offen') : T('n-fehler-offen', fehler), ki ? T('fehler-offen-satz') : wunschsatz, T('weiter'), 'sammeln', { karte: 'fehleroffen' });
  }
  if (name === 'Testen' && wuensche) return schritt(wuensche === 1 ? T('ein-wunsch-gesammelt') : T('n-wuensche-gesammelt', wuensche), wunschsatz, T('weiter'), 'ende', { karte: 'wuensche' });
  if (name === 'Testen') return schritt(T('das-ganze-testen'), [T('benutz-es-einmal-so-wie-du'), nochBeiTeilenSatz(daten)].filter(Boolean).join(' '), T('alles-passt-abnehmen'), 'abnehmen', { karte: 'ganzestesten' });
  const n = offeneAenderungen(daten).length;
  if (n && wuensche) return schritt(T('offen', zahlwort(n, T('aenderung-ist'), T('aenderungen-sind'))), wunschsatz, T('weiter'), 'sammeln', { karte: 'wuensche' });
  const beiTeilen = offeneAenderungen(daten, true).length;
  if (!n && beiTeilen) return schritt(T('bei-teilprojekten-offen'), T('n-machen-teilprojekte', zahlwort(beiTeilen, T('eintrag-wort'), T('eintraege-wort'))), T('zu-den-aenderungen'), 'aenderungen', { karte: 'aenderungen' });
  return n ? schritt(T('offen', zahlwort(n, T('aenderung-ist'), T('aenderungen-sind'))), ki ? T('gib-sie-als') : T('setz-sie-um-und-stell-sie'), T('weiter'), 'aenderungen', { karte: 'aenderungen' })
    : schritt(T('alles-fertig'), T('faellt-dir-etwas-auf-trag'), T('zu-den-aenderungen'), 'aenderungen', { fertig: true, karte: 'geschafft' });
}
