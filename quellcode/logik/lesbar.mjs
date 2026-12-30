// Ob ein freies Feld innen so aussieht, wie die App es schreibt. Reine Logik.
// Die Dateiprüfung meldet von hier, die Seiten lesen von hier. Was sich nicht lesen lässt, bleibt in der Datei stehen, wie es ist, und keine Seite rechnet damit.
import { sprache } from './sprache.mjs';
import { istTagwert } from './termine.mjs';
import { istErlaubteAdresse } from './adresse.mjs';
import { ORTE, suchRundenVon } from './quellen.mjs';

export const istDing = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const leer = (x) => x === null || x === undefined;
const einzelwert = (x) => leer(x) || typeof x !== 'object';
const textwert = (x) => leer(x) || typeof x === 'string';
const dinge = (x) => Array.isArray(x) && x.every(istDing);
const textwerte = (x) => Array.isArray(x) && x.every((y) => typeof y === 'string');
const oder = (tut) => (x) => leer(x) || tut(x);
// Jeder Wert ist Text, Ja oder Nein oder leer. ausser: Felder mit eigener Regel
const nurWorte = (x, ausser = {}) => Object.entries(x).every(([k, w]) => (Object.hasOwn(ausser, k) ? ausser[k](w) : textwert(w) || typeof w === 'boolean'));
const lauterGute = (x, gut) => dinge(x) && x.every(gut);

// So schreibt die App jede Zeit, und nur so liest sie sie, auch aus fremden Dateien. Die Datenprüfung und das Einlesen lesen von hier.
const ZEIT = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/;
export const istZeit = (x) => typeof x === 'string' && ZEIT.test(x) && !Number.isNaN(Date.parse(x));

// ---------- Stand eines Teilprojekts ----------

// Was je Liste in der Datei steht. Eine Zahl: Text mit höchstens so vielen Zeichen. Schreiben, Einlesen und Prüfen lesen von hier.
export const STANDFELDER = {
  etappen: { titel: 300, von: 'tag', bis: 'tag', stand: ['zu', 'laeuft', 'offen'] },
  termine: { titel: 300, datum: 'tag', uhrzeit: 'uhr', etappe: 300 },
  aufgaben: { titel: 300, wer: 200, bis: 'tag', etappe: 300, zu: 'janein' },
  aenderungen: { titel: 300, fehler: 'janein', etappe: 300, stand: 60 },
  tests: { titel: 300, etappe: 300, ergebnis: ['bestanden', 'nicht', 'mit Mangel'], nicht_bestanden: 'anzahl' },
  entscheidungen: { titel: 300, text: 1000, von: 200, am: 'tag' },
  fragen: { titel: 1000 },
};
const FELDPROBE = { anzahl: (x) => Number.isInteger(x) && x > 0 && x < 1e6, tag: (x) => typeof x === 'string' && istTagwert(x), uhr: (x) => typeof x === 'string' && /^([01]?\d|2[0-3]):[0-5]\d$/.test(x), janein: (x) => typeof x === 'boolean' };
export const passtZu = (art, x) => (typeof art === 'number' ? typeof x === 'string' && x.length <= art : Array.isArray(art) ? art.includes(x) : FELDPROBE[art](x));
export const standLesbar = (teil) => istDing(teil.stand) && Object.entries(STANDFELDER).every(([k, felder]) => lauterGute(teil.stand[k], (z) => typeof z.titel === 'string' && Object.entries(felder).every(([f, art]) => leer(z[f]) || passtZu(art, z[f]))));

// ---------- Austausch zwischen Hauptprojekt und Teilprojekten ----------

export const LINKS_HOECHSTENS = 20;
export const TEXT_HOECHSTENS = 20000;
// Welche Felder je Art mitgehen, immer in dieser Reihenfolge
export const ABGABEFELDER = {
  aufgabe: { titel: 300, termin: 'tag', prioritaet: ['blocker', 'kritisch', 'hoch', 'mittel', 'niedrig'], text: TEXT_HOECHSTENS },
  aenderung: { titel: 300, termin: 'tag', prioritaet: ['blocker', 'kritisch', 'hoch', 'mittel', 'niedrig'], klasse: ['fehler', 'wunsch'], wo: TEXT_HOECHSTENS, ist: TEXT_HOECHSTENS, soll: TEXT_HOECHSTENS, schritte: TEXT_HOECHSTENS, bleibt_gleich: TEXT_HOECHSTENS },
};
// Eine Adresse, die nicht erlaubt ist, macht alles ungültig.
export const linksLesbar = (x) => leer(x) || (Array.isArray(x) && x.length <= LINKS_HOECHSTENS && x.every((l) => istDing(l) && Object.keys(l).every((k) => ['name', 'adresse'].includes(k)) && (leer(l.name) || passtZu(300, l.name)) && passtZu(2000, l.adresse) && istErlaubteAdresse(l.adresse)));
export function abgabeLesbar(art, x) {
  const felder = Object.hasOwn(ABGABEFELDER, art) ? ABGABEFELDER[art] : null;
  return !!felder && istDing(x) && typeof x.titel === 'string' && !!x.titel.trim() && Object.keys(x).every((k) => k === 'links' || Object.hasOwn(felder, k)) && Object.entries(felder).every(([k, w]) => leer(x[k]) || passtZu(w, x[k])) && linksLesbar(x.links);
}

// ---------- Bericht: der Stand von damals ----------

const BERICHTSLISTEN = ['vorgaben', 'etappen', 'termine', 'aufgaben', 'aenderungen', 'tests', 'entscheidungen', 'fragen'];
// Nur Hauptprojekte, die etwas abgegeben haben, tragen diese Liste.
const teileLesbar = (l) => leer(l) || lauterGute(l, (g) => typeof g.name === 'string' && lauterGute(g.eintraege, (e) => typeof e.titel === 'string' && lauterGute(e.ereignisse, (x) => ['abgegeben', 'erledigt', 'verworfen', 'wieder', 'zurueck'].includes(x.was) && typeof x.tag === 'string')));
const berichtPasst = (z, fehltGeht) => istDing(z.stand) && teileLesbar(z.stand.teilprojekte) && ['typ', 'tag', 'name', 'version'].every((f) => textwert(z.stand[f])) && BERICHTSLISTEN.every((k) => (fehltGeht && leer(z.stand[k])) || lauterGute(z.stand[k], (x) => typeof x.titel === 'string' && nurWorte(x, { versuche: einzelwert, nicht: einzelwert })));
export const berichtLesbar = (z) => berichtPasst(z, false);
// Fehlt nur eine Liste, ist die Datei nicht beschädigt: Der Stand lässt sich dann nicht zeigen, gemeldet wird es dort.
export const berichtUnbeschaedigt = (z) => berichtPasst(z, true);

// ---------- Suche nach Unterlagen ----------

const quellenstand = (x) => istDing(x) && Object.values(x).every((w) => typeof w === 'string');
const fundGut = (f) => typeof f.name === 'string' && nurWorte(f);
const rundeGut = (r) => quellenstand(r.quellen) && lauterGute(r.funde, fundGut) && textwerte(r.nicht_erkannt) && (leer(r.zahl) || (Array.isArray(r.zahl) && r.zahl.every(Number.isFinite))) && ['geholt_am', 'gelesen_am', 'von', 'bis'].every((f) => textwert(r[f]));
export function sucheLesbar(s) {
  if (!istDing(s) || !['schritt', 'zug', 'ordner'].includes(s.weg)) return false;
  if (s.weg === 'ordner') return true;
  if (!ORTE.includes(s.ort) || !['ki', 'worte', 'von', 'bis', 'fremd', 'begonnen_am', 'beendet'].every((f) => textwert(s[f]))) return false;
  const n = suchRundenVon(s.ort, sprache()).length;
  if (s.weg === 'zug') return leer(s.quellen) || (Array.isArray(s.quellen) && s.quellen.length === n && s.quellen.every(quellenstand));
  return lauterGute(s.runden, rundeGut) && s.runden.length === n && (leer(s.eigene) || lauterGute(s.eigene, fundGut));
}

// ---------- Abgleich und Funde ----------

const kennungGut = (k) => istDing(k) && typeof k.id === 'string' && (leer(k.werte) || (istDing(k.werte) && nurWorte(k.werte)));
const unterlageGut = (u) => istDing(u) && typeof u.kennung === 'string' && nurWorte(u);
export const unterlagenDer = (a) => (a && Array.isArray(a.unterlagen) ? a.unterlagen.filter(unterlageGut) : []);
export const nichtErkanntes = (a) => (a && Array.isArray(a.nicht_erkannt) ? a.nicht_erkannt.filter((z) => typeof z === 'string') : []);
// Der Eintrag zu einer Kennung wie A4: { id, werte } oder null
export const kennungDer = (a, k) => { const x = a && istDing(a.kennungen) && Object.hasOwn(a.kennungen, k) ? a.kennungen[k] : null; return kennungGut(x) ? x : null; };
// Zu einem Abgleich, der schon hinausging, ist eine Suche ohne Weg nur eine alte Notiz.
const ohneWeg = (a) => istDing(a.suche) && !Object.hasOwn(a.suche, 'weg') && !!(a.ausgegeben_am || a.eingelesen_am);
export const abgleichFehler = (a) => [
  ...(leer(a.unterlagen) || (Array.isArray(a.unterlagen) && a.unterlagen.every(unterlageGut)) ? [] : ['unterlagen']), ...(leer(a.nicht_erkannt) || textwerte(a.nicht_erkannt) ? [] : ['nicht_erkannt']),
  ...(leer(a.kennungen) || (istDing(a.kennungen) && Object.values(a.kennungen).every(kennungGut)) ? [] : ['kennungen']), ...(leer(a.suche) || sucheLesbar(a.suche) || ohneWeg(a) ? [] : ['suche'])];

const angabeGut = (x) => typeof x.text === 'string' && nurWorte(x, { quellen: oder(textwerte) });
const FUNDFELDER = { genannt: oder(textwerte), quellen: oder(textwerte), weiteres: oder(textwerte), mitErledigt: oder(textwerte), daraus: oder(textwerte), siehe: (x) => leer(x) || (istDing(x) && nurWorte(x)), angaben: (x) => leer(x) || lauterGute(x, angabeGut), gewaehlt: einzelwert, rueckweg: (x) => leer(x) || lauterGute(x, (r) => typeof r.t === 'string' && typeof r.k === 'string' && (leer(r.felder) || (istDing(r.felder) && Object.values(r.felder).every(Array.isArray)))) };
// Was zu dieser Art immer dazugehört
const FUNDPFLICHT = { widerspruch: (i) => Array.isArray(i.angaben), person: (i) => Array.isArray(i.genannt), vorgabe: (i) => typeof i.text === 'string', geaendert: (i) => typeof i.ziel === 'string' };
export const vorschlagLesbar = (v) => istDing(v.inhalt) && nurWorte(v.inhalt, FUNDFELDER) && (FUNDPFLICHT[v.art] || (() => true))(v.inhalt);

// ---------- Runden, Prüfungen und Projekt ----------

export const ausgegebenIn = (r) => (r && Array.isArray(r.ausgegeben) ? r.ausgegeben.filter(istDing) : []);
const meldungGut = (m) => istDing(m) && (['tests', 'ungetestet'].includes(m.art) ? dinge(m.liste) : leer(m.wege) || Array.isArray(m.wege));
export const meldungenIn = (r) => (r && Array.isArray(r.meldungen) ? r.meldungen.filter(meldungGut) : []);
export const auswahlLesbar = (x) => istDing(x) && typeof x.basis === 'string' && Array.isArray(x.wahl) && x.wahl.every(textwert);
export const abdruckLesbar = (x) => istDing(x) && Object.values(x).every((w) => typeof w === 'string');
