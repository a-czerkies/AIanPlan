// Reiter „Aufgaben“ und die Startseite „Heute“.
import { ausDemTest } from './verknuepfung.mjs';
import { N, ST, T, zeigeText, gebiet } from '../logik/sprache.mjs';
import { el, knopf, mehrzahl, svg } from './bau.mjs';
import { anhangblock } from './anhaenge.mjs';
import { bearbeitenKnopf, detailende, einzelheiten, filterleiste, frischeMitte, gefiltert, istOffen, kurzzeile, leererAbschnitt, mitEinzelheiten, neufeld, notizfeld, randleiste, statuskopf, zeilenklick } from './liste.mjs';
import { eintragMit, grundGegenStatus, istEigenerStatus, istErledigtAn, partnerVon, statusListe, zusatzMit } from '../logik/eintraege.mjs';
import { angelegtZeile, prioUndFaellig, titelMitName, verknuepftBlock } from './paar.mjs';
import { filterstand, frischeLeiste, gezeigt, mehrFiltern, mehrfilterteil, prioschild, sortierwahl, zeitschilder, zeitworte } from './sortierung.mjs';
import { KLASSEN } from '../logik/ideen.mjs';
import { istPm } from '../logik/projekt.mjs';
import { artVon, reiterName } from '../logik/team.mjs';
import { teilprojektVon } from '../logik/zuordnung.mjs';
import { austauschkopf, hauptgruppe, teileNachHerkunft } from './austausch.mjs';
import { teillage } from '../logik/abgabe.mjs';
import { abgabehinweise, abgabeschild, macherwahl, teilangaben, teilknoepfe, teilwort } from './abgabe.mjs';
import { PLAETZE, faelligText, heuteStand, heuteTag, istHeute } from '../logik/heute.mjs';

const sonnenzeichen = (groesse) => svg('svg', { class: 'sonnenzeichen', width: groesse, height: groesse, viewBox: '0 0 24 24', 'aria-hidden': 'true' }, svg('circle', { cx: 12, cy: 12, r: 4 }), svg('path', { d: 'M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3L7 7M17 17l1.7 1.7M18.7 5.3L17 7M7 17l-1.7 1.7' }));

// Eine Aufgabe oder ohne KI eine Änderung auf „Heute“ legen. In den Einzelheiten steht der ganze Satz.
export function heuteknopf(d, e, tun, lang = false) {
  const heute = istHeute(d, e.eintrag_id);
  return knopf(heute ? '✓ ' + (lang ? T('steht-auf-heute') : T('heute')) : '☀\uFE0E ' + (lang ? T('auf-heute-legen-2') : T('heute')), () => tun.sonne(e.eintrag_id), heute ? 'gewaehlt' : '',
    { id: 'sonne-' + e.eintrag_id, 'aria-pressed': String(heute), sperre: !istOffen(d, e) && !heute && { grund: T('sperr-erledigt'), ausweg: [T('wieder-oeffnen-3'), () => tun.hakeAb(e.eintrag_id)] }, 'aria-label': (heute ? T('von-heute-nehmen') : T('auf-heute-legen')) + N(e) });
}
export const heutefeld = (d, e, tun) => el('div', { klasse: 'feld' }, el('div', {}, heuteknopf(d, e, tun, true)), el('p', { klasse: 'neben' }, T('platz-fuer-fuenf')));

// Nur im Hauptprojekt. Schon benutzte Namen schlägt der Browser vor.
function werfeld(d, e, namen, tun) {
  const id = e.eintrag_id;
  const liste = 'leute-' + id;
  const f = el('input', { type: 'text', id: 'wer-' + id, list: liste, value: zusatzMit(d, id).wer || '', maxlength: 100, autocomplete: 'off', placeholder: T('freiwillig-klein'), 'aria-label': T('wer-kuemmert-sich', N(e)), beiInput: () => tun.setzeFeld(id, 'wer', f.value) });
  return el('label', { klasse: 'werfeld' }, el('span', {}, T('wer')), f, el('datalist', { id: liste }, namen.map((x) => el('option', { value: x }))));
}

const partnerWort = (d, e) => { const p = partnerVon(d, e.eintrag_id); return p && p.ablage !== 'papierkorb' ? (KLASSEN[zusatzMit(d, p.eintrag_id).klasse] || T('aenderung')) + ': ' + N(p) : ''; };

function aufgabenzeile(d, e, team, namen, zustand, tun) {
  const fertig = istErledigtAn(d, e);
  const wort = partnerWort(d, e);
  const id = e.eintrag_id;
  const teil = teilprojektVon(d, id);
  if (teil) return zeilenklick(el('div', { klasse: 'eintragszeile' + (zustand.gesucht === id ? ' gesucht' : ''), id: 'karte-' + id }, el('div', { klasse: 'luecke' }, el('b', { 'data-name-von': id }, N(e)), el('div', { klasse: 'klein' }, teilwort(teil.name)), abgabehinweise(d, id)), wort ? el('span', { klasse: 'schild' }, wort) : null, zeitschilder(d, e), werfeld(d, e, namen, tun), teilknoepfe(d, e, tun), bearbeitenKnopf(e, tun)), e, tun);
  return zeilenklick(el('div', { klasse: 'eintragszeile' + (zustand.gesucht === id ? ' gesucht' : ''), id: 'karte-' + id }, el('b', { klasse: 'luecke' }, N(e)), wort ? el('span', { klasse: 'schild' }, wort) : null, zeitschilder(d, e), fertig ? el('span', { klasse: 'schild gutschild' }, '✓ ' + T('erledigt-2')) : null, team ? werfeld(d, e, namen, tun) : null,
    fertig ? null : heuteknopf(d, e, tun), knopf(fertig ? T('wieder-oeffnen-3') : T('erledigt-2'), () => tun.hakeAb(id), '', { id: 'haken-' + id, 'aria-label': (fertig ? T('wieder-oeffnen-2') : T('erledigt')) + N(e) }), bearbeitenKnopf(e, tun), abgabehinweise(d, id)), e, tun);
}

function aufgabenliste(d, zustand, tun) {
  const stand = gezeigt(d, gefiltert(d, zustand), zustand);
  const { liste } = stand;
  const team = artVon(d) === 'haupt';
  const namen = team ? [...new Set(d.AUFGABE.map((z) => (z.wer || '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'de')) : [];
  const wahl = zustand.wahl.Aufgaben;
  const neben = !!eintragMit(d, wahl);
  const kurz = (e) => teilprojektVon(d, e.eintrag_id) ? kurzzeile(e, wahl === e.eintrag_id, [teilwort(teilprojektVon(d, e.eintrag_id).name), abgabeschild(teillage(d, e.eintrag_id).zeile).textContent], tun) : kurzzeile(e, wahl === e.eintrag_id, [istHeute(d, e.eintrag_id) ? T('steht-auf-heute') : '', ...zeitworte(d, e).map(([x]) => x), istErledigtAn(d, e) ? T('erledigt-2') : ''].filter(Boolean), tun);
  const [vomHaupt, eigene] = teileNachHerkunft(d, liste);
  const zeile = (e) => (neben ? kurz(e) : aufgabenzeile(d, e, team, namen, zustand, tun));
  const gewaehlt = neben && vomHaupt.find((e) => e.eintrag_id === wahl);
  return el('div', { klasse: 'stapel', id: 'eintragsliste' }, filterstand(stand, tun), hauptgruppe(d, vomHaupt, vomHaupt.map(zeile), zustand, tun, gewaehlt ? kurz(gewaehlt) : null), eigene.map(zeile), stand.alle ? null : leererAbschnitt(d, zustand, tun, T('keine-aufgabe')),
    !neben && liste.some((e) => partnerWort(d, e)) ? el('p', { klasse: 'neben' }, istPm(d) ? T('pm-abhaken-wunsch') : T('abhaken-erledigt-wunsch-nicht')) : null);
}

function aufgabendetail(d, e, zustand, tun) {
  const id = e.eintrag_id;
  const quelle = el('textarea', { id: 'quelle', klasse: 'niedrig', placeholder: T('e-mail-anruf-besprechung'), maxlength: 300, beiInput: () => tun.setzeFeld(id, 'quelle', quelle.value) });
  quelle.value = zeigeText(zusatzMit(d, id).quelle) || '';
  return einzelheiten(e, T('einzelheiten-zur-aufgabe'), statuskopf(d, e, tun), titelMitName(d, e, T('was-ist-zu-tun'), zustand, tun), prioUndFaellig(d, e, tun), macherwahl(d, e, zustand, tun), teilangaben(d, e, zustand, tun), teilprojektVon(d, id) ? null : heutefeld(d, e, tun), ausDemTest(d, e, tun), verknuepftBlock(d, e, zustand, tun),
    el('div', { klasse: 'zweispaltig' }, el('label', { klasse: 'feld' }, el('b', {}, T('woher-kommt-sie')), quelle), notizfeld(d, e, T('notiz'), tun, { id: 'notiz', placeholder: T('nur-fuer-dich') })),
    el('div', { klasse: 'feld' }, el('b', {}, T('links-und-anhaenge')), anhangblock(d, id, zustand, tun, T('e-mail-oder-datei-hierher'))), detailende(e, tun), angelegtZeile(e));
}

// Eigene Status für Aufgaben. Liefert { name }, { id, name } zum Umbenennen, { weg } zum Löschen oder null.
export function statusdialog(d) {
  return new Promise((gut) => {
    let ergebnis = null;
    let um = null;
    const schluss = (x) => { ergebnis = x; f.close(); };
    const fehler = el('p', { klasse: 'fehlertext', role: 'alert', id: 'statusfehler' });
    const feld = el('input', { type: 'text', id: 'statusname', placeholder: T('zum-beispiel-lieferung'), maxlength: 60, autocomplete: 'off', beiInput: () => { fehler.textContent = ''; } });
    const los = el('button', { type: 'submit', klasse: 'knopf blau hoch', id: 'statuslos' }, T('hinzufuegen'));
    const eigene = statusListe(d, 'aufgabe').filter(istEigenerStatus);
    const f = el('dialog', { id: 'statusdialog', 'aria-labelledby': 'statustitel' }, el('h2', { id: 'statustitel' }, T('status-dazu')),
      el('form', { klasse: 'stapel', novalidate: true, beiSubmit: (e) => { e.preventDefault(); const grund = grundGegenStatus(d, 'aufgabe', feld.value, um); if (grund) { fehler.textContent = grund; feld.focus(); return; } schluss({ id: um, name: feld.value }); } }, el('label', { klasse: 'feld' }, el('b', {}, T('name-des-status')), feld), fehler, el('div', {}, los)),
      eigene.length ? el('section', { klasse: 'stapel eng', 'aria-label': T('deine-eigenen-status') }, el('b', {}, T('deine-eigenen-status')), eigene.map((s) => el('div', { klasse: 'eintragszeile' }, el('b', { klasse: 'luecke' }, ST(s.name)),
        knopf(T('umbenennen'), () => { um = s.status_id; feld.value = s.name; los.textContent = T('umbenennen'); fehler.textContent = ''; feld.focus(); feld.select(); }, '', { id: 'statusum-' + s.status_id, 'aria-label': T('umbenennen') + ': ' + ST(s.name) }), knopf(T('status-loeschen-2'), () => schluss({ weg: s.status_id }), 'rahmenrot', { id: 'statusweg-' + s.status_id, 'aria-label': T('status-loeschen-3', ST(s.name)) })))) : null,
      el('div', { klasse: 'reihe' }, knopf(T('schliessen'), () => f.close(), '', { id: 'statuszu' })));
    f.addEventListener('close', () => { f.remove(); gut(ergebnis); });
    document.body.append(f);
    f.showModal();
    feld.focus();
  });
}

const aufgabenrand = (d, zustand, tun) => randleiste(d, zustand, tun, [sortierwahl(zustand, tun), zustand.filterAuf ? mehrfilterteil(zustand, tun) : null, filterleiste(d, zustand, tun), zustand.filterAuf ? null : mehrFiltern(zustand, tun), knopf(T('status-hinzufuegen'), () => tun.statusVerwalten(), 'randbreit', { id: 'statusneu' })]);

export const frischAufgaben = (p, zustand, tun) => [...frischeMitte('#eintragsliste', () => aufgabenliste(p.daten, zustand, tun)), ...frischeLeiste(zustand, tun, () => aufgabenrand(p.daten, zustand, tun))];

export function ansichtAufgaben(p, zustand, tun) {
  const d = p.daten;
  const e = eintragMit(d, zustand.wahl.Aufgaben);
  const team = artVon(d) === 'haupt';
  const satz = team ? T('wer-sich-kuemmert') : T('das-erledigst-du-selbst') + (d.PROJEKT[0].mit_ki === false ? '' : ' ' + T('ki-bekommt-davon-nichts'));
  return el('div', { klasse: 'zweiteilig' }, el('main', { klasse: 'mitte' }, austauschkopf(d, reiterName(d, 'Aufgaben'), zustand, tun, { satz }), team ? el('p', { klasse: 'neben', id: 'teamhinweis' }, T('team-abnahme-hinweis')) : null,
    mitEinzelheiten([neufeld(T('neue-aufgabe'), T('was-ist-zu-tun'), tun.neueAufgabe), aufgabenliste(d, zustand, tun)], e && e.ablage === 'aktiv' ? aufgabendetail(d, e, zustand, tun) : null)), aufgabenrand(d, zustand, tun));
}

// ---------- Startseite „Heute“ ----------

// Die olivgrüne Karte auf der Startseite: oben die Plätze, darunter die Auswahl
export function ansichtHeute(projekte, tun) {
  const tag = heuteTag();
  const { heute, auswahl, voll } = heuteStand(projekte, tag);
  const datum = new Date().toLocaleDateString(gebiet(), { weekday: 'long', day: 'numeric', month: 'long' });
  const angaben = (x) => [x.projekt.name, x.eintrag.art === 'aenderung' ? T('aenderung') : '', x.aufgabe.faellig_am && !x.fertig ? faelligText(x.aufgabe.faellig_am, tag) : '', x.fertig ? T('erledigt-2') : ''].filter(Boolean).join(', ');
  const titel = (x) => el('button', { type: 'button', klasse: 'zeilenknopf', title: zeigeText(x.aufgabe.quelle) || null, 'aria-label': T('oeffnen', x.titel), beiClick: () => tun.oeffneEintrag(x.projektId, x.eintrag.eintrag_id) }, el('span', { klasse: 'zeilentitel' + (x.fertig ? ' durch' : '') }, x.titel), el('span', { klasse: 'angaben' }, angaben(x), ' ', prioschild(x.aufgabe.prioritaet)));
  const frei = Math.max(0, PLAETZE - heute.length);
  return el('section', { klasse: 'heute', 'aria-label': T('heute') },
    el('div', { klasse: 'heutekopf' }, sonnenzeichen(34), el('div', {}, el('h2', { id: 'heutetitel', tabindex: '-1' }, T('heute')), el('span', {}, datum)), el('b', { klasse: 'belegt' }, T('von-plaetzen-belegt', heute.length, PLAETZE))),
    el('div', { klasse: 'heuteteil' }, el('p', {}, T('hoechstens-fuenf')),
      heute.map((x, i) => el('div', { klasse: 'heutekarte' }, el('span', { klasse: 'platznummer' }, i + 1), titel(x),
        knopf(x.fertig ? T('wieder-oeffnen-3') : T('erledigt-2'), () => tun.heuteHaken(x.projektId, x.eintrag.eintrag_id), '', { id: 'haken-' + x.eintrag.eintrag_id, 'aria-label': (x.fertig ? T('wieder-oeffnen-2') : T('erledigt')) + x.titel }),
        knopf(T('nicht-heute'), () => tun.heuteLegen(x.projektId, x.eintrag.eintrag_id, false), '', { id: 'heute-' + x.eintrag.eintrag_id, 'aria-label': T('nicht-heute-2', x.titel) }))),
      frei ? el('div', { klasse: 'freierplatz' }, frei === 1 ? T('noch-ein-platz-frei') : T('noch-plaetze-frei', frei)) : null),
    el('div', { klasse: 'heuteteil auswahl', role: 'group', 'aria-label': T('zur-auswahl') }, el('h3', {}, T('zur-auswahl')),
      el('p', { klasse: 'neben' }, voll ? T('alle-fuenf-plaetze-sind-2') : T('offene-aufgaben-aus-allen')),
      auswahl.map((x) => el('div', { klasse: 'auswahlzeile' }, titel(x),
        knopf([sonnenzeichen(18), T('heute')], () => tun.heuteLegen(x.projektId, x.eintrag.eintrag_id, true), '', { id: 'heute-' + x.eintrag.eintrag_id, sperre: voll && T('alle-fuenf-plaetze-sind-2'), 'aria-label': T('heute-2', x.titel) }))),
      auswahl.length ? null : el('p', {}, heute.length ? T('sonst-ist-nichts-offen') : T('es-gibt-keine-offenen') + ' ' + T('neue-aufgaben-legst-du-in'))));
}

export const offenText = (n) => T('noch-nicht-in-der-2', mehrzahl(n, T('eingabe'), T('eingaben')));
