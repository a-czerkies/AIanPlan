// Änderung und Aufgabe als Paar: anlegen, Status gemeinsam führen, zurückholen. Reine Logik.
// Priorität und Fälligkeit hält setzeFeld in eintraege.mjs gleich.
import { PAAR, eintragMit, istAbgeschlossen, istErledigtAn, istVerworfen, legeAb, legePruefungenAb, neuerEintrag, partnerVon, rundeGilt, setzeStatus, statusListe, statusMitName, testsAmPaar, zusatzMit } from './eintraege.mjs';
import { verbinde } from './ideen.mjs';
import { textVon, zeitstempel } from './projekt.mjs';
import { ausgegebenIn } from './lesbar.mjs';

export const QUELLE_AENDERUNG = 'Aus Änderung';
const gemeinsames = (z) => ({ prioritaet: z.prioritaet || null, faellig_am: z.faellig_am || null });

const offenerStatus = (daten, art) => statusMitName(daten, art, art === 'aenderung' ? 'In Arbeit' : 'Offen') || statusListe(daten, art).find((s) => !s.ist_abschluss);
const fertigerStatus = (daten, art) => statusMitName(daten, art, 'Erledigt') || statusListe(daten, art).find((s) => s.ist_abschluss && s.name !== 'Verworfen');
const stelle = (daten, e, s, jetzt) => !!s && setzeStatus(daten, e.eintrag_id, s.status_id, jetzt);

// Gibt es schon eine Aufgabe, auch eine abgelegte, entsteht keine zweite.
export function legeAufgabeAn(daten, aenderungId, jetzt = zeitstempel()) {
  if (partnerVon(daten, aenderungId)) return null;
  const neu = neuerEintrag(daten, 'aufgabe', eintragMit(daten, aenderungId).titel, { status: 'Offen', zusatz: { quelle: QUELLE_AENDERUNG, ...gemeinsames(zusatzMit(daten, aenderungId)) } }, jetzt);
  verbinde(daten, aenderungId, neu.eintrag_id, PAAR, jetzt);
  return neu;
}

// Notiz und Dateien bleiben an der Aufgabe. Die Notiz ist nur der Vorschlag für „Soll“.
// angaben: { titel, zusatz } statt Titel und Notiz der Aufgabe, zum Beispiel aus einem Test
export function legeAenderungAn(daten, aufgabeId, angaben = null, jetzt = zeitstempel()) {
  if (partnerVon(daten, aufgabeId)) return null;
  const e = eintragMit(daten, aufgabeId);
  const { titel, zusatz } = angaben || { titel: e.titel, zusatz: { klasse: 'wunsch', betrifft: [], soll: textVon(daten, aufgabeId) || null } };
  const neu = neuerEintrag(daten, 'aenderung', titel, { status: 'In Arbeit', zusatz: { ...zusatz, ...gemeinsames(zusatzMit(daten, aufgabeId)) } }, jetzt);
  verbinde(daten, neu.eintrag_id, aufgabeId, PAAR, jetzt);
  // Mit einer Änderung in Arbeit kann die Aufgabe nicht erledigt sein.
  if (istAbgeschlossen(daten, e)) stelle(daten, e, offenerStatus(daten, 'aufgabe'), jetzt);
  return neu;
}

// Ist die Änderung noch bei der KI, wartet die Prüfung dazu wieder auf deren Meldung.
function wartetWieder(daten, kennung) {
  // Ausgegeben wird immer die Änderung, auch wenn die Aufgabe dazu wieder geöffnet wurde.
  const p = partnerVon(daten, kennung); const id = p && p.art === 'aenderung' ? p.eintrag_id : kennung;
  if (!(daten.RUNDE || []).some((r) => r.art === 'etappe' && rundeGilt(daten, r) && !r.eingespielt_am && ausgegebenIn(r).some((x) => x.id === id))) return;
  testsAmPaar(daten, id).filter((t) => !daten.TESTERGEBNIS.some((x) => x.test_id === t.eintrag_id && x.ergebnis)).forEach((t) => { zusatzMit(daten, t.eintrag_id).wartet_auf_ki = true; });
}

// Setzt den Status und führt die verknüpfte Seite nach. Was dort geschah: zurückgeholt, geöffnet, erledigt, archiviert oder leer.
// Eine abgelegte Seite bleibt, wie sie ist. Nur „In Arbeit“ holt eine vorhandene Aufgabe immer zurück, legt aber keine an, das Wiederöffnen einer verworfenen Änderung holt sie aus dem Archiv,
// und das Wiederöffnen einer erledigten Seite holt die erledigte andere aus dem Archiv. Dorthin gehen erledigte Änderungen von selbst.
// vomTeil: Das Teilprojekt hat den Wechsel gemeldet, siehe setzeStatus.
export function wechsleStatus(daten, id, statusId, jetzt = zeitstempel(), vomTeil = false) {
  const e = eintragMit(daten, id);
  if (!e) return null;
  const [warZu, warVerworfen] = [istAbgeschlossen(daten, e), istVerworfen(daten, e)];
  if (!setzeStatus(daten, id, statusId, jetzt, vomTeil)) return null;
  if (istVerworfen(daten, e)) legePruefungenAb(daten, id, jetzt);
  const zu = istAbgeschlossen(daten, e);
  // Von Hand erledigt: Auf eine Meldung der KI wartet die Prüfung dazu nicht mehr.
  if (zu && e.art === 'aenderung') testsAmPaar(daten, id).forEach((t) => { zusatzMit(daten, t.eintrag_id).wartet_auf_ki = false; });
  if (!zu && warZu) wartetWieder(daten, id);
  // Wer eine archivierte Seite wieder öffnet, will sie auch wieder sehen.
  if (!zu && warZu && e.ablage === 'archiv' && ['aenderung', 'aufgabe'].includes(e.art)) legeAb(daten, id, 'aktiv', jetzt);
  const p = partnerVon(daten, id);
  const aktiv = !!p && p.ablage === 'aktiv';
  const ergebnis = (was, partner = p) => ({ was, partner });
  const hole = () => {
    const lag = legeAb(daten, p.eintrag_id, 'aktiv', jetzt);
    const auf = istAbgeschlossen(daten, p) && stelle(daten, p, offenerStatus(daten, p.art), jetzt);
    return ergebnis(lag ? 'zurückgeholt' : auf ? 'geöffnet' : '');
  };
  if (e.art === 'aenderung') {
    if (istVerworfen(daten, e)) return ergebnis(aktiv && legeAb(daten, p.eintrag_id, 'archiv', jetzt) ? 'archiviert' : '');
    // Eine erledigte Aufgabe bleibt erledigt, solange die Änderung selbst nie fertig war.
    if (statusMitName(daten, 'aenderung', 'In Arbeit') && statusId === statusMitName(daten, 'aenderung', 'In Arbeit').status_id) return p && (warZu || !istErledigtAn(daten, p)) ? hole() : ergebnis('');
    if (!zu && warVerworfen && p && p.ablage === 'archiv') return hole();
  }
  if (e.art !== 'aenderung' && e.art !== 'aufgabe') return ergebnis('');
  if (p && p.ablage === 'archiv' && !zu && warZu && istErledigtAn(daten, p)) return hole();
  if (!aktiv || istVerworfen(daten, p)) return ergebnis('');
  // Eine erledigte Aufgabe erledigt die Änderung nicht. Die ist erst fertig, wenn sie umgesetzt und getestet ist.
  if (zu && e.art === 'aufgabe') return ergebnis('');
  if (zu && !istAbgeschlossen(daten, p)) return ergebnis(stelle(daten, p, fertigerStatus(daten, p.art), jetzt) ? 'erledigt' : '');
  if (!zu && warZu && istAbgeschlossen(daten, p)) return ergebnis(stelle(daten, p, offenerStatus(daten, p.art), jetzt) ? 'geöffnet' : '');
  return ergebnis('');
}

// Nach einem nicht bestandenen Test. Ohne aktive Aufgabe geht eine Änderung auf „Offen“.
export function oeffnePaarWieder(daten, id, jetzt = zeitstempel()) {
  const e = eintragMit(daten, id);
  const p = partnerVon(daten, id);
  const s = p && p.ablage === 'aktiv' ? offenerStatus(daten, e.art) : statusMitName(daten, e.art, 'Offen') || offenerStatus(daten, e.art);
  return s ? wechsleStatus(daten, id, s.status_id, jetzt) : null;
}

// Beim Status zählt die Seite, die aktiv geblieben ist. „Verworfen“ auf einer der beiden Seiten bleibt davon unberührt.
export function holeZurueck(daten, id, jetzt = zeitstempel()) {
  if (!legeAb(daten, id, 'aktiv', jetzt)) return false;
  const e = eintragMit(daten, id);
  if (!istAbgeschlossen(daten, e)) wartetWieder(daten, id);
  const p = partnerVon(daten, id);
  if (!p || p.ablage !== 'aktiv' || istVerworfen(daten, e) || istVerworfen(daten, p)) return true;
  // Aufgabe erledigt, Änderung noch offen: So darf es bleiben.
  const [aufgabe, aenderung] = e.art === 'aufgabe' ? [e, p] : [p, e];
  if (istAbgeschlossen(daten, aufgabe) && !istAbgeschlossen(daten, aenderung)) return true;
  if (istAbgeschlossen(daten, p) !== istAbgeschlossen(daten, e)) stelle(daten, e, (istErledigtAn(daten, p) ? fertigerStatus : offenerStatus)(daten, e.art), jetzt);
  return true;
}

// Alles mit diesem Status bekommt den Ersatz, und die verknüpfte Seite zieht mit.
export function ersetzeStatus(daten, statusId, ersatzId, jetzt = zeitstempel()) {
  daten.EINTRAG.filter((e) => e.status_id === statusId && e.ablage === 'aktiv').forEach((e) => wechsleStatus(daten, e.eintrag_id, ersatzId, jetzt));
}
