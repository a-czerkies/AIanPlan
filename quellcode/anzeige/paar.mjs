// Gemeinsame Felder von Änderung und Aufgabe: Titel, Priorität, Fälligkeit und „Verknüpft mit“.
import { N, T } from '../logik/sprache.mjs';
import { el, knopf } from './bau.mjs';
import { angelegtText, istOffen, titelfeld } from './liste.mjs';
import { datumsfeld } from './sortierung.mjs';
import { istAbgeschlossen, istGestrichen, partnerVon, testsAmPaar, zusatzMit } from '../logik/eintraege.mjs';
import { tagWortLang, tagMitMonat } from '../logik/termine.mjs';
import { istFestesFeld, vomHauptprojekt } from '../logik/zuordnung.mjs';
import { festerText, fremdeLinks } from './abgabe.mjs';
import { PRIORITAETEN } from '../logik/ordnung.mjs';
import { ideeVon } from '../logik/verknuepfung.mjs';
import { kaertchenreihe, verknuepfKnopf } from './verknuepfung.mjs';

// festes: bei Änderungen die übrigen Felder, die das Hauptprojekt bestimmt
export const titelMitName = (d, e, name, zustand, tun, festes = []) => (vomHauptprojekt(d, e.eintrag_id) ? hauptangaben2(d, e, name, zustand, tun, festes) : titelfeldMitName(d, e, name, tun));
// Alles, was nur das Hauptprojekt ändern kann, als Text in einem Kasten zum Zuklappen. Wieder Geöffnetes steht ganz oben, solange der Eintrag offen ist.
function hauptangaben2(d, e, name, zustand, tun, festes) {
  const g = vomHauptprojekt(d, e.eintrag_id);
  const { text, links } = g.inhalt;
  const termin = zusatzMit(d, e.eintrag_id).faellig_am;
  const auf = zustand.hauptzu !== e.eintrag_id;
  const wieder = g.geoeffnet_am && !istAbgeschlossen(d, e);
  const kopf = auf ? T('vom-haupt-nur-dort') : [T('vom-hauptprojekt'), wieder ? T('wieder-geoeffnet-klein') : '', termin ? T('bis-termin', tagWortLang(termin + 'T12:00:00', new Date(termin + 'T12:00:00'))) : ''].filter(Boolean).join(' · ');
  return el('section', { klasse: 'hauptangaben' + (auf ? '' : ' zu'), id: 'hauptangaben', 'aria-label': T('vom-hauptprojekt') }, el('button', { type: 'button', klasse: 'hauptkastenknopf', id: 'hauptkastenknopf', 'aria-expanded': String(auf), beiClick: () => tun.hauptkastenUm(e.eintrag_id) }, el('span', {}, kopf), el('span', { 'aria-hidden': 'true' }, auf ? '▼' : '▶\uFE0E')),
    !auf ? null : [wieder ? el('p', { klasse: 'fliess', id: 'wiedergeoeffnet' }, el('b', {}, T(g.geoeffnet_grund ? 'wieder-geoeffnet-am-grund' : 'wieder-auf-am', tagWortLang(g.geoeffnet_am))), g.geoeffnet_grund ? ' ' + g.geoeffnet_grund : null) : null,
      el('div', { klasse: 'feld fest' }, el('b', {}, name), el('div', { klasse: 'fliess festertitel' }, N(e))), festerText(T('text-vom-hauptprojekt'), text), festes, el('div', { klasse: 'feld fest', id: 'festertermin' }, el('b', {}, T('bis-wann')), el('div', {}, termin ? tagMitMonat(termin) : T('kein-datum'))), fremdeLinks(links, tun)]);
}
const titelfeldMitName = (d, e, name, tun) => el('label', { klasse: 'feld' }, el('b', {}, name), titelfeld(e, tun, istGestrichen(d, e)));

export function prioUndFaellig(d, e, tun, davor = null, bisWann = null) {
  const id = e.eintrag_id;
  const z = zusatzMit(d, id);
  const prio = el('select', { id: 'prioritaet', beiChange: () => tun.setzePrioritaet(id, prio.value) }, el('option', { value: '' }, T('keine')), Object.entries(PRIORITAETEN).map(([wert, { name, text }]) => el('option', { value: wert, title: text }, name)));
  prio.value = z.prioritaet || '';
  // Kommt der Eintrag selbst vom Hauptprojekt, steht sein Termin in dessen Kasten.
  const [links, rechts] = [el('label', { klasse: 'feld' }, el('b', {}, T('prioritaet')), prio), vomHauptprojekt(d, id) ? null : istFestesFeld(d, id, 'faellig_am', (partnerVon(d, id) || {}).eintrag_id) ? el('div', { klasse: 'feld fest', id: 'festertermin' }, el('b', {}, bisWann || T('faellig')), el('div', {}, z.faellig_am ? tagMitMonat(z.faellig_am) : T('kein-datum'))) : el('label', { klasse: 'feld' }, el('b', {}, bisWann || T('faellig')), datumsfeld('faellig', z.faellig_am, (x) => tun.setzeFeld(id, 'faellig_am', x)))];
  // Bei „Projektmanagement“: Wer, Bis wann, Etappe, Priorität
  return el('div', { klasse: 'zweispaltig' }, davor ? [davor[0], rechts, davor[1], links] : [links, rechts]);
}

// Tests, die andere Seite und die Idee, aus der der Eintrag entstand, auch wenn sie im Archiv liegen
export function verknuepftBlock(d, e, zustand, tun, dazu = null) {
  const id = e.eintrag_id;
  const partner = partnerVon(d, id);
  const istAenderung = e.art === 'aenderung';
  return el('section', { klasse: 'feld', id: 'tests-' + id, tabindex: '-1', 'aria-label': T('verknuepft-mit') }, el('b', {}, T('verknuepft-mit')), dazu,
    kaertchenreihe(d, [...testsAmPaar(d, id), partner, ideeVon(d, id)].filter(Boolean), zustand, tun, '', el('div', { klasse: 'reihe eng' }, partner || istOffen(d, e) ? knopf(istAenderung ? T('plus-aufgabe') : T('plus-aenderung'), () => tun.partnerAnlegen(id), '', { id: 'partneranlegen', sperre: partner && T(istAenderung ? 'schon-eine-aufgabe' : 'schon-eine-aenderung') }) : null,
      knopf(T('plus-test'), () => tun.testDazu(id), '', { id: 'testdazu' }), verknuepfKnopf(e, tun, T('plus-vorhandener-test')))));
}
export const angelegtZeile = (e) => el('p', { klasse: 'klein' }, T('angelegt-am-kurz', angelegtText(e)));
