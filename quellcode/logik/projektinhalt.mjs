// Was im Fenster und im Browserspeicher zu einem Projekt gehört. „Jetzt sperren“ leert genau das.
// Jedes Feld von zustand und uebergabe steht hier: entweder beim Inhalt, mit seinem leeren Wert, oder bei den harmlosen.
// Ein neues Feld, das hier fehlt, lässt einen Test fehlschlagen.
const leereUebergabe = () => ({ ort: null, arten: {} });

export const PROJEKTINHALT = {
  // Eingefügte Antworten, halb Getipptes und Bilder, die noch nicht übernommen sind
  roh: () => '', roh2: () => ({ plan: '', bericht: '', runde: '', formulierung: '', pm: '' }), zuordnung: () => ({}), halbeAntworten: () => new Map(), meldungstext: () => ({}), istbilder: () => ({}), formular: () => null, formuliere: () => null, ohneRest: () => null, neueBilder: () => [], fassung: () => null, code: () => null,
  // Was zuletzt gebaut, geholt oder gesucht wurde
  mitgabe: () => null, nichtKopiert: () => null, veraltet: () => null, umstieg: () => null, standGespeichert: () => null, geholt: () => null, abgegeben: () => null, tauschordner: () => null, tauschorte: () => null, nachsehen: () => null, uebergabe: leereUebergabe, uebergabeOffen: () => null, seiten: () => '', listensuche: () => null, pmseite: () => null, gesucht: () => null, verlauf: () => ({}),
  // Der letzte Schritt mit seinem Wortlaut
  grade: () => null, zurueckgenommen: () => null, zuletzt: () => null, testlauf: () => null, kaertchen: () => null, uebernehmen: () => null, verknuepfe: () => null, neu: () => null, testNeu: () => null, auswahl: () => '', version: () => '', verlaufssuche: () => '',
};

// Nur Ansichten, Einstellungen und Kennungen, aus denen sich nichts lesen lässt. projekte ist die Liste der Startseite: Ein gesperrtes Projekt steht dort ohne Inhalt. favoriten nennt davon Kennung und Name, mehr nicht. neuHalb gehört zu einem Projekt, das es noch nicht gibt.
export const HARMLOS = ['istAendern', 'kopie', 'nurMehrfach', 'standAuf', 'hauptzu', 'aeltereVersion', 'erinnern', 'berichtseite', 'pmfehler', 'pmfilter', 'pmDanach', 'ergebnisart', 'zurueckZumBauen', 'abgewaehlt', 'ablage', 'ablaufOffen', 'abschlussInfo', 'abschlussSeit', 'aendern', 'anhangOffen', 'ansicht', 'archivOffen', 'archivfilter', 'auswahlOffen', 'bearbeitet', 'berichtLeer', 'beschaeftigt', 'betriebssystem', 'bleibt', 'daneben', 'dazuOffen', 'durchEinzeln', 'durchSelbst', 'filter', 'filterAuf', 'favoriten', 'favoritenAlle', 'favoritenWeg', 'fragenOffen', 'fuehrung', 'gangGewuenscht', 'gruppen', 'hilfeOffen', 'istOffen', 'kachelfolge', 'kannOrdner', 'kannSpeichern', 'kiblase', 'mehrFelder', 'mehrHolen', 'mehrfilter', 'meldungAuf', 'namensfeld', 'neuHalb', 'nichtsDa', 'ohneSicherung', 'ortVerstanden', 'planAuf', 'prioOffen', 'projekte', 'punkt', 'reiter', 'rundeLeer', 'seite', 'seitenwahl', 'sortierung', 'stufe', 'suchgruppen', 'technikAuf', 'teil', 'testAuf', 'testrueck', 'verlaufsfilter', 'vomBauen', 'wahl', 'wunschKommt', 'zuordnen'];

// Alle Felder für eingefügte Antworten. Merken, Zurückholen und die Warnung beim Schließen gehen diese Liste durch, damit kein späteres Feld fehlt.
export const ROHFELDER = Object.keys(PROJEKTINHALT.roh2());

export const leererInhalt = () => Object.fromEntries(Object.entries(PROJEKTINHALT).map(([k, leer]) => [k, leer()]));

// Die Übergabe steht auch im Browserspeicher. Bei Passwortschutz fehlt dort alles, was Namen oder Wortlaut enthält.
export const UEBERGABE_INHALT = {
  agent: () => undefined, eingang: () => undefined, planung: () => undefined,
  chat: (c) => (c ? { ...c, hat: {} } : c),
  bildwunsch: (b) => Object.fromEntries(Object.entries(b || {}).map(([k, w]) => [k, { ...w, text: '' }])),
};
export const UEBERGABE_HARMLOS = ['ort', 'arten', 'bestaetigt', 'zuletzt', 'sprache', 'ordnersprache', 'bauchat', 'neuStart'];
// Zu jeder einzelnen Ausgabe
export const AUSGABE_INHALT = { dateien: () => [], dazu: () => [], vorab: (v) => (v ? { ...v, zip: '' } : undefined), ordner: () => '', unter: () => '' };
export const AUSGABE_HARMLOS = ['nr', 'wann', 'runde', 'dazuZahl', 'dazuGeholt', 'dazuGespeichert', 'entwuerfe', 'imOrdner', 'imEingang', 'planung', 'gespeichert', 'inhalt', 'ganz', 'sprache', 'zip', 'chatzip', 'agent', 'kopiert', 'abdruck', 'version', 'vorher', 'export', 'ersterChat', 'neuerChat', 'neuStart', 'nachfordern'];

const ohneInhalt = (x, liste) => ({ ...x, ...Object.fromEntries(Object.entries(liste).filter(([k]) => k in x).map(([k, leer]) => [k, leer(x[k])])) });
export const uebergabeOhneInhalt = (u) => ({ ...ohneInhalt(u, UEBERGABE_INHALT), arten: Object.fromEntries(Object.entries(u.arten).map(([k, x]) => [k, { ...ohneInhalt(x, AUSGABE_INHALT), imOrdner: !!(x.ordner || x.imOrdner), imEingang: !!(x.unter || x.imEingang) }])) });
// Was frühere Versionen dort abgelegt haben und heute niemand mehr braucht, verschwindet beim Öffnen.
export const nurBekanntes = (x) => Object.fromEntries(Object.entries(x).filter(([k]) => k in AUSGABE_INHALT || AUSGABE_HARMLOS.includes(k)));
