// „Diese Seite“ in der Hilfe: höchstens drei Sätze zum Stand, passende Anleitungen und häufige Probleme. Reine Logik.
import { T, W } from './sprache.mjs';
import { eintraegeVon, statusName } from './eintraege.mjs';
import { durchgangsstand } from './durchgang.mjs';
import { freigabe } from './gesamt.mjs';
import { etappenName, etappenStand, etappenVon, istFrei, naechsteEtappe, schnellEtappen } from './plan.mjs';
import { hatInhalt, istPm, vorgabenListe } from './projekt.mjs';
import { offenePunkte } from './weg.mjs';
import { artVon, reiterName } from './team.mjs';

// seite: Kennung der offenen Seite. daten: das offene Projekt oder null. projekte: wie viele Projekte die Startseite zeigt.
export function seitenhilfe(seite, daten, projekte = 0) {
  const ki = !daten || daten.PROJEKT[0].mit_ki !== false;
  const eigene = daten && istPm(daten) ? PMSEITEN : {};
  const x = eigene[seite] || SEITEN[seite] || eigene.Vorgaben || SEITEN.Vorgaben;
  const q = x(daten, ki, projekte);
  return { titel: q.titel, saetze: q.saetze, anleitungen: q.anleitungen.filter(Boolean), probleme: (q.probleme || []).filter(Boolean) };
}

const SEITEN = {
  Start: (d, ki, n) => (n ? { titel: T('startseite-und-heute'), saetze: [T('hier-oeffnest-du-deine'), T('klick-auf-eine'), T('eine-aufgabe-legst-du-im')], anleitungen: ['a-projekt', 'a-sichern', 'a-haupt', 'a-teil'], probleme: [T('wo-sind-meine-projekte-hin'), T('aufgaben-fehlen-auf-heute')] }
    : { titel: T('startseite'), saetze: [T('hier-legst-du-dein-erstes'), T('drueck-bei-neues-projekt'), T('danach-beschreibst-du-was')], anleitungen: ['a-projekt', 'a-sichern'], probleme: [T('wo-sind-meine-projekte-hin'), T('in-diesem-ordner-liegt')] }),
  Neu: () => ({ titel: T('neues-projekt'), saetze: [T('hier-gibst-du-deinem'), T('alles-andere-kannst-du'), T('nach-projekt-anlegen')], anleitungen: ['a-projekt', 'a-passwort', 'a-haupt', 'a-teil'], probleme: [T('der-ordner-laesst-sich'), T('es-wurde-kein-ordner')] }),
  Vorgaben: (d, ki) => {
    const offen = offenePunkte(d).length;
    const erster = !vorgabenListe(d).some((v) => hatInhalt(d, v.eintrag.eintrag_id));
    return { titel: T('vorgaben'), saetze: [T('hier-beschreibst-du-was'), erster ? T('fang-mit-dem-ziel-an-und') : offen ? T('geh-die-offenen-punkte') : T('alle-punkte-sind'),
      ki ? T('danach-laesst-du-sie-von') : T('danach-machst-du-deinen')], anleitungen: ['a-punkte', ki ? 'a-pruefen' : 'a-ohneki', { haupt: 'a-haupt', teil: 'a-teil' }[artVon(d)]], probleme: [T('nicht-angehaengt'), T('ein-eintrag-ist')] };
  },
  Pruefung: () => ({ titel: T('pruefen-lassen'), saetze: [T('hier-sucht-eine-ki-luecken'), T('hol-die-datei-gib-sie-der'), T('danach-entscheidest-du')], anleitungen: ['a-pruefen', 'a-durchgehen'], probleme: [T('die-schlusszeile-fehlt-2'), T('diese-antwort-gehoert-zu'), T('unklare-stellen-beim')] }),
  Durchgang: (d) => (durchgangsstand(d).offen ? { titel: T('antwort-durchgehen'), saetze: [T('hier-entscheidest-du-ueber'), T('ein-klick-genuegt-danach'), T('was-du-noch-nicht-weisst')], anleitungen: ['a-durchgehen'], probleme: [T('zu-dieser-datei-gibt-es')] }
    : { titel: T('antwort-durchgehen'), saetze: [T('gerade-wartet-kein'), etappenVon(d).length ? T('du-kannst-mit-deinem-plan') : T('als-naechstes-machst-du')], anleitungen: ['a-plan', 'a-pruefen'], probleme: [T('zu-dieser-datei-gibt-es')] }),
  Ausgabe: (d, ki) => (!ki ? { titel: T('gesamtausgabe-ohne-ki'), saetze: [T('hier-bekommst-du-alles-was'), freigabe(d).frei ? T('drueck-auf-als-download') : T('vorher-fehlt-noch-etwas-es')], anleitungen: ['a-ohneki', 'a-sichern'], probleme: [T('nicht-alle-anhaenge-sind')] }
    : freigabe(d).frei ? { titel: T('gesamtausgabe'), saetze: [T('hier-bekommt-die-ki-alles'), T('entscheide-ob-ein-ki-chat'), T('hat-die-ki-gebaut')], anleitungen: ['a-chat', 'a-agent', 'a-neuerchat'], probleme: [T('die-ki-sagt-der-text-sei'), T('der-zugriff-auf-ordner-ist'), T('nicht-alle-anhaenge-sind')] }
      : { titel: T('gesamtausgabe'), saetze: [T('hier-bekommt-die-ki'), T('vorher-fehlt-noch-etwas-es')], anleitungen: ['a-punkte', 'a-pruefen', 'a-plan'], probleme: [T('gesamtausgabe-laesst-sich')] }),
  'Entwürfe': (d, ki) => ({ titel: T('entwuerfe'), saetze: [T('hier-sammelst-du-bilder'), eintraegeVon(d, 'ansicht').length ? T('waehl-zu-jeder-seite-ein') : ki ? T('leg-ein-bild-ab-oder-lass') : T('leg-dein-erstes-bild-ab'), ki ? T('das-gewaehlte-bild-geht') : T('das-gewaehlte-bild-steht')], anleitungen: ['a-entwuerfe'], probleme: [T('das-laesst-sich-nicht-als'), T('eingefuegte-bilder-sind')] }),
  Plan: (d, ki) => {
    const n = etappenVon(d).length;
    const e = naechsteEtappe(d);
    if (!n) return ki ? { titel: T('der-plan'), saetze: [T('eine-ki-teilt-den-bau-in'), T('jede-etappe-kannst-du'), T('drueck-bei-plan')], anleitungen: ['a-plan', 'a-testen'], probleme: [T('es-erscheinen-keine-2')] }
      : { titel: T('der-plan'), saetze: [T('hier-teilst-du-den-bau-in'), T('leg-die-erste-mit-etappe'), T('jede-etappe-kannst-du')], anleitungen: ['a-ohneki', 'a-testen'] };
    if (!istFrei(d)) return { titel: T('der-plan'), saetze: [T('deine-etappen-stehen-sie'), T('lies-sie-durch-und-drueck'), T('danach-beginnt-die-erste')], anleitungen: [ki ? 'a-plan' : 'a-ohneki', 'a-testen'], probleme: [T('etappe-abnehmen-ist-grau')] };
    if (!e) return { titel: T('der-plan'), saetze: [T('alle-etappen-sind-2'), T('fehlt-noch-etwas-leg-eine')], anleitungen: ['a-aendern', 'a-sichern'] };
    const schnell = schnellEtappen(d).length;
    if (schnell) return { titel: T('der-plan'), saetze: [T('schnell-hilfe-1', schnell), T('schnell-hilfe-2'), T(etappenVon(d).filter((x) => etappenStand(d, x) !== 'Abgenommen').length > schnell ? 'schnell-hilfe-3' : 'danach-ist-alles')], anleitungen: ['a-testen', 'a-chat', 'a-agent'], probleme: [T('etappe-abnehmen-ist-grau'), T('eine-frage-kann-den-plan')] };
    return { titel: T('der-plan'), saetze: [T('gerade-laeuft', etappenName(d, e)), T('ist-sie-gebaut-und'), etappenVon(d).filter((x) => etappenStand(d, x) !== 'Abgenommen').length > 1 ? T('danach-beginnt-die') : T('danach-ist-alles')], anleitungen: ['a-testen', ki ? 'a-chat' : null, ki ? 'a-agent' : null], probleme: [T('etappe-abnehmen-ist-grau'), ki ? T('eine-frage-kann-den-plan') : null] };
  },
  Tests: (d, ki) => {
    if (!etappenVon(d).length) return { titel: T('tests'), saetze: [T('hier-haeltst-du-spaeter'), T('dafuer-braucht-es-zuerst-2')], anleitungen: [ki ? 'a-plan' : 'a-ohneki'], probleme: [ki ? T('es-erscheinen-keine-2') : null] };
    return { titel: T('tests'), saetze: [T('test-hilfe-1'), T('test-hilfe-2'), T('test-hilfe-3')], anleitungen: ['a-testen', 'a-aendern', 'a-abnehmen'], probleme: ki ? [T('die-ki-sagt-der-text-sei'), T('der-zugriff-auf-ordner-ist'), T('nicht-alle-anhaenge-sind')] : [T('etappe-abnehmen-ist-grau')] };
  },
  Ideen: () => ({ titel: T('ideen-2'), saetze: [T('hier-sammelst-du-was-dir'), T('schreib-die-idee-in-die'), T('gebaut-wird-sie-erst-wenn')], anleitungen: ['a-aendern'], probleme: [T('ein-eintrag-fehlt-in-der'), T('ein-eintrag-ist')] }),
  'Änderungen': (d, ki) => ({ titel: T('aenderungen-2'), saetze: [T('hier-steht-was-am-gebauten'), eintraegeVon(d, 'aenderung').some((e) => statusName(d, e) === 'Offen') ? T('fuell-wo-ist-soll-und-darf') : T('schreib-in-die-zeile-was'), ki ? T('danach-geht-es-als') : T('ist-sie-gemacht-setzt-du')], anleitungen: ['a-aendern'], probleme: [T('ein-eintrag-fehlt-in-der'), T('ein-eintrag-ist')] }),
  Aufgaben: (d, ki) => ({ titel: reiterName(d, 'Aufgaben'), saetze: [artVon(d) === 'haupt' ? T('wer-sich-kuemmert') : ki ? T('aufgaben-hilfe-ki') : T('hier-stehen-aufgaben-die'), T('schreib-eine-aufgabe-in'), T('mit-der-sonne-legst-du-sie')], anleitungen: ['a-aendern'], probleme: [T('ein-eintrag-fehlt-in-der'), T('aufgaben-fehlen-auf-heute')] }),
  // Ohne KI steht an dieser Stelle die Dokumentation.
  Bericht: (d, ki) => (ki ? { titel: T('bericht-zum-projektstand'), saetze: [T('pmh-bericht-1'), T('pmh-bericht-2'), T('pmh-bericht-3')], anleitungen: ['a-pmbericht'] } : (istPm(d) ? PMSEITEN : SEITEN).Ausgabe(d, ki)),
  Standabgeben: () => ({ titel: T('stand-fuers-hauptprojekt'), saetze: [T('sh-abgeben-1'), T('sh-abgeben-2'), T('sh-abgeben-3')], anleitungen: ['a-teil'] }),
  Geholt: (d) => (artVon(d) === 'haupt' ? { titel: T('von-teilprojekten-geholt'), saetze: [T('sh-geholt-1'), T('sh-geholt-2'), T('sh-geholt-haupt')], anleitungen: ['a-haupt'], probleme: [T('stand-nicht-eingelesen')] } : { titel: T('vom-hauptprojekt-geholt'), saetze: [T('sh-geholt-1'), T('sh-geholt-2'), T('sh-geholt-teil')], anleitungen: ['a-teil'], probleme: [T('abgabe-nicht-geholt')] }),
  Teilstaende: () => ({ titel: T('teilprojekte-seite'), saetze: [T('sh-staende-1'), T('sh-staende-2'), T('sh-staende-3')], anleitungen: ['a-haupt'], probleme: [T('stand-nicht-eingelesen'), T('abgabe-geht-nicht')] }),
  Projektverlauf: () => ({ titel: T('projektverlauf'), saetze: [T('hier-steht-was-wann'), T('das-cockpit-schreibt-von'), T('mit-wieder-oeffnen')], anleitungen: [], probleme: [T('du-suchst-eine-fruehere')] }),
  archiv: () => ({ titel: T('archiv-2'), saetze: [T('hier-liegt-was-du-gerade'), T('mit-zurueckholen-steht-es'), T('von-selbst-geloescht-wird')], anleitungen: [], probleme: [T('ein-eintrag-ist')] }),
  papierkorb: () => ({ titel: T('papierkorb'), saetze: [T('hier-liegt-geloeschtes'), T('mit-zurueckholen-steht-es'), T('anhaenge-bilder-skizzen')], anleitungen: [], probleme: [T('ein-eintrag-ist')] }),
};
// Bei „Projektmanagement“ heißt manches gleich und bedeutet etwas anderes, dazu kommen eigene Seiten.
const PMSEITEN = {
  Vorgaben: (d, ki) => ({ titel: T('vorgaben'), saetze: [T('pmh-vorgaben-1'), offenePunkte(d).length ? T('schreib-auf-was-du-weisst') : T('alle-punkte-sind'), ki ? T('pmh-vorgaben-ki') : T('pmh-vorgaben-3')], anleitungen: ['a-pmanlegen', ki && 'a-pmstand', 'a-pmplan'], probleme: [T('nicht-angehaengt'), T('ein-eintrag-ist')] }),
  Stand: () => ({ titel: T('stand-von-der-ki-holen'), saetze: [T('pmh-stand-1'), T('pmh-stand-2'), T('pmh-stand-3')], anleitungen: ['a-pmstand'], probleme: [T('das-ist-dein-prompt'), T('nichts-erkannt'), T('ki-fand-nichts'), T('antwort-bricht-ab')] }),
  Gefunden: () => ({ titel: T('gefundenes-durchgehen'), saetze: [T('pmh-gefunden-1'), T('pmh-gefunden-2'), T('pmh-gefunden-3')], anleitungen: ['a-pmstand'], probleme: [T('ki-fand-nichts')] }),
  Abgleich: () => ({ titel: T('neues-abgleichen'), saetze: [T('pmh-abgleich-1'), T('pmh-abgleich-2'), T('pmh-stand-3')], anleitungen: ['a-pmneues'], probleme: [T('das-ist-dein-prompt'), T('nichts-erkannt'), T('antwort-bricht-ab')] }),
  Unterschiede: () => ({ titel: T('neues-abgleichen'), saetze: [T('pmh-unterschiede-1'), T('pmh-gefunden-2'), T('pmh-unterschiede-3')], anleitungen: ['a-pmneues'], probleme: [T('ki-fand-nichts')] }),
  Planholen: () => ({ titel: T('plan-vorschlagen-lassen'), saetze: [T('pm-plan-ki-satz'), T('pmh-planholen-2'), T('pmh-planholen-3')], anleitungen: ['a-pmplan'], probleme: [T('das-ist-dein-prompt'), T('antwort-bricht-ab')] }),
  Kalender: () => ({ titel: T('kalenderdatei-einlesen'), saetze: [T('kreuz-an-was-dazugehoert'), T('gelesen-werden'), T('nicht-angekreuzt-kurz')], anleitungen: ['a-pmkalender'], probleme: [T('keine-kalenderdatei'), T('kalender-leer'), T('kalender-beschaedigt')] }),
  Termine: () => ({ titel: W('Termine'), saetze: [T('termine-satz'), T('pmh-termine-2'), T('pmh-termine-3')], anleitungen: ['a-pmtermin', 'a-pmkalender'], probleme: [T('keine-kalenderdatei'), T('kalender-leer'), T('ein-eintrag-ist')] }),
  Ergebnisse: () => ({ titel: T('ergebnisse-festhalten'), saetze: [T('pmh-ergebnisse-1'), T('pmh-ergebnisse-2'), T('pmh-ergebnisse-3')], anleitungen: ['a-pmtermin'], probleme: [T('ein-eintrag-ist')] }),
  Plan: (d, ki) => (etappenVon(d).length ? { titel: T('der-plan'), saetze: [T('pmh-plan-1'), T('pmh-plan-2'), ki ? T('pmh-plan-ki') : T('pmh-plan-3')], anleitungen: [ki && 'a-pmneues', 'a-pmtermin', 'a-pmabschluss'] } : { titel: T('der-plan'), saetze: [ki ? T('pm-plan-ki-satz') : T('pm-plan-selbst-satz'), T('pmh-plan-1')], anleitungen: ['a-pmplan'] }),
  Aufgaben: () => ({ titel: W('Aufgaben'), saetze: [T('wer-macht-was'), T('pmh-aufgaben-2'), T('pmh-aufgaben-3')], anleitungen: ['a-pmtermin'], probleme: [T('ein-eintrag-ist')] }),
  Tests: () => ({ titel: T('tests'), saetze: [T('pmh-tests-1'), T('pmh-tests-2')], anleitungen: ['a-abnehmen', 'a-pmtermin'], probleme: [T('ein-eintrag-ist')] }),
  Ideen: () => ({ titel: T('ideen-2'), saetze: [T('hier-sammelst-du-was-dir'), T('pmh-ideen-2')], anleitungen: ['a-pmtermin'], probleme: [T('ein-eintrag-ist')] }),
  'Änderungen': () => ({ titel: T('aenderungen-2'), saetze: [T('pmh-aenderungen-1'), T('pmh-aenderungen-2')], anleitungen: ['a-pmtermin'], probleme: [T('ein-eintrag-ist')] }),
  'Entwürfe': () => ({ titel: T('entwuerfe'), saetze: [T('pmh-entwuerfe-1'), T('pmh-entwuerfe-2')], anleitungen: [] }),
  Ausgabe: (d, ki) => (ki ? { titel: T('gesamtausgabe'), saetze: [T('pmh-ausgabe-ki-1'), T('pmh-ausgabe-ki-2')], anleitungen: ['a-pmbericht', 'a-pmabschluss'] } : { titel: W('Dokumentation'), saetze: [T('pmh-ausgabe-1'), T('pmh-ausgabe-2')], anleitungen: ['a-pmabschluss', 'a-sichern'] }),
  Abschluss: (d, ki) => ({ titel: T('projekt-abschliessen'), saetze: [T('pmh-abschluss-1'), ki ? T('pmh-abschluss-ki') : T('pmh-abschluss-2'), T('pmh-abschluss-3')], anleitungen: ['a-pmabschluss', ki && 'a-pmbericht'] }),
};
export const HILFESEITEN = Object.keys(SEITEN);
export const HILFESEITEN_PM = [...new Set([...HILFESEITEN.filter((x) => !['Pruefung', 'Durchgang'].includes(x)), ...Object.keys(PMSEITEN)])];
