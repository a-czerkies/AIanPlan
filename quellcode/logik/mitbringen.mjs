// Was die gebaute Anwendung mitbringt: die Wahl des Nutzers in den Vorgaben. Reine Logik.
// null = Projekt aus einer Version vor 0.25.0, dann gilt nichts davon. [] = nichts zusätzlich, „Immer dabei“ gilt trotzdem.
import { MITBRINGEN } from './datenmodell.mjs';
import { eintraegeVon } from './eintraege.mjs';
import { begonnen } from './plan.mjs';
import { istPm, rolleVon, vorgabenListe, zeitstempel } from './projekt.mjs';

// Gilt die Festlegung für dieses Projekt? Nur bei „Anwendung bauen“ mit KI und gefülltem Feld.
export const giltMitbringen = (daten) => { const p = daten.PROJEKT[0]; return !istPm(daten) && p.mit_ki !== false && Array.isArray(p.mitbringen); };
// Das Gewählte in fester Reihenfolge. Was die App nicht kennt, zählt nicht und kommt in keinen Prompt.
export const mitgebracht = (daten) => (giltMitbringen(daten) ? MITBRINGEN.filter((x) => daten.PROJEKT[0].mitbringen.includes(x)) : []);
// Was erst in der letzten Etappe entsteht
export const zumSchluss = (daten) => mitgebracht(daten).filter((x) => x !== 'zweisprachig');
// Ab hier steht die Wahl fest: Eine Etappe ist begonnen oder das Projekt als gebaut bestätigt.
export const bautSchon = (daten) => eintraegeVon(daten, 'etappe').some((e) => begonnen(daten, e.eintrag_id)) || !!daten.PROJEKT[0].abgenommen_am || (daten.PROJEKT[0].uebersprungene_schritte || []).includes('Bauen');
// Bei welchem Punkt die Karte steht: „Funktionen der Anwendung“, sonst der erste der Liste. Leer, wenn es sie nicht gibt.
export function punktMitbringen(daten) {
  if (!giltMitbringen(daten)) return null;
  const liste = vorgabenListe(daten);
  const x = liste.find((v) => rolleVon(v.vorgabe) === 'funktionen') || liste[0];
  return x ? x.eintrag.eintrag_id : null;
}
export function setzeMitbringen(daten, wert, an, jetzt = zeitstempel()) {
  if (!giltMitbringen(daten) || !MITBRINGEN.includes(wert) || bautSchon(daten)) return false;
  const p = daten.PROJEKT[0];
  if (p.mitbringen.includes(wert) === !!an) return false;
  p.mitbringen = MITBRINGEN.filter((x) => (x === wert ? an : p.mitbringen.includes(x)));
  p.geaendert_am = jetzt;
  return true;
}
