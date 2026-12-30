// Ideen übernehmen und erledigte Änderungen auflisten. Reine Logik.
import { ersetztVon } from './versuche.mjs';
import { T, jeSprache, sprache } from './sprache.mjs';
import { eintraegeVon, eintragMit, istErledigtAn, legeAb, neuerEintrag, setzeStatus, statusListe, statusMitName, zusatzMit } from './eintraege.mjs';
import { neueKennung, setzeText, textVon, zeitstempel } from './projekt.mjs';

export const STUFEN = { nutzen: ['niedrig', 'mittel', 'hoch'], aufwand: ['klein', 'mittel', 'hoch'] };
export const naechsteStufe = (feld, wert) => { const i = STUFEN[feld].indexOf(wert); return STUFEN[feld][i + 1] || null; };

export const kurzerTag = (zeit) => { const d = new Date(zeit); const [t, m] = [String(d.getDate()).padStart(2, '0'), String(d.getMonth() + 1).padStart(2, '0')]; return sprache() === 'en' ? t + '/' + m : t + '.' + m + '.'; };
export const tagMitJahr = (d) => { const k = kurzerTag(d); return k + (k.includes('/') ? '/' : '') + d.getFullYear(); };

export function verbinde(daten, von, nach, typ, jetzt = zeitstempel()) {
  daten.BEZIEHUNG.push({ von_id: von, nach_id: nach, typ, angelegt_am: jetzt });
}

export function kopiereAnhaenge(daten, anhaenge, von, nach, jetzt = zeitstempel()) {
  for (const a of daten.ANHANG.filter((x) => x.eintrag_id === von)) {
    const neu = { ...a, anhang_id: neueKennung(), eintrag_id: nach, baustein_id: null, ist_bild: false, angelegt_am: jetzt };
    daten.ANHANG.push(neu);
    if (anhaenge.has(a.anhang_id)) anhaenge.set(neu.anhang_id, anhaenge.get(a.anhang_id));
  }
}

// Kopiert Text, Links und Anhänge. Die Idee geht mit dem Status „Übernommen“ gleich ins Archiv.
export function uebernimmIdee(daten, anhaenge, id, art, jetzt = zeitstempel()) {
  const idee = eintragMit(daten, id);
  const text = textVon(daten, id);
  const neu = neuerEintrag(daten, art, idee.titel, { zusatz: art === 'aufgabe' ? {} : { klasse: 'wunsch', betrifft: ['anzeige'], soll: text || null } }, jetzt);
  if (art === 'aufgabe' && text) setzeText(daten, neu.eintrag_id, text, jetzt);
  kopiereAnhaenge(daten, anhaenge, id, neu.eintrag_id, jetzt);
  verbinde(daten, id, neu.eintrag_id, 'umgewandelt in', jetzt);
  const s = statusMitName(daten, 'idee', 'Übernommen') || statusListe(daten, 'idee').find((x) => x.ist_abschluss);
  if (s) setzeStatus(daten, id, s.status_id, jetzt);
  legeAb(daten, id, 'archiv', jetzt);
  return neu;
}

export const beziehungVon = (daten, id, typ) => daten.BEZIEHUNG.filter((b) => b.von_id === id && b.typ === typ).pop() || null;

// ---------- Änderungen ----------

export const KLASSEN = jeSprache(() => ({ fehler: T('fehler'), wunsch: T('wunsch'), umbau: T('umbau') }));
export const BETRIFFT = jeSprache(() => ({ anzeige: T('anzeige'), logik: T('logik'), datenmodell: T('datenmodell') }));
export const betrifftListe = (z) => Object.keys(BETRIFFT).filter((x) => [z.betrifft].flat().includes(x));
export const betrifftText = (z) => betrifftListe(z).map((x) => BETRIFFT[x]).join(', ');
// Schaltet einen Wert an oder aus. Die Reihenfolge ist immer dieselbe.
export const betrifftMit = (z, wert) => { const da = betrifftListe(z); return Object.keys(BETRIFFT).filter((x) => da.includes(x) !== (x === wert)); };

// Verworfene stehen nie darin, und auch keine, nach der der Test wieder nicht bestanden war. Archivierte bleiben dabei, sonst verlöre der Changelog beim Aufräumen seine Geschichte.
const erledigte = (daten) => [...eintraegeVon(daten, 'aenderung'), ...eintraegeVon(daten, 'aenderung', 'archiv')].filter((e) => istErledigtAn(daten, e) && !ersetztVon(daten, e.eintrag_id)).map((e) => ({ eintrag: e, aenderung: zusatzMit(daten, e.eintrag_id) }));
export const changelogZeile = (x) => ({ art: KLASSEN[x.aenderung.klasse] || T('aenderung'), text: x.eintrag.titel });

// Erledigte Änderungen je Version. versionen: neueste zuerst. Ohne Version steht am Anfang, was noch in keinem Paket war.
export function changelog(daten, versionen) {
  const alle = erledigte(daten);
  const zu = (id) => alle.filter((x) => (x.aenderung.version_id || null) === id).map(changelogZeile);
  const ohne = zu(null);
  return [...(ohne.length ? [{ version: null, zeilen: ohne }] : []), ...versionen.map((v) => ({ version: v, zeilen: zu(v.version_id) }))];
}
