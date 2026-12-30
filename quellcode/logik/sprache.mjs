// Deutsch und Englisch. Alle Texte stehen in texte/de.mjs und texte/en.mjs, hier wird nur ausgewählt.
// Gespeicherte Werte wie „Offen“ oder „Vorgaben“ bleiben immer deutsch. W() und zeigeText() übersetzen sie erst beim Anzeigen.
import { MUSTER_EN, TEXTE_EN, WOERTER_EN } from '../texte/en.mjs';
import { TEXTE_DE } from '../texte/de.mjs';
import { TEXTE_PM, WOERTER_PM } from '../texte/pm.mjs';

let oberflaeche = 'de';
let ausgabe = null;
let zeichnet = 0;

export const SPRACHEN = ['de', 'en'];
export const sprache = () => (zeichnet ? oberflaeche : ausgabe || oberflaeche);
export const oberflaechensprache = () => oberflaeche;
export function setzeSprache(s) { oberflaeche = s === 'en' ? 'en' : 'de'; }
export const gebiet = () => (sprache() === 'en' ? 'en-GB' : 'de-DE');

// Die Oberfläche zeichnet immer in ihrer eigenen Sprache, auch während eine Ausgabe in der anderen entsteht.
export function inOberflaeche(tu) { zeichnet += 1; try { return tu(); } finally { zeichnet -= 1; } }
// Erzeugt einen Text in der Sprache der Ausgabe
export function mitSprache(s, tu) { const vorher = [ausgabe, zeichnet]; ausgabe = s === 'en' ? 'en' : 'de'; zeichnet = 0; try { return tu(); } finally { [ausgabe, zeichnet] = vorher; } }
// Dasselbe für alles, was dauert. Zwei Ausgaben laufen nie gleichzeitig.
let schlange = Promise.resolve();
export function inSprache(s, tu) {
  const lauf = schlange.then(async () => { ausgabe = s === 'en' ? 'en' : 'de'; try { return await tu(); } finally { ausgabe = null; } });
  schlange = lauf.then(() => null, () => null);
  return lauf;
}

// Bei „Projektmanagement“ heißt ein Test „Prüfung“. Die Oberfläche stellt das vor jedem Zeichnen auf das offene Projekt ein.
// Was sicher zu einem bestimmten Projekt gehört, zum Beispiel der Stand eines Teilprojekts, stellt es mit alsTyp für sich ein.
let pmWorte = false;
export function setzePmWorte(an) { pmWorte = !!an; }
export function alsTyp(pm, tu) { const vorher = pmWorte; pmWorte = !!pm; try { return tu(); } finally { pmWorte = vorher; } }
const pmText = (liste, k) => (pmWorte && Object.hasOwn(liste, k) ? liste[k][sprache() === 'en' ? 1 : 0] : undefined);

// Auf einem Mac heißt die Taste zum Einfügen Cmd. Ersetzt wird nur im mitgelieferten Text, nie in dem des Nutzers.
let macTasten = false;
export function setzeMac(an) { macTasten = !!an; }
export const mitTasten = (text) => (macTasten ? text.replace(/(?:Strg|Ctrl)\+V\b/g, 'Cmd+V') : text);

export function T(schluessel, ...werte) {
  const roh = pmText(TEXTE_PM, schluessel) ?? (sprache() === 'en' ? TEXTE_EN[schluessel] : undefined) ?? TEXTE_DE[schluessel];
  if (roh === undefined) throw new Error('Text fehlt: ' + schluessel);
  const text = mitTasten(roh);
  return werte.length ? text.replace(/\{(\d+)\}/g, (alles, n) => (n < werte.length ? String(werte[n]) : alles)) : text;
}

// Tabellen mit Texten, die beim Umschalten neu entstehen
export function jeSprache(baue) {
  const fertig = {};
  const da = () => (fertig[sprache() + (pmWorte ? ' pm' : '')] ??= baue());
  return new Proxy(Array.isArray(baue()) ? [] : {}, {
    get: (_, k) => { const x = da(); const w = x[k]; return typeof w === 'function' && Array.isArray(x) ? w.bind(x) : w; },
    has: (_, k) => k in da(), ownKeys: () => Reflect.ownKeys(da()),
    getOwnPropertyDescriptor: (ziel, k) => { const d = Reflect.getOwnPropertyDescriptor(da(), k); if (d && !(k === 'length' && Array.isArray(ziel))) d.configurable = true; return d; },
  });
}

// Mitgelieferte Namen. Ein eigener Name des Nutzers steht nicht in der Liste und bleibt, wie er ist.
export const W = (x) => pmText(WOERTER_PM, x) ?? (sprache() === 'en' && typeof x === 'string' && Object.hasOwn(WOERTER_EN, x) ? WOERTER_EN[x] : x);
// Sätze, die das Cockpit selbst in den Projektverlauf geschrieben hat
export function zeigeText(x) {
  const pm = pmWorte && typeof x === 'string' ? x.match(/^Test „([^]*)“ als (Änderung|Aufgabe) aufgenommen$/) : null;
  if (pm) return sprache() === 'en' ? 'Check “' + pm[1] + '” recorded as a ' + (pm[2] === 'Aufgabe' ? 'task' : 'change') : 'Prüfung „' + pm[1] + '“ als ' + pm[2] + ' aufgenommen';
  if (sprache() !== 'en' || typeof x !== 'string') return x;
  if (Object.hasOwn(WOERTER_EN, x)) return WOERTER_EN[x];
  for (const [muster, neu] of MUSTER_EN) { const m = x.match(muster); if (m) return typeof neu === 'function' ? neu(m, zeigeText) : neu.replace(/\{(\d+)\}/g, (_, n) => m[Number(n) + 1]); }
  return x;
}
// Dateinamen in der Sprache der Ausgabe. Auch jeder Ordner davor wird übersetzt.
export const dateiname = (x) => pmText(WOERTER_PM, x) ?? (sprache() === 'en' ? String(x).split('/').map((n) => (Object.hasOwn(WOERTER_EN, n) ? WOERTER_EN[n] : n)).join('/') : x);
// Name eines Eintrags. Nur die mitgelieferten Punkte der Vorgaben haben einen englischen Namen.
// projekt.mjs meldet hier, welche Namen mitgeliefert sind. So bleibt ein eigener Punkt „Aufgaben“ in jeder Sprache „Aufgaben“.
const MITGELIEFERT = { punkt: new Set(), status: new Set() };
export function kenneNamen(punkte, status) { punkte.forEach((x) => MITGELIEFERT.punkt.add(x)); status.forEach((x) => MITGELIEFERT.status.add(x)); }
export const N = (e) => (e && e.art === 'vorgabe' && MITGELIEFERT.punkt.has(e.titel) ? W(e.titel) : e && e.titel);
export const istMitgeliefert = (name) => [...MITGELIEFERT.punkt].some((x) => [x, WOERTER_EN[x]].some((y) => y && y.toLocaleLowerCase('de') === String(name).trim().replace(/\s+/g, ' ').toLocaleLowerCase('de')));
export const ST = (name) => (MITGELIEFERT.status.has(name) ? W(name) : name);
// Beide Fassungen eines mitgelieferten Namens, damit Antworten in jeder Sprache zugeordnet werden
export const beideNamen = (x) => ((MITGELIEFERT.punkt.has(x) || MITGELIEFERT.status.has(x)) && Object.hasOwn(WOERTER_EN, x) ? [x, WOERTER_EN[x]] : [x]);
