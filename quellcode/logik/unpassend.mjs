// Was bei „Projektmanagement“ zeitlich nicht zusammenpasst. Die App zeigt es nur, sie ändert und sperrt nichts. Reine Logik.
import { N, T } from './sprache.mjs';
import { eintraegeVon, eintragMit, zusatzMit } from './eintraege.mjs';
import { etappenTitel, etappenVon, etappenWort } from './plan.mjs';
import { heuteTag } from './heute.mjs';
import { istTagwert, terminStand } from './termine.mjs';

const zeitVon = (daten, e) => zusatzMit(daten, e.eintrag_id);
// Fehlt der Beginn, passt der Tag nach dem Ende der vorigen Etappe, solange er nicht hinter dem eigenen Ende liegt.
export function beginnVorschlag(daten, e) {
  const z = zeitVon(daten, e);
  const alle = etappenVon(daten);
  const vorige = alle[alle.indexOf(e) - 1];
  const ende = vorige && zeitVon(daten, vorige).bis_am;
  if (z.abgenommen_am || z.von_am || !istTagwert(ende)) return null;
  const [j, m, t] = ende.split('-').map(Number);
  const tag = heuteTag(new Date(j, m - 1, t + 1, 12));
  return z.bis_am && tag > z.bis_am ? null : tag;
}
// Etappen, deren Zeitraum mit dieser mindestens einen Tag teilt
export function ueberschneidungen(daten, e) {
  const spanne = (x) => { const { von_am: von, bis_am: bis } = zeitVon(daten, x); return istTagwert(von) && istTagwert(bis) && von <= bis ? [von, bis] : null; };
  const hier = spanne(e);
  if (!hier || zeitVon(daten, e).abgenommen_am) return [];
  return etappenVon(daten).filter((x) => { const s = x !== e && spanne(x); return s && s[0] <= hier[1] && hier[0] <= s[1]; });
}
export function etappenhinweis(daten, e) {
  const l = ueberschneidungen(daten, e);
  if (!l.length) return '';
  const name = etappenTitel(daten, l[0]);
  return l.length === 1 ? T('ueberschneidet-mit', name) : l.length === 2 ? T('ueberschneidet-mit-einer', name) : T('ueberschneidet-mit-n', name, l.length - 1);
}
// Ein Termin, auch einer, der erst eingelesen wird. Liefert { art, satz } je Hinweis.
export function terminhinweise(daten, { id = null, datum, uhrzeit = null, etappe_id = null }, jetzt = new Date()) {
  const heute = heuteTag(jetzt);
  const e = id && eintragMit(daten, id);
  if (!istTagwert(datum) || datum < heute || (e && zeitVon(daten, e).ergebnisse_am)) return [];
  const uhr = String(jetzt.getHours()).padStart(2, '0') + ':' + String(jetzt.getMinutes()).padStart(2, '0');
  if (datum === heute && uhrzeit && uhrzeit <= uhr) return [];
  const aus = [];
  const etappe = eintragMit(daten, etappe_id);
  if (etappe && etappe.ablage === 'aktiv') {
    const { von_am: von, bis_am: bis } = zeitVon(daten, etappe);
    const wort = etappenWort(daten, etappe);
    if (istTagwert(von) && datum < von) aus.push({ art: 'ausserhalb', satz: T('termin-vor-etappe', wort) });
    else if (istTagwert(bis) && datum > bis) aus.push({ art: 'ausserhalb', satz: T('termin-nach-etappe', wort) });
  }
  const gleich = uhrzeit ? eintraegeVon(daten, 'termin').filter((x) => x.eintrag_id !== id && zeitVon(daten, x).datum === datum && zeitVon(daten, x).uhrzeit === uhrzeit) : [];
  if (gleich.length) aus.push({ art: 'gleichzeitig', satz: T('zur-selben-zeit', gleich.map((x) => N(x)).join(', ')) });
  return aus;
}
export const hinweiseZu = (daten, e, jetzt = new Date()) => (terminStand(daten, e, jetzt) === 'kommt' ? terminhinweise(daten, { ...zeitVon(daten, e), id: e.eintrag_id }, jetzt) : []);
