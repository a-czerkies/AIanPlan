// Aktionen der Hilfe. Sie steht rechts neben der Arbeit, bei wenig Platz und für breite Teile an deren Stelle. Die Arbeit bleibt dabei unverändert. Sie ändern nie das Projekt, nur was man sieht und was der Browser sich merkt.
import { T, oberflaechensprache } from './logik/sprache.mjs';
import { ansichtHilfe, handbuchliste, istBreit, zeilenId } from './anzeige/hilfe.mjs';
import { ansichtAblaufrand } from './anzeige/ablaufrand.mjs';
import { fuehrungaktionen } from './aktionen_fuehrung.mjs';
import { wartendeAntwort } from './anzeige/weg.mjs';
import { ablaufliste } from './logik/ablaufliste.mjs';
import { hilfelage, hilferoller, ordne, passtDaneben, rollstand, setzeRollstand } from './anzeige/geruest.mjs';
import { stelleBlase } from './anzeige/blasen.mjs';
import { TEXT_HILFE } from './anzeige/texte.mjs';
import { baueHilfe, findeMarke, loesungFuer } from './logik/handbuch.mjs';
import { seitenhilfe } from './logik/seitenhilfe.mjs';
import { durchgangsstand } from './logik/durchgang.mjs';
import { etappenStand, etappenVon, naechsteEtappe, testsVon } from './logik/plan.mjs';
import { artVon, schemaVon } from './logik/team.mjs';
import { kannStandAbgeben } from './logik/teilstand.mjs';
import { hatInhalt, istPm, vorgabenListe } from './logik/projekt.mjs';

const ORT_ANFANG = { bereich: 'seite', anleitung: null, kapitel: null, nach: null, suche: '', von: '', alleKi: false, bild: true, tabelle: 'EINTRAG', schema: null, funde: null };
// Was davon aus einem Projekt stammen kann: das Ergebnis von „Projektdatei prüfen“, Suchwörter, die gewählte Tabelle und das Schaubild zur Projektart. Der Rest nennt nur eine Seite der Hilfe.
const VOM_PROJEKT = ['suche', 'von', 'tabelle', 'schema', 'funde'];

// feld: der Platz der Hilfe unter Kopf, Reitern und Schritten
export function hilfeaktionen({ dienst, zustand, tun, merke, feld, seitenname, seitenort, geschuetzt, zeichneStand, gewechselt, inhalt, erlaubt, stoerung, einOranger }) {
  const hilfen = {};
  let ort = { ...ORT_ANFANG };
  let schritte = {};
  let zeigFehlt = null;
  let gezeichnet = '';
  let vorher = null;
  // Rollstand der Arbeit beim Öffnen und gleich danach. Hat sich nichts bewegt, kommt beim Schließen genau der alte zurück.
  let arbeit = null;
  let danach = '';
  // Was am Rand zu sehen war, bevor ein breiter Teil aufging
  let amRand = { bereich: 'seite' };
  // Die Seite der Hilfe, bevor „Ablauf“ an ihre Stelle kam. Es ist immer nur eins von beiden offen.
  let letzteHilfe = null;
  // Das große Schaubild gehört zu „Ablauf“, wenn es von dort kam, sonst zur Hilfe.
  const istAblauf = () => ort.bereich === 'ablauf' || (ort.bereich === 'ablaeufe' && amRand.bereich === 'ablauf');
  let sucht = false;
  // Am selben Platz steht sonst die Führung. Hilfe und Ablauf gehen vor, solange sie offen sind.
  let offen = false;
  const fuehrung = fuehrungaktionen({ dienst, zustand, tun, merke, feld, inhalt, frei: () => !offen, erlaubt, stoerung, einOranger });
  try { const x = JSON.parse(merke('cockpit-hilfe') || '{}'); for (const k of ['bereich', 'anleitung', 'kapitel', 'nach']) if (typeof x[k] === 'string') ort[k] = x[k]; } catch { /* dann beginnt die Hilfe vorn */ }
  try { const x = JSON.parse(merke('cockpit-schritte') || '{}'); if (x && typeof x === 'object' && !Array.isArray(x)) schritte = x; } catch { /* dann ist nichts abgehakt */ }
  if (ort.nach === 'Ablaufschema') Object.assign(ort, { bereich: 'ablaeufe', nach: null });
  if (!TEXT_HILFE.bereiche.some(([w]) => w === ort.bereich)) ort.bereich = 'seite';

  const texte = () => { const s = oberflaechensprache(); return (hilfen[s] ||= baueHilfe(...['handbuchtext', 'kurztext'].map((id) => document.getElementById(id + '-' + s).textContent))); };
  const projekt = () => (zustand.ansicht === 'projekt' && dienst.p ? dienst.p : null);
  const wem = () => (projekt() ? projekt().id : 'start');
  const haken = (id) => { const x = (schritte[wem()] || {})[id]; return Array.isArray(x) ? x : []; };

  const angaben = () => {
    const p = projekt();
    const ohneKi = !!p && p.daten.PROJEKT[0].mit_ki === false;
    return { hilfe: texte(), typ: p ? (istPm(p.daten) ? 'pm' : 'bau') : null, ablauf: ort.bereich === 'ablauf' && p ? ablaufliste(p.daten, wartendeAntwort(zustand, p.daten)) : null, vomAblauf: istAblauf(), ablaufda: !!p, ort: { ...ort, schema: ort.schema || (p ? schemaVon(p.daten) : 'mit') }, haken, ohneKi, zeigFehlt, neben: hilfelage() === 'neben', passt: passtDaneben(), geschuetzt: geschuetzt(), fuehrt: tun.fuehrt(),
      seite: seitenhilfe(zustand.ansicht === 'neu' ? 'Neu' : zustand.ansicht === 'projekt' && !p ? 'Start' : zustand.ansicht === 'projekt' && zustand.ablage ? zustand.ablage : seitenname(), p && p.daten, zustand.projekte.length) };
  };

  // Neu gezeichnet wird nur, was sich geändert hat. So bleiben Fokus und Bildlauf in der Hilfe stehen.
  function zeichneHilfe({ immer = false } = {}) {
    if (!offen) { fuehrung.zeichne(); return; }
    // Ohne offenes Projekt gibt es am Rand keinen Ablauf.
    if (ort.bereich === 'ablauf' && !projekt()) { zu(); return; }
    zeigeWelches();
    if (istBreit(ort) !== 'breit' in feld.dataset) { feld.toggleAttribute('data-breit', istBreit(ort)); ordne(); if (hilfelage() === 'fuellt') blaseWeg(); }
    const h = angaben();
    const jetzt = JSON.stringify([h.ort, h.neben, h.passt, h.ohneKi, h.geschuetzt, zeigFehlt, ort.bereich === 'seite' ? h.seite : null, h.ablauf, wem(), schritte[wem()] || null]);
    if (!immer && jetzt === gezeichnet) return;
    const gleich = gezeichnet && JSON.parse(gezeichnet);
    const dieselbe = gleich && ['bereich', 'anleitung', 'kapitel', 'nach'].every((k) => gleich[0][k] === h.ort[k]) && gleich[1] === h.neben && (ort.bereich !== 'seite' || gleich[6].titel === h.seite.titel);
    const stelle = dieselbe ? hilferoller().scrollTop : 0;
    gezeichnet = jetzt;
    gewechselt();
    const war = feld.contains(document.activeElement) ? document.activeElement.id : null;
    feld.replaceChildren(h.ablauf ? ansichtAblaufrand(h.ablauf, projekt().daten, h.neben, tun) : ansichtHilfe(h, tun));
    hilferoller().scrollTop = stelle;
    // Der Schritt, an dem man ist, ist beim Öffnen zu sehen, und auch, wenn er wechselt.
    if (h.ablauf && !(dieselbe && gleich[7] && gleich[7].hier === h.ablauf.hier)) zeigeSchritt();
    if (war !== null) (document.getElementById(war) || document.getElementById('hilfetitel')).focus({ preventScroll: true });
  }
  const zeigeSchritt = () => { const x = feld.querySelector('[aria-current="step"]'); if (!x || hilfelage() !== 'neben') return; const [f, q] = [feld.getBoundingClientRect(), x.getBoundingClientRect()]; if (q.bottom > f.bottom - 60 || q.top < f.top) feld.scrollTop += q.top - f.top - (f.height - q.height) / 2; };
  // Welcher der beiden Knöpfe oben gewählt ist
  const zeigeWelches = () => { const x = istAblauf(); if (zustand.ablaufOffen === x) return; zustand.ablaufOffen = x; feld.setAttribute('aria-label', x ? T('ablauf') : TEXT_HILFE.titel); zeichneStand(); };
  // „Ablauf“ merkt sich der Browser nicht, sonst öffnete die Hilfe später damit.
  const sichere = () => ort.bereich !== 'ablauf' && merke('cockpit-hilfe', JSON.stringify({ bereich: ort.bereich, anleitung: ort.anleitung, kapitel: ort.kapitel, nach: ort.nach }));
  // Die Arbeit wird nur verdeckt, nicht abgebaut: Was halb getippt ist, bleibt stehen.
  const blaseWeg = () => { const b = document.getElementById('blase'); if (b) b.remove(); };
  const auf = () => {
    if (offen) return;
    vorher = document.activeElement;
    arbeit = { ort: seitenort(), stand: rollstand() };
    offen = true;
    fuehrung.zeichne();
    feld.toggleAttribute('data-breit', istBreit(ort));
    feld.hidden = false;
    zustand.hilfeOffen = true;
    zustand.ablaufOffen = istAblauf();
    feld.setAttribute('aria-label', zustand.ablaufOffen ? T('ablauf') : TEXT_HILFE.titel);
    gezeichnet = '';
    zeichneStand();
    ordne();
    danach = JSON.stringify(rollstand());
    const b = document.getElementById('blase');
    if (hilfelage() === 'fuellt') blaseWeg(); else if (b && b.richte) b.richte();
  };
  const zu = () => {
    if (!offen) return false;
    const still = arbeit && arbeit.ort === seitenort() && danach === JSON.stringify(rollstand()) ? arbeit.stand : null;
    offen = false;
    feld.hidden = true;
    zustand.hilfeOffen = false;
    if (istAblauf()) zurHilfeseite();
    zustand.ablaufOffen = false;
    zeigFehlt = null;
    feld.replaceChildren();
    zeichneStand();
    ordne();
    fuehrung.zeichne();
    if (still) setzeRollstand(still);
    const b = document.getElementById('blase');
    if (b && b.richte) b.richte();
    gewechselt();
    return true;
  };
  // Für die Zurück-Taste: welche Seite der Hilfe zu sehen ist. Führt „Zeig mir, wo“ darunter gerade woandershin, zählt nur die Arbeit.
  const lage = () => (!offen || sucht ? null : { bereich: ort.bereich, anleitung: ort.anleitung, kapitel: ort.kapitel, nach: ort.nach });
  const stelleLage = (l) => {
    if (!l) { zu(); return; }
    if (JSON.stringify(l) === JSON.stringify(lage())) return;
    zeigFehlt = null;
    Object.assign(ort, { suche: '', von: '' }, l);
    auf();
    sichere();
    zeichneHilfe({ immer: true });
    hilferoller().scrollTop = 0;
    document.getElementById('hilfetitel').focus({ preventScroll: true });
  };
  // Was breit ist, merkt sich, wohin es am Rand zurückgeht.
  const merkeRand = () => { if (!istBreit(ort)) amRand = { bereich: ort.bereich, anleitung: ort.anleitung, kapitel: ort.kapitel, nach: ort.nach }; };
  // Danach steht in der Hilfe wieder, was vor „Ablauf“ dort stand.
  const zurHilfeseite = () => { Object.assign(ort, { ...ORT_ANFANG, ...(letzteHilfe || {}) }); letzteHilfe = null; amRand = { bereich: 'seite' }; };
  const anRand = () => Object.assign(ort, { anleitung: null, kapitel: null, nach: null, suche: '', von: '' }, amRand);

  // Führt zur Seite, an der eine Stelle zu finden ist. Löst dort nichts aus. Liefert den Schlüssel des Grunds, wenn es sie nicht gibt.
  async function geheHin(was) {
    const p = projekt();
    if (['neu', 'name', 'ordner', 'anlegen', 'haupt', 'teil'].includes(was)) {
      // Ein offenes Projekt oder ein angefangenes Formular verlässt nur der Nutzer selbst.
      if (was === 'neu') return zustand.ansicht === 'start' ? null : zustand.ansicht === 'neu' ? 'schonneu' : 'heute';
      if (p && ['haupt', 'teil'].includes(was)) return 'heute';
      if (zustand.ansicht !== 'neu') { if (['haupt', 'teil'].includes(was)) await tun.neu(); else return 'name'; }
      return zustand.ansicht === 'neu' ? null : 'name';
    }
    if (!p) return 'projekt';
    const d = p.daten;
    const ki = d.PROJEKT[0].mit_ki !== false;
    if (!ki && ['pruefen', 'pruefenholen', 'durchgang', 'plan', 'planholen', 'noetig', 'holenchat', 'holenagent', 'aenderungspaket'].includes(was)) return 'ki';
    const punkt = (test) => vorgabenListe(d).find((x) => test(hatInhalt(d, x.eintrag.eintrag_id)));
    const e = naechsteEtappe(d);
    const zumPunkt = (x) => tun.geheZiel('punkt', x.eintrag.eintrag_id);
    if (was === 'haupttext' || was === 'archivieren') { const x = punkt(() => true); if (!x) return 'haupttext'; await zumPunkt(x); }
    else if (was === 'weiter') { const x = punkt((voll) => voll); if (!x) return 'weiter'; await zumPunkt(x); }
    else if (was === 'ueberspringen') { const x = punkt((voll) => !voll); if (!x) return 'ueberspringen'; await zumPunkt(x); }
    else if (was === 'pruefen' && zustand.reiter === 'Vorgaben' && zustand.teil === 'pruefung' && !zustand.ablage) return null;
    else if (['vorgaben', 'punktneu', 'pruefen'].includes(was)) { if (zustand.reiter !== 'Vorgaben' || zustand.teil !== 'punkt' || zustand.ablage) await tun.geheZiel('punkt'); }
    else if (was === 'pruefenholen') await tun.geheZiel('pruefung');
    else if (was === 'durchgang') { if (!durchgangsstand(d).offen) return 'durchgang'; await tun.geheZiel('durchgang'); }
    else if (was === 'entwuerfe' || was === 'bildfeld') { await tun.zeigeReiter('Entwürfe'); if (was === 'bildfeld' && !document.getElementById('bildwahl')) await tun.stufe2('Entwürfe', 'eigene'); }
    else if (was === 'plan' || was === 'planselbst') { await tun.zeigeReiter('Plan'); if (etappenVon(d).length) return was; const m = was === 'planselbst' && (document.getElementById('selbstanlegen') || document.body).closest('details'); if (m) m.open = true; }
    else if (was === 'planholen') { await tun.zeigeReiter('Plan'); if (etappenVon(d).length) return was; await tun.stufe2('Plan', 'ki'); }
    else if (['noetig', 'holenchat', 'holenagent'].includes(was)) await tun.zurAusgabe();
    else if ((was === 'tests' || was === 'testkarte') && istPm(d)) { await tun.zeigeTests(null); if (was === 'testkarte' && !document.querySelector('main .testkarte')) return was; }
    else if (was === 'testprotokoll') { await tun.zeigeReiter('Tests'); }
    else if (was === 'tests' || was === 'testkarte') { const mit = e && testsVon(d, e.eintrag_id).length ? e : etappenVon(d).find((x) => testsVon(d, x.eintrag_id).length); if (!mit && was === 'testkarte') return was; if (mit) await tun.zeigeTests(mit.eintrag_id); else await tun.zeigeReiter('Tests'); }
    else if (was === 'etappe' || was === 'abnehmen') { if (!e || etappenStand(d, e) !== 'Läuft') return was; await tun.geheZiel('etappe', e.eintrag_id); }
    else if (was === 'standabgeben' || was === 'standspeichern') { if (!kannStandAbgeben(d)) return 'standabgeben'; await tun.zumStandAbgeben(true); }
    else if (was === 'vomhaupt' || was === 'anshaupt') { if (artVon(d) !== 'teil') return 'standabgeben'; await tun.zeigeReiter('Aufgaben'); }
    else if (['teilstaende', 'standeinlesen', 'anteile'].includes(was)) { if (artVon(d) !== 'haupt') return 'teilstaende'; await tun.zuTeilstaenden(true); }
    else if (was === 'aenderungen' || was === 'neuereintrag' || was === 'einspielen' || was === 'aenderungspaket') await tun.zeigeReiter('Änderungen');
    return null;
  }

  // Ist der gezeigte Knopf gesperrt, steht der Grund gleich dabei.
  const warumGesperrt = (ziel) => { const g = ziel.getAttribute('aria-disabled') === 'true' && ziel.getAttribute('aria-description'); return g ? ' ' + TEXT_HILFE.nochNicht + ' ' + g : ''; };

  function zeig(ziel, text) {
    const neben = hilfelage() === 'neben';
    if (neben) zeichneHilfe(); else zu();
    // Beim Schließen entsteht der Kopf neu, auch der Knopf darin.
    stelleBlase(ziel.isConnected ? ziel : document.getElementById(ziel.id) || ziel, TEXT_HILFE.hier, text, neben ? null : [TEXT_HILFE.zurueckHilfe, () => tun.hilfeAuf()]);
  }

  const WO = {
    neu: '#neuesprojekt', name: '#name', ordner: '#ordnerwahl:not([aria-disabled])', anlegen: '#projektanlegen', haupt: '#art-haupt', teil: '#art-teil', vorgaben: '.reiter[data-reiter="Vorgaben"]', haupttext: '#haupttext', weiter: '#punktweiter', ueberspringen: '#ueberspringen', archivieren: '#punkttun [aria-label^="Archiv"]', punktneu: '#hinzufuegen',
    pruefen: '#schritttitel, #weg-1', pruefenholen: '#holen, #nochmal', durchgang: '.offenstelle h2', entwuerfe: '.reiter[data-reiter="Entwürfe"]', bildfeld: '#bildwahl', plan: '#start-plan, #schritttitel', planholen: '#holen, #nochmal', planselbst: '#selbstanlegen', ausgabe: '#zurausgabe', typpm: '#typ-projektmanagement', meinname: '#ich-vorname', standholen: '#standholen, #standanfang', holen: '#holen, #nochmal', pmantwort: '#pmantwort', planreiter: '.reiter[data-reiter="Plan"]', pmplan: '#start-plan', pmetappe: '#neueetappe, #selbstanlegen', plustermin: '#plustermin', termine: '.reiter[data-reiter="Termine"]', festhalten: '[id^="festhalten-"], #zuergebnissen', ergebnisart: '#ergebnisart-aufgabe', ergebnisdazu: '#ergebnisdazu', terminfertig: '#terminfertig, #nichtsheraus', kalendereinlesen: '#kalendereinlesen', neuesabgleichen: '#neuesabgleichen, #abgleichen', berichterstellen: '#berichterstellen, #abschlussbericht', berichtmerken: '#berichtmerken', menueabschluss: '#menueabschluss', nochoffen: '#nochoffen', abschlussdatei: '#abschlussbericht, #dokuholen', insarchiv: '#projektabschliessen', noetig: '#nochnoetig', holenchat: '#ort-chat .ortname, #nochmal', holenagent: '#ort-pc .ortname, #nochmal',
    tests: '.reiter[data-reiter="Tests"]', testkarte: 'main .testkarte, main [id^="titel-"]', testprotokoll: '#rand-protokoll', etappe: '[id^="schritt-"]:not(:checked):not([aria-disabled]) || #schritt-geplant_am', abnehmen: '#abnehmen', aenderungen: '.reiter[data-reiter="Änderungen"]', neuereintrag: '#neueaenderungauf, #neuereintrag', aenderungspaket: '#start-aenderungspaket', einspielen: '#einspielen', teststarten: '#testsstarten, #testgut', diskette: '#diskette', laden: '#projektladen', projektmenue: '.projektwahl', standabgeben: '#standabgeben h1', standspeichern: '#standspeichern', teilstaende: '#teilstaende h1', standeinlesen: '#teileholen', anteile: '#anteileabgeben', vomhaupt: '#hauptholen', anshaupt: '#anshauptabgeben', ohneki: '#stellung-ohne',
  };

  Object.assign(tun, {
    // Aus der Führung heraus: die Hilfe zu genau dieser Seite
    fuehrungKlemmt: () => { Object.assign(ort, { ...ORT_ANFANG }); amRand = { bereich: 'seite' }; tun.hilfeAuf(); sichere(); },
    // Knopf und F1 öffnen am Rand, auch wenn zuletzt ein breiter Teil offen war.
    hilfeAuf: () => { if (istAblauf()) zurHilfeseite(); if (istBreit(ort)) anRand(); auf(); zeichneHilfe({ immer: true }); document.getElementById('hilfetitel').focus({ preventScroll: true }); },
    hilfeAus: () => {
      // Wer links weitergearbeitet hat, bleibt dort.
      const links = document.activeElement !== document.body && !feld.contains(document.activeElement);
      const knopf = istAblauf() ? 'ablaufknopf' : 'infoknopf';
      if (!zu() || links) return;
      const alt = vorher && vorher.id === 'fuehrungklemmt' && document.getElementById('fuehrungklemmt');
      const ziel = alt ? alt : vorher && vorher.isConnected && vorher !== document.body && vorher.getClientRects().length ? vorher : document.getElementById(knopf);
      ziel.focus({ preventScroll: true });
    },
    // An einem gemerkten Feld hinge sonst das ganze Projekt, auch nach dem Sperren. In gezeichnet stehen an Stelle 6 und 7 die Hilfe zur Seite und der Ablauf mit den Titeln. Der Rest bleibt, damit eine offene Anleitung nicht nach oben springt.
    // Was aus dem Projekt stammen kann, verschwindet auch sofort von der Seite. Eine offene Anleitung bleibt an ihrer Stelle.
    vergissHilfestelle: () => {
      vorher = null; arbeit = null;
      const zuSehen = !!zeigFehlt || VOM_PROJEKT.some((k) => ort[k] !== ORT_ANFANG[k]);
      zeigFehlt = null;
      for (const k of VOM_PROJEKT) ort[k] = ORT_ANFANG[k];
      gezeichnet = offen && gezeichnet ? JSON.stringify(JSON.parse(gezeichnet).map((x, i) => (i === 0 ? { ...x, ...Object.fromEntries(VOM_PROJEKT.map((k) => [k, ORT_ANFANG[k]])) } : i === 5 || i === 7 ? null : i === 6 ? {} : x))) : '';
      if (!offen || !zuSehen || ort.bereich === 'ablauf') return;
      const stelle = hilferoller().scrollTop;
      feld.replaceChildren(ansichtHilfe(angaben(), tun));
      hilferoller().scrollTop = stelle;
    },
    // Wer woanders hingeht, sieht dort die Arbeit. Steht die Hilfe daneben, bleibt sie offen.
    hilfeWeg: () => { if (sucht || hilfelage() !== 'fuellt') return; if (istBreit(ort) && passtDaneben()) { anRand(); sichere(); zeichneHilfe(); } else zu(); },
    hilfeAnRand: () => { zeigFehlt = null; anRand(); sichere(); zeichneHilfe({ immer: true }); document.getElementById('hilfetitel').focus({ preventScroll: true }); },
    hilfeAblaeufe: () => { if (!offen || istAblauf()) amRand = { bereich: 'seite' }; else merkeRand(); Object.assign(ort, { bereich: 'ablaeufe', anleitung: null, kapitel: null, nach: null, suche: '', von: '' }); auf(); tun.hilfeOrt({}); },
    hilfeUm: () => (!offen || istAblauf() ? tun.hilfeAuf() : tun.hilfeAus()),
    // Der Knopf „Ablauf“. Ohne offenes Projekt öffnet er gleich das große Schaubild.
    ablaufUm: () => {
      if (offen && istAblauf()) { tun.hilfeAus(); return; }
      const davor = istBreit(ort) ? amRand : { bereich: ort.bereich, anleitung: ort.anleitung, kapitel: ort.kapitel, nach: ort.nach };
      amRand = { bereich: 'ablauf' };
      letzteHilfe = davor;
      Object.assign(ort, { bereich: projekt() ? 'ablauf' : 'ablaeufe', schema: null, anleitung: null, kapitel: null, nach: null, suche: '', von: '' });
      auf();
      zeichneHilfe({ immer: true });
      if (!projekt()) hilferoller().scrollTop = 0;
      document.getElementById('hilfetitel').focus({ preventScroll: true });
    },
    ablaufGross: () => tun.hilfeOrt({ bereich: 'ablaeufe', schema: null }),
    hilfeOrt: (mehr) => { zeigFehlt = null; ort.von = ''; merkeRand(); Object.assign(ort, mehr); sichere(); zeichneHilfe({ immer: true }); hilferoller().scrollTop = 0; document.getElementById('hilfetitel').focus({ preventScroll: true }); },
    // ziel: Marke aus dem Handbuch. text: Zeile in „Wenn etwas klemmt“ oder Überschrift, zu der gesprungen wird
    hilfeZu: (ziel, text = null, von = '') => {
      const x = findeMarke(texte(), ziel);
      if (!x) return;
      zeigFehlt = null;
      Object.assign(ort, { suche: '', von, nach: null }, x.anleitung ? { bereich: 'anleitungen', anleitung: x.anleitung } : { bereich: 'handbuch', kapitel: x.kapitel });
      auf();
      sichere();
      zeichneHilfe({ immer: true });
      const zeile = x.kapitel === 'k-klemmt' && text ? zeilenId(texte(), text) : null;
      const da = (zeile && document.getElementById(zeile)) || (x.marke && document.getElementById('marke-' + x.marke)) || (text && [...feld.querySelectorAll('h3')].find((q) => q.textContent === text)) || null;
      hilferoller().scrollTop = 0;
      if (da) { da.scrollIntoView({ block: 'start' }); da.classList.add('angesprungen'); da.focus({ preventScroll: true }); } else document.getElementById('hilfetitel').focus({ preventScroll: true });
    },
    hilfeSuche: (w) => { Object.assign(ort, { suche: w, von: '', kapitel: null, nach: null, bereich: 'handbuch', anleitung: null }); const l = document.getElementById('hilfeliste'); if (l) { l.replaceChildren(...handbuchliste(angaben(), tun).flat(5).filter(Boolean)); gezeichnet = ''; } else { zeichneHilfe({ immer: true }); const f = document.getElementById('hilfesuche'); f.focus(); f.setSelectionRange(w.length, w.length); } },
    hakeSchritt: (id, i, an) => { const x = { ...(schritte[wem()] || {}) }; x[id] = an ? [...haken(id), i] : haken(id).filter((n) => n !== i); schritte = { ...schritte, [wem()]: x }; merke('cockpit-schritte', JSON.stringify(schritte)); zeichneHilfe(); },
    // Für „Nachschlagen“: Tabelle, Schaubild, Ablaufschema, Prüfergebnis
    info: (mehr) => { Object.assign(ort, mehr); const war = document.activeElement ? document.activeElement.id : ''; zeichneHilfe({ immer: true }); const n = document.getElementById(war); if (n) n.focus({ preventScroll: true }); },
    zeigWo: async (was, text) => {
      zeigFehlt = null;
      sucht = true;
      let grund = null;
      try { grund = await geheHin(was); } finally { sucht = false; }
      const fuellt = hilfelage() === 'fuellt';
      if (fuellt) feld.hidden = true;
      const ziel = grund ? null : WO[was].split(' || ').map((w) => [...document.querySelectorAll(w)].find((x) => x.getClientRects().length)).find(Boolean);
      if (fuellt) feld.hidden = false;
      if (grund === 'heute' && document.getElementById('zuProjekten')) return zeig(document.getElementById('zuProjekten'), TEXT_HILFE.fehlt.heute);
      // Ein Hinweis, der beim Seitenwechsel aufging, stünde sonst unsichtbar hinter der Hilfe und finge Escape ab.
      if (!ziel) { if (fuellt) blaseWeg(); zeigFehlt = { bei: ort.anleitung + was, text: TEXT_HILFE.fehlt[grund || was] || TEXT_HILFE.fehlt.sonst }; zeichneHilfe({ immer: true }); return; }
      // Steckt die Stelle in etwas Zugeklapptem, zum Beispiel „Mehr einstellen“, geht es auf.
      for (let x = ziel.closest('details'); x; x = x.parentElement.closest('details')) if (!ziel.closest('summary')) x.open = true;
      zeig(ziel, text.replace(/\*\*/g, '') + warumGesperrt(ziel));
    },
  });

  addEventListener('keydown', (e) => {
    if (e.key === 'F1') {
      e.preventDefault();
      const d = document.querySelector('dialog[open]');
      if (d) { const x = d.querySelector('.dialoghilfe'); if (x) x.open = !x.open; return; }
      tun.hilfeUm();
      return;
    }
    if (e.key === 'Escape' && offen && !e.defaultPrevented && !document.querySelector('dialog[open]') && !document.getElementById('blase')) {
      // Oben gehört Escape zuerst dem, was dort offen ist, etwa einem Menü oder der Suche.
      if (!feld.contains(document.activeElement) && document.activeElement !== document.body && document.activeElement.closest('.menue, .projektplatz, .suchplatz, svg, canvas, [data-escape]')) return;
      e.preventDefault();
      tun.hilfeAus();
    }
  });
  return { zeichneHilfe, lage, fuehrungDa: () => fuehrung.da(), fuehrungBald: () => fuehrung.bald(), stelleLage, loesung: (titel) => loesungFuer(texte(), titel), kapitel: (id) => texte().kapitel.find((k) => k.id === id) };
}
