// Reiter „Änderungen“: Gruppen nach Etappen, neue Änderung, Einzelheiten, Changelog und das Änderungspaket.
import { ersetztVon } from '../logik/versuche.mjs';
import { ausDemTest } from './verknuepfung.mjs';
import { bautKi, istPm } from '../logik/projekt.mjs';
import { N, T, W } from '../logik/sprache.mjs';
import { heutefeld } from './aufgaben.mjs';
import { antwortergebnis, antwortfeld } from './antwort.mjs';
import { anhangblock } from './anhaenge.mjs';
import { el, fehlerzeichen, knopf, mehrzahl } from './bau.mjs';
import { fuehrtZu } from './ziel.mjs';
import { angelegtText, bearbeitenKnopf, detailende, einzelheiten, etappengruppe, etappenpunkt, filterleiste, frischeMitte, gefiltert, gruppenschild, istOffen, kurzzeile, leererAbschnitt, leistentitel, loeschKnopf, mitEinzelheiten, nichtsGefunden, randleiste, statuskopf, suchwort, textfeld, titelreihe, zeilenklick } from './liste.mjs';
import { prioUndFaellig, titelMitName, verknuepftBlock } from './paar.mjs';
import { promptknopf, rundenansicht, stehtImPrompt } from './runde.mjs';
import { filterstand, frischeLeiste, gezeigt, mehrFiltern, mehrfilterteil, sortierwahl, zeitschilder, zeitworte } from './sortierung.mjs';
import { abgewaehltesGehtMit, hauptprojektZeile } from './team.mjs';
import { kiTor, uebergabe, uebergabestand } from './uebergabe.mjs';
import { formulieransicht, formulierknopf, formulierseite } from './formulieren.mjs';
import { eintragMit, istAbgeschlossen, istVerworfen, zusatzMit } from '../logik/eintraege.mjs';
import { BETRIFFT, KLASSEN, betrifftListe, changelog } from '../logik/ideen.mjs';
import { alleAenderungen } from '../logik/ordnung.mjs';
import { vorDerAusgabe } from '../logik/mitgabe.mjs';
import { aenderungsstand, naechsteVersion, paketHatDateien, pruefeVersion, tagVon, versionenVon } from '../logik/paket.mjs';
import { begonnen, etappeDerAenderung, etappenName, etappenStand, etappenTitel, etappenVon, etappenWort, istFrei, laufendeEtappe, schnellgruppe } from '../logik/plan.mjs';
import { nummerText } from '../logik/pruefung.mjs';
import { wartendeRunde } from '../logik/rueckgabe.mjs';
import { aenderungsgruppen, wasPassiert } from '../logik/schleife.mjs';
import { ausgegebenIn } from '../logik/lesbar.mjs';
import { austauschkopf, hauptgruppe, teileNachHerkunft } from './austausch.mjs';
import { abgleichknopf } from './pmteile.mjs';
import { teilprojektVon, vomHauptprojekt } from '../logik/zuordnung.mjs';
import { teillage } from '../logik/abgabe.mjs';
import { abgabehinweise, abgabeschild, festerText, macherwahl, teilangaben, teilknoepfe, teilwort } from './abgabe.mjs';

const mitKiHier = (d) => bautKi(d);

// Was mit einer neuen Änderung geschieht, in einem Satz
export function wasSatz(d, klasse) {
  const { art, etappe } = wasPassiert(d, klasse);
  const ki = mitKiHier(d);
  return { liste: () => (ki ? T('was-liste-ki') : T('was-liste')), fehleretappe: () => (ki ? T('was-fehleretappe-ki') : T('was-fehleretappe')), 'fehler-selbst': () => T('du-entscheidest-wann'), 'fehler-rueckgabe': () => T('was-fehler-rueckgabe'), 'fehler-start': () => T('was-fehler-start', etappe), 'wunsch-danach': () => (ki ? T('wunsch-wird-gesammelt', etappe) : T('du-entscheidest-wann')), 'wunsch-jetzt': () => (ki ? T('was-wunsch-jetzt-ki') : T('du-entscheidest-wann')) }[art]();
}
const formularSatz = (d, klasse) => (klasse !== 'fehler' ? wasSatz(d, klasse) : T('ein-fehler-heisst') + ' ' + (wasPassiert(d, klasse).art === 'fehler-rueckgabe' ? T('er-geht-mit-rueckgabe') : wasSatz(d, klasse)));

// „Wunsch“ und „Fehler“. „Umbau“ gibt es nur noch an Änderungen, die ihn schon tragen.
function klassenwahl(jetzt, setze, haken = false) {
  const eins = (w, name) => el('button', { type: 'button', klasse: 'knopf wahl' + (w === 'fehler' ? ' fehlerwahl' : ''), id: 'klasse-' + w, 'aria-pressed': String(jetzt === w), beiClick: () => setze(w) }, haken && jetzt === w ? '✓ ' : '', w === 'fehler' ? fehlerzeichen(18) : null, name);
  return el('div', { klasse: 'reihe eng' + (haken ? ' klassenreihe' : ''), role: 'group', 'aria-label': T('was-ist-es') }, el('b', {}, T('was-ist-es')), el('div', { klasse: 'reihe eng' }, eins('wunsch', KLASSEN.wunsch), eins('fehler', KLASSEN.fehler), jetzt === 'umbau' ? eins('umbau', KLASSEN.umbau) : null));
}

// Nur ohne KI: In welcher Etappe es umgesetzt wird, entscheidet der Nutzer. In eine abgenommene kommt nichts mehr hinein.
function etappenwahl(d, jetzt, setze) {
  const etappen = etappenVon(d).filter((e) => etappenStand(d, e) !== 'Abgenommen');
  if (mitKiHier(d) || !etappen.length) return null;
  const s = el('select', { id: 'zuetappe', beiChange: () => setze(s.value) }, etappen.map((e) => el('option', { value: e.eintrag_id }, etappenName(d, e))), el('option', { value: '' }, T('noch-keine-etappe')));
  s.value = jetzt || '';
  return el('label', { klasse: 'feld' }, el('b', {}, T('zu-welcher-etappe')), s);
}

const FELDERAenderungen = () => [['ist', T('ist-wie-jetzt'), T('so-verhaelt-es-sich-jetzt')], ['soll', T('soll-wie-sein'), T('so-soll-es-danach-sein')], ['wo', T('wo-ist-das'), T('seite-oder-funktion')], ['bleibt_gleich', T('was-nicht-aendern'), T('was-unberuehrt-bleiben')], ['schritte', T('schritte-bis-zum-fehler'), T('was-nacheinander-gemacht')]];

// Bei einem Fehler zählt, was ist und was sein soll. Bei einem Wunsch reicht, was werden soll: Der Ist-Zustand gehört dann zu „Mehr angeben“.
// Liefert die Namen der Felder in ihrer Reihenfolge, zuerst die immer sichtbaren.
const feldfolge = (klasse) => (klasse === 'fehler' ? { immer: ['ist', 'soll'], mehr: ['wo', 'bleibt_gleich', 'schritte'] } : { immer: ['soll'], mehr: ['ist', 'wo', 'bleibt_gleich'] });
const feldname = (klasse, feld, name) => (feld === 'soll' && klasse !== 'fehler' ? T('wie-soll-es-werden') : name);

function neueAenderungFormular(d, zustand, tun) {
  const f = zustand.formular;
  if (!f) return null;
  const text = el('textarea', { id: 'neuetext', rows: 3, maxlength: 300, placeholder: f.klasse === 'fehler' ? T('neue-aenderung-platz') : T('neuer-wunsch-platz'), 'aria-labelledby': 'neuefrage', 'aria-describedby': 'neuedrei', beiInput: () => { f.titel = text.value; document.getElementById('neuefehlt').textContent = ''; } });
  text.value = f.titel;
  const mehrfeld = ([feld, name, platz]) => textfeld(T('name-optional', feldname(f.klasse, feld, name)), f.mehr[feld], (x) => { f.mehr[feld] = x; }, { id: 'neu-' + feld, placeholder: platz });
  const folge = feldfolge(f.klasse);
  const felder = [...folge.immer, ...folge.mehr].map((x) => mehrfeld(FELDERAenderungen().find(([feld]) => feld === x)));
  return el('section', { klasse: 'karte neueaenderung', id: 'neueaenderung', 'aria-label': T('neue-aenderung') },
    el('h2', { id: 'neuefrage' }, T('was-soll-anders-werden')), el('p', { id: 'neuedrei', klasse: 'neuedrei' }, T('wo-wie-jetzt-wie-sein')), text, el('p', { klasse: 'fehlertext', role: 'alert', id: 'neuefehlt' }), mitKiHier(d) ? el('p', { klasse: 'neben', id: 'neuehilfe' }, T('nicht-sicher-trag-ein')) : null,
    klassenwahl(f.klasse, (w) => tun.formularSetze('klasse', w)), etappenwahl(d, f.etappe, (w) => tun.formularSetze('etappe', w)),
    el('p', { klasse: 'hellfeld', id: 'waspassiert', role: 'status' }, el('b', {}, formularSatz(d, f.klasse))),
    f.auf ? el('div', { klasse: 'stapel', id: 'mehrfelder' }, felder, el('p', { klasse: 'neben' }, T('mehr-angeben-freiwillig'), ' ', T('bild-nach-dem-eintragen'))) : null,
    el('div', { klasse: 'reihe eng' }, knopf(T('eintragen'), () => tun.trageAenderungEin(), 'blau hoch', { id: 'aenderungeintragen' }), knopf(T('abbrechen'), () => tun.neueAenderungAb(), 'hoch', { id: 'aenderungabbrechen' }), el('div', { klasse: 'luecke' }), knopf(T('mehr-angeben'), () => tun.formularSetze('auf', !f.auf), '', { id: 'mehrangeben', 'aria-expanded': String(!!f.auf) })));
}

// ---------- Liste ----------

const istFehler = (d, e) => zusatzMit(d, e.eintrag_id).klasse === 'fehler';
// Jede Zeile hat genau eines dieser drei Schilder.
function artVonAenderung(d, e) {
  if (istFehler(d, e)) return ['fehler', T('fehler')];
  return mitKiHier(d) && etappeDerAenderung(d, e) ? ['geplant', T('wie-geplant-bauen')] : ['', zusatzMit(d, e.eintrag_id).klasse === 'umbau' ? KLASSEN.umbau : T('wunsch')];
}
const standwortAenderungen = (d, e) => (istVerworfen(d, e) ? T('verworfen-schild') : istAbgeschlossen(d, e) ? '✓ ' + T('erledigt-2') : '');

function aenderungszeile(d, e, zustand, tun) {
  const id = e.eintrag_id;
  const [art, wort] = artVonAenderung(d, e);
  const wahl = zustand.wahl['Änderungen'];
  const stand = standwortAenderungen(d, e);
  const teil = teilprojektVon(d, id);
  const etappe = vomHauptprojekt(d, id) ? etappeDerAenderung(d, e) : null;
  if (eintragMit(d, wahl) && teil) return kurzzeile(e, wahl === id, [teilwort(teil.name), abgabeschild(teillage(d, id).zeile).textContent], tun, art);
  if (eintragMit(d, wahl)) return kurzzeile(e, wahl === id, [stand || wort, ...zeitworte(d, e).map(([x]) => x)], tun, art);
  return zeilenklick(el('div', { klasse: 'eintragszeile ' + art + (zustand.gesucht === id ? ' gesucht' : ''), id: 'karte-' + id }, el('div', { klasse: 'luecke' }, el('b', { 'data-name-von': id }, N(e)), teil ? el('div', { klasse: 'klein' }, teilwort(teil.name)) : null, abgabehinweise(d, id)), etappe ? gruppenschild(etappenWort(d, etappe)) : null, zeitschilder(d, e),
    teil ? null : stand ? el('span', { klasse: 'schild' + (istVerworfen(d, e) ? '' : ' gutschild') }, stand) : null, art === 'fehler' ? el('span', { klasse: 'schild fehlerschild' }, fehlerzeichen(15), ' ', wort) : stand ? null : el('span', { klasse: 'schild' + (art ? ' gelbschild' : '') }, wort),
    teil ? teilknoepfe(d, e, tun) : null, e.ablage === 'archiv' ? knopf(T('zurueckholen'), () => tun.holeZurueck(id), '', { 'aria-label': T('zurueckholen-2', N(e)) }) : [bearbeitenKnopf(e, tun), loeschKnopf(e, tun)]), e, tun);
}

// Was mit den Änderungen einer Etappe geschieht, die noch gebaut wird
const beiDerKi = (d, etappe, offen) => { const dort = new Set(ausgegebenIn(wartendeRunde(d, etappe.eintrag_id)).map((x) => x.id)); return offen.filter((e) => dort.has(e.eintrag_id)).length; };
function gruppensatz(d, etappe, offen, laeuft, zustand) {
  if (!offen.length) return T('keine-offenen-aenderungen');
  if (!mitKiHier(d)) return '';
  const id = etappe.eintrag_id;
  const { herkunft } = zusatzMit(d, id);
  if (!laeuft) return T('kommt-dran-wenn-etappe');
  const dort = beiDerKi(d, etappe, offen);
  if (dort === offen.length) return stehtImPrompt(d, etappe, zustand);
  if (dort) return stehtImPrompt(d, etappe, zustand, true);
  if (!begonnen(d, id)) return herkunft === 'verbesserungen' ? T('neue-etappe-aus-wuenschen') : T(offen.length === 1 ? 'geht-mit-bauprompt' : 'gehen-mit-bauprompt');
  return T(offen.length === 1 ? 'geht-mit-rueckgabe' : 'gehen-mit-rueckgabe');
}
// Die Zahl im Kopf ist immer die Zahl der Zeilen darunter.
function zahlwortAenderungen(d, l) {
  const zu = l.filter((e) => istAbgeschlossen(d, e) && !istVerworfen(d, e)).length;
  const offen = l.filter((e) => !istAbgeschlossen(d, e)).length;
  return offen === l.length ? T('n-offen', offen) : zu === l.length ? T('n-erledigt', zu) : mehrzahl(l.length, T('aenderung'), T('aenderungen-3'));
}

// Nach Etappen geordnet. Gibt es keine, bleibt es eine einfache Liste.
function aenderungsliste(d, zustand, tun) {
  const eintraege = gefiltert(d, zustand);
  const stand = gezeigt(d, eintraege, zustand);
  const { liste } = stand;
  const ki = mitKiHier(d);
  const f = zustand.filter['Änderungen'];
  const huelle = (...x) => el('div', { klasse: 'stapel', id: 'eintragsliste' }, filterstand(stand, tun), ...x.flat(3));
  const zeilen = (l) => l.map((x) => aenderungszeile(d, x, zustand, tun));
  const gesucht = suchwort(zustand);
  if (gesucht && !liste.length) return huelle(nichtsGefunden(zustand, tun));
  const [vomHaupt, eigene] = teileNachHerkunft(d, liste);
  const gewaehlt = vomHaupt.find((e) => e.eintrag_id === zustand.wahl['Änderungen']);
  const oben = hauptgruppe(d, vomHaupt, zeilen(vomHaupt), zustand, tun, gewaehlt ? aenderungszeile(d, gewaehlt, zustand, tun) : null);
  if (!etappenVon(d).length) return huelle(oben, zeilen(eigene), stand.alle ? null : leererAbschnitt(d, zustand, tun, T('keine-aenderung')));
  const laeuft = laufendeEtappe(d);
  // Im Schnellmodus sind alle seine Etappen gleichzeitig dran.
  const istDran = (e) => etappenStand(d, e) === 'Läuft';
  const { gesammelt, etappen } = aenderungsgruppen(d, eigene);
  // Was vom Hauptprojekt kommt und zu einer Etappe gehört, steht oben und zählt dort nicht noch einmal. Der Satz der Etappe gilt trotzdem auch dafür.
  const dazuVon = new Map(aenderungsgruppen(d, vomHaupt).etappen.map((g) => [g.etappe.eintrag_id, g.liste]));
  // Beim Suchen gehen die Abschnitte mit Treffern auf, gleich, was vorher auf- oder zugeklappt war.
  const auf = (id, sonst, l) => (gesucht ? (zustand.suchgruppen || {})[id] ?? (l.length > 0 || sonst) : (zustand.gruppen || {})[id] ?? sonst);
  const erledigte = f !== 'offen' ? [] : aenderungsgruppen(d, alleAenderungen(d).filter((e) => istAbgeschlossen(d, e) && !istVerworfen(d, e))).etappen.filter((g) => g.liste.length).map((g) => g.etappe.eintrag_id);
  const gruppe = ({ etappe, liste: da, fertig }) => {
    const id = etappe.eintrag_id;
    const vonOben = dazuVon.get(id) || [];
    const nichtsOffen = fertig && f === 'offen' && !da.length && !vonOben.length;
    const jetzt = istDran(etappe);
    const offen = [...da, ...vonOben].filter((e) => !istAbgeschlossen(d, e));
    const zahl = zahlwortAenderungen(d, da);
    const schild = fertig ? gruppenschild('✓ ' + T('abgeschlossen') + (da.length ? ', ' + zahl : ''), 'gut') : !ki ? gruppenschild(zahl) : jetzt ? gruppenschild(zahl, 'gelb') : gruppenschild(T('kommt-danach') + (da.length ? ', ' + zahl : ''));
    const satz = fertig ? '' : f === 'offen' || f === 'alle' || !da.length ? gruppensatz(d, etappe, offen, jetzt, zustand) : '';
    return etappengruppe(id, etappenTitel(d, etappe), schild, auf(id, jetzt, da), (x) => tun.gruppeUm(id, x), { laeuft: jetzt && ki }, satz ? el('p', {}, satz) : null, satz && ki && jetzt && beiDerKi(d, etappe, offen) ? el('div', {}, promptknopf(tun)) : null, vonOben.length ? el('p', { klasse: 'neben' }, vonOben.length === 1 ? T('dazu-1-vom-haupt') : T('dazu-n-vom-haupt', vonOben.length)) : null, zeilen(da), nichtsOffen ? el('div', { klasse: 'reihe' }, el('p', {}, T('hier-ist-nichts-mehr-offen')), erledigte.includes(id) ? knopf(T('erledigte-ansehen'), () => tun.setzeFilter('erledigt'), 'rahmen', { id: 'erledigte-' + id, 'aria-label': T('erledigte-ansehen') + ': ' + etappenTitel(d, etappe) }) : null) : null, fertig ? el('p', { klasse: 'neben' }, T('etappe-fertig-gesperrt'), ' ', T('faellt-noch-etwas-auf')) : null);
  };
  const gebaut = laeuft && begonnen(d, laeuft.eintrag_id);
  const wuensche = ki || gesammelt.length ? etappengruppe('gesammelt', T('wuensche-ohne-etappe'), gruppenschild(String(gesammelt.length)), auf('gesammelt', gesammelt.length > 0, gesammelt), (x) => tun.gruppeUm('gesammelt', x), {}, el('p', {}, !gesammelt.length ? T('keine-wuensche-ohne-etappe') : gebaut && ki ? schnellgruppe(d).length ? T('sobald-alle-abgenommen') : T('sobald-abgenommen', etappenWort(d, laeuft)) : T('das-kann-jetzt-dran')), zeilen(gesammelt),
    gebaut || !istFrei(d) || !gesammelt.some((e) => !istAbgeschlossen(d, e)) ? null : el('div', {}, knopf(ki ? T('jetzt-pruefen-lassen') : T('jetzt-durchgehen'), () => tun.zurSammelpruefung(), 'hoch', { ...fuehrtZu('sammeln'), id: 'gruppepruefen' }))) : null;
  const vorn = etappen.filter((g) => istDran(g.etappe));
  return huelle(oben, vorn.map(gruppe), wuensche, etappen.filter((g) => !istDran(g.etappe)).map(gruppe), paketgruppe(d, zustand, tun));
}

// ---------- Einzelheiten ----------

function aenderungsdetail(d, e, zustand, tun) {
  const id = e.eintrag_id;
  const z = zusatzMit(d, id);
  const folge = feldfolge(z.klasse);
  const fest = !!vomHauptprojekt(d, id);
  const felder = Object.fromEntries(FELDERAenderungen().map(([feld, name, platz]) => [feld, fest ? festerText(folge.immer.includes(feld) ? feldname(z.klasse, feld, name) : name, z[feld]) : textfeld(folge.immer.includes(feld) ? feldname(z.klasse, feld, name) : T('name-optional', name), z[feld], (x) => tun.setzeFeld(id, feld, x), { id: 'feld-' + feld, placeholder: platz })]));
  const voll = (feld) => !!String(z[feld] || '').trim();
  const mehr = zustand.mehrFelder === id || (!fest && ['wo', 'bleibt_gleich', 'schritte'].some(voll)) || betrifftListe(z).length > 0;
  const log = istPm(d) ? '' : istVerworfen(d, e) || ersetztVon(d, id) ? T('nicht-im-changelog') : istOffen(d, e) ? '' : T('im-changelog');
  return einzelheiten(e, T('einzelheiten-zur-aenderung'), statuskopf(d, e, tun), istVerworfen(d, e) ? textfeld(T('warum-verworfen'), z.grund, (x) => tun.setzeFeld(id, 'grund', x), { id: 'feld-grund', placeholder: istPm(d) ? T('freiwillig') : T('freiwillig-steht-auch-in') }) : null,
    titelMitName(d, e, T('kurzbeschreibung'), zustand, tun, fest ? [festerText(T('was-ist-es'), KLASSEN[z.klasse]), [...new Set([...folge.immer, ...folge.mehr, 'schritte'])].map((x) => felder[x])] : []), fest ? null : formulierknopf(d, id, tun), prioUndFaellig(d, e, tun), macherwahl(d, e, zustand, tun), teilangaben(d, e, zustand, tun), mitKiHier(d) || teilprojektVon(d, id) ? null : heutefeld(d, e, tun), ausDemTest(d, e, tun), verknuepftBlock(d, e, zustand, tun), fest ? null : klassenwahl(z.klasse, (w) => tun.setzeKlasse(id, w), true),
    istOffen(d, e) ? etappenwahl(d, z.etappe_id, (w) => tun.setzeZuEtappe(id, w)) : null, z.ki_einschaetzung ? el('div', { klasse: 'hellfeld' }, el('b', {}, T('die-ki-sagt')), el('p', {}, z.ki_einschaetzung)) : null,
    // Was schon dasteht, ist immer zu sehen. So geht beim Umschalten von „Fehler“ auf „Wunsch“ nichts verloren.
    fest ? null : folge.immer.map((x) => felder[x]), fest ? null : [...new Set([...folge.mehr, 'schritte'])].map((x) => (voll(x) || (mehr && folge.mehr.includes(x)) ? felder[x] : null)),
    !mehr ? el('div', {}, knopf(T('mehr-angeben'), () => tun.mehrFelder(id), '', { id: 'mehrfelderauf' })) : el('div', { klasse: 'feld', role: 'group', 'aria-label': T('name-optional', T('betrifft-mehrere-moeglich')) }, el('b', {}, T('name-optional', T('betrifft-mehrere-moeglich'))), el('div', { klasse: 'reihe eng' }, Object.entries(BETRIFFT).map(([w, name]) => knopf(name, () => tun.betrifftUm(id, w), 'wahl', { id: 'wahl-Betrifft-' + w, 'aria-pressed': String(betrifftListe(z).includes(w)) })))),
    betrifftListe(z).includes('datenmodell') ? el('p', { klasse: 'karte offenkarte' }, el('b', {}, T('erst-planen')), T('das-datenmodell-aendert')) : null,
    el('div', { klasse: 'feld' }, el('b', {}, T('links-und-anhaenge')), anhangblock(d, id, zustand, tun, T('bild-einfuegen-oder-ziehen'))), detailende(e, tun),
    el('p', { klasse: 'klein' }, [T('angelegt-am-kurz', angelegtText(e)), log].filter(Boolean).join(' · ')));
}

// ---------- Änderungspaket ----------

export function letzterStand() {
  return el('section', { klasse: 'karte offenkarte letzterstand', 'aria-label': T('die-ki-braucht-den-letzten') }, el('p', {}, el('b', {}, T('die-ki-braucht-den-letzten-2'))),
    el('p', {}, T('gib-ihr-immer-die-ganze')),
    el('p', {}, el('b', {}, T('mit-einem-agenten')), T('in-seinem-ordner-ist-schon'), el('b', {}, T('im-ki-chat')), T('haeng-die-letzte-fassung')));
}

// Mit freigegebenem Plan nimmt der Kreislauf alles von selbst mit. Das Änderungspaket ist dann nur noch ein seltener Umweg.
function paketgruppe(d, zustand, tun) {
  const s = aenderungsstand(d);
  // Ohne KI erscheint es erst, wenn schon einmal etwas ausgegeben wurde.
  if (!s.basis && !mitKiHier(d)) return null;
  const auf = (zustand.gruppen || {}).paket ?? false;
  const liste = (titel, zeilen) => (zeilen.length ? el('div', { klasse: 'paketliste' }, el('b', {}, titel), zeilen) : null);
  const inhalt = !auf ? [] : !s.basis ? [el('p', {}, T('aenderungen-gehen-an-die')), el('div', {}, knopf(T('gesamtausgabe'), tun.zurAusgabe, 'hoch', { ...fuehrtZu('ausgabe'), id: 'erstpaket' }))]
    : kiTor(d, 'aenderungspaket', T('aenderungspaket-2', naechsteVersion(d)), tun, el('p', {}, T('aenderungspaket-seitlich-satz')), el('p', {}, !s.offen ? T('es-gibt-keine-offene') : s.offen === 1 ? T('eine-offene-geht-mit') : T('n-offene-gehen-mit', s.offen)),
      liste(T('das-kommt-hinein'), s.drin.map((x) => el('div', {}, N(x.eintrag), x.schon ? el('b', {}, ' (' + x.schon + ')') : null))),
      liste(T('verworfen-die-ki-soll-das'), s.verworfen.map((x) => el('div', {}, N(x.eintrag)))),
      liste(T('seit-version-geaendert', s.basis.nummer), [...s.vorgaben.map((x) => el('div', {}, T('vorgabe', nummerText(x.vorgabe.nummer), N(x.eintrag)))), ...s.entfallen.map((e) => el('div', {}, T('vorgabe-entfaellt', N(e)))), ...s.entscheidungen.map((e) => el('div', {}, T('entscheidung', N(e))))]),
      el('div', {}, knopf(uebergabestand(zustand, 'aenderungspaket').nr > 1 ? T('weiter') : T('aenderungspaket-2', naechsteVersion(d)), () => tun.stufe2('Änderungen', 'ki'), 'hoch', { id: 'start-aenderungspaket', sperre: s.leer && uebergabestand(zustand, 'aenderungspaket').nr < 2 && T('beschreib-zuerst-eine') })));
  return etappengruppe('paket', T('aenderungspaket-seitlich'), null, auf, (x) => tun.gruppeUm('paket', x), {}, inhalt);
}

const aendseite = (titel, satz, zurueck, ...x) => el('main', { klasse: 'mitte ablaufseite' }, el('div', { klasse: 'seitenkopf' }, el('h1', { id: 'listentitel', tabindex: '-1' }, titel), satz ? el('p', { klasse: 'neben' }, satz) : null, el('div', {}, zurueck)), ...x.flat(5));

function paketseite(d, zustand, tun) {
  const jetzt = aenderungsstand(d);
  const laeuft = uebergabestand(zustand, 'aenderungspaket').nr > 1;
  // Kam seit dem letzten Paket nichts dazu, geht es um genau dieses Paket. Es lässt sich noch einmal holen.
  const davor = laeuft && jetzt.leer ? vorDerAusgabe(d, uebergabestand(zustand, 'aenderungspaket')) : null;
  const s = davor ? aenderungsstand(davor) : jetzt;
  const nummer = zustand.version || naechsteVersion(d);
  const stand = uebergabestand(zustand, 'aenderungspaket');
  const vorn = !!zustand.uebergabeOffen && zustand.uebergabeOffen.schluessel === 'aenderungspaket' && zustand.uebergabeOffen.nr === 1;
  const titel = T('aenderungspaket-2', laeuft && !zustand.version ? jetzt.basis.nummer : nummer);
  const fehler = el('p', { klasse: 'fehlertext', role: 'alert' });
  const los = (art) => { const v = pruefeVersion(d, nummer); if (v.fehler) fehler.textContent = T('aendere-die-nummer-unter', v.fehler); else tun.gibPaket(art, v.nummer, 'Änderungspaket'); };
  return aendseite(titel, '', knopf('← ' + T('zurueck'), () => tun.stufe2('Änderungen', null), 'gross', { id: 'stufezurueck' }), el('p', { klasse: 'hellfeld' }, el('b', {}, T('selten-noetig')), ' ', T('sonst-geht-es-von-selbst')),
    kiTor(d, 'aenderungspaket', titel, tun, fehler, uebergabe({ schluessel: 'aenderungspaket', was: T('darin-stehen-deine', s.basis.nummer), start: 'Aenderungsauftrag.md', gib: los, alsText: laeuft && !vorn ? !!stand.agent && !!stand.kopiert : (zustand.uebergabe.ort === 'pc') && paketHatDateien(davor || d), zu: s.leer && { grund: T('beschreib-zuerst-eine') }, vorab: abgewaehltesGehtMit(d, zustand, tun), kopiere: () => los('text'), bekommst: T('zurueck-aenderungspaket'), haengAn: [T('haeng-letzte-fassung-an')], nachher: null, unten: [hauptprojektZeile(d, zustand.projekte)],
      gleichDanach: T('danach-aendern-lassen'), einstellen: [letzterStand(), laeuft ? null : el('div', { klasse: 'karte schutz' }, el('b', {}, T('schutz-baut-auf-version', s.basis.nummer)), el('br'), T('im-auftrag-steht-dass-die')), el('div', {}, knopf(T('lieber-alles-neu-ausgeben'), tun.zurAusgabe, 'verweis'))],
      danach: { titel: T('danach-aendern-lassen'), inhalt: [el('p', {}, T('hier-fuegst-du-nichts-ein-3')), el('div', { klasse: 'reihe' }, knopf(T('zurueck-zu-den-aenderungen'), () => tun.uebergabeFertig('aenderungspaket', 'Änderungen'), 'blau hoch', { id: 'nachpaket' }))] } }, zustand, tun)));
}

const antwortseite = (d, zustand, tun) => aendseite(T('antwort-der-ki-einfuegen'), T('hier-landet-jeder-block'), knopf('← ' + T('zurueck-zu-den-aenderungen'), () => tun.stufe2('Änderungen', null), 'gross', { id: 'stufezurueck' }), antwortfeld(d, zustand, tun));

function changelogAnsicht(d) {
  const teile = changelog(d, versionenVon(d)).filter((t) => t.version || t.zeilen.length);
  return [teile.map((t) => el('section', { klasse: 'karte innen' }, el('h2', {}, t.version ? t.version.nummer : T('noch-in-keiner-ausgabe')), t.version && t.version.ausgegeben_am ? el('p', { klasse: 'klein' }, tagVon(new Date(t.version.ausgegeben_am))) : null,
    t.zeilen.length ? t.zeilen.map((z) => el('div', { klasse: 'regelzeile' }, el('b', {}, z.art + ': '), z.text)) : el('p', { klasse: 'neben' }, T('keine-erledigte-aenderung')))),
  teile.length ? null : el('p', {}, T('noch-leer-hier-steht-jede'))];
}

// ---------- Der Reiter ----------

function aenderungsrand(d, zustand, tun) {
  const etappen = mitKiHier(d) ? etappenVon(d) : [];
  return randleiste(d, zustand, tun, [etappen.length ? [leistentitel(T('etappen-gross')), etappen.map((e) => etappenpunkt(d, e, W(etappenStand(d, e)), () => tun.zeigeAenderungenZu(e.eintrag_id)))] : null, sortierwahl(zustand, tun), filterleiste(d, zustand, tun), zustand.filterAuf ? mehrfilterteil(zustand, tun) : mehrFiltern(zustand, tun)]);
}
const eigeneSeiteAenderungen = (d, zustand) => (zustand.stufe['Änderungen'] === 'antwort' && mitKiHier(d) ? antwortseite : zustand.stufe['Änderungen'] === 'ki' && aenderungsstand(d).basis ? paketseite : null);
export const frischAenderungen = (p, zustand, tun) => document.getElementById('antwortergebnis') ? [['#antwortergebnis', antwortergebnis(p.daten, zustand, tun)]] : eigeneSeiteAenderungen(p.daten, zustand) || rundenansicht(p.daten, 'Änderungen', zustand, tun) || formulierseite(p.daten, zustand) ? [] : [...(zustand.filter['Änderungen'] === 'changelog' ? [] : frischeMitte('#eintragsliste', () => aenderungsliste(p.daten, zustand, tun))), ...frischeLeiste(zustand, tun, () => aenderungsrand(p.daten, zustand, tun))];

export function ansichtAenderungen(p, zustand, tun) {
  const d = p.daten;
  const seite = eigeneSeiteAenderungen(d, zustand);
  if (seite) return seite(d, zustand, tun);
  const runde = rundenansicht(d, 'Änderungen', zustand, tun);
  if (runde) return runde;
  const form = formulierseite(d, zustand);
  if (form) { const inhalt = formulieransicht(d, form, zustand, tun); return form.vorschlag ? el('div', { klasse: 'zweiteilig' }, el('main', { klasse: 'mitte' }, inhalt), aenderungsrand(d, zustand, tun)) : el('main', { klasse: 'mitte ablaufseite' }, inhalt); }
  const log = zustand.filter['Änderungen'] === 'changelog';
  const e = log ? null : eintragMit(d, zustand.wahl['Änderungen']);
  const etappen = etappenVon(d).length > 0;
  const satz = log ? T('entsteht-aus-den') : !etappen ? T('aenderungen-ohne-etappen') : mitKiHier(d) ? T('aenderungen-geordnet') : T('ordne-selbst-zu');
  const knoepfe = log || zustand.formular ? null : [knopf(T('plus-neue-aenderung'), () => tun.neueAenderungAuf(), 'blau gross', { id: 'neueaenderungauf' }), mitKiHier(d) ? knopf(T('antwort-der-ki-einfuegen'), () => tun.antwortEinfuegen(), 'ki gross', { id: 'einspielen' }) : null];
  const abgleich = !zustand.formular && istPm(d) ? abgleichknopf(d, tun) : null;
  const kopf = log ? titelreihe(d, T('changelog'), zustand, tun, { satz, ohneFrage: true }) : austauschkopf(d, W('Änderungen'), zustand, tun, { satz, abgleich, davor: knoepfe ? [knoepfe[0]] : [], danach: knoepfe ? [knoepfe[1]] : [], ohneFrage: !!zustand.formular });
  return el('div', { klasse: 'zweiteilig' }, el('main', { klasse: 'mitte' }, kopf,
    log ? changelogAnsicht(d).flat() : [neueAenderungFormular(d, zustand, tun), mitEinzelheiten([aenderungsliste(d, zustand, tun), etappen ? null : paketgruppe(d, zustand, tun)], e && e.ablage === 'aktiv' ? aenderungsdetail(d, e, zustand, tun) : null)]), aenderungsrand(d, zustand, tun));
}
