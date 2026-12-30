// Die Erinnerung ans Abgleichen. Tage und „Später“ stehen nur im Browser, nie in der Projektdatei. Reine Logik.
import { offeneVorschlaege, standUebernommen, wartendePm } from './pmweg.mjs';
import { heuteTag } from './heute.mjs';
import { istPm } from './projekt.mjs';
import { istTagwert } from './termine.mjs';

// 1 ist Montag, 5 ist Freitag. Fehlt etwas oder ist es unlesbar, gilt Mittwoch.
export const WERKTAGE = [1, 2, 3, 4, 5];
export function deuteTage(text) {
  try { const x = JSON.parse(text); if (Array.isArray(x)) return WERKTAGE.filter((t) => x.includes(t)); } catch { /* dann gilt die Vorgabe */ }
  return [3];
}
export function deuteSpaeter(text) {
  try { const x = JSON.parse(text); if (x && typeof x === 'object' && !Array.isArray(x)) return Object.fromEntries(Object.entries(x).filter(([, t]) => istTagwert(t))); } catch { /* dann hat noch niemand „Später“ gewählt */ }
  return {};
}
// Hat nach dem Tag „seit“ bis heute einer der gewählten Wochentage begonnen? Der Tag selbst zählt nicht.
export function tagBegonnen(seit, heute, tage) {
  if (!istTagwert(seit) || !istTagwert(heute)) return false;
  const [j, m, t] = seit.split('-').map(Number);
  for (let i = 1; i <= 7; i += 1) { const d = new Date(j, m - 1, t + i, 12); if (heuteTag(d) > heute) return false; if (tage.includes(d.getDay())) return true; }
  return false;
}
export function erinnerungFaellig(daten, { tage = [3], spaeter = null } = {}, jetzt = new Date()) {
  const p = daten.PROJEKT[0];
  if (!istPm(daten) || p.mit_ki === false || p.archiviert_am || !standUebernommen(daten) || wartendePm(daten) || offeneVorschlaege(daten).length) return false;
  const seit = [...daten.ABGLEICH.filter((a) => a.eingelesen_am).map((a) => heuteTag(new Date(a.eingelesen_am))), spaeter].filter(istTagwert).sort().pop();
  return tagBegonnen(seit, heuteTag(jetzt), tage);
}
