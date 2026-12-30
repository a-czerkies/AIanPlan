// Ordner für einzelne Aufträge an eine KI: Entwürfe, Plan, Test und Zweitprüfung. Dazu PLAN.md, TESTS.md und ENTSCHEIDUNGEN.md.
import { ST, N, T, W, alsTyp } from './sprache.mjs';
import { eintraegeVon, eintragMit, frageGilt, statusName, zusatzMit } from './eintraege.mjs';
import { ERGEBNISWORT, TECHNIK, bestandenName, ergebnisVon, ersetztDurch, etappenName, etappenStand, etappenVon, gewaehlteVariante, gewaehlterWeg, istFrei, maengelText, ohneMangel, schnellEtappen, schritteVon, sollVon, testnummern, testsVon, verlaufVon, wegeVon } from './plan.mjs';
import { tagMitJahr, kurzerTag } from './ideen.mjs';
import { istPm, textVon } from './projekt.mjs';

const zeile = (x) => String(x ?? '').replace(/\s+/g, ' ').trim();
const tagLang = (zeit) => tagMitJahr(new Date(zeit));

// Schon gebaut, aber noch nicht an der Reihe: Sonst baut die KI sie ein zweites Mal.
const etappenWortFuerKi = (daten, e) => { if (schnellEtappen(daten).includes(e)) return T(zusatzMit(daten, e.eintrag_id).gebaut_am ? 'gebaut-bereit' : 'schnell-noch-nicht-fertig'); const s = etappenStand(daten, e); return s === 'Gesperrt' && zusatzMit(daten, e.eintrag_id).gebaut_am ? T('gebaut-bereit') : W(s); };

export function planText(daten, kopf, abschnitt, bauen = false) {
  const etappen = etappenVon(daten);
  const nr = testnummern(daten);
  return T('plan-2', kopf, istFrei(daten) ? T(schnellEtappen(daten).length ? 'schnell-freigegeben-am' : 'freigegeben-am-gebaut-wird', tagLang(daten.PROJEKT[0].plan_frei_am)) : T('noch-nicht-freigegeben-vor'), etappen.map((e) => {
      const z = zusatzMit(daten, e.eintrag_id);
      const alleTests = testsVon(daten, e.eintrag_id);
      const tests = ohneMangel(daten, alleTests);
      return T('etappe-stand', zeile(etappenName(daten, e)), etappenWortFuerKi(daten, e), z.abgenommen_am ? T('am', tagLang(z.abgenommen_am)) : '', [z.inhalt ? T('inhalt-2', abschnitt(z.inhalt)) : '', T('fertig-wenn-4', z.fertig_wenn ? abschnitt(z.fertig_wenn) : T(bauen ? 'noch-nicht-festgelegt-frag-bauen' : 'noch-nicht-festgelegt-frag')),
        T('schritte-2', schritteVon(daten, e.eintrag_id).map((s) => '- [' + (s.an ? 'x' : ' ') + '] ' + s.name).join('\n')), tests.length ? T('tests-5', tests.map((t) => '- ' + nr.get(t.eintrag_id) + ' ' + zeile(bestandenName(daten, t.eintrag_id)) + ' (' + bereichName(zusatzMit(daten, t.eintrag_id).bereich) + ')').join('\n')) : '', maengelText(daten, alleTests)].filter(Boolean).join('\n\n'));
    }).join(''));
}

export const bereichName = (b) => (b === TECHNIK ? T('technik') : T('dein-test'));
export const verlaufszeile = (x) => kurzerTag(x.getestet_am) + ' ' + (x.ergebnis ? ERGEBNISWORT[x.ergebnis].toLowerCase() : T('schritt')) + (x.notiz ? (x.ergebnis ? ', ' : ': ') + zeile(x.notiz) : '') + (x.gemeldet_von === 'KI' ? T('von-der-ki-gemeldet-2') : '');

// Nur Änderungen. Aus den Aufgaben erfährt die KI nichts.
const traegerHinweis = (daten, z) => { const e = z.etappe_id && z.traeger_id && eintragMit(daten, z.traeger_id); return e && e.art === 'aenderung' && e.ablage !== 'papierkorb' ? T('gehoert-auch-zu', W('Änderung'), N(e)) : ''; };

const mitMaengeln = (daten, tests) => { const x = maengelText(daten, tests); return x ? '\n\n' + x + '\n' : ''; };
// zuAenderungen: [{ eintrag, tests }]
export const testsText = (daten, kopf, zuAenderungen = []) => alsTyp(istPm(daten), () => baueTests(daten, kopf, zuAenderungen));
function baueTests(daten, kopf, zuAenderungen) {
  const nr = testnummern(daten);
  const zelle = (x) => zeile(x).replace(/\|/g, '\\|');
  const tabelle = (tests) => T('nr-bereich-test-so', tests.map((t) => {
      const z = zusatzMit(daten, t.eintrag_id);
      return '| ' + [nr.get(t.eintrag_id), bereichName(z.bereich), bestandenName(daten, t.eintrag_id) + traegerHinweis(daten, z), z.vorgehen, sollVon(daten, t.eintrag_id), ERGEBNISWORT[ergebnisVon(daten, t.eintrag_id)] || T('noch-offen-3')].map(zelle).concat(verlaufVon(daten, t.eintrag_id).map((x) => zelle(verlaufszeile(x))).join('<br>') || '–').join(' | ') + ' |';
  }).join('\n'));
  return T('tests-6', kopf, etappenVon(daten).map((e) => {
    const tests = testsVon(daten, e.eintrag_id);
    return T('etappe-stand-2', zeile(etappenName(daten, e)), etappenWortFuerKi(daten, e), (tests.length ? tabelle(tests) : T('noch-keine-tests')) + mitMaengeln(daten, tests));
  }).join(''), zuAenderungen.length ? T('tests-zu-aenderungen', zuAenderungen.map((x) => T('stand', zeile(N(x.eintrag)), ST(statusName(daten, x.eintrag)), tabelle(x.tests) + mitMaengeln(daten, x.tests))).join('')) : '');
}

export function entscheidungText(daten, e, abschnitt) {
  const z = zusatzMit(daten, e.eintrag_id);
  const weg = gewaehlterWeg(daten, e.eintrag_id);
  const neu = ersetztDurch(daten, e.eintrag_id);
  const wege = wegeVon(daten, e.eintrag_id);
  return [T('stand-2', ST(statusName(daten, e)), z.entschieden_am ? T('entschieden-am', tagLang(z.entschieden_am)) : ''), weg ? T('entschieden', abschnitt(weg.text)) : '', z.grund ? '**' + (weg ? T('grund') : T('worum-es-geht')) + ':** ' + abschnitt(z.grund) : '',
    weg && wege.length > 1 ? T('verworfen', wege.filter((w) => w !== weg).map((w) => zeile(w.text) + (w.verworfen_weil ? ' (' + zeile(w.verworfen_weil) + ')' : '')).join('; ')) : '', !weg && wege.length ? T('moegliche-wege', wege.map((w) => '- ' + zeile(w.text) + (w.empfohlen ? T('empfehlung') : '')).join('\n')) : '',
    neu ? T('ersetzt-am', tagLang(neu.am), neu.weg ? T('durch-2', zeile(neu.weg.text)) : T('die-frage-ist-wieder-offen-2')) : ''].filter(Boolean).join('\n\n');
}

// Beantwortete Fragen der KI, aus Prüfung und Plan
export const beantwortete = (daten) => daten.RUECKFRAGE.filter((f) => f.erledigt_am && f.antwort && frageGilt(daten, f.rueckfrage_id));
export const antwortText = (f, abschnitt) => T('stand-entschieden-am', tagLang(f.erledigt_am), abschnitt(f.antwort));
// Entscheidungen, die der Nutzer im Projektverlauf selbst festgehalten hat, die älteste zuerst
export const selbstEntschieden = (daten) => daten.VERLAUF.filter((v) => v.selbst && v.art === 'Entschieden').sort((a, b) => (a.zeit < b.zeit ? -1 : a.zeit > b.zeit ? 1 : 0));
export const selbstText = (v, abschnitt) => T('selbst-entschieden', tagLang(v.zeit), v.wer ? T('selbst-von', zeile(v.wer)) : '', v.grund ? T('selbst-grund', abschnitt(v.grund)) : '');
// Beim Bauen fragt die KI nicht mehr nach. Bei jeder offenen Frage steht deshalb, was sie nehmen soll.
export const empfehlungZu = (f) => (f.empfehlung && !f.nur_nutzer ? T('empfehlung-zur-frage', zeile(f.empfehlung)) : T('keine-empfehlung-zur-frage'));
export function empfehlungZuEntscheidung(daten, e) { const w = wegeVon(daten, e.eintrag_id).find((x) => x.empfohlen); return empfehlungZu({ empfehlung: w ? w.text : '' }); }
const planfragen = (daten) => daten.RUECKFRAGE.filter((f) => !f.erledigt_am && f.herkunft === 'plan');
export const hatEntscheidungen = (daten) => eintraegeVon(daten, 'entscheidung').length + beantwortete(daten).length + planfragen(daten).length + selbstEntschieden(daten).length > 0;

export function entscheidungenText(daten, kopf, abschnitt, bauen = false) {
  const dazu = { Offen: planfragen(daten).map((f) => [f.text, bauen ? T('stand-offen-nicht-bauen', f.antwort ? T('bisher-galt-2', abschnitt(f.antwort)) : '', empfehlungZu(f)) : T('stand-offen-nicht', f.antwort ? T('bisher-galt-2', abschnitt(f.antwort)) : '')]), Entschieden: [...beantwortete(daten).map((f) => [f.text, antwortText(f, abschnitt)]), ...selbstEntschieden(daten).map((v) => [v.titel, selbstText(v, abschnitt)])] };
  const gruppe = (name, text) => { const l = eintraegeVon(daten, 'entscheidung').filter((e) => statusName(daten, e) === name).map((e) => [N(e), entscheidungText(daten, e, abschnitt) + (bauen && name === 'Offen' ? '\n\n' + empfehlungZuEntscheidung(daten, e) : '')]).concat(dazu[name] || []); return l.length ? '\n# ' + W(name) + '\n\n' + text + '\n' + l.map(([t, x]) => '\n## ' + zeile(t) + '\n\n' + x + '\n').join('') : ''; };
  return T('entscheidungen-2', kopf, gruppe('Offen', T(bauen ? 'noch-nicht-entschieden-bauen' : 'noch-nicht-entschieden')), gruppe('Entschieden', T('daran-haeltst-du-dich')), gruppe('Ersetzt', T('gilt-nicht-mehr-bleibt')));
}

export const testliste = (daten, etappeId) => { const nr = testnummern(daten); const alle = testsVon(daten, etappeId, TECHNIK); return ohneMangel(daten, alle).map((t) => { const z = zusatzMit(daten, t.eintrag_id); return T('so-erwartet', nr.get(t.eintrag_id), zeile(t.titel), zeile(z.vorgehen || T('nicht-beschrieben')), zeile(z.erwartet || T('nicht-beschrieben'))); }).join('\n') + mitMaengeln(daten, alle); };
// Dasselbe mit dem letzten Ergebnis, für die Tests einer Änderung
export const testlisteZu = (daten, tests) => { const nr = testnummern(daten); return ohneMangel(daten, tests).map((t) => { const z = zusatzMit(daten, t.eintrag_id); return T('so-erwartet-ergebnis', nr.get(t.eintrag_id), zeile(bestandenName(daten, t.eintrag_id)), bereichName(z.bereich), zeile(z.vorgehen || T('nicht-beschrieben')), zeile(sollVon(daten, t.eintrag_id) || T('nicht-beschrieben')), ERGEBNISWORT[ergebnisVon(daten, t.eintrag_id)] || T('noch-offen-klein')); }).join('\n') + mitMaengeln(daten, tests); };

// Bestätigte Entwürfe mit dem, was daran gefällt. nameVon(anhang_id) liefert den Dateinamen im Paket.
// ausChat(variante): Die KI hat das Bild in diesem Chat selbst gezeichnet, dann genügt der Name der Seite.
export function entwurfsText(daten, nameVon, abschnitt, ausChat = () => false) {
  const l = eintraegeVon(daten, 'ansicht').map((e) => ({ e, v: gewaehlteVariante(daten, e.eintrag_id) })).filter((x) => x.v);
  return l.map(({ e, v }) => '### ' + zeile(N(e)) + '\n\n' + [T('genau-so-bauen'), ausChat(v) ? T('bild-aus-diesem-chat') : nameVon(v.anhang_id) ? T('bild-3', nameVon(v.anhang_id)) : T('das-bild-fehlt'), v.vorteil ? T('gut-3', zeile(v.vorteil)) : '', v.nachteil ? T('schlecht-2', zeile(v.nachteil)) : '', textVon(daten, e.eintrag_id) ? T('das-gefaellt-daran', abschnitt(textVon(daten, e.eintrag_id))) : ''].filter(Boolean).join('\n\n')).join('\n\n');
}
