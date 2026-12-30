// Der Plan bei „Projektmanagement“: Etappen mit Zeitraum, was darin liegt und was überfällig ist. Reine Logik.
import { N, T } from './sprache.mjs';
import { eintraegeVon, eintragMit, istAbgeschlossen, zusatzMit } from './eintraege.mjs';
import { ergebnisVon, etappenVon, istErledigt, testsVon } from './plan.mjs';
import { heuteTag } from './heute.mjs';
import { istTagwert, nachZeit, tageBis, terminStand } from './termine.mjs';
import { werMacht, ichPerson } from './personen.mjs';
import { zeitstempel } from './projekt.mjs';

export const istZu = (daten, e) => !!zusatzMit(daten, e.eintrag_id).abgenommen_am;
// Läuft ist jede offene Etappe, in deren Zeitraum heute liegt, sonst die früheste offene.
export function laufendePm(daten, heute = heuteTag()) {
  const offen = etappenVon(daten).filter((e) => !istZu(daten, e));
  const z = (e) => zusatzMit(daten, e.eintrag_id);
  const drin = offen.filter((e) => { const { von_am, bis_am } = z(e); return (von_am || bis_am) && (!von_am || von_am <= heute) && (bis_am ? bis_am >= heute : !!von_am); });
  // Ohne Beginn liegt der Zeitraum hinter dem Ende der Etappe davor.
  const mitBeginn = drin.filter((e) => z(e).von_am);
  return mitBeginn.length ? mitBeginn : offen.slice(0, 1);
}
export function pmEtappenstand(daten, e, heute = heuteTag()) {
  if (istZu(daten, e)) return 'zu';
  if (laufendePm(daten, heute).includes(e)) return 'laeuft';
  return istTagwert(zusatzMit(daten, e.eintrag_id).bis_am) ? 'danach' : 'ohne';
}
export const PM_STANDWORT = (s) => (s === 'zu' ? T('abgeschlossen') : s === 'laeuft' ? T('laeuft') : s === 'ohne' ? T('datum-fehlt') : T('danach-2'));

export const zuEtappe = (daten, id) => ({
  termine: nachZeit(daten, eintraegeVon(daten, 'termin').filter((e) => zusatzMit(daten, e.eintrag_id).etappe_id === id)),
  aufgaben: nachFrist(daten, daten.EINTRAG.filter((e) => e.art === 'aufgabe' && e.ablage !== 'papierkorb' && zusatzMit(daten, e.eintrag_id).etappe_id === id && (e.ablage === 'aktiv' || istAbgeschlossen(daten, e)))),
  aenderungen: daten.EINTRAG.filter((e) => e.art === 'aenderung' && e.ablage !== 'papierkorb' && zusatzMit(daten, e.eintrag_id).etappe_id === id && (e.ablage === 'aktiv' || istAbgeschlossen(daten, e))),
  tests: testsVon(daten, id),
});
export const nachFrist = (daten, liste) => [...liste].sort((a, b) => { const f = (e) => (istAbgeschlossen(daten, e) ? '1' : '0') + (zusatzMit(daten, e.eintrag_id).faellig_am || '9999'); return f(a) < f(b) ? -1 : f(a) > f(b) ? 1 : (a.rang || 0) - (b.rang || 0); });
// Was in einer Etappe noch offen ist, auch offene und nicht bestandene Tests
export function offenIn(daten, id, jetzt = new Date()) {
  const x = zuEtappe(daten, id);
  return [...x.termine.filter((e) => terminStand(daten, e, jetzt) !== 'vorbei'), ...[...x.aufgaben, ...x.aenderungen].filter((e) => !istAbgeschlossen(daten, e)), ...x.tests.filter((e) => !istErledigt(daten, e.eintrag_id))];
}
export const allesErledigt = (daten, id, jetzt = new Date()) => { const x = zuEtappe(daten, id); return x.termine.length + x.aufgaben.length + x.aenderungen.length + x.tests.length > 0 && !offenIn(daten, id, jetzt).length; };
export const offenGrund = (daten, e, jetzt = new Date()) => (e.art === 'termin' ? (terminStand(daten, e, jetzt) === 'fehlt' ? T('ergebnisse-fehlen') : T('kommt-noch')) : e.art === 'test' ? (ergebnisVon(daten, e.eintrag_id) === 'nicht' ? T('nicht-bestanden') : T('noch-nicht-geprueft')) : T('offen-2'));

// ---------- Überfälliges ----------

export const istUeberfaellig = (daten, e, heute = heuteTag()) => { const f = zusatzMit(daten, e.eintrag_id).faellig_am; return !istAbgeschlossen(daten, e) && istTagwert(f) && f < heute; };
export const ueberfaelligePm = (daten, heute = heuteTag()) => nachFrist(daten, eintraegeVon(daten, 'aufgabe').filter((e) => istUeberfaellig(daten, e, heute)));
export const tageZuSpaet = (daten, e, heute = heuteTag()) => -tageBis(zusatzMit(daten, e.eintrag_id).faellig_am, heute);
export const ueberfaelligSatz = (daten, e, heute = heuteTag()) => { const n = tageZuSpaet(daten, e, heute); const wer = werMacht(daten, e.eintrag_id); return T('zeichen', N(e)) + ', ' + (wer ? wer + ', ' : '') + (n === 1 ? T('seit-1-tag') : T('seit-n-tagen', n)); };

// ---------- Aufgaben nach Personen ----------

export const istMeine = (daten, e) => { const p = zusatzMit(daten, e.eintrag_id).person_id; const ich = ichPerson(daten); return !!ich && p === ich.person_id; };
// Überfälliges steht in jeder Gruppe oben, danach nach Frist
export function aufgabengruppen(daten, liste) {
  const wer = (e) => werMacht(daten, e.eintrag_id);
  return { meine: nachFrist(daten, liste.filter((e) => istMeine(daten, e))), andere: nachFrist(daten, liste.filter((e) => wer(e) && !istMeine(daten, e))), ohne: nachFrist(daten, liste.filter((e) => !wer(e))) };
}

// ---------- Etappe abschließen ----------

export function schliesseEtappe(daten, id, an = true, jetzt = zeitstempel()) {
  const z = zusatzMit(daten, id);
  if (!z.eintrag_id || !!z.abgenommen_am === an) return false;
  z.abgenommen_am = an ? jetzt : null;
  eintragMit(daten, id).geaendert_am = jetzt;
  daten.PROJEKT[0].geaendert_am = jetzt;
  return true;
}
