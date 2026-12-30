// Was in einem eingelesenen Stand steht, als Zeilen für die Anzeige und als Text für die KI. Reine Logik.
import { ST, T, jeSprache, alsTyp } from './sprache.mjs';
import { heuteTag } from './heute.mjs';
import { tagFuerKi } from './pmstand.mjs';
import { istTagwert, tagWort } from './termine.mjs';
import { standLesbar } from './lesbar.mjs';

export const standtag = (teil) => heuteTag(new Date(teil.erstellt_am));
const zuSpaet = (a, tag) => !a.zu && istTagwert(a.bis) && a.bis < tag;
// Die Zeile auf einen Blick. Überfällig heißt: am Tag des Stands. Was seither geschah, weiß das Hauptprojekt nicht.
export function standkurz(teil) {
  const { etappen, aufgaben, fragen, aenderungen, tests } = teil.stand;
  // Was nicht in Ordnung ist: bei „Anwendung bauen“ offene Fehler, bei „Projektmanagement“ nicht bestandene Prüfungen. Leer, wenn es nichts gibt.
  const pm = teil.projekttyp === 'projektmanagement';
  const schlecht = pm ? (tests || []).filter((t) => t.ergebnis === 'nicht').length : (aenderungen || []).filter((a) => a.fehler).length;
  const nichtGut = !schlecht ? '' : pm ? alsTyp(true, () => (schlecht === 1 ? T('ein-test-nicht-bestanden') : T('n-tests-nicht-bestanden', schlecht))) : schlecht === 1 ? T('stand-1-fehler') : T('stand-n-fehler', schlecht);
  const i = etappen.findIndex((e) => e.stand === 'laeuft');
  const n = i >= 0 ? i : etappen.findIndex((e) => e.stand === 'offen');
  return { etappe: !etappen.length ? T('noch-kein-plan-2') : n < 0 ? T('stand-alle-zu', etappen.length) : T(i >= 0 ? 'stand-etappe-laeuft' : 'stand-etappe-kommt', n + 1, etappen.length, etappen[n].titel), ueberfaellig: aufgaben.filter((a) => zuSpaet(a, standtag(teil))).length, fragen: fragen.length, nichtGut };
}

const TESTWORT = jeSprache(() => ({ bestanden: T('bestanden'), nicht: T('nicht-bestanden'), 'mit Mangel': T('mit-mangel-angenommen') }));
// Alles, was in einem Stand steht, als Abschnitte aus Zeilen: [{ titel, zeilen: [{ titel, teile, rot }] }]. Vorschau, „Ansehen“ und der Text für die KI kommen von hier. tagwort: wie ein Tag geschrieben wird
export const standabschnitte = (teil, tagwort = (tag) => tagWort(tag)) => alsTyp(teil.projekttyp === 'projektmanagement', () => baueAbschnitte(teil, tagwort));
function baueAbschnitte(teil, tagwort) {
  const pm = teil.projekttyp === 'projektmanagement';
  const { stand: s } = teil;
  const tag = standtag(teil);
  const mit = (name, wert) => (wert ? name + ': ' + wert : null);
  const am = (name, t) => (t ? mit(name, tagwort(t)) : null);
  const zeile = (titel, teile, rot = null) => ({ titel, teile: teile.filter(Boolean), rot });
  const aenderung = (a) => zeile(a.titel, [mit(T('etappe-wort'), a.etappe), a.stand ? ST(a.stand) : null]);
  return [
    [T('etappen-gross'), s.etappen.map((e) => zeile(e.titel, [am(T('von-wort'), e.von), am(T('bis'), e.bis), e.stand === 'zu' ? T(pm ? 'abgeschlossen' : 'stand-abgenommen') : e.stand === 'laeuft' ? T('laeuft') : T('stand-kommt')], e.stand !== 'zu' && e.bis && e.bis < tag ? T('zeitraum-vorbei') : null))],
    [T('stand-termine'), s.termine.map((t) => zeile(t.titel, [t.datum ? [tagwort(t.datum), t.uhrzeit].filter(Boolean).join(', ') : T('kein-datum'), mit(T('etappe-wort'), t.etappe)]))],
    [T('aufgaben-wort'), s.aufgaben.map((a) => zeile(a.titel, [mit(T('wer-wort'), a.wer || (pm ? T('niemand-genannt') : null)), am(T('bis'), a.bis), mit(T('etappe-wort'), a.etappe), a.zu ? T('erledigt-klein') : zuSpaet(a, tag) ? null : T('offen-klein-2')], zuSpaet(a, tag) ? T('ueberfaellig-klein') : null))],
    [T('stand-fehler'), s.aenderungen.filter((a) => a.fehler).map(aenderung)],
    [T('stand-wuensche'), s.aenderungen.filter((a) => !a.fehler).map(aenderung)],
    [T('tests'), s.tests.map((t) => zeile(t.titel, [mit(T('etappe-wort'), t.etappe), TESTWORT[t.ergebnis] || T('noch-nicht-geprueft'), t.nicht_bestanden ? T('n-mal-nicht-bestanden', t.nicht_bestanden) : null]))],
    [T('entscheidungen-wort'), s.entscheidungen.map((e) => zeile(e.titel, [e.text && e.text !== e.titel ? e.text : null, mit(T('von-wort'), e.von), am(T('am-wort'), e.am)]))],
    [T('offene-fragen'), s.fragen.map((f) => zeile(f.titel, []))],
  ].filter(([, zeilen]) => zeilen.length).map(([titel, zeilen]) => ({ titel, zeilen }));
}

// ---------- Für die KI ----------

const ohneTrenner = (x) => String(x).replace(/\s*\|\s*/g, ' / ').replace(/`/g, "'").replace(/\s+/g, ' ').trim();
// Ein Stand, der sich nicht lesen lässt, geht an keine KI. Die Zeile im Plan sagt es.
export const teilstaendeVon = (daten) => (daten.TEILSTAND || []).filter(standLesbar).sort((a, b) => String(a.name).localeCompare(String(b.name), 'de'));
const standuhr = (zeit) => { const d = new Date(zeit); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
// Alle Stände als Text oder leer, wenn es keinen gibt. ebene: Rauten der Überschrift. danach: wohin gehört, was die KI dazu sagt
export function teilstaendeText(daten, ebene = '#', danach = '') {
  const staende = teilstaendeVon(daten);
  if (!staende.length) return '';
  const einer = (t) => [ebene + '# ' + ohneTrenner(t.name), [t.zustaendig ? T('stand-zustaendig') + ': ' + ohneTrenner(t.zustaendig) : null, T('stand-vom', tagFuerKi(standtag(t)) + ', ' + standuhr(t.erstellt_am))].filter(Boolean).join(' | '),
    ...(standabschnitte(t, tagFuerKi).map((a) => a.titel + ':\n' + a.zeilen.map((z) => '- ' + [z.titel, ...z.teile, z.rot].filter(Boolean).map(ohneTrenner).join(' | ')).join('\n')))].join('\n\n');
  return [ebene + ' ' + T('staende-der-teilprojekte'), T('teilstaende-fuer-ki') + (danach ? ' ' + danach : ''), ...staende.map(einer)].join('\n\n');
}
// Als eigene Datei. Ohne Stand gibt es sie nicht.
export const teilstandDatei = (daten) => { const text = teilstaendeText(daten); return text ? { 'TEILPROJEKTE.md': text + '\n' } : {}; };
