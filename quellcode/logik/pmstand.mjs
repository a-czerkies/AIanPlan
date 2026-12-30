// Der heutige Stand eines Projekts bei „Projektmanagement“ als Text für die KI, jeder Eintrag mit einer Kennung, die nur für diese Ausgabe gilt. Reine Logik.
// Ohne Notizen, Links, Anhänge, Teilnehmer, Archiv und Papierkorb.
import { N, ST, T, sprache, alsTyp } from './sprache.mjs';
import { eintraegeVon, eintragMit, istAbgeschlossen, statusName, zusatzMit } from './eintraege.mjs';
import { ergebnisVon, etappenVon } from './plan.mjs';
import { heuteTag } from './heute.mjs';
import { werMacht, personenListe } from './personen.mjs';
import { textVon, vorgabenListe } from './projekt.mjs';
import { istTagwert, nachZeit, terminStand } from './termine.mjs';
import { istZu, nachFrist } from './pmplan.mjs';

export const KENNBUCHSTABE = { V: 'vorgabe', E: 'etappe', T: 'termin', A: 'aufgabe', N: 'entscheidung', C: 'aenderung', P: 'test', I: 'idee', F: 'frage' };
// Ein Tag so, wie ihn die Vorlage verlangt
export const tagFuerKi = (tag) => (!istTagwert(tag) ? T('kein-datum') : sprache() === 'en' ? tag : tag.split('-').reverse().join('.'));
const ohneStrich = (x) => String(x ?? '').replace(/\s*\|\s*/g, ' / ').replace(/\s+/g, ' ').trim();

// Alle Angaben eines Eintrags mit ihren Feldnamen aus pmformat.mjs. Tage stehen als JJJJ-MM-TT, Leeres ist null.
// Zu einem geklärten Widerspruch gehört die Antwort, sonst steht dort nur die Frage.
export const antwortVon = (v) => (v.selbst ? String(v.text || '').split('\n')[0].trim() || null : v.text);
export function pmWerte(daten, art, id) {
  if (art === 'frage') { const f = daten.RUECKFRAGE.find((x) => x.rueckfrage_id === id); return f ? { titel: f.text, antwort: f.erledigt_am ? f.antwort : null } : null; }
  if (art === 'entscheidung') { const v = daten.VERLAUF.find((x) => x.verlauf_id === id); return v ? { titel: v.titel, inhalt: antwortVon(v), von: v.wer || null, am: v.zeit ? heuteTag(new Date(v.zeit)) : null, grund: v.grund || null } : null; }
  const e = eintragMit(daten, id);
  if (!e || e.art !== art) return null;
  const z = zusatzMit(daten, id);
  const etappe = z.etappe_id && eintragMit(daten, z.etappe_id) ? N(eintragMit(daten, z.etappe_id)) : null;
  if (art === 'vorgabe') return { titel: N(e), inhalt: textVon(daten, id) || null };
  if (art === 'etappe') return { titel: e.titel, von: z.von_am || null, bis: z.bis_am || null, inhalt: z.inhalt || null, fertig_wenn: z.fertig_wenn || null, status: z.abgenommen_am ? 'zu' : 'offen' };
  if (art === 'termin') return { titel: e.titel, datum: z.datum || null, uhrzeit: z.uhrzeit || null, ort: z.ort || null, etappe, status: z.ergebnisse_am ? 'zu' : 'offen' };
  if (art === 'aufgabe') return { titel: e.titel, wer: werMacht(daten, e.eintrag_id) || null, bis: z.faellig_am || null, etappe, status: istAbgeschlossen(daten, e) ? 'zu' : 'offen' };
  if (art === 'aenderung' || art === 'idee') return { titel: e.titel, etappe, status: istAbgeschlossen(daten, e) ? 'zu' : 'offen' };
  return { titel: e.titel, etappe, status: ergebnisVon(daten, id) || 'offen' };
}

export const GROSS = 60000;
// Liefert den Text und welche Kennung zu welchem Eintrag gehört, mit den Werten von heute.
export const standMitKennungen = (daten, jetzt = new Date(), grenze = GROSS) => alsTyp(true, () => baueStandMitKennungen(daten, jetzt, grenze));
function baueStandMitKennungen(daten, jetzt, grenze) {
  const kennungen = {};
  const zaehler = {};
  const nr = (b, id) => { zaehler[b] = (zaehler[b] || 0) + 1; const k = b + zaehler[b]; kennungen[k] = { id, werte: pmWerte(daten, KENNBUCHSTABE[b], id) }; return k; };
  const heute = heuteTag(jetzt);
  const alt = heuteTag(new Date(jetzt.getFullYear(), jetzt.getMonth() - 3, jetzt.getDate()));
  const feld = (name, wert) => (wert ? name + ': ' + ohneStrich(wert) : null);
  const zeile = (...teile) => teile.filter(Boolean).join(' | ');
  const etappeVon = (id) => { const e = eintragMit(daten, zusatzMit(daten, id).etappe_id); return feld(T('etappe-wort'), e && e.ablage === 'aktiv' ? N(e) : ''); };
  const abschnitt = (titel, zeilen) => (zeilen.length ? '### ' + titel + '\n' + zeilen.join('\n') : '');
  const baue = (kurz) => {
    for (const k of Object.keys(kennungen)) delete kennungen[k];
    for (const k of Object.keys(zaehler)) delete zaehler[k];
    const weg = { aufgaben: 0, termine: 0 };
    const altes = (e, tag, art) => { if (!kurz || !(tag && tag < alt)) return false; weg[art]++; return true; };
    const personen = personenListe(daten).map((p) => '- ' + zeile(ohneStrich(p.name), (p.schreibweisen || []).length ? T('genannt-wort') + ': ' + p.schreibweisen.map(ohneStrich).join(', ') : null, p.bin_ich ? T('ich-wort') : null));
    const vorgaben = vorgabenListe(daten).map(({ eintrag }) => nr('V', eintrag.eintrag_id) + ' | ' + ohneStrich(N(eintrag)) + '\n' + (textVon(daten, eintrag.eintrag_id).trim().split('\n').map((z) => '  ' + z).join('\n').trimEnd() || '  ' + T('leer-klammer')));
    const etappen = etappenVon(daten).map((e) => { const z = zusatzMit(daten, e.eintrag_id); return zeile(nr('E', e.eintrag_id), ohneStrich(e.titel), feld(T('von-wort'), tagFuerKi(z.von_am)), feld(T('bis'), tagFuerKi(z.bis_am)), feld(T('status-wort'), istZu(daten, e) ? T('abgeschlossen') : T('offen-2')), feld(T('inhalt-wort'), z.inhalt), feld(T('fertig-wenn-wort'), z.fertig_wenn)); });
    const termine = nachZeit(daten, eintraegeVon(daten, 'termin')).filter((e) => !altes(e, zusatzMit(daten, e.eintrag_id).datum, 'termine')).map((e) => { const z = zusatzMit(daten, e.eintrag_id); return zeile(nr('T', e.eintrag_id), ohneStrich(e.titel), feld(T('datum-wort'), tagFuerKi(z.datum)), feld(T('uhrzeit-wort'), z.uhrzeit), feld(T('ort-wort'), z.ort), etappeVon(e.eintrag_id), feld(T('status-wort'), terminStand(daten, e, jetzt) === 'kommt' ? T('kommt') : T('vorbei'))); });
    const aufgaben = nachFrist(daten, eintraegeVon(daten, 'aufgabe')).filter((e) => { const z = zusatzMit(daten, e.eintrag_id); return !istAbgeschlossen(daten, e) || !altes(e, z.faellig_am || heuteTag(new Date(e.geaendert_am || e.angelegt_am)), 'aufgaben'); }).map((e) => { const z = zusatzMit(daten, e.eintrag_id); return zeile(nr('A', e.eintrag_id), ohneStrich(e.titel), feld(T('wer-wort'), werMacht(daten, e.eintrag_id) || T('niemand-genannt')), feld(T('bis'), tagFuerKi(z.faellig_am)), etappeVon(e.eintrag_id), feld(T('status-wort'), istAbgeschlossen(daten, e) ? T('erledigt-klein') : T('offen-2'))); });
    const entscheidungen = daten.VERLAUF.filter((v) => v.art === 'Entschieden' && (v.selbst || v.rueckfrage_id)).sort((a, b) => (a.zeit < b.zeit ? -1 : 1)).map((v) => zeile(nr('N', v.verlauf_id), ohneStrich(v.titel), feld(T('antwort-wort'), antwortVon(v)), feld(T('von-wort'), v.wer), feld(T('am-wort'), v.zeit ? tagFuerKi(heuteTag(new Date(v.zeit))) : ''), feld(T('grund-wort'), v.grund)));
    const mitStand = (art, b) => eintraegeVon(daten, art).map((e) => zeile(nr(b, e.eintrag_id), ohneStrich(e.titel), etappeVon(e.eintrag_id), feld(T('status-wort'), art === 'test' ? { bestanden: T('bestanden'), nicht: T('nicht-bestanden'), 'mit Mangel': T('mit-mangel-angenommen') }[ergebnisVon(daten, e.eintrag_id)] || T('offen-2') : ST(statusName(daten, e)))));
    const aenderungen = mitStand('aenderung', 'C');
    const tests = mitStand('test', 'P');
    const ideen = mitStand('idee', 'I');
    const fragen = daten.RUECKFRAGE.filter((f) => !f.erledigt_am).map((f) => zeile(nr('F', f.rueckfrage_id), ohneStrich(f.text)));
    const nurZahl = [weg.aufgaben ? T('nur-zahl-aufgaben', weg.aufgaben) : '', weg.termine ? T('nur-zahl-termine', weg.termine) : ''].filter(Boolean);
    return [abschnitt(T('personen-wort'), personen), abschnitt(T('vorgaben'), vorgaben), abschnitt(T('etappen'), etappen), abschnitt(T('termine-wort'), termine), abschnitt(T('aufgaben-wort'), aufgaben), abschnitt(T('entscheidungen-wort'), entscheidungen), abschnitt(T('aenderungen-wort'), aenderungen), abschnitt(T('tests'), tests), abschnitt(T('ideen-wort'), ideen), abschnitt(T('offene-fragen'), fragen), nurZahl.join('\n')].filter(Boolean).join('\n\n');
  };
  let text = baue(false);
  if (text.length > grenze) text = baue(true);
  return { text, kennungen, heute };
}
