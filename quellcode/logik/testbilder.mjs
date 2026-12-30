// Bilder zu einem Testergebnis. Sie liegen als Anhang am Test und gehören zu genau einem Durchlauf. Reine Logik.
import { MAX_ANHANG, fuegeDateiHinzu, zeitstempel } from './projekt.mjs';
import { eintragMit } from './eintraege.mjs';
import { verlaufVon } from './plan.mjs';

export const bilderZum = (daten, ergebnisId) => (ergebnisId ? daten.ANHANG.filter((a) => a.ergebnis_id === ergebnisId) : []);
export const letztesNicht = (daten, testId) => verlaufVon(daten, testId).filter((x) => x.ergebnis === 'nicht').pop() || null;
// Nur diese gehen an die KI: die Bilder vom letzten „Nicht bestanden“.
export const testbilder = (daten, testId) => bilderZum(daten, (letztesNicht(daten, testId) || {}).ergebnis_id);

// bilder: [{ name, medientyp, inhalt }]. Was vorher an diesem Ergebnis hing, wird ersetzt.
export function setzeTestbilder(daten, anhaenge, ergebnisId, bilder, jetzt = zeitstempel()) {
  const x = daten.TESTERGEBNIS.find((y) => y.ergebnis_id === ergebnisId);
  if (!x) return;
  const alt = bilderZum(daten, ergebnisId);
  if (alt.length === bilder.length && alt.every((a, i) => anhaenge.get(a.anhang_id) === bilder[i].inhalt)) return;
  if (bilder.some((b) => b.inhalt.length > MAX_ANHANG)) return;
  alt.forEach((a) => anhaenge.delete(a.anhang_id));
  daten.ANHANG = daten.ANHANG.filter((a) => a.ergebnis_id !== ergebnisId);
  for (const b of bilder) fuegeDateiHinzu(daten, anhaenge, x.test_id, b, jetzt).ergebnis_id = ergebnisId;
}
export const alsBildliste = (anhaenge, liste) => liste.filter((a) => anhaenge.has(a.anhang_id)).map((a) => ({ name: a.name, medientyp: a.medientyp, inhalt: anhaenge.get(a.anhang_id) }));

// Aus dem Test wird eine Änderung: Sie bekommt eine eigene Kopie.
export function kopiereTestbilder(daten, anhaenge, testId, nach, jetzt = zeitstempel()) {
  if (!eintragMit(daten, nach)) return;
  for (const b of alsBildliste(anhaenge, testbilder(daten, testId))) fuegeDateiHinzu(daten, anhaenge, nach, b, jetzt);
}
// Hat die Änderung dieses Bild schon? Verglichen wird nach Name und Größe.
export const fehltAn = (daten, bild, eintragId) => !daten.ANHANG.some((a) => a.eintrag_id === eintragId && a.name === bild.name && a.groesse_bytes === bild.groesse_bytes);
