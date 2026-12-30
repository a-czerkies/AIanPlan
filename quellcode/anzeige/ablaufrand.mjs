// „Ablauf“ rechts neben der Arbeit: die Schritte untereinander, davor, wer dran ist.
import { T } from '../logik/sprache.mjs';
import { el, knopf } from './bau.mjs';
import { artVon } from '../logik/team.mjs';

const WERKLASSE = { du: 'werdu', ki: 'werki', app: 'werapp' };
const STANDWORT = { fertig: 'rand-vorlesen-fertig', weg: 'rand-vorlesen-weg' };

// a: Ergebnis von ablaufliste. neben: ob er gerade rechts steht
export function ansichtAblaufrand(a, daten, neben, tun) {
  const wer = { du: artVon(daten) === 'haupt' ? T('ihr') : T('du'), ki: T('rand-ki'), app: T('rand-app') };
  const schritt = (s) => el('li', { klasse: 'randschritt ' + WERKLASSE[s.wer] + ' r-' + s.stand, 'aria-current': s.stand === 'jetzt' ? 'step' : null, 'data-schritt': s.id }, el('b', { klasse: 'wer' }, wer[s.wer]),
    el('div', { klasse: 'randkasten' }, el('div', { klasse: 'randzeile' }, el('b', { klasse: 'luecke' }, s.titel), STANDWORT[s.stand] ? el('span', { klasse: 'nurfuervorlesen' }, T(STANDWORT[s.stand])) : null, s.stand === 'fertig' ? el('span', { klasse: 'randhaken', 'aria-hidden': 'true' }, '✓') : s.stand === 'jetzt' ? el('span', { klasse: 'dubisthier' }, T('du-bist-hier')) : null), s.satz ? el('span', { klasse: 'randsatz' }, s.satz) : null));
  const liste = (schritte) => el('ol', { klasse: 'randablauf' }, schritte.map(schritt));
  const titel = el('h1', { id: 'hilfetitel', tabindex: '-1' }, T('ablauf'));
  const zu = knopf(T('schliessen-kreuz'), tun.hilfeAus, neben ? '' : 'gross', { id: 'hilfezu', 'aria-label': T('ablauf-schliessen') });
  return el('div', { klasse: 'ablaufseite hilfeseite ablaufrand' }, tun.fuehrt() ? knopf('← ' + T('fuehrung-zurueck'), tun.hilfeAus, '', { id: 'zurfuehrung' }) : null, el('div', { klasse: 'seitenkopf' }, el('div', { klasse: 'hilfekopf' }, titel, zu), el('div', { klasse: 'reihe eng' }, knopf(T('gross-ansehen'), tun.ablaufGross, '', { id: 'ablaufgross' }), el('span', { klasse: 'neben' }, T('so-laeuft-dein-projekt')))),
    a.fertig ? [liste(a.schritte.slice(0, 1)), el('h2', {}, T('rand-spaeter-aendern')), liste(a.schritte.slice(1))] : liste(a.schritte));
}
