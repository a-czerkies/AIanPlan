// Termine gibt es nur bei „Projektmanagement“. Reine Logik: was noch kommt, was vorbei ist und was dabei herauskam.
import { N, T, gebiet } from './sprache.mjs';
import { eintraegeVon, eintragMit, neuerEintrag, setzeFeld, zusatzMit } from './eintraege.mjs';
import { heuteTag } from './heute.mjs';
import { zeitstempel } from './projekt.mjs';

export const ZUM_TERMIN = 'Termin zu';
export const ERGEBNISARTEN = ['aufgabe', 'aenderung', 'entscheidung', 'test', 'idee'];

export const istTagwert = (x) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(String(x || '')); if (!m) return false; const d = new Date(+m[1], m[2] - 1, +m[3]); return d.getMonth() === m[2] - 1 && d.getDate() === +m[3]; };
const alsDatum = (tag) => { const [j, m, t] = tag.split('-').map(Number); return new Date(j, m - 1, t); };
const formen = new Map();
const form = (tag, wahl) => { const k = gebiet() + JSON.stringify(wahl); if (!formen.has(k)) formen.set(k, new Intl.DateTimeFormat(gebiet(), wahl)); return formen.get(k).format(alsDatum(tag)); };
const anderesJahr = (tag, heute) => tag.slice(0, 4) !== heute.slice(0, 4);
// „22. Dezember“, mit Jahr, sobald es nicht das laufende ist
export const tagWort = (tag, heute = heuteTag()) => (istTagwert(tag) ? form(tag, { day: 'numeric', month: 'long', ...(anderesJahr(tag, heute) ? { year: 'numeric' } : {}) }) : '');
// Für „vom … auf …“: das Jahr bei beiden oder bei keinem
export const tagpaar = (a, b, heute = heuteTag()) => ([a, b].some((x) => istTagwert(x) && anderesJahr(x, heute)) ? tagMitMonat : (x) => tagWort(x, heute));
// „30. Dezember“ zu einem Zeitpunkt. Aus einem anderen Jahr steht das Jahr dabei.
export const tagWortLang = (zeit, jetzt = new Date()) => { const d = new Date(zeit); return d.toLocaleDateString(gebiet(), { day: 'numeric', month: 'long', ...(d.getFullYear() === jetzt.getFullYear() ? {} : { year: 'numeric' }) }); };
// „heute um 13:05“ oder „am 30. Dezember“
export const wannZuletzt = (zeit, jetzt = new Date()) => { const d = new Date(zeit); return d.toDateString() === jetzt.toDateString() ? T('heute-um', d.toTimeString().slice(0, 5)) : T('am-tag', tagWortLang(zeit, jetzt)); };
export const tagMitMonat = (tag) => (istTagwert(tag) ? form(tag, { day: 'numeric', month: 'long', year: 'numeric' }) : '');
// Tage in einem Satz, etwa aus einer Quelle, so geschrieben wie überall in der App
export const mitTagworten = (text) => String(text ?? '').replace(/\b(\d\d?)\.(\d\d?)\.(\d{4})\b/g, (ganz, t, m, j) => tagWort(j + '-' + m.padStart(2, '0') + '-' + t.padStart(2, '0')) || ganz).replace(/\b\d{4}-\d\d-\d\d\b/g, (x) => tagWort(x) || x);
export const wochentag = (tag) => (istTagwert(tag) ? form(tag, { weekday: 'long' }) : '');
export const kurzMitTag = (tag, heute = heuteTag()) => (istTagwert(tag) ? form(tag, { weekday: 'short' }).replace(/\.$/, '') + ', ' + tagWort(tag, heute) : '');
export const kalenderblatt = (tag) => (istTagwert(tag) ? [form(tag, { day: 'numeric' }).replace(/\.$/, '') + (gebiet().startsWith('de') ? '.' : ''), form(tag, { month: 'short' }).replace(/\.$/, '').slice(0, 3)] : ['?', '']);
// Tage von heute bis zu diesem Tag, vorbei ist negativ
export const tageBis = (tag, heute = heuteTag()) => Math.round((alsDatum(tag) - alsDatum(heute)) / 86400000);
const zweiZiffern = (n) => String(n).padStart(2, '0');

export const terminZusatz = (daten, id) => zusatzMit(daten, id);
// Ein Termin aus einer Serie der Kalenderdatei. Seine Kennung endet auf „#“ und das Datum, bei einzelnen Terminen steht nach dem „#“ nichts.
export const istSerientermin = (z) => /#\d{4}-\d\d-\d\d(T\d\d:\d\d)?$/.test(z.kalender_id || '');
// kommt, fehlt (vorbei, aber noch nichts festgehalten) oder vorbei. Ohne Uhrzeit gilt der ganze Tag.
export function terminStand(daten, e, jetzt = new Date()) {
  const z = zusatzMit(daten, e.eintrag_id);
  if (z.ergebnisse_am) return 'vorbei';
  const heute = heuteTag(jetzt);
  if (!istTagwert(z.datum) || z.datum > heute) return 'kommt';
  if (z.datum === heute && (!z.uhrzeit || z.uhrzeit > zweiZiffern(jetzt.getHours()) + ':' + zweiZiffern(jetzt.getMinutes()))) return 'kommt';
  // Ein wöchentliches Treffen fragt nicht jedes Mal nach Ergebnissen. Festhalten lassen sie sich trotzdem.
  return istSerientermin(z) ? 'vorbei' : 'fehlt';
}
const zeitschluessel = (daten, e) => { const z = zusatzMit(daten, e.eintrag_id); return (z.datum || '9999-99-99') + ' ' + (z.uhrzeit || '00:00'); };
export const nachZeit = (daten, liste, um = false) => [...liste].sort((a, b) => { const [x, y] = [zeitschluessel(daten, a), zeitschluessel(daten, b)]; return x === y ? (a.rang || 0) - (b.rang || 0) : (x < y ? -1 : 1) * (um ? -1 : 1); });
export const naechsterTermin = (daten, jetzt = new Date()) => nachZeit(daten, eintraegeVon(daten, 'termin').filter((e) => terminStand(daten, e, jetzt) === 'kommt' && istTagwert(zusatzMit(daten, e.eintrag_id).datum)))[0] || null;
// „4. Januar 2027, 19:00“
export const terminzeit = (daten, e, jetzt = new Date()) => { const z = zusatzMit(daten, e.eintrag_id); return [tagWort(z.datum, heuteTag(jetzt)), z.uhrzeit].filter(Boolean).join(', '); };
// Drei Gruppen, jede nach Datum. Was vorbei ist, beginnt mit dem Neuesten.
export function termingruppen(daten, liste = eintraegeVon(daten, 'termin'), jetzt = new Date()) {
  const mit = (stand) => liste.filter((e) => terminStand(daten, e, jetzt) === stand);
  return { fehlt: nachZeit(daten, mit('fehlt')), kommt: nachZeit(daten, mit('kommt')), vorbei: nachZeit(daten, mit('vorbei'), true) };
}
// „Vorstandssitzung, 22. Dezember“
export const terminName = (daten, e, heute = heuteTag()) => [N(e), tagWort(zusatzMit(daten, e.eintrag_id).datum, heute)].filter(Boolean).join(', ');

export const neuerTermin = (daten, titel, { datum = null, uhrzeit = null, ort = null, etappe_id = null, kalender_id = null, uhrzeit_pruefen = false, fundstelle = null } = {}, jetzt = zeitstempel()) => neuerEintrag(daten, 'termin', titel, { oben: false, fundstelle, zusatz: { datum: datum || null, uhrzeit: uhrzeit || null, ort: ort || null, etappe_id, kalender_id, uhrzeit_pruefen } }, jetzt);

// ---------- Was mit einem Termin verknüpft ist ----------

export function verknuepfeTermin(daten, terminId, id, jetzt = zeitstempel()) {
  if (!eintragMit(daten, terminId) || !eintragMit(daten, id) || terminId === id || daten.BEZIEHUNG.some((b) => b.typ === ZUM_TERMIN && b.von_id === terminId && b.nach_id === id)) return false;
  daten.BEZIEHUNG.push({ von_id: terminId, nach_id: id, typ: ZUM_TERMIN, angelegt_am: jetzt });
  daten.PROJEKT[0].geaendert_am = jetzt;
  return true;
}
export function loeseTermin(daten, terminId, id, jetzt = zeitstempel()) {
  const vorher = daten.BEZIEHUNG.length;
  daten.BEZIEHUNG = daten.BEZIEHUNG.filter((b) => !(b.typ === ZUM_TERMIN && b.von_id === terminId && b.nach_id === id));
  if (daten.BEZIEHUNG.length === vorher) return false;
  daten.PROJEKT[0].geaendert_am = jetzt;
  return true;
}
// Selbst eingetragene Entscheidungen sind Zeilen im Projektverlauf und hängen über termin_id am Termin.
export const entscheidungenZu = (daten, terminId) => daten.VERLAUF.filter((v) => v.selbst && v.termin_id === terminId);
export const verknuepftMitTermin = (daten, terminId) => daten.BEZIEHUNG.filter((b) => b.typ === ZUM_TERMIN && b.von_id === terminId).map((b) => eintragMit(daten, b.nach_id)).filter((e) => e && e.ablage !== 'papierkorb');
export const termineZu = (daten, id) => daten.BEZIEHUNG.filter((b) => b.typ === ZUM_TERMIN && b.nach_id === id).map((b) => eintragMit(daten, b.von_id)).filter((e) => e && e.ablage !== 'papierkorb');
// Alles zu diesem Termin in der festen Reihenfolge der fünf Arten
export const ergebnisseZu = (daten, terminId) => {
  const x = [...verknuepftMitTermin(daten, terminId).map((e) => ({ art: e.art, id: e.eintrag_id, eintrag: e, zeile: null })), ...entscheidungenZu(daten, terminId).map((v) => ({ art: 'entscheidung', id: v.verlauf_id, eintrag: null, zeile: v }))];
  return ERGEBNISARTEN.flatMap((a) => x.filter((y) => y.art === a));
};
export function schliesseTermin(daten, id, ohne = false, jetzt = zeitstempel()) {
  const z = zusatzMit(daten, id);
  if (!z.eintrag_id) return false;
  setzeFeld(daten, id, 'ohne_ergebnis', !!ohne, jetzt);
  return setzeFeld(daten, id, 'ergebnisse_am', jetzt, jetzt);
}
// Verschiebt sich ein schon abgeschlossener Termin in die Zukunft, kommt er wieder.
export function setzeTerminzeit(daten, id, feld, wert, jetzt = new Date()) {
  if (!setzeFeld(daten, id, feld, wert || null, zeitstempel(jetzt))) return false;
  const z = zusatzMit(daten, id);
  if (feld === 'uhrzeit') z.uhrzeit_pruefen = false;
  if (z.ergebnisse_am && istTagwert(z.datum) && z.datum > heuteTag(jetzt)) Object.assign(z, { ergebnisse_am: null, ohne_ergebnis: null });
  return true;
}
export const TERMINSTAND = (stand) => (stand === 'fehlt' ? T('ergebnisse-fehlen') : stand === 'vorbei' ? T('vorbei') : T('kommt'));
