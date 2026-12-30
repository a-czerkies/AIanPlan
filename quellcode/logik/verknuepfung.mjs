// Verknüpfungen in beide Richtungen: Test mit Änderung oder Aufgabe, Idee mit ihrem Ergebnis, dazu der Ist-Zustand eines Tests. Reine Logik.
import { eintraegeVon, eintragMit, kannTestsTragen, legeAb, neuerEintrag, partnerVon, setzeStatus, statusMitName, statusName, zusatzMit } from './eintraege.mjs';
import { beziehungVon } from './ideen.mjs';
import { aenderungAusTest, aenderungZuTest, ergebnisVon, sollVon, verlaufVon } from './plan.mjs';
import { istPm, zeitstempel } from './projekt.mjs';
import { istBehoben } from './versuche.mjs';

const merkeAenderung = (daten, id, jetzt) => { const e = eintragMit(daten, id); if (e) e.geaendert_am = jetzt; daten.PROJEKT[0].geaendert_am = jetzt; };

// ---------- Test und Änderung oder Aufgabe ----------

// Ein Test hat höchstens eine Verknüpfung. Sie bleibt auch bestehen, wenn die andere Seite im Archiv oder Papierkorb liegt.
export const verknuepftMit = (daten, testId) => eintragMit(daten, zusatzMit(daten, testId).traeger_id);

export function verknuepfeTest(daten, testId, zielId, jetzt = zeitstempel()) {
  const [t, ziel] = [eintragMit(daten, testId), eintragMit(daten, zielId)];
  if (!t || t.art !== 'test' || !kannTestsTragen(ziel) || verknuepftMit(daten, testId)) return false;
  zusatzMit(daten, testId).traeger_id = zielId;
  merkeAenderung(daten, testId, jetzt);
  return true;
}

// Ohne Etappe hätte der Test nach dem Lösen keinen Platz mehr. Dann muss vorher eine gewählt werden. Bei „Projektmanagement“ steht er in seiner Gruppe.
export const brauchtEtappe = (daten, testId) => { if (istPm(daten)) return false; const e = eintragMit(daten, zusatzMit(daten, testId).etappe_id); return !e || e.ablage !== 'aktiv'; };

// Trennt nur die Verbindung. Test, Änderung und Aufgabe bleiben, wie sie sind.
export function loeseTest(daten, testId, etappeId = null, jetzt = zeitstempel()) {
  const z = zusatzMit(daten, testId);
  const traeger = verknuepftMit(daten, testId);
  if (!traeger || (brauchtEtappe(daten, testId) && !eintragMit(daten, etappeId))) return false;
  const p = partnerVon(daten, traeger.eintrag_id);
  const seiten = [traeger.eintrag_id, p && p.eintrag_id];
  if (etappeId) z.etappe_id = etappeId;
  z.traeger_id = null;
  daten.BEZIEHUNG = daten.BEZIEHUNG.filter((b) => !(b.typ === 'gemeldet als' && b.von_id === testId && seiten.includes(b.nach_id)));
  merkeAenderung(daten, testId, jetzt);
  return true;
}

export const freieTests = (daten) => eintraegeVon(daten, 'test').filter((t) => !verknuepftMit(daten, t.eintrag_id));

// Legt eine Änderung oder Aufgabe an und verknüpft sie gleich. Aus einem nicht bestandenen Test kommt alles mit, was schon bekannt ist.
export function neuesZuTest(daten, testId, art, titel, jetzt = zeitstempel()) {
  if (verknuepftMit(daten, testId)) return null;
  const t = eintragMit(daten, testId);
  const name = String(titel || '').trim() || t.titel;
  if (art === 'aenderung' && ergebnisVon(daten, testId) === 'nicht' && !aenderungZuTest(daten, testId)) {
    const e = aenderungAusTest(daten, testId, jetzt);
    e.titel = name.replace(/\s+/g, ' ');
    return e;
  }
  const etappe = eintragMit(daten, zusatzMit(daten, testId).etappe_id);
  const dazu = art === 'aenderung' ? { klasse: 'fehler', betrifft: ['logik'], soll: sollVon(daten, testId) || null, schritte: zusatzMit(daten, testId).vorgehen || null, ...(etappe && etappe.ablage !== 'papierkorb' ? { etappe_id: etappe.eintrag_id, etappe_seit: jetzt } : {}) } : {};
  const e = neuerEintrag(daten, art, name, { zusatz: dazu }, jetzt);
  verknuepfeTest(daten, testId, e.eintrag_id, jetzt);
  return e;
}

// ---------- Ist-Zustand ----------

// Gibt es nur, solange das letzte Ergebnis „Nicht bestanden“ ist. Er gehört zu genau diesem Durchlauf.
export function istErgebnis(daten, testId) {
  const letztes = verlaufVon(daten, testId).filter((x) => x.ergebnis).pop();
  return letztes && letztes.ergebnis === 'nicht' ? letztes : null;
}
// Ändern lässt sich nur die Begründung des letzten Versuchs, solange nichts darauf folgte.
export function offenesIst(daten, testId) { const x = istErgebnis(daten, testId); return x && x === verlaufVon(daten, testId).at(-1) && !istBehoben(daten, testId) ? x : null; }
// Was die KI gemeldet hat, bleibt stehen. Schreibt der Nutzer etwas dazu, ist es sein eigener Versuch.
export const istAenderbar = (daten, testId) => { const x = offenesIst(daten, testId); return !!x && x.gemeldet_von !== 'KI'; };
export function setzeIst(daten, testId, text, jetzt = zeitstempel()) {
  const x = istErgebnis(daten, testId);
  const neu = String(text).trim() ? String(text) : null;
  if (!x || (x.notiz || null) === neu) return false;
  x.notiz = neu;
  merkeAenderung(daten, testId, jetzt);
  return true;
}

// ---------- Idee und Ergebnis ----------

export const ergebnisDerIdee = (daten, ideeId) => { const b = beziehungVon(daten, ideeId, 'umgewandelt in'); return b ? eintragMit(daten, b.nach_id) : null; };
export function ideeVon(daten, id) {
  const b = daten.BEZIEHUNG.filter((x) => x.typ === 'umgewandelt in' && x.nach_id === id).pop();
  return b ? eintragMit(daten, b.von_id) : null;
}
// Gehört das Gelöschte oder Verworfene zu einer übernommenen Idee? Dann fragt die App, ob sie wieder zu den offenen soll.
export function ruhendeIdee(daten, id) {
  const e = ideeVon(daten, id);
  return e && e.ablage !== 'papierkorb' && statusName(daten, e) === 'Übernommen' && (ergebnisDerIdee(daten, e.eintrag_id) || {}).eintrag_id === id ? e : null;
}
export function oeffneIdeeWieder(daten, id, jetzt = zeitstempel()) {
  legeAb(daten, id, 'aktiv', jetzt);
  const s = statusMitName(daten, 'idee', 'Neu');
  if (s) setzeStatus(daten, id, s.status_id, jetzt);
  return !!s;
}
