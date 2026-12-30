// Auf Geräten, die nur mit dem Finger bedient werden, steht unter der oberen Leiste eine schmale Zeile. Sie sperrt nichts und hat keinen Knopf.
import { T } from '../logik/sprache.mjs';
import { el } from './bau.mjs';

// Ein PC mit Berührungsbildschirm hat auch eine Maus oder ein Tastfeld.
const FINGER = '(any-pointer: coarse)';
const MAUS = '(any-pointer: fine)';
export const nurFinger = () => matchMedia(FINGER).matches && !matchMedia(MAUS).matches;
export const pcsatz = () => [el('b', {}, T('handy-und-tablet')), ' ', T('handy-und-tablet-satz')];

// Die Zeile entsteht einmal und bleibt beim Seitenwechsel dieselbe. So lesen Vorlesehilfen sie nicht jedes Mal neu. Am PC gibt es sie gar nicht.
export function geraetezeile(kopf) {
  const zeile = el('p', { klasse: 'geraetezeile', id: 'geraetezeile' });
  const richte = () => {
    if (zeile.textContent !== T('mobilgeraet-erkannt')) zeile.textContent = T('mobilgeraet-erkannt');
    if (nurFinger() !== zeile.isConnected) { if (zeile.isConnected) zeile.remove(); else kopf.after(zeile); }
  };
  // Eine Maus kann jederzeit dazukommen.
  for (const x of [FINGER, MAUS]) matchMedia(x).addEventListener('change', richte);
  richte();
  return { richte };
}
