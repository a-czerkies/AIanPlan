// Die Seite „Tastenkürzel“.
import { T, jeSprache } from '../logik/sprache.mjs';
import { el, knopf } from './bau.mjs';

const KUERZEL = jeSprache(() => ([['taste-tab', 'taste-tab-was'], ['taste-eingabe', 'taste-eingabe-was'], ['taste-escape', 'taste-escape-was'], ['taste-f1', 'taste-f1-was'], ['taste-sichern', 'taste-sichern-was'], ['taste-reiter', 'taste-reiter-was'], ['taste-zurueck', 'taste-zurueck-was']].map(([a, b]) => [T(a), T(b)])));

export function ansichtTasten(tun) {
  return el('main', { klasse: 'ablaufseite' }, el('div', { klasse: 'seitenkopf' }, el('h1', { id: 'punkttitel', tabindex: '-1' }, T('tastenkuerzel')), el('p', { klasse: 'neben' }, T('alles-geht-auch-ohne-maus')),
    el('div', { klasse: 'reihe' }, knopf(T('zurueck-zum-handbuch'), () => { tun.zeigeSeite(null); tun.hilfeAuf(); tun.hilfeOrt({ bereich: 'handbuch', anleitung: null, kapitel: null, nach: null, suche: '' }); }, 'gross', { id: 'zumhandbuch' }))),
  el('dl', { klasse: 'karte tastenliste' }, KUERZEL.map(([taste, was]) => el('div', {}, el('dt', {}, taste), el('dd', {}, was)))));
}
