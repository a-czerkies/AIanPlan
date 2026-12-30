// Reiter „Vorgaben“: der gewählte Punkt mit seinen Bausteinen und die rechte Leiste.
import { N, T, jeSprache, W } from '../logik/sprache.mjs';
import { eintragMit, istEigenerPunkt } from '../logik/eintraege.mjs';
import { ablagefeld, ablageflaeche, beschreibungsfeld, bildAdresse, el, knopf, punktzeichen } from './bau.mjs';
import { punktWeiterZu } from './ziel.mjs';
import { anhangkarte } from './anhaenge.mjs';
import { ansichtAusgabe } from './ausgabe.mjs';
import { ansichtUmstieg } from './umstieg.mjs';
import { ansichtBericht } from './bericht.mjs';
import { ansichtPmAbschluss, ansichtPmAusgabe } from './pmausgabe.mjs';
import { ansichtFertig, ansichtGanzes, gradeEntschieden, offenesFeld } from './durchgang.mjs';
import { GANZES, durchgangsliste, offenesAn } from '../logik/durchgang.mjs';
import { PRUEFTITEL, ansichtPruefung, fragenKnopf, fragenListe } from './pruefung.mjs';
import { zuStelle } from './sperre.mjs';
import { randleiste } from './liste.mjs';
import { skizzenfeld } from './skizze.mjs';
import { BEISPIELSKIZZEN } from '../logik/beispielskizzen.mjs';
import { bausteineVon, bildVon, bildtext, hatInhalt, istEntfernt, istPflichtpunkt, istPm, listenpunkte, rolleVon, technischeAb, textBaustein, vorgabenListe } from '../logik/projekt.mjs';
import { istUebersprungen, nachPunkt, vorPunkt } from '../logik/weg.mjs';
import { STAND_HOLEN, standUebernommen } from '../logik/pmweg.mjs';
import { etappenVon } from '../logik/plan.mjs';
import { MITBRINGEN } from '../logik/datenmodell.mjs';
import { bautSchon, giltMitbringen, mitgebracht, punktMitbringen } from '../logik/mitbringen.mjs';
import { laufkarte } from './pmuebergabe.mjs';
import { standknopf } from './pmteile.mjs';
import { wartendeAntwort, weiterIstDran } from './weg.mjs';
import { uebergabestand } from './uebergabe.mjs';
import { hilfeZu, statusVon, vorgabenStand } from '../logik/pruefung.mjs';

// Grün heißt beschrieben, violett übersprungen, orange: hier ist etwas zu entscheiden, ein leerer Kreis: noch leer.
const leistenzeichen = (daten, id, offen) => (offen ? 'offen' : hatInhalt(daten, id) ? 'beschrieben' : statusVon(daten, id) === 'Übersprungen' ? 'spaeter' : 'leer');
// So heißt der Stand auf der Seite. „Vorschlag“ und „Fragen offen“ sind für den Nutzer dasselbe: Es wartet eine Frage auf ihn.
// Der Satz steht so in der Projektdatei und in jedem Prompt. Nur auf der Seite heißt es kurz „Beispiel: “.
const mitBeispiel = (satz) => satz.replace('Zum Beispiel: ', 'Beispiel: ').replace('For example: ', 'Example: ');
function standwort(daten, id) {
  const s = statusVon(daten, id);
  if (s === 'Leer' && offenesAn(daten, id).length) return T('frage-offen');
  if (s === 'Vorschlag' && !hatInhalt(daten, id) && daten.VORGABE.find((v) => v.eintrag_id === id).uebersprungen_am) return W('Übersprungen');
  return { Leer: T('noch-leer'), Entwurf: T('beschrieben-schild'), Vorschlag: T('frage-offen'), 'Fragen offen': T('frage-offen') }[s] || W(s);
}
const SKIZZENHINWEIS = jeSprache(() => ({
  ablauf: T('hier-zeichnen-schritte-als'),
  datenmodell: T('hier-zeichnen-tabellen-als'),
}));

// ---------- Teile, die sich beim Schreiben mit ändern ----------

function punkteleiste(daten, zustand, tun) {
  const s = vorgabenStand(daten);
  const ki = daten.PROJEKT[0].mit_ki !== false;
  // Auf später Verschobenes zählt hier nicht als offen.
  const alles = durchgangsliste(daten);
  const offen = (ort) => offenesAn(daten, ort, alles).some((x) => x.stand === 'offen');
  const zeile = (id, name, art, wort, aktiv, tu, kennung = null) => el('button', { type: 'button', id: kennung, 'data-punkt': id, klasse: 'punkt' + (aktiv ? ' aktiv' : ''), title: wort, 'aria-current': aktiv ? 'true' : null, 'aria-label': name + ', ' + (art === 'offen' ? T('offen-klein') : wort), beiClick: tu },
    punktzeichen(art, 14), el('span', { klasse: 'punktname' }, name), art === 'offen' ? el('b', { klasse: 'offenwort', 'aria-hidden': 'true' }, T('offen-klein')) : null);
  const ganzes = zustand.teil === GANZES || offenesAn(daten, GANZES, alles).length > 0;
  return randleiste(daten, zustand, tun, [
    el('b', { klasse: 'fortschritt' }, s.punkte.length === 1 ? T('dein-punkt') : T('deine-punkte', s.punkte.length)),
    s.punkte.map((q) => zeile(q.id, W(q.titel), leistenzeichen(daten, q.id, offen(q.id)), standwort(daten, q.id), zustand.teil === 'punkt' && q.id === zustand.punkt, () => tun.waehlePunkt(q.id))),
    el('button', { type: 'button', id: 'hinzufuegen', klasse: 'punkt dazu', beiClick: () => tun.neuerPunkt() }, T('punkt-hinzufuegen')),
    ganzes ? zeile(GANZES, T('zum-ganzen-projekt'), offen(GANZES) ? 'offen' : 'beschrieben', T('alles-entschieden'), zustand.teil === GANZES, () => tun.zuOrt(GANZES), 'ganzes') : null,
    ki ? null : el('button', { type: 'button', id: 'trotzdempruefen', klasse: 'punkt' + (zustand.teil === 'pruefung' ? ' aktiv' : ''), beiClick: () => tun.geheZiel('pruefung') }, el('span', { klasse: 'punktname' }, T('von-einer-ki-pruefen')))].flat());
}

const statusschild = (daten, id) => el('span', { klasse: 'schild', id: 'statusschild' }, standwort(daten, id));

function geprueftHaken(daten, id, tun) {
  const s = statusVon(daten, id);
  const v = daten.VORGABE.find((x) => x.eintrag_id === id);
  const grund = { Leer: T('erst-etwas-eintragen'), 'Übersprungen': T('erst-etwas-eintragen'), Vorschlag: T('erst-den-vorschlag'), 'Fragen offen': T('erst-die-fragen') }[s];
  return el('label', { klasse: 'haken' + (grund ? ' mitsperre' : ''), id: 'geprueftfeld' }, el('input', { type: 'checkbox', id: 'geprueft', sperre: grund && { grund, ausweg: ['Vorschlag', 'Fragen offen'].includes(s) ? zuStelle(T('zur-offenen-stelle'), '#offenes > [id^=offen-]') : null }, checked: s === 'Geprüft', beiChange: (e) => tun.setzeGeprueft(id, e.target.checked) }), el('b', {}, T('geprueft-2')),
    s !== 'Geprüft' ? el('span', { klasse: 'neben' }, istPm(daten) ? T('pm-geprueft-von-wem') : T('geprueft-von-wem')) : v.geprueft_von === 'KI-Vorschlag' ? el('span', { klasse: 'neben' }, T('durch-die-ki-pruefung')) : null);
}

// Direkt neben der Überschrift, immer in dieser Reihenfolge. „Löschen“ steht allein rechts.
function punkttun(daten, e, tun) {
  const id = e.eintrag_id;
  const liste = vorgabenListe(daten);
  const i = liste.findIndex((x) => x.eintrag === e);
  const schieber = (zeichen, name, um) => knopf(zeichen, () => tun.schiebePunkt(id, um), '', { id: um < 0 ? 'punktrauf' : 'punktrunter', 'aria-label': T(name, N(e)), title: T(name, N(e)), sperre: !liste[i + um] && T(um < 0 ? 'sperr-schon-oben' : 'sperr-schon-unten') });
  // Einen Pflichtpunkt nimmt nichts weg. Die Knöpfe bleiben da und sagen, warum.
  const pflicht = daten.PROJEKT[0].mit_ki !== false && istPflichtpunkt(daten, id);
  const heisst = T(daten.PROJEKT[0].mit_ki === false ? 'uebersprungen-heisst-der' : 'uebersprungen-heisst-die');
  return el('div', { klasse: 'titelknoepfe', id: 'punkttun' },
    knopf(T('ueberspringen'), () => tun.ueberspringePunkt(id), '', { id: 'ueberspringen', title: pflicht ? null : heisst, sperre: !pflicht && hatInhalt(daten, id) && T('sperr-nicht-leer') }),
    knopf(T('archivieren'), () => tun.legeAb(id, 'archiv'), '', { 'aria-label': T('archivieren-2', N(e)) }),
    istEigenerPunkt(daten, id) ? [knopf(T('umbenennen'), () => tun.benennePunktUm(id), '', { id: 'umbenennen' }), schieber('▲', 'nach-oben-schieben', -1), schieber('▼', 'nach-unten-schieben', 1)] : null,
    el('span', { klasse: 'luecke' }), knopf(T('loeschen'), () => tun.legeAb(id, 'papierkorb'), 'rahmenrot', { 'aria-label': T('loeschen-2', N(e)) }));
}

// Unter dem Text: Zurück, Weiter, etwas hinzufügen, Frage an die KI. Darunter steht, wohin „Weiter“ springt.
function punktweiter(daten, e, zustand, tun) {
  const id = e.eintrag_id;
  const vor = vorPunkt(daten, id);
  const nach = nachPunkt(daten, id);
  const reihe = vorgabenListe(daten).map((x) => x.eintrag.eintrag_id);
  const etwasOffen = offenesAn(daten, id).some((x) => x.stand === 'offen');
  const springt = nach.offen && nach.ort !== reihe[reihe.indexOf(id) + 1] && (!etwasOffen || !hatInhalt(daten, id));
  const zumBauen = zustand.zurueckZumBauen;
  const wohin = zumBauen && zumBauen.projekt === daten.PROJEKT[0].projekt_id && zumBauen.punkt === id ? T('zurueck-zum-bauen-hinweis') : springt ? T('weiter-zum-offenen', nach.ort === GANZES ? T('zum-ganzen-projekt') : N(eintragMit(daten, nach.ort))) : '';
  return el('div', { klasse: 'stapel eng', id: 'punktfuss' },
    el('div', { klasse: 'reihe eng' }, vor ? knopf('← ' + T('zurueck'), () => tun.zuOrt(vor), 'hoch', { id: 'punktzurueck' }) : null,
      knopf((nach.ort ? T('weiter') : T('fertig')) + ' →', () => tun.punktWeiter(id), weiterIstDran(daten, zustand) && !etwasOffen ? 'weiter' : 'hoch', { ...punktWeiterZu(daten, zustand, id, wartendeAntwort(zustand, daten)), id: 'punktweiter', 'aria-describedby': wohin ? 'weiterwohin' : null }),
      el('span', { klasse: 'abstandhalter' }),
      knopf(T('bild-skizze-liste-oder'), () => tun.dazuUm(), 'hoch', { id: 'dazuknopf', 'aria-expanded': String(!!zustand.dazuOffen) }),
      el('div', { klasse: 'luecke' }), istPm(daten) && !fragtNachUnterlagen(daten, e.eintrag_id) ? standknopf(daten, tun) : null, fragenKnopf(daten, zustand.fragenOffen, tun)),
    wohin ? el('p', { klasse: 'neben', id: 'weiterwohin' }, wohin) : null);
}

// ---------- Bausteine ----------

function listenfeld(b, tun) {
  const punkte = listenpunkte(b.inhalt);
  if (!punkte.length) punkte.push('');
  const raum = el('div', { klasse: 'listenraum' });
  const melde = () => tun.setzeInhalt(b.baustein_id, [...punkte]);
  function male(fokus) {
    raum.replaceChildren(...punkte.map((x, i) => {
      const feld = el('input', { type: 'text', 'aria-label': T('listenpunkt', i + 1), value: x, beiInput: () => { punkte[i] = feld.value; melde(); }, beiKeydown: (e) => {
        if (e.isComposing) return;
        if (e.key === 'Enter') { e.preventDefault(); punkte.splice(i + 1, 0, ''); melde(); male(i + 1); }
        if (e.key === 'Backspace' && !feld.value && punkte.length > 1) { e.preventDefault(); punkte.splice(i, 1); melde(); male(Math.max(0, i - 1)); }
      } });
      const weg = () => {
        const leer = !x.trim() && !feld.value.trim();
        punkte.splice(i, 1);
        if (!punkte.length) punkte.push('');
        if (leer) melde(); else tun.entfernePunkt(b.baustein_id, [...punkte]);
        male(Math.max(0, i - 1));
      };
      return el('div', { klasse: 'listenzeile' }, el('span', { 'aria-hidden': 'true' }, i + 1 + '.'), feld, knopf(T('entfernen-2'), weg, '', { 'aria-label': T('listenpunkt-entfernen', i + 1) }));
    }), el('div', { klasse: 'reihe eng' }, knopf(T('listenpunkt-2'), () => { punkte.push(''); melde(); male(punkte.length - 1); }, '')));
    if (fokus !== undefined) raum.querySelectorAll('input')[fokus].focus();
  }
  male();
  return raum;
}

function bildfeld(p, id, b, tun, fest) {
  const a = b ? bildVon(p.daten, b.baustein_id) : null;
  const inhalt = a && p.anhaenge.get(a.anhang_id);
  const setze = (dateien) => { if (dateien.length) tun.setzeBild(id, b ? b.baustein_id : null, dateien[0]); };
  const waehle = knopf(a ? T('anderes-bild') : T('bild-auswaehlen'), () => tun.bildWaehlen(id, b ? b.baustein_id : null), '');
  const feld = a ? ablagefeld('bildfeld voll', setze) : ablageflaeche({ fett: T('bild-hineinziehen'), nimm: setze, knoepfe: waehle });
  feld.tabIndex = 0;
  feld.nimmBilder = setze;
  feld.setAttribute('role', 'group');
  feld.setAttribute('aria-label', a ? T('bild-2', a.name) : T('bild-einfuegen'));
  feld.addEventListener('paste', (e) => { const f = [...e.clipboardData.files]; if (f.length) { e.preventDefault(); setze(f); } });
  if (inhalt) feld.append(el('img', { src: bildAdresse(inhalt, a.medientyp), alt: bildtext(a) }));
  else if (a) feld.append(el('span', {}, T('der-inhalt-von-fehlt', a.name)));
  return baustein(T('bild'), T('bild-entfernen'), () => (fest ? tun.entferneFestes(id, 'bild', b ? b.baustein_id : null) : tun.entferneBaustein(b.baustein_id)), feld, a ? [el('div', { klasse: 'reihe eng' }, waehle), beschreibungsfeld(a.anhang_id, a.beschreibung, a.name, (x) => tun.setzeBeschreibung('ANHANG', a.anhang_id, x))] : null);
}

const baustein = (name, wegname, weg, ...inhalt) => el('section', { klasse: 'karte baustein', 'aria-label': name }, el('div', { klasse: 'bausteinkopf' }, el('h2', {}, name), knopf(wegname, weg, 'rahmenrot')), ...inhalt);

function bausteinfeld(p, id, b, tun) {
  const weg = () => tun.entferneBaustein(b.baustein_id);
  if (b.typ === 'text') {
    const t = el('textarea', { klasse: 'klein-hoch', 'aria-label': T('weiterer-text'), placeholder: T('schreib-einfach-los'), beiInput: () => tun.setzeInhalt(b.baustein_id, t.value) });
    t.value = typeof b.inhalt === 'string' ? b.inhalt : '';
    return baustein(T('weiterer-text'), T('weiteren-text-entfernen'), weg, t);
  }
  if (b.typ === 'liste') return baustein(T('liste'), T('liste-entfernen'), weg, listenfeld(b, tun));
  if (b.typ === 'skizze') return skizze(id, b, null, SKIZZENHINWEIS.ablauf, tun, () => weg());
  if (b.typ === 'bild') return bildfeld(p, id, b, tun, false);
  return null;
}

const skizze = (id, b, beispiel, hinweisText, tun, entferne) => {
  let kennung = b ? b.baustein_id : null;
  return skizzenfeld({ b, beispiel, hinweisText }, { entferne, beschreibe: (k, x) => tun.setzeBeschreibung('BAUSTEIN', k, x), setze: (inhalt) => { kennung = tun.setzeSkizze(id, kennung, inhalt); return kennung; }, zeigeBeispiel: () => { kennung = tun.zeigeBeispiel(id, kennung); return kennung; } });
};

// ---------- Ansicht ----------

// „Was soll deine Anwendung mitbringen?“ Sobald gebaut wird, steht nur noch da, was gewählt ist.
const MITBRINGWORT = jeSprache(() => ({ hilfe: [T('mitbringen-hilfe'), T('mitbringen-hilfe-satz')], ablauf: [T('mitbringen-ablauf'), T('mitbringen-ablauf-satz')], fuehrung: [T('mitbringen-fuehrung'), T('mitbringen-fuehrung-satz')], zweisprachig: [T('mitbringen-zweisprachig'), T('mitbringen-zweisprachig-satz')] }));
function mitbringkarte(d, tun) {
  const gewaehlt = mitgebracht(d);
  const fest = bautSchon(d);
  const kasten = (wert) => { const [name, satz] = MITBRINGWORT[wert]; return el('label', { klasse: 'mitbringzeile' }, el('input', { type: 'checkbox', id: 'mitbringen-' + wert, checked: gewaehlt.includes(wert), 'aria-describedby': 'mitbringsatz-' + wert, 'aria-label': name, beiChange: (e) => tun.setzeMitbringen(wert, e.target.checked) }), el('span', {}, el('b', {}, name), el('span', { klasse: 'neben', id: 'mitbringsatz-' + wert }, satz))); };
  return el('section', { klasse: 'karte mitbringkarte', id: 'mitbringen', 'aria-labelledby': 'mitbringtitel' }, el('h2', { id: 'mitbringtitel' }, T('mitbringen-titel')),
    ...(fest ? [el('p', { id: 'mitbringwahl' }, el('b', {}, T('mitbringen-gewaehlt-wort')), ' ', gewaehlt.length ? gewaehlt.map((w) => MITBRINGWORT[w][0]).join(', ') + '.' : T('mitbringen-nichts'))] : MITBRINGEN.map(kasten)),
    el('p', { klasse: 'mitbringimmer' }, el('b', {}, T('mitbringen-immer-wort')), ' ', T('mitbringen-immer')),
    fest ? [el('p', {}, T('mitbringen-im-bau')), el('div', { klasse: 'reihe' }, knopf(T('mitbringen-aenderung'), () => tun.neueAenderungAuf(), '', { id: 'mitbringaenderung' }))] : null);
}

// Der Tipp im leeren Feld: je Punkt ein Beispiel. Er ist nur Anzeige und steht nie in den Daten. Eigene Punkte behalten den allgemeinen Satz.
const BAUROLLEN = ['ziel', 'funktionen', 'nutzer', 'ablauf', 'vorbild', 'dokumentation', 'abnahme', 'offen', 'daten', 'datenmodell', 'grenzen', 'sicherheit'];
const PMROLLEN = ['ziel', 'umfang', 'beteiligte', 'ausgangslage', 'kosten', 'regeln', 'risiken', 'abnahme', 'offen'];
export const tippFuer = (d, id, rolle) => T(!istEigenerPunkt(d, id) && (istPm(d) ? PMROLLEN : BAUROLLEN).includes(rolle) ? 'tipp-' + (istPm(d) ? 'pm-' : 'bau-') + rolle : 'schreib-einfach-los');

function punktansicht(p, x, zustand, tun) {
  const d = p.daten;
  const id = x.eintrag.eintrag_id;
  const rolle = rolleVon(x.vorgabe);
  const erster = textBaustein(d, id);
  const text = el('textarea', { rows: 6, id: 'haupttext', 'aria-labelledby': 'punkttitel', placeholder: tippFuer(d, id, rolle), beiInput: () => tun.schreibe(id, text.value) });
  text.value = erster && typeof erster.inhalt === 'string' ? erster.inhalt : '';
  const bausteine = bausteineVon(d, id).filter((b) => b !== erster);
  // „Typischer Ablauf“ und „Datenmodell“ beginnen mit einer Skizze, „Vorbild“ mit einem Bild. Entfernt bleibt das Feld weg.
  const weg = (typ) => bausteine.some((b) => b.typ === typ && istEntfernt(b)) && !bausteine.some((b) => b.typ === typ && !istEntfernt(b));
  const alle = bausteine.filter((b) => !istEntfernt(b));
  const mitSkizze = SKIZZENHINWEIS[rolle] && !weg('skizze');
  const mitBild = rolle === 'vorbild' && !weg('bild');
  const festeSkizze = mitSkizze ? alle.find((b) => b.typ === 'skizze') || null : null;
  const festesBild = mitBild ? alle.find((b) => b.typ === 'bild') || null : null;
  const neu = (typ, name) => knopf('+ ' + name, () => tun.neuerBaustein(id, typ), '');
  const offenes = offenesFeld(d, id, zustand, tun);
  const pm = istPm(d);
  const technisch = technischeAb(d, id);
  return [
    technisch ? el('section', { klasse: 'zielhinweis', id: 'technikhinweis', 'aria-label': T('technische-punkte-satz') }, el('div', {}, el('p', {}, T('technische-punkte-satz') + (d.PROJEKT[0].mit_ki === false ? '' : ' ' + T('technische-punkte-ki')))), knopf(T('alle-technischen-ueberspringen'), () => tun.ueberspringeTechnische(id), '', { id: 'technischeueberspringen' })) : null,
    x.vorgabe.hilfetext ? istEigenerPunkt(d, id) ? el('p', { klasse: 'hilfe' }, T('eigener-punkt')) : el('p', { klasse: 'hilfe leitfrage' }, mitBeispiel(hilfeZu(d, x.vorgabe.hilfetext))) : null,
    rolle === 'ziel' && !pm && d.PROJEKT[0].mit_ki !== false && !d.PROJEKT[0].zielhinweis_zu_am ? el('section', { klasse: 'zielhinweis', id: 'zielhinweis', 'aria-label': T('zielhinweis-fett') }, el('div', {}, el('b', {}, T('zielhinweis-fett')), el('p', {}, T('zielhinweis-text'))), knopf(T('verstanden-zu'), () => tun.zielhinweisZu(), '', { id: 'zielhinweiszu', 'aria-label': T('verstanden') })) : null,
    text,
    punktMitbringen(d) === id ? mitbringkarte(d, tun) : null,
    punktweiter(d, x.eintrag, zustand, tun),
    zustand.dazuOffen ? el('div', { klasse: 'reihe eng', role: 'group', 'aria-label': T('was-moechtest-du') }, el('b', { 'aria-hidden': 'true' }, T('was-moechtest-du')), neu('bild', T('bild')), neu('skizze', T('skizze')), neu('liste', T('liste')), neu('text', T('text')), knopf(T('datei-oder-link-2'), () => tun.anhangUm(id), '', { id: 'anhangknopf-' + id, 'aria-expanded': String(zustand.anhangOffen === id) })) : null,
    zustand.fragenOffen ? fragenListe(d, 'Vorgaben', tun) : null,
    // Solange hier etwas zu entscheiden ist, kommt der Haken „Geprüft“ mit der Entscheidung.
    offenes || geprueftHaken(d, id, tun),
    mitSkizze ? skizze(id, festeSkizze, BEISPIELSKIZZEN[rolle], SKIZZENHINWEIS[rolle], tun, (k) => tun.entferneFestes(id, 'skizze', k)) : null,
    mitBild ? bildfeld(p, id, festesBild, tun, true) : null,
    ...alle.filter((b) => b !== festeSkizze && b !== festesBild).map((b) => bausteinfeld(p, id, b, tun)),
    anhangkarte(d, id, zustand, tun),
  ];
}

export function frischVorgaben(p, zustand, tun) {
  if (zustand.teil !== 'punkt' || !zustand.punkt) return [];
  const x = vorgabenListe(p.daten).find((q) => q.eintrag.eintrag_id === zustand.punkt);
  const alt = document.getElementById('offenes');
  const neu = alt && !alt.contains(document.activeElement) ? offenesFeld(p.daten, zustand.punkt, zustand, tun) : null;
  return [['.punkte', punkteleiste(p.daten, zustand, tun)], ['#statusschild', statusschild(p.daten, zustand.punkt)], ...(neu ? [['#offenes', neu]] : []), ...(document.getElementById('geprueftfeld') ? [['#geprueftfeld', geprueftHaken(p.daten, zustand.punkt, tun)]] : []), ...(x ? [['#punkttun', punkttun(p.daten, x.eintrag, tun)], ['#punktfuss', punktweiter(p.daten, x.eintrag, zustand, tun)]] : [])];
}

// Bei „Projektmanagement“ steht ganz am Anfang die Frage, ob es schon Unterlagen gibt. Danach bleibt ein Knopf, bis der erste Stand übernommen ist.
const fragtNachUnterlagen = (d, punktId) => istPm(d) && d.PROJEKT[0].mit_ki !== false && !standUebernommen(d) && !istUebersprungen(d, STAND_HOLEN) && !etappenVon(d).length && vorgabenListe(d)[0].eintrag.eintrag_id === punktId;

export function ansichtVorgaben(p, zustand, tun) {
  const liste = vorgabenListe(p.daten);
  const x = liste.find((q) => q.eintrag.eintrag_id === zustand.punkt) || liste[0];
  if (!x && zustand.teil === 'punkt') return el('div', { klasse: 'zweiteilig' }, el('main', { klasse: 'mitte' }, el('h1', {}, T('vorgaben')), el('p', {}, T('hier-steht-gerade-keine')), giltMitbringen(p.daten) ? mitbringkarte(p.daten, tun) : null), punkteleiste(p.daten, zustand, tun));
  const { teil } = zustand;
  if (teil === 'pruefung') return el('main', { klasse: 'mitte ablaufseite' }, ...ansichtPruefung(p, zustand, tun));
  if (teil === 'fertig') return el('main', { klasse: 'mitte ablaufseite' }, ...ansichtFertig(p.daten, tun));
  if (teil === 'ausgabe') return istPm(p.daten) ? ansichtPmAusgabe(p, zustand, tun) : ansichtAusgabe(p, zustand, tun);
  if (teil === 'bericht' && p.daten.PROJEKT[0].mit_ki !== false) return ansichtBericht(p, zustand, tun);
  if (teil === 'bericht') return istPm(p.daten) ? ansichtPmAusgabe(p, zustand, tun) : ansichtAusgabe(p, zustand, tun);
  if (teil === 'umstieg') return ansichtUmstieg(p, zustand, tun);
  if (teil === 'abschluss') return ansichtPmAbschluss(p, zustand, tun);
  const titel = { punkt: x && N(x.eintrag), [GANZES]: T('zum-ganzen-projekt') }[teil];
  const inhalt = teil === 'punkt' ? punktansicht(p, x, zustand, tun) : ansichtGanzes(p, zustand, tun);
  const mitte = el('main', { klasse: 'mitte' },
    teil === 'punkt' ? gradeEntschieden(zustand, tun) : null,
    teil === 'punkt' && fragtNachUnterlagen(p.daten, x.eintrag.eintrag_id) ? laufkarte(tun) : null,
    el('div', { klasse: 'titelreihe' + (teil === 'punkt' ? ' punkttitelreihe' : '') }, el('h1', { id: 'punkttitel', tabindex: '-1' }, titel), teil === 'punkt' ? [statusschild(p.daten, x.eintrag.eintrag_id), punkttun(p.daten, x.eintrag, tun)] : teil === GANZES ? null : [el('div', { klasse: 'luecke' }), fragenKnopf(p.daten, zustand.fragenOffen, tun)]),
    zustand.fragenOffen && teil !== 'punkt' ? fragenListe(p.daten, 'Vorgaben', tun) : null, ...inhalt);
  // Dateien dürfen überall auf der Seite landen
  if (teil === 'punkt') {
    mitte.addEventListener('dragover', (e) => e.preventDefault());
    mitte.addEventListener('drop', (e) => { if (e.defaultPrevented) return; e.preventDefault(); if (e.dataTransfer.files.length) tun.haengeAn(x.eintrag.eintrag_id, [...e.dataTransfer.files]); });
  }
  return el('div', { klasse: 'zweiteilig' }, mitte, punkteleiste(p.daten, zustand, tun));
}
