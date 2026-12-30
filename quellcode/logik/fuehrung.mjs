// Welche Karte die Führung am Rand zeigt. Reine Logik: Sie rechnet nichts selbst aus, sondern übersetzt nur den nächsten Schritt aus weg.mjs und pmweg.mjs in Alltagsworte.
import { mitTasten, sprache } from './sprache.mjs';
import { eintragMit, zusatzMit } from './eintraege.mjs';
import { istPm, rolleVon } from './projekt.mjs';
import { pmWeg } from './pmweg.mjs';
import { HANDGRIFFE, KARTEN, PUNKTKARTEN, PUNKTKARTEN_PM } from '../texte/fuehrung.mjs';

const HOLEN = ['text', 'datei', 'ordner', 'pfad', 'suche', 'liste'];
const HER = ['antwort', 'antwortdatei', 'antwortbilder', 'antwortda'];
// 1 holen, 2 der KI geben, 3 die Antwort zurückholen, 0 keine Übergabe
export const griffnummer = (griff) => (HOLEN.includes(griff) ? 1 : HER.includes(griff) ? 3 : /^(chat-|zip|agent)/.test(griff || '') && HANDGRIFFE[griff] ? 2 : 0);

const inWorten = (saetze, werte = []) => saetze.map((x) => mitTasten(x).replace(/\{(\d)\}/g, (alles, i) => werte[i] ?? ''));
const kartentext = ([de, en], werte) => inWorten(sprache() === 'en' ? en : de, werte);

// Was die Führung zu einem Punkt der Vorgaben sagt
export function punktkarte(daten, id) {
  const e = eintragMit(daten, id);
  const rolle = e ? rolleVon(zusatzMit(daten, id) || {}) : '';
  const karten = istPm(daten) ? PUNKTKARTEN_PM : PUNKTKARTEN;
  const [titel, satz] = kartentext(karten[rolle] || karten.eigen);
  return { name: 'punkt', bild: 'schreiben', titel, satz };
}
// name: eine Karte aus HANDGRIFFE
export function griffkarte(name, werte = []) {
  const [bild, ...x] = HANDGRIFFE[name];
  const [titel, satz] = kartentext(x, werte);
  return { name, bild, titel, satz };
}
// n: der nächste Schritt. Gibt es zu ihm keine Karte, gilt der Text aus „Als Nächstes“.
export function schrittkarte(daten, n) {
  const name = istPm(daten) && pmWeg(daten).name === null ? 'pmgeschafft' : n.karte;
  if (name === 'punkt') return punktkarte(daten, n.id);
  if (!KARTEN[name]) return { name: '', bild: 'schreiben', titel: n.titel, satz: n.satz };
  const [bild, ...x] = KARTEN[name];
  const [titel, satz] = kartentext(x, [n.wort || '', n.wann || '']);
  return { name, bild, titel, satz };
}
