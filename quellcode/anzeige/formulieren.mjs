// „Nicht sicher? Frag die KI“ an einer Änderung: Prompt holen, Antwort einfügen, Bisher und Vorschlag vergleichen.
import { T } from '../logik/sprache.mjs';
import { el, kiHinweis, knopf } from './bau.mjs';
import { antwortkasten, eigenerPrompt, feldLeer, fuerKi, passtNicht, uebergabe } from './uebergabe.mjs';
import { eintragMit } from '../logik/eintraege.mjs';
import { FORMULIERFELDER, jetzigeFormulierung, laesstSichFormulieren } from '../logik/formulieren.mjs';

const FELDNAME = { titel: () => T('kurzbeschreibung'), ist: () => T('wie-ist-es-jetzt'), soll: () => T('wie-soll-es-sein'), wo: () => T('wo-ist-das') };

// In den Einzelheiten unter dem Text
export const formulierknopf = (d, id, tun) => (laesstSichFormulieren(d, id) ? el('div', { klasse: 'reihe eng' }, knopf(T('nicht-sicher-frag'), () => tun.formuliere(id), 'ki hoch', { id: 'formulieren' }), el('span', { klasse: 'neben' }, T('sie-hilft-formulieren'))) : null);

// Steht statt der Liste da, solange es um diese eine Änderung geht
export const formulierseite = (d, zustand) => { const f = zustand.formuliere; return zustand.stufe['Änderungen'] === 'formulieren' && f && eintragMit(d, f.id) && laesstSichFormulieren(d, f.id) ? f : null; };

function gegenueber(d, f, tun) {
  const bisher = jetzigeFormulierung(d, f.id);
  const zeilen = FORMULIERFELDER.filter((x) => f.vorschlag[x] !== undefined).map((x) => {
    const name = FELDNAME[x]();
    let neu = el('p', { klasse: 'fliess formneu' }, f.vorschlag[x]);
    if (f.selbst) { neu = el('textarea', { klasse: 'niedrig formneu', id: 'vorschlag-' + x, rows: x === 'titel' ? 2 : 3, 'aria-label': T('vorschlag-gross') + ': ' + name, beiInput: () => { f.vorschlag[x] = neu.value; } }); neu.value = f.vorschlag[x]; }
    return el('div', { klasse: 'formzeile', role: 'group', 'aria-label': name }, el('b', {}, name), el('div', {}, el('b', { klasse: 'formkopf' }, T('bisher')), el('p', { klasse: 'fliess formalt' + (bisher[x] ? '' : ' neben') }, bisher[x] || T('noch-leer-klein'))), el('div', {}, el('b', { klasse: 'formkopf' }, T('vorschlag-gross')), neu));
  });
  return [el('h1', { id: 'listentitel', tabindex: '-1' }, T('so-hat-die-ki')), kiHinweis(),
    el('section', { klasse: 'karte innen formvergleich', id: 'formvergleich', 'aria-labelledby': 'listentitel' }, el('div', { klasse: 'formzeile formoben', 'aria-hidden': 'true' }, el('span', {}), el('b', {}, T('bisher')), el('b', {}, T('vorschlag-gross'))), zeilen,
      el('div', { klasse: 'reihe eng' }, knopf(f.selbst ? T('so-uebernehmen') : T('vorschlag-nehmen'), () => tun.formulierungNehmen(), 'weiter hoch', { id: 'formnehmen' }), knopf(T('meinen-text-behalten'), () => tun.formulierungBehalten(), 'hoch', { id: 'formbehalten' }), f.selbst ? null : knopf(T('selbst-aendern'), () => tun.formulierungSelbst(), 'hoch', { id: 'formselbst' }))),
    el('p', { klasse: 'neben' }, T('lies-kurz-nach'))];
}

// Warum die Antwort nicht genommen wird, und der Satz an die KI. fehler: kopf, schluss oder nicht
export const formulierungsfehler = (fehler, id, zustand, tun) => passtNicht(T({ kopf: 'formulierung-ohne-kopf', schluss: 'antwort-nicht-vollstaendig' }[fehler] || 'keine-formulierung'), fuerKi(zustand, 'formulieren:' + id, () => T('gib-antwort-noch-einmal')), tun);

function holen(d, f, zustand, tun) {
  const schluessel = 'formulieren:' + f.id;
  const feld = el('textarea', { id: 'formulierroh', klasse: 'rohtext', 'aria-label': T('antwort-der-ki'), placeholder: T('hier-hineinklicken'), beiInput: () => { zustand.roh2.formulierung = feld.value; } });
  feld.value = zustand.roh2.formulierung || '';
  const nimm = () => { zustand.roh2.formulierung = feld.value; tun.nimmFormulierung(); };
  const ergebnis = !f.fehler ? null : f.fehler === 'leer' ? feldLeer() : f.fehler === 'eigener' ? eigenerPrompt() : formulierungsfehler(f.fehler, f.id, zustand, tun);
  return [el('div', { klasse: 'seitenkopf' }, el('h1', { id: 'listentitel', tabindex: '-1' }, T('ki-hilft-formulieren')), el('p', { klasse: 'neben' }, T('zeichen', eintragMit(d, f.id).titel)), el('div', {}, knopf('← ' + T('zurueck-zu-den-aenderungen'), () => tun.formulierungZu(), 'gross', { id: 'stufezurueck' }))),
    // Immer der KI-Chat, auch wenn sonst ein Agent baut
    uebergabe({ schluessel, was: T('formulieren-was'), neu: true, agentVorne: false, karten: [], weitere: [], gib: () => tun.gibFormulierung(schluessel), bekommst: T('zurueck-formulieren'),
      danach: { titel: T('danach-chat'), inhalt: antwortkasten({ schluessel, feld, ergebnis, los: knopf(T('einfuegen-und-weiter'), nimm, 'blau hoch', { id: 'formulierungdurch' }), waehle: (x) => tun.rohdatei('formulierung', x), weiter: nimm }, zustand, tun) } }, zustand, tun)];
}

export const formulieransicht = (d, f, zustand, tun) => (f.vorschlag ? gegenueber(d, f, tun) : holen(d, f, zustand, tun));
