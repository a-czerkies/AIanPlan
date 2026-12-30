// Reiter „Tests“: nach Etappen geordnet, darin nach Ergebnis. Dazu das Testprotokoll und die beiden Wege zur KI.
import { PM_STANDWORT, pmEtappenstand } from '../logik/pmplan.mjs';
import { bautKi, istPm } from '../logik/projekt.mjs';
import { N, T, W } from '../logik/sprache.mjs';
import { beschildert, el, kiHinweis, knopf, symbol, uhrzeit } from './bau.mjs';
import { fuehrtZu } from './ziel.mjs';
import { bilderZum } from '../logik/testbilder.mjs';
import { hilfelink } from './hilfe.mjs';
import { ablageknoepfe, etappengruppe, etappenpunkt, gruppenschild, knopfwahl, leistentitel, randleiste, randpunkt, titelfeld, titelreihe } from './liste.mjs';
import { istEingabe, letzteTestbilder, promptknopf, testbildreihe, rundenansicht, stehtImPrompt } from './runde.mjs';
import { antwortkasten, codeStattBericht, eigenerPrompt, feldLeer, fuerKi, kiTor, passtNicht, uebergabe, uebergabestand } from './uebergabe.mjs';
import { istNurCode } from '../logik/codedatei.mjs';
import { ohneEigenenPrompt } from '../logik/mitgabe.mjs';
import { abgewaehltesGehtMit, hauptprojektZeile } from './team.mjs';
import { eintragMit, zusatzMit } from '../logik/eintraege.mjs';
import { kurzerTag } from '../logik/ideen.mjs';
import { DEIN_TEST, ERGEBNISWORT, TECHNIK, aenderungZuTest, begonnen, deuteBericht, ergebnisVon, etappeGesperrt, etappenTitel, etappenStand, etappenVon, haeltAuf, istErledigt, laufendeEtappe, mangelVon, naechsteEtappe, sollVon, testGesperrt, testsVon, traegergruppen, verlaufVon, wartetAufKi } from '../logik/plan.mjs';
import { passeHoehe } from './geruest.mjs';
import { mangelfeld, testverknuepfung, verknuepfKnopf } from './verknuepfung.mjs';
import { istAenderbar, istErgebnis, offenesIst, verknuepftMit } from '../logik/verknuepfung.mjs';
import { STANDFOLGE, folgewort, frueherText, langeZeit, langerTag, summensatz, teststand, teststandname, testuebersicht, testzeile, verlaufsteile } from '../logik/testuebersicht.mjs';
import { faelligeTests, testkreis } from '../logik/schleife.mjs';
import { fragtWasJetzt, gruppeMit, gruppenstand, nachGruppen, pruefgruppen } from '../logik/pruefgruppen.mjs';
import { auswahlfeld, etappenwerte, mitName } from './pmteile.mjs';
import { kannMangelAnnehmen, testImPrompt } from '../logik/rueckgabe.mjs';

const mitKiImTest = (d) => bautKi(d);
const TRAEGER = 'traeger';
const ergebnisart = (erg) => ({ bestanden: 'gut', 'mit Mangel': 'mangel', nicht: 'fehl' }[erg] || 'offen');
const ZEICHEN = { gut: '✓', fehl: '✕', mangel: '!' };
const standzeichen = (art) => (art === 'erneut' ? symbol('erneut', 15) : ZEICHEN[art] || '');
const tagUhr = (zeit) => { const x = uhrzeit(zeit); return kurzerTag(zeit) + ', ' + x.slice(x.lastIndexOf(',') + 1).trim(); };

// ---------- Eigene Gruppen, nur bei „Projektmanagement“ ----------
const gruppenname = (g) => (g ? g.name : T('ohne-gruppe'));
const gruppenkennung = (g) => (g ? g.gruppe_id : 'ohne');
function gruppenrand(d, zustand, tun, wahl) {
  const gruppen = pruefgruppen(d).length ? nachGruppen(d).filter((x) => x.gruppe || x.tests.length) : [];
  return randleiste(d, zustand, tun, [gruppen.length ? leistentitel(T('gruppen-wort')) : null, ...gruppen.map(({ gruppe, tests }) => randpunkt('pgruppe-' + gruppenkennung(gruppe), null, gruppenname(gruppe), '', false, () => tun.zeigeGruppe(gruppenkennung(gruppe)), gruppenstand(d, tests).text || T('gruppe-noch-leer'))),
    gruppen.length ? null : randpunkt('pruefungen', null, T('tests'), '', wahl !== 'protokoll', () => tun.zeigeTests(null), T('gruppen-satz')),
    randpunkt('protokoll', null, T('testprotokoll'), '', wahl === 'protokoll', () => tun.waehleEintrag('protokoll'), T('alle-ergebnisse'))]);
}
function gruppenansicht(d, zustand, tun) {
  const eigene = pruefgruppen(d).length > 0;
  const karten = (tests) => tests.map((t) => testkarte(d, t, zustand, tun));
  const dazu = (g) => knopf(T('plus-test'), () => tun.neuePruefung(g ? g.gruppe_id : null), 'hoch', { id: 'testdazu-' + gruppenkennung(g), 'aria-label': T('plus-test') + (g ? ': ' + g.name : '') });
  const teile = nachGruppen(d).map(({ gruppe: g, tests }) => {
    if (!eigene) return el('div', { klasse: 'stapel gruppenlos' }, tests.length ? karten(tests) : el('p', {}, T('tests-gehoeren-zu-einer')), el('div', {}, dazu(null)));
    const id = 'pgruppe-' + gruppenkennung(g);
    const s = gruppenstand(d, tests);
    const auf = (zustand.gruppen || {})[id] ?? (s.art !== 'gut' || tests.some((t) => t.eintrag_id === zustand.testAuf));
    return etappengruppe(id, gruppenname(g), s.text ? gruppenschild(s.text, s.art === 'gelb' ? 'gelb' : '') : null, auf, (x) => tun.gruppeUm(id, x), { laeuft: s.art === 'gelb' }, tests.length ? karten(tests) : el('p', { klasse: 'neben' }, T('gruppe-noch-leer')),
      el('div', { klasse: 'reihe eng' }, dazu(g), !g ? null : [el('div', { klasse: 'luecke' }), knopf(T('umbenennen'), () => tun.gruppeUmbenennen(g.gruppe_id), 'hoch', { id: 'gruppename-' + g.gruppe_id, 'aria-label': T('gruppe-umbenennen') + ': ' + g.name }), knopf(T('loeschen'), () => tun.gruppeLoeschen(g.gruppe_id), 'hoch', { id: 'gruppeweg-' + g.gruppe_id, 'aria-label': T('gruppe-loeschen') + ': ' + g.name })]));
  });
  return [titelreihe(d, T('tests'), zustand, tun, { satz: T('gruppen-satz') }), el('div', {}, knopf(T('plus-neue-gruppe'), () => tun.neueGruppe(), 'hoch', { id: 'gruppeneu' })), teile];
}
// Beides ist freiwillig. Die Etappe einer abgeschlossenen bleibt, wie sie ist.
function wohinfelder(d, id, zu, tun) {
  const z = zusatzMit(d, id);
  const offen = etappenwerte(d).filter(([w]) => !w || w === z.etappe_id || !zusatzMit(d, w).abgenommen_am);
  return el('div', { klasse: 'zweispaltig' }, mitName(T('gruppe-wort'), auswahlfeld('gruppenwahl', [['', T('ohne-gruppe')], ...pruefgruppen(d).map((g) => [g.gruppe_id, g.name])], z.gruppe_id, (w) => tun.setzeGruppe(id, w || null))),
    mitName(T('etappe-wort'), auswahlfeld('etappenwahl', offen, z.etappe_id, (w) => tun.setzePmEtappe(id, w || null), zu ? { disabled: true, title: zu } : {})));
}
// Bleibt stehen, bis eines gewählt oder die Prüfung mit etwas Vorhandenem verknüpft ist. Sperrt nichts.
function wasJetzt(d, e, zu, tun) {
  const id = e.eintrag_id;
  return el('section', { klasse: 'wasjetzt', id: 'wasjetzt-' + id, 'aria-label': T('was-passiert-jetzt') }, el('b', {}, T('was-passiert-jetzt')), el('p', {}, T('was-passiert-jetzt-satz')),
    el('div', { klasse: 'reihe eng' }, knopf(T('aufgabe-daraus-machen'), () => tun.testAlsAufgabe(id), 'weiter hoch', { id: 'alsaufgabe-' + id, 'aria-label': T('aufgabe-daraus-machen') + ': ' + N(e) }), knopf(T('aenderung-daraus-machen'), () => tun.testAlsAenderung(id), 'hoch', { id: 'alsaenderung-' + id, 'aria-label': T('aenderung-daraus-machen') + ': ' + N(e) }),
      zu ? null : knopf(T('mit-mangel-annehmen'), () => tun.setzeErgebnis(id, 'mit Mangel'), 'hoch', { id: 'mangel-' + id, 'aria-label': T('mit-mangel-annehmen-2', N(e)) })));
}

// ---------- Rechte Leiste ----------
function testrand(d, zustand, tun) {
  const wahl = zustand.ablage ? null : zustand.wahl.Tests;
  if (istPm(d)) return gruppenrand(d, zustand, tun, wahl);
  const etappen = etappenVon(d);
  const stand = (tests) => T('von-erledigt', tests.filter((t) => istErledigt(d, t.eintrag_id)).length, tests.length, tests.some((t) => ergebnisVon(d, t.eintrag_id) === 'nicht') ? T('nicht-alle-bestanden') : '');
  const lose = traegergruppen(d).flatMap((g) => g.tests);
  return randleiste(d, zustand, tun, [etappen.length ? leistentitel(T('etappen-gross')) : null, ...etappen.map((e) => etappenpunkt(d, e, stand(testsVon(d, e.eintrag_id)), () => tun.zeigeTests(e.eintrag_id))),
    lose.length ? randpunkt(TRAEGER, null, T('aenderungen-und-aufgaben'), '', false, () => tun.zeigeTests(TRAEGER), stand(lose)) : null,
    randpunkt('protokoll', null, T('testprotokoll'), '', wahl === 'protokoll', () => tun.waehleEintrag('protokoll'), T('alle-ergebnisse'))]);
}

// Aus einem gesperrten Testergebnis führt ein Knopf heraus: die Etappe wieder öffnen oder zu ihr gehen.
const ausweg = (d, etappe, tun) => (!etappe ? null : zusatzMit(d, etappe.eintrag_id).abgenommen_am ? [T('etappe-wieder-oeffnen'), () => tun.oeffneEtappeWieder(etappe.eintrag_id)] : [T('zur-etappe'), () => tun.zeigeEintrag(etappe.eintrag_id)]);

// ---------- Ein Test ----------

// Der erste offene Test der laufenden Etappe steht offen da, bis der Nutzer selbst einen auf- oder zuklappt.
export function offenerTest(d, zustand) {
  const gesucht = zustand.gesucht && eintragMit(d, zustand.gesucht);
  if (gesucht && gesucht.art === 'test') return gesucht.eintrag_id;
  if (zustand.testAuf !== undefined) return zustand.testAuf;
  const e = laufendeEtappe(d);
  const t = !e ? null : testkreis(d, e.eintrag_id).filter((id) => zusatzMit(d, id).gebaut_am).flatMap((id) => testsVon(d, id, DEIN_TEST)).find((x) => !ergebnisVon(d, x.eintrag_id));
  return t ? t.eintrag_id : null;
}

// Steht immer da. Ändern lässt sich daran nichts, dafür gibt es „Ändern“ am Ist-Zustand.
export function verlaufsfeld(d, e, zustand, tun, nurLesen = false) {
  const id = e.eintrag_id;
  const alles = !!zustand.verlauf[id];
  const v = verlaufsteile(d, id, alles);
  const schritt = el('input', { type: 'text', id: 'schritt-' + id, 'aria-label': T('schritt'), placeholder: T('was-hast-du-gemacht'), maxlength: 2000, autocomplete: 'off', 'data-halb': '', 'data-schritt': id });
  const ausBericht = d.RUNDE.some((r) => r.eingespielt_am && r.eingespielt_am === e.angelegt_am);
  const paar = (name, ...x) => el('div', { klasse: 'verlaufspaar' }, el('b', {}, name), el('div', {}, ...x));
  const kopf = (x, was) => el('p', {}, el('b', {}, was), ' · ' + langeZeit(x.getestet_am) + (x.gemeldet_von === 'KI' ? ' · ' + T('von-der-ki-gemeldet') : ''));
  const zeile = ({ x, nr, folge }) => {
    const nicht = x.ergebnis === 'nicht';
    const text = el('span', { klasse: 'fliess', 'data-notiz': x.ergebnis_id }, x.notiz || (nicht ? T('ohne-begruendung') : ''));
    return el('li', { klasse: x.ergebnis ? 'v-' + ergebnisart(x.ergebnis) : 'v-notiz', tabindex: '-1' }, el('span', { klasse: 'verlaufspunkt', 'aria-hidden': 'true' }, x.ergebnis ? ZEICHEN[ergebnisart(x.ergebnis)] : ''),
      el('div', { klasse: 'verlaufsinhalt' }, kopf(x, x.ergebnis ? T('versuch-ergebnis', nr, ERGEBNISWORT[x.ergebnis]) : T('notiz')), nicht ? paar(T('begruendung-wort'), text, testbildreihe(bilderZum(d, x.ergebnis_id), tun)) : x.notiz ? el('p', {}, text) : null,
        folge ? paar(T(folge.eintrag.art === 'aufgabe' ? 'aufgabe' : 'aenderung'), el('span', { klasse: 'reihe eng' }, el('span', {}, T('zeichen', N(folge.eintrag)) + ' · ' + folgewort(folge)), knopf(T('ansehen'), () => tun.zeigeAusTest(id, folge.eintrag.eintrag_id), '', { id: 'folge-' + x.ergebnis_id, 'aria-label': T('ansehen') + ': ' + N(folge.eintrag) }))) : null));
  };
  const da = v.zeilen.length > 0;
  return el('div', { klasse: 'verlauf' }, da ? el(istPm(d) && !nurLesen ? (pruefgruppen(d).length ? 'h3' : 'h2') : 'h4', { klasse: 'verlaufstitel' }, T('verlauf')) : null,
    da ? el('ol', { klasse: 'verlaufsliste', id: 'verlauf-' + id }, v.zeilen.map(zeile),
      v.frueher ? el('li', { klasse: 'v-frueher', tabindex: '-1' }, el('span', { klasse: 'verlaufspunkt', 'aria-hidden': 'true' }, String(v.frueher)), el('div', { klasse: 'verlaufsinhalt' }, el('p', {}, el('b', {}, frueherText(v))), el('div', {}, knopf(T('alle-zeigen'), () => tun.verlaufAlle(id), '', { id: 'verlaufalle-' + id, 'aria-label': T('alle-zeigen') + ': ' + frueherText(v) })))) : null) : null,
    e.angelegt_am ? el('p', { klasse: 'klein' }, tagUhr(e.angelegt_am) + ': ' + (ausBericht ? T('angelegt-aus-bericht') : T('test-angelegt'))) : null,
    nurLesen ? null : el('form', { klasse: 'reihe eng', novalidate: true, beiSubmit: (x) => { x.preventDefault(); if (schritt.value.trim()) tun.schrittDazu(id, schritt.value); else schritt.focus(); } }, schritt, el('button', { type: 'submit', klasse: 'knopf' }, T('schritt-hinzufuegen'))));
}

// Alles unter dem Titel eines Tests.
export function testinhalt(d, e, zustand, tun) {
  const id = e.eintrag_id;
  const z = zusatzMit(d, id);
  const erg = ergebnisVon(d, id);
  const etappe = eintragMit(d, z.etappe_id);
  const fertig = !!etappe && etappenStand(d, etappe) === 'Abgenommen';
  const zu = testGesperrt(d, id);
  const bearbeitet = zustand.bearbeitet === id && !fertig;
  const aend = aenderungZuTest(d, id);
  const ist = istErgebnis(d, id);
  const tippt = !zu && zustand.istOffen === id;
  const fragt = fragtWasJetzt(d, id);
  const sperre = zu && { grund: zu, ausweg: ausweg(d, etappe, tun) };
  const feld = (art, name, wert, platz, tu) => {
    if (!tu) return el('div', { klasse: 'hellfeld testfeld ' + art }, el('b', {}, name), el('div', { klasse: 'fliess' }, wert || el('span', { klasse: 'neben' }, T('noch-nicht-beschrieben-kurz'))));
    const t = el('textarea', { rows: 1, id: art, placeholder: platz, beiInput: () => { passeHoehe(t); tu(t.value); } });
    t.value = wert || '';
    return el('label', { klasse: 'hellfeld testfeld ' + art + ' schreibt' }, el('b', {}, name), t);
  };
  const setze = (a) => (bearbeitet ? (x) => tun.setzeFeld(id, a, x) : null);
  // Solange das Feld zu „Nicht bestanden“ offen ist, ist dieser Knopf gedrückt. Eingetragen ist noch nichts.
  const gilt = tippt ? 'nicht' : erg;
  const ergebnisknopf = (wort, kennung, text, name, farbe) => knopf((gilt === wort ? '✓ ' : '') + text, () => (wort === 'nicht' ? tun.nichtBestanden(id) : tun.setzeErgebnis(id, wort)), farbe + ' hoch' + (gilt === wort ? ' gedrueckt' : ''), { id: kennung + id, sperre, 'aria-pressed': String(gilt === wort), 'aria-label': name });
  const hinweis = !aend || erg !== 'nicht' ? '' : aend.verworfen ? T('verknuepft-verworfen') : aend.erledigt ? T('verknuepft-erledigt') : '';
  // Fällt nach der Abnahme noch etwas auf: neben den gesperrten Knöpfen führt dieser zu einer neuen Änderung oder zu der, die es schon gibt.
  const offeneDazu = aend && !aend.erledigt && !aend.verworfen;
  const spaetFehler = !fertig || (erg === 'nicht' && !aend) ? null : offeneDazu ? knopf(T('zur-aenderung'), () => tun.zeigeEintrag(aend.eintrag.eintrag_id), 'blau hoch', { ...fuehrtZu('eintrag', aend.eintrag.eintrag_id), id: 'zuraenderung-' + id, 'aria-label': T('zur-aenderung') + ': ' + N(aend.eintrag) }) : knopf(T('fehler-melden'), () => tun.fehlerMelden(id), 'blau hoch', { id: 'fehlermelden-' + id, 'aria-label': T('fehler-melden') + ': ' + N(e) });
  // Bei einem angenommenen Mangel stehen die beiden Knöpfe dazu schon darüber.
  return [erg === 'mit Mangel' && !zu && !tippt ? null : el('div', { klasse: 'reihe eng testergebnis' }, ergebnisknopf('bestanden', 'gut-', T('bestanden'), T('bestanden-2', N(e)), 'gruen'), ergebnisknopf('nicht', 'fehl-', T('nicht-bestanden'), T('nicht-bestanden-2', N(e)), 'rot'), zu ? null : knopf(T('spaeter'), () => tun.testSpaeter(id), 'hoch', { id: 'spaeter-' + id, 'aria-label': T('spaeter-2', N(e)) }), spaetFehler),
    tippt ? el('div', { klasse: 'hellfeld stapel eng istkasten' }, istEingabe(d, e, T('ist-das-ist-passiert'), zustand, tun, (text) => tun.setzeErgebnis(id, 'nicht', text))) : null,
    bearbeitet ? el('label', { klasse: 'feld' }, el('b', {}, T('name')), titelfeld(e, tun)) : null,
    feld('vorgehen', T('testablauf-das-machst-du'), z.vorgehen, T('beispiel-testablauf'), setze('vorgehen')), feld('erwartet', T('soll-das-muss-passieren'), sollVon(d, id), T('beispiel-soll'), setze('erwartet')),
    ist && !tippt ? feld('ist', T('ist-das-ist-passiert'), ist.notiz) : null, tippt ? null : letzteTestbilder(d, id, tun),
    ist && !tippt && !zu && offenesIst(d, id) ? [ist.gemeldet_von !== 'KI' && !String(ist.notiz || '').trim() ? el('p', { klasse: 'fehlertext', id: 'istpflicht-' + id }, T('ist-fehlt')) : null, el('div', {}, knopf(T(String(ist.notiz || '').trim() ? 'aendern-2' : 'ist-eintragen'), () => tun.istAuf(id, istAenderbar(d, id)), '', { id: 'ist-' + id, 'aria-label': T('ist-das-ist-passiert') + ': ' + T('aendern-2') }))] : null,
    bearbeitet ? knopfwahl(T('wer-testet'), [[DEIN_TEST, T('dein-test')], [TECHNIK, T('technik-die-ki')]], z.bereich, (w) => tun.setzeWahl(id, 'bereich', w)) : null,
    wartetAufKi(d, id) && !erg ? el('p', { klasse: 'neben' }, T('test-wartet-auf-ki')) : null,
    fragt && !tippt ? wasJetzt(d, e, zu, tun) : null,
    erg === 'nicht' && !fragt && (istPm(d) ? !zu : !aend || !zu) ? el('div', { klasse: 'reihe eng' }, aend || istPm(d) ? null : knopf(T('als-aenderung-aufnehmen'), () => tun.testAlsAenderung(id), '', { id: 'alsaenderung-' + id, 'aria-label': T('als-aenderung-aufnehmen-2', N(e)) }),
      zu || !kannMangelAnnehmen(d, id) ? null : [knopf(T('mit-mangel-annehmen'), () => tun.setzeErgebnis(id, 'mit Mangel'), '', { 'aria-label': T('mit-mangel-annehmen-2', N(e)) }), el('span', { klasse: 'neben' }, T('mit-mangel-heisst'))]) : null,
    istPm(d) ? wohinfelder(d, id, zu, tun) : null,
    verlaufsfeld(d, e, zustand, tun),
    testverknuepfung(d, e, zustand, tun, hinweis),
    ablageknoepfe(e, tun, { links: [verknuepftMit(d, id) ? null : verknuepfKnopf(e, tun)],
      bearbeiten: [bearbeitet, () => tun.bearbeite(bearbeitet ? null : id), 'bearbeiten-' + id, fertig && zu ? sperre : null] })];
}

const mangelknopf = (d) => (istPm(d) ? 'doch-nicht-bestanden' : 'doch-beheben-lassen');
// Ein angenommener Mangel bleibt immer zu sehen, auch zugeklappt.
function mangelteil(d, e, tun) {
  const id = e.eintrag_id;
  const { text } = mangelVon(d, id);
  return el('div', { klasse: 'testinhalt' }, mangelfeld(d, id), testGesperrt(d, id) ? null : el('div', { klasse: 'reihe eng' }, knopf(T(mangelknopf(d)), () => (text ? tun.setzeErgebnis(id, 'nicht', text) : tun.istAuf(id)), 'hoch', { id: 'beheben-' + id, 'aria-label': T(mangelknopf(d)) + ': ' + N(e) }), knopf(T('jetzt-bestanden'), () => tun.setzeErgebnis(id, 'bestanden'), 'hoch', { id: 'dochgut-' + id, 'aria-label': T('jetzt-bestanden') + ': ' + N(e) })));
}

export function testkarte(d, e, zustand, tun) {
  const id = e.eintrag_id;
  const auf = offenerTest(d, zustand) === id || zustand.bearbeitet === id;
  // Der Kopf zeigt, was gerade gedrückt ist. Die Gruppe wechselt erst nach „Speichern“.
  const art = auf && zustand.istOffen === id && !testGesperrt(d, id) ? 'fehl' : teststand(d, id);
  const zeile = testzeile(d, id);
  const ist = art === 'fehl' && !auf ? istErgebnis(d, id) : null;
  const etappe = eintragMit(d, zusatzMit(d, id).etappe_id);
  const klein = istPm(d) && etappe && etappe.ablage === 'aktiv' ? N(etappe) : null;
  const imPrompt = !!ist && !!etappe && testImPrompt(d, id);
  const zumPrompt = imPrompt && mitKiImTest(d) && !zusatzMit(d, etappe.eintrag_id).abgenommen_am;
  return el('article', { klasse: 'testkarte t-' + art + (zustand.gesucht === id ? ' gesucht' : ''), id: 'karte-' + id, 'aria-label': N(e) },
    el('button', { type: 'button', klasse: 'testkopf', id: 'testauf-' + id, 'aria-expanded': String(auf), beiClick: () => tun.testUm(auf ? null : id) }, el('span', { klasse: 'testkreis', 'aria-hidden': 'true' }, standzeichen(art)), el('span', { klasse: 'luecke testname' }, el('b', { 'data-name-von': id }, N(e)), zeile || klein ? el('span', { klasse: 'testzeile' }, zeile && zeile.rot ? el('b', {}, zeile.rot) : null, zeile ? zeile.rest : null, zeile && klein ? ' · ' : null, klein) : null), el('span', { klasse: 'testwort' }, teststandname(art)), el('span', { 'aria-hidden': 'true' }, auf ? '▲' : '▼')),
    art === 'mangel' ? mangelteil(d, e, tun) : null,
    auf ? el('div', { klasse: 'testinhalt' }, testinhalt(d, e, zustand, tun)) : zumPrompt ? el('div', { klasse: 'testinhalt fliess' }, el('p', {}, stehtImPrompt(d, etappe, zustand)), el('div', {}, promptknopf(tun, id))) : null);
}

// Erst was nicht geht, dann was fehlt, zuletzt was fertig ist
function nachErgebnis(d, tests, zustand, tun) {
  return STANDFOLGE.flatMap((art) => { const l = tests.filter((t) => teststand(d, t.eintrag_id) === art); return l.length ? [el('h3', { klasse: 'testart' }, teststandname(art)), ...l.map((t) => testkarte(d, t, zustand, tun))] : []; });
}

// ---------- Die KI testet ----------
function berichtErgebnis(d, etappeId, zustand, tun) {
  const raum = el('div', { klasse: 'stapel eng', id: 'berichtergebnis' });
  if (!zustand.roh2.bericht.trim()) { if (zustand.berichtLeer) raum.append(feldLeer()); return raum; }
  const { eigener, text } = ohneEigenenPrompt(zustand.roh2.bericht);
  if (eigener) { raum.append(eigenerPrompt()); return raum; }
  const b = deuteBericht(d, text, etappeId);
  if (!b.zeilen.length && istNurCode(text)) { raum.append(codeStattBericht()); return raum; }
  raum.append(b.zeilen.length ? el('b', {}, T('von-ergebnissen-lassen', b.zahl, b.zeilen.length)) : passtNicht(T('kein-ergebnis-erkannt-es'), fuerKi(zustand, 'test:' + etappeId, () => T('dein-testbericht-hat-nicht')), tun), ...b.hinweise.map((h) => el('p', { klasse: 'fehlertext' }, h)));
  if (b.zeilen.length) raum.append(el('div', { klasse: 'karte ergebnisliste' }, b.zeilen.map((z) => el('div', {}, el('b', { klasse: 'art ' + (z.wort === 'bestanden' ? 'gut' : z.wort === 'nicht bestanden' || z.unklar ? 'schlecht' : '') }, W(z.wort)), el('b', {}, z.nummer + (z.titel ? ' ' + z.titel : '')), el('span', { klasse: 'neben fliess' }, [W(z.grund), z.notiz].filter(Boolean).join('. '))))));
  return raum;
}

function berichtknopf(d, etappeId, zustand, tun) {
  const { eigener, text } = ohneEigenenPrompt(zustand.roh2.bericht);
  const b = !eigener && text.trim() ? deuteBericht(d, text, etappeId) : null;
  const zu = etappeGesperrt(d, etappeId);
  return knopf(T('einfuegen-und-weiter'), () => {
    const feld = document.getElementById('berichtroh');
    if (feld) zustand.roh2.bericht = feld.value;
    tun.pruefeBericht(etappeId);
  }, b && (b.zahl || b.gruende) ? 'blau hoch' : 'blau hoch', { id: 'berichtuebernehmen', sperre: zu ? { grund: zu, ausweg: ausweg(d, eintragMit(d, etappeId), tun) } : b && !b.zahl && !b.gruende && T('sperr-kein-ergebnis') });
}

function testuebergabe(d, etappeId, zustand, tun) {
  const feld = el('textarea', { id: 'berichtroh', klasse: 'rohtext', 'aria-label': T('testbericht-der-ki'), placeholder: T('hier-hineinklicken'), beiInput: () => { zustand.berichtLeer = false; tun.setzeRoh('bericht', feld.value); } });
  feld.value = zustand.roh2.bericht;
  const s = uebergabestand(zustand, 'test:' + etappeId);
  return uebergabe({ schluessel: 'test:' + etappeId, was: T('darin-stehen-der-auftrag-3'), start: 'Testauftrag.md', gib: (wie) => tun.gibAuftrag('test', wie), bekommst: T('zurueck-test'), haengAn: [T('haeng-letzte-fassung-an'), T('haeng-sie-mit-an-sonst')], nachher: s.ordner && !s.unter ? el('p', {}, el('b', {}, T('dazu-gehoert-die-ganze')), T('sag-deinem-agenten-wo-sie')) : null, gleichDanach: T('danach-hier-einfuegen'),
    danach: { inhalt: antwortkasten({ schluessel: 'test:' + etappeId, feld, ergebnis: berichtErgebnis(d, etappeId, zustand, tun), los: berichtknopf(d, etappeId, zustand, tun), waehle: (f) => tun.rohdatei('bericht', f) }, zustand, tun) } }, zustand, tun);
}

function zweituebergabe(d, zustand, tun) {
  const fertig = [el('p', {}, T('speichere-die-antwort-als'), el('b', {}, 'REVIEW.md'), T('neben-deiner-anwendung')), el('div', { klasse: 'reihe' }, knopf(T('zu-den-aenderungen'), () => tun.uebergabeFertig('zweitpruefung', 'Änderungen'), 'blau hoch', { id: 'zweitfertig' }))];
  return uebergabe({ schluessel: 'zweitpruefung', was: T('darin-stehen-der'), start: 'PRUEFAUFTRAG.md', gib: (wie) => tun.gibAuftrag('zweitpruefung', wie), neu: true, bekommst: T('zurueck-zweitpruefung'), haengAn: [T('haeng-letzte-fassung-an')], gleichDanach: T('danach-ergebnis-sichern'),
    nachher: uebergabestand(zustand, 'zweitpruefung').ordner ? el('p', {}, T('bei-einem-agenten-beginne')) : null,
    unten: [hauptprojektZeile(d, zustand.projekte, T('zur-zweitpruefung')), abgewaehltesGehtMit(d, zustand, tun, T('in-der-zweitpruefung'))], danach: { titel: T('danach-ergebnis-sichern'), inhalt: fertig } }, zustand, tun);
}

// Ganz oben: je Test eine Zeile, was am häufigsten durchgefallen ist, zuerst. Ein Klick öffnet den Test mit seinem Verlauf.
function testtafel(d, zustand, tun) {
  const u = testuebersicht(d);
  const nur = zustand.nurMehrfach && u.mehrfach > 0;
  const wahl = (an, name, id, setze) => el('button', { type: 'button', id, 'aria-pressed': String(an), beiClick: () => tun.nurMehrfach(setze) }, name);
  const feld = (name, klasse, ...x) => el('td', { klasse, 'data-name': name }, ...x);
  const farbe = { gut: 'gruen', fehl: 'rot', erneut: 'gelb', mangel: 'mangel', offen: 'neben' };
  const zeile = (z) => el('tr', {}, el('th', { scope: 'row' }, el('button', { type: 'button', klasse: 'uebersichtsname', id: 'uebersicht-' + z.id, beiClick: () => tun.zeigeEintrag(z.id) }, el('span', {}, el('b', {}, z.name), z.archiv ? [' ', el('span', { klasse: 'schild' }, T('archiv', ''))] : null), z.wo ? el('span', { klasse: 'neben' }, z.wo) : null)),
    feld(T('nicht-bestanden'), 'zahl' + (z.nicht ? ' rot' : ''), T('n-mal', z.nicht)), feld(T('versuche-wort'), '', String(z.versuche)), feld(T('stand-heute'), 'stand ' + farbe[z.stand], teststandname(z.stand)), feld(T('zuletzt-geprueft'), '', z.am ? langerTag(z.am) : '–'));
  return [el('p', { klasse: 'neben', id: 'protokollsumme' }, summensatz(u)), u.mehrfach ? el('div', { klasse: 'umschalter mehrfachwahl', role: 'group', 'aria-label': T('auswahl-tests') }, wahl(!nur, T('alle'), 'protokoll-alle', false), wahl(nur, T('mehrfach-nicht-n', u.mehrfach), 'protokoll-mehrfach', true)) : null,
    el('table', { klasse: 'testuebersicht' }, el('thead', {}, el('tr', {}, [T('test-wort'), T('nicht-bestanden'), T('versuche-wort'), T('stand-heute'), T('zuletzt-geprueft')].map((x) => el('th', { scope: 'col' }, x)))), el('tbody', {}, u.zeilen.filter((z) => !nur || z.nicht > 1).map(zeile))), el('h2', { klasse: 'testart' }, T('alle-ergebnisse-nach-datum'))];
}

// Jedes Ergebnis mit Datum, das neueste zuerst. Auch frühere Ergebnisse und Schritte bleiben stehen.
function protokoll(d, zustand, tun) {
  const zeilen = (tests) => tests.flatMap((t) => verlaufVon(d, t.eintrag_id).map((v) => ({ t, v }))).sort((a, b) => (a.v.getestet_am < b.v.getestet_am ? 1 : -1)).map(({ t, v }) => {
    const technik = zusatzMit(d, t.eintrag_id).bereich === TECHNIK;
    const mangel = v.ergebnis === 'mit Mangel' ? mangelVon(d, t.eintrag_id, v) : null;
    const klein = [mangel && v.notiz === mangel.text ? '' : v.notiz, technik ? (v.gemeldet_von === 'KI' ? T('technischer-test-ki') : T('technischer-test')) : v.gemeldet_von === 'KI' ? T('von-der-ki-gemeldet') : ''].filter(Boolean);
    const art = v.ergebnis ? ergebnisart(v.ergebnis) : '';
    return el('div', { klasse: 'protokollzeile' }, el('div', { klasse: 'luecke' }, el('b', {}, N(t)), mangel ? el('div', { klasse: 'fliess' }, el('b', {}, T('mangel-vorne')), ' ', mangel.text || T('ohne-beschreibung')) : null, klein.map((x) => el('div', { klasse: 'neben fliess' }, x))), gruppenschild(ZEICHEN[art] ? ZEICHEN[art] + ' ' + ERGEBNISWORT[v.ergebnis] : T('schritt'), { gut: 'gut', fehl: 'fehler', mangel: 'mangel' }[art] || ''), el('span', { klasse: 'neben' }, tagUhr(v.getestet_am)));
  });
  const gruppen = (istPm(d) ? nachGruppen(d).map(({ gruppe, tests }) => ({ id: 'pgruppe-' + gruppenkennung(gruppe), name: pruefgruppen(d).length ? gruppenname(gruppe) : T('tests'), schild: gruppenschild(gruppenstand(d, tests).text), tests, auf: true })) : [...reihenfolge(d).map((e) => ({ id: e.eintrag_id, name: etappenTitel(d, e), schild: teststandschild(d, e), tests: testsVon(d, e.eintrag_id), auf: true, laeuft: istDran(d, e) })), { id: TRAEGER, name: T('tests-zu-aenderungen-und'), schild: null, tests: traegergruppen(d).flatMap((g) => g.tests), auf: true }])
    .map((g) => ({ ...g, zeilen: zeilen(g.tests) })).filter((g) => g.zeilen.length);
  return gruppen.length ? gruppen.map((g) => etappengruppe('protokoll-' + g.id, g.name, g.schild, (zustand.gruppen || {})['protokoll-' + g.id] ?? g.auf, (x) => tun.gruppeUm('protokoll-' + g.id, x), { laeuft: g.laeuft }, g.zeilen)) : el('p', {}, T('noch-kein-ergebnis'));
}

// Die Etappe, die gerade dran ist. Im Schnellmodus sind es alle seine Etappen.
const istDran = (d, e) => etappenStand(d, e) === 'Läuft';
// Aufgeklappt steht die erste, in der noch etwas zu testen ist.
const zuerstAuf = (d) => { const e = naechsteEtappe(d); return e && testkreis(d, e.eintrag_id).length > 1 ? testkreis(d, e.eintrag_id).find((id) => faelligeTests(d, id).length) || e.eintrag_id : (e || {}).eintrag_id; };
// Die laufende Etappe steht oben, dann kommen die geplanten, die fertigen stehen unten.
function reihenfolge(d) {
  const alle = etappenVon(d);
  const fertig = (e) => !!zusatzMit(d, e.eintrag_id).abgenommen_am;
  return [...alle.filter((e) => istDran(d, e)), ...alle.filter((e) => !istDran(d, e) && !fertig(e)), ...alle.filter((e) => !istDran(d, e) && fertig(e))];
}
const zaehle = (d, tests) => { const wie = (w) => tests.filter((t) => ergebnisVon(d, t.eintrag_id) === w).length; const mangel = wie('mit Mangel'); return mangel ? T('n-von-n-mangel', wie('bestanden'), tests.length, mangel) : T('n-von-n-bestanden', wie('bestanden'), tests.length); };
function teststandschild(d, e) {
  const id = e.eintrag_id;
  const meine = testsVon(d, id, DEIN_TEST);
  const laeuft = istDran(d, e);
  if (zusatzMit(d, id).abgenommen_am) return gruppenschild('✓ ' + T('abgeschlossen'), 'gut');
  if (meine.length && (laeuft || zusatzMit(d, id).gebaut_am)) return gruppenschild(zaehle(d, meine), laeuft ? 'gelb' : '');
  if (istPm(d)) { const stand = pmEtappenstand(d, e); return gruppenschild(PM_STANDWORT(stand), stand === 'laeuft' ? 'gelb' : ''); }
  return laeuft && begonnen(d, id) ? gruppenschild(T('laeuft'), 'gelb') : gruppenschild(laeuft ? T('als-naechstes-dran') : T('kommt-danach'));
}

// Hat die KI zu einem dieser Tests ein Ergebnis gemeldet?
const vonKi = (d, l) => l.some((t) => d.TESTERGEBNIS.some((x) => x.test_id === t.eintrag_id && x.gemeldet_von === 'KI'));
// Zugeklappt: Wer sich nicht auskennt, muss hier nichts tun. Auf bleibt sie, wenn einer davon nicht bestanden ist.
function technikgruppe(d, id, zustand, tun) {
  const l = testsVon(d, id, TECHNIK);
  if (!l.length) return null;
  const offenHier = l.some((t) => t.eintrag_id === zustand.gesucht || t.eintrag_id === zustand.bearbeitet || t.eintrag_id === zustand.testAuf);
  const gebaut = !!zusatzMit(d, id).gebaut_am;
  // Hat noch keine KI berichtet, halten diese Tests die Abnahme auf. Dann stehen sie offen da und sagen, was zu tun ist.
  const haelt = gebaut && l.some((t) => haeltAuf(d, t.eintrag_id));
  const ohne = gebaut && l.some((t) => haeltAuf(d, t.eintrag_id) && !ergebnisVon(d, t.eintrag_id));
  const nicht = l.filter((t) => teststand(d, t.eintrag_id) === 'fehl');
  const alle = l.every((t) => istErledigt(d, t.eintrag_id));
  const satz = ohne ? T('technische-tests-offen') : nicht.length && mitKiImTest(d) ? '' : T('technische-tests-satz');
  const abgenommen = !!zusatzMit(d, id).abgenommen_am;
  const auf = (zustand.gruppen || {})['technik-' + id] ?? (!abgenommen && (nicht.length > 0 || offenHier || haelt));
  return etappengruppe('technik-' + id, T('technische-tests'), gruppenschild(zaehle(d, l), alle && l.some((t) => mangelVon(d, t.eintrag_id)) ? 'mangel' : alle ? 'gut' : nicht.length ? 'fehler' : ''), auf || (offenHier && zustand.gesucht), (x) => tun.gruppeUm('technik-' + id, x), { rang: 'h3' },
    satz ? el('p', {}, satz) : null, vonKi(d, l) ? kiHinweis() : null, l.map((t) => testkarte(d, t, zustand, tun)),
    abgenommen ? null : kiTor(d, 'test', T('von-einer-ki-testen-lassen'), tun, el('div', {}, knopf(T('technik-von-der-ki-testen'), () => tun.technikTesten(id), 'hoch', { id: 'start-test' }))));
}

function etappentests(d, e, zustand, tun) {
  const id = e.eintrag_id;
  const meine = testsVon(d, id, DEIN_TEST);
  const abgenommen = !!zusatzMit(d, id).abgenommen_am;
  const auf = (zustand.gruppen || {})['tests-' + id] ?? zuerstAuf(d) === id;
  return etappengruppe('tests-' + id, etappenTitel(d, e), teststandschild(d, e), auf, (x) => tun.gruppeUm('tests-' + id, x), { laeuft: istDran(d, e) }, ...(!auf ? [] : [
    testsVon(d, id).length ? null : el('p', {}, istPm(d) ? T('pm-noch-keine-tests') : T('noch-keine-tests-ergaenze')), nachErgebnis(d, meine, zustand, tun), technikgruppe(d, id, zustand, tun),
    abgenommen ? el('p', { klasse: 'neben' }, istPm(d) ? T('pm-etappe-zu-tests') : T('an-einer-abgenommenen')) : el('div', {}, knopf(T('plus-eigener-test'), () => tun.eigenerTest(id), 'hoch', { id: 'testdazu-' + id }))]));
}

export function ansichtTests(p, zustand, tun) {
  const d = p.daten;
  const runde = rundenansicht(d, 'Tests', zustand, tun);
  if (runde) return runde;
  const etappen = etappenVon(d);
  const lose = traegergruppen(d);
  const id = zustand.wahl.Tests;
  const e = etappen.find((x) => x.eintrag_id === id);
  const rahmen = (...y) => el('div', { klasse: 'zweiteilig' }, el('main', { klasse: 'mitte' }, ...y.flat(4)), testrand(d, zustand, tun));
  if (istPm(d) && id !== 'protokoll') return rahmen(gruppenansicht(d, zustand, tun));
  if (!etappen.length && !lose.length && !istPm(d)) return rahmen(titelreihe(d, T('tests'), zustand, tun, { satz: T('tests-gehoeren-zu-einer') }), el('div', {}, knopf(T('zum-plan'), () => tun.zeigeReiter('Plan'), 'blau hoch', { ...fuehrtZu('plan'), id: 'zumplan' })), el('p', {}, hilfelink(!bautKi(d) ? 'a-ohneki' : 'a-plan', null, tun)));
  if (id === 'protokoll') return rahmen(titelreihe(d, T('testprotokoll'), zustand, tun, { ohneFrage: true }), d.TESTERGEBNIS.length ? testtafel(d, zustand, tun) : null, protokoll(d, zustand, tun));
  const s = zustand.stufe.Tests;
  const ablauf = (titel, satz, ...x) => el('main', { klasse: 'mitte ablaufseite' }, el('div', { klasse: 'seitenkopf' }, el('h1', { id: 'listentitel', tabindex: '-1' }, titel), el('div', {}, knopf('← ' + T('zurueck'), () => tun.stufe2('Tests', null), 'gross', { id: 'stufezurueck' }))), el('p', { klasse: 'hellfeld' }, satz), ...x.flat(4));
  if (s === 'test' && e && testsVon(d, id, TECHNIK).length) return ablauf(T('technik-von-der-ki-testen'), T('uebernommen-werden-nur'), etappeGesperrt(d, id) ? el('p', { klasse: 'achtungzeile' }, T('diese-etappe-laeuft-nicht')) : null, kiTor(d, 'test', T('von-einer-ki-testen-lassen'), tun, testuebergabe(d, id, zustand, tun)));
  if (s === 'zweitpruefung') return ablauf(T('zweitpruefung-durch-eine'), [el('b', {}, beschildert(T('nimm-eine-andere-ki-oder'))), T('wer-gebaut-hat-uebersieht', '')], kiTor(d, 'test', T('zweitpruefung'), tun, zweituebergabe(d, zustand, tun)));
  const gruppen = zustand.gruppen || {};
  return rahmen(titelreihe(d, T('tests'), zustand, tun, { satz: T('nach-etappen-geordnet') }), reihenfolge(d).map((x) => etappentests(d, x, zustand, tun)),
    lose.length ? etappengruppe('tests-' + TRAEGER, T('tests-zu-aenderungen-und'), gruppenschild(zaehle(d, lose.flatMap((g) => g.tests))), gruppen['tests-' + TRAEGER] ?? (id === TRAEGER || !etappen.length), (x) => tun.gruppeUm('tests-' + TRAEGER, x), {}, el('p', { klasse: 'neben' }, istPm(d) ? T('pm-neue-tests') : T('neue-tests-legst-du-direkt')), lose.map((g) => [el('h3', { klasse: 'testart', 'data-name-von': g.eintraege[0].eintrag_id }, N(g.eintraege[0])), g.tests.map((t) => testkarte(d, t, zustand, tun))])) : null,
    !etappen.length || istPm(d) ? null : etappengruppe('zweitpruefung', T('zweitpruefung-fortgeschrittene'), null, !!gruppen.zweitpruefung, (x) => tun.gruppeUm('zweitpruefung', x), {}, el('p', {}, T('eine-andere-ki-sieht-sich')), kiTor(d, 'test', T('zweitpruefung'), tun, el('div', {}, knopf(T('zweitpruefung-starten'), () => tun.stufe2('Tests', 'zweitpruefung'), 'hoch', { id: 'start-zweitpruefung' })))));
}
export const frischTests = (p, zustand, tun) => [['.punkte', testrand(p.daten, zustand, tun)], ...(eintragMit(p.daten, zustand.wahl.Tests) ? [['#berichtergebnis', berichtErgebnis(p.daten, zustand.wahl.Tests, zustand, tun)], ['#berichtuebernehmen', berichtknopf(p.daten, zustand.wahl.Tests, zustand, tun)]] : [])];
