// Sortieren, Filtern und Prioritätsschilder für „Aufgaben“ und „Änderungen“.
import { T } from '../logik/sprache.mjs';
import { el, knopf } from './bau.mjs';
import { kurzerTag, tagMitJahr } from '../logik/ideen.mjs';
import { istAbgeschlossen, zusatzMit } from '../logik/eintraege.mjs';
import { heuteTag } from '../logik/heute.mjs';
import { FILTERARTEN, PRIORITAETEN, SCHNELLWAHL, SORTIERUNGEN, filterFehler, filterZahl, gezeigtVon, leererFilter, prioritaetName, zeitraumVon } from '../logik/ordnung.mjs';

export const SORTIERT = ['Aufgaben', 'Änderungen'];
export const filterVon = (zustand) => zustand.mehrfilter[zustand.reiter] || leererFilter();
export const gezeigt = (daten, eintraege, zustand) => gezeigtVon(daten, eintraege, filterVon(zustand), zustand.sortierung[zustand.reiter] || { nach: '' }, zustand.neu);

// Tag aus einem Datumsfeld, in einem anderen Jahr mit Jahreszahl
const tagKurz = (tag, heute) => (tag.slice(0, 4) === heute.slice(0, 4) ? kurzerTag(tag + 'T12:00:00') : tagMitJahr(new Date(tag + 'T12:00:00')));

// „Fällig 30.12.“, „Priorität hoch“: [Text, dringend]
export function zeitworte(daten, e) {
  const heute = heuteTag();
  const z = zusatzMit(daten, e.eintrag_id);
  const tag = /^\d{4}-\d\d-\d\d$/.test(z.faellig_am || '') ? z.faellig_am : '';
  const vorbei = tag && tag < heute && !istAbgeschlossen(daten, e);
  return [tag ? [vorbei ? T('schild-ueberfaellig', tagKurz(tag, heute)) : tag === heute ? T('schild-heute-faellig') : T('schild-faellig', tagKurz(tag, heute)), vorbei] : null,
    prioritaetName(z.prioritaet) ? [T('schild-prioritaet', prioritaetName(z.prioritaet).toLocaleLowerCase()), ['blocker', 'kritisch', 'hoch'].includes(z.prioritaet)] : null].filter(Boolean);
}
export const prioschild = (wert) => (prioritaetName(wert) ? el('span', { klasse: 'prio prio-' + wert }, prioritaetName(wert)) : null);
export const zeitschilder = (daten, e) => zeitworte(daten, e).map(([text, dringend]) => el('span', { klasse: 'schild' + (dringend ? ' fehlerschild' : '') }, text));

// Der Browser meldet beim Tippen schon nach der ersten Ziffer ein Jahr wie 0002. Das zählt noch nicht.
export function datumsfeld(id, wert, tu, mehr = {}) {
  let gilt = wert || '';
  const setze = (x) => { gilt = x; tu(x); };
  const f = el('input', { type: 'date', id, value: gilt, min: '2000-01-01', max: '2999-12-31', ...mehr,
    beiChange: () => { if (f.value ? f.value >= '2000' : !f.validity.badInput) setze(f.value); },
    beiBlur: () => {
      if (!f.value || f.value >= '2000') return;
      if (f.value < '0100') { f.value = '20' + f.value.slice(2); setze(f.value); } else f.value = gilt;
    } });
  return f;
}

// ---------- In der Leiste rechts ----------

const h3 = (text) => el('h3', {}, text);
export function sortierwahl(zustand, tun) {
  const s = zustand.sortierung[zustand.reiter] || { nach: '', um: false };
  const wahl = el('select', { id: 'sortieren', 'aria-label': T('sortieren-nach'), beiChange: () => { const [nach, um] = wahl.value.split('|'); tun.sortiereNach(nach, um === '1'); } },
    el('option', { value: '' }, T('angelegt')), Object.entries(SORTIERUNGEN).flatMap(([wert, { name, worte }]) => [0, 1].map((um) => el('option', { value: wert + '|' + um }, wert !== 'angelegt' && !um ? name : name + ', ' + worte[um]))));
  wahl.value = s.nach ? s.nach + '|' + (s.um ? 1 : 0) : '';
  return [h3(T('sortieren-nach')), wahl];
}
export const mehrFiltern = (zustand, tun) => { const n = filterZahl(filterVon(zustand)); return knopf(T('mehr-filtern') + (n ? ' (' + n + ')' : ''), tun.filterUm, 'randbreit', { id: 'filterknopf', 'aria-expanded': 'false' }); };

const haken = (id, name, an, tu) => el('label', { klasse: 'haken' }, el('input', { type: 'checkbox', id, checked: an, beiChange: tu }), name);
const schnellwahl = (f, tun) => el('div', { klasse: 'reihe eng', id: 'schnellwahl', role: 'group', 'aria-label': T('schnellwahl-fuer-den') }, Object.entries(SCHNELLWAHL).map(([wert, name]) => knopf(name, () => tun.filterSchnell(wert), 'wahl', { id: 'schnell-' + wert, 'aria-pressed': String(f.schnell === wert) })));
const filterwarnung = (f) => el('p', { klasse: 'fehlertext', id: 'filterwarnung', role: 'alert' }, filterFehler(f));

// Aufgeklappt: Art, Priorität und Zeitraum. „Filter zurücksetzen“ klappt sie wieder zu.
export function mehrfilterteil(zustand, tun) {
  const f = filterVon(zustand);
  const { von, bis } = zeitraumVon(f);
  const gruppe = (name, ...x) => [h3(name), el('div', { klasse: 'filtergruppe', role: 'group', 'aria-label': name }, ...x)];
  return [zustand.reiter === 'Änderungen' ? gruppe(T('art-mehrere-moeglich'), Object.entries(FILTERARTEN).map(([wert, name]) => haken('filterart-' + wert, name, (f.arten || []).includes(wert), () => tun.filterArt(wert)))) : null,
    gruppe(T('prioritaet-mehrere'), [...Object.entries(PRIORITAETEN).map(([wert, { name }]) => [wert, name]), ['keine', T('keine')]].map(([wert, name]) => haken('filterprio-' + wert, name, f.prioritaeten.includes(wert), () => tun.filterPrio(wert)))),
    gruppe(f.feld === 'angelegt' ? T('angelegt') : T('faellig'), el('label', { klasse: 'feld' }, el('b', {}, T('von-3')), datumsfeld('filter-von', von, (x) => tun.filterTag('von', x))), el('label', { klasse: 'feld' }, el('b', {}, T('bis')), datumsfeld('filter-bis', bis, (x) => tun.filterTag('bis', x))), filterwarnung(f), schnellwahl(f, tun),
      knopf(f.feld === 'angelegt' ? T('nach-faellig-filtern') : T('nach-angelegt-filtern'), () => tun.filterFeld(f.feld === 'angelegt' ? 'faellig' : 'angelegt'), 'verweis', { id: 'filterfeld' })),
    knopf(T('filter-zuruecksetzen'), tun.filterWeg, 'randbreit', { id: 'filterweg' })];
}

// „2 von 5 angezeigt“, sobald etwas ausgeblendet ist
export function filterstand({ liste, alle, trotzdem }, tun) {
  if (liste.length === alle && !trotzdem) return null;
  return el('div', { klasse: 'filterstand', id: 'filterstand', role: 'status' }, el('span', {}, el('b', {}, T('von-angezeigt', liste.length, alle)), trotzdem ? T('passt-nicht-zum-filter-und', trotzdem.titel) : ''), knopf(T('alle-zeigen'), tun.filterWeg, '', { id: 'allezeigen' }));
}

// Wer gerade im Datumsfeld tippt, behält es. Dann werden nur diese Teile der Leiste erneuert.
export function frischeLeiste(zustand, tun, leiste) {
  const fokus = document.activeElement;
  if (!fokus || !fokus.closest('.punkte')) return [['.punkte', leiste()]];
  const neu = fokus.closest('#filterteil') ? null : leiste().querySelector('#filterteil');
  return [...(neu ? [['#filterteil', neu]] : []), ...(zustand.filterAuf && SORTIERT.includes(zustand.reiter) ? [['#schnellwahl', schnellwahl(filterVon(zustand), tun)], ['#filterwarnung', filterwarnung(filterVon(zustand))]] : [])];
}
