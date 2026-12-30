// Der Satz aus der Unterlage, den die KI zu einer Angabe abgeschrieben hat. Er steht nur im gespeicherten Vorschlag und geht nie wieder an eine KI. Reine Logik.
import { unterlagenDer, vorschlagLesbar } from './lesbar.mjs';

// Die Unterlagen zu einem Vorschlag oder zu einer Angabe darin
export function unterlagenVon(daten, v, quellen = null) {
  const abgleich = daten.ABGLEICH.find((a) => a.abgleich_id === v.abgleich_id) || {};
  const welche = quellen || (v.inhalt || {}).quellen || [];
  return unterlagenDer(abgleich).filter((u) => welche.includes(u.kennung));
}
const juengster = (daten, passt) => daten.VORSCHLAG.filter((v) => v.entscheidung === 'übernommen' && vorschlagLesbar(v) && passt(v)).sort((a, b) => (String(a.entschieden_am) < String(b.entschieden_am) ? 1 : -1))[0];
const satzIn = (v) => { const i = (v && v.inhalt) || {}; return i.satz || ''; };

// Neben der Quelle eines Eintrags. Gilt inzwischen eine andere Quelle, passt der alte Satz nicht mehr.
export const satzVonEintrag = (daten, e) => satzIn(juengster(daten, (v) => v.fundstelle === e.fundstelle && (v.ergebnis_id === e.eintrag_id || (v.inhalt || {}).id === e.eintrag_id)));
// Neben der Quelle einer Entscheidung im Projektverlauf
export function satzVonEntscheidung(daten, z) {
  const v = juengster(daten, (x) => (x.art === 'entscheidung' || (x.art === 'widerspruch' && !(x.inhalt || {}).ziel)) && x.titel === z.titel);
  if (!v) return '';
  if (v.art === 'entscheidung') return v.fundstelle === z.fundstelle ? satzIn(v) : '';
  const gewaehlt = (v.inhalt.angaben || []).find((a) => a.text === v.inhalt.antwort);
  return (gewaehlt && gewaehlt.satz) || '';
}
