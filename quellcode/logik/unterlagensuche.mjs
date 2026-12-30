// Die Suche nach Unterlagen mit der eigenen KI: Angaben, Runden, gemeinsame Fundliste und die Prompts dazu. Reine Logik.
// Alles steht in ABGLEICH.suche. So geht es nach dem Schließen der App an derselben Stelle weiter.
import { sprache, T } from './sprache.mjs';
import { istErlaubteAdresse } from './adresse.mjs';
import { heuteTag } from './heute.mjs';
import { tagFuerKi } from './pmstand.mjs';
import { neueKennung, zeitstempel } from './projekt.mjs';
import { quellenDerRunde } from './fundliste.mjs';
import { suchRundenVon } from './quellen.mjs';
import { istTagwert } from './termine.mjs';
import { sucheLesbar } from './lesbar.mjs';
import { suchvorlage } from './vorlagen_suche.mjs';

export const MAX_STICHWORTE = 200;
// Ab hier ist „Als Datei holen“ der erste Knopf.
const LANGER_PROMPT = 8000;
export const istLang = (text) => text.length > LANGER_PROMPT;
const glattezeile = (x) => String(x ?? '').replace(/\s+/g, ' ').trim();
const ohneStriche = (x) => glattezeile(x).replace(/\s*\|\s*/g, ' / ');

// ---------- Zeitraum ----------

export function monateSpaeter(tag, n) {
  const [j, m, t] = tag.split('-').map(Number);
  const letzter = new Date(Date.UTC(j, m - 1 + n + 1, 0));
  letzter.setUTCDate(Math.min(t, letzter.getUTCDate()));
  return letzter.toISOString().slice(0, 10);
}
// Aus der Wahl des Nutzers: { von, bis } oder null, solange etwas fehlt oder nicht passt
export function suchzeitraum({ zeitraum, von, bis }, heute = heuteTag()) {
  if (zeitraum === 'vier') return { von: monateSpaeter(heute, -4), bis: heute };
  if (zeitraum === 'beginn') return istTagwert(von) && von <= heute ? { von, bis: heute } : null;
  if (zeitraum === 'eigen') return istTagwert(von) && istTagwert(bis) && von <= bis ? { von, bis } : null;
  return null;
}
// Bis vier Monate geht es in einem Zug, darüber Schritt für Schritt.
export const vorschlagWie = ({ von, bis }) => (monateSpaeter(von, 4) >= bis ? 'zug' : 'schritt');
// Was noch fehlt, in der Reihenfolge der Seite
export function fehltFuerSuche(s, heute = heuteTag()) {
  return [!s.ki && 'ki', !s.ort && 'ort', !s.ohne && !glattezeile(s.worte) && 'worte', !suchzeitraum(s, heute) && 'zeitraum'].filter(Boolean);
}
export const angabenAus = (s, heute = heuteTag()) => ({ ki: s.ki, ort: s.ort, worte: s.ohne ? '' : glattezeile(s.worte).slice(0, MAX_STICHWORTE), ...suchzeitraum(s, heute) });

// ---------- Prompts ----------

const quellzeilen = (quellen) => quellen.map((q) => '- ' + q.name + (q.zusatz ? ': ' + q.zusatz : '')).join('\n');
const wonachText = (s, quellen, { von = s.von, bis = s.bis } = {}) => suchvorlage('WONACH', { Stichwoerter: s.worte ? ohneStriche(s.worte) : suchvorlage('OHNEWORTE'), Von: tagFuerKi(von), Bis: tagFuerKi(bis), Quellen: quellzeilen(quellen) });
export const suchnummer = (a, runde) => a.nummer + '-S' + (runde + 1);
export const suchprompt = (daten, a, runde) => suchvorlage('SUCHE', { Projektname: glattezeile(daten.PROJEKT[0].name), Nummer: suchnummer(a, runde), NurNeues: a.art === 'neues' ? suchvorlage('NURNEUES') : '', Wonach: wonachText(a.suche, quellenDerRunde(a.suche.ort, runde), a.suche.runden[runde]) });
export const dateinameSuche = (runde) => (sprache() === 'en' ? 'Search_' : 'Suche_') + (runde + 1) + '.md';

// Die Zeilen der Fundliste im letzten Prompt. Eine unerlaubte Adresse geht nicht mit.
export function fundlisteText(s) {
  const zeilen = gemeinsameFunde(s).filter((f) => f.an).map((f) => [ohneStriche(f.art), ohneStriche(f.name), f.datum ? tagFuerKi(f.datum) : '', ohneStriche(f.wo), f.link && istErlaubteAdresse(f.link) ? ohneStriche(f.link) : ''].filter(Boolean).join(' | '));
  const eigene = (s.eigene || []).map((x) => ohneStriche(x.name) + ' | ' + suchvorlage('ANGEHAENGT'));
  return [...zeilen, ...eigene].map((z, i) => '- F' + (i + 1) + ' | ' + z).join('\n');
}
// Ändert die Vorlage „Stand holen“ oder „Neues abgleichen“ an genau zwei Stellen. weg: ordner, schritt oder zug
export function andereVorlage(art, weg) {
  return (vorlage) => {
    let text = vorlage;
    const ersetze = (alt, neu) => { if (text.split(alt).length !== 2) throw new Error('Vorlage passt nicht: ' + alt.slice(0, 40)); text = text.replace(alt, () => neu); };
    const [satz, fehlt] = suchvorlage(art === 'stand' ? 'STELLE_STAND' : 'STELLE_ABGLEICH');
    ersetze((art === 'stand' ? '' : ' ') + satz + ' ', (art === 'stand' ? '' : '\n\n') + '{{Woher}}\n\n'); ersetze(fehlt, '');
    if (weg === 'ordner') return text;
    const nr = art === 'stand' ? 8 : 6;
    ersetze('\n\n' + suchvorlage('NICHT'), suchvorlage('ZUSATZ').map((z, i) => '\n' + (nr + i) + '. ' + z).join('') + '\n\n' + suchvorlage('NICHT'));
    text = text.replace(/^- U\d \| .*$/gm, (z) => z + suchvorlage('LINK'));
    if (weg === 'zug') { ersetze(suchvorlage('ENDEREGEL'), suchvorlage('QUELLENREGEL') + suchvorlage('ENDEREGEL')); ersetze(suchvorlage('UNTERLAGEN'), suchvorlage('QUELLENTEIL') + suchvorlage('UNTERLAGEN')); }
    ersetze('{{JetztDu}}', '{{Suchteil}}\n\n{{JetztDu}}');
    return text;
  };
}
export function suchwerte(art, weg, { pfad = '', suche = null } = {}) {
  const neu = art === 'stand' ? '' : '_NEU';
  const Woher = suchvorlage({ ordner: 'ORDNER', schritt: 'SCHRITT', zug: 'ZUG' }[weg] + neu, { Pfad: glattezeile(pfad) });
  if (weg === 'ordner') return { Woher };
  if (weg === 'schritt') return { Woher, Suchteil: suchvorlage('FUNDLISTE') + '\n\n' + fundlisteText(suche) };
  return { Woher, Suchteil: suchvorlage('WONACHTITEL') + '\n\n' + (art === 'neues' ? suchvorlage('NURNEUES') : '') + wonachText(suche, suchRundenVon(suche.ort).flatMap((r) => r.quellen)) };
}

// ---------- Suche Schritt für Schritt ----------

// Eine kaputte Suche, deren letzter Prompt noch nicht hinausging, zählt als Suche Schritt für Schritt: Dort lässt sie sich abbrechen.
export const wegVonAbgleich = (a) => (!a || !a.suche ? 'haengt' : sucheLesbar(a.suche) ? a.suche.weg : a.ausgegeben_am || a.eingelesen_am ? 'haengt' : 'schritt');
// Eine kaputte bleibt stehen, bis der Nutzer sie selbst verwirft.
export const beendeSuche = (a, jetzt = zeitstempel()) => { if (sucheLesbar(a.suche)) a.suche.beendet = jetzt; };
// Eine begonnene Suche, deren letzter Prompt noch nicht hinausging
export const laufendeSuche = (daten, art = null, terminId = undefined) => daten.ABGLEICH.filter((a) => wegVonAbgleich(a) === 'schritt' && !a.ausgegeben_am && !a.eingelesen_am && !a.suche.beendet && (!art || a.art === art) && (terminId === undefined || (a.termin_id || null) === (terminId || null))).at(-1) || null;
export function beginneSuche(daten, art, angaben, nummer, { termin_id = null, jetzt = zeitstempel() } = {}) {
  for (const a of daten.ABGLEICH) if (a.art === art && wegVonAbgleich(a) === 'schritt' && !a.ausgegeben_am && !a.eingelesen_am) beendeSuche(a, jetzt);
  const a = { abgleich_id: neueKennung(), projekt_id: daten.PROJEKT[0].projekt_id, termin_id: termin_id || null, art, nummer, ausgegeben_am: null, eingelesen_am: null, kennungen: null, antwort_roh: null, unterlagen: null, nicht_erkannt: null, unveraendert: null, suche: { weg: 'schritt', ...angaben, begonnen_am: jetzt, runden: suchRundenVon(angaben.ort).map(() => ({ geholt_am: null, gelesen_am: null, uebersprungen: false, quellen: {}, funde: [], weitere: false, zahl: null, nicht_erkannt: [] })), eigene: [] } };
  daten.ABGLEICH.push(a);
  daten.PROJEKT[0].geaendert_am = jetzt;
  return a;
}
export const naechsteRunde = (s) => s.runden.findIndex((r) => !r.gelesen_am && !r.uebersprungen);

const vergleich = (x) => glattezeile(x).toLocaleLowerCase('de');
const gleicherOrt = (a, b) => { const [x, y] = [vergleich(a), vergleich(b)]; return !x || !y || x.includes(y) || y.includes(x); };
// Name und Tag gleich, und nichts spricht dagegen: Dann ist es derselbe Fund.
const derselbe = (a, b) => (a.link && a.link === b.link) || (vergleich(a.name) === vergleich(b.name) && (a.datum || null) === (b.datum || null) && gleicherOrt(a.wo, b.wo) && !(a.link && b.link));
// Nimmt eine gelesene Fundliste auf. Beim zweiten Mal kommt Neues dazu, was schon dasteht, bleibt samt Haken.
export function nimmFundliste(daten, a, runde, gelesen, jetzt = zeitstempel()) {
  const r = a.suche.runden[runde];
  for (const f of gelesen.funde) { const da = r.funde.find((x) => derselbe(x, f)); if (!da) r.funde.push({ ...f, an: !f.unsicher }); else { da.link ||= f.link; da.wo ||= f.wo; } }
  for (const [i, stand] of Object.entries(gelesen.quellen)) if (!(r.quellen[i] === 'da' && stand === 'leer')) r.quellen[i] = stand;
  Object.assign(r, { gelesen_am: jetzt, uebersprungen: false, weitere: gelesen.weitere, zahl: gelesen.zahl !== null && gelesen.zahl !== gelesen.funde.length ? [gelesen.zahl, gelesen.funde.length] : null, nicht_erkannt: gelesen.nichtErkannt });
  daten.PROJEKT[0].geaendert_am = jetzt;
  return r;
}
// Alle Funde nach Runden geordnet, Doppeltes nur beim ersten Mal. an: angehakt
export function gemeinsameFunde(s) {
  const alle = [];
  s.runden.forEach((r, runde) => r.funde.forEach((f, i) => {
    const da = alle.find((x) => derselbe(x, f));
    if (da) { da.stellen.push([runde, i]); da.link ||= f.link; da.wo ||= f.wo; if (!f.unsicher && da.unsicher) { da.unsicher = false; if (!da.gewaehlt) da.an = f.an; } } else alle.push({ ...f, runde, stellen: [[runde, i]] });
  }));
  return alle;
}
export function hakeFund(s, nr, an) {
  const f = gemeinsameFunde(s)[nr];
  if (!f) return false;
  for (const [r, i] of f.stellen) Object.assign(s.runden[r].funde[i], { an, gewaehlt: true });
  return true;
}
// Quellen ohne Zugriff und solche, zu denen die KI nichts geschrieben hat: [{ name, weg, stand: 'zu' | 'stumm' }]
export const fehlendeQuellen = (ort, runde, stand) => quellenDerRunde(ort, runde).map((q, i) => ({ ...q, stand: stand[i] === 'zu' ? 'zu' : stand[i] ? '' : 'stumm' })).filter((q) => q.stand);
// Beim Weg in einem Zug stehen die Quellen in der Antwort selbst: je Runde { Stelle: Stand }
export function quellenAusAntwort(ort, zeilen, heisst) {
  const je = suchRundenVon(ort).map(() => ({}));
  for (const { name, stand } of zeilen) je.some((x, runde) => { const i = heisst(ort, runde, name); if (i < 0 || x[i]) return false; x[i] = stand; return true; });
  return je;
}
export const kiName = (s) => (s.ki === 'andere' ? T('eure-ki') : s.ki);
