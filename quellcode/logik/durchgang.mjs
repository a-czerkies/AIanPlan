// Vorschläge und Fragen der KI: was offen ist, wo es steht und was eine Entscheidung bewirkt. Ohne Klick ändert sich kein Text.
import { eintraegeVon, eintragMit, statusMitName, statusName } from './eintraege.mjs';
import { entscheide, neuerWeg, wegeVon } from './plan.mjs';
import { ersetzeText, neueKennung, setzeGeprueft, setzeText, textBaustein, textVon, vorgabenListe, zeitstempel } from './projekt.mjs';
import { neuesteZuerst, offenesErgebnis, trageEin, vorschlagZu, waehleAbschnitt } from './pruefung.mjs';
import { merkeVerlauf } from './verlauf.mjs';
import { auswahlLesbar } from './lesbar.mjs';

const vorgabenZu = (daten, fid) => { const ids = new Set(daten.RUECKFRAGE_VORGABE.filter((z) => z.rueckfrage_id === fid).map((z) => z.vorgabe_id)); return { alle: ids.size, aktiv: vorgabenListe(daten).map((x) => x.eintrag.eintrag_id).filter((id) => ids.has(id)) }; };

// Fragen zu keinem Punkt stehen unter „Zum ganzen Projekt“, Fragen zum Plan im Reiter „Plan“.
export const GANZES = 'ganzes';
export const IM_PLAN = 'plan';
function orteVon(x) {
  if (x.art === 'vorschlag') return [x.punkt];
  if (x.art === 'entscheidung') return [GANZES];
  // Ein Widerspruch betrifft mehrere Punkte zugleich und steht deshalb beim ganzen Projekt.
  if (x.punkte.length) return x.frage.art === 'widerspruch' && x.punkte.length > 1 ? [GANZES] : [x.punkte[0]];
  return [x.frage.herkunft === 'plan' ? IM_PLAN : GANZES];
}

// Alles, was seit der letzten Antwort der KI entschieden ist oder noch ansteht, in der Reihenfolge der Punkte.
// stand: offen, spaeter oder fertig. orte: Kennungen der Punkte, GANZES oder IM_PLAN
export function durchgangsliste(daten) {
  const start = daten.PRUEFUNG.reduce((s, p) => ((p.eingespielt_am || '') > s ? p.eingespielt_am : s), '');
  const standVon = (zu, spaeter) => (zu ? (zu >= start ? 'fertig' : 'alt') : spaeter ? 'spaeter' : 'offen');
  const vorschlaege = [];
  const fragen = [];
  const punkte = vorgabenListe(daten).map((x) => x.eintrag.eintrag_id);
  for (const id of punkte) {
    const offen = offenesErgebnis(daten, id);
    if (offen) vorschlaege.push({ art: 'vorschlag', id, punkt: id, ergebnis: offen, stand: standVon(null, offen.verschoben_am) });
    // Schon Entschiedenes zählt einmal je Punkt, damit „Vorschlag 2 von 6“ stimmt.
    const zu = daten.PRUEFERGEBNIS.filter((e) => e.vorgabe_id === id && e.vorschlag && e !== offen).map((e) => ({ e, zu: e.abgelehnt_am || e.eingetragen_am })).filter((x) => x.zu && x.zu >= start && auswahlLesbar(x.e.auswahl)).sort((a, b) => neuesteZuerst(a.zu, b.zu))[0];
    if (zu && !offen) vorschlaege.push({ art: 'vorschlag', id, punkt: id, ergebnis: zu.e, stand: 'fertig' });
  }
  for (const f of daten.RUECKFRAGE) {
    const { alle, aktiv } = vorgabenZu(daten, f.rueckfrage_id);
    // Gehört die Frage nur zu Punkten, die nicht mehr gelten, ist sie hinfällig.
    if (alle && !aktiv.length) continue;
    // Abgehakt ohne Antwort stammt aus früheren Versionen und zählt hier nicht.
    const stand = standVon(f.erledigt_am, f.verschoben_am);
    if (stand === 'alt' || (stand === 'fertig' && !f.antwort)) continue;
    fragen.push({ art: 'frage', id: f.rueckfrage_id, punkt: f.art === 'widerspruch' ? null : aktiv[0] || null, punkte: aktiv, frage: f, stand });
  }
  const jePunkt = punkte.flatMap((id) => [...vorschlaege.filter((x) => x.punkt === id), ...fragen.filter((x) => x.punkt === id && x.frage.art !== 'später')]);
  const spaetere = punkte.flatMap((id) => fragen.filter((x) => x.punkt === id && x.frage.art === 'später'));
  const ganzes = fragen.filter((x) => !x.punkt).sort((a, b) => (a.frage.art === 'später') - (b.frage.art === 'später'));
  const alte = eintraegeVon(daten, 'entscheidung').filter((e) => statusName(daten, e) === 'Offen').map((e) => ({ art: 'entscheidung', id: e.eintrag_id, punkt: null, eintrag: e, stand: (daten.ENTSCHEIDUNG.find((z) => z.eintrag_id === e.eintrag_id) || {}).verschoben_am ? 'spaeter' : 'offen' }));
  return [...jePunkt, ...spaetere, ...ganzes, ...alte].map((x) => ({ ...x, orte: orteVon(x) }));
}

// Was an einer Stelle noch zu entscheiden ist, Verschobenes zuletzt
export const offenesAn = (daten, ort, liste = durchgangsliste(daten)) => { const da = liste.filter((x) => x.orte.includes(ort)); return [...da.filter((x) => x.stand === 'offen'), ...da.filter((x) => x.stand === 'spaeter')]; };
// Ein abgelehnter Vorschlag bleibt sichtbar und lässt sich noch nehmen, bis die Prüfrunde fertig ist. zuletzt: der Punkt, an dem eben entschieden wurde
export function abgelehnterVorschlag(daten, id, zuletzt = null) {
  const liste = durchgangsliste(daten);
  const x = liste.find((y) => y.art === 'vorschlag' && y.id === id && y.stand === 'fertig');
  if (!x || x.ergebnis.auswahl.wahl.includes('neu')) return null;
  return id === zuletzt || liste.some((y) => y.stand === 'offen' && !y.orte.includes(IM_PLAN)) ? x : null;
}
// Holt ihn für eine neue Entscheidung zurück. Der alte Eintrag im Verlauf gilt damit als ersetzt.
export function oeffneVorschlagWieder(daten, id) {
  const x = durchgangsliste(daten).find((y) => y.art === 'vorschlag' && y.id === id && y.stand === 'fertig');
  if (!x) return false;
  Object.assign(x.ergebnis, { eingetragen_am: null, abgelehnt_am: null, auswahl: null });
  const alt = daten.VERLAUF.findLast((v) => v.eintrag_id === id && v.art === 'Entschieden' && v.titel.startsWith('Vorschlag zu '));
  if (alt) alt.art = 'Ersetzt';
  return true;
}

export const antwortDa = (daten) => daten.PRUEFUNG.some((p) => p.eingespielt_am);

// Der nächste Punkt mit etwas Offenem nach diesem, sonst einer davor, zuletzt „Zum ganzen Projekt“
export function naechsterOffener(daten, ort, nurDanach = false) {
  const liste = durchgangsliste(daten).filter((x) => x.stand === 'offen');
  const reihe = [...vorgabenListe(daten).map((x) => x.eintrag.eintrag_id), GANZES];
  const i = reihe.indexOf(ort);
  return [...reihe.slice(i + 1), ...(nurDanach ? [] : reihe.slice(0, Math.max(i, 0)))].find((o) => liste.some((x) => x.orte.includes(o))) || null;
}

// wunsch: Punkt oder Frage, die zuerst drankommen soll
export function durchgangsstand(daten, wunsch = null) {
  const liste = durchgangsliste(daten);
  const zahl = (s) => liste.filter((x) => x.stand === s).length;
  const offene = liste.filter((x) => x.stand === 'offen');
  const jetzt = (wunsch && offene.find((x) => x.id === wunsch || x.punkt === wunsch)) || offene[0] || null;
  return { liste, jetzt, nr: jetzt ? zahl('fertig') + zahl('spaeter') + 1 : 0, von: liste.length, offen: zahl('offen'), spaeter: zahl('spaeter'), fertig: zahl('fertig') };
}

// Was der Durchgang ergeben hat
export function durchgangsergebnis(daten) {
  const { liste } = durchgangsstand(daten);
  const fertig = liste.filter((x) => x.stand === 'fertig');
  const v = fertig.filter((x) => x.art === 'vorschlag');
  const genommen = v.filter((x) => !x.ergebnis.abgelehnt_am && x.ergebnis.auswahl.wahl.includes('neu')).length;
  return { genommen, behalten: v.length - genommen, beantwortet: fertig.length - v.length, verschoben: liste.filter((x) => x.stand === 'spaeter').length, ohne: vorgabenListe(daten).length - new Set(liste.filter((x) => x.art === 'vorschlag').map((x) => x.punkt)).size };
}

// ---------- Vorschläge ----------

const punktname = (daten, id) => '„' + eintragMit(daten, id).titel + '“';

// Der Vorschlag, wie er in den Text käme. Antworten, die der Nutzer erst danach gegeben hat, kennt die KI nicht. Sie bleiben im Text.
export function vorschlagstext(daten, e) {
  const id = e.vorgabe_id;
  const seit = (daten.PRUEFUNG.find((p) => p.pruefung_id === e.pruefung_id) || {}).eingespielt_am || '';
  const text = textVon(daten, id);
  return daten.RUECKFRAGE.filter((f) => f.erledigt_am && f.antwort && f.erledigt_am >= seit && f.art !== 'widerspruch' && vorgabenZu(daten, f.rueckfrage_id).aktiv[0] === id && zeilenplatz(text, f.antwort) >= 0).reduce((t, f) => haengeAn(t, f.antwort), e.vorschlag);
}

// was: nehmen, ergaenzen, behalten oder passtnicht
export function entscheideVorschlag(daten, id, was, jetzt = zeitstempel()) {
  const v = vorschlagZu(daten, id);
  if (!v) return false;
  const e = v.ergebnis;
  const uebersprungen = e.ki_status === 'vorgeschlagen';
  const merke = (titel, satz, mehr) => merkeVerlauf(daten, 'Entschieden', titel, { eintrag_id: id, text: satz, grund: mehr || null }, jetzt);
  e.verschoben_am = null;
  if (was === 'passtnicht') {
    Object.assign(e, { abgelehnt_am: jetzt, auswahl: { basis: v.heute, wahl: ['alt'] } });
    daten.PROJEKT[0].geaendert_am = jetzt;
    merke('Vorschlag zu ' + punktname(daten, id) + ' passt nicht', 'Beim Bauen nimmt die KI die einfachste passende Lösung und meldet sie.');
    return true;
  }
  // Der eigene Text bleibt Wort für Wort, der Vorschlag kommt darunter. Listen und weitere Texte bleiben, wie sie sind.
  if (was === 'ergaenzen') {
    const b = textBaustein(daten, id);
    setzeText(daten, id, haengeAn(b && typeof b.inhalt === 'string' ? b.inhalt : '', e.vorschlag), jetzt);
    Object.assign(e, { eingetragen_am: jetzt, auswahl: { basis: v.heute, wahl: ['neu'] } });
    setzeGeprueft(daten, id, 'KI-Vorschlag', jetzt);
    merke('Vorschlag zu ' + punktname(daten, id) + ' ergänzt', null);
    return true;
  }
  waehleAbschnitt(daten, id, null, was === 'nehmen' ? 'neu' : 'alt', jetzt);
  // Unterscheidet sich kein Abschnitt, gilt die Wahl trotzdem als getroffen.
  if (!e.auswahl.wahl.some(Boolean)) e.auswahl.wahl = [was === 'nehmen' ? 'neu' : 'alt'];
  const alt = textVon(daten, id).trim();
  if (was === 'nehmen') {
    ersetzeText(daten, id, vorschlagstext(daten, e), jetzt);
  }
  e.eingetragen_am = jetzt;
  if (!uebersprungen || was === 'nehmen') setzeGeprueft(daten, id, was === 'nehmen' ? 'KI-Vorschlag' : 'du', jetzt);
  merke('Vorschlag zu ' + punktname(daten, id) + (was === 'nehmen' ? ' genommen' : ' abgelehnt'), was === 'nehmen' ? (alt && alt !== textVon(daten, id).trim() ? 'Vorher: ' + alt : null) : 'Dein Text bleibt.');
  return true;
}

// ---------- Fragen ----------

// Verglichen werden nur ganze Zeilen. Sonst träfe „Ja“ auch „Januar“ und „80“ auch „180“.
const zeilenplatz = (text, satz) => { const [t, s] = [text.split('\n').map((z) => z.trim()), satz.split('\n').map((z) => z.trim())]; for (let i = t.length - s.length; i >= 0; i--) if (s.every((z, k) => z === t[i + k])) return i; return -1; };
function haengeAn(text, satz, bisher = null) {
  const zeilen = text.split('\n');
  const da = zeilenplatz(text, satz) >= 0;
  const i = bisher ? zeilenplatz(text, bisher.trim()) : -1;
  if (i >= 0 && bisher.trim() !== satz) { zeilen.splice(i, bisher.trim().split('\n').length, ...(da ? [] : satz.split('\n'))); return zeilen.join('\n'); }
  return da ? text : text.trim() ? text.trimEnd() + '\n' + satz : satz;
}

// Trägt den Satz in den Text des Punkts ein und erledigt die Frage im selben Schritt.
export function beantworte(daten, fid, antwort, art, jetzt = zeitstempel()) {
  const f = daten.RUECKFRAGE.find((x) => x.rueckfrage_id === fid);
  const satz = String(antwort || '').trim();
  if (!f || f.erledigt_am || !satz) return null;
  const { aktiv } = vorgabenZu(daten, fid);
  // Ein Widerspruch betrifft mehrere Punkte. Die Antwort steht im Projektverlauf und geht mit ins Paket, kein Text ändert sich still.
  // Eine offene Frage aus den Unterlagen steht nur bei „Noch offen“, damit man sie dort beantworten kann. Ihr Text gehört nicht dorthin.
  const punkt = f.art === 'widerspruch' || f.herkunft === 'unterlagen' ? null : aktiv[0] || null;
  if (punkt) {
    const b = textBaustein(daten, punkt);
    const alt = b && typeof b.inhalt === 'string' ? b.inhalt : '';
    // Eine frühere Antwort auf dieselbe Frage wird ersetzt, wenn sie noch als eigene Zeile dasteht.
    const neu = haengeAn(alt, satz, f.antwort);
    // Die Antwort kommt vom Nutzer selbst. Ein schon geprüfter Punkt bleibt deshalb geprüft.
    const von = (daten.VORGABE.find((v) => v.eintrag_id === punkt) || {}).geprueft_von;
    if (neu !== alt) { setzeText(daten, punkt, neu, jetzt); if (von) setzeGeprueft(daten, punkt, von, jetzt); }
  }
  Object.assign(f, { antwort: satz, antwort_art: art, erledigt_am: jetzt, verschoben_am: null });
  daten.PROJEKT[0].geaendert_am = jetzt;
  merkeVerlauf(daten, 'Entschieden', f.text, { eintrag_id: punkt, rueckfrage_id: fid, text: satz + (art === 'empfehlung' ? ' (Empfehlung der KI, von dir übernommen)' : '') }, jetzt);
  return { punkt };
}

// Die alte Antwort bleibt als „Ersetzt“ im Verlauf. In der Frage steht sie weiter als bisherige Antwort.
export function oeffneFrageWieder(daten, fid, jetzt = zeitstempel()) {
  const f = daten.RUECKFRAGE.find((x) => x.rueckfrage_id === fid);
  if (!f || !f.erledigt_am) return false;
  for (const v of daten.VERLAUF) if (v.rueckfrage_id === fid && v.art === 'Entschieden') v.art = 'Ersetzt';
  Object.assign(f, { erledigt_am: null, verschoben_am: null });
  daten.PROJEKT[0].geaendert_am = jetzt;
  return true;
}

// Eine Entscheidung aus einer früheren Version kommt als neue Frage in den Durchgang. Sie selbst bleibt als „Ersetzt“ stehen.
export function oeffneEntscheidungWieder(daten, id, jetzt = zeitstempel()) {
  const e = eintragMit(daten, id);
  if (!e || statusName(daten, e) !== 'Entschieden') return false;
  const weg = wegeVon(daten, id).find((w) => w.gewaehlt);
  e.status_id = statusMitName(daten, 'entscheidung', 'Ersetzt').status_id;
  e.geaendert_am = jetzt;
  daten.RUECKFRAGE.push({ rueckfrage_id: neueKennung(), pruefung_id: null, text: e.titel, art: 'wichtig', herkunft: 'plan', empfehlung: null, empfehlung_grund: null, wege: null, nur_nutzer: null, antwort: weg ? weg.text : null, antwort_art: null, verschoben_am: null, erledigt_am: null });
  daten.PROJEKT[0].geaendert_am = jetzt;
  return true;
}

// Weitere Möglichkeiten zu einer wieder geöffneten Frage
export const andereWege = (daten, f) => (f.herkunft !== 'plan' || !f.antwort ? [] : [...new Set(daten.EINTRAG.filter((e) => e.art === 'entscheidung' && e.titel === f.text).flatMap((e) => wegeVon(daten, e.eintrag_id)).map((w) => w.text))].filter((x) => x !== f.antwort));

// Alte offene Entscheidung: Die Antwort steht dort, wo die Frage steht.
export function beantworteEntscheidung(daten, id, antwort, jetzt = zeitstempel()) {
  const e = eintragMit(daten, id);
  const satz = String(antwort || '').trim();
  if (!e || !satz || statusName(daten, e) !== 'Offen') return false;
  daten.ENTSCHEIDUNG.find((z) => z.eintrag_id === id).verschoben_am = null;
  return entscheide(daten, id, neuerWeg(daten, id, satz, false, jetzt).weg_id, jetzt);
}

// ---------- Später entscheiden ----------

export function verschiebe(daten, x, jetzt = zeitstempel()) {
  const z = x.art === 'vorschlag' ? x.ergebnis : x.art === 'frage' ? x.frage : daten.ENTSCHEIDUNG.find((y) => y.eintrag_id === x.id);
  z.verschoben_am = jetzt;
  daten.PROJEKT[0].geaendert_am = jetzt;
}

// id: nur dieses eine, sonst alles
export function holeVerschobenes(daten, jetzt = zeitstempel(), id = null) {
  const liste = durchgangsliste(daten).filter((x) => x.stand === 'spaeter' && (!id || x.id === id));
  for (const x of liste) (x.art === 'vorschlag' ? x.ergebnis : x.art === 'frage' ? x.frage : daten.ENTSCHEIDUNG.find((y) => y.eintrag_id === x.id)).verschoben_am = null;
  if (liste.length) daten.PROJEKT[0].geaendert_am = jetzt;
  return liste.length;
}
