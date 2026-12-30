// Ablaufschema: Felder [Spalte, Zeile, Titel, Erklärung] und Wege „Spalte,Zeile Seite > Spalte,Zeile Seite Wort“. Ohne Erklärung ist es eine Entscheidung.
// In dieser Form seit 0.17.1.
import { T, jeSprache } from './sprache.mjs';
export const ABLAUF = jeSprache(() => ({
  mit: {
    felder: [
      [0, 0, T('abl-projekt-anlegen'), T('abl-name-mit-ki-projektart')],
      [0, 1, T('abl-vorgaben-schreiben'), T('abl-12-punkte')],
      [1, 1, T('abl-vorgaben-pruefen-lassen'), T('abl-prompt-kopieren')],
      [2, 1, T('abl-vorgaben-pruefen'), T('abl-vorschlaege-und-fragen')],
      [0, 2, T('abl-vorschlaege-entscheiden'), T('abl-einer-nach-dem-anderen')],
      [1, 2, T('abl-antwort-einfuegen'), T('abl-danach-geht-es-von-selbst-weiter')],
      [0, 3, T('abl-entwuerfe-jetzt')],
      [1, 3, T('abl-entwuerfe-holen'), T('abl-prompt-kopieren')],
      [2, 3, T('abl-jede-seite-zeichnen'), T('abl-genau-ein-bild-je-seite')],
      [0, 4, T('abl-entwuerfe-bestaetigen'), T('abl-oder-aendern-lassen')],
      [1, 4, T('abl-bilder-einfuegen'), T('abl-jedes-bild-gehoert-zu-einer-seite')],
      [1, 5, T('abl-plan-holen'), T('abl-prompt-kopieren')],
      [2, 5, T('abl-plan-schreiben'), T('abl-etappen-und-fragen')],
      [0, 6, T('abl-passt-der-plan')],
      [1, 6, T('abl-plan-einfuegen'), T('abl-zuerst-die-fragen-beantworten')],
      [0, 7, T('abl-plan-freigeben'), T('abl-und-bauweise-waehlen')],
      [1, 7, T('abl-gesamtausgabe-holen'), T('abl-einmal-fuer-neuen-chat-oder-ordner')],
      [2, 7, T('abl-entwuerfe-da')],
      [0, 8, T('abl-vorschau-ansehen'), T('abl-passt-so-bau-jetzt')],
      [2, 8, T('abl-vorschau-zeigen'), T('abl-jede-seite-als-echte-ansicht')],
      [2, 9, T('abl-etappe-bauen'), T('abl-schnell-alle')],
      [0, 10, T('abl-bericht-durchgehen'), T('abl-du-entscheidest-was-anders-ist')],
      [1, 10, T('abl-bericht-einfuegen'), T('abl-nicht-die-anwendung')],
      [2, 10, T('abl-bericht-schreiben'), T('abl-dann-wartet-sie-auf-dich')],
      [0, 11, T('abl-selbst-testen'), T('abl-bestanden-nicht-bestanden-spaeter')],
      [0, 12, T('abl-alles-bestanden')],
      [1, 12, T('abl-alles-zurueckgeben'), T('abl-ein-prompt-vorher-noch-aenderbar')],
      [2, 12, T('abl-nachbessern'), T('abl-nur-was-in-der-rueckgabe-steht')],
      [0, 13, T('abl-etappe-abnehmen'), T('abl-schnell-abnehmen')],
      [0, 14, T('abl-wuensche-da')],
      [1, 14, T('abl-jetzt-pruefen-lassen'), T('abl-oder-erst-die-naechste-etappe')],
      [2, 14, T('abl-wuensche-pruefen'), T('abl-sie-baut-dabei-noch-nichts')],
      [0, 15, T('abl-wuensche-entscheiden'), T('abl-geplante-etappe-oder-eine-eigene')],
      [1, 15, T('abl-einschaetzung-einfuegen'), T('abl-zu-jedem-wunsch-eine-antwort')],
      [0, 16, T('abl-noch-eine-etappe')],
      [1, 16, T('abl-naechsten-prompt-holen'), T('abl-auch-fuer-verbesserungen')],
      [2, 16, T('abl-naechste-etappe-bauen'), T('abl-nur-diese-eine')],
      [0, 17, T('abl-projekt-abnehmen'), T('abl-einmal-richtig-benutzen-dann-fertig')],
    ],
    wege: ['0,0u>0,1o', '0,1r>1,1l', '1,1r>2,1l', '2,1u>1,2r', '1,2l>0,2r', '0,2u>0,3o', '0,3r>1,3l ja', '0,3l>1,5l nein', '1,3r>2,3l', '2,3u>1,4r', '1,4l>0,4r', '0,4u>1,5l', '1,5r>2,5l', '2,5u>1,6r', '1,6l>0,6r', '0,6l>1,5l nein', '0,6u>0,7o ja', '0,7r>1,7l', '1,7r>2,7l', '2,7u>2,8o nein', '2,7r>2,9r ja', '2,8l>0,8r', '0,8u>2,9l', '2,9u>2,10o', '2,10l>1,10r', '1,10l>0,10r', '0,10u>0,11o', '0,11u>0,12o', '0,12r>1,12l nein', '1,12r>2,12l', '2,12r>2,10r', '0,12u>0,13o ja', '0,13u>0,14o', '0,14r>1,14l ja', '0,14l>0,16l nein', '1,14r>2,14l', '2,14u>1,15r', '1,15l>0,15r', '0,15u>0,16o', '0,16r>1,16l ja', '1,16r>2,16l', '2,16r>2,10r', '0,16u>0,17o nein'],
  },
  ohne: {
    felder: [
      [0, 0, T('abl-projekt-anlegen'), T('abl-name-ohne-ki-projektart')],
      [0, 1, T('abl-vorgaben-schreiben'), T('abl-12-punkte')],
      [1, 1, T('abl-punkte-abhaken'), T('abl-eine-aenderung-hebt-den-haken-auf')],
      [0, 2, T('abl-entwuerfe-machen'), T('abl-skizze-bild-oder-vorbild')],
      [1, 2, T('abl-bilder-ablegen'), T('abl-je-seite-ein-gueltiges-bild')],
      [0, 3, T('abl-etappen-festlegen'), T('abl-mit-fertig-wenn-und-tests')],
      [0, 4, T('abl-passt-der-plan')],
      [0, 5, T('abl-plan-freigeben'), T('abl-danach-oeffnet-sich-etappe-1')],
      [0, 6, T('abl-etappe-umsetzen'), T('abl-nur-diese-eine')],
      [0, 7, T('abl-selbst-testen'), T('abl-bestanden-nicht-bestanden-spaeter')],
      [0, 8, T('abl-alles-bestanden')],
      [1, 8, T('abl-aenderung-eintragen'), T('abl-du-waehlst-selbst-die-etappe')],
      [0, 9, T('abl-etappe-abnehmen'), T('abl-offenes-bleibt-erhalten')],
      [0, 10, T('abl-noch-eine-etappe')],
      [1, 10, T('abl-ideen-und-wuensche-ansehen'), T('abl-was-kommt-in-die-naechste-etappe')],
      [0, 11, T('abl-projekt-abnehmen'), T('abl-einmal-richtig-benutzen-dann-fertig')],
      [1, 11, T('abl-dokumentation-holen'), T('abl-zum-uebergeben-und-ablegen')],
    ],
    wege: ['0,0u>0,1o', '0,1r>1,1l', '0,1u>0,2o', '0,2r>1,2l', '0,2u>0,3o', '0,3u>0,4o', '0,4r>0,3r nein', '0,4u>0,5o ja', '0,5u>0,6o', '0,6u>0,7o', '0,7u>0,8o', '0,8r>1,8l nein', '1,8o>0,6r', '0,8u>0,9o ja', '0,9u>0,10o', '0,10r>1,10l ja', '1,10r>0,6r', '0,10u>0,11o nein', '0,11r>1,11l'],
  },
  team: {
    felder: [
      [0, 0, T('abl-hauptprojekt-anlegen'), T('abl-eine-person-datei-zentral-ablegen')],
      [0, 1, T('abl-vorgaben-abstimmen'), T('abl-alle-gemeinsam')],
      [1, 1, T('abl-vorgaben-pruefen-lassen'), T('abl-aus-dem-hauptprojekt')],
      [2, 1, T('abl-aufteilung-vorschlagen'), T('abl-und-was-die-teile-voneinander-brauchen')],
      [0, 2, T('abl-passt-die-aufteilung')],
      [1, 2, T('abl-antwort-einfuegen'), T('abl-teile-daten-schnittstellen')],
      [0, 3, T('abl-aufteilung-freigeben'), T('abl-jeder-teil-bekommt-eine-person')],
      [1, 3, T('abl-gesamtausgabe-holen'), T('abl-nur-die-gemeinsame-grundlage')],
      [2, 3, T('abl-grundlage-bauen'), T('abl-noch-keine-teile')],
      [0, 4, T('abl-grundlage-testen'), T('abl-erst-danach-teilt-ihr-euch-auf')],
      [0, 5, T('abl-teilprojekt-anlegen'), T('abl-jede-person-mit-dem-hauptprojekt-verknuepft')],
      [1, 5, T('abl-gesamtausgabe-holen'), T('abl-das-hauptprojekt-liegt-bei')],
      [2, 5, T('abl-teil-bauen'), T('abl-etappe-fuer-etappe')],
      [0, 6, T('abl-teil-selbst-testen'), T('abl-jede-person-das-eigene')],
      [0, 7, T('abl-stand-abgeben'), T('abl-stand-vor-jedem-treffen')],
      [1, 7, T('abl-staende-einlesen'), T('abl-im-hauptprojekt')],
      [0, 8, T('abl-teil-weitergeben'), T('abl-an-eine-andere-person')],
      [1, 8, T('abl-zweitpruefung-holen'), T('abl-der-pruefauftrag-liegt-bei')],
      [2, 8, T('abl-gegenseitig-pruefen'), T('abl-aendert-nichts-schreibt-nur-auf')],
      [0, 9, T('abl-bestanden')],
      [0, 10, T('abl-zusammenfuehren'), T('abl-ein-teil-nach-dem-anderen')],
      [2, 10, T('abl-alle-teile-testen'), T('abl-konflikte-melden-nicht-still-loesen')],
      [0, 11, T('abl-gemeinsam-abnehmen'), T('abl-ein-echter-fall-durch-alle-teile')],
      [0, 12, T('abl-noch-ein-teil')],
      [0, 13, T('abl-projekt-abnehmen'), T('abl-dokumentation-und-uebergabe')],
    ],
    wege: ['0,0u>0,1o', '0,1r>1,1l', '1,1r>2,1l', '2,1u>1,2r', '1,2l>0,2r', '0,2l>0,1l nein', '0,2u>0,3o ja', '0,3r>1,3l', '1,3r>2,3l', '2,3u>0,4r', '0,4u>0,5o', '0,5r>1,5l', '1,5r>2,5l', '2,5u>0,6r', '0,6u>0,7o', '0,7r>1,7l', '0,7u>0,8o', '0,8r>1,8l', '1,8r>2,8l', '2,8u>0,9r', '0,9l>0,5l nein', '0,9u>0,10o ja', '0,10r>2,10l', '2,10u>0,11r', '0,11u>0,12o', '0,12l>0,5l ja', '0,12u>0,13o nein'],
  },
  pm: {
    felder: [
      [0, 0, T('abl-projekt-anlegen'), T('abl-pm-name-und-typ')],
      [0, 1, T('abl-pm-beschreiben'), T('abl-pm-so-viel-du-weisst')],
      [0, 2, T('abl-pm-unterlagen-da')],
      [1, 2, T('stand-von-der-ki-holen'), T('abl-prompt-kopieren')],
      [2, 2, T('abl-pm-unterlagen-lesen'), T('abl-pm-mit-quelle')],
      [0, 3, T('gefundenes-durchgehen'), T('abl-pm-jeden-fund')],
      [1, 3, T('abl-antwort-einfuegen'), T('abl-danach-geht-es-von-selbst-weiter')],
      [1, 4, T('abl-plan-holen'), T('abl-prompt-kopieren')],
      [2, 4, T('rand-plan-vorschlagen'), T('abl-pm-etappen-mit-zeitraum')],
      [0, 5, T('abl-passt-der-plan')],
      [1, 5, T('abl-plan-einfuegen'), T('abl-zuerst-die-fragen-beantworten')],
      [0, 6, T('abl-etappe-umsetzen'), T('abl-pm-aufgaben-abhaken')],
      [0, 7, T('ergebnisse-festhalten'), T('abl-pm-nach-jedem-termin')],
      [1, 7, T('neues-abgleichen'), T('abl-pm-mit-neuen-mails')],
      [2, 7, T('abl-pm-unterschiede-suchen'), T('abl-pm-neu-geaendert')],
      [0, 8, T('abl-pm-unterschiede-entscheiden'), T('abl-einer-nach-dem-anderen')],
      [1, 8, T('abl-antwort-einfuegen'), T('abl-danach-geht-es-von-selbst-weiter')],
      [0, 9, T('abl-pm-bericht-noetig')],
      [1, 9, T('bericht-erstellen'), T('abl-pm-zwischenbericht')],
      [2, 9, T('abl-bericht-schreiben'), T('abl-pm-fuer-andere')],
      [0, 10, T('etappe-abschliessen'), T('abl-pm-offenes-kommt-mit')],
      [1, 10, T('abl-pm-bericht-merken'), T('abl-pm-naechster-zeigt')],
      [0, 11, T('abl-noch-eine-etappe')],
      [0, 12, T('projekt-abschliessen'), T('abl-pm-ins-archiv')],
      [1, 12, T('abl-dokumentation-holen'), T('abl-zum-uebergeben-und-ablegen')],
    ],
    wege: ['0,0u>0,1o', '0,1u>0,2o', '0,2r>1,2l ja', '0,2l>1,4l nein', '1,2r>2,2l', '2,2u>1,3r', '1,3l>0,3r', '0,3u>1,4l', '1,4r>2,4l', '2,4u>1,5r', '1,5l>0,5r', '0,5l>1,4l nein', '0,5u>0,6o ja', '0,6u>0,7o', '0,7r>1,7l', '1,7r>2,7l', '2,7u>1,8r', '1,8l>0,8r', '0,8u>0,9o', '0,9r>1,9l ja', '1,9r>2,9l', '2,9u>1,10r', '1,10l>0,10r', '0,9u>0,10o nein', '0,10u>0,11o', '0,11l>0,6l ja', '0,11u>0,12o nein', '0,12r>1,12l'],
  },
  pmohne: {
    felder: [
      [0, 0, T('abl-projekt-anlegen'), T('abl-pm-name-und-typ')],
      [0, 1, T('abl-pm-beschreiben'), T('abl-pm-so-viel-du-weisst')],
      [0, 2, T('abl-etappen-festlegen'), T('abl-pm-jede-mit-zeitraum')],
      [0, 3, T('abl-pm-termine-eintragen'), T('abl-pm-unter-ihrer-etappe')],
      [1, 3, T('kalenderdatei-einlesen'), T('abl-pm-wenn-du-hast')],
      [0, 4, T('abl-etappe-umsetzen'), T('abl-pm-aufgaben-abhaken')],
      [0, 5, T('ergebnisse-festhalten'), T('abl-pm-nach-jedem-termin')],
      [0, 6, T('etappe-abschliessen'), T('abl-pm-offenes-kommt-mit')],
      [0, 7, T('abl-noch-eine-etappe')],
      [0, 8, T('projekt-abschliessen'), T('abl-pm-ins-archiv')],
      [1, 8, T('abl-dokumentation-holen'), T('abl-zum-uebergeben-und-ablegen')],
    ],
    wege: ['0,0u>0,1o', '0,1u>0,2o', '0,2u>0,3o', '1,3l>0,3r', '0,3u>0,4o', '0,4u>0,5o', '0,5u>0,6o', '0,6u>0,7o', '0,7l>0,4l ja', '0,7u>0,8o nein', '0,8r>1,8l'],
  },
}));

const [SPALTE, ZEILE, BREIT, HOCH, RAND] = [450, 136, 340, 96, 20];
const xVon = (c) => 100 + c * SPALTE;
const yVon = (z) => 212 + z * ZEILE;

// Rechnet die Lage aller Teile aus. Reine Zahlen, gezeichnet wird anderswo.
export function ablaufLage({ felder, wege }) {
  const ende = (q) => {
    const [, c, z, seite] = q.match(/(\d+),(\d+)([ourl])/);
    const [x, y] = [xVon(Number(c)), yVon(Number(z))];
    return { seite, p: { o: [x + BREIT / 2, y], u: [x + BREIT / 2, y + HOCH], l: [x, y + HOCH / 2], r: [x + BREIT, y + HOCH / 2] }[seite] };
  };
  const quer = (s) => s === 'l' || s === 'r';
  const linien = [];
  const spitzen = [];
  const worte = [];
  for (const g of wege) {
    const [weg, wort] = g.split(' ');
    const [a, b] = weg.split('>').map(ende);
    let punkte = [a.p, [a.p[0], b.p[1]], b.p];
    if (quer(a.seite) && a.seite === b.seite) { const rand = a.p[0] + (a.seite === 'l' ? -RAND : RAND); punkte = [a.p, [rand, a.p[1]], [rand, b.p[1]], b.p]; } else if (quer(a.seite) || a.p[0] === b.p[0]) punkte = [a.p, b.p];
    linien.push('M' + punkte.map((q) => q.join(' ')).join('L'));
    const v = { o: [[-4, -8], [4, -8]], u: [[-4, 8], [4, 8]], l: [[-8, -4], [-8, 4]], r: [[8, -4], [8, 4]] }[b.seite];
    spitzen.push('M' + b.p.join(' ') + v.map((q) => 'L' + (b.p[0] + q[0]) + ' ' + (b.p[1] + q[1])).join('') + 'Z');
    const [x, y] = a.p;
    if (wort) worte.push({ wort: wort === 'ja' ? T('schema-ja') : T('schema-nein'), ...(a.seite === 'u' ? { x: x + 31, y: y + 22 } : a.seite === 'l' ? { x: x + 3, y: y + 28 } : b.seite === 'r' ? { x: x + 1, y: y - 20 } : { x: x + 33, y: y - 14 }) });
  }
  const spalten = Math.max(...felder.map((f) => f[0])) + 1;
  return { linien, spitzen, worte, spalten, hoehe: yVon(Math.max(...felder.map((f) => f[1]))) + HOCH + 80, breite: 90 + spalten * SPALTE,
    felder: felder.map(([spalte, zeile, titel, info]) => ({ spalte, titel, info: info || '', x: xVon(spalte), y: yVon(zeile), breite: BREIT, hoehe: HOCH, frage: !info })) };
}
