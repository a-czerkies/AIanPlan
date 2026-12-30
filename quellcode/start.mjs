// Einstieg: Zustand der Anwendung und alles, was der Nutzer auslösen kann.
import { N, T, inOberflaeche, setzeMac, setzeSprache, oberflaechensprache, setzePmWorte } from './logik/sprache.mjs';
import { eintragsaktionen, fragOffeneTests, partnerSatz } from './aktionen.mjs';
import { passwortaktionen } from './aktionen_passwort.mjs';
import { planaktionen } from './aktionen_plan.mjs';
import { verknuepfungsaktionen } from './aktionen_verknuepfung.mjs';
import { teamaktionen, teilezahl } from './aktionen_team.mjs';
import { teilstandaktionen } from './aktionen_teilstand.mjs';
import { abgabeaktionen } from './aktionen_abgabe.mjs';
import { behalteGemeldetes, merkeVonHierGeholtes } from './logik/abgabe.mjs';
import { hauptprojektZeile, teamhinweis } from './anzeige/team.mjs';
import { kopiedialog, kopiehinweis } from './anzeige/kopie.mjs';
import { kopieVon } from './logik/kopie.mjs';
import { STELLUNGEN, artVon, ergaenzeAbdruck, hauptLage, setzeProjektart, stellungVon, teilprojekteVon } from './logik/team.mjs';
import { schemaAlsPng } from './anzeige/ablaufschema.mjs';
import { ohneZeichen } from './logik/handbuch.mjs';
import { BILDARTEN, NURORDNER, ORDNERHINWEIS, ordnerkasten, setzeKastenSystem, bildAdresse, el, frage, gibBilderFrei, knopf, mehrzahl, setzeRechtschreibung, sperre, symbol, uhrzeit, zeitpunkt, setzeDialoghilfe, unterkante } from './anzeige/bau.mjs';
import { schliesseSperre, starteSperren } from './anzeige/sperre.mjs';
import { frischeNamen } from './anzeige/verknuepfung.mjs';
import { waehleProjekte } from './anzeige/auswahl.mjs';
import { kachelleiste } from './anzeige/uebersicht.mjs';
import { naechsterKasten, istAmZiel, wartendeAntwort, wegleiste } from './anzeige/weg.mjs';
import { frischFreigegeben } from './logik/weg.mjs';
import { zeigeKiblase } from './anzeige/blasen.mjs';
import { erinnere, waehleTage } from './anzeige/erinnerung.mjs';
import { deuteSpaeter, deuteTage, erinnerungFaellig } from './logik/erinnerung.mjs';
import { zuletztAbgeglichen } from './logik/pmweg.mjs';
import { starteRundgang } from './anzeige/rundgang.mjs';
import { baueSeite, hilfelage, nachOben, ordne, rollstand, setzeRollstand, starteGeruest } from './anzeige/geruest.mjs';
import { wegaktionen } from './aktionen_weg.mjs';
import { rundenaktionen } from './aktionen_runde.mjs';
import { belegungsaktionen } from './aktionen_belegung.mjs';
import { ausgabeaktionen } from './aktionen_ausgabe.mjs';
import { TEXT_AUSGABE, TEXT_RAND } from './anzeige/texte.mjs';
import { merkeAntwort, schreibeVerlauf } from './logik/verlauf.mjs';
import { geraetezeile } from './anzeige/pchinweis.mjs';
import { tauschordneraktionen } from './aktionen_tauschordner.mjs';
import { nachsehaktionen } from './aktionen_nachsehen.mjs';
import { beginneMoment, beimNutzerIst, vergissKnopf, waehrend } from './anzeige/moment.mjs';
import { dialoghilfe, kapitelImDialog } from './anzeige/hilfe.mjs';
import { hilfeaktionen } from './aktionen_hilfe.mjs';
import { fussleiste } from './anzeige/fussleiste.mjs';
import { kopflogo } from './anzeige/logo.mjs';
import { zuruecktaste } from './anzeige/zuruecktaste.mjs';
import { ansichtTasten } from './anzeige/tasten.mjs';
import { ansichtNeu, reiterleiste } from './anzeige/ansichten.mjs';
import { ansichtProjekte, ansichtStart } from './anzeige/projekte.mjs';
import { starteRaster, vergissRueckwege } from './anzeige/skizze.mjs';
import { ansichtProjekt, austauschseiteJetzt, frischeTeile, vergissAlteAustauschseiten } from './anzeige/projektansicht.mjs';
import { offenerIstText, vergissAlteStufen } from './anzeige/runde.mjs';
import { durchgangsstand, offenesAn } from './logik/durchgang.mjs';
import { eintraegeVon, eintragMit, istAbgeschlossen, raeumePapierkorb, statusListe, statusMitName } from './logik/eintraege.mjs';
import { leererFilter, pruefeSortierung } from './logik/ordnung.mjs';
import { wechsleStatus } from './logik/paar.mjs';
import { ordneEtappen } from './logik/schleife.mjs';
import { begrenzeHeute, heuteStand, heuteTag, legeAufHeute } from './logik/heute.mjs';
import { setzeMitbringen } from './logik/mitbringen.mjs';
import { APP_VERSION, MAX_ANHANG, anhaengeVon, bausteinMit, bildVon, entferneAnhang, entferneBaustein, entferneFestesFeld, fuegeDateiHinzu, groesseAlsText, listenpunkte, neuerBaustein, neuesProjekt, schalteBeispielskizze, setzeBeschreibung, setzeBild, setzeGeprueft, setzeInhalt, setzeText, verschiebeReiter, vorgabenListe, zeitstempel } from './logik/projekt.mjs';
import { schalteKiFeld, verteileAntwort, zuletztAbgewaehlt } from './logik/pruefung.mjs';
import { pmaktionen } from './aktionen_pm.mjs';
import { linkaktionen } from './aktionen_links.mjs';
import { berichtsaktionen } from './aktionen_bericht.mjs';
import { pmkiaktionen } from './aktionen_pmki.mjs';
import { suchaktionen } from './aktionen_suche.mjs';
import { setzeIch } from './logik/personen.mjs';
import { ichdialog } from './anzeige/projekttyp.mjs';
import { FORMAT_AB, FORMAT_NR, datenmodellAlsMarkdown } from './logik/datenmodell.mjs';
import { formenVon } from './logik/skizze.mjs';
import { gleicherSchutz, neuesGeheimnis, pruefePasswort } from './logik/schluessel.mjs';
import { bilderAusZip } from './logik/mitgabe.mjs';
import { UNGEWOEHNLICH_GROSS, baueGeschuetzt, baueProjektdatei, dateinameFuer, liesKopf, liesProjektdatei } from './logik/projektdatei.mjs';
import { pruefeDaten } from './logik/pruefen.mjs';
import { gleicherInhalt, vergleicheStaende } from './logik/staende.mjs';
import { BrowserSicherung, RamSicherung } from './speichern/sicherung.mjs';
import { Tresor } from './speichern/tresor.mjs';
import { Speicherdienst, dateiformatVon, neuerSatz } from './speichern/speicherdienst.mjs';
import { ROHFELDER, leererInhalt } from './logik/projektinhalt.mjs';
import { leseFavoriten, leseKachelfolge, mitFavorit, pruefeFavoriten, verschobeneKacheln } from './logik/startseite.mjs';
import { beimFragen, dateienVon, kannOrdner, kannSpeichern, ladeHerunter, projektdateienIn, waehleAnhaenge, waehleBild, waehleOrdner, waehleProjektdateien, waehleTextdatei, ziele, zielImOrdner } from './speichern/ordner.mjs';

// teil: was im Reiter „Vorgaben“ zu sehen ist, „punkt“, „ausgabe“, „pruefung“ oder „ganzes“ für Fragen zum ganzen Projekt. hilfeOffen: ob die Hilfe zu sehen ist, daneben oder an Stelle der Arbeit
// ablage: null, „archiv“ oder „papierkorb“. filter und wahl gelten je Reiter. anhangOffen und uebernehmen nennen einen Eintrag
// mehrfilter und sortierung gelten nur für „Aufgaben“ und „Änderungen“. neu: ein gerade angelegter Eintrag, den kein Filter verstecken darf
// uebergabe: wo man mit der KI steht. stufe: offene Übergabe je Reiter. neueBilder: eingefügt, aber noch keiner Seite zugeordnet
const zustand = { hauptzu: null, kopie: null, umstieg: null, standGespeichert: null, geholt: null, abgegeben: null, tauschordner: null, tauschorte: null, nachsehen: null, standAuf: null, berichtseite: { art: 'zwischenbericht', form: 'PDF', auf: [], stand: null, vorne: false, wie: 'zip' }, pmseite: null, pmfehler: null, pmfilter: { wer: '', etappe: '' }, pmDanach: null, ergebnisart: 'aufgabe', verlaufssuche: '', uebergabe: { ort: null, arten: {} }, uebergabeOffen: null, stufe: {}, neueBilder: [], seitenwahl: 'ki', seiten: '', durchSelbst: null, durchEinzeln: null, halbeAntworten: new Map(), verlaufsfilter: 'alles', auswahlOffen: false, dazuOffen: false, mehrfilter: { Aufgaben: leererFilter(), 'Änderungen': leererFilter() }, sortierung: {}, filterAuf: false, neu: null, prioOffen: null, testNeu: null, ansicht: 'start', reiter: 'Vorgaben', ablage: null, archivfilter: 'alle', archivOffen: false, filter: {}, wahl: {}, bearbeitet: null, roh2: { plan: '', bericht: '', runde: '' }, verlauf: {}, bleibt: null, gesucht: null, namensfeld: false, daneben: null, verknuepfe: null, punkt: null, teil: 'punkt', fragenOffen: false, anhangOffen: null, abgewaehlt: new Set(), roh: '', zuordnung: {}, version: '', hilfeOffen: false, kannOrdner: kannOrdner(), kannSpeichern: kannSpeichern(), projekte: [], kachelfolge: leseKachelfolge(null), favoriten: [], favoritenAlle: false, favoritenWeg: [], ohneSicherung: '', beschaeftigt: false };
// Die Sprache gilt, bevor irgendetwas gezeichnet wird. Der Browser merkt sie sich, die Projektdatei nie.
setzeSprache(merke('cockpit-sprache'));
zustand.kachelfolge = leseKachelfolge(merke('cockpit-startkacheln'));
// Für die Worte auf den Übergabeseiten: Taste zum Einfügen, Menüs im Ordner
zustand.betriebssystem = /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent) ? 'mac' : /Linux|X11|CrOS/i.test(navigator.platform || navigator.userAgent) ? 'linux' : 'windows';
setzeMac(zustand.betriebssystem === 'mac');
setzeKastenSystem(zustand.betriebssystem);
const sicherung = new Tresor(new BrowserSicherung(), (id) => { holeFavoriten(); if (zustand.favoriten.some((f) => f.id === id)) setzeFavoriten(zustand.favoriten.filter((f) => f.id !== id)); });
const baueDatei = async (daten, anhaenge, geheimnis) => (geheimnis ? baueGeschuetzt(daten, anhaenge, geheimnis) : baueProjektdatei(daten, anhaenge));
// Nur während eine Kopie entsteht, siehe alsKopie
let kopieSchutz = null;
// Warnung bei geteilten Projekten. Erst weiter unten verbunden, weil sie die Aktionen braucht.
let belegt = null;
const dienst = new Speicherdienst({ sicherung, ziele, suche: (p) => dateienVon(p.ziel.ordner, p.id, bekanntesGeheimnis), melde: () => { zeichneStand(); if (belegt) belegt.gleicheAb(); }, gehalten: (p) => !!belegt && belegt.nurAnsehen(p), baue: (p) => baueDatei(p.daten, p.anhaenge, kopieSchutz ? kopieSchutz.geheimnis : sicherung.geheimnis(p.id)) });

const app = document.getElementById('app');
const kopf = el('header', { klasse: 'kopf' });
const warnung = el('div', { klasse: 'warnplatz', role: 'status' });
const inhalt = el('div', { klasse: 'inhalt', id: 'hauptbereich' });
const hilfefeld = el('section', { klasse: 'hilfefeld', id: 'hilfe', role: 'main', 'aria-label': T('hilfe'), hidden: true });
const haupt = el('div', { klasse: 'haupt' }, warnung, inhalt, hilfefeld);
app.append(el('a', { klasse: 'sprunglink', href: '#hauptbereich', beiClick: (e) => { e.preventDefault(); const h = hilfelage() === 'fuellt' ? document.getElementById('hilfetitel') : inhalt.querySelector('main h1, main h2') || inhalt; h.tabIndex = -1; h.focus(); } }, TEXT_RAND.sprung), kopf, el('div', { klasse: 'buehne' }, haupt));

// ---------- Hell und Dunkel ----------

function merke(name, wert) {
  try {
    if (wert === undefined) return localStorage.getItem(name);
    localStorage.setItem(name, wert);
  } catch { /* Der Browser speichert nichts, dann gilt die Einstellung nur jetzt. */ }
  return null;
}

// „Verstanden“ beim Hinweis, dass die App bei den Downloads oder in einem vorübergehenden Ordner liegt. Gemerkt wird nur das Wort dafür.
const LAGER_ORT = 'cockpit-ablageort';
zustand.ortVerstanden = (merke(LAGER_ORT) || '').split(',').filter((x) => ['downloads', 'temp'].includes(x));
// Die Antwort auf den gelben Hinweis aus 0.24.0. Den gibt es nicht mehr.
try { localStorage.removeItem('cockpit-pchinweis'); } catch { /* dann war nichts gemerkt */ }
const geraet = geraetezeile(kopf);

// Woher ein Projekt kommt, steht nur im Browser: „hier“ angelegt oder als „verstanden“ bestätigt. Ohne Eintrag kann es von jemand anderem sein.
const HERKUNFT = 'cockpit-herkunft-';
const bekannteHerkunft = new Set();
const istVertraut = (id) => bekannteHerkunft.has(id) || !!merke(HERKUNFT + id);
const merkeHerkunft = (id, was) => { bekannteHerkunft.add(id); merke(HERKUNFT + id, was); };

starteRaster(merke);

// Die Sortierung merkt sich der Browser je Reiter, für alle Projekte.
const SORTIERNAME = { Aufgaben: 'cockpit-sortierung-aufgaben', 'Änderungen': 'cockpit-sortierung-aenderungen' };
for (const [reiter, name] of Object.entries(SORTIERNAME)) { let x = null; try { x = JSON.parse(merke(name)); } catch { /* dann gilt der Anfang */ } zustand.sortierung[reiter] = pruefeSortierung(x); }
const merkeSortierung = (reiter) => merke(SORTIERNAME[reiter], JSON.stringify(zustand.sortierung[reiter]));

let dunkel = (merke('cockpit-anzeige') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dunkel' : 'hell')) === 'dunkel';

function setzeAnzeige() {
  document.documentElement.dataset.anzeige = dunkel ? 'dunkel' : 'hell';
}

// ---------- Kopfzeile und Warnleiste ----------

// Zwei kurze Zeilen: was gilt, und wann die Datei zuletzt geschrieben wurde. Beim Tippen ändert sich daran nichts.
function speicherstand(p) {
  if (!p) return [T('kein-projekt-geoeffnet'), ''];
  const wann = p.gespeichertAm ? uhrzeit(p.gespeichertAm) : '';
  if (p.laeuft) return [T('wird-gespeichert'), wann && T('zuletzt', wann)];
  if (p.fremd) return [T('speichern-angehalten'), wann && T('zuletzt', wann)];
  if (p.offen.size && (p.browserFehler || (dienst.fluechtig && wann))) return [T('nicht-gesichert'), wann && T('zuletzt', wann)];
  if (!wann) return [T('noch-nicht-in-einer-datei'), ''];
  if (p.offen.size) return [T('nur-im-browser-gesichert'), (p.alsDownload ? T('download') : T('datei')) + wann];
  return [p.alsDownload ? T('als-download-gespeichert') : T('in-datei-gespeichert'), wann];
}

function warntext(p) {
  if (!p) return '';
  if (p.fremd) return T('dieses-projekt-wurde-in');
  const n = p.offen.size;
  if (!n || (p.ziel && !p.grund)) return p.browserFehler ? T('die-sicherung-im-browser-2', p.browserFehler) : '';
  const zahl = n === 1 ? T('1-eingabe-ist-noch-nicht') : T('eingaben-sind-noch-nicht', n);
  const folge = {
    aussen: T('die-datei-wurde-ausserhalb'),
    pruefung: T('die-pruefung-hat-einen'),
    fehler: T('das-speichern-hat-nicht'),
    format: T('die-datei-hat-noch-das'),
    ansehen: T('du-siehst-es-nur-an'),
    fehlt: T('datei-fehlt-warnung'),
  }[p.grund] || T('schliesst-du-jetzt-den', n === 1 ? T('kann-sie') : T('koennen-sie'));
  return zahl + folge;
}

let kopfAlt = '';
let warnAlt = '';

function zeichneStand() {
  // Auf der Startseite wird ein Projekt nur kurz im Hintergrund geöffnet.
  const p = zustand.ansicht === 'start' ? null : dienst.p;
  const stand = speicherstand(p);
  const stellung = p && zustand.ansicht === 'projekt' ? stellungVon(p.daten) : null;
  const aufAusgabe = !!p && zustand.ansicht === 'projekt' && zustand.reiter === 'Vorgaben' && zustand.teil === 'ausgabe' && !zustand.ablage;
  const jetztKopf = [oberflaechensprache(), zustand.ansicht, dunkel, stellung, !!zustand.hilfeOffen, !!zustand.ablaufOffen, !!p, aufAusgabe].join('|');
  if (jetztKopf !== kopfAlt) {
    kopfAlt = jetztKopf;
    // Der Strich im Schriftzug leuchtet nur mit KI, oben und unter „Über AIanPlan“. Ohne Schalter leuchtet er.
    document.documentElement.toggleAttribute('data-ohneki', stellung === 'ohne');
    const fokus = document.activeElement && kopf.contains(document.activeElement) ? document.activeElement.id : '';
    kopf.replaceChildren(
      el('button', { type: 'button', id: 'marke', klasse: 'marke', title: T('zur-startseite'), 'aria-label': T('projekt-cockpit'), beiClick: () => { if (zustand.ansicht !== 'start' || eigeneSeite()) geheZumStart(); } }, kopflogo()),
      el('button', { type: 'button', id: 'zuProjekten', klasse: 'kopfreiter' + (p ? '' : ' aktiv'), 'aria-current': zustand.ansicht === 'start' ? 'page' : null, beiClick: () => geheZumStart() }, T('heute')),
      ...(p ? [el('button', { type: 'button', id: 'zurausgabe', klasse: 'kopfknopf', 'aria-current': aufAusgabe ? 'page' : null, beiClick: () => tun.zurAusgabe() }, symbol('ausgeben', 20), stellung === 'ohne' ? T('dokumentation') : TEXT_AUSGABE.titel)] : []),
      el('div', { klasse: 'luecke' }),
      el('button', { type: 'button', id: 'diskette', klasse: 'speicherstand', beiClick: () => jetztSpeichern() }, el('span', { id: 'speicherstand' }, el('span', {}), el('span', { klasse: 'wann' }))),
      ...(stellung === null ? [] : [el('div', { klasse: 'kischalter', role: 'group', 'aria-label': T('ohne-ki-mit-ki-oder-als') }, STELLUNGEN.map(([w, n]) => el('button', { type: 'button', id: 'stellung-' + w, 'aria-pressed': String((stellung === 'ohne') === (w === 'ohne')), beiClick: () => tun.stelle(w) }, n)))]),
      el('button', { type: 'button', id: 'ablaufknopf', klasse: 'kopfknopf', 'aria-pressed': String(!!zustand.hilfeOffen && !!zustand.ablaufOffen), 'aria-controls': 'hilfe', beiClick: () => tun.ablaufUm() }, symbol('ablauf', 20), T('ablauf')),
      el('button', { type: 'button', id: 'infoknopf', klasse: 'kopfknopf', 'aria-pressed': String(!!zustand.hilfeOffen && !zustand.ablaufOffen), 'aria-controls': 'hilfe', title: T('hilfe-taste-f1'), beiClick: () => tun.hilfeUm() }, T('hilfe')),
      el('button', { type: 'button', id: 'anzeige', klasse: 'kopfknopf' + (dunkel ? ' gilt' : ''), beiClick: () => { dunkel = !dunkel; merke('cockpit-anzeige', dunkel ? 'dunkel' : 'hell'); setzeAnzeige(); zeichneStand(); } }, dunkel ? symbol('sonne', 20) : symbol('mond', 20), dunkel ? T('hell') : T('dunkel')));
    // Auf der Startseite gibt es den Schalter für die KI nicht. Dann geht der Fokus auf „Heute“.
    if (fokus) (document.getElementById(fokus) || document.getElementById('zuProjekten')).focus();
  }
  zeigeStand(stand, !p && !(zustand.ansicht === 'start' && mitOffenem().length));
  const text = zustand.ansicht === 'start' ? startwarnung() : warntext(p);
  if (text !== warnAlt) {
    warnAlt = text;
    const hatte = warnung.contains(document.activeElement);
    warnung.replaceChildren(...(text ? [el('div', { klasse: 'warnleiste' }, symbol('warnung', 22), el('span', {}, text),
      el('button', { type: 'button', id: 'jetztSpeichern', klasse: 'warnknopf', beiClick: () => jetztSpeichern() }, p && p.fremd ? T('entscheiden') : T('jetzt-speichern')))] : []));
    if (hatte) (document.getElementById('jetztSpeichern') || document.getElementById('zuProjekten')).focus();
  }
}

// Tauscht nur den Text. Der Knopf bleibt derselbe, sonst ginge ein Klick verloren, der gerade beginnt.
function zeigeStand(stand, gesperrt) {
  const k = document.getElementById('diskette');
  const text = stand.filter(Boolean).join(', ');
  document.querySelectorAll('#speicherstand > span').forEach((x, i) => { if (x.textContent !== stand[i]) x.textContent = stand[i]; });
  const name = T('sofort-speichern', text);
  if (k.getAttribute('aria-label') !== name) k.setAttribute('aria-label', name);
  k.title = gesperrt ? '' : T('klick-speichert-sofort-in');
  if ((k.getAttribute('aria-disabled') === 'true') !== gesperrt) sperre(k, gesperrt && T('sperr-diskette'));
}


// ---------- Speichern ----------

const mitOffenem = () => zustand.projekte.filter((x) => x.offen.length);

function startwarnung() {
  const liste = mitOffenem();
  if (!liste.length) return '';
  const namen = liste.map((x) => T('zeichen', x.daten.PROJEKT[0].name)).join(', ');
  return T('noch-nicht-in-der', namen, liste.length === 1 && liste[0].offen.length === 1 ? T('geht-sie') : T('gehen-sie'));
}

// Öffnet ein Projekt kurz im Hintergrund, ohne die Startseite zu verlassen. Liefert false, wenn es nicht wieder geschlossen werden konnte.
async function imHintergrund(id, tu) {
  const x = await schutz.liesAusBrowser(id);
  if (x === 'gesperrt') return 'gesperrt';
  if (!x) { await frage({ titel: T('das-projekt-liegt-nicht'), text: T('oeffne-stattdessen-die') }); await zeigeStart(); return false; }
  dienst.oeffne(x.satz, x.anhaenge);
  await tu(dienst.p);
  if (zustand.ansicht !== 'start') return false;
  return verlasseProjekt();
}

// Solange ein Projekt gesperrt ist, zählen seine Aufgaben auf „Heute“ nicht mit. Danach können es zu viele sein.
function begrenzeEntsperrtes() {
  const p = dienst.p;
  const weniger = begrenzeHeute(zustand.projekte.filter((x) => x.id !== p.id), p.daten);
  if (!weniger) return;
  p.daten.PROJEKT[0].geaendert_am = zeitstempel();
  aendere('heute');
  hinweis(() => T('wieder-zur-auswahl-weil', mehrzahl(weniger, T('aufgabe-steht'), T('aufgaben-stehen'))));
}

async function alleSpeichern() {
  const gesperrt = [];
  for (const x of mitOffenem()) {
    const zu = await imHintergrund(x.id, async () => { if (x.gesperrt) begrenzeEntsperrtes(); await speichereOffenes(); });
    if (zu === 'gesperrt') gesperrt.push(T('zeichen', x.daten.PROJEKT[0].name));
    else if (!zu) break;
  }
  if (zustand.ansicht !== 'start') return;
  await zeigeStart();
  if (gesperrt.length) hinweis(() => T('nicht-gespeichert-weil', gesperrt.join(', ')));
}

async function jetztSpeichern() {
  if (zustand.beschaeftigt || document.querySelector('dialog[open]')) return;
  if (zustand.ansicht === 'start' && !dienst.p) { await einmal(alleSpeichern, () => T('wird-gespeichert-2')); return; }
  await waehrend(() => T('wird-gespeichert-2'), speichereOffenes);
}

async function speichereOffenes() {
  const p = dienst.p;
  if (!p) return;
  if (p.fremd) { await entscheideFremd(); return; }
  if (!p.ziel) {
    if (!kannOrdner()) { await alsDownload(); return; }
    const wahl = await frage({
      titel: zustand.ansicht === 'start' ? T('wo-soll-die-projektdatei', p.daten.PROJEKT[0].name) : T('wo-soll-die-projektdatei-2'),
      text: [T('waehle-einmal-einen-ordner'), ordnerkasten()],
      knoepfe: [{ text: T('ordner-waehlen'), wert: 'ordner', klasse: 'blau' }, { text: T('einmal-als-download'), wert: 'download' }, { text: T('abbrechen'), wert: null }],
    });
    if (wahl === 'download') await alsDownload();
    if (wahl === 'ordner') await neuerOrdner();
    return;
  }
  await melde(await dienst.speichereDatei({ nutzer: true }));
}

// Der Browser meldet Abbrechen und Ablehnen gleich. Deshalb steht hier immer, was der Nutzer tun kann.
// Liefert den Ordner, den Wert des anderen Wegs oder null.
// agent: { darin } beim ersten Ordner für einen Agenten, dann steht vorher, wie man einen anlegt. darin: Name des Ordners, den die App anlegt
// schonDa: Es gibt schon einen Ordner, oder der Nutzer sucht einen vorhandenen. Dann hilft „Leg zuerst einen an“ nicht.
async function holeOrdner(waehle, anders = { text: T('als-download-holen'), wert: 'download' }, { agent = null, schonDa = false } = {}) {
  const beispiel = agent ? T('ordner-beispiel-agent') : T('ordner-beispiel');
  if (agent && agent.erst) {
    const wahl = await frage({ titel: T('wo-liegt-agentenordner'), text: [T('agentenordner-darin', agent.darin), ordnerkasten(beispiel)], knoepfe: [{ text: T('ordner-waehlen'), wert: 'los', klasse: 'blau' }, anders, { text: T('abbrechen'), wert: null }] });
    if (wahl !== 'los') return wahl;
  }
  for (;;) {
    let grund = '';
    try { const ordner = await waehle(); if (ordner) return ordner; } catch (e) { grund = e.message; }
    // Mit einem Grund hat der Browser oder die Firma den Zugriff gesperrt. Dann hilft ein anderer Ordner meist nicht.
    const wahl = await frage(grund ? { titel: T('der-zugriff-auf-ordner-ist'), text: el('p', {}, T('hier-nicht-erlaubt') + ' ', el('b', {}, T('es-geht-trotzdem')), ' ' + (anders.wert === 'download' ? T('dasselbe-als-download') : T('oeffne-die-datei-einzeln'))), knoepfe: [{ ...anders, klasse: 'blau' }, { text: T('anderen-ordner-waehlen'), wert: 'nochmal' }, { text: T('abbrechen'), wert: null }] }
      : { titel: T('es-wurde-kein-ordner'), text: schonDa ? [T('falls-der-browser-ihn'), ORDNERHINWEIS()] : ordnerkasten(beispiel, T('anderen-ordner-waehlen')),
        knoepfe: [{ text: T('anderen-ordner-waehlen'), wert: 'nochmal', klasse: 'blau' }, anders, { text: T('abbrechen'), wert: null }] });
    if (wahl !== 'nochmal') return wahl;
  }
}

async function neuerOrdner() {
  const p = dienst.p;
  const ordner = await holeOrdner(waehleOrdner, undefined, { schonDa: !!(p && p.ziel) });
  if (!ordner || !p) return;
  if (dienst.p !== p) { hinweis(() => T('inzwischen-ist-ein-anderes')); return; }
  if (ordner === 'download') { await alsDownload(); return; }
  try {
    const z = await zielImOrdner(ordner, p.daten.PROJEKT[0].name, p.id, bekanntesGeheimnis);
    if (!z.format && z.unklar.length) {
      const wahl = await frage({ titel: T('ordner-unklar-titel'), text: [T('datei-fehlt-unklar', z.unklar.join(', ')), T('ordner-unklar-text')], knoepfe: [{ text: T('datei-neu-anlegen', z.ziel.name), wert: 'neu' }, { text: T('anderer-ordner-2'), wert: 'ordner' }, { text: T('abbrechen'), wert: null }] });
      if (wahl === 'ordner') return await neuerOrdner();
      if (wahl !== 'neu') return;
    }
    if (dienst.p === p) await melde(await dienst.setzeZiel(z.ziel, z.format));
    if (dienst.p === p) await belegt.beimOeffnen();
  } catch (e) {
    await frage({ titel: T('der-ordner-laesst-sich'), text: [T('der-browser-meldet', e.message), T('waehle-einen-anderen')] });
  }
}

const bekanntesGeheimnis = async (s) => sicherung.nachSalz(s.salz);
const lade = (p) => (bytes) => ladeHerunter(dateinameFuer(p.daten.PROJEKT[0].name), bytes, 'application/zip');
const downloadHinweis = (p) => T('liegt-jetzt-in-deinem-2', dateinameFuer(p.daten.PROJEKT[0].name));

async function alsDownload() {
  const p = dienst.p;
  const ergebnis = await dienst.speichereAlsDownload(lade(p));
  if (ergebnis === 'ok') hinweis(() => downloadHinweis(p));
  else await melde(ergebnis);
}

// Für den Notfall: auch mit Prüffehlern oder aus einem veralteten Fenster. Gilt nicht als gespeichert.
async function alsKopie() {
  const p = dienst.p;
  const g = await schutz.fuerKopie(p);
  if (!g) return false;
  await dienst.reihe;
  kopieSchutz = g;
  const gut = await dienst.speichereAlsDownload(lade(p), { kopie: true }).finally(() => { kopieSchutz = null; });
  if (gut === 'ok') { hinweis(() => downloadHinweis(p) + (p.ziel && !p.fremd ? T('dein-ordner-bleibt') : '')); return true; }
  await frage({ titel: T('die-kopie-hat-nicht'), text: T('der-browser-meldet', p.grundText) });
  return false;
}

// ---------- Projektdatei in einem älteren Format ----------

// projekte: Liste aus PROJEKT-Zeilen. Liefert true, false für „Nur ansehen“ oder null für „Abbrechen“ und Escape.
// Vor dem Öffnen heißt null: nichts laden. Vor dem Speichern: nicht in die Datei schreiben.
function fragFormat(projekte) {
  const eins = projekte.length === 1;
  const team = projekte.some((x) => x.projektart === 'haupt' || x.projektart === 'teil');
  return frage({ titel: eins ? T('stammt-aus-einer-aelteren', projekte[0].name) : T('projekte-stammen-aus-einer', projekte.length),
    text: [...(eins ? [] : [projekte.map((x) => T('zeichen', x.name)).join(', ')]), T('nur-noch-ab-version', eins ? T('nach-dem-naechsten') : T('nach-dem-naechsten-2'), FORMAT_AB[FORMAT_NR]), ...(team ? [T('alle-die-daran-arbeiten')] : []),
      T('mit-nur-ansehen-bleibt-die')],
    knoepfe: [{ text: T('weiterarbeiten'), wert: true, klasse: 'blau' }, { text: T('nur-ansehen'), wert: false }, { text: T('abbrechen'), wert: null }] });
}

// Vor jedem Schreiben in eine ältere Datei. Liefert true, wenn geschrieben werden darf.
async function formatErlaubt() {
  const p = dienst.p;
  if (!dienst.altesFormat(p)) return true;
  const ja = await fragFormat([p.daten.PROJEKT[0]]);
  if (dienst.p !== p) return false;
  if (ja !== null) await dienst.merkeFormat(ja);
  return ja === true;
}

// Zeigt, was nach dem Speichern zu tun ist.
async function melde(ergebnis) {
  const p = dienst.p;
  if (!p || ergebnis === 'ok') return;
  if (ergebnis === 'fremd') { await entscheideFremd(); return; }
  if (ergebnis === 'aussen') { await klaereAussen(); return; }
  if (ergebnis === 'ansehen') {
    if (!await belegt.frageWennBelegt(p)) return;
    const jetzt = await dienst.speichereDatei({ nutzer: true });
    if (dienst.p !== p) return;
    if (jetzt !== 'ansehen') await melde(jetzt);
    await belegt.erneuere();
    return;
  }
  if (ergebnis === 'format') { if (await formatErlaubt() && dienst.p === p) { if (p.ziel) await melde(await dienst.speichereDatei({ nutzer: true })); else await alsDownload(); } return; }
  const kopie = { text: T('kopie-als-download'), wert: 'kopie' };
  const zu = { text: T('abbrechen'), wert: null };
  let wahl = null;
  if (ergebnis === 'fehlt') {
    const { ziele: da, unklar } = p.gefunden;
    wahl = await frage({
      titel: T('datei-fehlt-titel'),
      text: [T('datei-fehlt-text', p.ziel.name), da.length ? T('datei-fehlt-mehrere') : T('datei-fehlt-keine'), ...(unklar.length ? [T('datei-fehlt-unklar', unklar.join(', '))] : [])],
      knoepfe: [...da.map((z, i) => ({ text: T('zeichen', z.name), wert: i })), ...(p.ziel.art === 'ordner' ? [{ text: T('datei-neu-anlegen', p.ziel.name), wert: 'neu' }] : []), { text: T('anderer-ordner-2'), wert: 'ordner' }, kopie, zu],
    });
    if (dienst.p !== p) return;
    if (Number.isInteger(wahl) || wahl === 'neu') { await melde(await dienst.nimmZiel(wahl === 'neu' ? null : wahl)); return; }
  }
  if (ergebnis === 'freigabe') {
    wahl = await frage({
      titel: T('der-browser-darf-nicht-in'),
      text: [T('ohne-deine-freigabe'), T('anderer-ordner', ORDNERHINWEIS())],
      knoepfe: [{ text: T('noch-einmal-versuchen'), wert: 'nochmal', klasse: 'blau' }, { text: T('anderer-ordner-2'), wert: 'ordner' }, kopie, zu],
    });
  } else if (ergebnis === 'pruefung') {
    wahl = await frage({
      titel: T('die-pruefung-hat-einen-2'),
      text: T('dein-stand-liegt-in-der', p.ziel ? T('damit-die-gute') : T('deshalb-wurde-keine')),
      punkte: p.fehler, knoepfe: [{ ...kopie, klasse: 'blau' }, zu],
    });
  } else if (ergebnis === 'fehler') {
    wahl = await frage({
      titel: T('das-speichern-hat-nicht-2'),
      text: [T('der-browser-meldet', p.grundText), !p.ziel ? T('deine-aenderungen-gelten') : T('die-vorherige-datei-bleibt'), ...(p.ziel ? [T('anderer-ordner', ORDNERHINWEIS())] : [])],
      knoepfe: [{ text: T('noch-einmal-versuchen'), wert: 'nochmal', klasse: 'blau' }, ...(p.ziel ? [{ text: T('anderer-ordner-2'), wert: 'ordner' }] : []), kopie, zu],
    });
  }
  if (wahl === 'kopie') await alsKopie();
  if (wahl === 'ordner') await neuerOrdner();
  if (wahl === 'nochmal') { if (p.ziel) await melde(await dienst.speichereDatei({ nutzer: true })); else await alsDownload(); }
}

// ---------- Projektdatei und Browser weichen voneinander ab ----------

// Nennt beide Änderungsdaten und welcher Stand neuer ist.
function standText(imBrowser, name, inDatei, offen) {
  const { neuer } = vergleicheStaende(imBrowser, inDatei, offen);
  const wann = (x) => (x ? uhrzeit(x) : T('unbekannt'));
  return [T('im-browser-geaendert', wann(imBrowser)), T('in-geaendert', name, wann(inDatei)),
    { datei: T('neuer-ist-der-stand-in-der'), browser: T('neuer-ist-der-stand-im'), unklar: T('welcher-stand-neuer-ist') }[neuer],
    ...(offen ? [T('im-browser-noch-in-keiner', offen === 1 ? T('ist-1-aenderung') : T('sind-aenderungen', offen))] : [])];
}

const schutzText = (imBrowser, inDatei) => (!inDatei ? T('achtung-die-datei-ist') : !imBrowser ? T('die-datei-ist-mit-einem') : T('die-datei-hat-ein-anderes'));

// Vor dem Ersetzen: erst eine Kopie anbieten, dann bestätigen lassen. gibKopie ist null, wenn es nichts zu kopieren gibt.
async function bestaetigeErsetzen(was, gibKopie) {
  const zu = { text: T('abbrechen'), wert: null };
  const wahl = await frage({ titel: T('wird-ersetzt', was), text: T('danach-ist-dieser-stand', gibKopie ? T('speichere-vorher-eine') : ''),
    knoepfe: [...(gibKopie ? [{ text: T('erst-eine-kopie-speichern'), wert: 'kopie', klasse: 'blau' }] : []), { text: T('ohne-kopie-ersetzen'), wert: 'weg', klasse: 'rot' }, zu] });
  if (wahl !== 'kopie') return wahl === 'weg';
  await gibKopie();
  return await frage({ titel: T('ist-die-kopie-angekommen'), text: T('sieh-in-deinem-download'), knoepfe: [{ text: T('ja-jetzt-ersetzen'), wert: true, klasse: 'blau' }, zu] }) === true;
}

// bytes: fertige Bytes oder das Versprechen darauf
const kopieAls = (name, bytes) => async () => ladeHerunter(dateinameFuer(T('anderer-stand', name)), await bytes, 'application/zip');

// Liest die verbundene Datei. gelesen ist null, wenn sie nicht lesbar ist, dann steht der Grund dabei.
async function liesAussen(p) {
  const x = { bytes: null, stand: null, gelesen: null, grund: '' };
  try {
    Object.assign(x, await ziele.lies(p.ziel));
    const g = await liesProjektdatei(x.bytes, fragGross(p.ziel.name), schutz.fuerDatei(p.ziel.name));
    if (g.daten.PROJEKT[0].projekt_id !== p.id) throw new Error(T('in-der-datei-steckt-ein'));
    x.gelesen = g;
  } catch (e) { x.grund = e.message; }
  return x;
}

// nurMerken: Der Nutzer hat sich gerade schon für den Stand im Browser entschieden.
async function klaereAussen(nurMerken = false) {
  const p = dienst.p;
  // Eine alte Erfolgsmeldung darf nicht so aussehen, als gälte sie für diesen Stand.
  raeumeHinweis();
  const x = await liesAussen(p);
  if (dienst.p !== p) return;
  const g = x.gelesen;
  const schutzGleich = !!g && gleicherSchutz(sicherung.geheimnis(p.id), g.geheimnis);
  if (g && schutzGleich && gleicherInhalt(p, g)) {
    await dienst.uebernimmStand(x.stand);
    if (p.offen.size) await melde(await dienst.speichereDatei({ nutzer: true }));
    return;
  }
  if (nurMerken) { dienst.merkeAussen(); return; }
  const hier = p.daten.PROJEKT[0].geaendert_am;
  const dort = g ? g.daten.PROJEKT[0].geaendert_am : null;
  const { neuer, laden } = vergleicheStaende(hier, dort, p.offen.size);
  if (laden && schutzGleich && !g.fehler.length) {
    if (await ladeVonAussen(x)) hinweis(() => T('die-projektdatei-war-neuer'));
    else if (dienst.p === p) dienst.merkeAussen();
    return;
  }
  const kopieKnopf = { text: T('kopie-als-download'), wert: 'kopie' };
  const knoepfe = [{ text: T('datei-mit-meinem-stand'), wert: 'ueber' }, { text: T('stand-aus-der-datei-nehmen'), wert: 'laden' }];
  if (neuer === 'datei') knoepfe.reverse();
  // Wer hier noch Ungespeichertes hat, sichert es zuerst.
  const erstKopie = p.offen.size > 0;
  const reihe = erstKopie ? [kopieKnopf, ...knoepfe] : [...knoepfe, kopieKnopf];
  reihe[0].klasse = 'blau';
  const zeile = (an, wort, wann, dazu) => el('div', { klasse: 'standzeile' + (an ? ' an' : '') }, el('b', {}, wort), ' ' + wann, dazu ? [el('br'), dazu] : null);
  const inKeiner = p.offen.size ? T('im-browser-noch-in-keiner', p.offen.size === 1 ? T('ist-1-aenderung') : T('sind-aenderungen', p.offen.size)) : '';
  const wahl = await frage({
    titel: T('die-projektdatei-wurde'),
    text: [el('p', {}, T('ist-nicht-mehr-die-datei', p.ziel.name) + ' ', el('b', {}, T('welcher-stand-soll-gelten'))), ...(belegt.bekannte(p).length ? [T('hat-auch-damit-gearbeitet', belegt.bekannte(p).join(', '))] : []),
      zeile(neuer === 'browser', T('im-browser-geaendert-2'), hier ? zeitpunkt(hier) : T('unbekannt'), [neuer === 'browser' ? T('neuer-ist-der-stand-im') : '', inKeiner].filter(Boolean).join(' ')),
      zeile(neuer === 'datei', T('in-der-datei-geaendert'), g ? (dort ? zeitpunkt(dort) : T('unbekannt')) : T('nicht-lesbar'), g ? { datei: T('neuer-ist-der-stand-in-der'), unklar: T('welcher-stand-neuer-ist') }[neuer] : T('die-datei-ist-nicht-lesbar', x.grund)),
      ...(g && !schutzGleich ? [schutzText(sicherung.geheimnis(p.id), g.geheimnis)] : [])],
    knoepfe: reihe, nachsatz: T('ersetzt-wird-erst-wenn-du'),
  });
  if (wahl === 'laden' && await ladeVonAussen(x, true)) { hinweis(() => T('du-siehst-jetzt-den-stand')); return; }
  if (wahl === 'kopie') await alsKopie();
  if (wahl === 'ueber' && await formatErlaubt() && await bestaetigeErsetzen(T('die-projektdatei'), x.bytes && kopieAls(p.daten.PROJEKT[0].name, x.bytes))) {
    const ergebnis = await dienst.speichereDatei({ nutzer: true, ueberschreiben: x.stand });
    if (ergebnis === 'ok') hinweis(() => T('dein-stand-steht-jetzt-in'));
    else await melde(ergebnis);
    return;
  }
  if (dienst.p === p) dienst.merkeAussen();
}

// Ersetzt den Stand im Browser durch den gelesenen. Liefert nur dann true, wenn das geklappt hat.
async function ladeVonAussen({ gelesen, stand, grund }, bestaetigen = false) {
  const p = dienst.p;
  try {
    if (!gelesen) throw new Error(grund);
    if (gelesen.kopf.format_nr < FORMAT_NR) {
      const ja = await fragFormat([gelesen.daten.PROJEKT[0]]);
      if (ja === null) return false;
      gelesen.format = formatNach(ja, gelesen);
    }
    if (gelesen.fehler.length && !await trotzFehlern(p.ziel.name, gelesen.fehler)) return false;
    if (bestaetigen && !await bestaetigeErsetzen(T('dein-stand-im-browser'), kopieAls(p.daten.PROJEKT[0].name, baueDatei(p.daten, p.anhaenge, sicherung.geheimnis(p.id))))) return false;
    await dienst.reihe;
    await dienst.pruefeFremd(p);
    if (p.fremd) { await entscheideFremd(); return false; }
    dienst.stoppe();
    sicherung.merke(p.id, gelesen.geheimnis);
    const { satz, grund: ohne } = await lege(satzAus(gelesen, p.ziel, stand, gelesen.format), gelesen.anhaenge);
    oeffneSatz(satz, gelesen.anhaenge, ohne);
    await belegt.beimOeffnen(true);
    return true;
  } catch (e) {
    await frage({ titel: T('der-stand-aus-der-datei'), text: [e.message, T('es-wurde-nichts-geaendert')] });
    return false;
  }
}

async function entscheideFremd() {
  const p = dienst.p;
  const wahl = await frage({
    titel: T('in-einem-anderen-fenster'),
    text: [T('dieses-projekt-ist-in-zwei'), T('hast-du-hier-etwas')],
    knoepfe: [{ text: T('kopie-als-download'), wert: 'kopie', klasse: 'blau' }, { text: T('stand-aus-dem-anderen'), wert: 'laden' }, { text: T('abbrechen'), wert: null }],
  });
  if (wahl === 'kopie') await alsKopie();
  if (wahl === 'laden') await oeffneAusBrowser(p.id);
}

// ---------- Projekte öffnen und anlegen ----------

// format: { dateiformat, formatGefragt }, wenn der Nutzer für dieses Projekt schon entschieden hat
const satzAus = (gelesen, ziel, stand, format = null) => neuerSatz(gelesen.daten, {
  dateiformat: gelesen.kopf.format_nr, ...format, ziel, stand, gespeichertAm: gelesen.daten.PROJEKT[0].geaendert_am || null, bekannt: gelesen.fehler.map((f) => f.schluessel),
});

const formatNach = (ja, gelesen) => ({ dateiformat: ja ? FORMAT_NR : gelesen.kopf.format_nr, formatGefragt: true });

// Liest die Projektliste neu, ohne bei einem Fehler etwas umzustellen. Ein anderes Fenster kann das Hauptprojekt geändert haben.
async function frischeListe() {
  try { zustand.projekte = await sicherung.liste(); } catch { /* Es bleibt bei der bisherigen Liste. */ }
}

// Was nach der Ausgabe eines Teilprojekts zum Hauptprojekt zu sagen ist
function hauptWarnung(daten, haupt) {
  if (artVon(daten) !== 'teil') return '';
  if (!haupt) return T('achtung-hauptprojekt-md');
  return hauptLage(daten, zustand.projekte).aelter ? T('achtung-hauptprojekt-md-2') : '';
}

let listeGelesen = false;
async function ladeListe() {
  try {
    zustand.projekte = await sicherung.liste();
    listeGelesen = true;
  } catch (e) {
    // Nur beim Start heißt das: Dieser Browser erlaubt keine Sicherung. Später bleibt die Liste stehen, die Projekte liegen ja noch im Browser.
    if (listeGelesen) { hinweis(() => T('die-projektliste-liess')); return; }
    // VersionError: Die Sicherung stammt von einer neueren App. Sie bleibt, wie sie ist.
    zustand.aeltereVersion = e.name === 'VersionError';
    zustand.ohneSicherung = e.message;
    sicherung.innen = new RamSicherung();
    dienst.fluechtig = true;
    zustand.projekte = [];
  }
  zustand.projekte.sort(nachName);
  gleicheFavoritenAb();
}

// Nur auf der Startseite, denn dort steht der gelbe Hinweis zu einem verschwundenen Favoriten.
const setzeFavoriten = (l) => { zustand.favoriten = l; merke('cockpit-favoriten', JSON.stringify(l)); };
// Ein anderes Fenster kann inzwischen etwas gemerkt haben. Merkt sich der Browser nichts, gilt, was in diesem Fenster steht.
const holeFavoriten = () => { const x = merke('cockpit-favoriten'); if (x !== null) zustand.favoriten = leseFavoriten(x); };
function gleicheFavoritenAb() {
  holeFavoriten();
  if (!listeGelesen || zustand.ansicht !== 'start') return;
  const { liste, weg } = pruefeFavoriten(zustand.favoriten, zustand.projekte);
  if (JSON.stringify(liste) !== JSON.stringify(zustand.favoriten)) setzeFavoriten(liste);
  if (weg.length) zustand.favoritenWeg = [...zustand.favoritenWeg, ...weg];
}

const nachName = (a, b) => String(a.daten.PROJEKT[0].name).localeCompare(String(b.daten.PROJEKT[0].name), 'de');

// „Rückgängig“ gilt nur, solange das Projekt offen ist.
const raeumeRueckwege = () => {
  document.querySelectorAll('.hinweis.mitrueckweg, #gradezurueck').forEach((x) => x.remove());
  if (zustand.grade) zustand.grade.zurueck = null;
};
// Merker außerhalb des Zustands: der gewählte Ordner, das Feld, aus dem die Hilfe kam, und wer sonst am Projekt war
const vergissMerker = () => { tun.vergissUmstiegsordner(); tun.vergissHilfestelle(); tun.vergissNachsehen(); belegt.vergiss(); };
// Ist ein Projekt zu, bleibt im Fenster keine Kopie seiner Daten. Halb Getipptes ist davon getrennt gemerkt, siehe merkeHalbes. „Jetzt sperren“ leert auch das.
const raeumeFenster = (geschuetzt) => {
  raeumeRueckwege();
  tun.vergissSchritte();
  tun.vergissBeendete();
  vergissRueckwege();
  if (geschuetzt) tun.vergissAusgabe();
  vergissMerker();
  Object.assign(zustand, { geholt: null, abgegeben: null, tauschordner: null, tauschorte: null, standGespeichert: null, grade: null, zurueckgenommen: null, zuletzt: null, code: null, testlauf: null, kaertchen: null, gesucht: null, mitgabe: null, seiten: '', auswahl: '', pmseite: null, pmfehler: null });
  gezeigteLage = '';
  zuletztGeklickt = null;
  vergissKnopf();
  schliesseSperre();
};

// Liefert false, wenn es offen bleibt, und „verworfen“, wenn die letzten Eingaben nicht gesichert sind.
async function verlasseProjekt() {
  if (zustand.neueBilder.length && !await frage({ titel: T('eingefuegte-bilder-sind'), text: T('unter-entwuerfe-noch-auf', zustand.neueBilder.length === 1 ? T('wartet-ein-bild') : T('warten-bilder', zustand.neueBilder.length)), knoepfe: [{ text: T('zurueck-zu-den-bildern'), wert: null, klasse: 'blau' }, { text: T('verwerfen-und-schliessen'), wert: true, klasse: 'rot' }] })) { tun.zeigeReiter('Entwürfe'); return false; }
  zustand.neueBilder = [];
  tun.nimmLinks();
  merkeHalbes();
  const geschuetzt = !!(dienst.p && sicherung.geheimnis(dienst.p.id));
  const ergebnis = await dienst.schliesse();
  if (ergebnis === 'ok') { raeumeFenster(geschuetzt); return true; }
  const fremd = ergebnis === 'fremd';
  const wahl = await frage({
    titel: fremd ? T('in-einem-anderen-fenster') : T('deine-letzten-aenderungen'),
    text: [fremd ? T('dieses-projekt-wurde-in-2') : T('sie-liessen-sich-weder-im'), T('speichere-zuerst-eine')],
    knoepfe: [{ text: T('kopie-speichern-und'), wert: 'kopie', klasse: 'blau' }, { text: T('ohne-diese-eingaben'), wert: 'weg', klasse: 'rot' }, { text: T('abbrechen'), wert: null }],
  });
  if (!wahl) return false;
  if (wahl === 'kopie' && !await alsKopie()) return false;
  dienst.verwirf();
  raeumeFenster(geschuetzt);
  return 'verworfen';
}

// Wer in der Projektliste etwas ändert, bleibt dort. Aus einem Projekt geht es immer auf die Startseite.
async function zeigeStart(bleib = zustand.ansicht === 'start') {
  await ladeListe();
  if (!bleib) zustand.seite = null;
  zustand.ansicht = 'start';
  gleicheFavoritenAb();
  zeichne();
}

async function geheZumStart() {
  if (zustand.beschaeftigt) { hinweis(() => T('einen-moment-es-wird-noch')); return; }
  // Auch wer über das Logo oder „Heute“ hinausgeht, findet das halbe Formular wieder vor.
  if (zustand.ansicht === 'neu' && tun.neuStand) zustand.neuHalb = tun.neuStand();
  if (await verlasseProjekt()) await zeigeStart(false);
}

// Legt einen Stand im Browser ab. Geht das nicht, lässt sich trotzdem damit arbeiten, dann nur mit der Projektdatei.
async function lege(satz, anhaenge) {
  try {
    return { satz: await sicherung.ersetze(satz, anhaenge), grund: '' };
  } catch (e) {
    return { satz: { ...satz, revision: await sicherung.revision(satz.id).catch(() => null) }, grund: e.message || T('der-browserspeicher-ist') };
  }
}

// Abgewählte Punkte und eine schon eingefügte Antwort gehören zum Projekt und gelten nach einem Wechsel weiter.
const eingefuegt = new Map();
// Solange das Projekt offen ist, gilt allein, was in zustand steht. Gemerkt wird erst beim Verlassen.
// Auf der Startseite wird manchmal im Hintergrund ein anderes Projekt geöffnet. Dann gehört das Getippte nicht dazu.
const merkeHalbes = () => { if (dienst.p && zustand.ansicht === 'projekt') eingefuegt.set(dienst.p.id, { roh: zustand.roh, zuordnung: zustand.zuordnung, ...zustand.roh2, formuliere: zustand.formuliere, halbe: zustand.halbeAntworten, meldungstext: zustand.meldungstext || {}, istbilder: zustand.istbilder || {}, istAendern: zustand.istAendern || {}, formular: zustand.formular }); };
function vergissHalbes(id) {
  tun.vergissLinks(id);
  eingefuegt.delete(id);
  for (const halbe of [halbeEintraege, halbeSchritte]) for (const k of halbe.keys()) if (k.startsWith(id + '|')) halbe.delete(k);
  // Sonst läse der nächste Neuaufbau es wieder aus den Feldern, die noch dastehen.
  if (gezeichnetesProjekt === id) for (const f of inhalt.querySelectorAll('[data-halb], input[data-fuer]')) f.value = '';
}

function merkeAuswahl() {
  if (dienst.p) merke('cockpit-abgewaehlt-' + dienst.p.id, JSON.stringify([...zustand.abgewaehlt]));
}

function abgewaehltIn(satz) {
  try {
    const x = JSON.parse(merke('cockpit-abgewaehlt-' + satz.id));
    if (Array.isArray(x)) return new Set(x.filter((id) => satz.daten.EINTRAG.some((e) => e.eintrag_id === id)));
  } catch { /* dann gilt die letzte Ausgabe */ }
  return zuletztAbgewaehlt(satz.daten);
}

function oeffneSatz(satz, anhaenge, ungesichert = '') {
  // Kommt der Stand aus einem anderen Fenster, bleibt das Projekt offen und das Getippte auch.
  if (dienst.p && dienst.p.id === satz.id) merkeHalbes(); else zustand.erinnern = satz.id;
  raeumeRueckwege();
  dienst.oeffne(satz, anhaenge, ungesichert);
  // Still: Das Projekt gilt dadurch nicht als geändert.
  if (!dienst.p.fremd && ergaenzeAbdruck(dienst.p.daten, zustand.projekte)) { dienst.p.schmutzig = true; dienst.sichere(); }
  const erste = vorgabenListe(satz.daten)[0];
  zustand.punkt = erste ? erste.eintrag.eintrag_id : null;
  const d = satz.daten;
  const offen = (art) => (statusListe(d, art).find((s) => !s.ist_abschluss) || { status_id: 'alle' }).status_id;
  Object.assign(zustand, { pmfilter: { wer: '', etappe: '' }, pmDanach: null, ergebnisart: 'aufgabe' });
  const filter = { Termine: 'alle', Aufgaben: istPm(d) ? 'offen' : offen('aufgabe'), Ideen: offen('idee'), 'Änderungen': 'offen' };
  Object.assign(zustand, leererInhalt());
  Object.assign(zustand, { reiter: 'Vorgaben', ablage: null, archivfilter: 'alle', filter, wahl: {}, listensuche: null, bleibt: null, gesucht: null, namensfeld: false, uebernehmen: null });
  Object.assign(zustand, { mehrfilter: { Aufgaben: leererFilter(), 'Änderungen': leererFilter() }, filterAuf: false, neu: null, kaertchen: null, mehrFelder: null });
  Object.assign(zustand, { teil: 'punkt', fragenOffen: false, anhangOffen: null, abgewaehlt: abgewaehltIn(satz), roh: '', zuordnung: {}, zuordnen: false, mehrHolen: false });
  // Einzeln zurückholen: Als Ganzes lägen die Antworten sonst doppelt im Fenster, und „Jetzt sperren“ fände die zweite Fassung nicht.
  if (eingefuegt.has(satz.id)) Object.assign(zustand, { roh: eingefuegt.get(satz.id).roh || '', zuordnung: eingefuegt.get(satz.id).zuordnung || {} });
  vergissRueckwege();
  Object.assign(zustand, { standAuf: null, berichtseite: { art: 'zwischenbericht', form: 'PDF', auf: [], stand: null, vorne: false, wie: 'zip' }, pmseite: null, pmfehler: null, version: '', gruppen: {}, testAuf: undefined, bearbeitet: null, roh2: leererInhalt().roh2, testlauf: null, istOffen: null, meldungAuf: null, aendern: null, zurueckgenommen: null, auswahl: '', wunschKommt: false, meldungstext: {}, istbilder: {}, formular: null, gruppen: {}, rundeLeer: false, technikAuf: undefined, verlauf: {}, uebergabeOffen: null, stufe: {}, neueBilder: [], seitenwahl: 'ki', seiten: '', durchSelbst: null, durchEinzeln: null, halbeAntworten: new Map(), verlaufsfilter: 'alles', auswahlOffen: false, dazuOffen: false, nichtKopiert: null, nichtsDa: null, planAuf: false, berichtLeer: false, mitgabe: null });
  if (eingefuegt.has(satz.id)) Object.assign(zustand.roh2, Object.fromEntries(ROHFELDER.map((f) => [f, eingefuegt.get(satz.id)[f] || ''])));
  if (eingefuegt.has(satz.id) && eingefuegt.get(satz.id).halbe) zustand.halbeAntworten = eingefuegt.get(satz.id).halbe;
  // Halb getippter Ist-Zustand, eigene Antwort und neue Änderung überstehen das Verlassen des Projekts.
  if (eingefuegt.has(satz.id)) Object.assign(zustand, { meldungstext: eingefuegt.get(satz.id).meldungstext || {}, istbilder: eingefuegt.get(satz.id).istbilder || {}, istAendern: eingefuegt.get(satz.id).istAendern || {}, formular: eingefuegt.get(satz.id).formular || null, formuliere: eingefuegt.get(satz.id).formuliere || null });
  if (zustand.formular && zustand.formular.etappe && !d.EINTRAG.some((e) => e.eintrag_id === zustand.formular.etappe && e.ablage === 'aktiv')) zustand.formular.etappe = '';
  eingefuegt.delete(satz.id);
  tun.ladeUebergabe();
  zustand.ansicht = 'projekt';
  zeichne();
}

// gefragt: Der Nutzer hat gerade entschieden, dass der Stand im Browser gilt.
// format: Die Antwort, die der Nutzer beim Öffnen der Datei schon gegeben hat
async function oeffneAusBrowser(id, gefragt = false, format = null) {
  let x = null;
  let grund = '';
  const warGesperrt = zustand.projekte.some((y) => y.id === id && y.gesperrt);
  const vorher = sicherung.geheimnis(id);
  try { x = await schutz.liesAusBrowser(id); } catch (e) { grund = e.message; }
  if (x === 'gesperrt') { if (!dienst.p) await zeigeStart(); return; }
  if (!x) {
    await frage({ titel: grund ? T('das-projekt-laesst-sich-2') : T('das-projekt-liegt-nicht'), text: [...(grund ? [T('der-browser-meldet', grund)] : []), T('oeffne-stattdessen-die')] });
    // Ein anderes Fenster hat das offene Projekt gelöscht: Dann bleibt auch hier nichts davon stehen.
    const war = dienst.p;
    dienst.verwirf();
    if (war) raeumeFenster(true);
    await zeigeStart();
    return;
  }
  // Erst fragen, dann öffnen. Nach „Abbrechen“ ist alles wie vorher, auch die Sperre.
  const alt = dateiformatVon(x.satz) < FORMAT_NR;
  const fragen = alt && !x.satz.formatGefragt && !format;
  const ja = fragen ? await fragFormat([x.satz.daten.PROJEKT[0]]) : null;
  if (fragen && ja === null) { sicherung.merke(id, vorher); if (!dienst.p) await zeigeStart(); return; }
  dienst.stoppe();
  await ladeListe();
  oeffneSatz(x.satz, x.anhaenge);
  if (fragen || (alt && format)) await dienst.merkeFormat(fragen ? ja : format.dateiformat === FORMAT_NR);
  await belegt.beimOeffnen();
  if (!dienst.p || dienst.p.id !== id) return;
  const bekannt = new Set(x.satz.bekannt);
  const fehler = pruefeDaten(x.satz.daten, x.anhaenge).filter((f) => !bekannt.has(f.schluessel));
  if (fehler.length) await frage({ titel: T('in-der-sicherung-stimmt'), text: T('es-wurde-nichts-geaendert-2'), punkte: fehler });
  await gleicheMitDateiAb(gefragt);
  if (warGesperrt && dienst.p && dienst.p.id === id && !dienst.p.fremd && dienst.p.grund !== 'aussen') begrenzeEntsperrtes();
}

// Fragt nicht nach einer Freigabe. Ohne Freigabe lässt sich nichts vergleichen, dann gilt sie als gleich.
async function weichtDateiAb(p) {
  if (!p.ziel) return false;
  try {
    if (!await ziele.erlaubt(p.ziel, false)) return false;
    const ist = await dienst.zielstand(p);
    if (ist === 'fehlt') { p.grund = 'fehlt'; dienst.melde(); return false; }
    return !!ist && !(p.stand && ist.geaendert === p.stand.geaendert && ist.groesse === p.stand.groesse);
  } catch { return false; }
}

// Die Datei kann vom Stand im Browser abweichen, etwa wenn der Browserspeicher voll war oder eine ältere Kopie im Ordner liegt.
async function gleicheMitDateiAb(gefragt) {
  const p = dienst.p;
  if (!p || !p.ziel) return;
  try {
    // Offene Änderungen vom letzten Mal, und der Browser darf noch nicht schreiben: Das muss der Nutzer wissen.
    if (!await ziele.erlaubt(p.ziel, false)) { if (p.offen.size && dienst.p === p) { p.grund = 'freigabe'; dienst.melde(); } return; }
  } catch { return; }
  if (!await weichtDateiAb(p)) { if (p.offen.size) await dienst.speichereDatei(); return; }
  await klaereAussen(gefragt);
}

// Eine kleine Datei kann sich beim Entpacken stark aufblähen. Ob das gewollt ist, weiß nur der Nutzer.
const grossErlaubt = new Set();
const fragGross = (name) => async (bytes) => {
  const k = name + '|' + bytes;
  if (!grossErlaubt.has(k) && await frage({ titel: T('diese-datei-ist'), text: [T('braucht-ausgepackt-der', name, groesseAlsText(bytes)), T('oeffne-sie-nur-wenn-du')], knoepfe: [{ text: T('nicht-oeffnen'), wert: null, klasse: 'blau' }, { text: T('trotzdem-oeffnen'), wert: true }] })) grossErlaubt.add(k);
  return grossErlaubt.has(k);
};

function trotzFehlern(name, fehler) {
  return frage({
    titel: fehler.length === 1 ? T('in-der-projektdatei-fehlt') : T('stellen-in-der', fehler.length),
    text: T('wurde-nicht-veraendert-du', name),
    punkte: fehler,
    knoepfe: [{ text: T('nicht-oeffnen'), wert: false, klasse: 'blau' }, { text: T('trotzdem-oeffnen'), wert: true }],
  });
}

async function lies(quelle, probleme, gemerkt) {
  const geheim = schutz.fuerDatei(quelle.name, gemerkt);
  try {
    if (quelle.art === 'einmalig') return { quelle, ziel: null, stand: null, ...await liesProjektdatei(new Uint8Array(await quelle.datei.arrayBuffer()), fragGross(quelle.name), geheim) };
    const { bytes, stand } = await ziele.lies(quelle);
    return { quelle, ziel: quelle, stand, ...await liesProjektdatei(bytes, fragGross(quelle.name), geheim) };
  } catch (e) {
    probleme.push({ stelle: quelle.name, text: e.message });
    return null;
  }
}

// Holt einen gelesenen Stand in den Browser.
// Ergebnis: { id } oder { id, satz, grund }, wenn er sich dort nicht ablegen ließ, oder null, wenn der Nutzer ablehnt.
// behalten: Der Stand im Browser gilt weiter. neuer: Die Datei war neuer und wurde ohne Rückfrage genommen.
// Nach jedem Abbruch oder Fehler gilt wieder genau der Sperrzustand von vorher. vorher: für den Fall, dass die Datei danach doch nicht geöffnet wird
async function hole(gelesen) {
  const id = gelesen.daten.PROJEKT[0].projekt_id;
  const vorher = sicherung.geheimnis(id);
  let x = null;
  try { x = await holeStand(gelesen); } finally { if (!x) sicherung.merke(id, vorher); }
  return x && { ...x, vorher };
}

// Ein Ziel ist eine Datei in einem Ordner oder eine einzeln gewählte Datei, siehe ordner.mjs. Beides kann dieselbe Datei meinen.
const griffVon = (z) => (z.art === 'ordner' ? z.ordner.getFileHandle(z.name) : z.datei);
const gleicheDatei = async (a, b) => { try { return !!a && !!b && await (await griffVon(a)).isSameEntry(await griffVon(b)); } catch { return false; } };

async function holeStand(gelesen) {
  const { quelle, ziel, stand } = gelesen;
  if (gelesen.fehler.length && !await trotzFehlern(quelle.name, gelesen.fehler)) return null;
  const neu = gelesen.daten.PROJEKT[0];
  const id = neu.projekt_id;
  // Ohne Passwort für den Stand im Browser lässt sich nichts vergleichen, dann bleibt alles, wie es ist.
  if (gelesen.geheimnis && !sicherung.geheimnis(id)) sicherung.merke(id, gelesen.geheimnis);
  let da = await schutz.liesAusBrowser(id, T('dieses-projekt-liegt-auch'));
  if (da === 'gesperrt') {
    sicherung.merke(id, null);
    // Hat der Nutzer den gesperrten Stand gerade entfernt, steht der Datei nichts mehr im Weg.
    if (await sicherung.revision(id)) {
      await frage({ titel: T('wurde-nicht-geoeffnet', quelle.name), text: [T('der-stand-im-browser-ist'), T('es-wurde-nichts-geaendert-3')] });
      return null;
    }
    da = null;
  }
  let neuer = false;
  if (da) {
    const alt = da.satz.daten.PROJEKT[0];
    const offen = da.satz.offen.length;
    const imBrowser = { daten: da.satz.daten, anhaenge: da.anhaenge };
    const hier = da.satz.schluesseldaten ? sicherung.geheimnis(id) : null;
    const schutzGleich = gleicherSchutz(hier, gelesen.geheimnis);
    const gleich = schutzGleich && gleicherInhalt(imBrowser, gelesen);
    if (!gleich) {
      neuer = vergleicheStaende(alt.geaendert_am, neu.geaendert_am, offen).laden && schutzGleich && !gelesen.fehler.length;
      if (!neuer) {
        const wahl = await frage({
          titel: T('gibt-es-hier-schon', alt.name),
          text: [...standText(alt.geaendert_am, quelle.name, neu.geaendert_am, offen), ...(schutzGleich ? [] : [schutzText(hier, gelesen.geheimnis)]), T('welcher-stand-soll-gelten')],
          knoepfe: [{ text: T('stand-aus-der-datei-nehmen'), wert: 'datei' }, { text: T('stand-im-browser-behalten'), wert: 'browser' }, { text: T('abbrechen'), wert: null }],
        });
        if (wahl === 'browser') return { id, behalten: true, format: await gleicheDatei(da.satz.ziel, ziel) ? gelesen.format : null };
        if (wahl !== 'datei' || !await bestaetigeErsetzen(T('der-stand-im-browser'), kopieAls(alt.name, baueDatei(imBrowser.daten, imBrowser.anhaenge, hier)))) return null;
      }
    } else if (!ziel) return { id, format: gelesen.format };
  }
  sicherung.merke(id, gelesen.geheimnis);
  const x = await lege(satzAus(gelesen, ziel, stand, gelesen.format), gelesen.anhaenge);
  return x.grund ? { id, neuer, ...x, anhaenge: gelesen.anhaenge } : { id, neuer };
}

// Die neueste zuerst, bei Gleichstand die mit dem einfacheren Namen
const wannVon = (g) => g.daten.PROJEKT[0].geaendert_am || '';
const nachAlter = (a, b) => (wannVon(a) < wannVon(b) ? 1 : wannVon(a) > wannVon(b) ? -1 : a.quelle.name.length - b.quelle.name.length);
const nachProjekt = (liste) => { const m = new Map(); for (const g of liste) { const id = g.daten.PROJEKT[0].projekt_id; m.set(id, [...(m.get(id) || []), g]); } return m; };

// Liest einen Ordner und lässt bei mehreren Projekten auswählen. Nach einem Passwort wird erst gefragt, wenn die Datei ausgewählt ist.
// Liefert die gelesenen Dateien der ausgewählten Projekte oder null für „Abbrechen“.
async function waehleAus(quellen, probleme, gemerkt) {
  const offen = [];
  const geschuetzt = new Map();
  for (const q of quellen) {
    let kopf = null;
    try { kopf = (await liesKopf((await ziele.lies(q)).bytes)).kopf; } catch { /* den Grund nennt lies gleich */ }
    // Zwei Dateien mit demselben Schlüssel gehören zum selben Projekt.
    if (kopf && kopf.verschluesselt) { const { salz } = kopf.schluesseldaten; geschuetzt.set(salz, [...(geschuetzt.get(salz) || []), q]); continue; }
    const g = await lies(q, probleme, gemerkt);
    if (g) offen.push(g);
  }
  const zeilen = [...[...nachProjekt(offen).values()].map((l) => { l.sort(nachAlter); return { name: l[0].daten.PROJEKT[0].name, wann: wannVon(l[0]), datei: l[0].quelle.name, mehr: l.length - 1, gelesen: l }; }).sort((a, b) => a.name.localeCompare(b.name, 'de')),
    ...[...geschuetzt.values()].map((l) => ({ geschuetzt: true, datei: l.map((q) => q.name).join(', '), quellen: l }))];
  const wahl = zeilen.length > 1 ? await waehleProjekte(zeilen, probleme) : zeilen.map((_, i) => i);
  if (!wahl) return null;
  // Was schon in der Liste stand, wird nicht noch einmal gemeldet.
  if (zeilen.length > 1) probleme.length = 0;
  const fertig = [];
  for (const i of wahl) {
    if (zeilen[i].gelesen) fertig.push(...zeilen[i].gelesen);
    else for (const q of zeilen[i].quellen) { const g = await lies(q, probleme, gemerkt); if (g) fertig.push(g); }
  }
  return fertig;
}

// Wer für genau diese Datei schon zugestimmt hat, wird nicht noch einmal gefragt. Für eine andere oder inzwischen geänderte gilt das nicht.
async function schonZugestimmt(g) {
  const id = g.daten.PROJEKT[0].projekt_id;
  const p = dienst.p;
  // Beim offenen Projekt gilt, was geöffnet ist. Neue Eingaben ändern nichts an der Zustimmung.
  if (p && p.id === id) return p.dateiformat === FORMAT_NR && await gleicheDatei(p.ziel, g.ziel) && gleicherSchutz(sicherung.geheimnis(id), g.geheimnis) && wannVon(g) <= (p.daten.PROJEKT[0].geaendert_am || '');
  // Beim Lesen kann der gemerkte Schlüssel verfallen. Hier wird nur verglichen, deshalb gilt danach wieder der von vorher.
  const vorher = sicherung.geheimnis(id);
  try {
    const x = await sicherung.lies(id);
    return !!x && x.satz.dateiformat === FORMAT_NR && await gleicheDatei(x.satz.ziel, g.ziel) && gleicherSchutz(sicherung.geheimnis(x.satz.id), g.geheimnis) && gleicherInhalt({ daten: x.satz.daten, anhaenge: x.anhaenge }, g);
  } catch { return false; } finally { sicherung.merke(id, vorher); }
}

const meldeProbleme = async (probleme) => { if (probleme.length) await frage({ titel: probleme.length === 1 ? T('eine-datei-liess-sich') : T('dateien-liessen-sich-nicht', probleme.length), text: T('an-den-dateien-wurde'), punkte: probleme }); };

// Erst lesen und fragen, dann laden. Bis dahin bleibt ein geöffnetes Projekt offen, und im Browser ändert sich nichts.
async function holeAlle(quellen, ausOrdner) {
  const probleme = [];
  const gemerkt = new Map();
  let gelesen = [];
  if (ausOrdner) {
    gelesen = await waehleAus(quellen, probleme, gemerkt);
    if (!gelesen) return;
  } else for (const q of quellen) { const g = await lies(q, probleme, gemerkt); if (g) gelesen.push(g); }
  if (!gelesen.length) { await meldeProbleme(probleme); return; }
  const alte = [];
  // Gefragt wird nur nach der Datei, die auch genommen wird. Ältere Doppelte bleiben ohnehin liegen.
  for (const [g] of [...nachProjekt(gelesen).values()].map((l) => l.sort(nachAlter))) if (g.kopf.format_nr < FORMAT_NR) { if (await schonZugestimmt(g)) g.format = { dateiformat: FORMAT_NR }; else alte.push(g); }
  if (alte.length) {
    const ja = await fragFormat(alte.map((g) => g.daten.PROJEKT[0]));
    if (ja === null) return;
    alte.forEach((g) => { g.format = formatNach(ja, g); });
  }
  const vorhin = dienst.p && dienst.p.id;
  const verlassen = await verlasseProjekt();
  if (!verlassen) return;
  zustand.ansicht = 'start';
  // Beim Schließen kann das Projekt gerade in seine Datei geschrieben worden sein. Dann gilt, was jetzt darin steht.
  if (vorhin) for (const [i, g] of gelesen.entries()) if (g && g.daten.PROJEKT[0].projekt_id === vorhin) { const neu = await lies(g.quelle, probleme, gemerkt); if (neu && neu.kopf.format_nr < FORMAT_NR) neu.format = g.format; gelesen[i] = neu; }
  const gruppen = nachProjekt(gelesen.filter(Boolean));
  const geholt = [];
  const mehrfach = [];
  const abgelehnt = [];
  for (const liste of gruppen.values()) {
    liste.sort(nachAlter);
    for (const g of liste) {
      let x;
      try { x = await hole(g); } catch (e) { probleme.push({ stelle: g.quelle.name, text: T('der-browser-meldet', e.message) }); break; }
      // Nach einem bewussten Abbruch wird keine ältere Datei angeboten.
      if (!x) { if (liste.length > 1) abgelehnt.push(T('zeichen', g.daten.PROJEKT[0].name)); break; }
      geholt.push(x);
      if (liste.length > 1) mehrfach.push({ stelle: g.daten.PROJEKT[0].name, text: T('dateien-gefunden-verwendet', liste.length, g.quelle.name, wannVon(g) ? uhrzeit(wannVon(g)) : T('unbekannt'), liste.filter((y) => y !== g).map((y) => T('zeichen', y.quelle.name)).join(', ')) });
      break;
    }
  }
  // Wurde nichts geöffnet, geht es mit dem Projekt weiter, das vorher offen war.
  if (!geholt.length && vorhin && verlassen === true && await sicherung.revision(vorhin)) {
    await meldeProbleme(probleme);
    await oeffneAusBrowser(vorhin);
    return;
  }
  const ohne = geholt.filter((x) => x.satz);
  const einzeln = geholt.length === 1 && gruppen.size === 1;
  // Was sich nicht ablegen ließ und jetzt nicht aufgeht, bleibt gesperrt, wenn es das vorher war.
  if (!einzeln) ohne.forEach((x) => sicherung.merke(x.id, x.vorher));
  await zeigeStart();
  await meldeProbleme(probleme);
  if (mehrfach.length) await frage({ titel: T('von-einem-projekt-gibt-es'), text: T('genommen-wurde-jeweils-die'), punkte: mehrfach });
  if (einzeln) {
    if (ohne.length) { oeffneSatz(ohne[0].satz, ohne[0].anhaenge, ohne[0].grund); await belegt.beimOeffnen(); }
    else {
      const { id, behalten, vorher, format } = geholt[0];
      await oeffneAusBrowser(id, behalten, format);
      // Abgelegt, aber nicht aufgegangen: Dann bleibt es gesperrt. Der alte Schlüssel kann schon der falsche sein.
      if (!vorher && sicherung.geheimnis(id) && !(dienst.p && dienst.p.id === id)) { sicherung.merke(id, null); await zeigeStart(); }
    }
    if (geholt[0].neuer) hinweis(() => T('die-projektdatei-war-neuer-2'));
    return;
  }
  if (ohne.length) await frage({ titel: T('nicht-alle-projekte-passen'), text: [T('der-browser-meldet', ohne[0].grund), T('oeffne-diese-projekte')], punkte: ohne.map((x) => ({ stelle: x.satz.daten.PROJEKT[0].name, text: T('liegt-weiter-nur-in-der') })) });
  const n = geholt.length - ohne.length;
  const neuere = geholt.filter((x) => x.neuer).length;
  const saetze = [];
  if (n) saetze.push(() => ausOrdner ? T('wieder-da', mehrzahl(n, T('projekt-ist'), T('projekte-sind'))) : T('geoeffnet', mehrzahl(n, T('projekt'), T('projekte'))));
  if (neuere) saetze.push(() => T('bei-war-die-datei-neuer', neuere === 1 ? T('einem') : neuere));
  if (abgelehnt.length) saetze.push(() => T('nicht-geoeffnet-aeltere', abgelehnt.join(', ')));
  if (saetze.length) hinweis(() => saetze.map((x) => x()).join(' '));
}

// Verhindert, dass ein zweiter Klick denselben Vorgang noch einmal startet.
// wort: was der gedrückte Knopf sagt, wenn es länger dauert
// Nach dem Öffnen eines Projekts, höchstens einmal. Ist gerade ein anderes Fenster offen, wartet sie bis zum nächsten Öffnen.
const LAGER_TAGE = 'cockpit-erinnerung';
const LAGER_SPAETER = 'cockpit-erinnerung-spaeter';
async function erinnereAnsAbgleichen() {
  const { p } = dienst;
  const dran = p && zustand.erinnern === p.id && zustand.ansicht === 'projekt';
  zustand.erinnern = null;
  const spaeter = deuteSpaeter(merke(LAGER_SPAETER));
  if (!dran || p.fremd || document.querySelector('dialog[open]') || !erinnerungFaellig(p.daten, { tage: deuteTage(merke(LAGER_TAGE)), spaeter: spaeter[p.id] })) return;
  for (;;) {
    const was = await erinnere(zuletztAbgeglichen(p.daten));
    if (was === 'aendern' && !await tun.erinnerungAendern()) continue;
    if (was !== 'jetzt') merke(LAGER_SPAETER, JSON.stringify({ ...spaeter, [p.id]: heuteTag() }));
    if (was === 'jetzt' && dienst.p === p) tun.zumAbgleich();
    return;
  }
}

async function einmal(tu, wort = () => T('einen-moment')) {
  if (zustand.beschaeftigt) return;
  zustand.beschaeftigt = true;
  app.setAttribute('aria-busy', 'true');
  const fertig = beginneMoment(wort);
  try { await tu(); } catch (e) {
    await frage({ titel: T('das-hat-nicht-geklappt'), text: [T('der-browser-meldet', e.message), T('versuch-es-noch-einmal')] });
    if (!dienst.p && zustand.ansicht === 'projekt') await zeigeStart();
  } finally {
    fertig();
    zustand.beschaeftigt = false;
    app.removeAttribute('aria-busy');
    erinnereAnsAbgleichen();
  }
}

// ---------- Ändern im Projekt ----------

// Jede Änderung läuft hier durch. Ein angebotenes „Rückgängig“ gilt danach nicht mehr.
function aendere(schluessel) {
  raeumeRueckwege();
  raeumePapierkorb(dienst.p.daten, dienst.p.anhaenge);
  dienst.aendere(schluessel);
  tun.textVeraltet();
}

// Führt eine Änderung aus und liefert die Funktion, die sie wieder zurücknimmt.
function mitRueckweg(schluessel, tu) {
  const p = dienst.p;
  merkeVonHierGeholtes(p.daten, tun.offenesHaupt());
  const daten = structuredClone(p.daten);
  const anhaenge = new Map(p.anhaenge);
  const ergebnis = tu();
  schreibeVerlauf(daten, p.daten);
  aendere(schluessel);
  const zurueck = () => {
    if (dienst.p !== p) return;
    behalteGemeldetes(p.daten, daten);
    Object.assign(p.daten, daten);
    p.daten.PROJEKT[0].geaendert_am = zeitstempel();
    p.anhaenge.clear();
    anhaenge.forEach((x, id) => p.anhaenge.set(id, x));
    vergissRueckwege();
    aendere(schluessel);
    zeichne();
  };
  return { ergebnis, zurueck };
}

// Erneuert beim Schreiben nur Status, Leiste und Hinweis. Das Textfeld bleibt unberührt.
let frischAlt = '';
function frische() {
  const p = dienst.p;
  if (!p || zustand.ansicht !== 'projekt') return;
  frischeNamen(p.daten, inhalt);
  const neu = [...frischeTeile(p, zustand, tun), ['#projektstand', wegleiste(p.daten, tun, zustand)], ...(!eigeneSeite() && zeigtNaechstes(p.daten) ? [['#naechstes', naechsterKasten(p.daten, zustand, tun)], ['#uebersicht', kachelleiste(p.daten, tun)]] : [])];
  const bild = neu.map(([, x]) => (x ? x.outerHTML : '')).join('') + zustand.punkt;
  if (bild === frischAlt) return;
  frischAlt = bild;
  const roll = rollstand();
  for (const [wo, x] of neu) { const alt = document.querySelector(wo); if (alt && x) alt.replaceWith(x); else if (alt) alt.remove(); else if (x && wo === '#naechstes') { const v = document.querySelector('.vorspann'); const weg = v && v.querySelector(':scope > .weg'); if (weg) weg.after(x); else if (v) v.prepend(x); } }
  ordne();
  setzeRollstand(roll);
  nurEinOranger();
  // „Du bist hier“ stimmt auch beim Tippen mit „Als Nächstes“ überein.
  if (zustand.ablaufOffen) hilfe.zeichneHilfe();
}

// Je Seite ist höchstens ein Knopf orange, der zum nächsten Schritt.
// ziel: Führt die Führung gerade dorthin, ist auf der Seite jeder Knopf orange, der genau dasselbe tut. Zwei orange Knöpfe mit verschiedenem Ziel gibt es nie.
// wie: Trägt die Führung ihn, ist es auf der Seite sonst keiner. Wird gerade ein Punkt geschrieben, ist es „Weiter“ darunter.
function nurEinOranger(wie = '', ziel = '') {
  const gefuehrt = !!hilfe.fuehrungDa();
  for (const k of inhalt.querySelectorAll('[data-warweiter]')) { k.classList.add('weiter'); delete k.dataset.warweiter; }
  for (const k of inhalt.querySelectorAll('[data-wiefuehrung]')) { if (k.dataset.wiefuehrung) k.classList.remove('weiter'); delete k.dataset.wiefuehrung; }
  const offen = (k) => !k.closest('[hidden], details:not([open]) > :not(summary)');
  const alle = [...inhalt.querySelectorAll('.knopf.weiter')].filter((k) => offen(k) && !k.closest('#fuehrung') && !(gefuehrt && k.closest('#naechstes')));
  // Sind Entwürfe zu bestätigen, geht das vor.
  const punktweiter = wie === 'punkt' && !alle.some((k) => k.id === 'standanfang') && document.getElementById('punktweiter');
  if (punktweiter && !punktweiter.classList.contains('weiter')) { punktweiter.classList.add('weiter'); alle.push(punktweiter); }
  const erster = wie === 'keiner' ? null : punktweiter || alle.find((k) => ['bestaetigen', 'entwuerfezuerst'].includes(k.id)) || alle[0];
  const gleich = ziel ? [...inhalt.querySelectorAll('.knopf[data-ziel]')].filter((k) => k.dataset.ziel === ziel && offen(k) && !k.closest('#naechstes, #fuehrung') && !k.matches('.verweis, .gesperrt, [aria-disabled="true"]')) : [];
  // Der Kasten „Was passiert jetzt?“ gehört zu einer Prüfung, nicht zum Weg. Ohne Führung bleibt sein erster Knopf orange, solange nichts gewählt ist.
  alle.filter((k) => k !== erster && !gleich.includes(k) && (gefuehrt || !k.closest('.wasjetzt'))).forEach((k) => { k.classList.remove('weiter'); if (gefuehrt) k.dataset.warweiter = ''; });
  // Ein „ja“ heißt: Der Knopf ist nur jetzt orange und wird es beim nächsten Schritt wieder los.
  for (const k of gleich) { k.dataset.wiefuehrung = k.classList.contains('weiter') ? '' : 'ja'; k.classList.add('weiter'); }
}

// Der Rundgang startet von selbst nur einmal. Dass er schon lief, merkt sich der Browser.
// „aus“ und „gesehen“ stammen von den Hinweisen früherer Versionen: Wer sie kannte, braucht ihn nicht.
const gangstand = (() => { try { const x = JSON.parse(merke('cockpit-hinweise')); if (x && typeof x === 'object') return { aus: !!x.aus, gesehen: x.gesehen || {}, rundgang: !!x.rundgang }; } catch { /* dann beginnt es von vorn */ } return { aus: false, gesehen: {}, rundgang: false }; })();
// Die Führung gehört zur Person. Vor der ersten Wahl schlägt die App „Ja“ vor, solange es hier noch kein Projekt gibt.
const LAGER_FUEHRUNG = 'cockpit-fuehrung';
zustand.fuehrung = { ja: true, nein: false }[merke(LAGER_FUEHRUNG)];
function beginneRundgang() {
  gangstand.rundgang = true;
  merke('cockpit-hinweise', JSON.stringify(gangstand));
  zustand.gangGewuenscht = false;
  // Den Schalter für die KI zeigt schon der Rundgang.
  zustand.kiblase = null;
  starteRundgang(dienst.p.daten.PROJEKT[0].mit_ki === false, istPm(dienst.p.daten), () => { const f = document.getElementById('haupttext'); if (f) f.focus({ preventScroll: true }); });
}
function zeigeHinweisblase() {
  const alt = document.getElementById('blase');
  if (alt) alt.remove();
  const gang = document.getElementById('rundgang');
  if (zustand.ansicht !== 'projekt' || !dienst.p) { if (gang) gang.close(); return; }
  if (gang) { gang.richte(); return; }
  if (zustand.reiter === 'Vorgaben' && zustand.teil === 'punkt' && !zustand.ablage && !document.querySelector('dialog[open]')) {
    const erstes = !zustand.fuehrung && !gangstand.aus && !gangstand.rundgang && !Object.keys(gangstand.gesehen).length && listeGelesen && !zustand.projekte.some((x) => x.id !== dienst.p.id);
    if (zustand.gangGewuenscht || erstes) { beginneRundgang(); return; }
  }
  // Nur nach dem Anlegen und nur, solange man dort bleibt: Hier oben schaltet man die KI ein und aus.
  const neu = zustand.kiblase;
  if (neu && !neu.ort) neu.ort = ortJetzt();
  if (neu && (gangstand.aus || neu.id !== dienst.p.id || neu.ort !== ortJetzt())) zustand.kiblase = null;
  if (zustand.kiblase && !zustand.fuehrung) zeigeKiblase(document.querySelector('.kischalter'), dienst.p.daten.PROJEKT[0].mit_ki !== false, () => { zustand.kiblase = null; });
}
starteSperren();
const richteBlase = () => { const b = document.getElementById('blase'); if (b) b.richte(); };
addEventListener('keydown', (e) => { const b = document.getElementById('blase'); if (e.key === 'Escape' && b && !e.defaultPrevented && !document.querySelector('dialog[open]')) { e.preventDefault(); b.schliesse(); } });

// Baut die Seite neu auf und setzt den Fokus wieder dorthin, wo er war.
function zeichneMitFokus(ersatz) {
  // Knöpfe ohne Kennung werden an ihrem Namen wiedererkannt.
  const name = (x) => x.getAttribute('aria-label') || x.innerText;
  const war = document.activeElement && inhalt.contains(document.activeElement) ? document.activeElement : null;
  const id = document.activeElement ? document.activeElement.id : '';
  const wie = war && !id && war.tagName === 'BUTTON' ? name(war) : '';
  zeichne();
  const gleicher = wie ? [...inhalt.querySelectorAll('button')].find((x) => name(x) === wie) : null;
  const ziel = [id && document.getElementById(id), gleicher, ersatz && document.getElementById(ersatz)].find((x) => x && !x.matches('.gesperrt'));
  // Wer schon dort war, soll nicht springen.
  if (ziel) ziel.focus({ preventScroll: ziel.id === id || ziel === gleicher });
}

// Setzt Ansicht und Tastatur an den Anfang des Inhalts.
function zumTitel() {
  nachOben();
  const t = document.querySelector('main h1');
  if (!t) return;
  t.tabIndex = -1;
  t.focus({ preventScroll: true });
  // Im schmalen Fenster steht die Liste der Punkte darüber. Dann beginnt die Seite an der Überschrift.
  const q = t.getBoundingClientRect();
  if (q.bottom > unterkante()) t.scrollIntoView({ block: 'start' });
  richteBlase();
}

// Liefert, ob es geklappt hat. still: Die aufrufende Stelle sagt selbst, was geschah.
// Der Text einer Antwortdatei, null bei Abbrechen
async function leseAntwortdatei(datei) {
  const f = datei || await waehleTextdatei();
  if (!f) return null;
  if (f.size > MAX_ANHANG) { await frage({ titel: T('die-datei-ist-zu-gross'), text: T('ist-gross-eine-antwort-ist', f.name, groesseAlsText(f.size)) }); return null; }
  const bytes = await f.arrayBuffer();
  // Ältere Windows-Programme speichern nicht als UTF-8. Dann wären alle Umlaute kaputt.
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { return new TextDecoder('windows-1252').decode(bytes); }
}

async function kopiere(text, { still = false } = {}) {
  let gut = false;
  try { await navigator.clipboard.writeText(text); gut = true; } catch {
    const f = el('textarea', { klasse: 'unsichtbar', value: text });
    document.body.append(f);
    f.select();
    try { gut = document.execCommand('copy'); } catch { /* gleich gemeldet */ }
    f.remove();
  }
  if (still) return gut;
  if (gut) hinweis(() => T('kopiert'));
  else await frage({ titel: T('der-browser-laesst-das'), text: [T('markiere-den-text-und'), text] });
  return gut;
}

const waehleBilder = async () => (await waehleAnhaenge('image/*,.zip'));
const istZip = (f) => /\.zip$/i.test(f.name || '') || /^application\/(x-)?zip/.test(f.type || '');

// Liefert nur, was der Browser wirklich als Bild kennt, und nennt den Rest.
async function pruefeBilder(dateien) {
  const gut = [];
  const punkte = [];
  const einzeln = [];
  let fremd = [];
  let ausZip = 0;
  // Eine ZIP wird ausgepackt, auch gemischt mit einzelnen Bildern.
  for (const f of dateien) {
    if (!istZip(f)) { einzeln.push(f); continue; }
    try {
      if (f.size > UNGEWOEHNLICH_GROSS) throw new Error(T('zip-zu-gross'));
      const z = await bilderAusZip(new Uint8Array(await f.arrayBuffer()));
      einzeln.push(...z.bilder.map((b) => new File([b.inhalt], b.name, { type: b.medientyp })));
      ausZip += z.bilder.length;
      punkte.push(...z.fehler);
      fremd.push(...z.fremd);
      if (!z.bilder.length && !z.fehler.length) { punkte.push({ stelle: f.name, text: T('zip-ohne-bilder') }); fremd = fremd.filter((x) => !z.fremd.includes(x)); }
    } catch (e) { punkte.push({ stelle: f.name, text: e.message }); }
  }
  for (const f of einzeln) {
    if (f.size > MAX_ANHANG) { punkte.push({ stelle: f.name, text: T('gross-erlaubt-sind-10-mb', groesseAlsText(f.size)) }); continue; }
    try {
      if (!BILDARTEN.test(f.type)) throw new Error(T('kein-bild'));
      (await createImageBitmap(f)).close();
      gut.push(f);
    } catch { punkte.push({ stelle: f.name, text: T('kein-bild-das-der-browser') }); }
  }
  const nennt = fremd.slice(0, 5).join(', ') + (fremd.length > 5 ? T('und-weitere-2', fremd.length - 5) : '');
  return { gut, ausZip, uebergangen: fremd.length ? () => T('aus-zip-uebergangen', nennt) : null, melde: async () => { if (punkte.length) await frage({ titel: T('nicht-alles-liess-sich-als'), punkte }); } };
}

function zeigeBildGross(name, bytes, medientyp) {
  const d = el('dialog', { klasse: 'bildgross', 'aria-label': name }, el('h2', {}, name), el('img', { src: bildAdresse(bytes, medientyp), alt: name }), el('div', {}, knopf(T('schliessen'), () => d.close(), 'hoch')));
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.showModal();
}

// Prüft das offene Projekt und seine Datei. Ohne offenes Projekt wählt der Nutzer Dateien aus. Geändert wird nie etwas.
async function pruefeProjektdatei() {
  const p = dienst.p;
  const funde = [];
  const nimm = (name, fehler) => funde.push({ titel: T('zeichen-3', name, fehler.length ? T('gefunden', mehrzahl(fehler.length, T('fehler-einer'), T('fehler-mehrere'))) : T('kein-fehler-gefunden')), punkte: fehler });
  const pruefeBytes = async (name, hole1) => {
    try { nimm(name, (await liesProjektdatei(await hole1(), fragGross(name), schutz.fuerDatei(name))).fehler); } catch (e) { funde.push({ titel: T('laesst-sich-nicht-lesen', name), punkte: [{ stelle: name, text: e.message }] }); }
  };
  if (p) {
    nimm(p.daten.PROJEKT[0].name, pruefeDaten(p.daten, p.anhaenge));
    funde[0].text = T('geprueft-ist-der-stand-den');
    if (!p.ziel) funde[0].text += T('es-ist-kein-ordner-2');
    else if (await ziele.erlaubt(p.ziel, true, true).catch(() => false)) await pruefeBytes(p.ziel.name, async () => (await ziele.lies(p.ziel)).bytes);
    else funde[0].text += T('die-projektdatei-wurde-2', p.ziel.name);
  } else {
    for (const q of await waehleProjektdateien()) await pruefeBytes(q.name, async () => (q.art === 'einmalig' ? new Uint8Array(await q.datei.arrayBuffer()) : (await ziele.lies(q)).bytes));
    if (!funde.length) return;
  }
  // Wurde das Projekt inzwischen gesperrt oder gewechselt, gehört das Ergebnis nicht mehr hierher.
  if (!zustand.hilfeOffen || dienst.p !== p) return;
  tun.info({ funde });
  const f = document.getElementById('fund');
  if (f) f.scrollIntoView({ block: 'nearest' });
}

async function verteile(a) {
  const p = dienst.p;
  if (!a.pruefung) {
    const ja = await frage({ titel: T('diese-antwort-gehoert-zu'), text: [a.nummer ? T('in-der-antwort-steht-die', a.nummer) : T('in-der-antwort-steht-nicht'), T('du-kannst-sie-trotzdem')], knoepfe: [{ text: T('abbrechen'), wert: null, klasse: 'blau' }, { text: T('trotzdem-uebernehmen'), wert: true }] });
    if (!ja) return;
  } else if (a.pruefung.eingespielt_am && a.pruefung.stand === 'vollständig') {
    const ja = await frage({ titel: T('zu-dieser-datei-gibt-es'), text: T('eingefuegt-punkte-aus-der', uhrzeit(a.pruefung.eingespielt_am)), knoepfe: [{ text: T('neue-antwort-uebernehmen'), wert: true }, { text: T('abbrechen'), wert: null }] });
    if (!ja) return;
  }
  const { zurueck } = mitRueckweg('pruefung:' + (a.pruefung ? a.pruefung.pruefung_id : 'neu'), () => { const x = verteileAntwort(p.daten, zustand.roh, zustand.zuordnung); merkeAntwort(p.daten, 'Geändert', 'Antwort zu den Vorgaben'); return x; });
  const vorher = { teil: 'pruefung', roh: zustand.roh, zuordnung: {}, zuordnen: false };
  tun.uebergabeVonVorn('pruefung');
  Object.assign(zustand, { roh: '', zuordnung: {}, zuordnen: false, anhangOffen: null, durchSelbst: null, grade: null, zuletzt: null });
  // Zurück zu den Punkten, dorthin, wo zuerst etwas offen ist
  if (durchgangsstand(p.daten).offen) tun.geheZiel('durchgang'); else tun.zuOrt(vorgabenListe(p.daten)[0].eintrag.eintrag_id);
  hinweis(() => T('antwort-eingelesen'), () => { if (dienst.p === p) { Object.assign(zustand, { reiter: 'Vorgaben' }, vorher); tun.uebergabeWeiter('pruefung', 3); zurueck(); } });
}

// Auf welcher Seite man gerade ist, bei „Projektmanagement“ auch die Seiten innerhalb eines Reiters
const pmSeitenname = () => { const s = zustand.pmseite; if (!s || !istPm(dienst.p.daten) || (zustand.reiter === 'Vorgaben' ? zustand.teil : zustand.stufe[zustand.reiter]) !== 'pm') return null; return s.wo === 'uebergabe' ? { stand: 'Stand', neues: 'Abgleich', plan: 'Planholen' }[s.art] : { gefunden: 'Gefunden', neues: 'Unterschiede', plan: 'Planholen', kalender: 'Kalender' }[s.wo]; };
const seitenname = () => (zustand.ansicht !== 'projekt' ? 'Start' : pmSeitenname() || (zustand.reiter === 'Termine' && zustand.stufe.Termine === 'ergebnisse') ? pmSeitenname() || 'Ergebnisse' : austauschseiteJetzt(dienst.p.daten, zustand) ? { geholt: 'Geholt', teilgeholt: 'Geholt', standabgeben: 'Standabgeben', teilstaende: 'Teilstaende' }[zustand.stufe[zustand.reiter]] : zustand.reiter !== 'Vorgaben' ? zustand.reiter : zustand.teil === 'punkt' && offenesAn(dienst.p.daten, zustand.punkt).some((x) => x.stand === 'offen') ? 'Durchgang' : { punkt: 'Vorgaben', pruefung: 'Pruefung', ganzes: 'Durchgang', ausgabe: 'Ausgabe', bericht: 'Bericht', abschluss: 'Abschluss' }[zustand.teil]);

const inPunkt = () => { if (zustand.ansicht === 'projekt') zeichneMitFokus(); };

const tun = {
  kiFeld: (feld, an) => { schalteKiFeld(dienst.p.daten, feld, an); aendere('ki'); inPunkt(); },
  fragenUm: () => { zustand.fragenOffen = !zustand.fragenOffen; inPunkt(); },
  anhangUm: (id) => { zustand.anhangOffen = zustand.anhangOffen === id ? null : id; inPunkt(); const f = document.getElementById('linkadresse'); if (f && zustand.reiter !== 'Vorgaben') f.focus(); },
  kopiere,
  zumUmstieg: () => { Object.assign(zustand, { seite: null, reiter: 'Vorgaben', ablage: null, teil: 'umstieg', fragenOffen: false, namensfeld: false, umstieg: null }); zeichne(); zumTitel(); if (zustand.uebergabe.arten.umstieg) tun.umstiegNachsehen(); },
  zurAusgabe: () => { Object.assign(zustand, { seite: null, reiter: 'Vorgaben', ablage: null, teil: 'ausgabe', fragenOffen: false, namensfeld: false }); zeichne(); zumTitel(); },

  schaubildSpeichern: () => einmal(async () => { ladeHerunter('Datenmodell.png', await schemaAlsPng('schaubild'), 'image/png'); }),
  schemaSpeichern: () => einmal(async () => { ladeHerunter('Ablaufschema.png', await schemaAlsPng(), 'image/png'); }),
  modellSpeichern: () => ladeHerunter('DATENMODELL.md', new TextEncoder().encode(datenmodellAlsMarkdown()), 'text/markdown'),
  dateiPruefen: () => einmal(pruefeProjektdatei),
  abgewaehltIn,
  waehleAb: (id) => { if (!zustand.abgewaehlt.delete(id)) zustand.abgewaehlt.add(id); merkeAuswahl(); inPunkt(); },
  ortVerstanden: (ort) => { zustand.ortVerstanden = [...new Set([...zustand.ortVerstanden, ort])]; merke(LAGER_ORT, zustand.ortVerstanden.join(',')); zeichne(); const t = document.getElementById('starttitel'); if (t) t.focus({ preventScroll: true }); },
  fuehrungUm: () => { tun.setzeFuehrung(!zustand.fuehrung); if (zustand.fuehrung && dienst.p && zustand.ansicht === 'projekt') tun.hilfeAus(); zeichneMitFokus(); hilfe.zeichneHilfe({ immer: true }); hinweis(() => T(zustand.fuehrung ? 'fuehrung-ist-an' : 'fuehrung-ist-aus')); },
  fuehrt: () => zustand.fuehrung === true,
  fuehrungVorschlag: () => (zustand.fuehrung === undefined ? !zustand.projekte.length : zustand.fuehrung),
  // Wer sich führen lässt, bekommt den Rundgang nicht von selbst, auch später nicht.
  setzeFuehrung: (an) => {
    zustand.fuehrung = an;
    merke(LAGER_FUEHRUNG, an ? 'ja' : 'nein');
    if (an && !gangstand.rundgang) { gangstand.rundgang = true; merke('cockpit-hinweise', JSON.stringify(gangstand)); }
  },
  rundgangNeu: () => {
    zustand.gangGewuenscht = true;
    if (!dienst.p || zustand.ansicht !== 'projekt') { hinweis(() => T('rundgang-ohne-projekt')); return; }
    if (zustand.hilfeOffen) tun.hilfeAus();
    Object.assign(zustand, { teil: 'punkt', ablage: null });
    tun.zeigeReiter('Vorgaben');
    if (!document.getElementById('rundgang')) beginneRundgang();
  },

  verteile: (a) => einmal(() => verteile(a)),
  antwortdatei: (f) => tun.rohdatei('pruefung', f),
  ordneZu: (an, zuordnung = zustand.zuordnung) => { Object.assign(zustand, { zuordnen: an, zuordnung }); zeichne(); zumTitel(); },
  // Ohne eingestellten Ordner ist der Download das Speichern. Sonst ist er nur eine Kopie.
  projektdateiLaden: () => einmal(async () => { if (dienst.p.ziel || dienst.p.fremd) await alsKopie(); else await alsDownload(); }, () => T('wird-gespeichert-2')),
  zurStartseite: () => geheZumStart(),
  projekteZeigen: async () => { await geheZumStart(); if (zustand.ansicht === 'start') tun.zeigeProjekte(); },
  verschiebeKachel: (name, nachbar, dahinter) => { zustand.kachelfolge = verschobeneKacheln(zustand.kachelfolge, name, nachbar, dahinter); merke('cockpit-startkacheln', JSON.stringify(zustand.kachelfolge)); zeichne(); const k = document.querySelector('[data-kachel="' + name + '"]'); if (k) k.focus(); },
  favoritUm: (id) => { const x = zustand.projekte.find((y) => y.id === id); if (!x) return; holeFavoriten(); setzeFavoriten(mitFavorit(zustand.favoriten, id, x.daten.PROJEKT[0].name)); zeichneMitFokus(document.getElementById('favorit-' + id) ? 'favorit-' + id : 'alleprojekte'); },
  favoritenAlle: (an) => { zustand.favoritenAlle = an; zeichneMitFokus('favoritenalle'); },
  zeigeProjekte: () => { zustand.archivOffen = false; tun.zeigeSeite('projekte'); },
  // Was die Karte eines Projekts über die Übergabe an die KI wissen muss, ohne es zu öffnen
  wartetVon: (x) => wartendeAntwort({ uebergabe: tun.uebergabeVon(x.id), roh2: { plan: (dienst.p && dienst.p.id === x.id ? zustand.roh2 : eingefuegt.get(x.id) || {}).plan || '' } }, x.daten),
  // Eine eigene Seite an der Stelle, an der man ist. Wer woandershin geht, verlässt sie.
  zeigeSeite: (name) => { zustand.seite = name ? { name, ort: ortJetzt() } : null; zeichne(); zumTitel(); },
  // was: pruefung, plan oder bericht
  rohdatei: (was, datei = null) => einmal(async () => {
    const text = await leseAntwortdatei(datei);
    if (text === null) return;
    if (was === 'pruefung') Object.assign(zustand, { roh: text, zuordnung: {} }); else { zustand.roh2[was] = text; zustand.planAuf = false; }
    zeichne();
    const feld = document.getElementById({ pruefung: 'antwortfeld', plan: 'planroh', bericht: 'berichtroh', runde: 'runderoh', formulierung: 'formulierroh' }[was]);
    if (feld) feld.dispatchEvent(new Event('eingelesen'));
  }),
  setzeGeprueft: (id, an) => { setzeGeprueft(dienst.p.daten, id, an ? 'du' : null); aendere('geprueft:' + id); frische(); const h = document.getElementById('geprueft'); if (h) h.focus(); },
  setzeMitbringen: (wert, an) => { if (setzeMitbringen(dienst.p.daten, wert, an)) { aendere('mitbringen'); frische(); } },
  neuerBaustein: (id, typ) => {
    const b = neuerBaustein(dienst.p.daten, id, typ, { text: '', liste: [''], skizze: { formen: [] }, bild: null }[typ]);
    aendere('baustein:' + b.baustein_id);
    zeichne();
    const teile = document.querySelectorAll('.baustein, .skizze');
    const neues = teile[teile.length - 1];
    const f = neues.querySelector('textarea, input, .bildfeld') || neues.querySelector('button');
    if (f) { f.focus(); f.scrollIntoView({ block: 'nearest' }); }
  },
  setzeInhalt: (id, wert) => { if (setzeInhalt(dienst.p.daten, id, wert)) { aendere('baustein:' + id); frische(); } },
  entferneBaustein: async (id) => {
    const p = dienst.p;
    const b = bausteinMit(p.daten, id);
    const leer = { text: () => !String(b.inhalt || '').trim(), liste: () => !listenpunkte(b.inhalt).some((x) => x.trim()), skizze: () => !formenVon(b.inhalt).length, bild: () => !bildVon(p.daten, id) }[b.typ]();
    const name = { text: T('text'), liste: T('liste'), skizze: T('skizze'), bild: T('bild') }[b.typ];
    if (!leer && !await frage({ titel: T('entfernen-3', name), text: T('der-inhalt-wird-aus-dem'), knoepfe: [{ text: T('entfernen-2'), wert: true, klasse: 'rot' }, { text: T('abbrechen'), wert: null }] })) return;
    if (dienst.p === p && entferneBaustein(p.daten, p.anhaenge, id)) { aendere('baustein:' + id); zeichne(); }
  },
  // Die festen Felder „Skizze“ und „Bild“ sind sofort weg, „Rückgängig“ holt sie samt Inhalt zurück.
  entferneFestes: (id, typ, bausteinId) => {
    const p = dienst.p;
    const { zurueck } = mitRueckweg('baustein:' + (bausteinId || id), () => entferneFestesFeld(p.daten, p.anhaenge, id, typ, bausteinId));
    zeichneMitFokus('dazuknopf');
    hinweis(() => T(typ === 'bild' ? 'bild-ist-entfernt' : 'skizze-ist-entfernt'), zurueck);
  },
  // art: ANHANG oder BAUSTEIN
  setzeBeschreibung: (art, id, text) => { if (setzeBeschreibung(dienst.p.daten, art, id, text)) { aendere('beschreibung:' + id); frische(); } },
  setzeSkizze: (id, bausteinId, wert) => {
    const d = dienst.p.daten;
    const b = bausteinId ? bausteinMit(d, bausteinId) : null;
    // Nur das Beispiel ausgeblendet, nichts gezeichnet
    if (!formenVon(wert).length && (!b || b.ist_beispiel)) return tun.schalteBeispiel(id, bausteinId, false);
    const kennung = bausteinId || neuerBaustein(d, id, 'skizze').baustein_id;
    if (setzeInhalt(d, kennung, wert) || !bausteinId) { aendere('baustein:' + kennung); frische(); }
    return kennung;
  },
  zeigeBeispiel: (id, bausteinId) => tun.schalteBeispiel(id, bausteinId, true),
  schalteBeispiel: (id, bausteinId, an) => {
    const b = schalteBeispielskizze(dienst.p.daten, id, bausteinId, an);
    aendere('baustein:' + b.baustein_id);
    frische();
    return b.baustein_id;
  },
  entfernePunkt: (bausteinId, liste) => {
    const { zurueck } = mitRueckweg('baustein:' + bausteinId, () => setzeInhalt(dienst.p.daten, bausteinId, liste));
    frische();
    hinweis(() => T('listenpunkt-entfernt'), zurueck);
  },
  bildWaehlen: async (id, bausteinId) => { const p = dienst.p; const f = await waehleBild(); if (f && dienst.p === p) await tun.setzeBild(id, bausteinId, f); },
  setzeBild: async (id, bausteinId, f) => {
    const p = dienst.p;
    if (f.size > MAX_ANHANG) { await zuGrossMelden(id, [{ stelle: f.name, text: T('gross-erlaubt-sind-10-mb', groesseAlsText(f.size)) }]); return; }
    const medientyp = BILDARTEN.test(f.type) ? f.type : '';
    try {
      if (!medientyp) throw new Error(T('kein-bild'));
      (await createImageBitmap(f)).close();
    } catch {
      await frage({ titel: T('das-laesst-sich-nicht-als'), text: T('ist-kein-bild-das-der', f.name) });
      return;
    }
    const alt = bausteinId && bildVon(p.daten, bausteinId);
    if (alt && !await frage({ titel: T('bild-ersetzen'), text: T('wird-dabei-aus-dem-projekt', alt.name), knoepfe: [{ text: T('ersetzen'), wert: true, klasse: 'rot' }, { text: T('abbrechen'), wert: null }] })) return;
    const inhaltBytes = new Uint8Array(await f.arrayBuffer());
    if (dienst.p !== p) return;
    const a = setzeBild(p.daten, p.anhaenge, id, bausteinId, { name: f.name, medientyp, inhalt: inhaltBytes });
    aendere('baustein:' + a.baustein_id);
    inPunkt();
  },
  erinnerungAendern: async () => { const tage = await waehleTage(deuteTage(merke(LAGER_TAGE))); if (!tage) return false; merke(LAGER_TAGE, JSON.stringify(tage)); hinweis(() => T('erinnerung-gemerkt')); return true; },
  oeffneProjekt: (id) => einmal(() => oeffneAusBrowser(id), () => T('wird-geoeffnet')),
  wechsle: (id) => einmal(async () => { if (await verlasseProjekt()) await oeffneAusBrowser(id); }, () => T('wird-geoeffnet')),
  dateiOeffnen: () => einmal(async () => {
    const quellen = await waehleProjektdateien();
    if (quellen.length) await holeAlle(quellen, false);
  }),
  ordnerOeffnen: () => einmal(async () => {
    for (;;) {
      const ordner = await holeOrdner(waehleOrdner, { text: T('projektdatei-oeffnen'), wert: 'dateien' }, { schonDa: true });
      if (!ordner) return;
      let wahl = ordner;
      if (ordner !== 'dateien') {
        const quellen = await projektdateienIn(ordner);
        if (quellen.length) { await holeAlle(quellen, true); return; }
        wahl = await frage({ titel: T('in-diesem-ordner-liegt'), text: [T('projektdateien-enden-auf'), NURORDNER()], knoepfe: [{ text: T('anderen-ordner-waehlen'), wert: 'nochmal', klasse: 'blau' }, { text: T('projektdatei-oeffnen'), wert: 'dateien' }, { text: T('abbrechen'), wert: null }] });
      }
      if (wahl === 'dateien') { const einzelne = await waehleProjektdateien(); if (einzelne.length) await holeAlle(einzelne, false); }
      if (wahl !== 'nochmal') return;
    }
  }),
  // ---------- Startseite ----------
  heuteLegen: (projektId, id, an) => einmal(async () => {
    const tag = heuteTag();
    await ladeListe();
    const { voll, naechsterRang } = heuteStand(zustand.projekte, tag);
    if (an && voll) { hinweis(() => T('alle-fuenf-plaetze-sind')); zeichne(); return; }
    await aendereImHintergrund(projektId, 'heute:' + id, (d) => legeAufHeute(d, id, an ? tag : null, naechsterRang), id);
  }),
  heuteHaken: (projektId, id) => einmal(async () => {
    await ladeListe();
    const x = zustand.projekte.find((y) => y.id === projektId && !y.gesperrt);
    const e = x && eintragMit(x.daten, id);
    const art = e ? e.art : 'aufgabe';
    const ziel = (d, fertig) => (!fertig && statusMitName(d, art, 'Erledigt')) || statusListe(d, art).find((s) => s.ist_abschluss !== fertig);
    const war = !!e && istAbgeschlossen(x.daten, e);
    if (e && e.ablage === 'aktiv' && ziel(x.daten, war)) {
      const wahl = await fragOffeneTests(x.daten, id, ziel(x.daten, war).status_id);
      if (wahl === 'ansehen') { await oeffneAusBrowser(projektId); if (dienst.p && dienst.p.id === projektId) tun.zeigeTestsAn(id); return; }
      if (wahl !== 'los') return;
    }
    let vorher = null;
    let ergebnis = null;
    let nachher = '';
    const gut = await aendereImHintergrund(projektId, 'status:' + id, (d, anhaenge) => {
      const s = ziel(d, war);
      // In einem anderen Fenster kann die Aufgabe inzwischen umgestellt sein.
      if (!s || istAbgeschlossen(d, eintragMit(d, id)) !== war) return false;
      vorher = { daten: structuredClone(d), anhaenge: new Map(anhaenge) };
      ergebnis = wechsleStatus(d, id, s.status_id);
      if (ergebnis) ordneEtappen(d);
      dienst.p.haltZeit();
      nachher = d.PROJEKT[0].geaendert_am;
      return true;
    }, id);
    if (!gut || !ergebnis) return;
    hinweis(() => T('zeichen', N(e)) + (war ? T('ist-wieder-offen') : T('ist-erledigt')) + partnerSatz(ergebnis), () => einmal(() => aendereImHintergrund(projektId, 'status:' + id, (d, anhaenge) => {
      if (d.PROJEKT[0].geaendert_am !== nachher) return false;
      Object.assign(d, vorher.daten);
      d.PROJEKT[0].geaendert_am = zeitstempel();
      anhaenge.clear();
      vorher.anhaenge.forEach((b, k) => anhaenge.set(k, b));
      return true;
    }, id)));
  }),
  oeffneEintrag: (projektId, id) => einmal(async () => { await oeffneAusBrowser(projektId); if (dienst.p && dienst.p.id === projektId) tun.zeigeEintrag(id); }),
  projektarchiv: (an) => { zustand.archivOffen = an; zeichneMitFokus(); },
  // Gelöscht wird über denselben Weg wie im offenen Projekt, mit allen Rückfragen.
  archivprojektLoeschen: (id) => einmal(async () => { await imHintergrund(id, loescheProjekt); if (zustand.ansicht === 'start') await zeigeStart(); }),
  projektZurueckholen: (id) => einmal(async () => {
    await ladeListe();
    let weniger = 0;
    const gut = await aendereImHintergrund(id, 'projekt', (d) => {
      Object.assign(d.PROJEKT[0], { archiviert_am: null, geaendert_am: zeitstempel() });
      weniger = begrenzeHeute(zustand.projekte.filter((x) => x.id !== id), d);
    });
    if (gut && weniger) hinweis(() => T('wieder-zur-auswahl-weil', mehrzahl(weniger, T('aufgabe-steht'), T('aufgaben-stehen'))));
  }),
  projektArchivieren: () => einmal(async () => {
    const p = dienst.p;
    const { id } = p;
    const q = p.daten.PROJEKT[0];
    if (!await team.darfArchivieren(p) || dienst.p !== p) return;
    Object.assign(q, { archiviert_am: zeitstempel(), geaendert_am: zeitstempel() });
    aendere('projekt');
    const zu = await verlasseProjekt();
    if (!zu) { q.archiviert_am = null; aendere('projekt'); return; }
    await zeigeStart();
    if (zu === 'verworfen') { hinweis(() => T('ist-nicht-archiviert-es', q.name)); return; }
    hinweis(() => (zustand.fuehrung ? T('fuehrung-geschafft') + ' ' : '') + T('ist-archiviert-2', q.name), () => tun.projektZurueckholen(id));
  }),
  projektLoeschen: () => einmal(loescheProjekt),
  neu: () => einmal(async () => { if (await verlasseProjekt()) { await ladeListe(); zustand.ansicht = 'neu'; zeichne(); } }),
  abbrechen: () => geheZumStart(),
  waehleOrdner: () => holeOrdner(waehleOrdner),
  anlegen: (angaben, ordner, passwort, meldePasswort, fuehrt = !!zustand.fuehrung) => einmal(async () => {
    const falsch = passwort ? pruefePasswort(passwort.eins, passwort.zwei) : '';
    if (falsch) { meldePasswort(falsch); return; }
    // Ein anderes Fenster kann das Hauptprojekt inzwischen geändert oder gelöscht haben.
    await ladeListe();
    if (angaben.art === 'teil' && !team.hauptMit(angaben.hauptId)) { await frage({ titel: T('das-hauptprojekt-ist-nicht'), text: T('es-wurde-inzwischen') }); return; }
    const daten = neuesProjekt(angaben);
    if (angaben.art !== 'einzel') setzeProjektart(daten, angaben.art, { haupt: team.hauptMit(angaben.hauptId), zustaendig: angaben.zustaendig, abdruck: angaben.art === 'teil' ? team.abdruckVon(angaben.hauptId) : null });
    if (passwort) sicherung.merke(daten.PROJEKT[0].projekt_id, await neuesGeheimnis(passwort.eins));
    zustand.neuHalb = undefined;
    tun.setzeFuehrung(fuehrt);
    zustand.kiblase = { id: daten.PROJEKT[0].projekt_id };
    const { satz, grund } = await lege(neuerSatz(daten, { offen: ['projekt'] }), new Map());
    await ladeListe();
    merkeHerkunft(satz.id, 'hier');
    oeffneSatz(satz, new Map(), grund);
    if (ordner) await melde(await dienst.setzeZiel((await zielImOrdner(ordner, daten.PROJEKT[0].name, satz.id, bekanntesGeheimnis)).ziel));
    await belegt.beimOeffnen();
  }),
  // Das Original wird dabei nur gelesen. Die Kopie entsteht, bevor das Fenster geleert wird.
  projektKopieren: () => einmal(async () => {
    const p = dienst.p;
    const name = await kopiedialog(p.daten, zustand.projekte.map((x) => x.daten.PROJEKT[0].name).concat(p.daten.PROJEKT[0].name), !!sicherung.geheimnis(p.id));
    if (!name || dienst.p !== p) return;
    const kopie = kopieVon(p.daten, p.anhaenge, name);
    // Was als vertraulich abgewählt war, bleibt es auch in der Kopie.
    const ab = [...zustand.abgewaehlt].map((id) => kopie.neu.get(id)).filter(Boolean);
    if (!await verlasseProjekt()) return;
    const { satz, grund } = await lege(neuerSatz(kopie.daten, { offen: ['projekt'] }), kopie.anhaenge);
    if (ab.length) merke('cockpit-abgewaehlt-' + satz.id, JSON.stringify(ab));
    // Die Kopie eines fremden Projekts bleibt fremd.
    if (istVertraut(p.id)) merkeHerkunft(satz.id, 'hier');
    await ladeListe();
    zustand.kopie = satz.id;
    oeffneSatz(satz, kopie.anhaenge, grund);
    await belegt.beimOeffnen();
    if (dienst.p && dienst.p.id === satz.id) { zeichne(); const h = document.getElementById('kopiehinweiszu'); if (h) h.focus(); }
  }),
  vielleichtFremd: () => !!dienst.p && !istVertraut(dienst.p.id),
  fremdVerstanden: () => { merkeHerkunft(dienst.p.id, 'verstanden'); zeichne(); const f = document.getElementById('holen') || document.getElementById('suchbeginn') || document.querySelector('main h1, main h2'); if (f) f.focus({ preventScroll: true }); },
  kopiehinweisZu: () => { zustand.kopie = null; zeichne(); const f = document.getElementById('haupttext'); if (f) f.focus(); },
  // Wer den Reiter wechselt, findet danach in jedem wieder die Liste. Was gerade geholt ist und noch wartet, bleibt stehen.
  zeigeReiter: (name) => { zustand.stufe = Object.fromEntries(Object.entries(zustand.stufe).filter(([r, s]) => !['teilstaende', 'standabgeben'].includes(s) && !(r === name && zustand.reiter === name))); Object.assign(zustand, { seite: null, reiter: name, ablage: null, gesucht: null, bleibt: null, fragenOffen: false, namensfeld: false, kaertchen: null, mehrFelder: null, anhangOffen: null, bearbeitet: null, neu: null, durchSelbst: null, durchEinzeln: null, uebergabeOffen: null, pmDanach: null }); if (name === 'Vorgaben') zustand.teil = 'punkt'; if (name === 'Entwürfe') zustand.wahl[name] = null; tun.waehleNeu(); zeichne(); const k = document.querySelector('.reiter[data-reiter="' + name + '"]'); if (k) k.focus(); },
  ichAendern: async () => {
    const p = dienst.p;
    const neu = await ichdialog(p.daten.PROJEKT[0]);
    if (neu && dienst.p === p && setzeIch(p.daten, neu)) { aendere('ich'); zeichne(); hinweis(() => T('name-gemerkt')); }
  },
  verschiebeReiter: (name, nachbar, dahinter) => { if (verschiebeReiter(dienst.p.daten, name, nachbar, dahinter)) { aendere('reiter'); zeichne(); const k = document.querySelector('.reiter[data-reiter="' + name + '"]'); if (k) k.focus(); } },
  waehlePunkt: (id) => { Object.assign(zustand, { punkt: id, teil: 'punkt', anhangOffen: null, grade: null, zuletzt: null }); zeichne(); const k = document.querySelector('.punkt.aktiv'); if (k) k.focus(); },
  zielhinweisZu: () => { dienst.p.daten.PROJEKT[0].zielhinweis_zu_am = zeitstempel(); aendere('zielhinweis'); zeichne(); const f = document.getElementById('haupttext'); if (f) f.focus(); },
  schreibe: (id, text) => { if (setzeText(dienst.p.daten, id, text)) { aendere('text:' + id); frische(); } },
  dateienWaehlen: async (id) => { const p = dienst.p; const dateien = await waehleAnhaenge(); if (dienst.p === p) await tun.haengeAn(id, dateien); },
  haengeAn: async (id, dateien) => {
    const p = dienst.p;
    const zuGross = [];
    for (const f of dateien) {
      if (f.size > MAX_ANHANG) { zuGross.push({ stelle: f.name, text: T('gross-erlaubt-sind-10-mb', groesseAlsText(f.size)) }); continue; }
      try {
        const inhaltBytes = new Uint8Array(await f.arrayBuffer());
        if (dienst.p !== p) return;
        const a = fuegeDateiHinzu(p.daten, p.anhaenge, id, { name: f.name, medientyp: f.type, inhalt: inhaltBytes });
        aendere('anhang:' + a.anhang_id);
      } catch { zuGross.push({ stelle: f.name, text: T('liess-sich-nicht-lesen') }); }
    }
    if (dateien.length > zuGross.length) zustand.anhangOffen = null;
    inPunkt();
    if (zuGross.length) await zuGrossMelden(id, zuGross);
  },
  sichereAnhang: (a) => {
    const x = dienst.p.anhaenge.get(a.anhang_id);
    if (x) ladeHerunter(a.name, x);
    else frage({ titel: T('der-inhalt-fehlt'), text: T('steht-in-der-liste-aber', a.name) });
  },
  // Öffnet die Datei in einem neuen Reiter. Die Adresse gilt nur kurz und nur in diesem Browser.
  oeffneAnhang: (a) => {
    const x = dienst.p.anhaenge.get(a.anhang_id);
    if (!x) return tun.sichereAnhang(a);
    const adresse = URL.createObjectURL(new Blob([x], { type: a.medientyp }));
    window.open(adresse, '_blank', 'noopener');
    setTimeout(() => URL.revokeObjectURL(adresse), 60000);
  },
  entferneAnhaenge: async (id) => {
    const p = dienst.p;
    const liste = anhaengeVon(p.daten, id);
    if (liste.length) {
      if (!await frage({ titel: T('anhaenge-entfernen-frage'), text: T('anhaenge-entfernen-text', liste.map((a) => a.name).join(', ')), knoepfe: [{ text: T('entfernen-2'), wert: true, klasse: 'rot' }, { text: T('abbrechen'), wert: null }] }) || dienst.p !== p) return;
      for (const a of liste) entferneAnhang(p.daten, p.anhaenge, a.anhang_id);
      aendere('anhang:' + id);
    }
    zustand.anhangOffen = null;
    zeichneMitFokus('dazuknopf');
  },
  entferneAnhang: async (a) => {
    const ja = await frage({ titel: T('anhang-entfernen'), text: T('wird-aus-dem-projekt', a.name), knoepfe: [{ text: T('entfernen-2'), wert: true, klasse: 'rot' }, { text: T('abbrechen'), wert: null }] });
    if (ja && entferneAnhang(dienst.p.daten, dienst.p.anhaenge, a.anhang_id)) { aendere('anhang:' + a.anhang_id); zeichne(); }
  },
};

belegt = belegungsaktionen({ dienst, zustand, tun, merke, erlaubt: (ziel, fragen) => ziele.erlaubt(ziel, fragen), aendere, zeichne, hinweis, einmal });
tun.meinName = belegt.name;
const schutz = passwortaktionen({ tresor: sicherung, dienst, tun, aendere, einmal, hinweis, zeichne, zeigeStart, verlasseProjekt, melde, raeumeFenster, imFormular: () => zustand.ansicht === 'neu', vergissEingefuegt: (id) => { vergissHalbes(id); tun.vergissFluechtiges(id); tun.vergissAusgabe(); tun.vergissOrdner(id, true); vergissMerker(); Object.assign(zustand, leererInhalt()); }, dateiStimmt, formatErlaubt });
const team = teamaktionen({ zustand, dienst, sicherung, aendere, zeichneMitFokus, hinweis, ladeListe, einmal, lies, hole });
Object.assign(tun, team);
Object.assign(tun, linkaktionen({ zustand, dienst, tun, aendere, zeichne, zeichneMitFokus, hinweis }));
Object.assign(tun, teilstandaktionen({ zustand, dienst, sicherung, tun, aendere, mitRueckweg, einmal, zeichne, zeichneMitFokus, zumTitel, hinweis }));
Object.assign(tun, tauschordneraktionen({ zustand, dienst, sicherung, tun, aendere, einmal, zeichneMitFokus, hinweis }));
Object.assign(tun, nachsehaktionen({ zustand, dienst, tun, einmal, hinweis, frischeListe: () => frischeListe() }));
Object.assign(tun, abgabeaktionen({ zustand, dienst, sicherung, tun, aendere, mitRueckweg, einmal, zeichne, zeichneMitFokus, zumTitel, hinweis }));
Object.assign(tun, eintragsaktionen({ zustand, dienst, tun, aendere, mitRueckweg, zeichne, zeichneMitFokus, frische, zumTitel, hinweis, ladeListe, merkeSortierung }));
Object.assign(tun, pmaktionen({ zustand, dienst, tun, aendere, mitRueckweg, zeichne, zeichneMitFokus, zumTitel, hinweis }));
Object.assign(tun, pmkiaktionen({ zustand, dienst, tun, aendere, mitRueckweg, zeichne, zeichneMitFokus, zumTitel, hinweis, kopiere, waehleTextdatei: leseAntwortdatei, waehleDateien: () => waehleAnhaenge(''), waehleKalenderdateien: () => waehleAnhaenge('.ics,text/calendar') }));
Object.assign(tun, suchaktionen({ zustand, dienst, tun, aendere, zeichne, zeichneMitFokus, zumTitel, hinweis, kopiere }));
Object.assign(tun, wegaktionen({ zustand, dienst, tun, aendere, mitRueckweg, zeichne, zeichneMitFokus, frische, zumTitel, hinweis, merke, geschuetzt: () => !!sicherung.geheimnis(dienst.p.id), waehleBildDateien: waehleBilder, pruefeBilder }));
Object.assign(tun, rundenaktionen({ zustand, dienst, tun, aendere, mitRueckweg, zeichne, zeichneMitFokus, zumTitel, hinweis, waehleBildDateien: waehleBilder, pruefeBilder }));
Object.assign(tun, planaktionen({ zustand, dienst, tun, aendere, mitRueckweg, zeichne, zeichneMitFokus, frische, hinweis, kopiere, waehleBildDateien: waehleBilder, pruefeBilder, zeigeBildGross }));
Object.assign(tun, verknuepfungsaktionen({ zustand, dienst, tun, aendere, mitRueckweg, zeichneMitFokus, frische, hinweis }));
Object.assign(tun, berichtsaktionen({ zustand, dienst, tun, einmal, aendere, mitRueckweg, zeichne, zeichneMitFokus, zumTitel, hinweis, kopiere, waehleDateien: () => waehleAnhaenge('') }));
Object.assign(tun, ausgabeaktionen({ zustand, dienst, tun, zeichne, zeichneMitFokus, einmal, mitRueckweg, hinweis, frischeListe, holeOrdner, kopiere, hauptWarnung, geschuetzt: () => !!sicherung.geheimnis(dienst.p.id), team }));

// tu bekommt Daten und Anhänge. Liefert es false, hat sich inzwischen etwas geändert, und nichts wird geschrieben.
// aufgabe: Kennung, wenn es um eine Aufgabe geht. Sie kann in einem anderen Fenster gelöscht worden sein.
async function aendereImHintergrund(projektId, schluessel, tu, aufgabe = null) {
  let hindernis = 'zu';
  const mitVerlauf = (p) => { merkeVonHierGeholtes(p.daten, tun.offenesHaupt()); const vorher = structuredClone(p.daten); const gut = tu(p.daten, p.anhaenge); if (gut !== false) schreibeVerlauf(vorher, p.daten); return gut; };
  await imHintergrund(projektId, async (p) => {
    const e = aufgabe && eintragMit(p.daten, aufgabe);
    if (aufgabe && (!e || e.ablage !== 'aktiv')) hindernis = 'weg';
    else if (await weichtDateiAb(p)) hindernis = 'aussen';
    else if (mitVerlauf(p) === false) hindernis = 'veraltet';
    else { aendere(schluessel); hindernis = ''; }
  });
  if (zustand.ansicht !== 'start') return false;
  await ladeListe();
  zeichneMitFokus('heutetitel');
  if (hindernis === 'veraltet') hinweis(() => T('das-projekt-wurde'));
  if (hindernis === 'weg') hinweis(() => T('diese-aufgabe-gibt-es'));
  if (hindernis === 'aussen' && await frage({ titel: T('die-projektdatei-wurde'), text: T('deshalb-wurde-hier-nichts'), knoepfe: [{ text: T('projekt-oeffnen'), wert: true, klasse: 'blau' }, { text: T('abbrechen'), wert: null }] })) await oeffneAusBrowser(projektId);
  return !hindernis;
}

// Steht genau dieser Stand wirklich lesbar in der verbundenen Datei?
async function dateiStimmt(p) {
  try {
    if (!await ziele.erlaubt(p.ziel, true, true)) return false;
    const { gelesen } = await liesAussen(p);
    return !!gelesen && gleicherSchutz(sicherung.geheimnis(p.id), gelesen.geheimnis) && gleicherInhalt(p, gelesen);
  } catch { return false; }
}

// Löscht das Projekt nur aus diesem Browser. Dateien im Ordner bleiben liegen.
async function loescheProjekt() {
  const p = dienst.p;
  const name = p.daten.PROJEKT[0].name;
  await dienst.sichere();
  if (p.offen.size && p.ziel && !p.fremd) await dienst.speichereDatei();
  await dienst.pruefeFremd(p);
  if (p.fremd) { await entscheideFremd(); return; }
  // Erst nachsehen: Die Datei kann gelöscht, verschoben oder außerhalb geändert worden sein.
  const sicher = p.ziel && !p.offen.size && await dateiStimmt(p);
  const zu = { text: T('abbrechen'), wert: null };
  const teile = artVon(p) === 'haupt' ? teilprojekteVon(zustand.projekte, p.id).length : 0;
  const wahl = await frage({
    titel: T('loeschen-frage', name),
    text: [...(teile ? [teilezahl(teile)] : []), ...(sicher ? [el('p', {}, T('verschwindet-aus-browser') + ' ', el('b', {}, T('projektdatei-bleibt-liegen')), ' ' + T('damit-wieder-oeffnen'))]
      : [T('es-verschwindet-aus-diesem-2', p.offen.size ? T('noch-nicht-in-einer', mehrzahl(p.offen.size, T('aenderung-steht'), T('aenderungen-stehen')), p.offen.size === 1 ? T('waere') : T('waeren')) : p.ziel ? T('die-projektdatei-fehlt-im', p.ziel.name) : T('die-projektdatei-liegt-nur')), T('speichere-vorher-eine-2')])],
    knoepfe: [...(sicher ? [] : [{ text: T('erst-eine-kopie-speichern'), wert: 'kopie', klasse: 'blau' }]), { text: sicher ? T('projekt-loeschen-2') : T('ohne-kopie-loeschen'), wert: 'weg', klasse: 'rot' }, zu],
  });
  if (!wahl || dienst.p !== p) return;
  if (wahl === 'kopie') {
    if (!await alsKopie()) return;
    if (!await frage({ titel: T('ist-die-kopie-angekommen'), text: T('sieh-in-deinem-download'), knoepfe: [{ text: T('ja-jetzt-loeschen'), wert: true, klasse: 'rot' }, zu] })) return;
  }
  dienst.stoppe();
  await dienst.reihe;
  await dienst.pruefeFremd(p);
  if (p.fremd) { await entscheideFremd(); return; }
  await dienst.loesche();
  vergissHalbes(p.id);
  tun.vergissUebergabe(p.id);
  await tun.vergissOrdner(p.id, true);
  raeumeFenster(true);
  await zeigeStart();
  hinweis(() => T('ist-aus-diesem-browser-2', name));
}

// ---------- Anzeige ----------

let hinweisUhr = null;

// Große Dateien bleiben, wo sie sind. Angeboten wird ein Link oder Pfad.
async function zuGrossMelden(id, punkte) {
  const link = await frage({ titel: T('nicht-angehaengt'), text: T('lass-grosse-dateien-wo-sie'), punkte, knoepfe: [{ text: T('link-oder-pfad-eintragen'), wert: true, klasse: 'blau' }, { text: T('schliessen'), wert: null }] });
  if (!link || zustand.ansicht !== 'projekt') return;
  if (eintragMit(dienst.p.daten, id).art === 'vorgabe') Object.assign(zustand, { punkt: id, teil: 'punkt' });
  zustand.anhangOffen = id;
  zeichne();
  const f = document.getElementById('linkadresse');
  if (punkte.length === 1) { const n = document.getElementById('linkname'); n.value = punkte[0].stelle; n.dispatchEvent(new Event('input')); }
  f.focus();
}

const raeumeHinweis = () => document.querySelectorAll('.hinweis').forEach((x) => x.remove());

// Der gedrückte Knopf ist weg. Ohne neuen Platz stünde die Tastatur wieder ganz am Anfang der Seite.
function nieOhneFokus() {
  if (document.activeElement && document.activeElement !== document.body) return;
  const f = document.querySelector('.offenstelle, .zeile.gewaehlt .zeilenknopf, .zweiteilig > main h1, main h1');
  if (!f) return;
  if (!f.matches('button') && !f.hasAttribute('tabindex')) f.tabIndex = -1;
  f.focus({ preventScroll: true });
}
// Lang sichtbare Meldungen wechseln mit der Sprache. text ist deshalb eine Funktion, die den Satz jedes Mal neu bildet.
// bleibt: verschwindet nicht, nur weil jemand weiterschreibt
// ansehen: führt zu dem, was gerade entstanden ist. Der Knopf steht vor „Rückgängig“.
function hinweis(text, zurueck = null, gut = false, bleibt = false, ansehen = null) {
  raeumeHinweis();
  const h = el('div', { klasse: 'hinweis' + (zurueck ? ' mitrueckweg' : '') + (gut ? ' gut' : ''), role: 'status' }, gut ? symbol('haken', 20) : null, el('span', { klasse: 'hinweistext' }, inOberflaeche(text)), ansehen ? knopf(T('ansehen'), () => { h.remove(); ansehen(); }, '', { id: 'hinweis-ansehen' }) : null, zurueck ? knopf(T('rueckgaengig'), () => { h.remove(); zurueck(); nieOhneFokus(); }, '', { id: 'hinweis-zurueck' }) : null, knopf(T('schliessen'), () => h.remove(), ''));
  h.seit = Date.now();
  h.text = text;
  h.bleibt = bleibt;
  document.body.append(h);
  // So viel Platz lässt die Seite unten frei, damit sich jeder Knopf über die Meldung schieben lässt.
  document.documentElement.style.setProperty('--meldung', h.offsetHeight + 'px');
  clearTimeout(hinweisUhr);
  // Die Uhr hält die Meldung nicht fest. An „Rückgängig“ hinge sonst der alte Stand, auch nach dem Sperren.
  hinweisUhr = setTimeout(raeumeHinweis, zurueck || bleibt ? 30000 : 12000);
}

function uebersetzeHinweise() {
  for (const h of document.querySelectorAll('.hinweis')) {
    // Gibt es das Genannte inzwischen nicht mehr, bleibt der Satz, wie er ist.
    try { h.querySelector('.hinweistext').textContent = inOberflaeche(h.text); } catch { continue; }
    for (const k of h.querySelectorAll('button')) k.textContent = T({ 'hinweis-ansehen': 'ansehen', 'hinweis-zurueck': 'rueckgaengig' }[k.id] || 'schliessen');
  }
}

// Wer weiterschreibt, braucht die Bestätigung vom letzten Schritt nicht mehr.
document.addEventListener('input', () => { for (const h of document.querySelectorAll('.hinweis.gut, .hinweis:not(.mitrueckweg)')) if (!h.bleibt) h.remove(); }, true);

// Der zweite Klick eines Doppelklicks darf nicht den Knopf treffen, der gerade erst an derselben Stelle erschienen ist.
// Sonst wäre ein Vorschlag entschieden, den niemand gesehen hat.
let zuletztGeklickt = null;
document.addEventListener('click', (e) => {
  const k = e.target instanceof Element ? e.target.closest('main button') : null;
  if (k && e.detail > 1 && k !== zuletztGeklickt && (k.closest('#offenes, #punkttun') || k.classList.contains('blau'))) { e.preventDefault(); e.stopPropagation(); return; }
  zuletztGeklickt = k;
}, true);

// ---------- Hilfe ----------

const hilfe = hilfeaktionen({ dienst, zustand, tun, merke, feld: hilfefeld, seitenname, seitenort: () => ortJetzt() + '|' + eigeneSeite(), zeichneStand, inhalt, erlaubt: () => !eigeneSeite(), stoerung: (jede = false) => { const p = dienst.p; return p && (jede || p.fremd || p.grund || p.browserFehler) ? warntext(p) : ''; }, einOranger: nurEinOranger, gewechselt: () => taste.merkeSeite(seiteJetzt()), geschuetzt: () => !!(dienst.p && zustand.ansicht === 'projekt' && sicherung.geheimnis(dienst.p.id)) });
setzeDialoghilfe((texte) => { const z = texte.map((x) => hilfe.loesung(x)).find(Boolean); return z ? dialoghilfe(z) : null; }, (id) => kapitelImDialog(hilfe.kapitel(id)));

// Verdeckt die Hilfe die Arbeit, will auch zurück, wer den Reiter drückt, von dem er kam.
app.addEventListener('click', (e) => { if (zustand.hilfeOffen && e.target instanceof Element && e.target.closest('.reiter, .trefferzeile, #zurausgabe, #zuProjekten, #verlaufknopf')) tun.hilfeWeg(); });

const richteNeu = () => { ordne(); hilfe.zeichneHilfe(); const b = document.getElementById('blase'); if (b && b.richte) b.richte(); };
const rand = fussleiste({ merke, vergiss: (name) => { try { localStorage.removeItem(name); } catch { /* dann war nichts gemerkt */ } }, nachher: richteNeu, zeigeTasten: () => tun.zeigeSeite('tasten'), sprache: { gilt: oberflaechensprache, setze: wechsleSprache } });
app.after(rand.leiste);

// Schaltet sofort um. Halb Getipptes, Aufgeklapptes, Schreibmarke und Rollstand bleiben. Am Projekt ändert sich nichts.
function beschrifte() {
  document.documentElement.lang = oberflaechensprache();
  geraet.richte();
  hilfefeld.setAttribute('aria-label', zustand.ablaufOffen ? T('ablauf') : T('hilfe'));
  app.querySelector('.sprunglink').textContent = TEXT_RAND.sprung;
}
function wechsleSprache(k) {
  if (k === oberflaechensprache()) return;
  const felder = [...inhalt.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=file]), textarea')].map((f, i) => ({ id: f.id, i, wert: f.value, marke: f.type === 'text' || f.tagName === 'TEXTAREA' ? [f.selectionStart, f.selectionEnd] : null, hoehe: f.style.height, oben: f.scrollTop }));
  const offen = [...inhalt.querySelectorAll('details')].map((x) => x.open);
  // Auch was man auf „Neues Projekt“ nur gewählt hat, zum Beispiel „Ohne KI“
  if (zustand.ansicht === 'neu' && tun.neuStand) zustand.neuHalb = tun.neuStand();
  setzeSprache(k);
  merke('cockpit-sprache', k);
  beschrifte();
  zeichne();
  uebersetzeHinweise();
  const neu = [...inhalt.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=file]), textarea')];
  for (const f of felder) { if (f.id === 'quelle') continue; const x = f.id ? document.getElementById(f.id) : neu.length === felder.length ? neu[f.i] : null; if (!x) continue; if (x.value !== f.wert) x.value = f.wert; if (f.hoehe) x.style.height = f.hoehe; x.scrollTop = f.oben; if (f.marke) x.setSelectionRange(...f.marke); }
  const zu = [...inhalt.querySelectorAll('details')];
  if (zu.length === offen.length) zu.forEach((x, i) => { x.open = offen[i]; });
  hilfe.zeichneHilfe({ immer: true });
  rand.male();
}
beschrifte();
starteGeruest({ inhalt, kopf, warnung, haupt, hilfe: hilfefeld, fuss: rand.leiste, merke, beimScrollen: richteBlase, hilfeNeu: () => hilfe.zeichneHilfe() });

let seiteAlt = '';
const ortJetzt = () => { const p = dienst.p; return [zustand.ansicht, zustand.ansicht === 'start' ? '' : p && p.id, zustand.reiter, zustand.ablage, zustand.stufe[zustand.reiter], ...(zustand.reiter === 'Vorgaben' ? [zustand.teil, zustand.punkt] : [])].join('|'); };
const eigeneSeite = () => (zustand.seite && zustand.seite.ort === ortJetzt() ? zustand.seite.name : '');
let ankunftUhr = null;

// ---------- Zurück-Taste des Browsers ----------

let warNeu = false;
function seiteJetzt() {
  const p = dienst.p;
  const { ansicht, reiter, ablage, archivfilter, teil, punkt, uebergabeOffen } = zustand;
  const ersetzt = warNeu && ansicht === 'projekt';
  warNeu = ansicht === 'neu';
  const grund = ansicht === 'start' ? 'start|' + eigeneSeite() : ortJetzt() + '|' + eigeneSeite();
  const h = hilfe.lage();
  return { grund, hilfe: h, ort: grund + (h ? '|Hilfe|' + JSON.stringify(h) : ''), start: ansicht === 'start' && !eigeneSeite() && !h, ersetzt, ansicht, id: ansicht === 'projekt' && p ? p.id : null, seite: eigeneSeite(), lage: { reiter, ablage, archivfilter, teil, punkt, uebergabeOffen, stufe: { ...zustand.stufe }, wahl: { ...zustand.wahl } } };
}
async function geheZurueck(s) {
  // Bleibt die Arbeit gleich und ändert sich nur die Hilfe, wird sie nicht neu gebaut.
  if (seiteJetzt().grund !== s.grund && !await geheZurSeite(s)) return false;
  hilfe.stelleLage(s.hilfe);
  return true;
}
async function geheZurSeite(s) {
  if (zustand.beschaeftigt) { hinweis(() => T('einen-moment-es-wird-noch')); return false; }
  if (s.ansicht !== 'projekt') {
    if (zustand.ansicht !== s.ansicht) { if (s.ansicht === 'neu') await tun.neu(); else await geheZumStart(); }
    if (zustand.ansicht !== s.ansicht) return false;
    zustand.seite = s.seite ? { name: s.seite, ort: ortJetzt() } : null;
    zeichne();
    return true;
  }
  if (!dienst.p || dienst.p.id !== s.id || zustand.ansicht !== 'projekt') await (dienst.p && zustand.ansicht === 'projekt' ? tun.wechsle(s.id) : tun.oeffneProjekt(s.id));
  if (!dienst.p || dienst.p.id !== s.id) return zustand.ansicht === 'start';
  // Was inzwischen gelöscht ist, wird nicht mehr angewählt.
  const d = dienst.p.daten;
  const gibt = (id) => d.EINTRAG.some((e) => e.eintrag_id === id && e.ablage !== 'papierkorb');
  Object.assign(zustand, s.lage, { stufe: { ...s.lage.stufe }, wahl: Object.fromEntries(Object.entries(s.lage.wahl).map(([k, id]) => [k, id && !gibt(id) ? null : id])), gesucht: null, kaertchen: null });
  if (!gibt(zustand.punkt)) { const erste = vorgabenListe(d)[0]; zustand.punkt = erste ? erste.eintrag.eintrag_id : null; }
  zustand.seite = s.seite ? { name: s.seite, ort: ortJetzt() } : null;
  zeichne();
  if (zustand.testrueck && zustand.reiter === 'Tests') { tun.zumTestZurueck(zustand.testrueck); zustand.testrueck = null; }
  return true;
}
// Eine offene Rückfrage geht zu wie mit Escape. Die Seite bleibt.
function schliesseOffenes() {
  const d = [...document.querySelectorAll('dialog[open]')].pop();
  if (!d) return false;
  if (d.dispatchEvent(new Event('cancel', { cancelable: true }))) d.close();
  return true;
}
const taste = zuruecktaste({ verlauf: history, horche: (tu) => addEventListener('popstate', (e) => tu(e.state)), gehe: geheZurueck, stoert: schliesseOffenes });

// Halb getippte Schritte beim Testen, je Projekt und Feld
const halbeSchritte = new Map();
let gezeichnetesProjekt = null;
let ortAlt = '';
let ankunftAlt = '';
function zeichne() { inOberflaeche(zeichneJetzt); tun.nimmVerwaisteLinks(); tun.nachsehenBeimOeffnen(); }
// Halb getippte neue Einträge, je Projekt und Feld. Nur in diesem Fenster.
const halbeEintraege = new Map();
const aufgeklappt = (x) => x.textContent + '|' + (x.parentElement.dataset.seite || '');
function zeichneJetzt() {
  setzePmWorte(dienst.p && istPm(dienst.p.daten));
  const p = dienst.p;
  if (p && zustand.ansicht === 'projekt') { vergissAlteStufen(p.daten, zustand); vergissAlteAustauschseiten(p.daten, zustand); }
  // In einem anderen Reiter ist das Suchfeld der Liste leer.
  if (zustand.listensuche && zustand.listensuche.reiter !== zustand.reiter) zustand.listensuche = null;
  // Halb Getipptes in Feldern, die erst mit einem Knopf gelten, übersteht den Neuaufbau.
  for (const f of inhalt.querySelectorAll('input[data-fuer]')) { if (f.value.trim()) halbeEintraege.set(f.dataset.fuer, f.value); else halbeEintraege.delete(f.dataset.fuer); }
  const halb = [...inhalt.querySelectorAll('[data-halb]')].filter((f) => f.value).map((f) => [gezeichnetesProjekt + '|' + f.id.replace(/^d-/, ''), f.value]);
  const anderes = gezeichnetesProjekt !== (p && zustand.ansicht === 'projekt' ? p.id : null);
  gezeichnetesProjekt = p && zustand.ansicht === 'projekt' ? p.id : null;
  if (anderes) zustand.code = null;
  // Aufgeklapptes bleibt offen, solange dieselbe Seite nur neu gezeichnet wird.
  const seite = [seitenname(), zustand.punkt, zustand.stufe[zustand.reiter], Object.values(zustand.uebergabe.arten).map((x) => x.nr), zustand.uebergabeOffen && zustand.uebergabeOffen.nr].join('|');
  const offen = seite === seiteAlt ? [...inhalt.querySelectorAll('details[open] > summary')].map(aufgeklappt) : [];
  // Ein Hinweis gehört zu der Seite, auf der er entstand. Beim Wechsel auf eine andere geht er, außer er ist gerade erst erschienen.
  if (seite !== seiteAlt) for (const h of document.querySelectorAll('.hinweis')) if (!h.bleibt && Date.now() - h.seit > 300) h.remove();
  seiteAlt = seite;
  const rollAlt = rollstand();
  const eigene = eigeneSeite();
  const ort = ortJetzt() + '|' + eigene;
  if (ortAlt && ort !== ortAlt) tun.hilfeWeg();
  gibBilderFrei();
  setzeRechtschreibung(!(p && sicherung.geheimnis(p.id)));
  frischAlt = '';
  zeichneStand();
  const name = p ? p.daten.PROJEKT[0].name : '';
  document.title = name ? T('projekt-cockpit-2', name) : T('projekt-cockpit');
  if (zustand.ansicht === 'projekt' && p) {
    // In der Liste steht der Stand vom letzten Laden. Für das offene Projekt gilt, was gerade zu sehen ist.
    const alle = [...zustand.projekte.filter((x) => x.id !== p.id), { id: p.id, daten: p.daten }].sort(nachName);
    const ansicht = eigene === 'tasten' ? ansichtTasten(tun) : ansichtProjekt(p, zustand, tun);
    const istFelder = [ansicht].flat(9).filter((x) => x instanceof Element).flatMap((x) => [...x.querySelectorAll('[data-ist]')]).map((x) => x.dataset.ist);
    inhalt.replaceChildren(...baueSeite(ansicht, { leiste: reiterleiste(p, zustand.reiter, alle, tun, !!sicherung.geheimnis(p.id)), weg: wegleiste(p.daten, tun, zustand), kacheln: !eigene && zeigtNaechstes(p.daten) ? kachelleiste(p.daten, tun) : null, davor: [...(!eigene && zeigtNaechstes(p.daten) ? [naechsterKasten(p.daten, zustand, tun)] : []), !eigene && zustand.kopie === p.id ? kopiehinweis(tun.kopiehinweisZu) : null, teamhinweis(p.daten, alle, tun), eigene ? null : offenerIstText(p.daten, zustand, tun, istFelder)].filter(Boolean) }));
    gezeigteLage = lageVon(p);
  } else if (zustand.ansicht === 'neu') {
    inhalt.replaceChildren(...baueSeite(ansichtNeu(kannOrdner(), tun, zustand.neuHalb)));
    document.getElementById('typ-anwendung').focus();
  }
  else if (eigene === 'tasten') inhalt.replaceChildren(...baueSeite(ansichtTasten(tun)));
  else inhalt.replaceChildren(...baueSeite((eigene === 'projekte' ? ansichtProjekte : ansichtStart)(zustand.projekte, { ordner: kannOrdner(), ohneSicherung: zustand.ohneSicherung, aeltereVersion: zustand.aeltereVersion, archivOffen: zustand.archivOffen, kachelfolge: zustand.kachelfolge, ortVerstanden: zustand.ortVerstanden, favoriten: zustand.favoriten, favoritenAlle: zustand.favoritenAlle, favoritenWeg: zustand.favoritenWeg }, tun)));
  // Der Hinweis zu einem verschwundenen Favoriten steht einmal da, bis die Startseite verlassen wird.
  if (zustand.ansicht !== 'start' || eigene) zustand.favoritenWeg = [];
  // Eingefügter Code bleibt nur, solange seine Seite offen ist.
  if (zustand.code && !document.getElementById('codekasten')) zustand.code = null;
  if (offen.length) for (const x of inhalt.querySelectorAll('details > summary')) if (offen.includes(aufgeklappt(x)) && !x.classList.contains('knopf')) x.parentElement.open = true;
  // Gibt es das Feld gerade nicht, wartet ein halber Schritt, bis sein Test wieder da ist.
  for (const [k, wert] of [...halb, ...halbeSchritte]) {
    const [von, kurz] = k.split('|');
    const felder = von !== gezeichnetesProjekt ? [] : [kurz, 'd-' + kurz].map((x) => document.getElementById(x)).filter(Boolean);
    if (felder.length) { for (const f of felder) if (!f.value) { f.value = wert; if (f.tagName === 'SELECT') f.dispatchEvent(new Event('change')); } halbeSchritte.delete(k); } else halbeSchritte.set(k, wert);
  }
  if (p) for (const f of inhalt.querySelectorAll('input[data-eintrag]')) { f.dataset.fuer = p.id + '|' + f.dataset.eintrag; f.value = f.value || halbeEintraege.get(f.dataset.fuer) || ''; }
  nurEinFremdhinweis();
  nurEinOranger();
  hilfe.zeichneHilfe();
  ordne();
  // Dieselbe Seite bleibt stehen, wo sie war. Eine andere beginnt oben.
  setzeRollstand(rollAlt, { gleicheSeite: ort === ortAlt });
  if (ort !== ortAlt) zeigeImRand();
  // Der orange Knopf pulsiert nur beim Ankommen, nicht bei jedem Neuzeichnen.
  clearTimeout(ankunftUhr);
  // Im Kreislauf ist jede Überschrift eine eigene Seite, auch wenn der Reiter derselbe bleibt.
  const ankunftsort = ort + (['schleife', 'sammel'].includes(zustand.stufe[zustand.reiter]) ? '|' + (inhalt.querySelector('h1') || {}).textContent : '');
  if (ankunftsort !== ankunftAlt && zustand.ansicht !== 'start') { inhalt.dataset.ankunft = ''; ankunftUhr = setTimeout(() => delete inhalt.dataset.ankunft, 3500); } else delete inhalt.dataset.ankunft;
  ortAlt = ort;
  ankunftAlt = ankunftsort;
  taste.merkeSeite(seiteJetzt());
  zeigeHinweisblase();
  tun.bereiteBald();
}

// Geht von einer Seite mehreres an die KI, steht der Hinweis auf ein fremdes Projekt trotzdem nur einmal da, ganz oben. Der im Kasten zum Hauptprojekt zählt nur, wenn es keinen anderen gibt: Der Kasten verschwindet für sich.
function nurEinFremdhinweis() {
  const alle = [...inhalt.querySelectorAll('#fremdhinweis')];
  const bleibt = alle.find((x) => !x.closest('#teamhinweis')) || alle[0];
  for (const x of alle) if (x !== bleibt) x.remove();
}

// Bei vielen Punkten bliebe der gewählte in der Liste rechts sonst unsichtbar.
function zeigeImRand() {
  const x = inhalt.querySelector('.punkte [aria-current="true"]');
  const rand = x && x.closest('.punkte');
  if (!rand || rand.scrollHeight <= rand.clientHeight || !['auto', 'scroll'].includes(getComputedStyle(rand).overflowY)) return;
  const [a, b] = [x.getBoundingClientRect(), rand.getBoundingClientRect()];
  if (a.top < b.top || a.bottom > b.bottom) rand.scrollTop += a.top - b.top - (b.height - a.height) / 2;
}

// Auf den Schritten des Ablaufs steht der nächste Handgriff schon selbst.
// Auf den Übersichten steht er sonst immer, auch bei offenem Formular und im Papierkorb.
const zeigtNaechstes = (daten) => (!zustand.stufe[zustand.reiter] || (zustand.reiter === 'Plan' && zustand.stufe.Plan === 'steht' && !frischFreigegeben(daten))) && !(zustand.reiter === 'Vorgaben' && zustand.teil !== 'punkt') && (!!zustand.ablage || ['Tests', 'Ideen', 'Änderungen', 'Aufgaben', 'Termine'].includes(zustand.reiter) || (zustand.reiter === 'Plan' && eintraegeVon(daten, 'etappe').length > 0) || !istAmZiel(daten, zustand)) && zustand.reiter !== 'Projektverlauf';

addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 's') {
    e.preventDefault();
    jetztSpeichern();
  }
});

// Getippt, aber noch nicht eingetragen: im offenen Projekt oder in einem, das gerade zu ist.
const hatHalbes = (x) => Object.entries(x.istbilder || {}).some(([id, l]) => l.length && (x !== zustand || zustand.istOffen === id)) || Object.values(x.meldungstext || {}).some((y) => String(y || '').trim()) || (!!x.formular && [x.formular.titel, ...Object.values(x.formular.mehr || {})].some((y) => String(y || '').trim()));
const gemerkte = () => [...eingefuegt].filter(([id]) => !(zustand.ansicht === 'projekt' && dienst.p && dienst.p.id === id)).map(([, x]) => x);
const halbesDa = () => tun.hatLinkEntwurf() || (zustand.ansicht === 'projekt' && hatHalbes(zustand)) || gemerkte().some(hatHalbes) || halbeEintraege.size + halbeSchritte.size > 0 || [...inhalt.querySelectorAll('[data-halb], input[data-fuer]')].some((f) => f.value.trim());

addEventListener('beforeunload', (e) => {
  const offen = dienst.p ? dienst.p.offen.size || dienst.p.laeuft : 0;
  const andere = zustand.projekte.some((x) => x.offen.length && !(dienst.p && dienst.p.id === x.id));
  // Eine eingefügte Antwort, die noch nicht übernommen ist, steht nur in diesem Fenster.
  const alle = [...(zustand.ansicht === 'projekt' ? [{ roh: zustand.roh, ...zustand.roh2, formuliere: zustand.formuliere, halbe: zustand.halbeAntworten }] : []), ...gemerkte()];
  const eingefuegtes = alle.some((x) => [x.roh, ...ROHFELDER.map((f) => x[f]), ...(x.halbe || new Map()).values()].some((y) => (y || '').trim()));
  // Auch ein gelesener Vorschlag, über den noch nicht entschieden ist, und eine Datei, die gerade entsteht.
  const vorschlag = alle.some((x) => x.formuliere && x.formuliere.vorschlag);
  if (offen || andere || zustand.beschaeftigt || vorschlag || zustand.neueBilder.length || eingefuegtes || halbesDa()) {
    e.preventDefault();
    e.returnValue = 'offen';
    // Bleibt der Nutzer da, ist inzwischen gespeichert.
    dienst.raeumeAuf();
  }
});

// Geht das Fenster in den Hintergrund oder klickt der Nutzer in ein anderes, sofort sichern und in die Datei schreiben.
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') dienst.raeumeAuf(); });
addEventListener('blur', () => dienst.raeumeAuf());
// Was über das Hauptprojekt zuletzt zu sehen war. Verglichen wird damit und nicht mit dem zuletzt Gelesenen, sonst ginge ein Hinweis verloren, der gerade nicht gezeichnet werden konnte.
let gezeigteLage = '';
const lageVon = (p) => JSON.stringify(hauptLage(p.daten, zustand.projekte));

// Tauscht nur die Zeilen zum Hauptprojekt aus. Halb Getipptes, Schreibmarke und Rollstand bleiben unberührt.
function frischeTeamhinweis(p) {
  const alt = document.getElementById('teamhinweis');
  const neu = teamhinweis(p.daten, zustand.projekte, tun);
  const davor = document.querySelector('.vorspann');
  if (alt && neu) alt.replaceWith(neu); else if (alt) alt.remove(); else if (neu && davor) davor.append(neu);
  const zeile = document.getElementById('hauptlage');
  if (zeile) zeile.replaceWith(hauptprojektZeile(p.daten, zustand.projekte, zeile.dataset.vor) || '');
  gezeigteLage = lageVon(p);
  nurEinFremdhinweis();
}

// Zurück in diesem Fenster: Hat ein anderes Fenster das Hauptprojekt geändert, soll es hier gleich zu sehen sein.
addEventListener('focus', async () => {
  const { p } = dienst;
  if (!p || artVon(p.daten) !== 'teil') return;
  await frischeListe();
  if (dienst.p === p && zustand.ansicht === 'projekt' && !zustand.beschaeftigt && !document.querySelector('dialog[open]') && lageVon(p) !== gezeigteLage) frischeTeamhinweis(p);
});
addEventListener('pagehide', () => { if (dienst.p) dienst.sichere(); });

beimFragen.tu = beimNutzerIst;
const beiEntwuerfen = () => zustand.ansicht === 'projekt' && zustand.reiter === 'Entwürfe' && !zustand.seite && !zustand.ablage && !!dienst.p && !zustand.beschaeftigt;
// Strg+V mit einem Bild landet im Bildfeld, auch wenn es nicht angeklickt ist. Enthält die Zwischenablage auch Text, gilt sie in einem Textfeld als Text.
document.addEventListener('paste', (e) => {
  // Wartet eine Seite auf ein neues Bild, gehört das Eingefügte dorthin. Warten mehrere, muss vorher eine angeklickt sein.
  const hier = e.target instanceof Element && e.target.closest('.bildfeld, .ablage');
  const wartend = [...document.querySelectorAll('.bildfeld[data-fuer]')];
  const feld = hier || wartend[0] || document.querySelector('.bildfeld:not(.voll)') || document.querySelector('.ablage') || document.querySelector('.bildfeld');
  // An einem Eintrag geht jede Datei, sonst nur Bilder.
  const anhang = !!feld && feld.matches('.ablage');
  const seite = beiEntwuerfen();
  if (e.defaultPrevented || !(feld || seite) || !e.clipboardData || document.querySelector('dialog[open]')) return;
  const bilder = [...e.clipboardData.files].filter((f) => anhang || f.type.startsWith('image/') || istZip(f));
  const imText = e.target instanceof Element && e.target.closest('textarea, input');
  if (!bilder.length || (imText && e.clipboardData.types.includes('text/plain'))) return;
  e.preventDefault();
  if (!hier && wartend.length > 1) return hinweis(() => T('klick-zuerst-ins-feld'));
  if (feld) feld.nimmBilder(bilder); else tun.bilderDazu(bilder);
});

// Eine daneben fallen gelassene Datei würde sonst die Seite ersetzen.
addEventListener('dragover', (e) => e.preventDefault());
addEventListener('drop', (e) => {
  const schon = e.defaultPrevented;
  e.preventDefault();
  // Im Reiter „Entwürfe“ gilt die ganze Seite als Ablagefeld.
  const dateien = e.dataTransfer ? [...e.dataTransfer.files] : [];
  if (schon || !dateien.length || !beiEntwuerfen() || document.querySelector('dialog[open]')) return;
  const wartend = [...document.querySelectorAll('.bildfeld[data-fuer]')];
  if (wartend.length > 1) { hinweis(() => T('klick-zuerst-ins-feld')); return; }
  const feld = wartend[0] || document.querySelector('main .bildfeld');
  if (feld && feld.nimmBilder) feld.nimmBilder(dateien); else tun.bilderDazu(dateien);
});

// Einmal je Browser und vor allem anderen: wem die Daten gehören. Der Text steht im Handbuch.
const LAGER_DATENSCHUTZ = 'cockpit-datenschutz';
async function zeigeDatenschutz() {
  if (merke(LAGER_DATENSCHUTZ)) return;
  const [titel, ...text] = hilfe.kapitel('k-datenschutz').bloecke.map((b) => ohneZeichen(b.text));
  await frage({ titel, text, knoepfe: [{ text: T('verstanden-knopf'), wert: true, klasse: 'blau' }] });
  merke(LAGER_DATENSCHUTZ, 'gesehen');
}

setzeAnzeige();
ladeListe().then(zeichne).then(zeigeDatenschutz);
