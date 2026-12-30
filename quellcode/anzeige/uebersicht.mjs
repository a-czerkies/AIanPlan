// Vier flache Kacheln in der Farbe des Reiters, zu dem sie führen. Auf den Seiten, auf denen man gerade einen Schritt macht, fehlen sie.
import { T } from '../logik/sprache.mjs';
import { kachelwerte } from '../logik/uebersicht.mjs';
import { el, symbol } from './bau.mjs';

const KACHELZEICHEN = { termin: 'kalender', aufgaben: 'liste', etappe: 'fahne', fragen: 'frage', aenderungen: 'stift', tests: 'geprueft' };

export function kachelleiste(daten, tun) {
  const liste = kachelwerte(daten);
  return liste.length ? el('nav', { klasse: 'uebersicht', id: 'uebersicht', 'aria-label': T('uebersicht-wort') }, el('div', { klasse: 'flachkacheln' }, liste.map((k) => el('button', { type: 'button', id: 'kachel-' + k.art, klasse: 'flachkachel fk-' + k.art, title: k.klein + ': ' + k.fett, 'aria-label': k.klein + ': ' + k.fett, beiClick: () => tun.geheZiel(k.ziel, k.id) },
    symbol(KACHELZEICHEN[k.art], 24), el('span', { klasse: 'fktext' }, el('span', { klasse: 'fkklein' }, k.klein), el('b', {}, k.fett)))))) : null;
}
