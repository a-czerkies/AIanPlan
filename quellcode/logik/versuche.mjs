// Versuche eines Tests: gezählt, eingeordnet und mit dem, was daraus wurde. Reine Logik, nichts davon wird gespeichert.
// Ein Versuch ist eine Zeile in TESTERGEBNIS mit einem Ergebnis. Zeilen ohne Ergebnis sind Notizen und zählen nicht.
import { T } from './sprache.mjs';
import { eintragMit, istErledigtAn } from './eintraege.mjs';

export const versucheVon = (daten, testId) => daten.TESTERGEBNIS.filter((x) => x.test_id === testId && x.ergebnis);
export const fehlversuche = (daten, testId) => versucheVon(daten, testId).filter((x) => x.ergebnis === 'nicht').length;
export const versuchsnummer = (daten, x) => versucheVon(daten, x.test_id).indexOf(x) + 1;
// Was aus diesem Versuch wurde. Im Papierkorb gilt es nicht mehr.
export function folgeVon(daten, x) { const e = x && x.folge_id ? eintragMit(daten, x.folge_id) : null; return e && e.ablage !== 'papierkorb' ? e : null; }
// Der letzte Versuch, zu dem diese Änderung oder Aufgabe gehört
export const versuchZu = (daten, id) => daten.TESTERGEBNIS.filter((x) => x.folge_id === id && x.ergebnis && eintragMit(daten, x.test_id)).pop() || null;
// Nicht bestanden, und was daraus wurde, ist erledigt: Dann ist der Test wieder dran.
export function istBehoben(daten, testId) { const x = versucheVon(daten, testId).pop(); const e = x && x.ergebnis === 'nicht' ? folgeVon(daten, x) : null; return !!e && istErledigtAn(daten, e); }

// Hat eine Änderung nicht geholfen? Dann liefert das die Änderung, mit der es weiterging, sonst null.
export function ersetztVon(daten, id) {
  const x = versuchZu(daten, id);
  if (!x) return null;
  for (const y of versucheVon(daten, x.test_id).slice(versuchsnummer(daten, x))) {
    if (y.ergebnis !== 'nicht') return null;
    const e = y.folge_id !== id ? eintragMit(daten, y.folge_id) : null;
    if (e) return e;
  }
  return null;
}

const glatteZeile = (x) => String(x ?? '').replace(/\s+/g, ' ').trim();
// Was schon versucht wurde und nicht gereicht hat, höchstens die letzten drei. Ohne das probiert die KI dasselbe noch einmal.
export function versuchsabsatz(daten, id) {
  const x = versuchZu(daten, id);
  if (!x || x.ergebnis !== 'nicht') return '';
  const alle = versucheVon(daten, x.test_id);
  const davor = alle.slice(0, alle.indexOf(x));
  const nicht = davor.slice(davor.findLastIndex((y) => y.ergebnis === 'bestanden') + 1).filter((y) => y.ergebnis === 'nicht').slice(-3);
  return nicht.length ? T('versuch-absatz', alle.indexOf(x) + 1, nicht.map((y) => { const s = glatteZeile(y.notiz) || T('ohne-begruendung'); return T('versuch-zeile', alle.indexOf(y) + 1, /[.!?…]$/.test(s) ? s : s + '.'); }).join(' ')) : '';
}
export const versuchsname = (daten, x) => T('name-versuch', eintragMit(daten, x.test_id).titel, versuchsnummer(daten, x));
