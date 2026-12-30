// Was von „Hauptprojekt mit Teilprojekten“ zu sehen ist: Schilder, Projektliste, Auswahl des Hauptprojekts und der Hinweis auf Änderungen.
import { N, T, gebiet } from '../logik/sprache.mjs';
import { el, knopf, uhrzeit } from './bau.mjs';
import { artbild } from './projekte.mjs';
import { fremdhinweis } from './uebergabe.mjs';
import { istPm, vorgabenListe } from '../logik/projekt.mjs';
import { kiOffen } from '../logik/pruefung.mjs';
import { ARTNAMEN, ARTSCHILD, FRAGE_GEAENDERT, artVon, hauptLage } from '../logik/team.mjs';

export const artschild = (x) => (ARTSCHILD[artVon(x)] ? el('span', { klasse: 'artschild', title: ARTNAMEN[artVon(x)] }, ARTSCHILD[artVon(x)]) : null);

// Drei Zeilen zur Projektart. an: die gewählte, wort: was bei ihr steht
export const artzeilen = (an, wort, waehle) => ['einzel', 'haupt', 'teil'].map((art) => el('div', { klasse: 'artzeile' + (art === an ? ' an' : ''), role: 'group', 'aria-label': ARTNAMEN[art] }, artbild(art),
  el('div', { klasse: 'artwas' }, el('b', {}, ARTNAMEN[art]), el('br'), { einzel: T('art-einzel-was'), haupt: T('art-haupt-was'), teil: T('art-teil-was') }[art]),
  art === an ? el('b', { id: 'art-' + art, tabindex: '-1', 'data-an': '1' }, '✓ ' + wort) : knopf(T('auswaehlen'), () => waehle(art), 'hoch', { id: 'art-' + art, 'aria-label': T('auswaehlen-art', ARTNAMEN[art]) })));

// Liefert die neue Art oder null.
export const artdialog = (jetzt) => new Promise((gut) => {
  let wert = null;
  const d = el('dialog', { 'aria-labelledby': 'dialogtitel' }, el('h2', { id: 'dialogtitel' }, T('projektart-aendern')), el('p', {}, T('deine-inhalte-bleiben')), artzeilen(jetzt, T('ist-es-jetzt'), (art) => { wert = art; d.close(); }), el('div', { klasse: 'reihe' }, knopf(T('abbrechen'), () => d.close())));
  d.addEventListener('close', () => { d.remove(); gut(wert); });
  document.body.append(d);
  d.showModal();
});

// Auswahl des Hauptprojekts. liste() liefert die wählbaren Projekte, hole() öffnet eine Projektdatei und liefert die Kennung oder null.
export function teilfelder(liste, hole, halb = {}) {
  const fehler = el('div', { klasse: 'fehlertext', id: 'hauptfehler', role: 'alert' });
  const wahl = el('select', { id: 'hauptprojekt', 'aria-describedby': 'hauptfehler', beiChange: () => { fehler.textContent = ''; } });
  const fuelleWahl = (id) => {
    // bisher: das jetzige Hauptprojekt, auch wenn es hier fehlt oder archiviert ist. Sonst ließe sich die Person nicht allein ändern.
    const { bisher } = halb;
    const da = [...liste(), ...(bisher && !liste().some((x) => x.id === bisher.id) ? [{ id: bisher.id, daten: { PROJEKT: [{ name: T('haupt-nicht-waehlbar', bisher.name) }] } }] : [])];
    wahl.replaceChildren(el('option', { value: '' }, da.length ? T('bitte-waehlen') : T('noch-kein-hauptprojekt-auf')), ...da.map((x) => el('option', { value: x.id }, x.daten.PROJEKT[0].name)));
    wahl.value = da.some((x) => x.id === id) ? id : da.length === 1 ? da[0].id : '';
  };
  const wer = el('input', { type: 'text', id: 'zustaendig', placeholder: T('name'), autocomplete: 'off', maxlength: 100, value: halb.zustaendig || '' });
  fuelleWahl(halb.hauptId || '');
  return {
    kasten: el('div', { klasse: 'teilfelder' },
      el('div', { klasse: 'feld' }, el('label', { klasse: 'feld' }, el('b', {}, T('gehoert-zu-welchem')), wahl), fehler, el('div', { klasse: 'reihe eng' }, el('span', { klasse: 'neben' }, T('nicht-dabei')), knopf(T('projektdatei-oeffnen'), async () => { const id = await hole(); if (id) { fehler.textContent = ''; fuelleWahl(id); wahl.focus(); } }, 'haupt-holen', { id: 'hauptholen' }))),
      el('label', { klasse: 'feld' }, el('span', {}, el('b', {}, T('wer-baut-es')), ' ' + T('freiwillig-klammer')), wer)),
    werte: () => ({ hauptId: wahl.value, zustaendig: wer.value }),
    pruefe: () => { if (wahl.value) return true; fehler.textContent = T('waehle-das-hauptprojekt-zu'); wahl.focus(); return false; },
  };
}

// Liefert { hauptId, zustaendig } oder null. jetzt: die Angaben einer vorhandenen Verknüpfung, dann heißt es „Verknüpfung ändern“.
export function teildialog(liste, hole, jetzt = null) {
  return new Promise((gut) => {
    let wert = null;
    const f = teilfelder(liste, hole, jetzt || {});
    const d = el('dialog', { 'aria-labelledby': 'dialogtitel' }, el('form', { klasse: 'passwortform', novalidate: true, beiSubmit: (e) => { e.preventDefault(); if (f.pruefe()) { wert = f.werte(); d.close(); } } },
      el('h2', { id: 'dialogtitel' }, jetzt ? T('verknuepfung-aendern') : T('als-teilprojekt')), jetzt ? el('p', {}, T('verknuepfung-aendern-was')) : null, f.kasten, el('div', { klasse: 'reihe' }, el('button', { type: 'submit', klasse: 'knopf blau', id: 'verknuepfungfertig' }, jetzt ? T('uebernehmen-schlicht') : T('verknuepfen')), knopf(T('abbrechen'), () => d.close()))));
    d.addEventListener('close', () => { d.remove(); gut(wert); });
    document.body.append(d);
    d.showModal();
  });
}

// Steht über dem Inhalt eines Teilprojekts, wenn das Hauptprojekt auf diesem Rechner neuer ist.
export function teamhinweis(daten, alle, tun) {
  const h = hauptLage(daten, alle);
  if (!h || !h.neuer) return null;
  const zu = h.lage === 'gesperrt';
  const wann = new Date(h.wann);
  return el('section', { klasse: 'teamhinweis tunrand', id: 'teamhinweis', 'aria-label': T('hauptprojekt-geaendert') }, el('h2', {}, T('hauptprojekt-geaendert')),
    el('p', {}, T('das-hauptprojekt-hat-sich', h.name, wann.toLocaleDateString(gebiet(), { day: '2-digit', month: '2-digit' }), wann.toLocaleTimeString(gebiet(), { hour: '2-digit', minute: '2-digit' })) + (zu ? T('es-ist-mit-einem-passwort', h.name) + ' ' + T('haupt-gesperrt-nur-datum') : '')),
    h.geaendert.length ? el('p', { id: 'hauptgeaendert' }, el('b', {}, h.geaendert.length > 3 ? T('haupt-geaendert-mehr', h.geaendert.slice(0, 3).join(', '), h.geaendert.length - 3) : T('haupt-geaendert-namen', h.geaendert.join(', ')))) : null,
    !istPm(daten) && kiOffen(daten, 'fragen') ? fremdhinweis(tun) : null, el('div', { klasse: 'reihe eng' }, istPm(daten) ? null : knopf(T('frage-an-die-ki-kopieren'), () => tun.kopiere(FRAGE_GEAENDERT()), 'ki hoch', { sperre: !kiOffen(daten, 'fragen') && { grund: T('sperr-ohne-ki'), ausweg: [T('aktivieren'), () => tun.kiFeld('fragen', true)] } }), knopf(T('hauptprojekt-oeffnen'), () => tun.wechsle(h.id), 'hoch', { id: 'hauptoeffnen' }),
      knopf(T('uebernommen'), tun.hauptUebernommen, 'hoch', { sperre: zu && { grund: T('sperr-haupt', h.name), ausweg: [T('hauptprojekt-oeffnen'), () => tun.wechsle(h.id)] } })));
}

// Wer etwas bei der Gesamtprüfung als vertraulich abgewählt hat, soll vor jeder Ausgabe wissen, dass es hier mitgeht.
export function abgewaehltesGehtMit(d, zustand, tun, eigene = '') {
  const namen = (daten, ab) => vorgabenListe(daten).filter((x) => ab.has(x.eintrag.eintrag_id)).map((x) => N(x.eintrag)).join(', ');
  const satz = (text) => el('p', { klasse: 'achtungstext' }, el('b', {}, T('achtung')), text);
  const hier = eigene && namen(d, zustand.abgewaehlt);
  const h = hauptLage(d, zustand.projekte);
  const x = h && h.lage === 'da' ? zustand.projekte.find((y) => y.id === d.PROJEKT[0].hauptprojekt_id) : null;
  const dort = x && namen(x.daten, tun.abgewaehltIn(x));
  return [hier ? satz(T('stehen-alle-vorgaben-auch', eigene, hier)) : null,
    x ? satz(T('in-hauptprojekt-md-stehen', dort ? T('auch-die-dort-abgewaehlten', dort) : '')) : null];
}

// Was vor jeder Ausgabe mit HAUPTPROJEKT.md zum Hauptprojekt zu sagen ist
// vor: Wozu die Zeile gehört, wenn mehrere Ausgaben beieinanderstehen
export function hauptprojektZeile(daten, alle, vor = '') {
  const h = hauptLage(daten, alle);
  if (!h) return null;
  const archiv = h.archiviert ? T('das-hauptprojekt-ist') : '';
  if (h.lage === 'da' && h.aelter) return el('p', { klasse: 'achtungstext tunrand', id: 'hauptlage', 'data-vor': vor }, vor, el('b', {}, T('achtung')), T('ist-auf-diesem-rechner', h.name, uhrzeit(h.wann), archiv));
  if (h.lage === 'da') return el('p', { klasse: archiv ? 'achtungstext' : '', id: 'hauptlage', 'data-vor': vor }, vor, archiv ? el('b', {}, T('achtung')) : null, T('hauptprojekt-md-geht-mit', h.name, uhrzeit(h.wann), archiv));
  const text = {
    fehlt: T('liegt-nicht-auf-diesem', h.name),
    gesperrt: T('ist-mit-einem-passwort', h.name, archiv),
    anders: T('ist-kein-hauptprojekt-mehr', h.name),
  }[h.lage];
  return el('p', { klasse: 'achtungstext', id: 'hauptlage', 'data-vor': vor }, vor, el('b', {}, T('achtung')), text);
}
