// „Wo lege ich das am besten ab?“ beim Speicherort von „Neues Projekt“ und auf der Startseite. Ausführlicher steht es im Handbuch unter k-ablegen.
import { T } from '../logik/sprache.mjs';
import { el, frage, knopf, symbol } from './bau.mjs';
import { hilfebild } from './hilfebilder.mjs';
import { nurFinger, pcsatz } from './pchinweis.mjs';
import { lesbarerPfad, unguterOrt } from '../logik/ablageort.mjs';

const wohinsatz = (wort, satz) => el('p', {}, el('b', {}, T(wort)), ' ', T(satz));
export const zuMehreren = () => el('div', { klasse: 'gelbkasten', id: 'zumehreren' }, wohinsatz('wohin-mehrere', 'wohin-mehrere-satz'));

// Der einzige Ort im Code, der die Adresse der App liest. Sie wird nur als Text gezeigt.
const appPfad = () => lesbarerPfad(location.href);
export function appLiegtHier() {
  const pfad = appPfad();
  return pfad ? el('p', { klasse: 'appliegthier' }, el('b', {}, T('app-liegt-hier')), ' ', pfad) : null;
}
const wohinInhalt = () => [wohinsatz('wohin-empfohlen', 'wohin-empfohlen-satz'), hilfebild('ablegen'), wohinsatz('wohin-mehrere', 'wohin-mehrere-satz'), el('p', {}, pcsatz()), el('p', {}, T('wohin-cloud')), appLiegtHier()];
export const wohinDamit = () => el('details', { klasse: 'dialoghilfe', id: 'wohinhinweis' }, el('summary', {}, T('wohin-titel')), wohinInhalt());

const zeigWohin = () => frage({ titel: T('wohin-titel'), text: wohinInhalt().filter(Boolean), knoepfe: [{ text: T('schliessen'), wert: null, klasse: 'blau' }] });

// Auf der Startseite, solange die App bei den Downloads oder in einem vorübergehenden Ordner liegt. Er sperrt nichts.
// verstanden: Für welche dieser Orte der Nutzer „Verstanden“ gedrückt hat. Gemerkt wird nur 'downloads' oder 'temp', nie der Pfad.
export function ortshinweis(verstanden, tun) {
  const ort = nurFinger() ? '' : unguterOrt(appPfad());
  if (!ort || verstanden.includes(ort)) return null;
  return el('section', { klasse: 'gelbkasten ortshinweis tunrand', id: 'ortshinweis', 'data-ort': ort, 'aria-label': T(ort === 'temp' ? 'ort-temp' : 'ort-downloads') }, symbol('info', 22), ort === 'temp' ? wohinsatz('ort-temp', 'ort-temp-satz') : wohinsatz('ort-downloads', 'ort-downloads-satz'),
    el('div', { klasse: 'reihe eng' }, knopf(T('zeig-mir-wo'), zeigWohin, 'hoch', { id: 'ortzeigen' }), knopf(T('verstanden'), () => tun.ortVerstanden(ort), 'hoch', { id: 'ortverstanden' })));
}
